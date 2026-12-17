export class AudioManager {
  constructor() {
    this.context = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) this.context = new AudioContext();
    }
    if (this.context?.state === 'suspended') this.context.resume();
  }

  tone(frequency, duration, volume = .05, type = 'sine', slide = 0) {
    if (!this.enabled || !this.context) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, frequency + slide), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  kick(power = .5) {
    this.unlock();
    this.tone(82 + power * 55, .11, .08, 'triangle', -35);
  }

  pass() {
    this.unlock();
    this.tone(150, .07, .035, 'triangle', 30);
  }

  goal() {
    this.unlock();
    [196, 247, 294, 392].forEach((frequency, index) =>
      setTimeout(() => this.tone(frequency, .32, .055, 'sawtooth', 45), index * 90)
    );
  }

  tackle() {
    this.unlock();
    this.tone(64, .16, .07, 'sawtooth', -28);
  }

  ui() {
    this.unlock();
    this.tone(440, .055, .025, 'square', 120);
  }
}
