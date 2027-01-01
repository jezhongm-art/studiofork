class NativeOutputBridgeProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._chunkFrames = 256;
    this._chunkSamples = 512;
    this._epsilon = 0.00001;
    this._holdChunks = Math.max(1, Math.ceil((sampleRate * (500 / 1000)) / this._chunkFrames));
    this._buf = new Float32Array(this._chunkSamples);
    this._writeFrames = 0;
    this._chunkHasAudio = false;
    this._silentChunks = this._holdChunks;
    this._gated = true;
    this._stopped = false;
    this.port.onmessage = (event) => {
      if (event && event.data && event.data.type === 'stop') {
        this._stopped = true;
      }
    };
  }

  process(inputs, outputs) {
    if (this._stopped) {
      return false;
    }
    const output = outputs[0];
    if (output) {
      for (let ch = 0; ch < output.length; ch++) {
        output[ch].fill(0);
      }
    }
    const input = inputs[0];
    const inL = input && input.length > 0 ? input[0] : null;
    const inR = input && input.length > 1 ? input[1] : inL;
    const frames = inL ? inL.length : 128;
    const eps = this._epsilon;

    let offset = 0;
    while (offset < frames) {
      const copyCount = Math.min(frames - offset, this._chunkFrames - this._writeFrames);
      const buf = this._buf;
      let writeIdx = this._writeFrames * 2;
      if (inL) {
        for (let i = 0; i < copyCount; i++) {
          const l = inL[offset + i];
          const r = inR ? inR[offset + i] : l;
          if (!this._chunkHasAudio && (l >= eps || l <= -eps || r >= eps || r <= -eps)) {
            this._chunkHasAudio = true;
          }
          buf[writeIdx++] = l;
          buf[writeIdx++] = r;
        }
      } else {
        buf.fill(0, writeIdx, writeIdx + copyCount * 2);
      }
      this._writeFrames += copyCount;
      offset += copyCount;

      if (this._writeFrames >= this._chunkFrames) {
        if (this._chunkHasAudio) {
          this._silentChunks = 0;
          this._gated = false;
          const transfer = buf.buffer;
          this._buf = new Float32Array(this._chunkSamples);
          this.port.postMessage(transfer, [transfer]);
        } else if (!this._gated) {
          this._silentChunks += 1;
          const transfer = buf.buffer;
          this._buf = new Float32Array(this._chunkSamples);
          this.port.postMessage(transfer, [transfer]);
          if (this._silentChunks >= this._holdChunks) {
            this._gated = true;
          }
        }
        this._writeFrames = 0;
        this._chunkHasAudio = false;
      }
    }
    return true;
  }
}

registerProcessor('native-output-bridge-processor', NativeOutputBridgeProcessor);
