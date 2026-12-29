// ============================================================================
// YOU FUCKING GOAT! — Cycles 1-10 Master Web Audio & Google Flow SFX Engine
// Features:
//  - Real Google Flow (Omni 1.2 Flash) slaps & goat bleats with peak onset slicer
//  - Stereo Panning (StereoPannerNode) based on screen X position
//  - Combo-scaled slap pitch excitement + loud Bud Spencer cinema punch mix
//  - Distinct foley for foam sword, sizzling sausage, paper flyer, bridge creak,
//    footsteps, low-HP warning, wave-clear GO chime, & Phase 3 urgent Boss BGM
//  - Persistent mute & master volume controls (+/-) via localStorage
// ============================================================================

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.tapeDrive = null;
    this.roomBus = null;
    this.bgmBus = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.volume = 0.88;
    try {
      this.muted = localStorage.getItem("yfg_muted") === "1";
      const savedVol = parseFloat(localStorage.getItem("yfg_volume"));
      if (!isNaN(savedVol) && savedVol >= 0.1 && savedVol <= 1.2) this.volume = savedVol;
    } catch (_) {}

    this.bgmTimer = null;
    this.bgmMode = null;
    this.bgmStep = 0;

    this.flowLoaded = false;
    this.slapBuffer = null;
    this.slapSlices = [];
    this.goatBuffer = null;
    this.goatSlices = [];
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();

    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 16;
    comp.ratio.value = 6;
    comp.attack.value = 0.002;
    comp.release.value = 0.12;

    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    comp.connect(this.master);
    this.master.connect(this.ctx.destination);

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 1.32;
    this.sfxBus.connect(comp);

    // 1970s Cinecitta analog tape drive
    this.tapeDrive = this.ctx.createWaveShaper();
    const curve = new Float32Array(512);
    for (let i = 0; i < 512; i++) {
      const x = (i * 2) / 512 - 1;
      curve[i] = Math.tanh(x * 3.1);
    }
    this.tapeDrive.curve = curve;
    this.tapeDrive.oversample = "2x";
    this.tapeDrive.connect(this.sfxBus);

    // Warm 1970s studio room slapback reverb
    const conv = this.ctx.createConvolver();
    const irLen = Math.floor(this.ctx.sampleRate * 0.25);
    const ir = this.ctx.createBuffer(2, irLen, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < irLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.8);
    }
    conv.buffer = ir;
    const revLP = this.ctx.createBiquadFilter();
    revLP.type = "lowpass";
    revLP.frequency.value = 2800;
    this.roomBus = this.ctx.createGain();
    this.roomBus.gain.value = 0.30;
    this.roomBus.connect(revLP);
    revLP.connect(conv);
    conv.connect(comp);

    const bgmLP = this.ctx.createBiquadFilter();
    bgmLP.type = "lowpass";
    bgmLP.frequency.value = 2500;
    this.bgmBus = this.ctx.createGain();
    this.bgmBus.gain.value = 0.15;
    this.bgmBus.connect(bgmLP);
    bgmLP.connect(comp);

    const len = Math.floor(this.ctx.sampleRate * 2.0);
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.loadFlowSFX();
  }

  toggleMute() {
    this.muted = !this.muted;
    try { localStorage.setItem("yfg_muted", this.muted ? "1" : "0"); } catch (_) {}
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  adjustVolume(delta) {
    this.volume = Math.max(0.15, Math.min(1.15, Math.round((this.volume + delta) * 20) / 20));
    try { localStorage.setItem("yfg_volume", String(this.volume)); } catch (_) {}
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
    return Math.round(this.volume * 100);
  }

  // Create a stereo-panned destination node (-1 left .. +1 right)
  _pannedDest(baseDest, pan = 0) {
    if (!this.ctx || !this.ctx.createStereoPanner || Math.abs(pan) < 0.04) return baseDest || this.sfxBus;
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    panner.connect(baseDest || this.sfxBus);
    return panner;
  }

  async loadFlowSFX() {
    if (this.flowLoaded || !this.ctx) return;
    this.flowLoaded = true;

    const loadOne = async (url, minGapSec, clipDurSec, leadInSec) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const buf = await this.ctx.decodeAudioData(arr);
        const slices = this._detectOnsetSlices(buf, minGapSec, clipDurSec, leadInSec);
        return { buf, slices };
      } catch (_) {
        return null;
      }
    };

    const [slaps, goat] = await Promise.all([
      loadOne("assets/sfx/slaps_flow.mp4", 0.75, 0.55, 0.025),
      loadOne("assets/sfx/goat_flow.mp4", 1.15, 1.05, 0.04)
    ]);

    if (slaps && slaps.slices.length > 0) {
      this.slapBuffer = slaps.buf;
      this.slapSlices = slaps.slices;
    }
    if (goat && goat.slices.length > 0) {
      this.goatBuffer = goat.buf;
      this.goatSlices = goat.slices;
    }
  }

  _detectOnsetSlices(buffer, minGapSec, clipDurSec, leadInSec) {
    const ch = buffer.getChannelData(0);
    const sr = buffer.sampleRate;
    const win = Math.max(1, Math.floor(sr * 0.02));
    const numW = Math.floor(ch.length / win);
    const rms = new Float32Array(numW);
    let maxRms = 0;

    for (let i = 0; i < numW; i++) {
      let sum = 0;
      const start = i * win;
      for (let j = 0; j < win; j++) { const v = ch[start + j]; sum += v * v; }
      const r = Math.sqrt(sum / win);
      rms[i] = r;
      if (r > maxRms) maxRms = r;
    }

    if (maxRms < 0.005) return [{ start: 0.2, dur: Math.min(clipDurSec, buffer.duration - 0.2) }];

    const thresh = maxRms * 0.30;
    const picked = [];
    const minGapW = Math.floor(minGapSec / 0.02);
    const cands = [];
    for (let i = 1; i < numW - 1; i++) {
      if (rms[i] >= thresh && rms[i] >= rms[i - 1] && rms[i] >= rms[i + 1]) {
        cands.push({ idx: i, val: rms[i] });
      }
    }
    cands.sort((a, b) => b.val - a.val);

    for (const c of cands) {
      if (picked.every((p) => Math.abs(p - c.idx) >= minGapW)) {
        let onset = c.idx;
        while (onset > 0 && rms[onset - 1] > c.val * 0.14 && (c.idx - onset) < 8) onset--;
        picked.push(onset);
        if (picked.length >= 4) break;
      }
    }
    if (picked.length === 0) picked.push(10);
    picked.sort((a, b) => a - b);

    return picked.map((idx) => {
      const s = Math.max(0, idx * 0.02 - leadInSec);
      const d = Math.min(clipDurSec, Math.max(0.18, buffer.duration - s));
      return { start: s, dur: d };
    });
  }

  _playBufferSlice(buffer, slice, gainVal = 1.0, rate = 1.0, pan = 0) {
    if (!this.ctx || !buffer || !slice) return false;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.008);
    g.gain.setValueAtTime(gainVal, t + Math.max(0.05, slice.dur - 0.06));
    g.gain.exponentialRampToValueAtTime(0.001, t + slice.dur);
    src.connect(g);
    g.connect(this._pannedDest(this.sfxBus, pan));
    src.start(t, slice.start, slice.dur);
    return true;
  }

  _noise(start, dur, filterType, f0, f1, q, peak, dest, attack = 0.002) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(f0, start);
    if (f1 && f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), start + dur);
    flt.Q.setValueAtTime(q, start);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(dest || this.sfxBus);
    src.start(start, Math.random() * 0.6);
    src.stop(start + dur + 0.03);
  }

  _tone(start, dur, type, f0, f1, peak, dest, attack = 0.003) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    if (f1 !== null && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(22, f1), start + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(dest || this.sfxBus);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  // Loud Bud Spencer Movie Slap with stereo pan & combo pitch excitement!
  playSlap(level = 1, pan = 0, combo = 1) {
    this.init();
    if (!this.ctx) return;
    const comboLift = 1 + Math.min(8, Math.max(0, combo - 1)) * 0.025;

    if (this.slapBuffer && this.slapSlices.length > 0) {
      const idx = Math.min(this.slapSlices.length - 1, Math.max(0, level - 1));
      const rate = (level === 3 ? 0.92 : (level === 2 ? 0.98 : 1.05)) * comboLift * (0.96 + Math.random() * 0.08);
      const vol = level === 3 ? 2.55 : (level === 2 ? 2.15 : 1.80);
      this._playBufferSlice(this.slapBuffer, this.slapSlices[idx], vol, rate, pan);
      if (level >= 2) {
        const dest = this._pannedDest(this.tapeDrive || this.sfxBus, pan);
        this._tone(this.ctx.currentTime, level === 3 ? 0.24 : 0.14, "sine", level === 3 ? 124 : 142, 26, level === 3 ? 1.18 : 0.68, dest, 0.002);
      }
      return;
    }

    const t = this.ctx.currentTime;
    const p = (0.92 + Math.random() * 0.16) * comboLift;
    const drive = this._pannedDest(this.tapeDrive || this.sfxBus, pan);

    if (level === 1) {
      this._noise(t, 0.026, "bandpass", 2950 * p, 1150, 1.3, 1.85, drive, 0.001);
      this._noise(t, 0.016, "highpass", 4400 * p, 2400, 0.6, 1.25, drive, 0.001);
      this._tone(t + 0.002, 0.095, "sine", 162 * p, 44, 1.45, drive, 0.002);
    } else if (level === 2) {
      this._noise(t, 0.042, "bandpass", 2300 * p, 640, 1.15, 2.0, drive, 0.001);
      this._tone(t + 0.002, 0.135, "sine", 142 * p, 34, 1.65, drive, 0.002);
      this._tone(t + 0.005, 0.052, "triangle", 335 * p, 160, 0.65, drive, 0.002);
    } else {
      this._noise(t, 0.058, "bandpass", 2500 * p, 520, 0.95, 2.2, drive, 0.001);
      this._tone(t, 0.26, "sine", 132 * p, 24, 1.95, drive, 0.002);
      this._tone(t + 0.006, 0.075, "triangle", 290 * p, 130, 0.90, drive, 0.002);
      this._noise(t + 0.034, 0.085, "bandpass", 1700 * p, 420, 1.1, 1.25, this.roomBus || drive, 0.002);
    }
  }

  playKick(pan = 0) {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const drive = this._pannedDest(this.tapeDrive || this.sfxBus, pan);
    this._noise(t, 0.052, "bandpass", 980, 240, 1.0, 1.55, drive, 0.001);
    this._tone(t, 0.16, "sine", 122, 28, 1.68, drive, 0.002);
    this._tone(t + 0.004, 0.058, "triangle", 230, 92, 0.58, drive, 0.002);
  }

  playGoatBleat(pan = 0) {
    this.init();
    if (!this.ctx) return;
    if (this.goatBuffer && this.goatSlices.length > 0) {
      const slice = this.goatSlices[Math.floor(Math.random() * this.goatSlices.length)];
      const rate = 0.92 + Math.random() * 0.18;
      this._playBufferSlice(this.goatBuffer, slice, 1.42, rate, pan);
      return;
    }

    const t = this.ctx.currentTime;
    const dur = 0.56 + Math.random() * 0.12;
    const basePitch = 285 + Math.random() * 68;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(basePitch * 0.92, t);
    osc.frequency.linearRampToValueAtTime(basePitch * 1.18, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(basePitch * 0.84, t + dur);

    const pLfo = this.ctx.createOscillator();
    const pLfoG = this.ctx.createGain();
    pLfo.frequency.value = 16.5; pLfoG.gain.value = 16;
    pLfo.connect(pLfoG); pLfoG.connect(osc.frequency);

    const mix = this.ctx.createGain(); mix.gain.value = 0.65;
    [{ freq: 640, q: 4.8, g: 0.95 }, { freq: 1580, q: 6.5, g: 1.15 }, { freq: 2720, q: 5.5, g: 0.55 }].forEach((f) => {
      const bp = this.ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f.freq; bp.Q.value = f.q;
      const fg = this.ctx.createGain(); fg.gain.value = f.g;
      osc.connect(bp); bp.connect(fg); fg.connect(mix);
    });
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.78, t + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    mix.connect(env); env.connect(this._pannedDest(this.sfxBus, pan));
    osc.start(t); pLfo.start(t);
    osc.stop(t + dur + 0.04); pLfo.stop(t + dur + 0.04);
  }

  // Distinct character & prop foley (Cycles 4-8)
  playFoamSword(pan = 0) {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const d = this._pannedDest(this.sfxBus, pan);
    this._tone(t, 0.14, "sine", 540, 260, 0.34, d);
    this._noise(t, 0.10, "bandpass", 1200, 480, 2.0, 0.30, d);
  }

  playSausageToss(pan = 0) {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const d = this._pannedDest(this.sfxBus, pan);
    this._noise(t, 0.14, "highpass", 3600, 5200, 0.9, 0.28, d); // sizzle!
    this._tone(t, 0.11, "triangle", 260, 420, 0.24, d);
  }

  playFlyerFlutter(pan = 0) {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const d = this._pannedDest(this.sfxBus, pan);
    this._noise(t, 0.09, "bandpass", 2600, 1400, 2.5, 0.28, d);
  }

  playBridgeTwang() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(t, 0.36, "sawtooth", 145, 72, 0.42);
    this._tone(t + 0.02, 0.28, "triangle", 390, 180, 0.32);
  }

  playFootstep() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.032, "lowpass", 420, 160, 1.0, 0.14);
  }

  playDash() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.12, "bandpass", 800, 2600, 1.8, 0.38);
  }

  playWaveGoChime() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(t, 0.09, "square", 659, 659, 0.22);
    this._tone(t + 0.10, 0.18, "square", 880, 920, 0.25);
  }

  playLowHpWarn() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(t, 0.09, "sine", 520, 380, 0.22);
  }

  playWhoosh() {
    this.init();
    if (!this.ctx) return;
    this._noise(this.ctx.currentTime, 0.085, "bandpass", 580, 1950, 2.1, 0.30);
  }

  playGrab() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.06, "bandpass", 1100, 520, 1.6, 0.42);
    this._tone(t, 0.07, "triangle", 190, 110, 0.35);
  }

  playDizzyTwinkle() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [987, 1318, 1568].forEach((f, i) => this._tone(t + i * 0.045, 0.12, "sine", f, f * 1.04, 0.16));
  }

  playBoing() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(590, t + 0.14);
    osc.frequency.exponentialRampToValueAtTime(230, t + 0.28);
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    lfo.frequency.value = 26; lfoG.gain.value = 34;
    lfo.connect(lfoG); lfoG.connect(osc.frequency);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.42, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
    osc.connect(g); g.connect(this.sfxBus);
    osc.start(t); lfo.start(t);
    osc.stop(t + 0.32); lfo.stop(t + 0.32);
  }

  playParry(perfect = false) {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(t, 0.08, "triangle", 640, 1320, 0.55);
    this._tone(t + 0.03, 0.15, "sine", 1046, 1568, 0.42);
    if (perfect) this._tone(t + 0.06, 0.20, "triangle", 1568, 2093, 0.34);
  }

  playJump() {
    this.init();
    if (!this.ctx) return;
    this._tone(this.ctx.currentTime, 0.13, "triangle", 185, 470, 0.24);
  }

  playMumble() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = 140 + Math.random() * 95;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.linearRampToValueAtTime(f * (0.85 + Math.random() * 0.3), t + 0.055);
    const bp = this.ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 950; bp.Q.value = 2.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(bp); bp.connect(g); g.connect(this.sfxBus);
    osc.start(t); osc.stop(t + 0.07);
  }

  playShoutSpecial() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.36, "bandpass", 1450, 320, 1.2, 1.25, this.tapeDrive || this.sfxBus);
    [220, 330, 440, 660].forEach((freq, i) => this._tone(t + i * 0.03, 0.42, "sawtooth", freq, freq * 0.55, 0.32));
    this._tone(t + 0.08, 0.52, "triangle", 150, 40, 1.05);
  }

  playConfettiPop() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.14, "highpass", 1800, 4200, 1.0, 0.62);
    this._tone(t, 0.10, "sine", 520, 1200, 0.34);
  }

  playWindGust() {
    this.init();
    if (!this.ctx) return;
    this._noise(this.ctx.currentTime, 1.15, "bandpass", 310, 920, 2.4, 0.38);
  }

  playPickup() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523, 659, 784, 1046].forEach((f, i) => this._tone(t + i * 0.055, 0.12, "triangle", f, f * 1.03, 0.32));
  }

  playCountdownReset() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(t, 0.08, "square", 440, 220, 0.22);
    this._tone(t + 0.09, 0.14, "square", 280, 180, 0.22);
  }

  playVictoryFanfare() {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [523, 659, 784, 1046, 784, 1046];
    const durs  = [0.11, 0.11, 0.11, 0.22, 0.11, 0.36];
    let cur = t;
    notes.forEach((f, i) => {
      this._tone(cur, durs[i], "square", f, f, 0.24);
      this._tone(cur, durs[i], "triangle", f / 2, f / 2, 0.28);
      cur += durs[i] + 0.02;
    });
  }

  startBGM(mode) {
    this.init();
    if (this.bgmMode === mode && this.bgmTimer) return;
    this.stopBGM();
    this.bgmMode = mode;
    this.bgmStep = 0;

    const patterns = {
      menu: {
        tempo: 185,
        lead: [330, 0, 392, 440, 523, 0, 440, 392, 330, 0, 294, 330, 392, 0, 0, 0],
        bass: [131, 0, 131, 165, 196, 0, 165, 147, 131, 0, 147, 165, 196, 0, 147, 0]
      },
      stage: {
        tempo: 150,
        lead: [330, 392, 440, 0, 523, 440, 392, 330, 294, 330, 392, 0, 440, 392, 330, 294],
        bass: [110, 110, 165, 110, 131, 131, 165, 131, 147, 147, 196, 147, 165, 165, 196, 165]
      },
      boss: {
        tempo: 128,
        lead: [440, 0, 466, 440, 392, 0, 349, 392, 440, 523, 587, 523, 466, 440, 392, 349],
        bass: [110, 110, 116, 110, 98, 98, 110, 98, 110, 131, 147, 131, 116, 110, 98, 87]
      },
      boss_phase3: {
        tempo: 106, // Urgent wind-storm finale tempo!
        lead: [440, 523, 587, 523, 466, 440, 392, 440, 523, 587, 659, 587, 523, 466, 440, 392],
        bass: [110, 110, 131, 110, 116, 116, 131, 116, 131, 131, 147, 131, 116, 110, 98, 110]
      }
    };
    const pat = patterns[mode] || patterns.stage;

    this.bgmTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
      const t = this.ctx.currentTime;
      const idx = this.bgmStep % pat.lead.length;
      const lf = pat.lead[idx];
      const bf = pat.bass[idx];
      if (lf > 0) this._tone(t, 0.10, "square", lf, lf, 0.16, this.bgmBus);
      if (bf > 0) this._tone(t, 0.11, "triangle", bf, bf * 0.98, 0.28, this.bgmBus);
      if (idx % 4 === 0) this._tone(t, 0.06, "sine", 110, 45, 0.34, this.bgmBus);
      if (idx % 4 === 2) this._noise(t, 0.04, "highpass", 3500, 1800, 1.0, 0.15, this.bgmBus);
      this.bgmStep++;
    }, pat.tempo);
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.bgmMode = null;
  }
}

window.SFX = new SoundEngine();
