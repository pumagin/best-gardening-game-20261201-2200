// Sunpetal Acres — every sound is a small WebAudio synth, no audio files.
// The context is created on the first user gesture, so autoplay rules never bite.

/** Notes of a soft C-major arpeggio, in hertz. */
const NOTES = { c5: 523.25, d5: 587.33, e5: 659.25, g5: 783.99, a5: 880.0, c6: 1046.5 };

export class Audio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  /** Create the context on first use (a user gesture must have happened). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    try {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** A short oscillator blip: frequency, seconds, shape and slide. */
  tone(freq, seconds, type, slideTo, when) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.5, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  /** A burst of filtered noise: the water splash. */
  noise(seconds, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.4;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  /** Play a named effect; unknown names are silent. */
  play(name) {
    if (this.muted) return;
    if (!this.ensure()) return;
    switch (name) {
      case 'plant':
        this.tone(320, 0.12, 'triangle', 180);
        this.tone(520, 0.1, 'sine', 640, 0.05);
        break;
      case 'water':
        this.noise(0.35, 900);
        this.tone(420, 0.25, 'sine', 300);
        break;
      case 'harvest':
        this.tone(NOTES.e5, 0.1, 'triangle');
        this.tone(NOTES.g5, 0.12, 'triangle', null, 0.07);
        this.tone(NOTES.c6, 0.18, 'triangle', null, 0.14);
        break;
      case 'coin':
        this.tone(NOTES.g5, 0.08, 'square');
        this.tone(NOTES.c6, 0.14, 'square', null, 0.06);
        break;
      case 'shoo':
        this.tone(900, 0.08, 'sawtooth', 500);
        break;
      case 'click':
        this.tone(700, 0.05, 'sine');
        break;
      case 'dawn':
        [NOTES.c5, NOTES.e5, NOTES.g5, NOTES.c6].forEach((n, i) => {
          this.tone(n, 0.22, 'triangle', null, i * 0.09);
        });
        break;
      case 'fanfare':
        [NOTES.c5, NOTES.e5, NOTES.g5, NOTES.c6, NOTES.g5, NOTES.c6].forEach((n, i) => {
          this.tone(n, 0.25, 'triangle', null, i * 0.12);
        });
        break;
      case 'error':
        this.tone(160, 0.15, 'sawtooth', 110);
        break;
      default:
        break;
    }
  }
}
