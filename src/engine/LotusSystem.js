/**
 * LotusSystem.js
 * Eastern Ink Lotus & Water Ripple system (步步生莲 · 水波扩散).
 * - Multi-ring organic ink-wash water ripples with subtle harmonic perturbation
 * - Expressive Song-style lotus pads (淡青绿与墨色交融荷叶) with radiating ink veins
 * - Tiered boneless/xieyi lotus blooms (浅胭脂水红晕染花瓣 + 淡泥金花蕊莲蓬)
 * - Tilted half-open companion buds & delicate ink water-grass accents
 * - Persistent scroll retention with gentle pond sway + sprite caching for silky 60fps
 * - Exposes exact petals & leaf particles when WindSystem blows the scroll clear!
 */

function easeOutCubic(t) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeOutBackSoft(t) {
  const x = Math.max(0, Math.min(1, t));
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export class LotusSystem {
  constructor() {
    this.ripples = [];
    this.lotuses = [];
    this.time = 0;
  }

  hasContent() {
    return this.lotuses.length > 0 || this.ripples.length > 0;
  }

  /**
   * Spawns organic water ripples and a bespoke ink-and-rouge lotus composition at (x, y).
   */
  spawnLotus(x, y, options = {}) {
    const scale = options.scale ?? 0.78 + Math.random() * 0.44;
    const baseRotation = Math.random() * Math.PI * 2;

    // 1. Spawn 3~4 staggered concentric organic water ripples (水波扩散)
    const rippleCount = 3 + (Math.random() > 0.45 ? 1 : 0);
    for (let i = 0; i < rippleCount; i++) {
      this.ripples.push({
        x,
        y,
        age: -i * 0.24,
        duration: 2.35 + i * 0.45,
        startRadius: 10 + i * 5,
        maxRadius: (95 + i * 44) * scale,
        lineWidth: 2.1 - i * 0.35,
        alpha: 0.34 - i * 0.06,
        phase: Math.random() * Math.PI * 2,
        wobbleFreq: 3 + Math.floor(Math.random() * 3),
        wobbleAmp: 0.028 + Math.random() * 0.022,
        inkTint: i === 0 ? [52, 68, 66] : [76, 92, 88],
      });
    }

    // 2. Compose 1~3 asymmetric ink & celadon lotus pads (泼墨青绿荷叶)
    const padCount = 2 + (Math.random() > 0.45 ? 1 : 0);
    const pads = [];
    const mainPadAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < padCount; i++) {
      const a =
        mainPadAngle +
        (i * Math.PI * 2) / padCount +
        (Math.random() - 0.5) * 0.75;
      const dist = (26 + Math.random() * 34) * scale * (i === 0 ? 0.85 : 1.15);
      const radius =
        (i === 0 ? 44 + Math.random() * 18 : 26 + Math.random() * 20) * scale;
      // Precompute organic wavy edge lobes
      const lobes = [];
      const lobeCount = 16;
      for (let k = 0; k < lobeCount; k++) {
        lobes.push(0.9 + Math.sin(k * 2.1 + i) * 0.06 + Math.random() * 0.08);
      }
      pads.push({
        ox: Math.cos(a) * dist,
        oy: Math.sin(a) * dist,
        radius,
        rotation: Math.random() * Math.PI * 2,
        notchAngle: Math.random() * Math.PI * 2,
        delay: 0.05 + i * 0.14,
        // Balanced Song-style mineral celadon green mixed with soft ink
        celadonMix: 0.45 + Math.random() * 0.35,
        inkDepth: 0.52 + Math.random() * 0.3,
        veinCount: 7 + Math.floor(Math.random() * 4),
        lobes,
      });
    }

    // 3. Compose 3-tier layered lotus petals (浅胭脂写意荷花)
    const tiers = [
      // Outer layer (外瓣)
      {
        count: 7 + Math.floor(Math.random() * 2),
        length: 44 * scale,
        width: 17.5 * scale,
        delayBase: 0.24,
        rougeTip: 0.56,
        tiltOffset: baseRotation,
      },
      // Middle layer (中瓣)
      {
        count: 6 + Math.floor(Math.random() * 2),
        length: 34 * scale,
        width: 14.5 * scale,
        delayBase: 0.42,
        rougeTip: 0.72,
        tiltOffset: baseRotation + 0.32,
      },
      // Inner layer (内瓣)
      {
        count: 5 + Math.floor(Math.random() * 2),
        length: 23 * scale,
        width: 11 * scale,
        delayBase: 0.58,
        rougeTip: 0.84,
        tiltOffset: baseRotation + 0.65,
      },
    ];

    const petals = [];
    tiers.forEach((tier, tIdx) => {
      for (let i = 0; i < tier.count; i++) {
        const angle =
          tier.tiltOffset +
          (i / tier.count) * Math.PI * 2 +
          (Math.random() - 0.5) * 0.22;
        petals.push({
          tier: tIdx,
          angle,
          length: tier.length * (0.9 + Math.random() * 0.2),
          width: tier.width * (0.88 + Math.random() * 0.22),
          delay: tier.delayBase + i * 0.035 + Math.random() * 0.05,
          curve: (Math.random() - 0.5) * 0.22,
          rougeIntensity: tier.rougeTip * (0.82 + Math.random() * 0.32),
        });
      }
    });

    // 4. Optional companion half-open lotus bud on a slender ink stem (含苞斜逸)
    let bud = null;
    if (Math.random() < 0.72) {
      const budAngle = mainPadAngle + Math.PI + (Math.random() - 0.5) * 1.1;
      const budDist = (56 + Math.random() * 26) * scale;
      bud = {
        ox: Math.cos(budAngle) * budDist,
        oy: Math.sin(budAngle) * budDist,
        ctrlX: Math.cos(budAngle - 0.35) * budDist * 0.55,
        ctrlY: Math.sin(budAngle - 0.35) * budDist * 0.55,
        angle: budAngle + (Math.random() - 0.5) * 0.35,
        size: (17 + Math.random() * 7) * scale,
        delay: 0.35,
      };
    }

    // 5. Delicate ink water-grass & tiny floating duckweed accents (浮萍水草)
    const grasses = [];
    const grassCount = 2 + Math.floor(Math.random() * 3);
    const grassBaseAngle = mainPadAngle + Math.PI * 0.65;
    for (let i = 0; i < grassCount; i++) {
      const ga = grassBaseAngle + (Math.random() - 0.5) * 1.4;
      const startR = (18 + Math.random() * 26) * scale;
      const len = (36 + Math.random() * 34) * scale;
      grasses.push({
        sx: Math.cos(ga) * startR,
        sy: Math.sin(ga) * startR,
        cx: Math.cos(ga + 0.3) * (startR + len * 0.55),
        cy: Math.sin(ga + 0.3) * (startR + len * 0.55),
        ex: Math.cos(ga - 0.12) * (startR + len),
        ey: Math.sin(ga - 0.12) * (startR + len),
        width: (1.1 + Math.random() * 1.1) * scale,
        delay: 0.12 + i * 0.08,
      });
    }

    const duckweeds = [];
    const dwCount = 3 + Math.floor(Math.random() * 5);
    for (let i = 0; i < dwCount; i++) {
      const da = Math.random() * Math.PI * 2;
      const dr = (52 + Math.random() * 44) * scale;
      duckweeds.push({
        ox: Math.cos(da) * dr,
        oy: Math.sin(da) * dr,
        rx: (2.2 + Math.random() * 2.5) * scale,
        ry: (1.5 + Math.random() * 1.7) * scale,
        rot: Math.random() * Math.PI,
      });
    }

    // Compute sprite bounds for caching once bloomed
    const spriteRadius = Math.ceil(118 * scale);

    const lotus = {
      x,
      y,
      scale,
      age: 0,
      bloomDuration: 1.65,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.65 + Math.random() * 0.35,
      pads,
      petals,
      bud,
      grasses,
      duckweeds,
      spriteRadius,
      cachedCanvas: null,
      windAlpha: 1,
      windDismissed: false,
    };

    this.lotuses.push(lotus);

    // Keep memory crisp if someone blooms 60+ lotuses in one epic scroll
    if (this.lotuses.length > 64) {
      this.lotuses.shift();
    }

    return lotus;
  }

  /**
   * Spawns a gentle standalone water ripple (e.g. when hovering/starting).
   */
  spawnGentleRipple(x, y, maxRadius = 68) {
    this.ripples.push({
      x,
      y,
      age: 0,
      duration: 1.45,
      startRadius: 6,
      maxRadius,
      lineWidth: 1.4,
      alpha: 0.24,
      phase: Math.random() * Math.PI * 2,
      wobbleFreq: 4,
      wobbleAmp: 0.025,
      inkTint: [64, 78, 76],
    });
  }

  /**
   * Extracts actual petal & leaf scatter specs for the WindSystem (清风落英).
   */
  extractWindPetals() {
    const detached = [];
    for (const lotus of this.lotuses) {
      // Every lotus sheds its own rouge petals
      for (const p of lotus.petals) {
        if (Math.random() > 0.72) continue;
        const dist = p.length * 0.45;
        detached.push({
          x: lotus.x + Math.cos(p.angle) * dist,
          y: lotus.y + Math.sin(p.angle) * dist,
          length: p.length * (0.72 + Math.random() * 0.35),
          width: p.width * (0.72 + Math.random() * 0.3),
          angle: p.angle,
          rougeIntensity: p.rougeIntensity,
          isLeafFlecks: false,
        });
      }
      // Plus a few celadon/ink mist flecks from lotus pads
      for (const pad of lotus.pads) {
        for (let k = 0; k < 3; k++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * pad.radius * 0.85;
          detached.push({
            x: lotus.x + pad.ox + Math.cos(a) * r,
            y: lotus.y + pad.oy + Math.sin(a) * r,
            length: 10 + Math.random() * 14,
            width: 5 + Math.random() * 7,
            angle: a,
            rougeIntensity: 0,
            isLeafFlecks: true,
          });
        }
      }
    }
    return detached;
  }

  /**
   * Smoothly sweeps lotuses away behind the wind front during wind-clear.
   */
  applyWindFront(frontX, direction, featherWidth) {
    for (const lotus of this.lotuses) {
      const rel = direction >= 0 ? frontX - lotus.x : lotus.x - frontX;
      if (rel > -featherWidth * 0.2) {
        const progress = Math.min(1, (rel + featherWidth * 0.2) / (featherWidth * 0.85));
        lotus.windAlpha = Math.max(0, 1 - progress * 1.15);
        if (lotus.windAlpha <= 0.01) {
          lotus.windDismissed = true;
        }
      }
    }
  }

  clearAll() {
    this.lotuses = [];
    this.ripples = [];
  }

  update(dt) {
    this.time += dt;

    // Update water ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.duration) {
        this.ripples.splice(i, 1);
      }
    }

    // Update lotuses & cache finished lotuses onto crisp mini canvases
    for (let i = this.lotuses.length - 1; i >= 0; i--) {
      const lotus = this.lotuses[i];
      if (lotus.windDismissed) {
        this.lotuses.splice(i, 1);
        continue;
      }
      lotus.age += dt;
      if (!lotus.cachedCanvas && lotus.age >= lotus.bloomDuration + 0.2) {
        this._bakeLotusCache(lotus);
      }
    }
  }

  _bakeLotusCache(lotus) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = lotus.spriteRadius;
    const size = r * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(size * dpr);
    c.height = Math.ceil(size * dpr);
    const cctx = c.getContext('2d');
    cctx.scale(dpr, dpr);
    cctx.translate(r, r);
    this._drawLotusGeometry(cctx, lotus, lotus.bloomDuration + 0.5);
    lotus.cachedCanvas = c;
  }

  render(ctx) {
    // 1. Render water ripples underneath lotuses (水波荡漾)
    this._renderRipples(ctx);

    // 2. Render every lotus with gentle water breathing sway
    for (const lotus of this.lotuses) {
      if (lotus.windAlpha <= 0.01) continue;

      const swayAngle =
        Math.sin(this.time * lotus.swaySpeed + lotus.swayPhase) * 0.018;
      const driftX =
        Math.cos(this.time * lotus.swaySpeed * 0.7 + lotus.swayPhase) * 1.4;
      const driftY =
        Math.sin(this.time * lotus.swaySpeed * 0.9 + lotus.swayPhase) * 1.1;

      ctx.save();
      ctx.globalAlpha = lotus.windAlpha;
      ctx.translate(lotus.x + driftX, lotus.y + driftY);
      ctx.rotate(swayAngle);

      if (lotus.cachedCanvas) {
        const r = lotus.spriteRadius;
        ctx.drawImage(lotus.cachedCanvas, -r, -r, r * 2, r * 2);
      } else {
        this._drawLotusGeometry(ctx, lotus, lotus.age);
      }

      ctx.restore();
    }
  }

  _renderRipples(ctx) {
    for (const r of this.ripples) {
      if (r.age < 0) continue;
      const p = r.age / r.duration;
      const ease = easeOutCubic(p);
      const radius = r.startRadius + (r.maxRadius - r.startRadius) * ease;
      const fadeIn = Math.min(1, p * 5);
      const fadeOut = Math.pow(1 - p, 1.65);
      const alpha = r.alpha * fadeIn * fadeOut;

      if (alpha < 0.005) continue;

      const [cr, cg, cb] = r.inkTint;
      ctx.save();
      ctx.translate(r.x, r.y);

      // Soft outer ink-water halo
      ctx.beginPath();
      const segs = 56;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const wob =
          1 +
          Math.sin(a * r.wobbleFreq + r.phase + p * 2.5) * r.wobbleAmp +
          Math.cos(a * (r.wobbleFreq + 2) - r.phase) * r.wobbleAmp * 0.5;
        const px = Math.cos(a) * radius * wob;
        const py = Math.sin(a) * radius * wob;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha * 0.42})`;
      ctx.lineWidth = r.lineWidth * 2.6 * (1 - p * 0.35);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${cr - 8}, ${cg - 6}, ${cb - 6}, ${alpha})`;
      ctx.lineWidth = Math.max(0.6, r.lineWidth * (1 - p * 0.45));
      ctx.stroke();

      // Whisper-light pale inner water crest
      ctx.strokeStyle = `rgba(252, 249, 242, ${alpha * 0.55})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawLotusGeometry(ctx, lotus, age) {
    // 1. Subtle water grasses & duckweeds
    for (const g of lotus.grasses) {
      const gp = easeOutCubic((age - g.delay) / 0.65);
      if (gp <= 0.01) continue;
      ctx.save();
      ctx.strokeStyle = `rgba(54, 70, 62, ${0.32 * gp})`;
      ctx.lineWidth = g.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(g.sx, g.sy);
      const mx = g.sx + (g.cx - g.sx) * gp;
      const my = g.sy + (g.cy - g.sy) * gp;
      const ex = g.sx + (g.ex - g.sx) * gp;
      const ey = g.sy + (g.ey - g.sy) * gp;
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
      ctx.restore();
    }

    const dwP = easeOutCubic((age - 0.25) / 0.7);
    if (dwP > 0.01) {
      for (const dw of lotus.duckweeds) {
        ctx.save();
        ctx.translate(dw.ox, dw.oy);
        ctx.rotate(dw.rot);
        ctx.fillStyle = `rgba(82, 108, 92, ${0.36 * dwP})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, dw.rx * dwP, dw.ry * dwP, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. Expressive ink + celadon lotus pads (泼墨淡青绿荷叶)
    for (const pad of lotus.pads) {
      const pp = easeOutCubic((age - pad.delay) / 0.85);
      if (pp <= 0.01) continue;
      this._drawLotusPad(ctx, pad, pp);
    }

    // 3. Companion tilted bud on ink stem (含苞花蕾)
    if (lotus.bud) {
      const bp = easeOutCubic((age - lotus.bud.delay) / 0.85);
      if (bp > 0.01) {
        this._drawCompanionBud(ctx, lotus.bud, bp);
      }
    }

    // 4. Soft ink water shadow directly under main flower
    const flowerBaseP = easeOutCubic((age - 0.18) / 0.75);
    if (flowerBaseP > 0.01) {
      const shR = 36 * lotus.scale * flowerBaseP;
      const shGrad = ctx.createRadialGradient(2, 3, 2, 2, 3, shR);
      shGrad.addColorStop(0, `rgba(46, 54, 50, ${0.18 * flowerBaseP})`);
      shGrad.addColorStop(0.6, `rgba(60, 74, 68, ${0.07 * flowerBaseP})`);
      shGrad.addColorStop(1, 'rgba(60, 74, 68, 0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.arc(2, 3, shR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Tiered lotus petals: outer → middle → inner (逐层舒展)
    for (const petal of lotus.petals) {
      const p = (age - petal.delay) / 0.78;
      if (p <= 0) continue;
      const open = easeOutBackSoft(Math.min(1, p));
      this._drawLotusPetal(ctx, petal, open);
    }

    // 6. Golden-ochre seedpod & delicate stamens (淡泥金莲蓬花蕊)
    const coreP = easeOutCubic((age - 0.56) / 0.65);
    if (coreP > 0.01) {
      this._drawLotusCore(ctx, lotus.scale, coreP);
    }
  }

  _drawLotusPad(ctx, pad, progress) {
    const r = pad.radius * (0.28 + 0.72 * progress);
    ctx.save();
    ctx.translate(pad.ox, pad.oy);
    ctx.rotate(pad.rotation);

    // Subtle ink soak bleed beneath leaf rim
    const bleedGrad = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.16);
    bleedGrad.addColorStop(0, 'rgba(72, 96, 84, 0.08)');
    bleedGrad.addColorStop(0.75, 'rgba(84, 112, 98, 0.06)');
    bleedGrad.addColorStop(1, 'rgba(84, 112, 98, 0)');
    ctx.fillStyle = bleedGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.16, 0, Math.PI * 2);
    ctx.fill();

    // Organic notched scalloped lotus leaf silhouette with smooth watercolor curves
    const lobes = pad.lobes;
    const count = lobes.length;
    const pts = [];
    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const angle = frac * Math.PI * 2;
      // Smooth V-notch cleft around angle 0
      const distToNotch = Math.min(
        Math.abs(angle),
        Math.abs(angle - Math.PI * 2)
      );
      let notchFactor = 1;
      if (distToNotch < 0.28) {
        const u = distToNotch / 0.28;
        notchFactor = 0.22 + (1 - Math.pow(1 - u, 2)) * 0.78;
      }
      const rad = r * lobes[i] * notchFactor;
      pts.push({ x: Math.cos(angle) * rad, y: Math.sin(angle) * rad });
    }

    ctx.beginPath();
    const firstMidX = (pts[count - 1].x + pts[0].x) * 0.5;
    const firstMidY = (pts[count - 1].y + pts[0].y) * 0.5;
    ctx.moveTo(firstMidX, firstMidY);
    for (let i = 0; i < count; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % count];
      const midX = (curr.x + next.x) * 0.5;
      const midY = (curr.y + next.y) * 0.5;
      ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
    }
    ctx.closePath();

    // Watercolor blend: charcoal-ink core → mineral celadon green edge (墨青交融)
    const leafGrad = ctx.createRadialGradient(-r * 0.12, -r * 0.1, r * 0.06, 0, 0, r * 1.05);
    const alpha = (0.58 + pad.inkDepth * 0.22) * progress;
    leafGrad.addColorStop(0, `rgba(44, 58, 52, ${alpha * 0.92})`);
    leafGrad.addColorStop(0.45, `rgba(74, 102, 88, ${alpha * (0.72 + pad.celadonMix * 0.22)})`);
    leafGrad.addColorStop(0.84, `rgba(104, 134, 114, ${alpha * 0.62})`);
    leafGrad.addColorStop(1, `rgba(116, 144, 124, ${alpha * 0.34})`);
    ctx.fillStyle = leafGrad;
    ctx.fill();

    // Whisper-fine feathered ink wash rim around leaf edge
    ctx.strokeStyle = `rgba(48, 66, 58, ${0.22 * progress})`;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Radiating curved lotus leaf veins from umbilical point (叶脉)
    ctx.strokeStyle = `rgba(34, 44, 40, ${0.28 * progress})`;
    ctx.lineWidth = 0.75;
    for (let v = 0; v < pad.veinCount; v++) {
      const va = 0.35 + (v / pad.veinCount) * (Math.PI * 2 - 0.7);
      const len = r * (0.72 + (v % 2) * 0.12);
      const cAngle = va + 0.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(
        Math.cos(cAngle) * len * 0.55,
        Math.sin(cAngle) * len * 0.55,
        Math.cos(va) * len,
        Math.sin(va) * len
      );
      ctx.stroke();
    }

    // Leaf center navel dot (荷脐)
    ctx.fillStyle = `rgba(210, 198, 162, ${0.42 * progress})`;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.5, r * 0.055), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawLotusPetal(ctx, petal, open) {
    const len = petal.length * (0.35 + 0.65 * Math.min(1.06, open));
    const halfW = petal.width * 0.5 * (0.55 + 0.45 * Math.min(1.04, open));
    const curveShift = petal.curve * halfW * 1.4;
    const opacity = Math.min(1, open * 1.15);

    ctx.save();
    ctx.rotate(petal.angle);

    // Pointed organic lotus petal shape (荷瓣尖逸)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(
      len * 0.28,
      -halfW * 1.08 + curveShift,
      len * 0.72,
      -halfW * 0.82 + curveShift * 0.5,
      len,
      curveShift * 0.35
    );
    ctx.bezierCurveTo(
      len * 0.72,
      halfW * 0.82 + curveShift * 0.5,
      len * 0.28,
      halfW * 1.08 + curveShift,
      0,
      0
    );
    ctx.closePath();

    // Boneless watercolor wash: Xuan white base → soft rouge pink tip (浅胭脂晕染)
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    const rInt = petal.rougeIntensity;
    grad.addColorStop(0, `rgba(252, 248, 240, ${0.92 * opacity})`);
    grad.addColorStop(0.48, `rgba(249, 236, 232, ${0.88 * opacity})`);
    grad.addColorStop(
      0.8,
      `rgba(226, ${Math.round(148 - rInt * 24)}, ${Math.round(154 - rInt * 22)}, ${(0.64 + rInt * 0.26) * opacity})`
    );
    grad.addColorStop(
      1,
      `rgba(198, ${Math.round(92 - rInt * 14)}, ${Math.round(104 - rInt * 14)}, ${(0.76 + rInt * 0.18) * opacity})`
    );
    ctx.fillStyle = grad;
    ctx.fill();

    // Ultra-delicate Song gongbi-xieyi petal contour & central fine veins
    ctx.strokeStyle = `rgba(164, 96, 102, ${0.24 * opacity})`;
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // 3 faint longitudinal petal veins
    ctx.strokeStyle = `rgba(182, 114, 118, ${0.14 * opacity})`;
    ctx.lineWidth = 0.5;
    for (let v = -1; v <= 1; v++) {
      ctx.beginPath();
      ctx.moveTo(len * 0.14, 0);
      ctx.quadraticCurveTo(
        len * 0.55,
        v * halfW * 0.36 + curveShift * 0.4,
        len * 0.86,
        v * halfW * 0.12 + curveShift * 0.3
      );
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawLotusCore(ctx, scale, p) {
    const r = 8.2 * scale * p;
    ctx.save();

    // Warm mud-gold / gamboge lotus seedpod (淡泥金莲蓬)
    const coreGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 1, 0, 0, r);
    coreGrad.addColorStop(0, `rgba(232, 194, 108, ${0.95 * p})`);
    coreGrad.addColorStop(0.7, `rgba(198, 152, 68, ${0.88 * p})`);
    coreGrad.addColorStop(1, `rgba(148, 112, 54, ${0.72 * p})`);
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle lotus seed dimples
    ctx.fillStyle = `rgba(116, 86, 42, ${0.46 * p})`;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Radiating golden stamens (细密花蕊)
    const stamenCount = 16;
    for (let i = 0; i < stamenCount; i++) {
      const a = (i / stamenCount) * Math.PI * 2 + 0.15;
      const len = (11.5 + (i % 3) * 2.4) * scale * p;
      const sx = Math.cos(a) * r * 0.85;
      const sy = Math.sin(a) * r * 0.85;
      const ex = Math.cos(a) * len;
      const ey = Math.sin(a) * len;

      ctx.strokeStyle = `rgba(208, 162, 74, ${0.58 * p})`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(146, 94, 48, ${0.72 * p})`
          : `rgba(224, 174, 72, ${0.85 * p})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.15 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawCompanionBud(ctx, bud, p) {
    ctx.save();

    // Slender ink stem curving out from lotus cluster
    ctx.strokeStyle = `rgba(54, 72, 62, ${0.48 * p})`;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(bud.ctrlX * p, bud.ctrlY * p, bud.ox * p, bud.oy * p);
    ctx.stroke();

    // Half-open rouge-tipped bud
    ctx.translate(bud.ox * p, bud.oy * p);
    ctx.rotate(bud.angle);
    const sz = bud.size * p;

    // 3 overlapping snug bud petals
    [-0.24, 0.24, 0].forEach((rot, idx) => {
      ctx.save();
      ctx.rotate(rot);
      const len = idx === 2 ? sz * 1.12 : sz * 0.96;
      const hw = sz * 0.34;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(len * 0.3, -hw, len * 0.75, -hw * 0.7, len, 0);
      ctx.bezierCurveTo(len * 0.75, hw * 0.7, len * 0.3, hw, 0, 0);
      ctx.closePath();

      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, `rgba(116, 140, 114, ${0.75 * p})`);
      g.addColorStop(0.28, `rgba(249, 240, 232, ${0.9 * p})`);
      g.addColorStop(0.75, `rgba(216, 118, 126, ${0.82 * p})`);
      g.addColorStop(1, `rgba(186, 74, 86, ${0.88 * p})`);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    });

    ctx.restore();
  }
}
