/** Short synthesized sounds, so there are no audio files to load. */
const NOTES = {
  forward: (t) => t.sweep('triangle', 95, 125, 0.32, 0.10),
  turn: (t) => t.sweep('triangle', 125, 100, 0.26, 0.08),
  pickUp: (t) => { t.sweep('sine', 330, 560, 0.16, 0.12, 0.35); t.sweep('sine', 180, 120, 0.12, 0.14, 0.95); },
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
