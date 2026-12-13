/**
 * InkScrollEngine.js
 * Master 60fps high-DPI compositor uniting every Eastern aesthetic layer:
 * 1. Dual Day/Night Xuan Paper + Distant Mountains + Moon + Selectable Seal + Ink-Bloom Poem
 * 2. Living Ink & Cinnabar Koi Fish swimming beneath the pond surface (墨池锦鲤)
 * 3. Jiangnan Rain Surface Ripples (烟雨微澜)
 * 4. Calligraphic Brush / Bamboo / Plum Blossoms with Day↔Night harmony (墨/竹/梅)
 * 5. Water Ripples, Blooming Lotuses & Rare Twin Lotuses (步步生莲 · 并蒂双莲)
 * 6. Perching Ink-and-Crimson Dragonflies (点水蜻蜓)
 * 7. Startled Minimalist Ink Birds (惊起飞鸟)
 * 8. Slanted Misty Rain Threads & Glowing Golden Moonlit Fireflies (烟雨 · 流萤)
 * 9. Three Poetic Clear Transitions (清风吹散 / 烟雨洇洗 / 墨云漫卷)
 * 10. Whisper-subtle Brush Cursor, Palm Ripple Ring & Swirling Qi-Gather Vortex (握拳/长按聚气)
 */

import { PaperBackdrop } from './PaperBackdrop.js';
import { BrushSystem } from './BrushSystem.js';
import { LotusSystem } from './LotusSystem.js';
import { BirdSystem } from './BirdSystem.js';
import { WindSystem } from './WindSystem.js';
import { KoiSystem } from './KoiSystem.js';
import { DragonflySystem } from './DragonflySystem.js';
import { AtmosphereSystem } from './AtmosphereSystem.js';

export class InkScrollEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.paper = new PaperBackdrop();
    this.brush = new BrushSystem();
    this.lotus = new LotusSystem();
    this.birds = new BirdSystem();
    this.wind = new WindSystem();
    this.koi = new KoiSystem();
    this.dragonflies = new DragonflySystem();
    this.atmosphere = new AtmosphereSystem();

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.theme = 'day'; // 'day' | 'night'

    this.rafId = null;
    this.lastFrameTime = 0;
    this.time = 0;

    // Visual cursor / gesture indicator state
    this.cursor = {
      visible: false,
      x: 0,
      y: 0,
      mode: 'brush', // 'brush' | 'palm' | 'qi' | 'hover'
      palmCharge: 0,
      qiCharge: 0, // 0..1 swirling ink qi charge for Twin Lotus (并蒂双莲)
      active: false,
    };

    this.resize();
  }

  resize() {
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.paper.resize(this.width, this.height, this.dpr);
    this.brush.resize(this.width, this.height, this.dpr);
    this.birds.resize(this.width, this.height);
    this.wind.resize(this.width, this.height);
    this.koi.resize(this.width, this.height);
    this.dragonflies.resize(this.width, this.height);
    this.atmosphere.resize(this.width, this.height);
  }

  start() {
    if (this.rafId) return;
    this.lastFrameTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.update(dt);
      this.render(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  // --- Theme & Aesthetics Setters ---
  setTheme(theme) {
    this.theme = theme === 'night' ? 'night' : 'day';
    this.paper.setTheme(this.theme);
    this.brush.setTheme(this.theme);
    this.lotus.setTheme(this.theme);
    this.birds.setTheme(this.theme);
    this.wind.setTheme(this.theme);
    this.koi.setTheme(this.theme);
    this.dragonflies.setTheme(this.theme);
    this.atmosphere.setTheme(this.theme);
  }

  getTheme() {
    return this.theme;
  }

  setInkPreset(key) {
    this.brush.setPreset(key);
  }

  setBrushStyle(style) {
    this.brush.setBrushStyle(style);
  }

  getBrushStyle() {
    return this.brush.getBrushStyle();
  }

  setClearMode(mode) {
    this.wind.setMode(mode);
  }

  getClearMode() {
    return this.wind.getMode();
  }

  setRainEnabled(enabled) {
    this.atmosphere.setRainEnabled(enabled);
  }

  setKoiEnabled(enabled) {
    this.koi.setEnabled(enabled);
  }

  setDragonflyEnabled(enabled) {
    this.dragonflies.setEnabled(enabled);
  }

  setShowDecor(show) {
    this.paper.showDecor = Boolean(show);
  }

  setSealIndex(idx) {
    return this.paper.setSealIndex(idx);
  }

  inscribeNextPoem() {
    return this.paper.inscribeNextPoem();
  }

  hasArtwork() {
    return this.brush.hasInk || this.lotus.hasContent();
  }

  // --- Brush interactions ---
  startBrush(x, y) {
    if (this.wind.active) return;
    this.brush.startStroke(x, y);
    this.setCursor(x, y, 'brush', true);
    if (this.callbacks.onBrushMove) {
      this.callbacks.onBrushMove(0.15, this.brush.getBrushStyle());
    }
  }

  moveBrush(x, y) {
    if (this.wind.active) return;
    const speed = this.brush.moveStroke(x, y);
    this.setCursor(x, y, 'brush', true);
    if (this.callbacks.onBrushMove && speed > 0.02) {
      this.callbacks.onBrushMove(speed, this.brush.getBrushStyle());
    }
  }

  endBrush() {
    this.brush.endStroke();
    this.cursor.active = false;
  }

  // --- Single Lotus Bloom (步步生莲) ---
  bloomLotusAt(x, y, options = {}) {
    if (this.wind.active) return false;
    this.brush.endStroke();
    const lotus = this.lotus.spawnLotus(x, y, options);
    const birdCount = options.birdCount ?? (1 + Math.floor(Math.random() * 3));
    this.birds.spawnFlock(x, y, birdCount);

    // Living wildlife reactions!
    this.koi.disturbAt(x, y, 220);
    this.dragonflies.disturbAt(x, y, 130);
    this.dragonflies.inviteVisitor(x, y);

    if (this.callbacks.onLotusBloom) {
      this.callbacks.onLotusBloom({ x, y, birdCount, lotus, isTwin: false });
    }
    return true;
  }

  // --- Rare Twin Lotus Bloom (并蒂双莲) ---
  bloomTwinLotusAt(x, y) {
    if (this.wind.active) return false;
    this.brush.endStroke();
    const pair = this.lotus.spawnTwinLotus(x, y);
    const birdCount = 4 + Math.floor(Math.random() * 3);
    this.birds.spawnFlock(x, y, birdCount);

    this.koi.disturbAt(x, y, 310);
    this.dragonflies.disturbAt(x, y, 180);
    this.dragonflies.inviteVisitor(x, y);

    if (this.callbacks.onLotusBloom) {
      this.callbacks.onLotusBloom({ x, y, birdCount, lotus: pair, isTwin: true });
    }
    return true;
  }

  // --- Poetic Clear Transitions (清风 / 烟雨 / 墨云) ---
  triggerWindClear(direction = 1, modeOverride = null) {
    if (this.wind.active) return false;
    this.brush.endStroke();

    const activeMode = modeOverride || this.wind.getMode();
    this.wind.trigger({
      mode: activeMode,
      direction,
      brushSystem: this.brush,
      lotusSystem: this.lotus,
      birdSystem: this.birds,
      koiSystem: this.koi,
      dragonflySystem: this.dragonflies,
      onComplete: () => {
        if (this.callbacks.onWindComplete) {
          this.callbacks.onWindComplete(activeMode);
        }
      },
    });

    if (this.callbacks.onWindStart) {
      this.callbacks.onWindStart(direction, activeMode);
    }
    return true;
  }

  setCursor(x, y, mode = 'hover', active = false, palmCharge = 0, qiCharge = 0) {
    this.cursor.visible = true;
    this.cursor.x = x;
    this.cursor.y = y;
    this.cursor.mode = mode;
    this.cursor.active = active;
    this.cursor.palmCharge = palmCharge;
    this.cursor.qiCharge = qiCharge;
  }

  hideCursor() {
    this.cursor.visible = false;
    this.cursor.active = false;
    this.cursor.palmCharge = 0;
    this.cursor.qiCharge = 0;
  }

  update(dt) {
    this.time += dt;
    const pointerRef = this.cursor.visible ? this.cursor : null;
    const lotusesRef = this.lotus.lotuses;

    this.brush.update(dt);
    this.lotus.update(dt);
    this.birds.update(dt);
    this.koi.update(dt, { lotuses: lotusesRef, pointer: pointerRef });
    this.dragonflies.update(dt, { lotuses: lotusesRef, pointer: pointerRef });
    this.atmosphere.update(dt, { lotuses: lotusesRef, pointer: pointerRef });
    this.wind.update(dt, this.brush, this.lotus);
  }

  render(dt) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Xuan rice paper (Day/Night) + distant mountains + moon + vertical seal + ink-bloom poem
    this.paper.render(ctx, dt);

    // 2. Underwater living ink & cinnabar Koi swimming beneath lotuses
    this.koi.render(ctx);

    // 3. Jiangnan rain surface ripples
    this.atmosphere.renderRipples(ctx);

    // 4. Permanent ink calligraphy, bamboo, and plum blossoms
    this.brush.render(ctx);

    // 5. Water ripples & blooming single/twin lotuses
    this.lotus.render(ctx);

    // 6. Perching ink-and-crimson dragonflies resting on buds & petals
    this.dragonflies.render(ctx);

    // 7. Startled ink birds soaring into distant sky
    this.birds.render(ctx);

    // 8. Slanted misty rain threads & glowing golden moonlit fireflies
    this.atmosphere.renderOverlay(ctx);

    // 9. Poetic clear transitions (wind / rain-wash / ink-cloud)
    this.wind.render(ctx);

    // 10. Whisper-subtle brush cursor, palm ripple ring, or qi-gather vortex
    this._renderCursor(ctx);

    ctx.restore();
  }

  _renderCursor(ctx) {
    if (!this.cursor.visible || this.wind.active) return;
    const { x, y, mode, active, palmCharge, qiCharge } = this.cursor;
    const isNight = this.theme === 'night';

    ctx.save();
    ctx.translate(x, y);

    if (mode === 'qi') {
      // Swirling ink-qi vortex charging a Twin Lotus (握拳/长按聚气开并蒂双莲)
      const q = Math.min(1, Math.max(0.05, qiCharge));
      const outerR = 46 - q * 18;
      const rot = this.time * (2.8 + q * 3.5);

      // Soft luminous golden-celadon gather aura
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, outerR * 1.35);
      aura.addColorStop(0, `rgba(232, 188, 98, ${0.14 + q * 0.28})`);
      aura.addColorStop(0.55, isNight ? `rgba(148, 206, 212, ${0.16 * q})` : `rgba(82, 118, 102, ${0.14 * q})`);
      aura.addColorStop(1, 'rgba(232, 188, 98, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, outerR * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // 3 spiraling calligraphic qi arcs converging inward
      for (let i = 0; i < 3; i++) {
        const a0 = rot + (i * Math.PI * 2) / 3;
        ctx.strokeStyle =
          i === 0
            ? `rgba(218, 92, 102, ${0.42 + q * 0.45})`
            : isNight
            ? `rgba(182, 224, 228, ${0.35 + q * 0.4})`
            : `rgba(56, 84, 72, ${0.35 + q * 0.4})`;
        ctx.lineWidth = 1.6 + q * 0.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(10, outerR), a0, a0 + 1.15);
        ctx.stroke();
      }

      // Golden progress ring
      ctx.strokeStyle = `rgba(228, 178, 84, ${0.55 + q * 0.4})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(9, outerR - 6), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q);
      ctx.stroke();

      // Core warm golden pearl
      ctx.fillStyle = `rgba(244, 202, 108, ${0.5 + q * 0.5})`;
      ctx.beginPath();
      ctx.arc(0, 0, 3.2 + q * 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'palm') {
      const baseR = 24 - palmCharge * 7;
      ctx.strokeStyle = isNight
        ? `rgba(172, 214, 218, ${0.28 + palmCharge * 0.35})`
        : `rgba(68, 92, 82, ${0.22 + palmCharge * 0.35})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, baseR), 0, Math.PI * 2);
      ctx.stroke();

      if (palmCharge > 0.02) {
        ctx.strokeStyle = `rgba(212, 96, 108, ${0.45 + palmCharge * 0.45})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          Math.max(8, baseR + 4),
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * Math.min(1, palmCharge)
        );
        ctx.stroke();
      }

      ctx.fillStyle = `rgba(212, 96, 108, ${0.4 + palmCharge * 0.4})`;
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'brush') {
      const style = this.brush.getBrushStyle();
      const r = active ? Math.max(4, this.brush.smoothRadius * 0.65) : 6.5;
      const strokeC =
        style === 'bamboo'
          ? isNight
            ? 'rgba(136, 198, 166, 0.55)'
            : 'rgba(58, 98, 76, 0.45)'
          : style === 'plum'
          ? 'rgba(206, 68, 66, 0.52)'
          : isNight
          ? 'rgba(196, 224, 228, 0.48)'
          : 'rgba(46, 52, 50, 0.35)';
      ctx.strokeStyle = strokeC;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = strokeC;
      ctx.beginPath();
      ctx.arc(0, 0, 1.9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = isNight
        ? 'rgba(182, 214, 220, 0.28)'
        : 'rgba(72, 78, 74, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Exports the current ink scroll as a clean high-resolution PNG (including Day/Night mood,
   * moon, poem, seal, koi, ink/bamboo/plum strokes, lotuses, dragonflies, birds, and fireflies).
   */
  exportScrollPNG() {
    const out = document.createElement('canvas');
    const exportDpr = Math.max(2, this.dpr);
    out.width = Math.floor(this.width * exportDpr);
    out.height = Math.floor(this.height * exportDpr);
    const octx = out.getContext('2d');

    octx.save();
    octx.scale(exportDpr, exportDpr);
    this.paper.render(octx, 0);
    this.koi.render(octx);
    this.atmosphere.renderRipples(octx);
    this.brush.render(octx);
    this.lotus.render(octx);
    this.dragonflies.render(octx);
    this.birds.render(octx);
    this.atmosphere.renderOverlay(octx);
    octx.restore();

    const now = new Date();
    const stamp = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
      '-',
      String(now.getHours()).padStart(2, '0'),
      String(now.getMinutes()).padStart(2, '0'),
      String(now.getSeconds()).padStart(2, '0'),
    ].join('');

    const moodTag = this.theme === 'night' ? '月夜' : '生宣';
    const link = document.createElement('a');
    link.download = `水墨画卷-${this.paper.getSeal().label}-${moodTag}-${stamp}.png`;
    link.href = out.toDataURL('image/png', 1.0);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
