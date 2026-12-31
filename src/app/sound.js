/** Short synthesized sounds, so there are no audio files to load. */
const NOTES = {
  forward: (t) => t.sweep('triangle', 95, 125, 0.32, 0.10),
  turn: (t) => t.sweep('triangle', 125, 100, 0.26, 0.08),
  pickUp: (t) => { t.sweep('sine', 330, 560, 0.16, 0.12, 0.35); t.sweep('sine', 180, 120, 0.12, 0.14, 0.95); },
  back: (t) => t.sweep('triangle', 120, 92, 0.32, 0.10),
  rise: (t) => t.sweep('sawtooth', 130, 210, 0.42, 0.035),
  drop: (t) => { t.sweep('sine', 480, 260, 0.2, 0.10, 0.5); t.sweep('sine', 150, 90, 0.14, 0.16, 0.95); },
  build: (t) => { t.sweep('sine', 210, 90, 0.10, 0.20, 0.40); t.sweep('square', 420, 380, 0.03, 0.03, 0.40); },
  dig: (t) => { t.sweep('sawtooth', 95, 60, 0.18, 0.07, 0.18); t.sweep('sine', 120, 70, 0.12, 0.12, 0.34); },
  raise: (t) => { t.sweep('sine', 210, 90, 0.10, 0.20, 0.40); t.sweep('square', 420, 380, 0.03, 0.03, 0.40); },
  plow: (t) => { t.sweep('sawtooth', 95, 60, 0.18, 0.07, 0.18); t.sweep('sine', 120, 70, 0.12, 0.12, 0.34); },
  grow: (t) => { t.sweep('sine', 380, 760, 0.16, 0.07, 0.15); t.sweep('sine', 570, 1140, 0.12, 0.05, 0.28); },
  letOut: (t) => { t.sweep('triangle', 300, 190, 0.12, 0.12, 0.1); t.sweep('sawtooth', 190, 150, 0.3, 0.05, 0.28); },
  launch: (t) => { t.sweep('sawtooth', 48, 90, 3.2, 0.16, 0.2); t.sweep('sawtooth', 61, 140, 3.0, 0.10, 0.3); t.sweep('triangle', 200, 900, 2.6, 0.05, 1.0); },
  water: (t) => { for (let i = 0; i < 7; i++) t.sweep('sine', 620 + (i % 3) * 170, 900 + (i % 2) * 240, 0.05, 0.045, 0.2 + i * 0.09); },
  signal: (t) => t.sweep('square', 1400, 1400, 0.012, 0.018),
  wait: (t) => t.sweep('sine', 330, 330, 0.04, 0.03),
  swap: (t) => { t.sweep('triangle', 260, 420, 0.18, 0.09, 0.1); t.sweep('triangle', 420, 260, 0.18, 0.09, 0.4); },
  enterCode: (t) => [0, 1, 2].forEach((i) => t.sweep('square', 700 + i * 130, 700 + i * 130, 0.05, 0.03, i * 0.1)),
  showNumber: (t) => t.sweep('square', 980, 980, 0.04, 0.025),
  showColor: (t) => { t.sweep('sine', 700, 1050, 0.09, 0.05); },
  report: (t) => { t.sweep('square', 880, 880, 0.07, 0.04); t.sweep('square', 1170, 1170, 0.09, 0.04, 0.12); },
  crash: (t) => { t.sweep('sawtooth', 150, 45, 0.26, 0.16, 0.10); t.sweep('square', 80, 40, 0.2, 0.10, 0.10); },
  cheer: (t) => [523, 659, 784, 1047].forEach((f, i) => t.sweep('triangle', f, f, 0.16, 0.12, i * 0.09)),
  puzzled: (t) => { t.sweep('sine', 330, 300, 0.14, 0.10); t.sweep('sine', 262, 220, 0.22, 0.10, 0.16); },
};

export class Sound {
  constructor(isOn) { this.isOn = isOn; }

  /** Phones only allow sound after a tap, so call this from a click. */
  unlock() {
    if (!this.isOn()) return;
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    this.context ??= new Context();
    if (this.context.state === 'suspended') this.context.resume();
  }

  play(name, speed = 1) {
    if (!this.isOn() || !this.context || !NOTES[name]) return;
    const { context } = this;
    NOTES[name]({
      sweep(type, from, to, seconds, volume, delay = 0) {
        const start = context.currentTime + delay / speed;
        const end = start + seconds / speed;
        const tone = context.createOscillator();
        const gain = context.createGain();
        tone.type = type;
        tone.frequency.setValueAtTime(from, start);
        tone.frequency.exponentialRampToValueAtTime(to, end);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        tone.connect(gain).connect(context.destination);
        tone.start(start);
        tone.stop(end + 0.02);
      },
    });
  }
}
