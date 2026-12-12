/**
 * BrushSystem.js
 * Authentic Chinese ink calligraphy brush on raw Xuan rice paper (生宣毛笔晕染).
 * - Velocity-responsive ink tone (焦/浓/重/淡/清) and stroke thickness
 * - Multi-bristle rendering producing natural flying-white (飞白) on fast sweeps
 * - Organic secondary ink soaking/bleeding (二次渗化) over 1.2~1.8s after touch
 * - Micro ink splatter droplets on high-velocity flicks
 */

export const INK_PRESETS = {
  deep: {
    name: '焦墨',
    baseColor: [24, 26, 25],
    alphaScale: 1.05,
    bleedScale: 0.9,
    widthScale: 1.05,
  },
  balanced: {
    name: '润墨',
    baseColor: [34, 38, 37],
    alphaScale: 0.88,
    bleedScale: 1.08,
    widthScale: 1.0,
  },
  mist: {
    name: '淡烟',
    baseColor: [64, 72, 70],
    alphaScale: 0.56,
    bleedScale: 1.25,
    widthScale: 1.15,
  },
};

export class BrushSystem {
  constructor() {
    this.inkCanvas = document.createElement('canvas');
    this.inkCtx = this.inkCanvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.presetKey = 'balanced';
    this.isDrawing = false;
    this.points = [];
    this.activeBleeds = [];
    this.hasInk = false;

    this.lastX = 0;
    this.lastY = 0;
    this.lastAngle = 0;
    this.lastTime = 0;
    this.smoothSpeed = 0;
    this.smoothRadius = 10;
    this.strokeDistance = 0;
    this.inkLoad = 1.0; // Simulates ink richness slightly tapering across a long stroke
    this.bristleSeeds = [];
    this.prevBristles = null;
  }

  resize(width, height, dpr = 1) {
    const newW = Math.max(1, Math.floor(width));
    const newH = Math.max(1, Math.floor(height));
    const newDpr = Math.min(2, dpr || 1);

    // Preserve existing painting on resize!
    let snapshot = null;
    if (this.inkCanvas.width > 0 && this.inkCanvas.height > 0 && this.hasInk) {
      snapshot = document.createElement('canvas');
      snapshot.width = this.inkCanvas.width;
      snapshot.height = this.inkCanvas.height;
      snapshot.getContext('2d').drawImage(this.inkCanvas, 0, 0);
    }

    this.width = newW;
    this.height = newH;
    this.dpr = newDpr;
    this.inkCanvas.width = Math.floor(newW * newDpr);
    this.inkCanvas.height = Math.floor(newH * newDpr);

    if (snapshot) {
      this.inkCtx.save();
      this.inkCtx.drawImage(
        snapshot,
        0,
        0,
        this.inkCanvas.width,
        this.inkCanvas.height
      );
      this.inkCtx.restore();
    }
  }

  setPreset(key) {
    if (INK_PRESETS[key]) {
      this.presetKey = key;
    }
  }

  getPreset() {
    return INK_PRESETS[this.presetKey] || INK_PRESETS.balanced;
  }

  startStroke(x, y) {
    this.isDrawing = true;
    this.points = [{ x, y, t: performance.now() }];
    this.lastX = x;
    this.lastY = y;
    this.lastTime = performance.now();
    this.smoothSpeed = 0.08;
    this.strokeDistance = 0;
    this.inkLoad = 1.0;

    const preset = this.getPreset();
    this.smoothRadius = 11.5 * preset.widthScale;
    this.hasInk = true;
    this.prevBristles = null;

    // Generate organic persistent bristle profile for this stroke (真实毛笔笔毫束)
    const count = 11;
    this.bristleSeeds = [];
    for (let i = 0; i < count; i++) {
      const frac = (i / (count - 1)) * 2 - 1; // -1..+1 across brush width
      this.bristleSeeds.push({
        frac: frac + (Math.random() - 0.5) * 0.14,
        thickness: 0.22 + (1 - Math.abs(frac)) * 0.26 + Math.random() * 0.12,
        dryThreshold: 0.35 + Math.abs(frac) * 0.45 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Initial brush touch pause (起笔顿挫 — gentle soft wet ink dot + bleed)
    this._stampInkDab(x, y, this.smoothRadius * 0.9, 0.06, 0, true);
    this._enqueueBleed(x, y, this.smoothRadius * 1.18, 0.95);
  }

  moveStroke(x, y) {
    if (!this.isDrawing) {
      this.startStroke(x, y);
      return 0;
    }

    const now = performance.now();
    const dx = x - this.lastX;
    const dy = y - this.lastY;
    const dist = Math.hypot(dx, dy);

    if (dist < 1.2) {
      // Dwelling slowly in place → wet ink soaks gently wider (驻笔积墨)
      const dt = Math.max(16, now - this.lastTime);
      if (dt > 65) {
        this._enqueueBleed(x, y, this.smoothRadius * 1.22, 0.45);
        this.lastTime = now;
      }
      return 0;
    }

    const dt = Math.max(8, now - this.lastTime);
    const instantSpeed = dist / dt; // px/ms (~0.05 slow, ~1.5+ fast)
    this.smoothSpeed = this.smoothSpeed * 0.72 + instantSpeed * 0.28;
    this.strokeDistance += dist;

    // Slight natural ink depletion on very long rapid strokes (refreshed slightly when slow)
    if (this.smoothSpeed > 0.75) {
      this.inkLoad = Math.max(0.42, this.inkLoad - dist * 0.00038);
    } else {
      this.inkLoad = Math.min(1.0, this.inkLoad + 0.015);
    }

    const preset = this.getPreset();
    // Slow = thick wet brush (up to ~19px), Fast = slender tapered brush (down to ~2.8px)
    const speedNorm = Math.min(1, this.smoothSpeed / 1.85);
    const targetRadius =
      (16.5 * Math.pow(1 - speedNorm, 1.35) + 2.6) *
      preset.widthScale *
      (0.82 + this.inkLoad * 0.22);
    this.smoothRadius = this.smoothRadius * 0.68 + targetRadius * 0.32;

    const angle = Math.atan2(dy, dx);
    const pPrev = this.points[this.points.length - 1];
    const pMidPrev =
      this.points.length >= 2
        ? {
            x: (this.points[this.points.length - 2].x + pPrev.x) * 0.5,
            y: (this.points[this.points.length - 2].y + pPrev.y) * 0.5,
          }
        : pPrev;
    const pMidCurr = { x: (pPrev.x + x) * 0.5, y: (pPrev.y + y) * 0.5 };

    // Interpolate along smooth quadratic curve from pMidPrev -> pPrev -> pMidCurr
    const segLen = Math.hypot(pMidCurr.x - pMidPrev.x, pMidCurr.y - pMidPrev.y);
    const stepPx = Math.max(1.2, this.smoothRadius * 0.18);
    const steps = Math.max(1, Math.ceil(segLen / stepPx));

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const px =
        inv * inv * pMidPrev.x + 2 * inv * t * pPrev.x + t * t * pMidCurr.x;
      const py =
        inv * inv * pMidPrev.y + 2 * inv * t * pPrev.y + t * t * pMidCurr.y;

      this._stampInkDab(px, py, this.smoothRadius, speedNorm, angle, false);
    }

    this.lastAngle = angle;

    // Wet secondary bleeding on slow & moderate strokes (生宣洇墨)
    if (speedNorm < 0.52 && Math.random() < (1 - speedNorm) * 0.38) {
      this._enqueueBleed(
        x + (Math.random() - 0.5) * this.smoothRadius * 0.6,
        y + (Math.random() - 0.5) * this.smoothRadius * 0.6,
        this.smoothRadius * (1.15 + (1 - speedNorm) * 0.65),
        (1 - speedNorm) * 0.72 * this.inkLoad
      );
    }

    // Subtle flying ink droplets on rapid expressive flicks (疾笔飞墨微点)
    if (speedNorm > 0.78 && Math.random() < 0.24) {
      this._stampMicroSplatter(x, y, angle, this.smoothRadius, speedNorm);
    }

    this.points.push({ x, y, t: now });
    if (this.points.length > 6) this.points.shift();
    this.lastX = x;
    this.lastY = y;
    this.lastTime = now;
    this.hasInk = true;

    return this.smoothSpeed;
  }

  endStroke() {
    if (!this.isDrawing) return;
    // Gentle calligraphic lift tail (收笔轻提)
    if (this.points.length >= 2) {
      const a = this.points[this.points.length - 2];
      const b = this.points[this.points.length - 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 2) {
        const ux = dx / d;
        const uy = dy / d;
        const tailLen = Math.min(24, this.smoothRadius * 1.45 + d * 0.35);
        const angle = Math.atan2(dy, dx);
        for (let i = 1; i <= 6; i++) {
          const t = i / 6;
          const px = b.x + ux * tailLen * t;
          const py = b.y + uy * tailLen * t;
          const r = Math.max(0.8, this.smoothRadius * (1 - t) * 0.72);
          this._stampInkDab(px, py, r, 0.65 + t * 0.3, angle, false);
        }
      }
    }
    this.isDrawing = false;
    this.points = [];
    this.prevBristles = null;
  }

  _stampInkDab(x, y, radius, speedNorm, angle, isStart) {
    const ctx = this.inkCtx;
    const preset = this.getPreset();
    const [cr, cg, cb] = preset.baseColor;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Core liquid ink wash body — velvety smooth when wet, light & airy when fast (墨分五色)
    const dryness = Math.min(1, speedNorm * 0.92 + (1 - this.inkLoad) * 0.52);
    const coreAlpha =
      (0.32 - dryness * 0.22) * preset.alphaScale * (isStart ? 1.4 : 1);

    if (coreAlpha > 0.014) {
      const grad = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius * 1.18);
      grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${coreAlpha})`);
      grad.addColorStop(0.58, `rgba(${cr + 4}, ${cg + 5}, ${cb + 4}, ${coreAlpha * 0.82})`);
      grad.addColorStop(0.86, `rgba(${cr + 12}, ${cg + 14}, ${cb + 13}, ${coreAlpha * 0.34})`);
      grad.addColorStop(1, `rgba(${cr + 18}, ${cg + 20}, ${cb + 18}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Continuous calligraphic bristle filaments → silky wet strokes & true longitudinal flying-white (飞白)
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    const nextBristles = [];
    ctx.lineCap = 'round';

    for (let b = 0; b < this.bristleSeeds.length; b++) {
      const seed = this.bristleSeeds[b];
      const wobble = Math.sin(this.strokeDistance * 0.045 + seed.phase) * 0.08;
      const offset = (seed.frac + wobble) * radius * 0.88;
      const bx = x + perpX * offset;
      const by = y + perpY * offset;

      // Flying-white break only occurs on fast/dry strokes along outer & dry bristles
      const dryBreak =
        dryness > 0.36 &&
        dryness * 1.05 + Math.sin(this.strokeDistance * 0.12 + seed.phase * 2.3) * 0.16 >
          seed.dryThreshold;

      nextBristles.push({ x: bx, y: by, active: !dryBreak });

      if (!dryBreak && this.prevBristles && this.prevBristles[b] && this.prevBristles[b].active) {
        const prev = this.prevBristles[b];
        const segD = Math.hypot(bx - prev.x, by - prev.y);
        if (segD < radius * 4.5) {
          const hairAlpha =
            (0.28 + (1 - dryness) * 0.24) *
            preset.alphaScale *
            (0.75 + (1 - Math.abs(seed.frac)) * 0.25);
          ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${hairAlpha})`;
          ctx.lineWidth = Math.max(0.65, radius * seed.thickness * (1 - dryness * 0.28));
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }
    }

    this.prevBristles = nextBristles;
    ctx.restore();
  }

  _stampMicroSplatter(x, y, angle, radius, speedNorm) {
    const ctx = this.inkCtx;
    const preset = this.getPreset();
    const [cr, cg, cb] = preset.baseColor;
    const count = 1 + Math.floor(Math.random() * 2);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    for (let i = 0; i < count; i++) {
      const spreadAngle = angle + (Math.random() - 0.5) * 1.1;
      const dist = radius * (1.4 + Math.random() * 2.8) * speedNorm;
      const sx = x + Math.cos(spreadAngle) * dist;
      const sy = y + Math.sin(spreadAngle) * dist;
      const sr = 0.6 + Math.random() * 1.6;
      ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${0.22 + Math.random() * 0.3})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _enqueueBleed(x, y, baseRadius, intensity) {
    if (this.activeBleeds.length > 160) {
      this.activeBleeds.shift();
    }
    const preset = this.getPreset();
    const lobes = 5 + Math.floor(Math.random() * 4);
    const offsets = [];
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2 + Math.random() * 0.5;
      offsets.push({
        cos: Math.cos(a),
        sin: Math.sin(a),
        scale: 0.55 + Math.random() * 0.65,
      });
    }
    this.activeBleeds.push({
      x,
      y,
      radius: baseRadius * 0.65,
      maxRadius: baseRadius * (1.38 + Math.random() * 0.58) * preset.bleedScale,
      age: 0,
      duration: 1.15 + Math.random() * 0.75,
      intensity: intensity * preset.alphaScale,
      color: preset.baseColor,
      offsets,
    });
  }

  /**
   * Advances organic wet ink bleeding into rice paper fibers (生宣二次渗化).
   */
  update(dt) {
    if (this.activeBleeds.length === 0) return;

    const ctx = this.inkCtx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    for (let i = this.activeBleeds.length - 1; i >= 0; i--) {
      const b = this.activeBleeds[i];
      b.age += dt;
      const p = Math.min(1, b.age / b.duration);
      const ease = 1 - Math.pow(1 - p, 2.4);
      const currR = b.radius + (b.maxRadius - b.radius) * ease;

      // Subtle fibrous water-edge halo creeping outward
      const stepAlpha = (1 - p) * (1 - p) * 0.022 * b.intensity;
      if (stepAlpha > 0.0012) {
        const [cr, cg, cb] = b.color;
        for (let j = 0; j < b.offsets.length; j++) {
          const lobe = b.offsets[j];
          const lx = b.x + lobe.cos * currR * 0.36 * lobe.scale;
          const ly = b.y + lobe.sin * currR * 0.36 * lobe.scale;
          const lr = currR * 0.62 * lobe.scale;
          const grad = ctx.createRadialGradient(lx, ly, lr * 0.15, lx, ly, lr);
          grad.addColorStop(0, `rgba(${cr + 14}, ${cg + 18}, ${cb + 17}, ${stepAlpha})`);
          grad.addColorStop(0.75, `rgba(${cr + 22}, ${cg + 26}, ${cb + 24}, ${stepAlpha * 0.45})`);
          grad.addColorStop(1, `rgba(${cr + 28}, ${cg + 32}, ${cb + 30}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(lx, ly, lr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (p >= 1) {
        this.activeBleeds.splice(i, 1);
      }
    }

    ctx.restore();
  }

  /**
   * Samples visible ink pixels for the wind-clear transition (清风吹散取样).
   */
  sampleInkParticles(maxCount = 280) {
    if (!this.hasInk || this.width <= 0 || this.height <= 0) return [];

    // Downsample to a fast small buffer so getImageData takes < 1ms
    const sampleW = 140;
    const sampleH = Math.max(60, Math.round((this.height / this.width) * sampleW));
    const tmp = document.createElement('canvas');
    tmp.width = sampleW;
    tmp.height = sampleH;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(this.inkCanvas, 0, 0, sampleW, sampleH);

    const data = tctx.getImageData(0, 0, sampleW, sampleH).data;
    const hits = [];
    for (let py = 0; py < sampleH; py++) {
      for (let px = 0; px < sampleW; px++) {
        const idx = (py * sampleW + px) * 4;
        const a = data[idx + 3];
        if (a > 24) {
          hits.push({
            x: ((px + Math.random()) / sampleW) * this.width,
            y: ((py + Math.random()) / sampleH) * this.height,
            r: data[idx],
            g: data[idx + 1],
            b: data[idx + 2],
            a: a / 255,
          });
        }
      }
    }

    if (hits.length === 0) return [];
    // Shuffle/stride select up to maxCount particles
    const result = [];
    const stride = Math.max(1, Math.floor(hits.length / maxCount));
    for (let i = 0; i < hits.length && result.length < maxCount; i += stride) {
      const jitterIdx = Math.min(hits.length - 1, i + Math.floor(Math.random() * stride));
      result.push(hits[jitterIdx]);
    }
    return result;
  }

  /**
   * Applies a feathered directional wind sweep wipe onto inkCanvas.
   */
  eraseBehindWindFront(frontX, direction, featherWidth) {
    const ctx = this.inkCtx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.globalCompositeOperation = 'destination-out';

    if (direction >= 0) {
      // Sweeping left -> right: erase everything to the left of frontX with diagonal feather
      const x0 = frontX - featherWidth;
      const x1 = frontX + featherWidth * 0.25;
      const grad = ctx.createLinearGradient(x0, 0, x1, this.height * 0.18);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.42)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, Math.min(this.width, x1 + 80), this.height);
    } else {
      // Sweeping right -> left: erase everything to the right of frontX
      const x0 = frontX + featherWidth;
      const x1 = frontX - featherWidth * 0.25;
      const grad = ctx.createLinearGradient(x0, 0, x1, this.height * 0.18);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.42)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      const startX = Math.max(0, x1 - 80);
      ctx.fillRect(startX, 0, this.width - startX, this.height);
    }

    ctx.restore();
  }

  clearAll() {
    this.inkCtx.clearRect(0, 0, this.inkCanvas.width, this.inkCanvas.height);
    this.activeBleeds = [];
    this.points = [];
    this.isDrawing = false;
    this.hasInk = false;
  }

  render(ctx) {
    if (!this.hasInk && this.activeBleeds.length === 0) return;
    ctx.drawImage(this.inkCanvas, 0, 0, this.width, this.height);
  }
}
