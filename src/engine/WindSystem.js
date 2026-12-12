/**
 * WindSystem.js
 * Poetic "A Gust of Clear Breeze" canvas clearing transition (一阵清风吹散).
 * - Samples actual painted ink strokes into drifting, stretching ink-smoke wisps (墨韵化烟)
 * - Detaches real lotus petals into tumbling, translucent rouge petals (胭脂落英旋舞)
 * - Sweeps delicate calligraphic breeze ribbons (清风气流) in the exact wave direction
 * - Smoothly dissolves the canvas behind the wind front in ~1.9 seconds
 */

export class WindSystem {
  constructor() {
    this.active = false;
    this.age = 0;
    this.duration = 2.05;
    this.direction = 1; // +1: left -> right, -1: right -> left
    this.width = 1280;
    this.height = 720;

    this.smokeParticles = [];
    this.petals = [];
    this.ribbons = [];
    this.onComplete = null;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  /**
   * Starts a directional clear-breeze transition across the scroll.
   */
  trigger({ direction = 1, brushSystem, lotusSystem, birdSystem, onComplete = null }) {
    this.active = true;
    this.age = 0;
    this.direction = direction >= 0 ? 1 : -1;
    this.onComplete = onComplete;
    this.smokeParticles = [];
    this.petals = [];
    this.ribbons = [];

    // 1. Sample real ink strokes into wispy ink-smoke particles
    const inkSamples = brushSystem ? brushSystem.sampleInkParticles(280) : [];
    for (const s of inkSamples) {
      // Trigger each particle right as the wind front reaches its X coordinate!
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

    // 2. Detach real lotus petals & celadon leaf flecks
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

    // 3. Graceful translucent calligraphic breeze ribbons (清风丝缕)
    const ribbonCount = 5;
    for (let i = 0; i < ribbonCount; i++) {
      this.ribbons.push({
        baseY: this.height * (0.16 + (i / (ribbonCount - 1)) * 0.68 + (Math.random() - 0.5) * 0.06),
        amp: 24 + Math.random() * 46,
        freq: 0.0045 + Math.random() * 0.0035,
        phase: Math.random() * Math.PI * 2,
        delay: i * 0.09,
        duration: 1.15 + Math.random() * 0.35,
        alpha: 0.09 + Math.random() * 0.08,
        width: 1.2 + Math.random() * 1.4,
      });
    }

    // Gently carry any in-flight birds along the breeze
    if (birdSystem) {
      birdSystem.accelerateWithWind(this.direction);
    }
  }

  update(dt, brushSystem, lotusSystem) {
    if (!this.active) return;

    this.age += dt;
    const sweepProgress = Math.min(1.25, this.age / 1.05);
    const featherWidth = Math.max(180, this.width * 0.24);
    const frontX =
      this.direction >= 0
        ? -featherWidth * 0.4 + sweepProgress * (this.width + featherWidth * 1.1)
        : this.width + featherWidth * 0.4 - sweepProgress * (this.width + featherWidth * 1.1);

    // Erase ink canvas & dissolve lotuses gracefully right as the wind front glides over them
    if (brushSystem && sweepProgress <= 1.2) {
      brushSystem.eraseBehindWindFront(frontX, this.direction, featherWidth);
    }
    if (lotusSystem && sweepProgress <= 1.2) {
      lotusSystem.applyWindFront(frontX, this.direction, featherWidth);
    }

    // Advance ink-smoke wisps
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

    // Advance swirling detached lotus petals (落英旋舞)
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

    if (this.age >= this.duration) {
      if (brushSystem) brushSystem.clearAll();
      if (lotusSystem) lotusSystem.clearAll();
      this.active = false;
      this.smokeParticles = [];
      this.petals = [];
      this.ribbons = [];
      if (this.onComplete) {
        const cb = this.onComplete;
        this.onComplete = null;
        cb();
      }
    }
  }

  render(ctx) {
    if (!this.active) return;

    // 1. Calligraphic breeze ribbons (清风流线)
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

      const grad = ctx.createLinearGradient(
        head,
        r.baseY,
        head - this.direction * tailLen,
        r.baseY
      );
      grad.addColorStop(0, `rgba(92, 108, 102, 0)`);
      grad.addColorStop(0.28, `rgba(92, 108, 102, ${alpha})`);
      grad.addColorStop(0.75, `rgba(116, 130, 124, ${alpha * 0.55})`);
      grad.addColorStop(1, `rgba(116, 130, 124, 0)`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = r.width;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // 2. Drifting elongated ink-smoke wisps (墨韵化烟)
    for (const s of this.smokeParticles) {
      if (this.age < s.triggerTime) continue;
      const lp = s.life / s.maxLife;
      const fadeIn = Math.min(1, lp * 6);
      const fadeOut = Math.pow(1 - lp, 1.5);
      const a = s.baseAlpha * fadeIn * fadeOut * 0.45;
      if (a < 0.008) continue;

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(this.direction >= 0 ? -0.1 : 0.1);
      ctx.scale(s.stretch, 0.55);

      const grad = ctx.createRadialGradient(0, 0, s.size * 0.1, 0, 0, s.size);
      grad.addColorStop(0, `rgba(${s.r}, ${s.g}, ${s.b}, ${a})`);
      grad.addColorStop(0.6, `rgba(${s.r + 18}, ${s.g + 22}, ${s.b + 20}, ${a * 0.45})`);
      grad.addColorStop(1, `rgba(${s.r + 30}, ${s.g + 34}, ${s.b + 32}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Tumbling translucent rouge lotus petals & celadon wisps (胭脂落英)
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
        // Celadon-ink wisp fleck from lotus leaf
        ctx.fillStyle = `rgba(82, 110, 96, ${alpha * 0.52})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, len * 0.5, hw * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Graceful translucent rouge-tipped lotus petal
        ctx.beginPath();
        ctx.moveTo(-len * 0.5, 0);
        ctx.bezierCurveTo(-len * 0.2, -hw, len * 0.25, -hw * 0.85, len * 0.5, 0);
        ctx.bezierCurveTo(len * 0.25, hw * 0.85, -len * 0.2, hw, -len * 0.5, 0);
        ctx.closePath();

        const grad = ctx.createLinearGradient(-len * 0.5, 0, len * 0.5, 0);
        grad.addColorStop(0, `rgba(252, 247, 240, ${alpha * 0.86})`);
        grad.addColorStop(0.55, `rgba(242, 198, 200, ${alpha * 0.82})`);
        grad.addColorStop(1, `rgba(202, 96, 108, ${alpha * 0.92})`);
        ctx.fillStyle = grad;
        ctx.fill();
      }

      ctx.restore();
    }
  }
}
