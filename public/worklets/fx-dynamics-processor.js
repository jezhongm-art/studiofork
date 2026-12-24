/* global AudioWorkletProcessor, registerProcessor, sampleRate */

const DB_TO_LN = Math.LN10 / 20

function dbToGain(db) {
  return Math.exp(db * DB_TO_LN)
}

function readParam(arr, index) {
  return arr.length > 1 ? arr[index] : arr[0]
}

class StudioForkNoiseGateProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'thresholdDb', defaultValue: -45, minValue: -96, maxValue: 0, automationRate: 'k-rate' },
      { name: 'attackMs', defaultValue: 2, minValue: 0.1, maxValue: 200, automationRate: 'k-rate' },
      { name: 'holdMs', defaultValue: 40, minValue: 0, maxValue: 1000, automationRate: 'k-rate' },
      { name: 'releaseMs', defaultValue: 120, minValue: 5, maxValue: 2000, automationRate: 'k-rate' },
      { name: 'rangeDb', defaultValue: -60, minValue: -96, maxValue: 0, automationRate: 'k-rate' },
    ]
  }

  constructor() {
    super()
    this._envGain = 1.0
    this._holdSamples = 0
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0]
    const output = outputs[0]
    if (!output || output.length === 0) {
      return true
    }
    if (!input || input.length === 0) {
      for (let ch = 0; ch < output.length; ch++) {
        output[ch].fill(0)
      }
      return true
    }

    const numChannels = Math.min(input.length, output.length)
    const blockSize = output[0].length
    const sr = sampleRate > 0 ? sampleRate : 44100

    const thresholdLin = dbToGain(readParam(parameters.thresholdDb, 0))
    const floorGain = dbToGain(readParam(parameters.rangeDb, 0))
    const attackSec = Math.max(0.0001, readParam(parameters.attackMs, 0) * 0.001)
    const releaseSec = Math.max(0.005, readParam(parameters.releaseMs, 0) * 0.001)
    const holdLimit = Math.max(0, Math.round(readParam(parameters.holdMs, 0) * 0.001 * sr))

    const attackCoeff = 1 - Math.exp(-1 / (attackSec * sr))
    const releaseCoeff = 1 - Math.exp(-1 / (releaseSec * sr))

    let envGain = this._envGain
    let holdSamples = this._holdSamples

    for (let i = 0; i < blockSize; i++) {
      let peak = 0
      for (let ch = 0; ch < numChannels; ch++) {
        const s = input[ch][i]
        const abs = s < 0 ? -s : s
        if (abs > peak) {
          peak = abs
        }
      }

      let targetGain = floorGain
      if (peak >= thresholdLin) {
        holdSamples = holdLimit
        targetGain = 1.0
      } else if (holdSamples > 0) {
        holdSamples -= 1
        targetGain = 1.0
      }

      if (targetGain > envGain) {
        envGain += (targetGain - envGain) * attackCoeff
      } else {
        envGain += (targetGain - envGain) * releaseCoeff
      }

      for (let ch = 0; ch < numChannels; ch++) {
        output[ch][i] = input[ch][i] * envGain
      }
    }

    // Copy mono input to extra output channels if needed
    for (let ch = numChannels; ch < output.length; ch++) {
      output[ch].set(output[0])
    }

    this._envGain = envGain
    this._holdSamples = holdSamples
    return true
  }
}

class StudioForkAutoWahProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'sensitivity', defaultValue: 65, minValue: 0, maxValue: 200, automationRate: 'k-rate' },
      { name: 'baseHz', defaultValue: 280, minValue: 40, maxValue: 8000, automationRate: 'k-rate' },
      { name: 'maxHz', defaultValue: 2600, minValue: 80, maxValue: 16000, automationRate: 'k-rate' },
      { name: 'q', defaultValue: 4.5, minValue: 0.5, maxValue: 20, automationRate: 'k-rate' },
      { name: 'attackMs', defaultValue: 8, minValue: 0.5, maxValue: 200, automationRate: 'k-rate' },
      { name: 'releaseMs', defaultValue: 140, minValue: 5, maxValue: 1000, automationRate: 'k-rate' },
      { name: 'mix', defaultValue: 85, minValue: 0, maxValue: 100, automationRate: 'k-rate' },
    ]
  }

  constructor() {
    super()
    this._env = 0
    // Pre-allocated state for up to 2 channels (zero allocation in process)
    this._ic1eq = new Float32Array(2)
    this._ic2eq = new Float32Array(2)
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0]
    const output = outputs[0]
    if (!output || output.length === 0) {
      return true
    }
    if (!input || input.length === 0) {
      for (let ch = 0; ch < output.length; ch++) {
        output[ch].fill(0)
      }
      return true
    }

    const numChannels = Math.min(2, Math.min(input.length, output.length))
    const blockSize = output[0].length
    const sr = sampleRate > 0 ? sampleRate : 44100
    const nyquistLimit = sr * 0.44

    const sensitivity = Math.max(0, readParam(parameters.sensitivity, 0)) * 0.035
    const baseHz = Math.min(nyquistLimit, Math.max(40, readParam(parameters.baseHz, 0)))
    const maxHz = Math.min(nyquistLimit, Math.max(baseHz + 20, readParam(parameters.maxHz, 0)))
    const q = Math.min(20, Math.max(0.5, readParam(parameters.q, 0)))
    const k = 1 / q
    const attackSec = Math.max(0.0005, readParam(parameters.attackMs, 0) * 0.001)
    const releaseSec = Math.max(0.005, readParam(parameters.releaseMs, 0) * 0.001)
    const wetMix = Math.min(1, Math.max(0, readParam(parameters.mix, 0) * 0.01))
    const dryMix = 1 - wetMix

    const attackCoeff = 1 - Math.exp(-1 / (attackSec * sr))
    const releaseCoeff = 1 - Math.exp(-1 / (releaseSec * sr))

    let env = this._env
    const ic1eq = this._ic1eq
    const ic2eq = this._ic2eq

    for (let i = 0; i < blockSize; i++) {
      let peak = 0
      for (let ch = 0; ch < numChannels; ch++) {
        const s = input[ch][i]
        const abs = s < 0 ? -s : s
        if (abs > peak) {
          peak = abs
        }
      }

      if (peak > env) {
        env += (peak - env) * attackCoeff
      } else {
        env += (peak - env) * releaseCoeff
      }

      const normEnv = env * sensitivity
      const clampedEnv = normEnv > 1 ? 1 : normEnv
      const cutoff = baseHz + (maxHz - baseHz) * clampedEnv * clampedEnv
      const g = Math.tan((Math.PI * cutoff) / sr)
      const a1 = 1 / (1 + g * (g + k))
      const a2 = g * a1
      const a3 = g * a2

      for (let ch = 0; ch < numChannels; ch++) {
        const v0 = input[ch][i]
        const v3 = v0 - ic2eq[ch]
        const v1 = a1 * ic1eq[ch] + a2 * v3
        const v2 = ic2eq[ch] + a2 * ic1eq[ch] + a3 * v3
        ic1eq[ch] = 2 * v1 - ic1eq[ch]
        ic2eq[ch] = 2 * v2 - ic2eq[ch]
        // Bandpass output with gentle resonance compensation
        const bp = v1 * Math.min(2.2, 0.9 + k * 0.5)
        output[ch][i] = v0 * dryMix + bp * wetMix
      }
    }

    for (let ch = numChannels; ch < output.length; ch++) {
      output[ch].set(output[0])
    }

    this._env = env
    return true
  }
}

registerProcessor('studiofork-noise-gate-processor', StudioForkNoiseGateProcessor)
registerProcessor('studiofork-autowah-processor', StudioForkAutoWahProcessor)
