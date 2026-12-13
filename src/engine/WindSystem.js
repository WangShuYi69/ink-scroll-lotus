/**
 * WindSystem.js
 * Three poetic Eastern canvas-clearing transitions (重画三韵):
 * 1. 'wind'  — 一阵清风吹散: Directional ink-smoke wisps, swirling translucent rouge petals, breeze silk lines
 * 2. 'rain'  — 江南烟雨洇洗: Sudden misty shower + blooming watery wash-rings diluting all ink & lotuses softly into paper
 * 3. 'cloud' — 墨云漫卷换新: Billowing layered Song-style misty ink clouds rolling across the scroll to unveil fresh paper
 */

export const CLEAR_MODES = {
  wind: { id: 'wind', label: '一阵清风', short: '清风', desc: '墨韵化烟 · 落英随风归素白' },
  rain: { id: 'rain', label: '烟雨洇洗', short: '雨洗', desc: '细雨斜落 · 墨痕水晕融宣纸' },
  cloud: { id: 'cloud', label: '墨云漫卷', short: '云卷', desc: '云岚漫过 · 雾散重展新宣纸' },
};

export class WindSystem {
  constructor() {
    this.active = false;
    this.mode = 'wind';
    this.theme = 'day';
    this.age = 0;
    this.duration = 2.1;
    this.direction = 1;
    this.width = 1280;
    this.height = 720;

    // Wind mode pools
    this.smokeParticles = [];
    this.petals = [];
    this.ribbons = [];

    // Rain-wash mode pools
    this.showerDrops = [];
    this.washRings = [];

    // Cloud-roll mode pools
    this.clouds = [];
    this.cloudClearedCanvas = false;

    this.onComplete = null;
  }

  setMode(mode) {
    if (CLEAR_MODES[mode]) {
      this.mode = mode;
    }
  }

  getMode() {
    return this.mode;
  }

  setTheme(theme) {
    this.theme = theme === 'night' ? 'night' : 'day';
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  trigger({
    mode = null,
    direction = 1,
    brushSystem,
    lotusSystem,
    birdSystem,
    koiSystem,
    dragonflySystem,
    onComplete = null,
  }) {
    if (mode && CLEAR_MODES[mode]) {
      this.mode = mode;
    }
    this.active = true;
    this.age = 0;
    this.direction = direction >= 0 ? 1 : -1;
    this.onComplete = onComplete;

    this.smokeParticles = [];
    this.petals = [];
    this.ribbons = [];
    this.showerDrops = [];
    this.washRings = [];
    this.clouds = [];
    this.cloudClearedCanvas = false;

    if (birdSystem) birdSystem.accelerateWithWind(this.direction);
    if (koiSystem) koiSystem.nudgeByWind(this.direction);
    if (dragonflySystem) dragonflySystem.startleAll(this.direction);

    if (this.mode === 'rain') {
      this.duration = 2.25;
      this._initRainWash();
    } else if (this.mode === 'cloud') {
      this.duration = 2.3;
      this._initCloudRoll();
    } else {
      this.duration = 2.05;
      this._initWindClear(brushSystem, lotusSystem);
    }
  }

  _initWindClear(brushSystem, lotusSystem) {
    const inkSamples = brushSystem ? brushSystem.sampleInkParticles(280) : [];
    for (const s of inkSamples) {
      const normX = this.direction >= 0 ? s.x / this.width : (this.width - s.x) / this.width;
      this.smokeParticles.push({
        x: s.x,
        y: s.y,
        r: s.r,
        g: s.g,
        b: s.b,
        baseAlpha: Math.min(0.68, s.a * 0.72),
        size: 6 + Math.random() * 14,
        stretch: 1.4 + Math.random() * 2.2,
        vx: (260 + Math.random() * 340) * this.direction,
        vy: -(18 + Math.random() * 75),
        swirlFreq: 2.2 + Math.random() * 3.0,
        swirlAmp: 18 + Math.random() * 44,
        phase: Math.random() * Math.PI * 2,
        triggerTime: normX * 0.85,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.65,
      });
    }

    const detached = lotusSystem ? lotusSystem.extractWindPetals() : [];
    for (const p of detached) {
      const normX = this.direction >= 0 ? p.x / this.width : (this.width - p.x) / this.width;
      this.petals.push({
        x: p.x,
        y: p.y,
        length: p.length,
        width: p.width,
        angle: p.angle,
        spin: (Math.random() - 0.5) * 6.5,
        tumble: Math.random() * Math.PI * 2,
        tumbleSpeed: 3.5 + Math.random() * 4.5,
        rougeIntensity: p.rougeIntensity,
        isLeafFlecks: p.isLeafFlecks,
        vx: (320 + Math.random() * 360) * this.direction,
        vy: -(45 + Math.random() * 115),
        liftFreq: 2.8 + Math.random() * 2.4,
        liftAmp: 38 + Math.random() * 58,
        phase: Math.random() * Math.PI * 2,
        triggerTime: Math.max(0, normX * 0.82 - 0.04),
        life: 0,
        maxLife: 1.25 + Math.random() * 0.65,
      });
    }

    for (let i = 0; i < 5; i++) {
      this.ribbons.push({
        baseY: this.height * (0.16 + (i / 4) * 0.68 + (Math.random() - 0.5) * 0.06),
        amp: 24 + Math.random() * 46,
        freq: 0.0045 + Math.random() * 0.0035,
        phase: Math.random() * Math.PI * 2,
        delay: i * 0.09,
        duration: 1.15 + Math.random() * 0.35,
        alpha: 0.09 + Math.random() * 0.08,
        width: 1.2 + Math.random() * 1.4,
      });
    }
  }

  _initRainWash() {
    for (let i = 0; i < 150; i++) {
      this.showerDrops.push({
        x: Math.random() * (this.width + 240) - 120,
        y: Math.random() * this.height - this.height * 0.3,
        len: 24 + Math.random() * 38,
        speed: 780 + Math.random() * 420,
        alpha: 0.14 + Math.random() * 0.2,
      });
    }
    for (let i = 0; i < 34; i++) {
      this.washRings.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        delay: Math.random() * 1.1,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.55,
        maxR: 48 + Math.random() * 115,
      });
    }
  }

  _initCloudRoll() {
    // Layered grand Song misty clouds rolling smoothly across the scroll
    const count = 26;
    for (let i = 0; i < count; i++) {
      const yFrac = (i / (count - 1)) * 1.15 - 0.08;
      const radius = Math.max(this.width, this.height) * (0.19 + Math.random() * 0.16);
      const stagger = (Math.random() - 0.5) * this.width * 0.36;
      const startX =
        this.direction >= 0
          ? -radius * 1.4 + stagger
          : this.width + radius * 1.4 + stagger;
      const endX =
        this.direction >= 0
          ? this.width + radius * 1.7 + stagger
          : -radius * 1.7 + stagger;

      this.clouds.push({
        startX,
        endX,
        y: yFrac * this.height + (Math.random() - 0.5) * 60,
        radius,
        aspect: 1.45 + Math.random() * 0.55,
        tone: Math.random(), // mixes soft paper mist & subtle pale ink cloud depth
        bobPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, brushSystem, lotusSystem) {
    if (!this.active) return;

    this.age += dt;

    if (this.mode === 'rain') {
      this._updateRainWash(dt, brushSystem, lotusSystem);
    } else if (this.mode === 'cloud') {
      this._updateCloudRoll(dt, brushSystem, lotusSystem);
    } else {
      this._updateWindClear(dt, brushSystem, lotusSystem);
    }

    if (this.age >= this.duration) {
      if (brushSystem) brushSystem.clearAll();
      if (lotusSystem) lotusSystem.clearAll();
      this.active = false;
      this.smokeParticles = [];
      this.petals = [];
      this.ribbons = [];
      this.showerDrops = [];
      this.washRings = [];
      this.clouds = [];
      if (this.onComplete) {
        const cb = this.onComplete;
        this.onComplete = null;
        cb();
      }
    }
  }

  _updateWindClear(dt, brushSystem, lotusSystem) {
    const sweepProgress = Math.min(1.25, this.age / 1.05);
    const featherWidth = Math.max(180, this.width * 0.24);
    const frontX =
      this.direction >= 0
        ? -featherWidth * 0.4 + sweepProgress * (this.width + featherWidth * 1.1)
        : this.width + featherWidth * 0.4 - sweepProgress * (this.width + featherWidth * 1.1);

    if (brushSystem && sweepProgress <= 1.2) {
      brushSystem.eraseBehindWindFront(frontX, this.direction, featherWidth);
    }
    if (lotusSystem && sweepProgress <= 1.2) {
      lotusSystem.applyWindFront(frontX, this.direction, featherWidth);
    }

    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const s = this.smokeParticles[i];
      if (this.age < s.triggerTime) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.smokeParticles.splice(i, 1);
        continue;
      }
      const lp = s.life / s.maxLife;
      const accel = 0.55 + lp * 1.15;
      s.x += s.vx * accel * dt;
      s.y += (s.vy + Math.sin(s.life * s.swirlFreq + s.phase) * s.swirlAmp) * dt;
      s.size += dt * 16;
      s.stretch += dt * 2.4;
    }

    for (let i = this.petals.length - 1; i >= 0; i--) {
      const p = this.petals[i];
      if (this.age < p.triggerTime) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.petals.splice(i, 1);
        continue;
      }
      const lp = p.life / p.maxLife;
      const accel = 0.65 + lp * 1.25;
      p.x += p.vx * accel * dt;
      p.y += (p.vy * (1 - lp * 0.6) + Math.sin(p.life * p.liftFreq + p.phase) * p.liftAmp) * dt;
      p.angle += p.spin * dt;
      p.tumble += p.tumbleSpeed * dt;
    }
  }

  _updateRainWash(dt, brushSystem, lotusSystem) {
    const p = Math.min(1, this.age / this.duration);

    // Advance pouring slanted rain threads
    for (const d of this.showerDrops) {
      d.x -= d.speed * 0.2 * dt;
      d.y += d.speed * dt;
      if (d.y > this.height + 40) {
        d.y = -40 - Math.random() * 80;
        d.x = Math.random() * (this.width + 240) - 60;
      }
    }

    // Advance watery wash blooms
    for (const r of this.washRings) {
      if (this.age > r.delay) {
        r.life += dt;
      }
    }

    // Progressively dilute ink canvas & fade lotuses softly into wet paper!
    if (brushSystem && p > 0.12) {
      brushSystem.diluteUniformly(dt * (1.2 + p * 2.8));
    }
    if (lotusSystem) {
      const lotusAlpha = Math.max(0, 1 - Math.pow(Math.max(0, (p - 0.1) / 0.72), 1.45));
      lotusSystem.setUniformFade(lotusAlpha);
    }
  }

  _updateCloudRoll(dt, brushSystem, lotusSystem) {
    const p = Math.min(1, this.age / this.duration);
    // Erase canvas smoothly right behind the rolling dense cloud curtain!
    const sweepProgress = Math.min(1.25, Math.max(0, (p - 0.1) / 0.65));
    const featherWidth = Math.max(260, this.width * 0.34);
    const frontX =
      this.direction >= 0
        ? -featherWidth * 0.3 + sweepProgress * (this.width + featherWidth)
        : this.width + featherWidth * 0.3 - sweepProgress * (this.width + featherWidth);

    if (p > 0.12 && p < 0.85) {
      if (brushSystem) brushSystem.eraseBehindWindFront(frontX, this.direction, featherWidth);
      if (lotusSystem) lotusSystem.applyWindFront(frontX, this.direction, featherWidth);
    } else if (p >= 0.85 && !this.cloudClearedCanvas) {
      if (brushSystem) brushSystem.clearAll();
      if (lotusSystem) lotusSystem.clearAll();
      this.cloudClearedCanvas = true;
    }
  }

  render(ctx) {
    if (!this.active) return;

    if (this.mode === 'rain') {
      this._renderRainWash(ctx);
    } else if (this.mode === 'cloud') {
      this._renderCloudRoll(ctx);
    } else {
      this._renderWindClear(ctx);
    }
  }

  _renderWindClear(ctx) {
    const isNight = this.theme === 'night';

    // 1. Breeze silk ribbons
    for (const r of this.ribbons) {
      const t = (this.age - r.delay) / r.duration;
      if (t <= 0 || t >= 1) continue;
      const alpha = r.alpha * Math.sin(t * Math.PI);
      const head =
        this.direction >= 0
          ? -120 + t * (this.width + 380)
          : this.width + 120 - t * (this.width + 380);
      const tailLen = 220 + Math.sin(t * Math.PI) * 180;

      ctx.save();
      ctx.beginPath();
      const segs = 28;
      for (let i = 0; i <= segs; i++) {
        const frac = i / segs;
        const px = head - this.direction * frac * tailLen;
        const py =
          r.baseY +
          Math.sin(px * r.freq + r.phase + this.age * 2.2) * r.amp -
          (1 - frac) * 18;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }

      const [rc, gc, bc] = isNight ? [176, 212, 222] : [92, 108, 102];
      const grad = ctx.createLinearGradient(head, r.baseY, head - this.direction * tailLen, r.baseY);
      grad.addColorStop(0, `rgba(${rc}, ${gc}, ${bc}, 0)`);
      grad.addColorStop(0.28, `rgba(${rc}, ${gc}, ${bc}, ${alpha})`);
      grad.addColorStop(0.75, `rgba(${rc}, ${gc}, ${bc}, ${alpha * 0.55})`);
      grad.addColorStop(1, `rgba(${rc}, ${gc}, ${bc}, 0)`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = r.width;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // 2. Ink-smoke wisps
    for (const s of this.smokeParticles) {
      if (this.age < s.triggerTime) continue;
      const lp = s.life / s.maxLife;
      const fadeIn = Math.min(1, lp * 6);
      const fadeOut = Math.pow(1 - lp, 1.5);
      const a = s.baseAlpha * fadeIn * fadeOut * 0.45;
      if (a < 0.008) continue;

      const sr = isNight ? 176 : s.r;
      const sg = isNight ? 206 : s.g;
      const sb = isNight ? 214 : s.b;

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(this.direction >= 0 ? -0.1 : 0.1);
      ctx.scale(s.stretch, 0.55);

      const grad = ctx.createRadialGradient(0, 0, s.size * 0.1, 0, 0, s.size);
      grad.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, ${a})`);
      grad.addColorStop(0.6, `rgba(${sr}, ${sg}, ${sb}, ${a * 0.45})`);
      grad.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Swirling detached rouge lotus petals
    for (const p of this.petals) {
      if (this.age < p.triggerTime) continue;
      const lp = p.life / p.maxLife;
      const fadeIn = Math.min(1, lp * 7);
      const fadeOut = Math.pow(1 - lp, 1.35);
      const alpha = fadeIn * fadeOut * 0.88;
      if (alpha < 0.01) continue;

      const foreshorten = 0.28 + 0.72 * Math.abs(Math.cos(p.tumble));

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.scale(1, foreshorten);

      const len = p.length;
      const hw = p.width * 0.5;

      if (p.isLeafFlecks) {
        ctx.fillStyle = isNight
          ? `rgba(116, 174, 158, ${alpha * 0.56})`
          : `rgba(82, 110, 96, ${alpha * 0.52})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, len * 0.5, hw * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(-len * 0.5, 0);
        ctx.bezierCurveTo(-len * 0.2, -hw, len * 0.25, -hw * 0.85, len * 0.5, 0);
        ctx.bezierCurveTo(len * 0.25, hw * 0.85, -len * 0.2, hw, -len * 0.5, 0);
        ctx.closePath();

        const grad = ctx.createLinearGradient(-len * 0.5, 0, len * 0.5, 0);
        grad.addColorStop(0, `rgba(252, 247, 240, ${alpha * 0.86})`);
        grad.addColorStop(0.55, `rgba(242, 198, 200, ${alpha * 0.82})`);
        grad.addColorStop(1, `rgba(208, 98, 110, ${alpha * 0.92})`);
        ctx.fillStyle = grad;
        ctx.fill();
      }

      ctx.restore();
    }
  }

  _renderRainWash(ctx) {
    const isNight = this.theme === 'night';
    const p = Math.min(1, this.age / this.duration);
    const envelope = Math.sin(p * Math.PI);

    // 1. Soft misty water veil washing over the Xuan paper
    ctx.save();
    ctx.fillStyle = isNight
      ? `rgba(20, 34, 42, ${envelope * 0.28})`
      : `rgba(245, 241, 232, ${envelope * 0.34})`;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Blooming watery ink-wash splash rings (水晕洇散)
    for (const r of this.washRings) {
      if (r.life <= 0 || r.life >= r.maxLife) continue;
      const rp = r.life / r.maxLife;
      const rad = 10 + r.maxR * (1 - Math.pow(1 - rp, 2.2));
      const a = Math.sin(rp * Math.PI) * 0.22;

      const wg = ctx.createRadialGradient(r.x, r.y, rad * 0.35, r.x, r.y, rad);
      if (isNight) {
        wg.addColorStop(0, `rgba(148, 192, 204, 0)`);
        wg.addColorStop(0.75, `rgba(164, 204, 214, ${a})`);
        wg.addColorStop(1, `rgba(164, 204, 214, 0)`);
      } else {
        wg.addColorStop(0, `rgba(245, 241, 232, 0)`);
        wg.addColorStop(0.7, `rgba(88, 104, 100, ${a * 0.72})`);
        wg.addColorStop(1, `rgba(245, 241, 232, 0)`);
      }
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isNight
        ? `rgba(186, 222, 230, ${a * 1.1})`
        : `rgba(76, 94, 90, ${a * 0.9})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad * 0.85, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Dense slanted Jiangnan rain shower threads
    ctx.lineCap = 'round';
    for (const d of this.showerDrops) {
      const a = d.alpha * envelope;
      if (a < 0.01) continue;
      ctx.strokeStyle = isNight
        ? `rgba(196, 224, 234, ${a})`
        : `rgba(68, 84, 82, ${a})`;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.2, d.y + d.len);
      ctx.stroke();
    }

    ctx.restore();
  }

  _renderCloudRoll(ctx) {
    const isNight = this.theme === 'night';
    const p = Math.min(1, this.age / this.duration);
    // Smooth S-curve across the entire scroll
    const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const density = Math.sin(p * Math.PI);

    ctx.save();
    for (const c of this.clouds) {
      const cx = c.startX + (c.endX - c.startX) * ease;
      const cy = c.y + Math.sin(this.age * 1.4 + c.bobPhase) * 18;
      const r = c.radius;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(c.aspect, 0.88);

      const grad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
      const a = (0.48 + c.tone * 0.36) * Math.min(1, density * 1.45);
      if (isNight) {
        const light = c.tone > 0.45;
        grad.addColorStop(
          0,
          light ? `rgba(132, 166, 176, ${a * 0.65})` : `rgba(24, 38, 48, ${a * 0.95})`
        );
        grad.addColorStop(
          0.55,
          light ? `rgba(64, 96, 108, ${a * 0.45})` : `rgba(18, 28, 36, ${a * 0.68})`
        );
        grad.addColorStop(1, 'rgba(18, 28, 36, 0)');
      } else {
        const isMistWhite = c.tone > 0.42;
        grad.addColorStop(
          0,
          isMistWhite ? `rgba(247, 243, 235, ${a * 0.96})` : `rgba(92, 106, 102, ${a * 0.42})`
        );
        grad.addColorStop(
          0.55,
          isMistWhite ? `rgba(234, 228, 216, ${a * 0.72})` : `rgba(132, 144, 138, ${a * 0.24})`
        );
        grad.addColorStop(1, 'rgba(244, 239, 229, 0)');
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
