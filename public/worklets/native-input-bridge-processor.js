class NativeInputBridgeProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this._capacity = 8192;
    this._mask = 8191;
    this._maxLag = 2048;
    this._ring = new Float32Array(this._capacity);
    this._readIdx = 0;
    this._writeIdx = 0;
    const initInSr = options && options.processorOptions && Number(options.processorOptions.inputSampleRate);
    this._inputSampleRate = Number.isFinite(initInSr) && initInSr > 0 ? initInSr : sampleRate;
    this._ratio = this._inputSampleRate / sampleRate;
    this._phase = 0;
    this._prev = 0;
    this._curr = 0;
    this._primed = false;
    this._lastSample = 0;
    this._framesSincePull = 0;
    this._pullIntervalFrames = 256;
    this._stopped = false;

    this.port.onmessage = (event) => {
      const data = event && event.data;
      if (!data) {
        return;
      }
      if (data instanceof ArrayBuffer) {
        const samples = new Float32Array(data);
        const len = samples.length;
        if (len === 0) {
          return;
        }
        const ring = this._ring;
        const mask = this._mask;
        for (let i = 0; i < len; i++) {
          const s = samples[i];
          ring[this._writeIdx & mask] = Number.isFinite(s) ? s : 0;
          this._writeIdx += 1;
          if (this._writeIdx - this._readIdx > this._capacity) {
            this._readIdx = this._writeIdx - this._capacity;
          }
        }
        if (this._writeIdx - this._readIdx > this._maxLag) {
          this._readIdx = this._writeIdx - this._maxLag;
        }
        return;
      }
      if (data.type === 'sampleRate') {
        const nextSr = Number(data.sampleRate);
        if (Number.isFinite(nextSr) && nextSr > 0) {
          this._inputSampleRate = nextSr;
          this._ratio = nextSr / sampleRate;
        }
      } else if (data.type === 'reset') {
        this._readIdx = 0;
        this._writeIdx = 0;
        this._phase = 0;
        this._prev = 0;
        this._curr = 0;
        this._primed = false;
        this._lastSample = 0;
      } else if (data.type === 'stop') {
        this._stopped = true;
      }
    };
  }

  _popSample() {
    if (this._readIdx === this._writeIdx) {
      return null;
    }
    const val = this._ring[this._readIdx & this._mask];
    this._readIdx += 1;
    return val;
  }

  _nextUnderrunSample() {
    this._lastSample *= 0.85;
    if (this._lastSample < 1e-5 && this._lastSample > -1e-5) {
      this._lastSample = 0;
    }
    return this._lastSample;
  }

  process(_inputs, outputs) {
    if (this._stopped) {
      return false;
    }
    const output = outputs[0];
    const out0 = output && output.length > 0 ? output[0] : null;
    const frames = out0 ? out0.length : 128;

    if (out0) {
      const passthrough = Math.abs(this._ratio - 1.0) < 1e-6;
      if (passthrough) {
        this._primed = false;
        this._phase = 0;
        for (let i = 0; i < frames; i++) {
          const s = this._popSample();
          if (s !== null) {
            out0[i] = s;
            this._lastSample = s;
          } else {
            out0[i] = this._nextUnderrunSample();
          }
        }
      } else {
        for (let i = 0; i < frames; i++) {
          if (!this._primed) {
            const first = this._popSample();
            if (first !== null) {
              this._prev = first;
              const second = this._popSample();
              this._curr = second !== null ? second : first;
              this._phase = 0;
              this._primed = true;
            } else {
              out0[i] = this._nextUnderrunSample();
              continue;
            }
          }

          while (this._phase >= 1.0) {
            this._phase -= 1.0;
            this._prev = this._curr;
            const next = this._popSample();
            if (next !== null) {
              this._curr = next;
            } else {
              this._prev *= 0.85;
              this._curr *= 0.85;
              this._phase = 0;
              if (
                this._curr < 1e-5 &&
                this._curr > -1e-5 &&
                this._prev < 1e-5 &&
                this._prev > -1e-5
              ) {
                this._curr = 0;
                this._prev = 0;
                this._primed = false;
              }
              break;
            }
          }

          if (!this._primed) {
            out0[i] = this._nextUnderrunSample();
          } else {
            const val = this._prev + (this._curr - this._prev) * this._phase;
            out0[i] = val;
            this._lastSample = val;
            this._phase += this._ratio;
          }
        }
      }

      for (let ch = 1; ch < output.length; ch++) {
        output[ch].set(out0);
      }
    }

    this._framesSincePull += frames;
    if (this._framesSincePull >= this._pullIntervalFrames) {
      this._framesSincePull -= this._pullIntervalFrames;
      this.port.postMessage({ type: 'pull' });
    }
    return true;
  }
}

registerProcessor('native-input-bridge-processor', NativeInputBridgeProcessor);
