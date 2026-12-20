/* global AudioWorkletProcessor, registerProcessor */

const BUFFER_SIZE = 4096

class StudioForkRecorderProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this._buffer = new Float32Array(BUFFER_SIZE)
    this._writeIndex = 0
    this._peak = 0
    this._stopped = false

    this.port.onmessage = (event) => {
      const data = event.data
      if (!data || typeof data !== 'object') {
        return
      }
      if (data.type === 'flush') {
        this._flush()
      } else if (data.type === 'stop') {
        this._flush()
        this._stopped = true
      }
    }
  }

  _flush() {
    if (this._writeIndex === 0) {
      return
    }
    const samples =
      this._writeIndex === BUFFER_SIZE
        ? this._buffer
        : this._buffer.slice(0, this._writeIndex)
    const peak = this._peak
    if (this._writeIndex === BUFFER_SIZE) {
      this._buffer = new Float32Array(BUFFER_SIZE)
    }
    this._writeIndex = 0
    this._peak = 0
    this.port.postMessage({ type: 'chunk', samples, peak }, [samples.buffer])
  }

  process(inputs) {
    if (this._stopped) {
      return false
    }
    const channel = inputs[0]?.[0]
    if (channel && channel.length > 0) {
      for (let i = 0; i < channel.length; i++) {
        const sample = channel[i]
        const abs = sample < 0 ? -sample : sample
        if (abs > this._peak) {
          this._peak = abs
        }
        this._buffer[this._writeIndex++] = sample
        if (this._writeIndex >= BUFFER_SIZE) {
          this._flush()
        }
      }
    }
    return true
  }
}

registerProcessor('studiofork-recorder-processor', StudioForkRecorderProcessor)
