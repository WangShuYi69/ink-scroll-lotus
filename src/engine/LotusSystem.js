/**
 * LotusSystem.js
 * Eastern Ink Lotus & Water Ripple system (步步生莲 · 并蒂双莲 · 水波扩散).
 * - Multi-ring organic ink-wash water ripples
 * - Smooth scalloped watercolor celadon lotus pads with radiating ink veins
 * - Tiered boneless/xieyi lotus blooms (浅胭脂水红晕染 + 淡泥金花蕊莲蓬)
 * - Rare Twin Lotus (并蒂双莲) triggered by fist/long-press qi gathering!
 * - Dual Day (白昼生宣) & Night (月夜青墨微光荷莲) luminous palette adaptation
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
    this.theme = 'day';
  }

  setTheme(theme) {
    const next = theme === 'night' ? 'night' : 'day';
    if (this.theme !== next) {
      this.theme = next;
      // Invalidate cached lotus sprites so existing lotuses seamlessly adopt moonlight glow!
      for (const l of this.lotuses) {
        l.cachedCanvas = null;
      }
    }
  }

  hasContent() {
    return this.lotuses.length > 0 || this.ripples.length > 0;
  }

  /**
   * Spawns organic water ripples and a bespoke ink-and-rouge lotus at (x, y).
   */
  spawnLotus(x, y, options = {}) {
    const scale = options.scale ?? 0.78 + Math.random() * 0.44;
    const baseRotation = options.baseRotation ?? Math.random() * Math.PI * 2;
    const isTwinMember = Boolean(options.isTwinMember);

    // 1. Concentric organic water ripples (unless suppressed for second member of a twin pair)
    if (!options.skipRipples) {
      const rippleCount = options.rippleCount ?? (3 + (Math.random() > 0.45 ? 1 : 0));
      for (let i = 0; i < rippleCount; i++) {
        this.ripples.push({
          x,
          y,
          age: -i * 0.22,
          duration: 2.35 + i * 0.45,
          startRadius: 10 + i * 5,
          maxRadius: (95 + i * 44) * scale * (options.rippleBoost ?? 1),
          lineWidth: 2.1 - i * 0.3,
          alpha: (0.34 - i * 0.055) * (options.rippleBoost ? 1.15 : 1),
          phase: Math.random() * Math.PI * 2,
          wobbleFreq: 3 + Math.floor(Math.random() * 3),
          wobbleAmp: 0.028 + Math.random() * 0.022,
          inkTint: i === 0 ? [52, 68, 66] : [76, 92, 88],
          goldenShimmer: Boolean(options.goldenShimmer && i === 0),
        });
      }
    }

    // 2. Asymmetric ink & celadon lotus pads
    const padCount = options.padCount ?? (2 + (Math.random() > 0.45 ? 1 : 0));
    const pads = [];
    const mainPadAngle = options.mainPadAngle ?? Math.random() * Math.PI * 2;
    for (let i = 0; i < padCount; i++) {
      const a =
        mainPadAngle +
        (i * Math.PI * 2) / padCount +
        (Math.random() - 0.5) * 0.75;
      const dist = (26 + Math.random() * 34) * scale * (i === 0 ? 0.85 : 1.15);
      const radius =
        (i === 0 ? 44 + Math.random() * 18 : 26 + Math.random() * 20) * scale;
      const lobes = [];
      for (let k = 0; k < 16; k++) {
        lobes.push(0.9 + Math.sin(k * 2.1 + i) * 0.06 + Math.random() * 0.08);
      }
      pads.push({
        ox: Math.cos(a) * dist,
        oy: Math.sin(a) * dist,
        radius,
        rotation: Math.random() * Math.PI * 2,
        delay: 0.05 + i * 0.14,
        celadonMix: 0.45 + Math.random() * 0.35,
        inkDepth: 0.52 + Math.random() * 0.3,
        veinCount: 7 + Math.floor(Math.random() * 4),
        lobes,
      });
    }

    // 3. Tiered boneless lotus petals
    const extraFull = isTwinMember ? 1 : 0;
    const tiers = [
      {
        count: 7 + extraFull + Math.floor(Math.random() * 2),
        length: 44 * scale,
        width: 17.5 * scale,
        delayBase: 0.22,
        rougeTip: isTwinMember ? 0.68 : 0.56,
        tiltOffset: baseRotation,
      },
      {
        count: 6 + extraFull + Math.floor(Math.random() * 2),
        length: 34 * scale,
        width: 14.5 * scale,
        delayBase: 0.4,
        rougeTip: isTwinMember ? 0.82 : 0.72,
        tiltOffset: baseRotation + 0.32,
      },
      {
        count: 5 + extraFull + Math.floor(Math.random() * 2),
        length: 23 * scale,
        width: 11 * scale,
        delayBase: 0.56,
        rougeTip: isTwinMember ? 0.92 : 0.84,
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

    // 4. Companion half-open lotus bud on slender ink stem
    let bud = null;
    if (options.forceBud || Math.random() < 0.72) {
      const budAngle =
        options.budAngle ?? mainPadAngle + Math.PI + (Math.random() - 0.5) * 1.1;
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

    // 5. Delicate ink water-grass & floating duckweed accents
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

    const spriteRadius = Math.ceil(124 * scale);

    const lotus = {
      x,
      y,
      scale,
      age: 0,
      bloomDuration: 1.75,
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
      goldenAura: isTwinMember,
      twinStemTo: options.twinStemTo || null,
    };

    this.lotuses.push(lotus);
    if (this.lotuses.length > 68) {
      this.lotuses.shift();
    }
    return lotus;
  }

  /**
   * Spawns a rare, luminous Twin Lotus composition (并蒂双莲) triggered by qi-gather release!
   */
  spawnTwinLotus(x, y) {
    const axis = (Math.random() - 0.5) * 0.75; // gentle diagonal pairing
    const sep = 34;
    const ax = x - Math.cos(axis) * sep;
    const ay = y - Math.sin(axis) * sep * 0.75;
    const bx = x + Math.cos(axis) * sep;
    const by = y + Math.sin(axis) * sep * 0.75;

    // Shared twin stem root slightly beneath center
    const rootX = x;
    const rootY = y + 48;

    const first = this.spawnLotus(ax, ay, {
      scale: 1.18,
      isTwinMember: true,
      rippleCount: 5,
      rippleBoost: 1.38,
      goldenShimmer: true,
      padCount: 3,
      mainPadAngle: axis + Math.PI * 0.85,
      forceBud: true,
      budAngle: axis - 1.1,
      twinStemTo: { dx: rootX - ax, dy: rootY - ay },
    });

    const second = this.spawnLotus(bx, by, {
      scale: 1.02,
      isTwinMember: true,
      skipRipples: true,
      padCount: 2,
      mainPadAngle: axis - Math.PI * 0.25,
      forceBud: true,
      budAngle: axis + 0.55,
      twinStemTo: { dx: rootX - bx, dy: rootY - by },
    });

    return [first, second];
  }

  extractWindPetals() {
    const detached = [];
    for (const lotus of this.lotuses) {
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

  /**
   * Uniformly fades all lotuses away during the rain-wash or cloud-roll transitions.
   */
  setUniformFade(alpha) {
    for (const lotus of this.lotuses) {
      lotus.windAlpha = Math.max(0, Math.min(1, alpha));
      if (lotus.windAlpha <= 0.01) {
        lotus.windDismissed = true;
      }
    }
  }

  clearAll() {
    this.lotuses = [];
    this.ripples = [];
  }

  update(dt) {
    this.time += dt;

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.duration) {
        this.ripples.splice(i, 1);
      }
    }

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
    this._renderRipples(ctx);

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
    const isNight = this.theme === 'night';
    for (const r of this.ripples) {
      if (r.age < 0) continue;
      const p = r.age / r.duration;
      const ease = easeOutCubic(p);
      const radius = r.startRadius + (r.maxRadius - r.startRadius) * ease;
      const fadeIn = Math.min(1, p * 5);
      const fadeOut = Math.pow(1 - p, 1.65);
      const alpha = r.alpha * fadeIn * fadeOut;

      if (alpha < 0.005) continue;

      const [cr, cg, cb] = isNight ? [174, 212, 220] : r.inkTint;
      ctx.save();
      ctx.translate(r.x, r.y);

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

      if (r.goldenShimmer) {
        ctx.strokeStyle = `rgba(226, 184, 96, ${alpha * 0.85})`;
        ctx.lineWidth = r.lineWidth * 2.2 * (1 - p * 0.3);
        ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha * 0.42})`;
        ctx.lineWidth = r.lineWidth * 2.6 * (1 - p * 0.35);
        ctx.stroke();
      }

      ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha})`;
      ctx.lineWidth = Math.max(0.6, r.lineWidth * (1 - p * 0.45));
      ctx.stroke();

      ctx.strokeStyle = isNight
        ? `rgba(224, 242, 246, ${alpha * 0.55})`
        : `rgba(252, 249, 242, ${alpha * 0.55})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawLotusGeometry(ctx, lotus, age) {
    const isNight = this.theme === 'night';

    // 0. Intertwined twin stem root if part of 并蒂双莲
    if (lotus.twinStemTo) {
      const sp = easeOutCubic(age / 0.75);
      if (sp > 0.01) {
        ctx.save();
        ctx.strokeStyle = isNight
          ? `rgba(116, 162, 146, ${0.62 * sp})`
          : `rgba(48, 66, 56, ${0.58 * sp})`;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(
          lotus.twinStemTo.dx * 0.25,
          lotus.twinStemTo.dy * 0.65,
          lotus.twinStemTo.dx * sp,
          lotus.twinStemTo.dy * sp
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    // 1. Water grasses & duckweed
    for (const g of lotus.grasses) {
      const gp = easeOutCubic((age - g.delay) / 0.65);
      if (gp <= 0.01) continue;
      ctx.save();
      ctx.strokeStyle = isNight
        ? `rgba(116, 166, 148, ${0.42 * gp})`
        : `rgba(54, 70, 62, ${0.32 * gp})`;
      ctx.lineWidth = g.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(g.sx, g.sy);
      ctx.quadraticCurveTo(
        g.sx + (g.cx - g.sx) * gp,
        g.sy + (g.cy - g.sy) * gp,
        g.sx + (g.ex - g.sx) * gp,
        g.sy + (g.ey - g.sy) * gp
      );
      ctx.stroke();
      ctx.restore();
    }

    const dwP = easeOutCubic((age - 0.25) / 0.7);
    if (dwP > 0.01) {
      for (const dw of lotus.duckweeds) {
        ctx.save();
        ctx.translate(dw.ox, dw.oy);
        ctx.rotate(dw.rot);
        ctx.fillStyle = isNight
          ? `rgba(122, 174, 152, ${0.46 * dwP})`
          : `rgba(82, 108, 92, ${0.36 * dwP})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, dw.rx * dwP, dw.ry * dwP, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. Smooth scalloped watercolor lotus pads
    for (const pad of lotus.pads) {
      const pp = easeOutCubic((age - pad.delay) / 0.85);
      if (pp <= 0.01) continue;
      this._drawLotusPad(ctx, pad, pp, isNight);
    }

    // 3. Companion tilted bud
    if (lotus.bud) {
      const bp = easeOutCubic((age - lotus.bud.delay) / 0.85);
      if (bp > 0.01) {
        this._drawCompanionBud(ctx, lotus.bud, bp, isNight);
      }
    }

    // 4. Flower shadow or moonlight/golden aura beneath bloom
    const flowerBaseP = easeOutCubic((age - 0.18) / 0.75);
    if (flowerBaseP > 0.01) {
      const shR = (lotus.goldenAura ? 56 : 42) * lotus.scale * flowerBaseP;
      const shGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, shR);
      if (lotus.goldenAura) {
        shGrad.addColorStop(0, `rgba(240, 202, 114, ${(isNight ? 0.34 : 0.22) * flowerBaseP})`);
        shGrad.addColorStop(0.55, `rgba(226, 174, 118, ${(isNight ? 0.14 : 0.08) * flowerBaseP})`);
        shGrad.addColorStop(1, 'rgba(226, 174, 118, 0)');
      } else if (isNight) {
        shGrad.addColorStop(0, `rgba(210, 232, 236, ${0.22 * flowerBaseP})`);
        shGrad.addColorStop(0.6, `rgba(140, 186, 194, ${0.08 * flowerBaseP})`);
        shGrad.addColorStop(1, 'rgba(140, 186, 194, 0)');
      } else {
        shGrad.addColorStop(0, `rgba(46, 54, 50, ${0.18 * flowerBaseP})`);
        shGrad.addColorStop(0.6, `rgba(60, 74, 68, ${0.07 * flowerBaseP})`);
        shGrad.addColorStop(1, 'rgba(60, 74, 68, 0)');
      }
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.arc(0, 0, shR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Tiered lotus petals
    for (const petal of lotus.petals) {
      const p = (age - petal.delay) / 0.78;
      if (p <= 0) continue;
      const open = easeOutBackSoft(Math.min(1, p));
      this._drawLotusPetal(ctx, petal, open, isNight);
    }

    // 6. Golden seedpod & stamens
    const coreP = easeOutCubic((age - 0.56) / 0.65);
    if (coreP > 0.01) {
      this._drawLotusCore(ctx, lotus.scale, coreP, isNight);
    }
  }

  _drawLotusPad(ctx, pad, progress, isNight) {
    const r = pad.radius * (0.28 + 0.72 * progress);
    ctx.save();
    ctx.translate(pad.ox, pad.oy);
    ctx.rotate(pad.rotation);

    const bleedGrad = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.16);
    bleedGrad.addColorStop(0, isNight ? 'rgba(64, 116, 108, 0.14)' : 'rgba(72, 96, 84, 0.08)');
    bleedGrad.addColorStop(0.75, isNight ? 'rgba(72, 128, 118, 0.08)' : 'rgba(84, 112, 98, 0.06)');
    bleedGrad.addColorStop(1, 'rgba(84, 112, 98, 0)');
    ctx.fillStyle = bleedGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.16, 0, Math.PI * 2);
    ctx.fill();

    // Smooth curved scalloped lotus pad
    const lobes = pad.lobes;
    const count = lobes.length;
    const pts = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const distToNotch = Math.min(Math.abs(angle), Math.abs(angle - Math.PI * 2));
      let notchFactor = 1;
      if (distToNotch < 0.28) {
        const u = distToNotch / 0.28;
        notchFactor = 0.22 + (1 - Math.pow(1 - u, 2)) * 0.78;
      }
      const rad = r * lobes[i] * notchFactor;
      pts.push({ x: Math.cos(angle) * rad, y: Math.sin(angle) * rad });
    }

    ctx.beginPath();
    ctx.moveTo((pts[count - 1].x + pts[0].x) * 0.5, (pts[count - 1].y + pts[0].y) * 0.5);
    for (let i = 0; i < count; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % count];
      ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
    }
    ctx.closePath();

    const leafGrad = ctx.createRadialGradient(-r * 0.12, -r * 0.1, r * 0.06, 0, 0, r * 1.05);
    const alpha = (0.58 + pad.inkDepth * 0.22) * progress;
    if (isNight) {
      leafGrad.addColorStop(0, `rgba(28, 62, 60, ${alpha * 0.94})`);
      leafGrad.addColorStop(0.5, `rgba(54, 104, 96, ${alpha * 0.84})`);
      leafGrad.addColorStop(0.86, `rgba(88, 146, 134, ${alpha * 0.68})`);
      leafGrad.addColorStop(1, `rgba(128, 184, 172, ${alpha * 0.36})`);
    } else {
      leafGrad.addColorStop(0, `rgba(44, 58, 52, ${alpha * 0.92})`);
      leafGrad.addColorStop(0.45, `rgba(74, 102, 88, ${alpha * (0.72 + pad.celadonMix * 0.22)})`);
      leafGrad.addColorStop(0.84, `rgba(104, 134, 114, ${alpha * 0.62})`);
      leafGrad.addColorStop(1, `rgba(116, 144, 124, ${alpha * 0.34})`);
    }
    ctx.fillStyle = leafGrad;
    ctx.fill();

    ctx.strokeStyle = isNight
      ? `rgba(148, 202, 192, ${0.26 * progress})`
      : `rgba(48, 66, 58, ${0.22 * progress})`;
    ctx.lineWidth = 1.05;
    ctx.stroke();

    // Radiating curved lotus veins
    ctx.strokeStyle = isNight
      ? `rgba(142, 192, 182, ${0.24 * progress})`
      : `rgba(34, 44, 40, ${0.28 * progress})`;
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

    ctx.fillStyle = isNight
      ? `rgba(218, 232, 202, ${0.46 * progress})`
      : `rgba(210, 198, 162, ${0.42 * progress})`;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.5, r * 0.055), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawLotusPetal(ctx, petal, open, isNight) {
    const len = petal.length * (0.35 + 0.65 * Math.min(1.06, open));
    const halfW = petal.width * 0.5 * (0.55 + 0.45 * Math.min(1.04, open));
    const curveShift = petal.curve * halfW * 1.4;
    const opacity = Math.min(1, open * 1.15);

    ctx.save();
    ctx.rotate(petal.angle);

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

    const grad = ctx.createLinearGradient(0, 0, len, 0);
    const rInt = petal.rougeIntensity;
    if (isNight) {
      // Luminous moonlit pearl-white petal blushing softly at tip
      grad.addColorStop(0, `rgba(246, 248, 246, ${0.94 * opacity})`);
      grad.addColorStop(0.5, `rgba(244, 224, 228, ${0.88 * opacity})`);
      grad.addColorStop(
        0.82,
        `rgba(234, ${Math.round(156 - rInt * 22)}, ${Math.round(168 - rInt * 18)}, ${(0.72 + rInt * 0.22) * opacity})`
      );
      grad.addColorStop(
        1,
        `rgba(222, ${Math.round(112 - rInt * 14)}, ${Math.round(126 - rInt * 12)}, ${(0.84 + rInt * 0.14) * opacity})`
      );
    } else {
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
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = isNight
      ? `rgba(232, 186, 194, ${0.32 * opacity})`
      : `rgba(164, 96, 102, ${0.24 * opacity})`;
    ctx.lineWidth = 0.75;
    ctx.stroke();

    ctx.strokeStyle = isNight
      ? `rgba(224, 152, 162, ${0.18 * opacity})`
      : `rgba(182, 114, 118, ${0.14 * opacity})`;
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

  _drawLotusCore(ctx, scale, p, isNight) {
    const r = 8.2 * scale * p;
    ctx.save();

    const coreGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 1, 0, 0, r);
    coreGrad.addColorStop(0, `rgba(246, 214, 124, ${(isNight ? 0.98 : 0.95) * p})`);
    coreGrad.addColorStop(0.7, `rgba(208, 162, 74, ${0.9 * p})`);
    coreGrad.addColorStop(1, `rgba(154, 116, 56, ${0.74 * p})`);
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(116, 86, 42, ${0.46 * p})`;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    const stamenCount = 16;
    for (let i = 0; i < stamenCount; i++) {
      const a = (i / stamenCount) * Math.PI * 2 + 0.15;
      const len = (11.5 + (i % 3) * 2.4) * scale * p;
      const sx = Math.cos(a) * r * 0.85;
      const sy = Math.sin(a) * r * 0.85;
      const ex = Math.cos(a) * len;
      const ey = Math.sin(a) * len;

      ctx.strokeStyle = `rgba(234, 188, 92, ${(isNight ? 0.72 : 0.58) * p})`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(164, 108, 54, ${0.76 * p})`
          : `rgba(244, 198, 92, ${0.9 * p})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.15 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawCompanionBud(ctx, bud, p, isNight) {
    ctx.save();
    ctx.strokeStyle = isNight
      ? `rgba(114, 162, 146, ${0.56 * p})`
      : `rgba(54, 72, 62, ${0.48 * p})`;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(bud.ctrlX * p, bud.ctrlY * p, bud.ox * p, bud.oy * p);
    ctx.stroke();

    ctx.translate(bud.ox * p, bud.oy * p);
    ctx.rotate(bud.angle);
    const sz = bud.size * p;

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
      g.addColorStop(0, `rgba(116, 148, 126, ${0.78 * p})`);
      g.addColorStop(0.28, `rgba(249, 240, 232, ${0.92 * p})`);
      g.addColorStop(0.75, `rgba(224, 126, 134, ${0.84 * p})`);
      g.addColorStop(1, `rgba(202, 84, 96, ${0.9 * p})`);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    });

    ctx.restore();
  }
}
