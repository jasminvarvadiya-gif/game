// Procedural Web Audio API Sound Engine (Zero external audio files)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.brakeNoise = null;
    this.brakeFilter = null;
    this.brakeGain = null;
    this.engineRunning = false;
    this.muted = true;
    this.adMuted = false;
    this.bossMuted = false;
    this.initialized = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isEffectivelyMuted() ? 0 : 0.7;
    this.masterGain.connect(this.ctx.destination);
    this.initialized = true;
  }

  isEffectivelyMuted() {
    return this.muted || this.adMuted || this.bossMuted;
  }

  applyMasterMute() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.isEffectivelyMuted() ? 0 : 0.7;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
  }

  setMuted(muted) {
    this.muted = muted;
    this.applyMasterMute();
  }

  setAdMuted(adMuted) {
    this.adMuted = adMuted;
    this.applyMasterMute();
  }

  setBossMuted(bossMuted) {
    this.bossMuted = bossMuted;
    this.applyMasterMute();
  }

  startEngine() {
    this.init();
    if (!this.ctx || this.engineRunning) return;

    const now = this.ctx.currentTime;
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineGain = this.ctx.createGain();

    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'triangle';
    this.engineOsc1.frequency.setValueAtTime(55, now);
    this.engineOsc2.frequency.setValueAtTime(110, now);

    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(240, now);
    this.engineFilter.Q.setValueAtTime(2.5, now);

    this.engineGain.gain.setValueAtTime(0.0001, now);
    this.engineGain.gain.setTargetAtTime(0.14, now, 0.15);

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc1.start(now);
    this.engineOsc2.start(now);

    // Subtle soft brake pad / tire friction noise node
    const bufferSize = this.ctx.sampleRate * 1;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.brakeNoise = this.ctx.createBufferSource();
    this.brakeNoise.buffer = buffer;
    this.brakeNoise.loop = true;

    this.brakeFilter = this.ctx.createBiquadFilter();
    this.brakeFilter.type = 'bandpass';
    this.brakeFilter.frequency.setValueAtTime(620, now);
    this.brakeFilter.Q.setValueAtTime(1.4, now);

    this.brakeGain = this.ctx.createGain();
    this.brakeGain.gain.setValueAtTime(0.0001, now);

    this.brakeNoise.connect(this.brakeFilter);
    this.brakeFilter.connect(this.brakeGain);
    this.brakeGain.connect(this.masterGain);
    this.brakeNoise.start(now);

    this.engineRunning = true;
  }

  updateEngine(speedRatio, isBoosting, mode = 'car', isBraking = false) {
    if (!this.ctx || !this.engineRunning) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.6, speedRatio));
    const baseFreq = mode === 'bike' ? 72 : 48;
    const boostAdd = isBoosting ? (mode === 'bike' ? 38 : 26) : 0;
    const brakeDrop = isBraking ? (mode === 'bike' ? -18 : -14) : 0;
    const freq1 = Math.max(32, baseFreq + clamped * (mode === 'bike' ? 115 : 85) + boostAdd + brakeDrop);
    const freq2 = freq1 * (mode === 'bike' ? 2.02 : 1.5);
    const cutoff = isBraking
      ? 180 + clamped * 320
      : 220 + clamped * 650 + (isBoosting ? 550 : 0);
    const targetGain = isBraking ? 0.09 : isBoosting ? 0.19 : 0.12 + clamped * 0.03;

    this.engineOsc1.frequency.setTargetAtTime(freq1, now, 0.07);
    this.engineOsc2.frequency.setTargetAtTime(freq2, now, 0.07);
    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.08);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);

    if (this.brakeGain && this.brakeFilter) {
      const targetBrakeGain = isBraking && clamped > 0.08 ? 0.045 : 0.0001;
      this.brakeFilter.frequency.setTargetAtTime(480 + clamped * 280, now, 0.08);
      this.brakeGain.gain.setTargetAtTime(targetBrakeGain, now, 0.07);
    }
  }

  stopEngine() {
    if (!this.ctx || !this.engineRunning) return;
    const now = this.ctx.currentTime;
    try {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      if (this.brakeGain) {
        this.brakeGain.gain.setTargetAtTime(0.0001, now, 0.04);
      }
      const osc1 = this.engineOsc1;
      const osc2 = this.engineOsc2;
      const bNoise = this.brakeNoise;
      setTimeout(() => {
        try {
          osc1?.stop();
          osc2?.stop();
          bNoise?.stop();
          osc1?.disconnect();
          osc2?.disconnect();
          bNoise?.disconnect();
        } catch {
          // Ignore already stopped oscillators
        }
      }, 220);
    } catch {
      // Ignore cleanup errors
    }
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.brakeNoise = null;
    this.brakeFilter = null;
    this.brakeGain = null;
    this.engineRunning = false;
  }

  playCoin() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now); // B5
    osc.frequency.setValueAtTime(1318.51, now + 0.055); // E6

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  playNearMiss() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;

    // Filtered noise whoosh
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.28);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(450, now);
    filter.frequency.exponentialRampToValueAtTime(1900, now + 0.14);
    filter.frequency.exponentialRampToValueAtTime(350, now + 0.28);
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  playShieldPickup() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      gain.gain.setValueAtTime(0.001, now + idx * 0.045);
      gain.gain.linearRampToValueAtTime(0.16, now + idx * 0.045 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.26);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.27);
    });
  }

  playMagnetPickup() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(960, now + 0.22);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playShieldBreak() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.3);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.33);
  }

  playCrash() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;

    // Low impact thud
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    oscGain.gain.setValueAtTime(0.5, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.46);

    // Metallic crunch noise
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.45);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.45);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.45, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(now);
  }

  playClick() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playJumpLaunch() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.22);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playJumpLand() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playNitroPad() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880, 1174.66]; // D5 -> A5 -> D6
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      gain.gain.setValueAtTime(0.16, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.21);
    });
  }

  playPoliceSirenBurst() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.linearRampToValueAtTime(920, now + 0.22);
    osc.frequency.linearRampToValueAtTime(660, now + 0.44);
    osc.frequency.linearRampToValueAtTime(920, now + 0.66);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.74);
  }

  playNewRecord() {
    this.init();
    if (!this.ctx || this.isEffectivelyMuted()) return;
    const now = this.ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    fanfare.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      gain.gain.setValueAtTime(0.18, now + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.32);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.34);
    });
  }

  playMissionClaim() {
    this.playShieldPickup();
  }
}

export const soundEngine = new SoundEngine();
