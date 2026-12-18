// The audio engine owns everything shared: the AudioContext, the master
// graph, the procedural reverb, cached noise buffers, the analyser that the
// visuals read, and the queue of "note happened" events they react to.
//
// Signal flow:
//
//   weather voices -> weather bus (crossfade gain)
//        |-- dry ------------------------------------------> mixBus
//        |-- wet send -> convolver (per-weather IR) ------> mixBus
//   mixBus -> analyser (visual tap, pre-volume)
//   mixBus -> masterGain (user volume) -> limiter -> destination

const LOOKAHEAD_MS = 25;     // scheduler wake-up
const LOOKAHEAD_S = 0.20;    // how far ahead events are queued

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.started = false;
    this._noise = {};        // cached looping noise buffers by type
    this._events = [];       // pending {time, ...} for the visuals
    this._noteListeners = [];
    this.volume = 0.8;
    // Neutral analyser buffers so the visuals can read before the context exists.
    this._waveform = new Uint8Array(1024).fill(128);
    this._spectrum = new Uint8Array(512);
  }

  // Create the context on the first user gesture (autoplay policy).
  ensure() {
    if (this.ctx) return this.ctx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new Ctx({ latencyHint: 'interactive' });

    this.mixBus = this.ctx.createGain();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.82;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;

    // Gentle limiter so stacked voices never clip harshly.
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -10;
    this.limiter.knee.value = 20;
    this.limiter.ratio.value = 4;
    this.limiter.attack.value = 0.01;
    this.limiter.release.value = 0.25;

    this.mixBus.connect(this.analyser);          // visual tap (not in audio path)
    this.mixBus.connect(this.masterGain);
    this.masterGain.connect(this.limiter);
    this.limiter.connect(this.ctx.destination);

    this._waveform = new Uint8Array(this.analyser.fftSize);
    this._spectrum = new Uint8Array(this.analyser.frequencyBinCount);
    return this.ctx;
  }

  async resume() {
    this.ensure();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.started = true;
  }

  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  setVolume(v) {
    this.volume = v;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(t);
    this.masterGain.gain.setTargetAtTime(v, t, 0.05);
  }

  // --- noise buffers -------------------------------------------------------

  // A looping noise buffer of the given colour, generated once and cached.
  noiseBuffer(type) {
    if (this._noise[type]) return this._noise[type];
    const ctx = this.ensure();
    const seconds = 2;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);

    if (type === 'pink') {
      // Paul Kellet's pink-noise approximation.
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    } else if (type === 'brown') {
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
    } else {
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    this._noise[type] = buf;
    return buf;
  }

  // A looping noise source node.
  noiseSource(type) {
    const ctx = this.ensure();
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(type);
    src.loop = true;
    return src;
  }

  // --- procedural reverb ---------------------------------------------------

  // An impulse response generated from decaying noise — no audio files.
  makeImpulse(seconds, decay) {
    const ctx = this.ensure();
    const rate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * seconds));
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  // --- note-event bus (for the visuals) ------------------------------------

  // Queue an event to fire at audio-time `time`. The render loop drains due
  // events so visuals stay in sync with what is actually sounding.
  emit(time, evt) {
    this._events.push({ time, ...evt });
  }

  drainDue() {
    if (!this.ctx) return [];
    const t = this.ctx.currentTime;
    const due = [];
    this._events = this._events.filter((e) => {
      if (e.time <= t + 0.02) { due.push(e); return false; }
      return true;
    });
    // Let UI listeners react the moment a note actually sounds.
    if (due.length && this._noteListeners.length) {
      for (const e of due) for (const cb of this._noteListeners) cb(e);
    }
    return due;
  }

  onNote(cb) {
    this._noteListeners.push(cb);
  }

  // --- analyser reads for the visuals --------------------------------------

  getWaveform() {
    if (!this.ctx) return this._waveform.fill(128);
    this.analyser.getByteTimeDomainData(this._waveform);
    return this._waveform;
  }

  getSpectrum() {
    if (!this.ctx) return this._spectrum.fill(0);
    this.analyser.getByteFrequencyData(this._spectrum);
    return this._spectrum;
  }

  // Rough loudness 0..1 from the time-domain signal.
  getLevel() {
    const w = this.getWaveform();
    let sum = 0;
    for (let i = 0; i < w.length; i++) {
      const v = (w[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / w.length) * 3);
  }

  // Which spectral band is loudest, 0..1 — used to tint motion.
  getBandLow() {
    const s = this.getSpectrum();
    return this._avg(s, 0, Math.floor(s.length * 0.15));
  }
  getBandMid() {
    const s = this.getSpectrum();
    return this._avg(s, Math.floor(s.length * 0.15), Math.floor(s.length * 0.5));
  }
  getBandHigh() {
    const s = this.getSpectrum();
    return this._avg(s, Math.floor(s.length * 0.5), s.length);
  }
  _avg(arr, from, to) {
    let sum = 0;
    for (let i = from; i < to; i++) sum += arr[i];
    return to > from ? sum / (to - from) / 255 : 0;
  }

  get lookaheadMs() { return LOOKAHEAD_MS; }
  get lookaheadS() { return LOOKAHEAD_S; }
}