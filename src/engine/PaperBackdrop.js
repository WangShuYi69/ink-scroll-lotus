/**
 * PaperBackdrop.js
 * Procedural warm raw Xuan rice paper (温润米白生宣), distant misty Song-style
 * mountains (远山烟岚), subtle vertical calligraphic title (落款), and hand-carved
 * cinnabar seal (朱砂篆刻小印「步步生莲」).
 */

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class PaperBackdrop {
  constructor() {
    this.paperCanvas = document.createElement('canvas');
    this.paperCtx = this.paperCanvas.getContext('2d');
    this.decorCanvas = document.createElement('canvas');
    this.decorCtx = this.decorCanvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.showDecor = true;
    this.mistPhase = 0;
  }

  resize(width, height, dpr = 1) {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.dpr = Math.min(2, dpr || 1);

    this.paperCanvas.width = Math.floor(this.width * this.dpr);
    this.paperCanvas.height = Math.floor(this.height * this.dpr);
    this.decorCanvas.width = Math.floor(this.width * this.dpr);
    this.decorCanvas.height = Math.floor(this.height * this.dpr);

    this._renderPaperTexture();
    this._renderScrollDecor();
  }

  _renderPaperTexture() {
    const ctx = this.paperCtx;
    const w = this.width;
    const h = this.height;
    const rand = seededRandom(82461);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Warm raw Xuan paper base gradient (温润米白生宣)
    const baseGrad = ctx.createRadialGradient(
      w * 0.48,
      h * 0.46,
      Math.min(w, h) * 0.08,
      w * 0.5,
      h * 0.5,
      Math.hypot(w, h) * 0.62
    );
    baseGrad.addColorStop(0, '#F7F3EA');
    baseGrad.addColorStop(0.55, '#F3EDE1');
    baseGrad.addColorStop(0.86, '#EDE4D4');
    baseGrad.addColorStop(1, '#E5D9C4');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Soft organic paper mottling / clouding (生宣纸浆云纹)
    for (let i = 0; i < 42; i++) {
      const cx = rand() * w;
      const cy = rand() * h;
      const rx = 90 + rand() * 260;
      const warm = rand() > 0.45;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
      grad.addColorStop(
        0,
        warm ? 'rgba(214, 198, 171, 0.065)' : 'rgba(255, 253, 248, 0.08)'
      );
      grad.addColorStop(1, 'rgba(244, 239, 229, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rx, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Fine mulberry/cellulose fibers (宣纸楮皮细丝纤维)
    const fiberCount = Math.min(2600, Math.floor((w * h) / 480));
    ctx.lineCap = 'round';
    for (let i = 0; i < fiberCount; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 5 + rand() * 24;
      const angle = rand() * Math.PI * 2;
      const bend = (rand() - 0.5) * 6;
      const mx = x + Math.cos(angle) * len * 0.5 - Math.sin(angle) * bend;
      const my = y + Math.sin(angle) * len * 0.5 + Math.cos(angle) * bend;
      const ex = x + Math.cos(angle) * len;
      const ey = y + Math.sin(angle) * len;

      const lightFiber = rand() > 0.55;
      ctx.strokeStyle = lightFiber
        ? `rgba(255, 252, 245, ${0.14 + rand() * 0.18})`
        : `rgba(176, 159, 134, ${0.055 + rand() * 0.085})`;
      ctx.lineWidth = 0.4 + rand() * 0.7;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
    }

    // 4. Subtle paper speckles & mineral flecks (极微纸屑颗粒)
    const speckCount = Math.min(1800, Math.floor((w * h) / 720));
    for (let i = 0; i < speckCount; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 0.35 + rand() * 0.9;
      ctx.fillStyle =
        rand() > 0.35
          ? `rgba(148, 132, 108, ${0.04 + rand() * 0.065})`
          : `rgba(92, 82, 68, ${0.03 + rand() * 0.045})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Ultra-subtle antique horizontal deckle / bamboo-screen laid lines (帘纹)
    ctx.strokeStyle = 'rgba(170, 153, 126, 0.028)';
    ctx.lineWidth = 0.7;
    const step = 11;
    for (let y = 6; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + (rand() - 0.5) * 1.2);
      ctx.stroke();
    }

    // 6. Delicate inner mounting frame hairline (极雅致素绢卷轴边线)
    const pad = Math.max(14, Math.min(26, Math.min(w, h) * 0.022));
    ctx.strokeStyle = 'rgba(138, 122, 98, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.strokeStyle = 'rgba(138, 122, 98, 0.07)';
    ctx.strokeRect(pad + 4, pad + 4, w - (pad + 4) * 2, h - (pad + 4) * 2);

    ctx.restore();
  }

  _renderScrollDecor() {
    const ctx = this.decorCtx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, this.decorCanvas.width, this.decorCanvas.height);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Distant misty Song-style mountains tucked softly near upper-left & lower-right edge
    // Leaving generous open negative space (留白) across the entire scroll center!
    this._drawMountainRange(ctx, w, h, {
      startX: -w * 0.04,
      endX: w * 0.48,
      baseY: h * 0.29,
      peakHeight: h * 0.145,
      seed: 109,
      topColor: 'rgba(62, 78, 76, 0.125)',
      midColor: 'rgba(84, 102, 98, 0.058)',
      fadeY: h * 0.33,
      layers: 3,
    });

    this._drawMountainRange(ctx, w, h, {
      startX: w * 0.56,
      endX: w * 1.04,
      baseY: h * 0.91,
      peakHeight: h * 0.125,
      seed: 317,
      topColor: 'rgba(68, 86, 82, 0.105)',
      midColor: 'rgba(92, 110, 104, 0.046)',
      fadeY: h * 0.955,
      layers: 2,
    });

    // 2. Soft drifting dawn mist band under distant peaks
    const mistGrad = ctx.createRadialGradient(
      w * 0.2,
      h * 0.27,
      10,
      w * 0.22,
      h * 0.27,
      w * 0.28
    );
    mistGrad.addColorStop(0, 'rgba(247, 243, 234, 0.65)');
    mistGrad.addColorStop(0.6, 'rgba(247, 243, 234, 0.25)');
    mistGrad.addColorStop(1, 'rgba(247, 243, 234, 0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 0, w * 0.55, h * 0.42);

    // 3. Traditional top-right vertical calligraphy inscription + Cinnabar Seal (画卷落款与朱砂小印)
    this._drawInscriptionAndSeal(ctx, w, h);

    ctx.restore();
  }

  _drawMountainRange(ctx, w, h, cfg) {
    const rand = seededRandom(cfg.seed);
    for (let layer = 0; layer < cfg.layers; layer++) {
      const layerShift = layer * 0.026 * h;
      const span = cfg.endX - cfg.startX;
      const steps = 44;
      const pts = [];

      const f1 = 1.4 + rand() * 1.6;
      const f2 = 3.2 + rand() * 2.5;
      const f3 = 6.5 + rand() * 4.0;
      const p1 = rand() * Math.PI * 2;
      const p2 = rand() * Math.PI * 2;
      const p3 = rand() * Math.PI * 2;
      const amp = cfg.peakHeight * (1 - layer * 0.26);

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = cfg.startX + t * span;
        // Bell envelope so ridges taper naturally into white mist at ends
        const env = Math.pow(Math.sin(t * Math.PI), 1.35);
        const ridge =
          (Math.sin(t * Math.PI * f1 + p1) * 0.52 +
            Math.sin(t * Math.PI * f2 + p2) * 0.3 +
            Math.sin(t * Math.PI * f3 + p3) * 0.18 +
            0.55) *
          0.65;
        const y = cfg.baseY + layerShift - Math.max(0, ridge) * amp * env;
        pts.push({ x, y });
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, cfg.fadeY + layerShift);
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) {
          ctx.lineTo(pts[i].x, pts[i].y);
        } else {
          const prev = pts[i - 1];
          const curr = pts[i];
          const cx = (prev.x + curr.x) * 0.5;
          const cy = (prev.y + curr.y) * 0.5;
          ctx.quadraticCurveTo(prev.x, prev.y, cx, cy);
        }
      }
      ctx.lineTo(pts[pts.length - 1].x, cfg.fadeY + layerShift);
      ctx.closePath();

      const grad = ctx.createLinearGradient(
        0,
        cfg.baseY - amp,
        0,
        cfg.fadeY + layerShift
      );
      grad.addColorStop(0, cfg.topColor);
      grad.addColorStop(0.55, cfg.midColor);
      grad.addColorStop(1, 'rgba(244, 239, 229, 0)');

      ctx.fillStyle = grad;
      ctx.fill();

      // Delicate pale ink ridge contour on closest mountain layer
      if (layer === cfg.layers - 1) {
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
          else ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.strokeStyle = 'rgba(60, 72, 70, 0.055)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawInscriptionAndSeal(ctx, w, h) {
    const compact = w < 640;
    const rightX = w - (compact ? 38 : 64);
    const startY = compact ? 52 : 68;

    ctx.save();

    // Main vertical title: 步 步 生 莲
    const titleChars = ['步', '步', '生', '莲'];
    const titleSize = compact ? 22 : 28;
    const titleStep = compact ? 30 : 38;
    ctx.font = `400 ${titleSize}px "STKaiti", "Kaiti SC", "KaiTi", "FangSong", "Songti SC", "Noto Serif SC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(42, 40, 36, 0.72)';

    titleChars.forEach((ch, idx) => {
      const jitterX = idx % 2 === 0 ? -0.5 : 0.6;
      ctx.fillText(ch, rightX + jitterX, startY + idx * titleStep);
    });

    // Subtle secondary vertical poetic line beside the title (to its left)
    const subX = rightX - (compact ? 26 : 36);
    const subY = startY + (compact ? 18 : 24);
    const subChars = ['水', '墨', '清', '风', '·', '莲', '影', '自', '来'];
    const subSize = compact ? 11 : 13;
    const subStep = compact ? 16 : 19;
    ctx.font = `400 ${subSize}px "FangSong", "STFangsong", "Songti SC", "Noto Serif SC", serif`;
    ctx.fillStyle = 'rgba(68, 64, 58, 0.48)';
    subChars.forEach((ch, idx) => {
      ctx.fillText(ch, subX, subY + idx * subStep);
    });

    // Cinnabar Seal (朱砂篆刻小印) positioned cleanly below main title
    const sealSize = compact ? 26 : 32;
    const sealX = rightX - sealSize / 2;
    const sealY = startY + titleChars.length * titleStep + (compact ? 4 : 8);
    this._drawCinnabarSeal(ctx, sealX, sealY, sealSize);

    ctx.restore();
  }

  _drawCinnabarSeal(ctx, x, y, size) {
    const rand = seededRandom(52013);
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    // Slight organic hand-stamped tilt
    ctx.rotate(-0.025);

    const half = size / 2;

    // Soft cinnabar paper-soak halo
    ctx.fillStyle = 'rgba(190, 52, 40, 0.08)';
    ctx.fillRect(-half - 1.5, -half - 1.5, size + 3, size + 3);

    // Hand-carved slightly irregular vermilion background (朱文/白文古印质感 - 白文印)
    ctx.beginPath();
    const corner = 2.6;
    ctx.roundRect(-half, -half, size, size, corner);
    const sealGrad = ctx.createLinearGradient(-half, -half, half, half);
    sealGrad.addColorStop(0, 'rgba(188, 48, 38, 0.88)');
    sealGrad.addColorStop(0.55, 'rgba(174, 41, 32, 0.84)');
    sealGrad.addColorStop(1, 'rgba(196, 54, 42, 0.86)');
    ctx.fillStyle = sealGrad;
    ctx.fill();

    // Subtle stone texture / antique carved chips along seal edge (金石残破韵味)
    for (let i = 0; i < 18; i++) {
      const px = (rand() - 0.5) * size;
      const py = (rand() - 0.5) * size;
      ctx.fillStyle =
        rand() > 0.5
          ? 'rgba(244, 239, 229, 0.22)'
          : 'rgba(130, 26, 20, 0.18)';
      ctx.fillRect(px, py, 0.9 + rand() * 1.4, 0.9 + rand() * 1.4);
    }

    // Crisp inner hairline carved frame
    ctx.strokeStyle = 'rgba(247, 243, 234, 0.42)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-half + 2.2, -half + 2.2, size - 4.4, size - 4.4);

    // 4-character carved seal layout (top-right → bottom-right → top-left → bottom-left: 步步生莲)
    const charSize = Math.round(size * 0.34);
    ctx.font = `700 ${charSize}px "LiSu", "STLiti", "KaiTi", "STKaiti", "Songti SC", serif`;
    ctx.fillStyle = 'rgba(249, 245, 238, 0.92)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const off = size * 0.22;
    ctx.fillText('步', off, -off + 0.5);
    ctx.fillText('步', off, off + 0.5);
    ctx.fillText('生', -off, -off + 0.5);
    ctx.fillText('莲', -off, off + 0.5);

    ctx.restore();
  }

  /**
   * Draw paper base + distant mountains/seal + subtle ambient floating cloud wisp.
   */
  render(ctx, dt = 0.016) {
    this.mistPhase += dt * 0.14;

    ctx.drawImage(this.paperCanvas, 0, 0, this.width, this.height);

    if (this.showDecor) {
      ctx.drawImage(this.decorCanvas, 0, 0, this.width, this.height);

      // Extremely delicate breathing mountain mist drift (云雾微动)
      const driftX = Math.sin(this.mistPhase) * 18;
      ctx.save();
      const g = ctx.createRadialGradient(
        this.width * 0.24 + driftX,
        this.height * 0.27,
        8,
        this.width * 0.24 + driftX,
        this.height * 0.27,
        this.width * 0.22
      );
      g.addColorStop(0, 'rgba(248, 244, 236, 0.26)');
      g.addColorStop(1, 'rgba(248, 244, 236, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.width * 0.55, this.height * 0.42);
      ctx.restore();
    }
  }
}
