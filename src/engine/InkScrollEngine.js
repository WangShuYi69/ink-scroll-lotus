/**
 * InkScrollEngine.js
 * Master 60fps high-DPI compositor uniting:
 * - Warm Raw Xuan Paper + Distant Mountains + Vertical Inscription & Cinnabar Seal
 * - Expressive Calligraphic Ink Brush (velocity-sensitive, flying white, wet secondary bleed)
 * - Blooming Lotus & Organic Water Ripples (步步生莲)
 * - Startled Song-style Ink Birds (惊起飞鸟)
 * - Directional Clear-Breeze Transition (一阵清风吹散)
 * - Delicate visual cursor aura (墨锋游丝 / 轻掌聚波) + High-res PNG scroll export
 */

import { PaperBackdrop } from './PaperBackdrop.js';
import { BrushSystem } from './BrushSystem.js';
import { LotusSystem } from './LotusSystem.js';
import { BirdSystem } from './BirdSystem.js';
import { WindSystem } from './WindSystem.js';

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

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.rafId = null;
    this.lastFrameTime = 0;

    // Visual cursor / gesture indicator state (kept refined & whisper-subtle)
    this.cursor = {
      visible: false,
      x: 0,
      y: 0,
      mode: 'brush', // 'brush' | 'palm' | 'hover'
      palmCharge: 0, // 0..1 gathering ripple before palm lotus bloom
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

  setInkPreset(key) {
    this.brush.setPreset(key);
  }

  setShowDecor(show) {
    this.paper.showDecor = Boolean(show);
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
      this.callbacks.onBrushMove(0.15);
    }
  }

  moveBrush(x, y) {
    if (this.wind.active) return;
    const speed = this.brush.moveStroke(x, y);
    this.setCursor(x, y, 'brush', true);
    if (this.callbacks.onBrushMove && speed > 0.02) {
      this.callbacks.onBrushMove(speed);
    }
  }

  endBrush() {
    this.brush.endStroke();
    this.cursor.active = false;
  }

  // --- Lotus bloom + water ripple + startled birds (步步生莲) ---
  bloomLotusAt(x, y, options = {}) {
    if (this.wind.active) return false;
    this.brush.endStroke();
    const lotus = this.lotus.spawnLotus(x, y, options);
    const birdCount = options.birdCount ?? (1 + Math.floor(Math.random() * 3));
    this.birds.spawnFlock(x, y, birdCount);

    if (this.callbacks.onLotusBloom) {
      this.callbacks.onLotusBloom({ x, y, birdCount, lotus });
    }
    return true;
  }

  // --- Clear-breeze transition (一阵清风吹散) ---
  triggerWindClear(direction = 1) {
    if (this.wind.active) return false;
    this.brush.endStroke();

    // Even if scroll is light/empty, play a gentle poetic breeze sweep!
    this.wind.trigger({
      direction,
      brushSystem: this.brush,
      lotusSystem: this.lotus,
      birdSystem: this.birds,
      onComplete: () => {
        if (this.callbacks.onWindComplete) {
          this.callbacks.onWindComplete();
        }
      },
    });

    if (this.callbacks.onWindStart) {
      this.callbacks.onWindStart(direction);
    }
    return true;
  }

  setCursor(x, y, mode = 'hover', active = false, palmCharge = 0) {
    this.cursor.visible = true;
    this.cursor.x = x;
    this.cursor.y = y;
    this.cursor.mode = mode;
    this.cursor.active = active;
    this.cursor.palmCharge = palmCharge;
  }

  hideCursor() {
    this.cursor.visible = false;
    this.cursor.active = false;
    this.cursor.palmCharge = 0;
  }

  update(dt) {
    this.brush.update(dt);
    this.lotus.update(dt);
    this.birds.update(dt);
    this.wind.update(dt, this.brush, this.lotus);
  }

  render(dt) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Warm raw Xuan rice paper + misty distant mountains + vertical title & cinnabar seal
    this.paper.render(ctx, dt);

    // 2. Permanent ink brush strokes & organic secondary bleeding
    this.brush.render(ctx);

    // 3. Living water ripples & blooming ink-and-rouge lotuses
    this.lotus.render(ctx);

    // 4. Startled minimalist ink birds gliding into distant sky
    this.birds.render(ctx);

    // 5. Wind-clear smoke wisps, swirling petals & breeze silk lines
    this.wind.render(ctx);

    // 6. Refined whisper-subtle cursor / palm gather aura
    this._renderCursor(ctx);

    ctx.restore();
  }

  _renderCursor(ctx) {
    if (!this.cursor.visible || this.wind.active) return;
    const { x, y, mode, active, palmCharge } = this.cursor;

    ctx.save();
    ctx.translate(x, y);

    if (mode === 'palm') {
      // Open-palm gentle press aura: concentric gathering ink-water ring (轻掌聚波)
      const baseR = 24 - palmCharge * 7;
      ctx.strokeStyle = `rgba(68, 92, 82, ${0.22 + palmCharge * 0.35})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, baseR), 0, Math.PI * 2);
      ctx.stroke();

      if (palmCharge > 0.02) {
        ctx.strokeStyle = `rgba(196, 86, 98, ${0.42 + palmCharge * 0.45})`;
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

      // Soft lotus-pink center dot
      ctx.fillStyle = `rgba(198, 92, 102, ${0.35 + palmCharge * 0.4})`;
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'brush') {
      // Delicate calligraphic brush-tip ghost (墨锋虚影)
      const r = active ? Math.max(4, this.brush.smoothRadius * 0.65) : 6.5;
      ctx.strokeStyle = active
        ? 'rgba(38, 42, 40, 0.35)'
        : 'rgba(54, 60, 58, 0.28)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(34, 38, 36, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Subtle hover hint
      ctx.strokeStyle = 'rgba(72, 78, 74, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Exports the current ink scroll as a clean high-resolution PNG (without cursor or UI).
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
    this.brush.render(octx);
    this.lotus.render(octx);
    this.birds.render(octx);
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

    const link = document.createElement('a');
    link.download = `水墨画卷-步步生莲-${stamp}.png`;
    link.href = out.toDataURL('image/png', 1.0);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
