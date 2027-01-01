use base64::engine::general_purpose::STANDARD as BASE64_STANDARD;
use base64::Engine;
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{BufferSize, Device, SampleFormat, Stream, StreamConfig, SupportedBufferSize};
use serde::Serialize;
use std::cell::UnsafeCell;
use std::collections::HashSet;
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicU8, AtomicUsize, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::thread::{self, JoinHandle};
use std::time::Duration;

pub const MONITOR_RING_CAPACITY: usize = 4096;
pub const MONITOR_MAX_LAG_FRAMES: usize = 256;
pub const RECORD_RING_CAPACITY: usize = 65536;
pub const MAX_METER_CHANNELS: usize = 8;
pub const MAX_RECORDING_DURATION_SEC: usize = 600;
pub const DEFAULT_PREFERRED_BUFFER_SIZE: u32 = 128;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum ChannelMode {
    AutoMono = 0,
    Ch1 = 1,
    Ch2 = 2,
    Ch3 = 3,
    Ch4 = 4,
    Ch34 = 5,
}

impl ChannelMode {
    pub fn parse(raw: Option<&str>) -> Self {
        match raw.map(str::trim) {
            Some("ch1") => Self::Ch1,
            Some("ch2") => Self::Ch2,
            Some("ch3") => Self::Ch3,
            Some("ch4") => Self::Ch4,
            Some("ch3-4") => Self::Ch34,
            _ => Self::AutoMono,
        }
    }

    pub fn from_u8(val: u8) -> Self {
        match val {
            1 => Self::Ch1,
            2 => Self::Ch2,
            3 => Self::Ch3,
            4 => Self::Ch4,
            5 => Self::Ch34,
            _ => Self::AutoMono,
        }
    }

    #[inline]
    pub fn mix_frame(self, channels: &[f32]) -> f32 {
        let len = channels.len().min(MAX_METER_CHANNELS);
        if len == 0 {
            return 0.0;
        }
        match self {
            Self::Ch1 => channels[0],
            Self::Ch2 => {
                if len > 1 {
                    channels[1]
                } else {
                    0.0
                }
            }
            Self::Ch3 => {
                if len > 2 {
                    channels[2]
                } else {
                    0.0
                }
            }
            Self::Ch4 => {
                if len > 3 {
                    channels[3]
                } else {
                    0.0
                }
            }
            Self::Ch34 => {
                let mut acc = 0.0f32;
                if len > 2 {
                    acc += channels[2];
                }
                if len > 3 {
                    acc += channels[3];
                }
                acc
            }
            Self::AutoMono => {
                let mut acc = 0.0f32;
                for &sample in &channels[..len] {
                    acc += sample;
                }
                acc
            }
        }
    }
}

#[inline]
pub fn sanitize_preferred_buffer_size(raw: Option<u32>) -> u32 {
    match raw {
        Some(64) => 64,
        Some(128) => 128,
        Some(256) => 256,
        _ => DEFAULT_PREFERRED_BUFFER_SIZE,
    }
}

#[inline]
pub fn input_gain_db_to_linear(db: f64) -> f32 {
    if !db.is_finite() {
        return 1.0;
    }
    let clamped = db.clamp(-24.0, 36.0);
    10.0_f64.powf(clamped / 20.0) as f32
}

#[inline]
pub fn apply_input_gain_and_soft_clip(sample: f32, gain_linear: f32) -> f32 {
    let scaled = sample * gain_linear;
    let abs_val = scaled.abs();
    if abs_val <= 0.85 {
        return scaled;
    }
    let shaped = 0.85 + 0.14 * ((abs_val - 0.85) / 0.14).tanh();
    if scaled < 0.0 {
        -shaped
    } else {
        shaped
    }
}

#[inline]
pub fn compute_estimated_round_trip_ms(buffer_size_frames: u32, sample_rate: u32) -> f64 {
    if buffer_size_frames == 0 || sample_rate == 0 {
        return 0.0;
    }
    let raw_ms = (buffer_size_frames as f64 * 2.0 / sample_rate as f64) * 1000.0;
    (raw_ms * 10.0).round() / 10.0
}

#[inline]
fn f32_to_pcm_i16(sample: f32) -> i16 {
    let clamped = sample.clamp(-1.0, 1.0);
    let scaled = if clamped < 0.0 {
        clamped * 32768.0
    } else {
        clamped * 32767.0
    };
    scaled.round().clamp(-32768.0, 32767.0) as i16
}

pub fn make_wav_header(data_byte_length: usize, sample_rate: u32) -> [u8; 44] {
    let safe_data_bytes = data_byte_length.min(u32::MAX as usize) as u32;
    let safe_sr = sample_rate.max(1);
    let num_channels: u16 = 1;
    let bits_per_sample: u16 = 16;
    let block_align: u16 = num_channels * (bits_per_sample / 8);
    let byte_rate: u32 = safe_sr.saturating_mul(block_align as u32);
    let riff_chunk_size: u32 = 36_u32.saturating_add(safe_data_bytes);

    let mut header = [0u8; 44];
    header[0..4].copy_from_slice(b"RIFF");
    header[4..8].copy_from_slice(&riff_chunk_size.to_le_bytes());
    header[8..12].copy_from_slice(b"WAVE");
    header[12..16].copy_from_slice(b"fmt ");
    header[16..20].copy_from_slice(&16u32.to_le_bytes());
    header[20..22].copy_from_slice(&1u16.to_le_bytes());
    header[22..24].copy_from_slice(&num_channels.to_le_bytes());
    header[24..28].copy_from_slice(&safe_sr.to_le_bytes());
    header[28..32].copy_from_slice(&byte_rate.to_le_bytes());
    header[32..34].copy_from_slice(&block_align.to_le_bytes());
    header[34..36].copy_from_slice(&bits_per_sample.to_le_bytes());
    header[36..40].copy_from_slice(b"data");
    header[40..44].copy_from_slice(&safe_data_bytes.to_le_bytes());
    header
}

/// Lock-free single-producer single-consumer ring buffer for real-time audio callbacks.
/// Producer exclusively writes `write_idx`; consumer exclusively writes `read_idx`.
pub struct SpscRingBuffer {
    buf: UnsafeCell<Box<[f32]>>,
    capacity: usize,
    mask: usize,
    read_idx: AtomicUsize,
    write_idx: AtomicUsize,
    max_lag_frames: Option<usize>,
}

// SAFETY: Single producer thread writes `write_idx` and slots ahead of `read_idx`;
// single consumer thread reads slots behind `write_idx` and updates `read_idx`, synchronized via Acquire/Release.
unsafe impl Send for SpscRingBuffer {}
unsafe impl Sync for SpscRingBuffer {}

impl SpscRingBuffer {
    pub fn new(capacity_power_of_two: usize, max_lag_frames: Option<usize>) -> Self {
        assert!(
            capacity_power_of_two >= 2 && capacity_power_of_two.is_power_of_two(),
            "SpscRingBuffer capacity must be a power of two >= 2"
        );
        Self {
            buf: UnsafeCell::new(vec![0.0f32; capacity_power_of_two].into_boxed_slice()),
            capacity: capacity_power_of_two,
            mask: capacity_power_of_two - 1,
            read_idx: AtomicUsize::new(0),
            write_idx: AtomicUsize::new(0),
            max_lag_frames,
        }
    }

    /// Must only be called while neither producer nor consumer callback is active.
    pub fn reset(&self) {
        self.read_idx.store(0, Ordering::Release);
        self.write_idx.store(0, Ordering::Release);
    }

    #[inline]
    pub fn push(&self, sample: f32) -> bool {
        let w = self.write_idx.load(Ordering::Relaxed);
        let r = self.read_idx.load(Ordering::Acquire);
        if w.wrapping_sub(r) >= self.capacity {
            return false;
        }
        // SAFETY: Producer owns slot `w & mask` until `write_idx` is advanced with Release.
        unsafe {
            (*self.buf.get())[w & self.mask] = sample;
        }
        self.write_idx.store(w.wrapping_add(1), Ordering::Release);
        true
    }

    #[inline]
    pub fn pop_slice(&self, out: &mut [f32]) -> usize {
        let mut r = self.read_idx.load(Ordering::Relaxed);
        let w = self.write_idx.load(Ordering::Acquire);
        let mut avail = w.wrapping_sub(r);

        if let Some(max_lag) = self.max_lag_frames {
            if avail > max_lag {
                r = w.wrapping_sub(max_lag);
                avail = max_lag;
            }
        }

        let to_read = avail.min(out.len());
        // SAFETY: Consumer owns slots `[r, r + to_read)` synchronized by Acquire load of `write_idx`.
        unsafe {
            let slice = &*self.buf.get();
            for (i, dst) in out.iter_mut().take(to_read).enumerate() {
                *dst = slice[r.wrapping_add(i) & self.mask];
            }
        }
        self.read_idx.store(r.wrapping_add(to_read), Ordering::Release);
        to_read
    }

    #[inline]
    pub fn pull_interleaved<T, F>(&self, output: &mut [T], channels: usize, mut convert: F)
    where
        F: FnMut(f32) -> T,
        T: Copy,
    {
        let ch = channels.max(1);
        let frames = output.len() / ch;
        let zero = convert(0.0);
        let mut r = self.read_idx.load(Ordering::Relaxed);
        let w = self.write_idx.load(Ordering::Acquire);
        let mut avail = w.wrapping_sub(r);

        if let Some(max_lag) = self.max_lag_frames {
            if avail > max_lag {
                r = w.wrapping_sub(max_lag);
                avail = max_lag;
            }
        }

        let to_read = avail.min(frames);
        // SAFETY: Consumer reads `[r, r + to_read)` synchronized by Acquire load of `write_idx`.
        unsafe {
            let slice = &*self.buf.get();
            for i in 0..to_read {
                let sample = convert(slice[r.wrapping_add(i) & self.mask]);
                let base = i * ch;
                for c in 0..ch {
                    output[base + c] = sample;
                }
            }
        }
        for i in to_read..frames {
            let base = i * ch;
            for c in 0..ch {
                output[base + c] = zero;
            }
        }
        self.read_idx.store(r.wrapping_add(to_read), Ordering::Release);
    }
}

#[inline]
fn atomic_max_unit_f32(slot: &AtomicU32, value: f32) {
    let clamped = if value.is_finite() {
        value.clamp(0.0, 1.0)
    } else {
        0.0
    };
    let bits = clamped.to_bits();
    // Non-negative IEEE-754 floats preserve numerical order as u32 bits.
    slot.fetch_max(bits, Ordering::Relaxed);
}

struct ActiveStreamMeta {
    label: String,
    device_id: String,
    channel_count: usize,
    sample_rate: u32,
    driver_type: String,
    driver_name: String,
    buffer_size_frames: u32,
    is_asio: bool,
    output_warning: Option<String>,
}

impl Default for ActiveStreamMeta {
    fn default() -> Self {
        Self {
            label: String::new(),
            device_id: String::new(),
            channel_count: 1,
            sample_rate: 48000,
            driver_type: "wasapi".to_string(),
            driver_name: String::new(),
            buffer_size_frames: DEFAULT_PREFERRED_BUFFER_SIZE,
            is_asio: false,
            output_warning: None,
        }
    }
}

struct RealtimeSharedState {
    output_enabled: AtomicBool,
    recording_active: AtomicBool,
    recording_limit_reached: AtomicBool,
    channel_mode: AtomicU8,
    input_gain_linear_bits: AtomicU32,
    channel_peaks: [AtomicU32; MAX_METER_CHANNELS],
    mono_peak: AtomicU32,
    monitor_ring: SpscRingBuffer,
    record_ring: SpscRingBuffer,
    meta: Mutex<ActiveStreamMeta>,
}

impl RealtimeSharedState {
    fn new() -> Self {
        Self {
            output_enabled: AtomicBool::new(false),
            recording_active: AtomicBool::new(false),
            recording_limit_reached: AtomicBool::new(false),
            channel_mode: AtomicU8::new(ChannelMode::AutoMono as u8),
            input_gain_linear_bits: AtomicU32::new(1.0f32.to_bits()),
            channel_peaks: std::array::from_fn(|_| AtomicU32::new(0)),
            mono_peak: AtomicU32::new(0),
            monitor_ring: SpscRingBuffer::new(MONITOR_RING_CAPACITY, Some(MONITOR_MAX_LAG_FRAMES)),
            record_ring: SpscRingBuffer::new(RECORD_RING_CAPACITY, None),
            meta: Mutex::new(ActiveStreamMeta::default()),
        }
    }

    fn clear_peaks(&self) {
        for slot in &self.channel_peaks {
            slot.store(0, Ordering::Relaxed);
        }
        self.mono_peak.store(0, Ordering::Relaxed);
    }

    #[inline]
    fn process_input_interleaved<T, F>(&self, data: &[T], channels: usize, to_f32: F)
    where
        T: Copy,
        F: Fn(T) -> f32,
    {
        let ch_count = channels.max(1);
        let meter_ch = ch_count.min(MAX_METER_CHANNELS);
        let mode = ChannelMode::from_u8(self.channel_mode.load(Ordering::Relaxed));
        let gain_linear = f32::from_bits(self.input_gain_linear_bits.load(Ordering::Relaxed));
        let push_monitor = self.output_enabled.load(Ordering::Relaxed);
        let push_record = self.recording_active.load(Ordering::Relaxed);

        let mut local_ch_peaks = [0.0f32; MAX_METER_CHANNELS];
        let mut local_mono_peak = 0.0f32;
        let mut frame_buf = [0.0f32; MAX_METER_CHANNELS];

        for frame in data.chunks_exact(ch_count) {
            for c in 0..meter_ch {
                let s = to_f32(frame[c]);
                frame_buf[c] = s;
                let a = s.abs();
                if a > local_ch_peaks[c] {
                    local_ch_peaks[c] = a;
                }
            }
            let raw_mono = mode.mix_frame(&frame_buf[..meter_ch]);
            let processed = apply_input_gain_and_soft_clip(raw_mono, gain_linear);
            let abs_mono = processed.abs();
            if abs_mono > local_mono_peak {
                local_mono_peak = abs_mono;
            }
            if push_monitor {
                let _ = self.monitor_ring.push(processed);
            }
            if push_record {
                let _ = self.record_ring.push(processed);
            }
        }

        for c in 0..meter_ch {
            atomic_max_unit_f32(&self.channel_peaks[c], local_ch_peaks[c]);
        }
        atomic_max_unit_f32(&self.mono_peak, local_mono_peak);
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NativeAudioInputDevice {
    pub device_id: String,
    pub label: String,
    pub port_type: String,
    pub driver_type: String,
    pub is_asio: bool,
    pub is_usb: bool,
    pub channels: usize,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ListInputsResponse {
    pub inputs: Vec<NativeAudioInputDevice>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorInfoResponse {
    pub label: String,
    pub device_id: String,
    pub channel_count: usize,
    pub sample_rate: u32,
    pub fell_back_to_default: bool,
    pub output_enabled: bool,
    pub driver_type: String,
    pub driver_name: String,
    pub buffer_size_frames: u32,
    pub estimated_round_trip_ms: f64,
    pub is_asio: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub output_warning: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StopMonitorResponse {
    pub stopped: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InputLevelsResponse {
    pub channel_peaks: Vec<f64>,
    pub mono_peak: f64,
    pub channel_count: usize,
    pub sample_rate: u32,
    pub label: String,
    pub is_recording: bool,
    pub limit_reached: bool,
    pub driver_type: String,
    pub driver_name: String,
    pub buffer_size_frames: u32,
    pub estimated_round_trip_ms: f64,
    pub is_asio: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RecordingStartResponse {
    pub label: String,
    pub device_id: String,
    pub channel_count: usize,
    pub sample_rate: u32,
    pub fell_back_to_default: bool,
    pub driver_type: String,
    pub driver_name: String,
    pub buffer_size_frames: u32,
    pub estimated_round_trip_ms: f64,
    pub is_asio: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub output_warning: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RecordingStopResponse {
    pub wav_base64: String,
    pub sample_rate: u32,
    pub sample_count: usize,
    pub limit_reached: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AbortRecordingResponse {
    pub aborted: bool,
}

pub struct StartMonitorParams {
    pub input_device_id: String,
    pub channel_mode: ChannelMode,
    pub output_enabled: bool,
    pub scope: String,
    pub input_gain_db: Option<f64>,
    pub preferred_buffer_size: u32,
}

pub struct StartRecordingParams {
    pub input_device_id: String,
    pub channel_mode: ChannelMode,
    pub input_gain_db: Option<f64>,
    pub preferred_buffer_size: u32,
}

enum EngineCommand {
    ListInputs(mpsc::Sender<Result<ListInputsResponse, String>>),
    StartMonitor(StartMonitorParams, mpsc::Sender<Result<MonitorInfoResponse, String>>),
    StopMonitor(Option<String>, mpsc::Sender<Result<StopMonitorResponse, String>>),
    StartRecording(StartRecordingParams, mpsc::Sender<Result<RecordingStartResponse, String>>),
    StopRecording(mpsc::Sender<Result<RecordingStopResponse, String>>),
    AbortRecording(mpsc::Sender<Result<AbortRecordingResponse, String>>),
}

pub struct AudioEngineHandle {
    tx: mpsc::Sender<EngineCommand>,
    shared: Arc<RealtimeSharedState>,
}

impl AudioEngineHandle {
    pub fn new() -> Self {
        let shared = Arc::new(RealtimeSharedState::new());
        let worker_shared = Arc::clone(&shared);
        let (tx, rx) = mpsc::channel::<EngineCommand>();

        thread::Builder::new()
            .name("studiofork-audio-ctrl".to_string())
            .spawn(move || {
                let mut worker = EngineWorker::new(worker_shared);
                while let Ok(cmd) = rx.recv() {
                    worker.handle_command(cmd);
                }
                worker.shutdown();
            })
            .expect("failed to spawn audio control thread");

        Self { tx, shared }
    }

    pub fn list_inputs(&self) -> Result<ListInputsResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::ListInputs(reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn start_monitor(&self, params: StartMonitorParams) -> Result<MonitorInfoResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::StartMonitor(params, reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn stop_monitor(&self, scope: Option<String>) -> Result<StopMonitorResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::StopMonitor(scope, reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn get_input_levels(&self) -> InputLevelsResponse {
        let meta = self
            .shared
            .meta
            .lock()
            .map(|m| ActiveStreamMeta {
                label: m.label.clone(),
                device_id: m.device_id.clone(),
                channel_count: m.channel_count,
                sample_rate: m.sample_rate,
                driver_type: m.driver_type.clone(),
                driver_name: m.driver_name.clone(),
                buffer_size_frames: m.buffer_size_frames,
                is_asio: m.is_asio,
                output_warning: m.output_warning.clone(),
            })
            .unwrap_or_default();

        let ch_count = meta.channel_count.clamp(1, MAX_METER_CHANNELS);
        let mut channel_peaks = Vec::with_capacity(ch_count);
        for c in 0..ch_count {
            let bits = self.shared.channel_peaks[c].swap(0, Ordering::AcqRel);
            channel_peaks.push(f32::from_bits(bits) as f64);
        }
        let mono_bits = self.shared.mono_peak.swap(0, Ordering::AcqRel);
        let estimated_rt =
            compute_estimated_round_trip_ms(meta.buffer_size_frames, meta.sample_rate);

        InputLevelsResponse {
            channel_peaks,
            mono_peak: f32::from_bits(mono_bits) as f64,
            channel_count: ch_count,
            sample_rate: meta.sample_rate,
            label: meta.label,
            is_recording: self.shared.recording_active.load(Ordering::Acquire),
            limit_reached: self.shared.recording_limit_reached.load(Ordering::Acquire),
            driver_type: meta.driver_type,
            driver_name: meta.driver_name,
            buffer_size_frames: meta.buffer_size_frames,
            estimated_round_trip_ms: estimated_rt,
            is_asio: meta.is_asio,
        }
    }

    pub fn start_recording(
        &self,
        params: StartRecordingParams,
    ) -> Result<RecordingStartResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::StartRecording(params, reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn stop_recording(&self) -> Result<RecordingStopResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::StopRecording(reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn abort_recording(&self) -> Result<AbortRecordingResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::AbortRecording(reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }
}

struct RecordingDrainHandle {
    stop_flag: Arc<AtomicBool>,
    join_handle: JoinHandle<Vec<i16>>,
    sample_rate: u32,
}

struct EngineWorker {
    shared: Arc<RealtimeSharedState>,
    input_stream: Option<Stream>,
    output_stream: Option<Stream>,
    drain_handle: Option<RecordingDrainHandle>,
    track_monitor_active: bool,
    test_monitor_active: bool,
    track_output_enabled: bool,
    is_recording: bool,
    active_request_device_id: String,
    active_buffer_size: u32,
    current_input_gain_linear: f32,
}

impl EngineWorker {
    fn new(shared: Arc<RealtimeSharedState>) -> Self {
        Self {
            shared,
            input_stream: None,
            output_stream: None,
            drain_handle: None,
            track_monitor_active: false,
            test_monitor_active: false,
            track_output_enabled: true,
            is_recording: false,
            active_request_device_id: String::new(),
            active_buffer_size: DEFAULT_PREFERRED_BUFFER_SIZE,
            current_input_gain_linear: 1.0,
        }
    }

    fn is_any_active(&self) -> bool {
        self.track_monitor_active || self.test_monitor_active || self.is_recording
    }

    fn should_output_monitor(&self) -> bool {
        !self.test_monitor_active && self.track_monitor_active && self.track_output_enabled
    }

    fn handle_command(&mut self, cmd: EngineCommand) {
        match cmd {
            EngineCommand::ListInputs(tx) => {
                let _ = tx.send(Ok(enumerate_all_inputs()));
            }
            EngineCommand::StartMonitor(params, tx) => {
                let _ = tx.send(self.handle_start_monitor(params));
            }
            EngineCommand::StopMonitor(scope, tx) => {
                let _ = tx.send(Ok(self.handle_stop_monitor(scope)));
            }
            EngineCommand::StartRecording(params, tx) => {
                let _ = tx.send(self.handle_start_recording(params));
            }
            EngineCommand::StopRecording(tx) => {
                let _ = tx.send(self.handle_stop_recording());
            }
            EngineCommand::AbortRecording(tx) => {
                let _ = tx.send(Ok(self.handle_abort_recording()));
            }
        }
    }

    fn handle_start_monitor(
        &mut self,
        params: StartMonitorParams,
    ) -> Result<MonitorInfoResponse, String> {
        let prev_track = self.track_monitor_active;
        let prev_test = self.test_monitor_active;
        let prev_track_out = self.track_output_enabled;

        if params.scope == "test" {
            self.test_monitor_active = true;
        } else {
            self.track_monitor_active = true;
            self.track_output_enabled = params.output_enabled;
        }

        if let Some(gain_db) = params.input_gain_db {
            self.current_input_gain_linear = input_gain_db_to_linear(gain_db);
        }

        let effective_output = self.should_output_monitor();
        self.shared
            .channel_mode
            .store(params.channel_mode as u8, Ordering::Relaxed);
        self.shared
            .input_gain_linear_bits
            .store(self.current_input_gain_linear.to_bits(), Ordering::Relaxed);
        self.shared
            .output_enabled
            .store(effective_output, Ordering::Release);

        let same_stream = self.input_stream.is_some()
            && self.active_request_device_id == params.input_device_id
            && self.active_buffer_size == params.preferred_buffer_size
            && (!effective_output || self.output_stream.is_some());

        if same_stream {
            return Ok(self.snapshot_monitor_info(false, effective_output));
        }

        match self.configure_and_start_streams(
            &params.input_device_id,
            params.preferred_buffer_size,
            effective_output,
        ) {
            Ok(fell_back) => Ok(self.snapshot_monitor_info(fell_back, effective_output)),
            Err(err) => {
                self.track_monitor_active = prev_track;
                self.test_monitor_active = prev_test;
                self.track_output_enabled = prev_track_out;
                let keep_output = self.should_output_monitor();
                self.shared
                    .output_enabled
                    .store(keep_output, Ordering::Release);
                if !self.is_any_active() {
                    self.teardown_streams();
                }
                Err(err)
            }
        }
    }

    fn handle_stop_monitor(&mut self, scope: Option<String>) -> StopMonitorResponse {
        match scope.as_deref() {
            Some("test") => self.test_monitor_active = false,
            Some("track") => self.track_monitor_active = false,
            _ => {
                self.track_monitor_active = false;
                self.test_monitor_active = false;
            }
        }

        let effective_output = self.should_output_monitor();
        self.shared
            .output_enabled
            .store(effective_output, Ordering::Release);

        if !self.is_any_active() {
            self.teardown_streams();
            self.shared.clear_peaks();
        } else if effective_output && self.output_stream.is_none() {
            let device_id = self.active_request_device_id.clone();
            let buffer_size = self.active_buffer_size;
            if let Err(err) = self.configure_and_start_streams(&device_id, buffer_size, true) {
                eprintln!("[studiofork-audio] failed to restore track monitor output stream: {err}");
                self.track_monitor_active = false;
                self.shared.output_enabled.store(false, Ordering::Release);
            }
        }

        StopMonitorResponse { stopped: true }
    }

    fn handle_start_recording(
        &mut self,
        params: StartRecordingParams,
    ) -> Result<RecordingStartResponse, String> {
        self.stop_drain_thread_discard();

        if let Some(gain_db) = params.input_gain_db {
            self.current_input_gain_linear = input_gain_db_to_linear(gain_db);
        }
        self.shared
            .channel_mode
            .store(params.channel_mode as u8, Ordering::Relaxed);
        self.shared
            .input_gain_linear_bits
            .store(self.current_input_gain_linear.to_bits(), Ordering::Relaxed);

        let effective_output = self.should_output_monitor();
        self.shared
            .output_enabled
            .store(effective_output, Ordering::Release);

        let same_stream = self.input_stream.is_some()
            && self.active_request_device_id == params.input_device_id
            && self.active_buffer_size == params.preferred_buffer_size
            && (!effective_output || self.output_stream.is_some());

        let fell_back = if same_stream {
            false
        } else {
            self.configure_and_start_streams(
                &params.input_device_id,
                params.preferred_buffer_size,
                effective_output,
            )?
        };

        let sample_rate = self
            .shared
            .meta
            .lock()
            .map(|m| m.sample_rate)
            .unwrap_or(48000)
            .max(1);

        // Drain any stale samples before activating recording
        let mut discard = [0.0f32; 512];
        while self.shared.record_ring.pop_slice(&mut discard) > 0 {}

        self.shared
            .recording_limit_reached
            .store(false, Ordering::Release);
        self.shared.recording_active.store(true, Ordering::Release);
        self.is_recording = true;

        let stop_flag = Arc::new(AtomicBool::new(false));
        let drain_stop = Arc::clone(&stop_flag);
        let drain_shared = Arc::clone(&self.shared);
        let max_samples = (sample_rate as usize).saturating_mul(MAX_RECORDING_DURATION_SEC);

        let join_handle = thread::Builder::new()
            .name("studiofork-rec-drain".to_string())
            .spawn(move || {
                let mut pcm = Vec::<i16>::with_capacity(sample_rate as usize * 10);
                let mut chunk = [0.0f32; 1024];

                loop {
                    let mut drained_any = false;
                    loop {
                        let n = drain_shared.record_ring.pop_slice(&mut chunk);
                        if n == 0 {
                            break;
                        }
                        drained_any = true;
                        let remaining = max_samples.saturating_sub(pcm.len());
                        let take = n.min(remaining);
                        for &s in &chunk[..take] {
                            pcm.push(f32_to_pcm_i16(s));
                        }
                        if pcm.len() >= max_samples {
                            drain_shared
                                .recording_limit_reached
                                .store(true, Ordering::Release);
                            drain_shared
                                .recording_active
                                .store(false, Ordering::Release);
                            return pcm;
                        }
                    }

                    if drain_stop.load(Ordering::Acquire) {
                        break;
                    }
                    if !drained_any {
                        thread::sleep(Duration::from_millis(2));
                    }
                }
                pcm
            })
            .map_err(|e| format!("Failed to spawn recording drain thread: {e}"))?;

        self.drain_handle = Some(RecordingDrainHandle {
            stop_flag,
            join_handle,
            sample_rate,
        });

        let info = self.snapshot_monitor_info(fell_back, effective_output);
        Ok(RecordingStartResponse {
            label: info.label,
            device_id: info.device_id,
            channel_count: info.channel_count,
            sample_rate: info.sample_rate,
            fell_back_to_default: info.fell_back_to_default,
            driver_type: info.driver_type,
            driver_name: info.driver_name,
            buffer_size_frames: info.buffer_size_frames,
            estimated_round_trip_ms: info.estimated_round_trip_ms,
            is_asio: info.is_asio,
            output_warning: info.output_warning,
        })
    }

    fn handle_stop_recording(&mut self) -> Result<RecordingStopResponse, String> {
        self.shared.recording_active.store(false, Ordering::Release);
        self.is_recording = false;

        let (pcm_samples, sample_rate) = if let Some(handle) = self.drain_handle.take() {
            handle.stop_flag.store(true, Ordering::Release);
            let samples = handle.join_handle.join().unwrap_or_default();
            (samples, handle.sample_rate)
        } else {
            (Vec::new(), 48000)
        };

        let limit_reached = self
            .shared
            .recording_limit_reached
            .swap(false, Ordering::AcqRel);

        if !self.is_any_active() {
            self.teardown_streams();
            self.shared.clear_peaks();
        }

        let sample_count = pcm_samples.len();
        let data_byte_length = sample_count * 2;
        let header = make_wav_header(data_byte_length, sample_rate);
        let mut wav_bytes = Vec::with_capacity(44 + data_byte_length);
        wav_bytes.extend_from_slice(&header);
        for sample in pcm_samples {
            wav_bytes.extend_from_slice(&sample.to_le_bytes());
        }

        Ok(RecordingStopResponse {
            wav_base64: BASE64_STANDARD.encode(&wav_bytes),
            sample_rate,
            sample_count,
            limit_reached,
        })
    }

    fn handle_abort_recording(&mut self) -> AbortRecordingResponse {
        self.stop_drain_thread_discard();
        self.shared
            .recording_limit_reached
            .store(false, Ordering::Release);
        if !self.is_any_active() {
            self.teardown_streams();
            self.shared.clear_peaks();
        }
        AbortRecordingResponse { aborted: true }
    }

    fn stop_drain_thread_discard(&mut self) {
        self.shared.recording_active.store(false, Ordering::Release);
        self.is_recording = false;
        if let Some(handle) = self.drain_handle.take() {
            handle.stop_flag.store(true, Ordering::Release);
            let _ = handle.join_handle.join();
        }
    }

    fn teardown_streams(&mut self) {
        self.input_stream = None;
        self.output_stream = None;
        self.shared.monitor_ring.reset();
        self.active_request_device_id.clear();
        if let Ok(mut meta) = self.shared.meta.lock() {
            *meta = ActiveStreamMeta::default();
        }
    }

    fn shutdown(&mut self) {
        self.stop_drain_thread_discard();
        self.teardown_streams();
    }

    fn snapshot_monitor_info(
        &self,
        fell_back_to_default: bool,
        output_enabled: bool,
    ) -> MonitorInfoResponse {
        let meta = self
            .shared
            .meta
            .lock()
            .map(|m| ActiveStreamMeta {
                label: m.label.clone(),
                device_id: m.device_id.clone(),
                channel_count: m.channel_count,
                sample_rate: m.sample_rate,
                driver_type: m.driver_type.clone(),
                driver_name: m.driver_name.clone(),
                buffer_size_frames: m.buffer_size_frames,
                is_asio: m.is_asio,
                output_warning: m.output_warning.clone(),
            })
            .unwrap_or_default();

        let estimated_rt =
            compute_estimated_round_trip_ms(meta.buffer_size_frames, meta.sample_rate);
        MonitorInfoResponse {
            label: meta.label,
            device_id: meta.device_id,
            channel_count: meta.channel_count,
            sample_rate: meta.sample_rate,
            fell_back_to_default,
            output_enabled,
            driver_type: meta.driver_type,
            driver_name: meta.driver_name,
            buffer_size_frames: meta.buffer_size_frames,
            estimated_round_trip_ms: estimated_rt,
            is_asio: meta.is_asio,
            output_warning: meta.output_warning,
        }
    }

    fn configure_and_start_streams(
        &mut self,
        requested_device_id: &str,
        preferred_buffer_size: u32,
        need_output: bool,
    ) -> Result<bool, String> {
        self.teardown_streams();
        self.shared.clear_peaks();

        let resolved = resolve_input_device(requested_device_id)?;
        let resolved_is_asio = resolved.is_asio;
        let resolved_label = resolved.label.clone();
        match self.open_resolved_streams(
            resolved,
            requested_device_id,
            preferred_buffer_size,
            need_output,
            None,
        ) {
            Ok(fell_back) => Ok(fell_back),
            Err(err) if resolved_is_asio => {
                eprintln!("[studiofork-audio] ASIO open failed ({resolved_label}): {err}; falling back to WASAPI default");
                let fallback = resolve_wasapi_default_input(true)?;
                let warn = format!(
                    "ASIO デバイス（{resolved_label}）を開始できなかったため WASAPI 既定入力に切り替えました: {err}"
                );
                self.open_resolved_streams(
                    fallback,
                    requested_device_id,
                    preferred_buffer_size,
                    need_output,
                    Some(warn),
                )
            }
            Err(err) => Err(err),
        }
    }

    fn open_resolved_streams(
        &mut self,
        resolved: ResolvedInputDevice,
        requested_device_id: &str,
        preferred_buffer_size: u32,
        need_output: bool,
        initial_warning: Option<String>,
    ) -> Result<bool, String> {
        let default_cfg = resolved
            .device
            .default_input_config()
            .map_err(|e| format!("Failed to query default input config: {e}"))?;

        let sample_format = default_cfg.sample_format();
        let sample_rate = default_cfg.sample_rate().0;
        let channels = (default_cfg.channels() as usize).clamp(1, MAX_METER_CHANNELS);

        let (input_stream, applied_buffer_frames) = build_input_stream_with_fallback(
            &resolved.device,
            default_cfg.config(),
            default_cfg.buffer_size(),
            sample_format,
            preferred_buffer_size,
            Arc::clone(&self.shared),
        )?;

        let mut output_stream: Option<Stream> = None;
        let mut output_warning: Option<String> = initial_warning;
        if need_output {
            let out_device = if resolved.is_asio {
                Some(resolved.device)
            } else {
                cpal::default_host().default_output_device()
            };
            if let Some(dev) = out_device {
                match build_output_stream_with_fallback(
                    &dev,
                    sample_rate,
                    if applied_buffer_frames > 0 {
                        applied_buffer_frames
                    } else {
                        preferred_buffer_size
                    },
                    Arc::clone(&self.shared),
                ) {
                    Ok((stream, actual_output_sr)) => match stream.play() {
                        Ok(()) => {
                            output_stream = Some(stream);
                            if actual_output_sr != sample_rate {
                                let msg = format!(
                                    "入出力のサンプルレートが一致しません (入力 {sample_rate}Hz / 出力 {actual_output_sr}Hz)"
                                );
                                eprintln!("[studiofork-audio] {msg}");
                                output_warning = Some(msg);
                            }
                        }
                        Err(err) => {
                            let msg = format!("出力ストリームの開始に失敗しました: {err}");
                            eprintln!("[studiofork-audio] {msg}");
                            output_warning = Some(msg);
                        }
                    },
                    Err(err) => {
                        let msg = format!("出力ストリームの構築に失敗しました: {err}");
                        eprintln!("[studiofork-audio] {msg}");
                        output_warning = Some(msg);
                    }
                }
            } else {
                let msg = "出力デバイスが見つからないためモニター出力を開始できませんでした".to_string();
                eprintln!("[studiofork-audio] {msg}");
                output_warning = Some(msg);
            }
        }

        input_stream
            .play()
            .map_err(|e| format!("Failed to start audio input stream: {e}"))?;

        if let Ok(mut meta) = self.shared.meta.lock() {
            meta.label = resolved.label;
            meta.device_id = resolved.device_id;
            meta.channel_count = channels;
            meta.sample_rate = sample_rate;
            meta.driver_type = resolved.driver_type;
            meta.driver_name = resolved.driver_name;
            meta.buffer_size_frames = applied_buffer_frames;
            meta.is_asio = resolved.is_asio;
            meta.output_warning = output_warning;
        }

        self.input_stream = Some(input_stream);
        self.output_stream = output_stream;
        self.active_request_device_id = requested_device_id.to_string();
        self.active_buffer_size = preferred_buffer_size;

        Ok(resolved.fell_back_to_default)
    }
}

struct ResolvedInputDevice {
    device: Device,
    device_id: String,
    label: String,
    driver_type: String,
    driver_name: String,
    is_asio: bool,
    fell_back_to_default: bool,
}

fn looks_like_usb_interface(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    [
        "usb",
        "steinberg",
        "yamaha",
        "focusrite",
        "scarlett",
        "irig",
        "roland",
        "audient",
        "motu",
        "presonus",
        "behringer",
        "universal audio",
        "solid state logic",
        "ssl",
        "tascam",
        "zoom",
        "interface",
    ]
    .iter()
    .any(|kw| lower.contains(kw))
}

fn query_device_channels(device: &Device) -> usize {
    if let Ok(cfg) = device.default_input_config() {
        return (cfg.channels() as usize).clamp(1, MAX_METER_CHANNELS);
    }
    if let Ok(configs) = device.supported_input_configs() {
        if let Some(max_ch) = configs.map(|c| c.channels() as usize).max() {
            return max_ch.clamp(1, MAX_METER_CHANNELS);
        }
    }
    2
}

pub fn enumerate_all_inputs() -> ListInputsResponse {
    let mut inputs = Vec::new();
    let mut seen = HashSet::new();

    #[cfg(feature = "asio")]
    {
        if let Ok(host) = cpal::host_from_id(cpal::HostId::Asio) {
            if let Ok(devices) = host.input_devices() {
                for device in devices {
                    let name = device
                        .name()
                        .unwrap_or_else(|_| "ASIO Audio Device".to_string());
                    let device_id = format!("asio:{name}");
                    if !seen.insert(device_id.clone()) {
                        continue;
                    }
                    inputs.push(NativeAudioInputDevice {
                        device_id,
                        label: format!("[ASIO] {name}"),
                        port_type: "asio".to_string(),
                        driver_type: "asio".to_string(),
                        is_asio: true,
                        is_usb: true,
                        channels: query_device_channels(&device),
                    });
                }
            }
        }
    }

    let default_host = cpal::default_host();
    if let Ok(devices) = default_host.input_devices() {
        for device in devices {
            let name = device
                .name()
                .unwrap_or_else(|_| "WASAPI Audio Input".to_string());
            let device_id = format!("wasapi:{name}");
            if !seen.insert(device_id.clone()) {
                continue;
            }
            let is_usb = looks_like_usb_interface(&name);
            inputs.push(NativeAudioInputDevice {
                device_id,
                label: format!("[WASAPI] {name}"),
                port_type: "wasapi".to_string(),
                driver_type: "wasapi".to_string(),
                is_asio: false,
                is_usb,
                channels: query_device_channels(&device),
            });
        }
    }

    ListInputsResponse { inputs }
}

fn resolve_input_device(requested_device_id: &str) -> Result<ResolvedInputDevice, String> {
    let trimmed = requested_device_id.trim();

    #[cfg(feature = "asio")]
    if let Some(target_name) = trimmed.strip_prefix("asio:") {
        if let Ok(host) = cpal::host_from_id(cpal::HostId::Asio) {
            if let Ok(devices) = host.input_devices() {
                for device in devices {
                    if let Ok(name) = device.name() {
                        if name == target_name {
                            return Ok(ResolvedInputDevice {
                                device,
                                device_id: format!("asio:{name}"),
                                label: format!("[ASIO] {name}"),
                                driver_type: "asio".to_string(),
                                driver_name: name,
                                is_asio: true,
                                fell_back_to_default: false,
                            });
                        }
                    }
                }
            }
        }
    }

    if let Some(target_name) = trimmed.strip_prefix("wasapi:") {
        let host = cpal::default_host();
        if let Ok(devices) = host.input_devices() {
            for device in devices {
                if let Ok(name) = device.name() {
                    if name == target_name {
                        return Ok(ResolvedInputDevice {
                            device,
                            device_id: format!("wasapi:{name}"),
                            label: format!("[WASAPI] {name}"),
                            driver_type: "wasapi".to_string(),
                            driver_name: name,
                            is_asio: false,
                            fell_back_to_default: false,
                        });
                    }
                }
            }
        }
    }

    // Auto-select first connectable ASIO device if no specific device was requested
    #[cfg(feature = "asio")]
    if trimmed.is_empty() {
        if let Ok(host) = cpal::host_from_id(cpal::HostId::Asio) {
            if let Some(device) = host.default_input_device() {
                if device.default_input_config().is_ok() {
                    let name = device
                        .name()
                        .unwrap_or_else(|_| "ASIO Audio Device".to_string());
                    return Ok(ResolvedInputDevice {
                        device,
                        device_id: format!("asio:{name}"),
                        label: format!("[ASIO] {name}"),
                        driver_type: "asio".to_string(),
                        driver_name: name,
                        is_asio: true,
                        fell_back_to_default: false,
                    });
                }
            }
        }
    }

    resolve_wasapi_default_input(!trimmed.is_empty())
}

fn resolve_wasapi_default_input(fell_back_to_default: bool) -> Result<ResolvedInputDevice, String> {
    let host = cpal::default_host();
    let device = host
        .default_input_device()
        .ok_or_else(|| "No audio input device found".to_string())?;
    let name = device
        .name()
        .unwrap_or_else(|_| "WASAPI Default Input".to_string());

    Ok(ResolvedInputDevice {
        device,
        device_id: format!("wasapi:{name}"),
        label: format!("[WASAPI] {name}"),
        driver_type: "wasapi".to_string(),
        driver_name: name,
        is_asio: false,
        fell_back_to_default,
    })
}

fn select_buffer_size(
    supported: &SupportedBufferSize,
    preferred: u32,
) -> (BufferSize, u32) {
    match supported {
        SupportedBufferSize::Range { min, max } => {
            let clamped = preferred.clamp(*min, *max);
            (BufferSize::Fixed(clamped), clamped)
        }
        SupportedBufferSize::Unknown => (BufferSize::Fixed(preferred), preferred),
    }
}

fn build_typed_input_stream(
    device: &Device,
    config: &StreamConfig,
    sample_format: SampleFormat,
    shared: Arc<RealtimeSharedState>,
) -> Result<Stream, String> {
    let channels = config.channels as usize;
    let err_fn = |err| {
        eprintln!("[studiofork-audio] input stream error: {err}");
    };

    match sample_format {
        SampleFormat::F32 => device
            .build_input_stream(
                config,
                move |data: &[f32], _| {
                    shared.process_input_interleaved(data, channels, |s| s);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::I16 => device
            .build_input_stream(
                config,
                move |data: &[i16], _| {
                    shared.process_input_interleaved(data, channels, |s| s as f32 / 32768.0);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::I32 => device
            .build_input_stream(
                config,
                move |data: &[i32], _| {
                    shared.process_input_interleaved(data, channels, |s| s as f32 / 2147483648.0);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::U16 => device
            .build_input_stream(
                config,
                move |data: &[u16], _| {
                    shared.process_input_interleaved(data, channels, |s| {
                        (s as f32 - 32768.0) / 32768.0
                    });
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        other => Err(format!("Unsupported input sample format: {other:?}")),
    }
}

fn build_input_stream_with_fallback(
    device: &Device,
    base_config: StreamConfig,
    supported_buf: &SupportedBufferSize,
    sample_format: SampleFormat,
    preferred_buffer_size: u32,
    shared: Arc<RealtimeSharedState>,
) -> Result<(Stream, u32), String> {
    let (buf_size, frames) = select_buffer_size(supported_buf, preferred_buffer_size);
    let mut fixed_cfg = base_config.clone();
    fixed_cfg.buffer_size = buf_size;

    if let Ok(stream) = build_typed_input_stream(device, &fixed_cfg, sample_format, Arc::clone(&shared))
    {
        return Ok((stream, frames));
    }

    let mut default_cfg = base_config;
    default_cfg.buffer_size = BufferSize::Default;
    let stream = build_typed_input_stream(device, &default_cfg, sample_format, shared)?;
    Ok((stream, 0))
}

fn build_typed_output_stream(
    device: &Device,
    config: &StreamConfig,
    sample_format: SampleFormat,
    shared: Arc<RealtimeSharedState>,
) -> Result<Stream, String> {
    let channels = config.channels as usize;
    let err_fn = |err| {
        eprintln!("[studiofork-audio] output stream error: {err}");
    };

    match sample_format {
        SampleFormat::F32 => device
            .build_output_stream(
                config,
                move |data: &mut [f32], _| {
                    if !shared.output_enabled.load(Ordering::Relaxed) {
                        data.fill(0.0);
                        return;
                    }
                    shared.monitor_ring.pull_interleaved(data, channels, |s| s);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::I16 => device
            .build_output_stream(
                config,
                move |data: &mut [i16], _| {
                    if !shared.output_enabled.load(Ordering::Relaxed) {
                        data.fill(0);
                        return;
                    }
                    shared
                        .monitor_ring
                        .pull_interleaved(data, channels, f32_to_pcm_i16);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::I32 => device
            .build_output_stream(
                config,
                move |data: &mut [i32], _| {
                    if !shared.output_enabled.load(Ordering::Relaxed) {
                        data.fill(0);
                        return;
                    }
                    shared.monitor_ring.pull_interleaved(data, channels, |s| {
                        (s.clamp(-1.0, 1.0) as f64 * 2147483647.0).round() as i32
                    });
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::U16 => device
            .build_output_stream(
                config,
                move |data: &mut [u16], _| {
                    if !shared.output_enabled.load(Ordering::Relaxed) {
                        data.fill(32768);
                        return;
                    }
                    shared.monitor_ring.pull_interleaved(data, channels, |s| {
                        ((s.clamp(-1.0, 1.0) * 32767.0) + 32768.0)
                            .round()
                            .clamp(0.0, 65535.0) as u16
                    });
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        other => Err(format!("Unsupported output sample format: {other:?}")),
    }
}

fn build_output_stream_with_fallback(
    device: &Device,
    preferred_sample_rate: u32,
    preferred_buffer_size: u32,
    shared: Arc<RealtimeSharedState>,
) -> Result<(Stream, u32), String> {
    let default_cfg = device
        .default_output_config()
        .map_err(|e| format!("Failed to query output config: {e}"))?;
    let sample_format = default_cfg.sample_format();
    let (buf_size, _) = select_buffer_size(default_cfg.buffer_size(), preferred_buffer_size);

    let mut cfg = default_cfg.config();
    cfg.sample_rate = cpal::SampleRate(preferred_sample_rate);
    cfg.buffer_size = buf_size;

    if let Ok(stream) = build_typed_output_stream(device, &cfg, sample_format, Arc::clone(&shared)) {
        return Ok((stream, cfg.sample_rate.0));
    }

    let mut fallback_cfg = default_cfg.config();
    fallback_cfg.buffer_size = BufferSize::Default;
    let actual_sr = fallback_cfg.sample_rate.0;
    let stream = build_typed_output_stream(device, &fallback_cfg, sample_format, shared)?;
    Ok((stream, actual_sr))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn spsc_ring_buffer_push_pop_and_max_lag_drop() {
        let ring = SpscRingBuffer::new(MONITOR_RING_CAPACITY, Some(MONITOR_MAX_LAG_FRAMES));

        for i in 0..10 {
            assert!(ring.push(i as f32));
        }
        let mut out = [0.0f32; 16];
        let n = ring.pop_slice(&mut out);
        assert_eq!(n, 10);
        assert_eq!(out[0], 0.0);
        assert_eq!(out[9], 9.0);

        // Push 600 samples without popping: consumer must drop oldest frames and retain <= 256 freshest
        for i in 0..600 {
            assert!(ring.push(i as f32));
        }
        let mut latest = [0.0f32; 300];
        let read_count = ring.pop_slice(&mut latest);
        assert_eq!(read_count, MONITOR_MAX_LAG_FRAMES);
        assert_eq!(latest[0], (600 - MONITOR_MAX_LAG_FRAMES) as f32);
        assert_eq!(latest[MONITOR_MAX_LAG_FRAMES - 1], 599.0);

        // Buffer is now empty
        assert_eq!(ring.pop_slice(&mut out), 0);
    }

    #[test]
    fn spsc_ring_buffer_pull_interleaved_centers_mono_and_zero_pads() {
        let ring = SpscRingBuffer::new(64, Some(32));
        assert!(ring.push(0.5));
        assert!(ring.push(-0.25));

        let mut stereo = [9.0f32; 8]; // 4 frames x 2 ch
        ring.pull_interleaved(&mut stereo, 2, |s| s);
        assert_eq!(stereo, [0.5, 0.5, -0.25, -0.25, 0.0, 0.0, 0.0, 0.0]);
    }

    #[test]
    fn channel_mixing_all_six_modes() {
        let frame4 = [0.1f32, 0.2, 0.3, 0.4];
        assert!((ChannelMode::AutoMono.mix_frame(&frame4) - 1.0).abs() < 1e-6);
        assert!((ChannelMode::Ch1.mix_frame(&frame4) - 0.1).abs() < 1e-6);
        assert!((ChannelMode::Ch2.mix_frame(&frame4) - 0.2).abs() < 1e-6);
        assert!((ChannelMode::Ch3.mix_frame(&frame4) - 0.3).abs() < 1e-6);
        assert!((ChannelMode::Ch4.mix_frame(&frame4) - 0.4).abs() < 1e-6);
        assert!((ChannelMode::Ch34.mix_frame(&frame4) - 0.7).abs() < 1e-6);

        // Out-of-range channel selections on 2ch frame return 0.0
        let frame2 = [0.25f32, -0.5];
        assert_eq!(ChannelMode::Ch3.mix_frame(&frame2), 0.0);
        assert_eq!(ChannelMode::Ch4.mix_frame(&frame2), 0.0);
        assert_eq!(ChannelMode::Ch34.mix_frame(&frame2), 0.0);
        assert!((ChannelMode::AutoMono.mix_frame(&frame2) - (-0.25)).abs() < 1e-6);
    }

    #[test]
    fn soft_clip_linear_below_085_and_bounded_by_099() {
        // Linear region below 0.85
        assert!((apply_input_gain_and_soft_clip(0.5, 1.0) - 0.5).abs() < 1e-6);
        assert!((apply_input_gain_and_soft_clip(-0.85, 1.0) - (-0.85)).abs() < 1e-6);

        // Above 0.85: smooth tanh approaching +/-0.99
        let clipped_mid = apply_input_gain_and_soft_clip(0.5, 2.0);
        assert!(clipped_mid > 0.85 && clipped_mid < 0.99);
        let expected = 0.85 + 0.14 * ((1.0_f32 - 0.85) / 0.14).tanh();
        assert!((clipped_mid - expected).abs() < 1e-6);

        let clipped_hot = apply_input_gain_and_soft_clip(1.0, 2.0);
        assert!(clipped_hot > 0.98 && clipped_hot <= 0.99);

        let extreme_neg = apply_input_gain_and_soft_clip(-10.0, 4.0);
        assert!(extreme_neg >= -0.99 && extreme_neg < -0.989);

        // Input gain clamping (-24..+36 dB)
        assert!((input_gain_db_to_linear(0.0) - 1.0).abs() < 1e-6);
        assert!((input_gain_db_to_linear(20.0) - 10.0).abs() < 1e-4);
        assert!((input_gain_db_to_linear(100.0) - input_gain_db_to_linear(36.0)).abs() < 1e-5);
        assert!((input_gain_db_to_linear(-100.0) - input_gain_db_to_linear(-24.0)).abs() < 1e-5);
        assert_eq!(input_gain_db_to_linear(f64::NAN), 1.0);
    }

    #[test]
    fn wav_header_matches_pcm16_mono_riff_spec() {
        let header = make_wav_header(96000, 48000);
        assert_eq!(&header[0..4], b"RIFF");
        assert_eq!(u32::from_le_bytes(header[4..8].try_into().unwrap()), 36 + 96000);
        assert_eq!(&header[8..12], b"WAVE");
        assert_eq!(&header[12..16], b"fmt ");
        assert_eq!(u32::from_le_bytes(header[16..20].try_into().unwrap()), 16);
        assert_eq!(u16::from_le_bytes(header[20..22].try_into().unwrap()), 1); // PCM
        assert_eq!(u16::from_le_bytes(header[22..24].try_into().unwrap()), 1); // mono
        assert_eq!(u32::from_le_bytes(header[24..28].try_into().unwrap()), 48000);
        assert_eq!(u32::from_le_bytes(header[28..32].try_into().unwrap()), 96000); // byte rate
        assert_eq!(u16::from_le_bytes(header[32..34].try_into().unwrap()), 2); // block align
        assert_eq!(u16::from_le_bytes(header[34..36].try_into().unwrap()), 16); // bits/sample
        assert_eq!(&header[36..40], b"data");
        assert_eq!(u32::from_le_bytes(header[40..44].try_into().unwrap()), 96000);
    }

    #[test]
    fn estimated_round_trip_ms_calculation() {
        // 128 * 2 / 48000 * 1000 = 5.333... -> 5.3
        assert_eq!(compute_estimated_round_trip_ms(128, 48000), 5.3);
        // 64 * 2 / 48000 * 1000 = 2.666... -> 2.7
        assert_eq!(compute_estimated_round_trip_ms(64, 48000), 2.7);
        // 256 * 2 / 48000 * 1000 = 10.666... -> 10.7
        assert_eq!(compute_estimated_round_trip_ms(256, 48000), 10.7);
        // BufferSize::Default fallback sentinel (0 frames) reports 0.0 ms
        assert_eq!(compute_estimated_round_trip_ms(0, 48000), 0.0);
    }
}
