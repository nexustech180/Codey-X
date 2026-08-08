/**
 * Generic pitch-shift effect for voice anonymization — a compact granular
 * (overlap-add) shifter, not a model of any specific voice. Two grains read
 * from a ring buffer at `pitchRatio` speed and crossfade with a Hann window,
 * which shifts pitch while keeping roughly the same duration.
 */
class PitchShiftProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: "pitchRatio", defaultValue: 1.0, minValue: 0.5, maxValue: 2.0 }];
  }

  constructor() {
    super();
    this.bufferSize = 4096;
    this.grainSize = 1024;
    this.ringBuffer = new Float32Array(this.bufferSize);
    this.writeIndex = 0;
    this.grains = [
      { pos: 0 },
      { pos: this.grainSize },
    ];
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0][0];
    const output = outputs[0][0];
    if (!input || !output) return true;

    const pitchParam = parameters.pitchRatio;

    for (let i = 0; i < input.length; i++) {
      this.ringBuffer[this.writeIndex] = input[i];
      const pitchRatio = pitchParam.length > 1 ? pitchParam[i] : pitchParam[0];

      let sample = 0;
      for (const grain of this.grains) {
        const phase = grain.pos % (this.grainSize * 2);
        const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * phase) / (this.grainSize * 2));
        const readOffset = Math.floor(phase);
        const readIndex = ((this.writeIndex - readOffset) % this.bufferSize + this.bufferSize) % this.bufferSize;
        sample += this.ringBuffer[readIndex] * window;
        grain.pos += pitchRatio;
      }

      output[i] = sample * 0.6;
      this.writeIndex = (this.writeIndex + 1) % this.bufferSize;
    }

    return true;
  }
}

registerProcessor("pitch-shift-processor", PitchShiftProcessor);
