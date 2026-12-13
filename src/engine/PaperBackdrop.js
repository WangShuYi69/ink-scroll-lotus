/**
 * PaperBackdrop.js
 * Dual-atmosphere Xuan rice paper & Song scroll backdrop:
 * - Day (白昼生宣): Warm raw ivory Xuan paper, cellulose fibers, misty Song mountains
 * - Night (月夜青墨): Deep mineral indigo-slate night silk paper, luminous hazy full moon
 * - 4 selectable hand-carved cinnabar seals (步步生莲 / 清风徐来 / 鱼戏莲间 / 静观自得)
 * - Animated ink-bloom poetic couplet inscriptions (晕墨逐字题诗) included in PNG exports!
 */

export const SEAL_PRESETS = [
  { id: 'lotus', label: '步步生莲', chars: ['步', '步', '生', '莲'], sub: '水墨清风·莲影自来' },
  { id: 'breeze', label: '清风徐来', chars: ['清', '风', '徐', '来'], sub: '清风过处·墨韵留香' },
  { id: 'koi', label: '鱼戏莲间', chars: ['鱼', '戏', '莲', '间'], sub: '田田荷叶·锦鲤游波' },
  { id: 'zen', label: '静观自得', chars: ['静', '观', '自', '得'], sub: '空山烟雨·自在清欢' },
];

export const POEM_PRESETS = [
  { lines: ['江南可采莲', '莲叶何田田'], author: '汉乐府' },
  { lines: ['小荷才露尖尖角', '早有蜻蜓立上头'], author: '杨万里' },
  { lines: ['接天莲叶无穷碧', '映日荷花别样红'], author: '杨万里' },
  { lines: ['明月松间照', '清泉石上流'], author: '王维' },
  { lines: ['疏影横斜水清浅', '暗香浮动月黄昏'], author: '林逋' },
  { lines: ['空山新雨后', '天气晚来秋'], author: '王维' },
  { lines: ['风定落花深', '帘外拥红堆雪'], author: '李清照' },
  { lines: ['竹影扫阶尘不动', '月穿潭底水无痕'], author: '宋人诗' },
];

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
    this.dayPaperCanvas = document.createElement('canvas');
    this.nightPaperCanvas = document.createElement('canvas');
    this.dayDecorCanvas = document.createElement('canvas');
    this.nightDecorCanvas = document.createElement('canvas');

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.theme = 'day'; // 'day' | 'night'
    this.showDecor = true;
    this.sealIndex = 0;
    this.mistPhase = 0;

    // Animated ink-bloom poetic couplet (晕墨逐字题诗)
    this.activePoem = null; // { lines, author, age, totalChars }
    this.poemIndex = -1;
  }

  setTheme(theme) {
    this.theme = theme === 'night' ? 'night' : 'day';
  }

  setSealIndex(idx) {
    this.sealIndex = ((idx % SEAL_PRESETS.length) + SEAL_PRESETS.length) % SEAL_PRESETS.length;
    if (this.width > 0 && this.height > 0) {
      this._renderScrollDecor(this.dayDecorCanvas, false);
      this._renderScrollDecor(this.nightDecorCanvas, true);
    }
    return SEAL_PRESETS[this.sealIndex];
  }

  getSeal() {
    return SEAL_PRESETS[this.sealIndex];
  }

  /**
   * Cycles to the next classical poem and starts character-by-character ink-bloom animation.
   */
  inscribeNextPoem() {
    this.poemIndex = (this.poemIndex + 1) % (POEM_PRESETS.length + 1);
    if (this.poemIndex === POEM_PRESETS.length) {
      // Allow cycling to clean blank space after all poems
      this.activePoem = null;
      return null;
    }
    const preset = POEM_PRESETS[this.poemIndex];
    const totalChars =
      preset.lines.reduce((sum, l) => sum + l.length, 0) + preset.author.length + 1;
    this.activePoem = {
      lines: preset.lines,
      author: preset.author,
      age: 0,
      totalChars,
    };
    return preset;
  }

  clearPoem() {
    this.activePoem = null;
  }

  resize(width, height, dpr = 1) {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.dpr = Math.min(2, dpr || 1);

    const pw = Math.floor(this.width * this.dpr);
    const ph = Math.floor(this.height * this.dpr);
    [
      this.dayPaperCanvas,
      this.nightPaperCanvas,
      this.dayDecorCanvas,
      this.nightDecorCanvas,
    ].forEach((c) => {
      c.width = pw;
      c.height = ph;
    });

    this._renderPaperTexture(this.dayPaperCanvas, false);
    this._renderPaperTexture(this.nightPaperCanvas, true);
    this._renderScrollDecor(this.dayDecorCanvas, false);
    this._renderScrollDecor(this.nightDecorCanvas, true);
  }

  _renderPaperTexture(canvas, isNight) {
    const ctx = canvas.getContext('2d');
    const w = this.width;
    const h = this.height;
    const rand = seededRandom(82461);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Base gradient: Day raw ivory Xuan vs Night deep mineral indigo-slate Xuan
    const baseGrad = ctx.createRadialGradient(
      isNight ? w * 0.25 : w * 0.48,
      isNight ? h * 0.24 : h * 0.46,
      Math.min(w, h) * 0.08,
      w * 0.5,
      h * 0.5,
      Math.hypot(w, h) * 0.65
    );
    if (isNight) {
      baseGrad.addColorStop(0, '#22333D');
      baseGrad.addColorStop(0.42, '#17232B');
      baseGrad.addColorStop(0.8, '#101A21');
      baseGrad.addColorStop(1, '#0B1217');
    } else {
      baseGrad.addColorStop(0, '#F7F3EA');
      baseGrad.addColorStop(0.55, '#F3EDE1');
      baseGrad.addColorStop(0.86, '#EDE4D4');
      baseGrad.addColorStop(1, '#E5D9C4');
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Organic paper cloud mottling
    for (let i = 0; i < 42; i++) {
      const cx = rand() * w;
      const cy = rand() * h;
      const rx = 90 + rand() * 260;
      const warm = rand() > 0.45;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
      if (isNight) {
        grad.addColorStop(
          0,
          warm ? 'rgba(62, 92, 104, 0.075)' : 'rgba(12, 20, 26, 0.14)'
        );
        grad.addColorStop(1, 'rgba(18, 28, 36, 0)');
      } else {
        grad.addColorStop(
          0,
          warm ? 'rgba(214, 198, 171, 0.065)' : 'rgba(255, 253, 248, 0.08)'
        );
        grad.addColorStop(1, 'rgba(244, 239, 229, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rx, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Fine mulberry/cellulose fibers (楮皮细丝纤维)
    const fiberCount = Math.min(2400, Math.floor((w * h) / 520));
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
      if (isNight) {
        ctx.strokeStyle = lightFiber
          ? `rgba(176, 204, 212, ${0.035 + rand() * 0.048})`
          : `rgba(8, 14, 18, ${0.08 + rand() * 0.09})`;
      } else {
        ctx.strokeStyle = lightFiber
          ? `rgba(255, 252, 245, ${0.14 + rand() * 0.18})`
          : `rgba(176, 159, 134, ${0.055 + rand() * 0.085})`;
      }
      ctx.lineWidth = 0.4 + rand() * 0.7;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
    }

    // 4. Subtle antique horizontal bamboo-screen laid lines (帘纹)
    ctx.strokeStyle = isNight
      ? 'rgba(148, 178, 188, 0.022)'
      : 'rgba(170, 153, 126, 0.028)';
    ctx.lineWidth = 0.7;
    for (let y = 6; y < h; y += 11) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + (rand() - 0.5) * 1.2);
      ctx.stroke();
    }

    // 5. Delicate inner scroll mounting border (卷轴细线装裱)
    const pad = Math.max(14, Math.min(26, Math.min(w, h) * 0.022));
    ctx.strokeStyle = isNight
      ? 'rgba(176, 204, 212, 0.14)'
      : 'rgba(138, 122, 98, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.strokeStyle = isNight
      ? 'rgba(176, 204, 212, 0.06)'
      : 'rgba(138, 122, 98, 0.07)';
    ctx.strokeRect(pad + 4, pad + 4, w - (pad + 4) * 2, h - (pad + 4) * 2);

    ctx.restore();
  }

  _renderScrollDecor(canvas, isNight) {
    const ctx = canvas.getContext('2d');
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. In Night Mode: Luminous misty Song full moon tucked softly above distant peaks (一轮冷月)
    if (isNight) {
      const mx = w * 0.22;
      const my = h * 0.175;
      const mr = Math.max(26, Math.min(44, Math.min(w, h) * 0.052));

      // Wide ethereal moonlight mist halo
      const outerHalo = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 5.2);
      outerHalo.addColorStop(0, 'rgba(218, 236, 234, 0.22)');
      outerHalo.addColorStop(0.35, 'rgba(154, 194, 200, 0.085)');
      outerHalo.addColorStop(1, 'rgba(22, 34, 42, 0)');
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(mx, my, mr * 5.2, 0, Math.PI * 2);
      ctx.fill();

      // Moon disc with soft pearl-ivory parchment glow
      const moonDisc = ctx.createRadialGradient(mx - mr * 0.18, my - mr * 0.18, mr * 0.08, mx, my, mr);
      moonDisc.addColorStop(0, 'rgba(250, 248, 236, 0.92)');
      moonDisc.addColorStop(0.72, 'rgba(232, 236, 224, 0.82)');
      moonDisc.addColorStop(1, 'rgba(202, 220, 218, 0.18)');
      ctx.fillStyle = moonDisc;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Distant misty Song-style mountains
    this._drawMountainRange(ctx, w, h, {
      startX: -w * 0.04,
      endX: w * 0.48,
      baseY: h * 0.29,
      peakHeight: h * 0.145,
      seed: 109,
      topColor: isNight ? 'rgba(98, 134, 146, 0.22)' : 'rgba(62, 78, 76, 0.125)',
      midColor: isNight ? 'rgba(68, 98, 112, 0.11)' : 'rgba(84, 102, 98, 0.058)',
      ridgeColor: isNight ? 'rgba(162, 198, 206, 0.12)' : 'rgba(60, 72, 70, 0.055)',
      fadeColor: isNight ? 'rgba(18, 28, 36, 0)' : 'rgba(244, 239, 229, 0)',
      fadeY: h * 0.33,
      layers: 3,
    });

    this._drawMountainRange(ctx, w, h, {
      startX: w * 0.56,
      endX: w * 1.04,
      baseY: h * 0.91,
      peakHeight: h * 0.125,
      seed: 317,
      topColor: isNight ? 'rgba(86, 118, 130, 0.19)' : 'rgba(68, 86, 82, 0.105)',
      midColor: isNight ? 'rgba(54, 80, 92, 0.09)' : 'rgba(92, 110, 104, 0.046)',
      ridgeColor: isNight ? 'rgba(148, 184, 194, 0.09)' : 'rgba(60, 72, 70, 0.045)',
      fadeColor: isNight ? 'rgba(16, 24, 32, 0)' : 'rgba(244, 239, 229, 0)',
      fadeY: h * 0.955,
      layers: 2,
    });

    // 3. Soft drifting mist band under upper-left mountains
    const mistGrad = ctx.createRadialGradient(
      w * 0.22,
      h * 0.28,
      10,
      w * 0.22,
      h * 0.28,
      w * 0.28
    );
    if (isNight) {
      mistGrad.addColorStop(0, 'rgba(30, 46, 56, 0.62)');
      mistGrad.addColorStop(0.6, 'rgba(24, 38, 46, 0.22)');
      mistGrad.addColorStop(1, 'rgba(24, 38, 46, 0)');
    } else {
      mistGrad.addColorStop(0, 'rgba(247, 243, 234, 0.65)');
      mistGrad.addColorStop(0.6, 'rgba(247, 243, 234, 0.25)');
      mistGrad.addColorStop(1, 'rgba(247, 243, 234, 0)');
    }
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 0, w * 0.55, h * 0.42);

    // 4. Vertical calligraphy title + selectable Cinnabar Seal (落款与朱砂闲章)
    this._drawInscriptionAndSeal(ctx, w, h, isNight);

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

      const grad = ctx.createLinearGradient(0, cfg.baseY - amp, 0, cfg.fadeY + layerShift);
      grad.addColorStop(0, cfg.topColor);
      grad.addColorStop(0.55, cfg.midColor);
      grad.addColorStop(1, cfg.fadeColor);

      ctx.fillStyle = grad;
      ctx.fill();

      if (layer === cfg.layers - 1) {
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
          else ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.strokeStyle = cfg.ridgeColor;
        ctx.lineWidth = 1.05;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawInscriptionAndSeal(ctx, w, h, isNight) {
    const compact = w < 640;
    const rightX = w - (compact ? 38 : 64);
    const startY = compact ? 52 : 68;
    const seal = this.getSeal();

    ctx.save();

    // Main vertical title (matches selected seal theme!)
    const titleChars = seal.chars;
    const titleSize = compact ? 22 : 28;
    const titleStep = compact ? 30 : 38;
    ctx.font = `400 ${titleSize}px "STKaiti", "Kaiti SC", "KaiTi", "FangSong", "Songti SC", "Noto Serif SC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isNight
      ? 'rgba(226, 236, 232, 0.78)'
      : 'rgba(42, 40, 36, 0.72)';

    titleChars.forEach((ch, idx) => {
      const jitterX = idx % 2 === 0 ? -0.5 : 0.6;
      ctx.fillText(ch, rightX + jitterX, startY + idx * titleStep);
    });

    // Secondary poetic vertical column beside title
    const subX = rightX - (compact ? 26 : 36);
    const subY = startY + (compact ? 18 : 24);
    const subChars = Array.from(seal.sub);
    const subSize = compact ? 11 : 13;
    const subStep = compact ? 16 : 19;
    ctx.font = `400 ${subSize}px "FangSong", "STFangsong", "Songti SC", "Noto Serif SC", serif`;
    ctx.fillStyle = isNight
      ? 'rgba(186, 208, 212, 0.52)'
      : 'rgba(68, 64, 58, 0.48)';
    subChars.forEach((ch, idx) => {
      ctx.fillText(ch, subX, subY + idx * subStep);
    });

    // Hand-carved Cinnabar Seal (朱砂篆刻小印)
    const sealSize = compact ? 26 : 32;
    const sealX = rightX - sealSize / 2;
    const sealY = startY + titleChars.length * titleStep + (compact ? 4 : 8);
    this._drawCinnabarSeal(ctx, sealX, sealY, sealSize, seal.chars, isNight);

    ctx.restore();
  }

  _drawCinnabarSeal(ctx, x, y, size, chars, isNight) {
    const rand = seededRandom(52013 + this.sealIndex * 97);
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    ctx.rotate(-0.025);

    const half = size / 2;

    // Soft cinnabar paper-soak halo
    ctx.fillStyle = isNight
      ? 'rgba(218, 66, 54, 0.16)'
      : 'rgba(190, 52, 40, 0.08)';
    ctx.fillRect(-half - 1.5, -half - 1.5, size + 3, size + 3);

    // Antique vermilion stone stamp body
    ctx.beginPath();
    ctx.roundRect(-half, -half, size, size, 2.6);
    const sealGrad = ctx.createLinearGradient(-half, -half, half, half);
    if (isNight) {
      sealGrad.addColorStop(0, 'rgba(214, 62, 50, 0.92)');
      sealGrad.addColorStop(1, 'rgba(186, 46, 38, 0.88)');
    } else {
      sealGrad.addColorStop(0, 'rgba(188, 48, 38, 0.88)');
      sealGrad.addColorStop(0.55, 'rgba(174, 41, 32, 0.84)');
      sealGrad.addColorStop(1, 'rgba(196, 54, 42, 0.86)');
    }
    ctx.fillStyle = sealGrad;
    ctx.fill();

    // Subtle stone texture chips
    for (let i = 0; i < 16; i++) {
      const px = (rand() - 0.5) * size;
      const py = (rand() - 0.5) * size;
      ctx.fillStyle =
        rand() > 0.5
          ? 'rgba(244, 239, 229, 0.2)'
          : 'rgba(120, 22, 16, 0.18)';
      ctx.fillRect(px, py, 0.9 + rand() * 1.3, 0.9 + rand() * 1.3);
    }

    ctx.strokeStyle = 'rgba(247, 243, 234, 0.42)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-half + 2.2, -half + 2.2, size - 4.4, size - 4.4);

    // 2x2 traditional right-to-left seal order
    const charSize = Math.round(size * 0.34);
    ctx.font = `700 ${charSize}px "LiSu", "STLiti", "KaiTi", "STKaiti", "Songti SC", serif`;
    ctx.fillStyle = 'rgba(250, 246, 238, 0.94)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const off = size * 0.22;
    ctx.fillText(chars[0] || '步', off, -off + 0.5);
    ctx.fillText(chars[1] || '步', off, off + 0.5);
    ctx.fillText(chars[2] || '生', -off, -off + 0.5);
    ctx.fillText(chars[3] || '莲', -off, off + 0.5);

    ctx.restore();
  }

  /**
   * Renders character-by-character ink-bloom poetic couplet in the left scroll space (晕墨题诗).
   */
  _renderPoem(ctx, dt) {
    if (!this.activePoem) return;
    this.activePoem.age += dt;

    const isNight = this.theme === 'night';
    const compact = this.width < 680;
    const baseColX = compact ? 64 : 112;
    const startY = compact ? 92 : 116;
    const charSize = compact ? 17 : 21;
    const charStep = compact ? 24 : 30;
    const colGap = compact ? 28 : 36;

    const charDelay = 0.16; // Smooth poetic calligraphic reveal rhythm
    const fadeDur = 0.72;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let charCounter = 0;

    // Render couplet right-to-left (column 0 on right, column 1 on left)
    this.activePoem.lines.forEach((line, colIdx) => {
      const colX = baseColX + (this.activePoem.lines.length - 1 - colIdx) * colGap;
      const chars = Array.from(line);
      ctx.font = `400 ${charSize}px "STKaiti", "Kaiti SC", "KaiTi", "FangSong", "Songti SC", serif`;

      chars.forEach((ch, rowIdx) => {
        const idx = charCounter++;
        const elapsed = this.activePoem.age - idx * charDelay;
        if (elapsed <= 0) return;

        const p = Math.min(1, elapsed / fadeDur);
        const ease = 1 - Math.pow(1 - p, 2.4);
        const cy = startY + rowIdx * charStep;

        // Wet ink halo bleeding gently as each character emerges (晕墨浮现)
        if (p < 0.95) {
          const haloA = Math.sin(p * Math.PI) * (isNight ? 0.16 : 0.12);
          const haloR = charSize * (0.55 + p * 0.35);
          const hg = ctx.createRadialGradient(colX, cy, 1, colX, cy, haloR);
          hg.addColorStop(
            0,
            isNight
              ? `rgba(188, 218, 224, ${haloA})`
              : `rgba(48, 54, 52, ${haloA})`
          );
          hg.addColorStop(1, 'rgba(48, 54, 52, 0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(colX, cy, haloR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.translate(colX, cy);
        const s = 1.07 - 0.07 * ease;
        ctx.scale(s, s);
        ctx.fillStyle = isNight
          ? `rgba(224, 236, 234, ${0.76 * ease})`
          : `rgba(40, 44, 42, ${0.72 * ease})`;
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      });
    });

    // Subtle author attribution & tiny cinnabar dot seal to the left of the poem
    const authorElapsed = this.activePoem.age - charCounter * charDelay - 0.12;
    if (authorElapsed > 0) {
      const ap = Math.min(1, authorElapsed / 0.65);
      const authorX = baseColX - (compact ? 22 : 28);
      const authorStartY = startY + (compact ? 42 : 56);
      const authorSize = compact ? 11 : 13;
      ctx.font = `400 ${authorSize}px "FangSong", "STFangsong", "Songti SC", serif`;
      ctx.fillStyle = isNight
        ? `rgba(182, 206, 210, ${0.52 * ap})`
        : `rgba(74, 72, 66, ${0.52 * ap})`;

      const aChars = ['—', ...Array.from(this.activePoem.author)];
      aChars.forEach((ch, idx) => {
        ctx.fillText(ch, authorX, authorStartY + idx * (compact ? 15 : 18));
      });

      // Tiny miniature cinnabar dot stamp below author
      const stampY = authorStartY + aChars.length * (compact ? 15 : 18) + 6;
      ctx.fillStyle = `rgba(192, 54, 42, ${0.78 * ap})`;
      ctx.beginPath();
      ctx.roundRect(authorX - 4.5, stampY - 4.5, 9, 9, 1.8);
      ctx.fill();
    }

    ctx.restore();
  }

  render(ctx, dt = 0.016) {
    this.mistPhase += dt * 0.14;
    const isNight = this.theme === 'night';

    ctx.drawImage(
      isNight ? this.nightPaperCanvas : this.dayPaperCanvas,
      0,
      0,
      this.width,
      this.height
    );

    if (this.showDecor) {
      ctx.drawImage(
        isNight ? this.nightDecorCanvas : this.dayDecorCanvas,
        0,
        0,
        this.width,
        this.height
      );

      // Gentle breathing mountain mist drift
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
      if (isNight) {
        g.addColorStop(0, 'rgba(32, 50, 62, 0.28)');
        g.addColorStop(1, 'rgba(32, 50, 62, 0)');
      } else {
        g.addColorStop(0, 'rgba(248, 244, 236, 0.26)');
        g.addColorStop(1, 'rgba(248, 244, 236, 0)');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.width * 0.55, this.height * 0.42);
      ctx.restore();
    }

    // Ink-bloom poetic couplet overlay
    this._renderPoem(ctx, dt);
  }
}
