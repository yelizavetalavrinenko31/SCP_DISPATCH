(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.SCPMusic = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const CHORDS = [
    [146.83, 174.61, 220.0],
    [130.81, 164.81, 196.0],
    [116.54, 146.83, 174.61],
    [110.0, 130.81, 164.81]
  ];
  const ARP = [293.66, 349.23, 440.0, 261.63, 329.63, 392.0, 523.25, 392.0];

  class ChiptuneAmbient {
    constructor(options = {}) {
      this.volume = typeof options.volume === 'number' ? options.volume : 0.35;
      this.context = null;
      this.master = null;
      this.timer = null;
      this.step = 0;
      this.nextNoteTime = 0;
      this.enabled = false;
    }

    async toggle() {
      if (this.enabled) {
        this.stop();
        return false;
      }
      await this.start();
      return true;
    }

    async start() {
      if (this.enabled) {
        return;
      }
      const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AudioContext) {
        throw new Error('Web Audio не поддерживается этим браузером');
      }
      if (!this.context) {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.connect(this.context.destination);
      }
      await this.context.resume();
      this.master.gain.setTargetAtTime(this.volume, this.context.currentTime, 0.02);
      this.enabled = true;
      this.step = 0;
      this.nextNoteTime = this.context.currentTime + 0.05;
      this.schedule();
      this.timer = setInterval(() => this.schedule(), 100);
    }

    stop() {
      this.enabled = false;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      this.nextNoteTime = 0;
      if (this.context && this.context.state === 'running') {
        this.context.suspend();
      }
    }

    setVolume(value) {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) {
        return;
      }
      this.volume = Math.max(0, Math.min(1, numeric));
      if (this.master && this.context) {
        this.master.gain.setTargetAtTime(this.volume, this.context.currentTime, 0.02);
      }
    }

    schedule() {
      if (!this.enabled || !this.context) {
        return;
      }
      while (this.nextNoteTime < this.context.currentTime + 0.25) {
        this.scheduleStep(this.step, this.nextNoteTime);
        this.nextNoteTime += 0.32;
        this.step = (this.step + 1) % 32;
      }
    }

    tone(frequency, time, duration, type, volume) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(time);
      oscillator.stop(time + duration + 0.05);
    }

    scheduleStep(step, time) {
      const chord = CHORDS[Math.floor(step / 8) % CHORDS.length];
      if (step % 8 === 0) {
        this.tone(chord[0] / 2, time, 2.4, 'triangle', 0.08);
        this.tone(chord[1], time, 2.2, 'sine', 0.025);
      }
      if (step % 2 === 0) {
        this.tone(ARP[(step / 2) % ARP.length], time, 0.22, 'square', 0.035);
      }
      if (step % 8 === 6) {
        this.tone(chord[2] * 2, time, 0.4, 'triangle', 0.025);
      }
    }
  }

  return { ChiptuneAmbient };
});
