import Foundation
import AVFoundation
import Capacitor
import os.lock

@inline(__always)
private func inputGainDbToLinear(_ db: Double) -> Float {
    guard db.isFinite else { return 1.0 }
    let clamped = min(36.0, max(-24.0, db))
    return Float(pow(10.0, clamped / 20.0))
}

@inline(__always)
private func applyInputGainAndSoftClip(_ sample: Float, gainLinear: Float) -> Float {
    let scaled = sample * gainLinear
    let absVal = abs(scaled)
    if absVal <= 0.85 {
        return scaled
    }
    let shaped: Float = 0.85 + 0.14 * tanh((absVal - 0.85) / 0.14)
    return scaled < 0 ? -shaped : shaped
}

private enum NativeChannelMode: String {
    case autoMono = "auto-mono"
    case ch1 = "ch1"
    case ch2 = "ch2"
    case ch3 = "ch3"
    case ch4 = "ch4"
    case ch34 = "ch3-4"

    static func parse(_ raw: String?) -> NativeChannelMode {
        guard let raw else { return .autoMono }
        return NativeChannelMode(rawValue: raw) ?? .autoMono
    }

    @inline(__always)
    func mixSample(channelAt: (Int) -> Float, channelCount: Int) -> Float {
        let clampedCount = min(8, max(0, channelCount))
        guard clampedCount > 0 else { return 0 }
        let sum: Float
        switch self {
        case .ch1:
            sum = channelAt(0)
        case .ch2:
            sum = clampedCount > 1 ? channelAt(1) : 0
        case .ch3:
            sum = clampedCount > 2 ? channelAt(2) : 0
        case .ch4:
            sum = clampedCount > 3 ? channelAt(3) : 0
        case .ch34:
            var acc: Float = 0
            if clampedCount > 2 { acc += channelAt(2) }
            if clampedCount > 3 { acc += channelAt(3) }
            sum = acc
        case .autoMono:
            var acc: Float = 0
            for ch in 0..<clampedCount {
                acc += channelAt(ch)
            }
            sum = acc
        }
        return sum
    }
}

private final class MonoRingBuffer {
    private let capacity: Int
    private let mask: Int
    private let buffer: UnsafeMutablePointer<Float>
    private let lock: UnsafeMutablePointer<os_unfair_lock>
    private var readIndex: Int = 0
    private var writeIndex: Int = 0
    private var count: Int = 0
    private let maxLagFrames: Int = 384
    private var rtOutputEnabled: Bool = false
    private var rtChannelMode: NativeChannelMode = .autoMono
    private var rtInputGainLinear: Float = 1.0

    init(capacityPowerOfTwo: Int = 8192) {
        self.capacity = capacityPowerOfTwo
        self.mask = capacityPowerOfTwo - 1
        self.buffer = UnsafeMutablePointer<Float>.allocate(capacity: capacityPowerOfTwo)
        self.buffer.initialize(repeating: 0, count: capacityPowerOfTwo)
        self.lock = UnsafeMutablePointer<os_unfair_lock>.allocate(capacity: 1)
        self.lock.initialize(to: os_unfair_lock())
    }

    deinit {
        buffer.deinitialize(count: capacity)
        buffer.deallocate()
        lock.deinitialize(count: 1)
        lock.deallocate()
    }

    func updateRealtimeConfig(outputEnabled: Bool, channelMode: NativeChannelMode, inputGainLinear: Float) {
        os_unfair_lock_lock(lock)
        rtOutputEnabled = outputEnabled
        rtChannelMode = channelMode
        rtInputGainLinear = inputGainLinear
        os_unfair_lock_unlock(lock)
    }

    func readRealtimeConfig() -> (outputEnabled: Bool, channelMode: NativeChannelMode, inputGainLinear: Float) {
        os_unfair_lock_lock(lock)
        let snapshot = (rtOutputEnabled, rtChannelMode, rtInputGainLinear)
        os_unfair_lock_unlock(lock)
        return snapshot
    }

    func reset() {
        os_unfair_lock_lock(lock)
        readIndex = 0
        writeIndex = 0
        count = 0
        os_unfair_lock_unlock(lock)
    }

    func writeFrames(count frameCount: Int, sampleAt: (Int) -> Float) {
        guard frameCount > 0 else { return }
        os_unfair_lock_lock(lock)
        for i in 0..<frameCount {
            buffer[writeIndex] = sampleAt(i)
            writeIndex = (writeIndex + 1) & mask
            if count < capacity {
                count += 1
            } else {
                readIndex = (readIndex + 1) & mask
            }
        }
        // Keep monitor latency bounded if output callback momentarily lags
        if count > maxLagFrames {
            let drop = count - maxLagFrames
            readIndex = (readIndex + drop) & mask
            count = maxLagFrames
        }
        os_unfair_lock_unlock(lock)
    }

    func pullStereo(left: UnsafeMutablePointer<Float>, right: UnsafeMutablePointer<Float>?, frameCount: Int) {
        os_unfair_lock_lock(lock)
        let available = min(count, frameCount)
        for i in 0..<available {
            let sample = buffer[readIndex]
            readIndex = (readIndex + 1) & mask
            left[i] = sample
            right?[i] = sample
        }
        count -= available
        os_unfair_lock_unlock(lock)

        if available < frameCount {
            for i in available..<frameCount {
                left[i] = 0
                right?[i] = 0
            }
        }
    }
}

@objc(NativeAudioInputPlugin)
public final class NativeAudioInputPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NativeAudioInputPlugin"
    public let jsName = "NativeAudioInput"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "listInputs", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startMonitor", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopMonitor", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getInputLevels", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startRecording", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopRecording", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "abortRecording", returnType: CAPPluginReturnPromise),
    ]

    private static let maxRecordingDurationSec: Double = 600.0
    private static let maxMeterChannels: Int = 8
    private static let preferredIOBufferDurationSec: TimeInterval = 0.00267

    private let engineQueue = DispatchQueue(label: "dev.studiofork.nativeAudioInput.engine")
    private let stateLock = NSLock()
    private let ringBuffer = MonoRingBuffer(capacityPowerOfTwo: 8192)

    private var engine: AVAudioEngine?
    private var sinkNode: AVAudioSinkNode?
    private var sourceNode: AVAudioSourceNode?
    private var tapInstalled: Bool = false

    // Protected by stateLock
    private var trackMonitorActive: Bool = false
    private var testMonitorActive: Bool = false
    private var trackOutputEnabled: Bool = true
    private var isRecording: Bool = false

    private var isAnyMonitorActiveLocked: Bool {
        trackMonitorActive || testMonitorActive
    }

    private var shouldOutputMonitorLocked: Bool {
        !testMonitorActive && trackMonitorActive && trackOutputEnabled
    }
    private var recordingLimitReached: Bool = false
    private var currentInputDeviceId: String = ""
    private var currentChannelMode: NativeChannelMode = .autoMono
    private var currentInputGainLinear: Float = 1.0
    private var activeInputLabel: String = ""
    private var activeInputUid: String = ""
    private var activeChannelCount: Int = 1
    private var activeSampleRate: Double = 48000.0
    private var latestChannelPeaks: [Float] = []
    private var latestMonoPeak: Float = 0.0
    private var recordingPcmData = Data()
    private var recordingSampleRate: Int = 48000
    private var maxRecordingSamples: Int = Int(48000 * 600)

    @objc override public func load() {
        super.load()
        let nc = NotificationCenter.default
        nc.addObserver(
            self,
            selector: #selector(handleRouteChange(_:)),
            name: AVAudioSession.routeChangeNotification,
            object: AVAudioSession.sharedInstance()
        )
        nc.addObserver(
            self,
            selector: #selector(handleInterruption(_:)),
            name: AVAudioSession.interruptionNotification,
            object: AVAudioSession.sharedInstance()
        )
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
        engineQueue.sync {
            self.teardownEngineLocked()
        }
    }

    // MARK: - Plugin Methods

    @objc func listInputs(_ call: CAPPluginCall) {
        engineQueue.async {
            do {
                let session = AVAudioSession.sharedInstance()
                if session.category != .playAndRecord {
                    try session.setCategory(
                        .playAndRecord,
                        mode: .measurement,
                        options: [.mixWithOthers, .allowBluetoothA2DP]
                    )
                    try? session.setPreferredIOBufferDuration(Self.preferredIOBufferDurationSec)
                    try session.setActive(true)
                }
                let ports = session.availableInputs ?? []
                let inputs: [[String: Any]] = ports.map { port in
                    [
                        "deviceId": port.uid,
                        "label": port.portName,
                        "portType": port.portType.rawValue,
                        "channels": max(1, port.channels?.count ?? 1),
                        "isUsb": port.portType == .usbAudio,
                    ]
                }
                call.resolve(["inputs": inputs])
            } catch {
                call.reject("Failed to list audio inputs: \(error.localizedDescription)", "NOT_READABLE", error)
            }
        }
    }

    @objc func startMonitor(_ call: CAPPluginCall) {
        let inputDeviceId = (call.getString("inputDeviceId") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let channelMode = NativeChannelMode.parse(call.getString("channelMode"))
        let outputEnabled = call.getBool("outputEnabled") ?? true
        let scope = call.getString("scope") ?? (outputEnabled ? "track" : "test")
        let requestedGainDb = call.getDouble("inputGainDb")

        ensureRecordPermission { [weak self] granted in
            guard let self else {
                call.reject("Plugin deallocated", "UNKNOWN")
                return
            }
            guard granted else {
                call.reject("Microphone permission denied", "PERMISSION_DENIED")
                return
            }
            self.engineQueue.async {
                do {
                    self.stateLock.lock()
                    let prevDeviceId = self.currentInputDeviceId
                    let wasRunning = self.engine?.isRunning == true
                    if scope == "test" {
                        self.testMonitorActive = true
                    } else {
                        self.trackMonitorActive = true
                        self.trackOutputEnabled = outputEnabled
                    }
                    self.currentChannelMode = channelMode
                    self.currentInputDeviceId = inputDeviceId
                    if let requestedGainDb {
                        self.currentInputGainLinear = inputGainDbToLinear(requestedGainDb)
                    }
                    let gainLinear = self.currentInputGainLinear
                    let effectiveOutput = self.shouldOutputMonitorLocked
                    self.stateLock.unlock()
                    self.ringBuffer.updateRealtimeConfig(outputEnabled: effectiveOutput, channelMode: channelMode, inputGainLinear: gainLinear)

                    if wasRunning && prevDeviceId == inputDeviceId, let engine = self.engine {
                        engine.mainMixerNode.outputVolume = effectiveOutput ? 1.0 : 0.0
                        if !effectiveOutput {
                            self.ringBuffer.reset()
                        }
                        let info = self.currentInfoSnapshot(fellBackToDefault: false, outputEnabled: effectiveOutput)
                        call.resolve(info)
                        return
                    }

                    let fellBack = try self.configureAndStartEngine(
                        inputDeviceId: inputDeviceId,
                        outputEnabled: effectiveOutput
                    )
                    let info = self.currentInfoSnapshot(fellBackToDefault: fellBack, outputEnabled: effectiveOutput)
                    call.resolve(info)
                } catch {
                    self.stateLock.lock()
                    if scope == "test" {
                        self.testMonitorActive = false
                    } else {
                        self.trackMonitorActive = false
                    }
                    let keepRunning = self.isAnyMonitorActiveLocked || self.isRecording
                    let effectiveOutput = self.shouldOutputMonitorLocked
                    let fallbackMode = self.currentChannelMode
                    let fallbackGain = self.currentInputGainLinear
                    self.stateLock.unlock()
                    self.ringBuffer.updateRealtimeConfig(outputEnabled: effectiveOutput, channelMode: fallbackMode, inputGainLinear: fallbackGain)
                    if keepRunning {
                        self.engine?.mainMixerNode.outputVolume = effectiveOutput ? 1.0 : 0.0
                    } else {
                        self.teardownEngineLocked()
                    }
                    call.reject("Failed to start monitor: \(error.localizedDescription)", "NOT_READABLE", error)
                }
            }
        }
    }

    @objc func stopMonitor(_ call: CAPPluginCall) {
        let scope = call.getString("scope")
        engineQueue.async {
            self.stateLock.lock()
            if scope == "test" {
                self.testMonitorActive = false
            } else if scope == "track" {
                self.trackMonitorActive = false
            } else {
                self.trackMonitorActive = false
                self.testMonitorActive = false
            }
            let keepRunning = self.isAnyMonitorActiveLocked || self.isRecording
            let effectiveOutput = self.shouldOutputMonitorLocked
            let mode = self.currentChannelMode
            let gainLinear = self.currentInputGainLinear
            self.stateLock.unlock()
            self.ringBuffer.updateRealtimeConfig(outputEnabled: effectiveOutput, channelMode: mode, inputGainLinear: gainLinear)

            if keepRunning {
                self.engine?.mainMixerNode.outputVolume = effectiveOutput ? 1.0 : 0.0
                if !effectiveOutput {
                    self.ringBuffer.reset()
                }
            } else {
                self.teardownEngineLocked()
                self.clearMeterState()
            }
            call.resolve(["stopped": true])
        }
    }

    @objc func getInputLevels(_ call: CAPPluginCall) {
        stateLock.lock()
        let peaks = latestChannelPeaks.map { Double($0) }
        let mono = Double(latestMonoPeak)
        let chCount = activeChannelCount
        let sr = Int(activeSampleRate.rounded())
        let label = activeInputLabel
        let recording = isRecording
        let limit = recordingLimitReached
        stateLock.unlock()

        call.resolve([
            "channelPeaks": peaks,
            "monoPeak": mono,
            "channelCount": chCount,
            "sampleRate": sr,
            "label": label,
            "isRecording": recording,
            "limitReached": limit,
        ])
    }

    @objc func startRecording(_ call: CAPPluginCall) {
        let inputDeviceId = (call.getString("inputDeviceId") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let channelMode = NativeChannelMode.parse(call.getString("channelMode"))
        let requestedGainDb = call.getDouble("inputGainDb")

        ensureRecordPermission { [weak self] granted in
            guard let self else {
                call.reject("Plugin deallocated", "UNKNOWN")
                return
            }
            guard granted else {
                call.reject("Microphone permission denied", "PERMISSION_DENIED")
                return
            }
            self.engineQueue.async {
                do {
                    self.stateLock.lock()
                    let shouldOutput = self.shouldOutputMonitorLocked
                    let prevDeviceId = self.currentInputDeviceId
                    let wasRunning = self.engine?.isRunning == true
                    self.currentChannelMode = channelMode
                    self.currentInputDeviceId = inputDeviceId
                    if let requestedGainDb {
                        self.currentInputGainLinear = inputGainDbToLinear(requestedGainDb)
                    }
                    let gainLinear = self.currentInputGainLinear
                    self.recordingPcmData.removeAll(keepingCapacity: false)
                    self.recordingLimitReached = false
                    self.stateLock.unlock()
                    self.ringBuffer.updateRealtimeConfig(outputEnabled: shouldOutput, channelMode: channelMode, inputGainLinear: gainLinear)

                    let fellBack: Bool
                    if wasRunning && prevDeviceId == inputDeviceId, let engine = self.engine {
                        engine.mainMixerNode.outputVolume = shouldOutput ? 1.0 : 0.0
                        fellBack = false
                    } else {
                        fellBack = try self.configureAndStartEngine(
                            inputDeviceId: inputDeviceId,
                            outputEnabled: shouldOutput
                        )
                    }

                    self.stateLock.lock()
                    let sr = max(1, Int(self.activeSampleRate.rounded()))
                    self.recordingSampleRate = sr
                    self.maxRecordingSamples = Int(Double(sr) * Self.maxRecordingDurationSec)
                    self.recordingPcmData.removeAll(keepingCapacity: false)
                    self.recordingLimitReached = false
                    self.isRecording = true
                    let label = self.activeInputLabel
                    let uid = self.activeInputUid
                    let chCount = self.activeChannelCount
                    self.stateLock.unlock()

                    call.resolve([
                        "label": label,
                        "deviceId": uid,
                        "channelCount": chCount,
                        "sampleRate": sr,
                        "fellBackToDefault": fellBack,
                    ])
                } catch {
                    self.stateLock.lock()
                    self.isRecording = false
                    self.recordingPcmData.removeAll(keepingCapacity: false)
                    let keepRunning = self.isAnyMonitorActiveLocked
                    self.stateLock.unlock()
                    if !keepRunning {
                        self.teardownEngineLocked()
                    }
                    call.reject("Failed to start recording: \(error.localizedDescription)", "NOT_READABLE", error)
                }
            }
        }
    }

    @objc func stopRecording(_ call: CAPPluginCall) {
        engineQueue.async {
            self.stateLock.lock()
            self.isRecording = false
            let pcmData = self.recordingPcmData
            let sr = self.recordingSampleRate
            let limitReached = self.recordingLimitReached
            let keepMonitoring = self.isAnyMonitorActiveLocked
            self.recordingPcmData = Data()
            self.recordingLimitReached = false
            self.stateLock.unlock()

            if !keepMonitoring {
                self.teardownEngineLocked()
                self.clearMeterState()
            }

            let sampleCount = pcmData.count / 2
            var wavData = Self.makeWavHeader(dataByteLength: pcmData.count, sampleRate: sr)
            wavData.append(pcmData)
            let wavBase64 = wavData.base64EncodedString()

            call.resolve([
                "wavBase64": wavBase64,
                "sampleRate": sr,
                "sampleCount": sampleCount,
                "limitReached": limitReached,
            ])
        }
    }

    @objc func abortRecording(_ call: CAPPluginCall) {
        engineQueue.async {
            self.stateLock.lock()
            self.isRecording = false
            self.recordingLimitReached = false
            self.recordingPcmData = Data()
            let keepMonitoring = self.isAnyMonitorActiveLocked
            self.stateLock.unlock()

            if !keepMonitoring {
                self.teardownEngineLocked()
                self.clearMeterState()
            }
            call.resolve(["aborted": true])
        }
    }

    // MARK: - Permissions & Notifications

    private func ensureRecordPermission(_ completion: @escaping (Bool) -> Void) {
        let session = AVAudioSession.sharedInstance()
        switch session.recordPermission {
        case .granted:
            completion(true)
        case .denied:
            completion(false)
        case .undetermined:
            session.requestRecordPermission { granted in
                completion(granted)
            }
        @unknown default:
            completion(false)
        }
    }

    @objc private func handleRouteChange(_ notification: Notification) {
        guard let reasonRaw = notification.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,
              let reason = AVAudioSession.RouteChangeReason(rawValue: reasonRaw)
        else {
            return
        }
        guard reason == .newDeviceAvailable || reason == .oldDeviceUnavailable || reason == .override else {
            return
        }
        engineQueue.async {
            self.stateLock.lock()
            let active = self.isAnyMonitorActiveLocked || self.isRecording
            let deviceId = self.currentInputDeviceId
            let outputEnabled = self.shouldOutputMonitorLocked
            self.stateLock.unlock()

            guard active else { return }
            do {
                _ = try self.configureAndStartEngine(inputDeviceId: deviceId, outputEnabled: outputEnabled)
            } catch {
                // Keep state safe if audio route is temporarily unavailable
            }
        }
    }

    @objc private func handleInterruption(_ notification: Notification) {
        guard let typeRaw = notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: typeRaw)
        else {
            return
        }
        engineQueue.async {
            switch type {
            case .began:
                self.teardownEngineLocked()
            case .ended:
                let optionsRaw = notification.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0
                let options = AVAudioSession.InterruptionOptions(rawValue: optionsRaw)
                self.stateLock.lock()
                let active = self.isAnyMonitorActiveLocked || self.isRecording
                let deviceId = self.currentInputDeviceId
                let outputEnabled = self.shouldOutputMonitorLocked
                self.stateLock.unlock()
                if active && options.contains(.shouldResume) {
                    _ = try? self.configureAndStartEngine(inputDeviceId: deviceId, outputEnabled: outputEnabled)
                }
            @unknown default:
                break
            }
        }
    }

    // MARK: - Audio Session & Engine Management (engineQueue only)

    private func configureAudioSession(inputDeviceId: String) throws -> Bool {
        let session = AVAudioSession.sharedInstance()
        try session.setCategory(
            .playAndRecord,
            mode: .measurement,
            options: [.mixWithOthers, .allowBluetoothA2DP]
        )
        try? session.setPreferredIOBufferDuration(Self.preferredIOBufferDurationSec)
        try session.setActive(true)

        let availableInputs = session.availableInputs ?? []
        var fellBackToDefault = false

        if !inputDeviceId.isEmpty {
            if let matched = availableInputs.first(where: { $0.uid == inputDeviceId }) {
                try session.setPreferredInput(matched)
            } else {
                fellBackToDefault = true
                if let usb = availableInputs.first(where: { $0.portType == .usbAudio }) {
                    try? session.setPreferredInput(usb)
                } else {
                    try? session.setPreferredInput(nil)
                }
            }
        } else if let usb = availableInputs.first(where: { $0.portType == .usbAudio }) {
            try? session.setPreferredInput(usb)
        } else {
            try? session.setPreferredInput(nil)
        }

        return fellBackToDefault
    }

    private func configureAndStartEngine(inputDeviceId: String, outputEnabled: Bool) throws -> Bool {
        teardownEngineLocked()
        ringBuffer.reset()

        let fellBack = try configureAudioSession(inputDeviceId: inputDeviceId)
        let session = AVAudioSession.sharedInstance()

        let nextEngine = AVAudioEngine()
        let inputNode = nextEngine.inputNode
        let inputFormat = inputNode.outputFormat(forBus: 0)
        guard inputFormat.sampleRate > 0, inputFormat.channelCount > 0 else {
            throw NSError(
                domain: "NativeAudioInputPlugin",
                code: -1,
                userInfo: [NSLocalizedDescriptionKey: "Invalid hardware audio input format"]
            )
        }

        let currentInputPort = session.currentRoute.inputs.first
        let chCount = min(Self.maxMeterChannels, max(1, Int(inputFormat.channelCount)))
        stateLock.lock()
        activeInputLabel = currentInputPort?.portName ?? "Audio Input"
        activeInputUid = currentInputPort?.uid ?? ""
        activeChannelCount = chCount
        activeSampleRate = inputFormat.sampleRate
        latestChannelPeaks = Array(repeating: 0.0, count: chCount)
        latestMonoPeak = 0.0
        let initialMode = currentChannelMode
        let initialGainLinear = currentInputGainLinear
        stateLock.unlock()
        ringBuffer.updateRealtimeConfig(outputEnabled: outputEnabled, channelMode: initialMode, inputGainLinear: initialGainLinear)

        let stereoMonitorFormat = AVAudioFormat(
            standardFormatWithSampleRate: inputFormat.sampleRate,
            channels: 2
        )

        // Real-time sink mixes selected channelMode to mono and feeds low-latency monitor ring buffer
        let nextSink = AVAudioSinkNode { [weak self] _, frameCount, audioBufferListPointer -> OSStatus in
            guard let self else { return noErr }
            let frames = Int(frameCount)
            guard frames > 0 else { return noErr }

            let (shouldPushMonitor, mode, gainLinear) = self.ringBuffer.readRealtimeConfig()
            guard shouldPushMonitor else { return noErr }

            let abl = UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating: audioBufferListPointer))
            guard !abl.isEmpty else { return noErr }

            if abl.count == 1 && inputFormat.isInterleaved && inputFormat.channelCount > 1 {
                let totalChannels = Int(inputFormat.channelCount)
                if let ptr = abl[0].mData?.assumingMemoryBound(to: Float.self) {
                    self.ringBuffer.writeFrames(count: frames) { i in
                        let base = i * totalChannels
                        let raw = mode.mixSample(
                            channelAt: { ch in ptr[base + ch] },
                            channelCount: totalChannels
                        )
                        return applyInputGainAndSoftClip(raw, gainLinear: gainLinear)
                    }
                }
            } else {
                let totalChannels = min(Self.maxMeterChannels, abl.count)
                self.ringBuffer.writeFrames(count: frames) { i in
                    let raw = mode.mixSample(
                        channelAt: { ch in
                            guard let ptr = abl[ch].mData?.assumingMemoryBound(to: Float.self) else { return 0 }
                            return ptr[i]
                        },
                        channelCount: totalChannels
                    )
                    return applyInputGainAndSoftClip(raw, gainLinear: gainLinear)
                }
            }
            return noErr
        }

        // Source node emits identical mono signal to both L and R channels for centered monitoring
        let nextSource = AVAudioSourceNode(format: stereoMonitorFormat ?? inputFormat) { [weak self] _, _, frameCount, audioBufferListPointer -> OSStatus in
            let frames = Int(frameCount)
            let abl = UnsafeMutableAudioBufferListPointer(audioBufferListPointer)
            guard frames > 0, !abl.isEmpty else { return noErr }

            guard let self else {
                for buf in abl {
                    if let ptr = buf.mData?.assumingMemoryBound(to: Float.self) {
                        ptr.initialize(repeating: 0, count: frames)
                    }
                }
                return noErr
            }

            let (shouldOutput, _, _) = self.ringBuffer.readRealtimeConfig()
            guard shouldOutput else {
                for buf in abl {
                    if let ptr = buf.mData?.assumingMemoryBound(to: Float.self) {
                        ptr.initialize(repeating: 0, count: frames)
                    }
                }
                return noErr
            }

            if abl.count >= 2,
               let leftPtr = abl[0].mData?.assumingMemoryBound(to: Float.self),
               let rightPtr = abl[1].mData?.assumingMemoryBound(to: Float.self) {
                self.ringBuffer.pullStereo(left: leftPtr, right: rightPtr, frameCount: frames)
            } else if let monoPtr = abl[0].mData?.assumingMemoryBound(to: Float.self) {
                self.ringBuffer.pullStereo(left: monoPtr, right: nil, frameCount: frames)
            }
            return noErr
        }

        nextEngine.attach(nextSink)
        nextEngine.attach(nextSource)
        nextEngine.connect(inputNode, to: nextSink, format: inputFormat)
        nextEngine.connect(nextSource, to: nextEngine.mainMixerNode, format: stereoMonitorFormat ?? inputFormat)
        nextEngine.mainMixerNode.outputVolume = outputEnabled ? 1.0 : 0.0

        inputNode.installTap(onBus: 0, bufferSize: 256, format: inputFormat) { [weak self] buffer, _ in
            self?.processInputTapBuffer(buffer)
        }

        nextEngine.prepare()
        try nextEngine.start()

        self.engine = nextEngine
        self.sinkNode = nextSink
        self.sourceNode = nextSource
        self.tapInstalled = true

        return fellBack
    }

    private func teardownEngineLocked() {
        if let engine = self.engine {
            if tapInstalled {
                engine.inputNode.removeTap(onBus: 0)
                tapInstalled = false
            }
            engine.stop()
            engine.reset()
        }
        self.engine = nil
        self.sinkNode = nil
        self.sourceNode = nil
        self.ringBuffer.updateRealtimeConfig(outputEnabled: false, channelMode: .autoMono, inputGainLinear: 1.0)
        self.ringBuffer.reset()
    }

    private func clearMeterState() {
        stateLock.lock()
        latestChannelPeaks = Array(repeating: 0.0, count: activeChannelCount)
        latestMonoPeak = 0.0
        stateLock.unlock()
    }

    private func currentInfoSnapshot(fellBackToDefault: Bool, outputEnabled: Bool) -> [String: Any] {
        stateLock.lock()
        let label = activeInputLabel
        let uid = activeInputUid
        let chCount = activeChannelCount
        let sr = Int(activeSampleRate.rounded())
        stateLock.unlock()
        return [
            "label": label,
            "deviceId": uid,
            "channelCount": chCount,
            "sampleRate": sr,
            "fellBackToDefault": fellBackToDefault,
            "outputEnabled": outputEnabled,
        ]
    }

    // MARK: - Tap Processing (Metering + Int16 Mono Recording)

    private func processInputTapBuffer(_ buffer: AVAudioPCMBuffer) {
        let frames = Int(buffer.frameLength)
        guard frames > 0, let channelData = buffer.floatChannelData else { return }
        let chCount = min(Self.maxMeterChannels, max(1, Int(buffer.format.channelCount)))

        stateLock.lock()
        let mode = currentChannelMode
        let gainLinear = currentInputGainLinear
        let recordingNow = isRecording
        let maxSamples = maxRecordingSamples
        let recordedSamples = recordingPcmData.count / 2
        stateLock.unlock()

        var channelPeaks = [Float](repeating: 0.0, count: chCount)
        for ch in 0..<chCount {
            let ptr = channelData[ch]
            var peak: Float = 0.0
            for i in 0..<frames {
                let v = abs(ptr[i])
                if v > peak { peak = v }
            }
            channelPeaks[ch] = min(1.0, peak)
        }

        var monoPeak: Float = 0.0
        let remainingSamples = recordingNow ? max(0, maxSamples - recordedSamples) : 0
        let captureFrames = recordingNow ? min(frames, remainingSamples) : 0
        var pcmChunk: [Int16] = captureFrames > 0 ? [Int16](repeating: 0, count: captureFrames) : []

        for i in 0..<frames {
            let rawMixed = mode.mixSample(channelAt: { ch in channelData[ch][i] }, channelCount: chCount)
            let mixed = applyInputGainAndSoftClip(rawMixed, gainLinear: gainLinear)
            let absMixed = abs(mixed)
            if absMixed > monoPeak { monoPeak = absMixed }
            if i < captureFrames {
                let scaled: Float = mixed < 0 ? mixed * 32768.0 : mixed * 32767.0
                let rounded = Int(scaled.rounded())
                let clampedInt16 = Int16(max(-32768, min(32767, rounded)))
                pcmChunk[i] = clampedInt16.littleEndian
            }
        }

        stateLock.lock()
        latestChannelPeaks = channelPeaks
        latestMonoPeak = min(1.0, monoPeak)
        activeChannelCount = chCount
        activeSampleRate = buffer.format.sampleRate

        if isRecording {
            if !pcmChunk.isEmpty {
                pcmChunk.withUnsafeBytes { rawBuf in
                    if let base = rawBuf.baseAddress {
                        recordingPcmData.append(base.assumingMemoryBound(to: UInt8.self), count: rawBuf.count)
                    }
                }
            }
            if recordingPcmData.count / 2 >= maxRecordingSamples {
                recordingLimitReached = true
                isRecording = false
            }
        }
        stateLock.unlock()
    }

    // MARK: - RIFF/WAVE Header

    private static func makeWavHeader(dataByteLength: Int, sampleRate: Int) -> Data {
        let safeDataBytes = UInt32(max(0, dataByteLength))
        let safeSampleRate = UInt32(max(1, sampleRate))
        let numChannels: UInt16 = 1
        let bitsPerSample: UInt16 = 16
        let blockAlign: UInt16 = numChannels * (bitsPerSample / 8)
        let byteRate: UInt32 = safeSampleRate * UInt32(blockAlign)
        let riffChunkSize: UInt32 = 36 + safeDataBytes

        var header = Data(capacity: 44)
        header.append(contentsOf: [0x52, 0x49, 0x46, 0x46]) // "RIFF"
        appendLittleEndian(riffChunkSize, to: &header)
        header.append(contentsOf: [0x57, 0x41, 0x56, 0x45]) // "WAVE"
        header.append(contentsOf: [0x66, 0x6D, 0x74, 0x20]) // "fmt "
        appendLittleEndian(UInt32(16), to: &header)          // PCM fmt chunk size
        appendLittleEndian(UInt16(1), to: &header)           // AudioFormat = 1 (PCM)
        appendLittleEndian(numChannels, to: &header)
        appendLittleEndian(safeSampleRate, to: &header)
        appendLittleEndian(byteRate, to: &header)
        appendLittleEndian(blockAlign, to: &header)
        appendLittleEndian(bitsPerSample, to: &header)
        header.append(contentsOf: [0x64, 0x61, 0x74, 0x61]) // "data"
        appendLittleEndian(safeDataBytes, to: &header)
        return header
    }

    private static func appendLittleEndian<T: FixedWidthInteger>(_ value: T, to data: inout Data) {
        var le = value.littleEndian
        withUnsafeBytes(of: &le) { raw in
            data.append(contentsOf: raw)
        }
    }
}
