/**
 * BrushSystem.js
 * Three authentic Eastern generative brush styles on raw Xuan rice paper:
 * 1. 毛笔水墨 ('ink')    — Continuous multi-bristle wash, flying-white (飞白), wet secondary bleed
 * 2. 写意墨竹 ('bamboo') — Segmented calligraphic bamboo culms, dark bamboo nodes (竹节), mineral emerald leaves (个字竹叶)
 * 3. 寒梅点红 ('plum')   — Gnarled dry-brush dark plum branches (老干虬枝) + 5-petal cinnabar blossoms & buds (朱砂寒梅)
 *
 * Keeps monochrome ink (`inkCanvas`) separate from mineral color florals (`colorCanvas`)
 * so toggling Day (白昼生宣) ↔ Night (月夜青墨) effortlessly transforms ink into moonlit
 * silver-celadon mist while keeping emerald bamboo & crimson plum blossoms true in color!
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

export const BRUSH_STYLES = {
  ink: { id: 'ink', name: '毛笔水墨', short: '墨' },
  bamboo: { id: 'bamboo', name: '写意墨竹', short: '竹' },
  plum: { id: 'plum', name: '寒梅点红', short: '梅' },
};

export class BrushSystem {
  constructor() {
    this.inkCanvas = document.createElement('canvas');
    this.inkCtx = this.inkCanvas.getContext('2d');

    // Mineral botanical color accents (bamboo leaves & cinnabar plum blossoms)
    this.colorCanvas = document.createElement('canvas');
    this.colorCtx = this.colorCanvas.getContext('2d');

    // Scratch buffer for fast night-mode ink silver-celadon tinting
    this.nightTintCanvas = document.createElement('canvas');
    this.nightTintCtx = this.nightTintCanvas.getContext('2d');
    this.nightTintDirty = true;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.theme = 'day';

    this.presetKey = 'balanced';
    this.brushStyle = 'ink'; // 'ink' | 'bamboo' | 'plum'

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
    this.inkLoad = 1.0;
    this.bristleSeeds = [];
    this.prevBristles = null;

    // Generative bamboo & plum pacing trackers
    this.nextBambooNodeDist = 68;
    this.nextPlumBlossomDist = 28;
    this.plumJitterOffset = 0;
  }

  setTheme(theme) {
    const next = theme === 'night' ? 'night' : 'day';
    if (this.theme !== next) {
      this.theme = next;
      this.nightTintDirty = true;
    }
  }

  setBrushStyle(style) {
    if (BRUSH_STYLES[style]) {
      this.brushStyle = style;
    }
  }

  getBrushStyle() {
    return this.brushStyle;
  }

  resize(width, height, dpr = 1) {
    const newW = Math.max(1, Math.floor(width));
    const newH = Math.max(1, Math.floor(height));
    const newDpr = Math.min(2, dpr || 1);

    const copyCanvas = (src) => {
      if (src.width <= 0 || src.height <= 0 || !this.hasInk) return null;
      const snap = document.createElement('canvas');
      snap.width = src.width;
      snap.height = src.height;
      snap.getContext('2d').drawImage(src, 0, 0);
      return snap;
    };

    const inkSnap = copyCanvas(this.inkCanvas);
    const colorSnap = copyCanvas(this.colorCanvas);

    this.width = newW;
    this.height = newH;
    this.dpr = newDpr;

    const pw = Math.floor(newW * newDpr);
    const ph = Math.floor(newH * newDpr);
    [this.inkCanvas, this.colorCanvas, this.nightTintCanvas].forEach((c) => {
      c.width = pw;
      c.height = ph;
    });

    if (inkSnap) {
      this.inkCtx.drawImage(inkSnap, 0, 0, pw, ph);
    }
    if (colorSnap) {
      this.colorCtx.drawImage(colorSnap, 0, 0, pw, ph);
    }
    this.nightTintDirty = true;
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
    this.smoothRadius =
      this.brushStyle === 'bamboo'
        ? 8.5 * preset.widthScale
        : this.brushStyle === 'plum'
        ? 6.2 * preset.widthScale
        : 11.5 * preset.widthScale;
    this.hasInk = true;
    this.nightTintDirty = true;
    this.prevBristles = null;

    this.nextBambooNodeDist = 52 + Math.random() * 34;
    this.nextPlumBlossomDist = 20 + Math.random() * 24;
    this.plumJitterOffset = 0;

    const count = 11;
    this.bristleSeeds = [];
    for (let i = 0; i < count; i++) {
      const frac = (i / (count - 1)) * 2 - 1;
      this.bristleSeeds.push({
        frac: frac + (Math.random() - 0.5) * 0.14,
        thickness: 0.22 + (1 - Math.abs(frac)) * 0.26 + Math.random() * 0.12,
        dryThreshold: 0.35 + Math.abs(frac) * 0.45 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      });
    }

    if (this.brushStyle === 'ink') {
      this._stampInkDab(x, y, this.smoothRadius * 0.9, 0.06, 0, true);
      this._enqueueBleed(x, y, this.smoothRadius * 1.18, 0.95);
    } else if (this.brushStyle === 'bamboo') {
      this._stampBambooNode(x, y, -Math.PI / 2, this.smoothRadius * 1.05, false);
    } else if (this.brushStyle === 'plum') {
      this._stampPlumBranchSegment(x, y, x + 0.5, y + 0.5, this.smoothRadius * 1.15);
    }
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

    if (dist < 1.3) {
      const dt = Math.max(16, now - this.lastTime);
      if (this.brushStyle === 'ink' && dt > 65) {
        this._enqueueBleed(x, y, this.smoothRadius * 1.22, 0.45);
        this.lastTime = now;
      }
      return 0;
    }

    const dt = Math.max(8, now - this.lastTime);
    const instantSpeed = dist / dt;
    this.smoothSpeed = this.smoothSpeed * 0.72 + instantSpeed * 0.28;
    this.strokeDistance += dist;

    if (this.smoothSpeed > 0.75) {
      this.inkLoad = Math.max(0.42, this.inkLoad - dist * 0.00038);
    } else {
      this.inkLoad = Math.min(1.0, this.inkLoad + 0.015);
    }

    const preset = this.getPreset();
    const speedNorm = Math.min(1, this.smoothSpeed / 1.85);
    const angle = Math.atan2(dy, dx);

    if (this.brushStyle === 'bamboo') {
      this._moveBambooStroke(x, y, dist, angle, speedNorm, preset);
    } else if (this.brushStyle === 'plum') {
      this._movePlumStroke(x, y, dist, angle, speedNorm, preset);
    } else {
      this._moveInkStroke(x, y, angle, speedNorm, preset);
    }

    this.points.push({ x, y, t: now });
    if (this.points.length > 6) this.points.shift();
    this.lastX = x;
    this.lastY = y;
    this.lastAngle = angle;
    this.lastTime = now;
    this.hasInk = true;
    this.nightTintDirty = true;

    return this.smoothSpeed;
  }

  _moveInkStroke(x, y, angle, speedNorm, preset) {
    const targetRadius =
      (16.5 * Math.pow(1 - speedNorm, 1.35) + 2.6) *
      preset.widthScale *
      (0.82 + this.inkLoad * 0.22);
    this.smoothRadius = this.smoothRadius * 0.68 + targetRadius * 0.32;

    const pPrev = this.points[this.points.length - 1];
    const pMidPrev =
      this.points.length >= 2
        ? {
            x: (this.points[this.points.length - 2].x + pPrev.x) * 0.5,
            y: (this.points[this.points.length - 2].y + pPrev.y) * 0.5,
          }
        : pPrev;
    const pMidCurr = { x: (pPrev.x + x) * 0.5, y: (pPrev.y + y) * 0.5 };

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

    if (speedNorm < 0.52 && Math.random() < (1 - speedNorm) * 0.38) {
      this._enqueueBleed(
        x + (Math.random() - 0.5) * this.smoothRadius * 0.6,
        y + (Math.random() - 0.5) * this.smoothRadius * 0.6,
        this.smoothRadius * (1.15 + (1 - speedNorm) * 0.65),
        (1 - speedNorm) * 0.72 * this.inkLoad
      );
    }

    if (speedNorm > 0.78 && Math.random() < 0.24) {
      this._stampMicroSplatter(x, y, angle, this.smoothRadius, speedNorm);
    }
  }

  /**
   * 写意墨竹: Segmented bamboo culm + rhythmic dark transverse nodes + clustered mineral-emerald leaves!
   */
  _moveBambooStroke(x, y, dist, angle, speedNorm, preset) {
    // Culm naturally tapers subtly as you draw longer stalks
    const taper = Math.max(0.42, 1 - this.strokeDistance * 0.00085);
    const targetR = (7.2 * (1 - speedNorm * 0.35) + 2.2) * taper * preset.widthScale;
    this.smoothRadius = this.smoothRadius * 0.75 + targetR * 0.25;

    // Draw organic cylindrical culm wash onto colorCanvas (mineral celadon-ink bamboo!)
    const ctx = this.colorCtx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    const w = this.smoothRadius;

    // Subtle 3D bamboo shaft shading across width (darker edge, airy jade center)
    const grad = ctx.createLinearGradient(
      x - perpX * w,
      y - perpY * w,
      x + perpX * w,
      y + perpY * w
    );
    const a = 0.62 * preset.alphaScale;
    grad.addColorStop(0, `rgba(42, 68, 56, ${a})`);
    grad.addColorStop(0.35, `rgba(74, 108, 86, ${a * 0.85})`);
    grad.addColorStop(0.7, `rgba(98, 132, 104, ${a * 0.65})`);
    grad.addColorStop(1, `rgba(38, 62, 52, ${a * 0.92})`);

    ctx.strokeStyle = grad;
    ctx.lineWidth = w * 1.9;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(this.lastX, this.lastY);
    ctx.lineTo(x, y);
    ctx.stroke();

    // Subtle charcoal ink backbone into inkCanvas too (for crisp night-mode sheen)
    const ictx = this.inkCtx;
    ictx.save();
    ictx.scale(this.dpr, this.dpr);
    ictx.strokeStyle = `rgba(34, 46, 40, ${0.28 * preset.alphaScale})`;
    ictx.lineWidth = w * 0.7;
    ictx.lineCap = 'round';
    ictx.beginPath();
    ictx.moveTo(this.lastX + perpX * w * 0.35, this.lastY + perpY * w * 0.35);
    ictx.lineTo(x + perpX * w * 0.35, y + perpY * w * 0.35);
    ictx.stroke();
    ictx.restore();
    ctx.restore();

    // Trigger rhythmic bamboo node + graceful clustered bamboo leaves (竹节与个字竹叶)
    if (this.strokeDistance >= this.nextBambooNodeDist) {
      this._stampBambooNode(x, y, angle, this.smoothRadius, true);
      this.nextBambooNodeDist =
        this.strokeDistance + (58 + Math.random() * 44) * Math.max(0.65, taper);
    }
  }

  _stampBambooNode(x, y, angle, radius, withLeaves) {
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    const halfW = radius * 1.24;

    // 1. Crisp calligraphic bamboo node mark (竹节横笔)
    const ictx = this.inkCtx;
    ictx.save();
    ictx.scale(this.dpr, this.dpr);
    ictx.strokeStyle = 'rgba(28, 38, 34, 0.78)';
    ictx.lineWidth = Math.max(1.4, radius * 0.28);
    ictx.lineCap = 'round';
    ictx.beginPath();
    ictx.moveTo(x - perpX * halfW, y - perpY * halfW);
    ictx.quadraticCurveTo(
      x + Math.cos(angle) * 2.2,
      y + Math.sin(angle) * 2.2,
      x + perpX * halfW,
      y + perpY * halfW
    );
    ictx.stroke();
    ictx.restore();

    if (!withLeaves) return;

    // 2. Sprout a slender twig & asymmetric cluster of 2~4 tapered bamboo leaves (个/介字竹叶)
    const side = Math.random() < 0.5 ? -1 : 1;
    const twigAngle = angle + side * (0.55 + Math.random() * 0.45);
    const twigLen = 18 + Math.random() * 26;
    const tx = x + Math.cos(twigAngle) * twigLen;
    const ty = y + Math.sin(twigAngle) * twigLen;

    const cctx = this.colorCtx;
    cctx.save();
    cctx.scale(this.dpr, this.dpr);

    cctx.strokeStyle = 'rgba(46, 70, 58, 0.65)';
    cctx.lineWidth = 1.2;
    cctx.lineCap = 'round';
    cctx.beginPath();
    cctx.moveTo(x, y);
    cctx.lineTo(tx, ty);
    cctx.stroke();

    // Cluster of 3~4 calligraphic lance-shaped bamboo leaves drooping softly with gravity
    const leafCount = 3 + (Math.random() > 0.5 ? 1 : 0);
    const baseLeafAngle = twigAngle + side * 0.15;
    for (let i = 0; i < leafCount; i++) {
      const spread = (i - (leafCount - 1) * 0.5) * 0.42 + (Math.random() - 0.5) * 0.14;
      // Pull slightly downward like real swaying bamboo foliage
      let la = baseLeafAngle + spread;
      la = la * 0.75 + (side > 0 ? 0.65 : Math.PI - 0.65) * 0.25;

      const len = (28 + Math.random() * 24) * Math.max(0.7, radius / 6.5);
      const lw = 3.4 + Math.random() * 2.1;
      const darkTone = i === 1 ? 0.84 : 0.62 + Math.random() * 0.2;

      cctx.save();
      cctx.translate(tx + (Math.random() - 0.5) * 5, ty + (Math.random() - 0.5) * 5);
      cctx.rotate(la);

      cctx.beginPath();
      cctx.moveTo(0, 0);
      cctx.quadraticCurveTo(len * 0.34, -lw, len, lw * 0.35);
      cctx.quadraticCurveTo(len * 0.38, lw * 0.85, 0, 0);
      cctx.closePath();

      const lg = cctx.createLinearGradient(0, 0, len, 0);
      lg.addColorStop(0, `rgba(38, 66, 54, ${darkTone})`);
      lg.addColorStop(0.65, `rgba(64, 102, 82, ${darkTone * 0.88})`);
      lg.addColorStop(1, `rgba(92, 128, 102, ${darkTone * 0.45})`);
      cctx.fillStyle = lg;
      cctx.fill();
      cctx.restore();
    }

    cctx.restore();
  }

  /**
   * 寒梅点红: Expressive gnarled dry-brush dark plum branch + 5-petal cinnabar plum blossoms!
   */
  _movePlumStroke(x, y, dist, angle, speedNorm, preset) {
    const taper = Math.max(0.28, 1 - this.strokeDistance * 0.0012);
    const targetR = (5.8 * (1 - speedNorm * 0.4) + 1.5) * taper * preset.widthScale;
    this.smoothRadius = this.smoothRadius * 0.7 + targetR * 0.3;

    // Slight organic gnarled branch wobble (老干虬枝苍劲感)
    this.plumJitterOffset =
      this.plumJitterOffset * 0.72 + (Math.random() - 0.5) * 2.8;
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    const gx = x + perpX * this.plumJitterOffset;
    const gy = y + perpY * this.plumJitterOffset;

    this._stampPlumBranchSegment(this.lastX, this.lastY, gx, gy, this.smoothRadius);

    // Periodically sprout delicate angular twig shoots and cinnabar blossoms (红梅点缀)
    if (this.strokeDistance >= this.nextPlumBlossomDist) {
      this._stampPlumCluster(gx, gy, angle, taper);
      this.nextPlumBlossomDist = this.strokeDistance + (24 + Math.random() * 32);
    }
  }

  _stampPlumBranchSegment(x0, y0, x1, y1, radius) {
    const ctx = this.inkCtx;
    const preset = this.getPreset();
    const [cr, cg, cb] = preset.baseColor;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.lineCap = 'round';

    // Main gnarled charcoal bark stroke
    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${0.86 * preset.alphaScale})`;
    ctx.lineWidth = Math.max(1.2, radius * 1.55);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Subtle dry-brush inner bark texture highlights
    if (Math.random() < 0.65) {
      ctx.strokeStyle = `rgba(${cr + 22}, ${cg + 20}, ${cb + 18}, ${0.34 * preset.alphaScale})`;
      ctx.lineWidth = Math.max(0.6, radius * 0.5);
      ctx.beginPath();
      ctx.moveTo(x0 + (Math.random() - 0.5) * radius, y0 + (Math.random() - 0.5) * radius);
      ctx.lineTo(x1 + (Math.random() - 0.5) * radius, y1 + (Math.random() - 0.5) * radius);
      ctx.stroke();
    }

    ctx.restore();
  }

  _stampPlumCluster(x, y, angle, taper) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const branchAngle = angle + side * (0.65 + Math.random() * 0.65);

    // Optional slender angular side twig
    let bx = x + (Math.random() - 0.5) * 14;
    let by = y + (Math.random() - 0.5) * 14;
    if (Math.random() < 0.58) {
      const twigLen = (14 + Math.random() * 24) * Math.max(0.65, taper);
      const ex = x + Math.cos(branchAngle) * twigLen;
      const ey = y + Math.sin(branchAngle) * twigLen;
      this._stampPlumBranchSegment(x, y, ex, ey, Math.max(0.9, this.smoothRadius * 0.42));
      bx = ex;
      by = ey;
    }

    const cctx = this.colorCtx;
    cctx.save();
    cctx.scale(this.dpr, this.dpr);

    // Draw 1~2 five-petal cinnabar plum blossoms + 1~2 tiny crimson buds
    const blossomCount = Math.random() < 0.45 ? 2 : 1;
    for (let k = 0; k < blossomCount; k++) {
      const fx = bx + (Math.random() - 0.5) * 18;
      const fy = by + (Math.random() - 0.5) * 18;
      const r = (4.2 + Math.random() * 3.4) * Math.max(0.75, taper + 0.25);
      const rot = Math.random() * Math.PI * 2;
      const deepCrimson = Math.random() < 0.55;

      // 5 rounded organic plum petals
      for (let p = 0; p < 5; p++) {
        const pa = rot + (p / 5) * Math.PI * 2;
        const px = fx + Math.cos(pa) * r * 0.92;
        const py = fy + Math.sin(pa) * r * 0.92;
        const pr = r * (0.62 + Math.random() * 0.14);

        const pg = cctx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
        if (deepCrimson) {
          pg.addColorStop(0, 'rgba(206, 58, 56, 0.92)');
          pg.addColorStop(0.7, 'rgba(222, 88, 86, 0.78)');
          pg.addColorStop(1, 'rgba(232, 126, 122, 0.25)');
        } else {
          pg.addColorStop(0, 'rgba(224, 96, 98, 0.9)');
          pg.addColorStop(0.7, 'rgba(238, 146, 144, 0.76)');
          pg.addColorStop(1, 'rgba(248, 196, 192, 0.24)');
        }
        cctx.fillStyle = pg;
        cctx.beginPath();
        cctx.arc(px, py, pr, 0, Math.PI * 2);
        cctx.fill();
      }

      // Delicate warm-gold plum stamen core & tiny ink dots
      cctx.fillStyle = 'rgba(236, 196, 102, 0.92)';
      cctx.beginPath();
      cctx.arc(fx, fy, r * 0.28, 0, Math.PI * 2);
      cctx.fill();
      for (let s = 0; s < 5; s++) {
        const sa = rot + s * 1.25;
        cctx.fillStyle = 'rgba(136, 46, 40, 0.65)';
        cctx.beginPath();
        cctx.arc(fx + Math.cos(sa) * r * 0.52, fy + Math.sin(sa) * r * 0.52, 0.75, 0, Math.PI * 2);
        cctx.fill();
      }
    }

    // Tiny crimson round bud accent nearby (红梅花骨朵)
    if (Math.random() < 0.75) {
      const ux = bx + (Math.random() - 0.5) * 24;
      const uy = by + (Math.random() - 0.5) * 24;
      cctx.fillStyle = 'rgba(192, 46, 44, 0.88)';
      cctx.beginPath();
      cctx.arc(ux, uy, 2.2 + Math.random() * 1.4, 0, Math.PI * 2);
      cctx.fill();
    }

    cctx.restore();
  }

  endStroke() {
    if (!this.isDrawing) return;

    if (this.brushStyle === 'ink' && this.points.length >= 2) {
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
    } else if (this.brushStyle === 'bamboo' && this.strokeDistance > 20) {
      this._stampBambooNode(this.lastX, this.lastY, this.lastAngle, this.smoothRadius, true);
    } else if (this.brushStyle === 'plum' && this.strokeDistance > 16) {
      this._stampPlumCluster(this.lastX, this.lastY, this.lastAngle, 0.7);
    }

    this.isDrawing = false;
    this.points = [];
    this.prevBristles = null;
    this.nightTintDirty = true;
  }

  _stampInkDab(x, y, radius, speedNorm, angle, isStart) {
    const ctx = this.inkCtx;
    const preset = this.getPreset();
    const [cr, cg, cb] = preset.baseColor;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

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
    this.nightTintDirty = true;
  }

  sampleInkParticles(maxCount = 280) {
    if (!this.hasInk || this.width <= 0 || this.height <= 0) return [];

    const sampleW = 140;
    const sampleH = Math.max(60, Math.round((this.height / this.width) * sampleW));
    const tmp = document.createElement('canvas');
    tmp.width = sampleW;
    tmp.height = sampleH;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(this.inkCanvas, 0, 0, sampleW, sampleH);
    tctx.drawImage(this.colorCanvas, 0, 0, sampleW, sampleH);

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
    const result = [];
    const stride = Math.max(1, Math.floor(hits.length / maxCount));
    for (let i = 0; i < hits.length && result.length < maxCount; i += stride) {
      const jitterIdx = Math.min(hits.length - 1, i + Math.floor(Math.random() * stride));
      result.push(hits[jitterIdx]);
    }
    return result;
  }

  eraseBehindWindFront(frontX, direction, featherWidth) {
    const eraseCtx = (ctx) => {
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.globalCompositeOperation = 'destination-out';

      if (direction >= 0) {
        const x0 = frontX - featherWidth;
        const x1 = frontX + featherWidth * 0.25;
        const grad = ctx.createLinearGradient(x0, 0, x1, this.height * 0.18);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.55, 'rgba(0,0,0,0.42)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, Math.min(this.width, x1 + 80), this.height);
      } else {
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
    };

    eraseCtx(this.inkCtx);
    eraseCtx(this.colorCtx);
    this.nightTintDirty = true;
  }

  /**
   * Smoothly washes/dilutes painted ink & color away during the rain-wash transition (烟雨洇洗).
   */
  diluteUniformly(alphaStep) {
    const fade = (ctx) => {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, Math.max(0, alphaStep))})`;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
    };
    fade(this.inkCtx);
    fade(this.colorCtx);
    this.nightTintDirty = true;
  }

  clearAll() {
    this.inkCtx.clearRect(0, 0, this.inkCanvas.width, this.inkCanvas.height);
    this.colorCtx.clearRect(0, 0, this.colorCanvas.width, this.colorCanvas.height);
    this.nightTintCtx.clearRect(0, 0, this.nightTintCanvas.width, this.nightTintCanvas.height);
    this.activeBleeds = [];
    this.points = [];
    this.isDrawing = false;
    this.hasInk = false;
    this.nightTintDirty = true;
  }

  _updateNightTintBuffer() {
    const ctx = this.nightTintCtx;
    const w = this.nightTintCanvas.width;
    const h = this.nightTintCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.inkCanvas, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'source-in';
    // Luminous moonlit silver-jade ink wash for deep indigo night scroll!
    ctx.fillStyle = 'rgba(186, 214, 218, 0.88)';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    this.nightTintDirty = false;
  }

  render(ctx) {
    if (!this.hasInk && this.activeBleeds.length === 0) return;

    if (this.theme === 'night') {
      if (this.nightTintDirty) {
        this._updateNightTintBuffer();
      }
      ctx.drawImage(this.nightTintCanvas, 0, 0, this.width, this.height);
    } else {
      ctx.drawImage(this.inkCanvas, 0, 0, this.width, this.height);
    }

    // Mineral celadon bamboo & cinnabar plum blossoms stay true mineral color in both Day & Night!
    ctx.drawImage(this.colorCanvas, 0, 0, this.width, this.height);
  }
}
