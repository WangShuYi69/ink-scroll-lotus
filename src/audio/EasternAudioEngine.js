/**
 * EasternAudioEngine.js
 * Procedural Web Audio API Eastern soundscape (东方雅乐声景):
 * - Guqin / Guzheng pentatonic harmonics (古琴泛音 — 宫商角徵羽)
 * - Twin Lotus rolling 5-note Guqin arpeggio (并蒂莲清越琶音)
 * - Acoustic pond water drop & subtle ambient Jiangnan drizzle (池面水滴与烟雨细声)
 * - Whisper-soft brush gliding on raw Xuan paper (纸笔沙沙微韵)
 * - Distant misty startled bird calls (远鸟轻鸣)
 * - Clear transitions: Breeze whoosh / Rain shower wash / Deep mountain cloud gong
 */

const PENTATONIC = [
  293.66, 329.63, 369.99, 440.0, 493.88,
  587.33, 659.25, 739.99, 880.0, 987.77,
];

export class EasternAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbSend = null;
    this.noiseBuffer = null;

    this.brushSource = null;
    this.brushFilter = null;
    this.brushGain = null;
    this.brushDecayTimer = null;

    // Ambient Jiangnan rain loop
    this.rainSource = null;
    this.rainGain = null;
    this.rainEnabled = false;
    this.rainPlinkTimer = null;

    this.muted = false;
    this.initialized = false;
    this.lastNoteIndex = 3;
  }

  ensureStarted() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this._setupReverb();
      this._createNoiseBuffer();
      this._setupBrushWhisper();
      this._setupAmbientRain();

      this.initialized = true;
      if (this.rainEnabled) {
        this.setRainAmbient(true);
      }
    } catch {
      this.initialized = false;
    }
  }

  _setupReverb() {
    const ctx = this.ctx;
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.42;

    const delayL = ctx.createDelay(1.0);
    const delayR = ctx.createDelay(1.0);
    delayL.delayTime.value = 0.27;
    delayR.delayTime.value = 0.39;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.42;
    fbR.gain.value = 0.38;

    const dampL = ctx.createBiquadFilter();
    const dampR = ctx.createBiquadFilter();
    dampL.type = 'lowpass';
    dampR.type = 'lowpass';
    dampL.frequency.value = 2400;
    dampR.frequency.value = 2100;

    const merger = ctx.createChannelMerger(2);

    this.reverbSend.connect(delayL);
    this.reverbSend.connect(delayR);

    delayL.connect(dampL);
    dampL.connect(fbL);
    fbL.connect(delayR);

    delayR.connect(dampR);
    dampR.connect(fbR);
    fbR.connect(delayL);

    dampL.connect(merger, 0, 0);
    dampR.connect(merger, 0, 1);

    const wetOut = ctx.createGain();
    wetOut.gain.value = 0.58;
    merger.connect(wetOut);
    wetOut.connect(this.masterGain);
  }

  _createNoiseBuffer() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.14) * 0.6;
    }
    this.noiseBuffer = buffer;
  }

  _setupBrushWhisper() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1350;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.brushSource = src;
    this.brushFilter = filter;
    this.brushGain = gain;
  }

  _setupAmbientRain() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 620;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3400;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(hp);
    hp.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.rainSource = src;
    this.rainGain = gain;
  }

  /**
   * Soft continuous Jiangnan misty rain ambience + occasional quiet pond droplets.
   */
  setRainAmbient(enabled) {
    this.rainEnabled = Boolean(enabled);
    if (this.rainPlinkTimer) {
      clearInterval(this.rainPlinkTimer);
      this.rainPlinkTimer = null;
    }

    if (this.initialized && this.ctx && this.rainGain) {
      const now = this.ctx.currentTime;
      this.rainGain.gain.cancelScheduledValues(now);
      this.rainGain.gain.setTargetAtTime(this.rainEnabled ? 0.036 : 0.0001, now, 0.35);

      if (this.rainEnabled) {
        this.rainPlinkTimer = setInterval(() => {
          if (!this.muted && this.rainEnabled && this.ctx && this.ctx.state === 'running') {
            if (Math.random() < 0.62) {
              this._playWaterDrop(this.ctx.currentTime, 0.045, 760 + Math.random() * 440);
            }
          }
        }, 560);
      }
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, now, 0.04);
    }
  }

  isMuted() {
    return this.muted;
  }

  pulseBrush(speed = 0.2, style = 'ink') {
    if (this.muted) return;
    this.ensureStarted();
    if (!this.ctx || !this.brushGain) return;

    const now = this.ctx.currentTime;
    const s = Math.min(1, speed / 1.4);
    const baseFreq = style === 'bamboo' ? 1150 : style === 'plum' ? 1480 : 920;
    const targetGain = 0.012 + s * 0.036;
    const targetFreq = baseFreq + s * 1650;

    this.brushFilter.frequency.setTargetAtTime(targetFreq, now, 0.05);
    this.brushGain.gain.setTargetAtTime(targetGain, now, 0.04);

    if (this.brushDecayTimer) clearTimeout(this.brushDecayTimer);
    this.brushDecayTimer = setTimeout(() => {
      if (this.ctx && this.brushGain) {
        this.brushGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.09);
      }
    }, 95);
  }

  playLotusBloom(birdCount = 2) {
    if (this.muted) return;
    this.ensureStarted();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    this._playWaterDrop(now);

    const stepChoices = [-2, -1, 1, 2, 3];
    const step = stepChoices[Math.floor(Math.random() * stepChoices.length)];
    this.lastNoteIndex = Math.max(
      1,
      Math.min(PENTATONIC.length - 2, this.lastNoteIndex + step)
    );
    const primaryFreq = PENTATONIC[this.lastNoteIndex];
    this._playGuqinPluck(primaryFreq, now + 0.04, 0.24, 2.4);

    if (Math.random() < 0.7) {
      const graceIdx = Math.min(PENTATONIC.length - 1, this.lastNoteIndex + 2);
      this._playGuqinPluck(PENTATONIC[graceIdx], now + 0.19, 0.12, 2.1);
    }

    if (birdCount > 0) {
      this._playDistantBird(now + 0.34);
      if (birdCount >= 2 && Math.random() < 0.55) {
        this._playDistantBird(now + 0.66, 1.12);
      }
    }
  }

  /**
   * Celebratory cascading 5-note Guqin arpeggio for Twin Lotus (并蒂双莲古琴琶音).
   */
  playTwinLotusBloom() {
    if (this.muted) return;
    this.ensureStarted();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    this._playWaterDrop(now, 0.2, 420);
    this._playWaterDrop(now + 0.09, 0.12, 620);

    const arpeggio = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
    arpeggio.forEach((freq, idx) => {
      this._playGuqinPluck(freq, now + 0.04 + idx * 0.085, 0.19 - idx * 0.015, 2.9);
    });

    this._playDistantBird(now + 0.36, 1.0);
    this._playDistantBird(now + 0.62, 1.16);
    this._playDistantBird(now + 0.88, 0.94);
  }

  /**
   * Subtle crystalline Guqin harmonic when inscribing a poem or changing seal/theme.
   */
  playPoeticChime(high = false) {
    if (this.muted) return;
    this.ensureStarted();
    if (!this.ctx) return;
    const freq = high ? 739.99 : 587.33;
    this._playGuqinPluck(freq, this.ctx.currentTime, 0.13, 1.85);
  }

  _playWaterDrop(time, vol = 0.16, baseOverride = null) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';

    const base = baseOverride ?? 460 + Math.random() * 140;
    osc.frequency.setValueAtTime(base, time);
    osc.frequency.exponentialRampToValueAtTime(base * 2.45, time + 0.068);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.reverbSend);

    osc.start(time);
    osc.stop(time + 0.16);
  }

  _playGuqinPluck(freq, time, volume = 0.22, duration = 2.3) {
    const ctx = this.ctx;

    const harmonics = [
      { mult: 1, type: 'triangle', amp: 0.68, decay: duration },
      { mult: 2, type: 'sine', amp: 0.26, decay: duration * 0.72 },
      { mult: 3, type: 'sine', amp: 0.09, decay: duration * 0.45 },
    ];

    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(Math.min(4800, freq * 6.5), time);
    bodyFilter.frequency.exponentialRampToValueAtTime(
      Math.max(520, freq * 1.4),
      time + duration * 0.65
    );

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(volume, time);

    bodyFilter.connect(outGain);
    outGain.connect(this.masterGain);
    outGain.connect(this.reverbSend);

    for (const h of harmonics) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = h.type;

      const targetF = freq * h.mult;
      osc.frequency.setValueAtTime(targetF * 0.988, time);
      osc.frequency.exponentialRampToValueAtTime(targetF, time + 0.055);

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(h.amp, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, time + h.decay);

      osc.connect(g);
      g.connect(bodyFilter);
      osc.start(time);
      osc.stop(time + h.decay + 0.05);
    }
  }

  _playDistantBird(time, pitchScale = 1.0) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';

    const f0 = (1950 + Math.random() * 320) * pitchScale;
    osc.frequency.setValueAtTime(f0, time);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.24, time + 0.055);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.92, time + 0.14);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.028, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);

    osc.connect(gain);
    gain.connect(this.reverbSend);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  /**
   * Plays bespoke audio for the 3 clear transitions: 'wind' (清风), 'rain' (雨洗), 'cloud' (云卷).
   */
  playWindClear(direction = 1, mode = 'wind') {
    if (this.muted) return;
    this.ensureStarted();
    if (!this.ctx || !this.noiseBuffer) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 2.15;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (mode === 'rain') {
      // Silky rushing Jiangnan rain shower + sparkling scattered droplets
      filter.type = 'bandpass';
      filter.Q.value = 0.85;
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.linearRampToValueAtTime(2400, now + 0.8);
      filter.frequency.linearRampToValueAtTime(1100, now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      for (let i = 0; i < 6; i++) {
        this._playWaterDrop(now + 0.15 + i * 0.22, 0.09, 520 + Math.random() * 520);
      }
    } else if (mode === 'cloud') {
      // Deep mountain mist wind + serene distant low bronze chime
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.85);
      filter.frequency.exponentialRampToValueAtTime(180, now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      this._playGuqinPluck(293.66, now + 0.14, 0.2, 2.8);
      this._playGuqinPluck(440.0, now + 0.42, 0.12, 2.4);
    } else {
      // Clear stereo-sweeping breeze + high pentatonic wind chimes
      filter.type = 'bandpass';
      filter.Q.value = 2.6;
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(1180, now + 0.65);
      filter.frequency.exponentialRampToValueAtTime(280, now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      [880.0, 739.99, 587.33].forEach((f, idx) => {
        this._playGuqinPluck(f, now + 0.12 + idx * 0.16, 0.085, 1.9);
      });
    }

    src.connect(filter);
    filter.connect(gain);

    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      const startPan = direction >= 0 ? -0.75 : 0.75;
      panner.pan.setValueAtTime(startPan, now);
      panner.pan.linearRampToValueAtTime(-startPan, now + dur * 0.9);
      gain.connect(panner);
      panner.connect(this.masterGain);
      panner.connect(this.reverbSend);
    } else {
      gain.connect(this.masterGain);
      gain.connect(this.reverbSend);
    }

    src.start(now);
    src.stop(now + dur + 0.05);
  }
}
