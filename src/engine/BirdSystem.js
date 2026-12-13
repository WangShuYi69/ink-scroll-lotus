/**
 * BirdSystem.js
 * Startled Song-painting ink birds (惊起飞鸟).
 * Minimalist expressive calligraphic swallows/egrets rising from blooming lotuses
 * along graceful curved arcs into the distant misty negative space (远山留白).
 */

export class BirdSystem {
  constructor() {
    this.birds = [];
    this.width = 1280;
    this.height = 720;
    this.theme = 'day';
  }

  setTheme(theme) {
    this.theme = theme === 'night' ? 'night' : 'day';
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  /**
   * Spawns a poetic flock of 1~3 startled ink birds taking flight from near (x, y).
   */
  spawnFlock(x, y, count = null) {
    const num = count ?? (1 + Math.floor(Math.random() * 3));
    // Prefer gliding gracefully toward the upper-left distant mountain open space,
    // or away from the nearest side edge for balanced composition.
    const flyLeft = x > this.width * 0.42 ? Math.random() < 0.72 : Math.random() < 0.28;
    const dirX = flyLeft ? -1 : 1;

    for (let i = 0; i < num; i++) {
      const startX = x + (Math.random() - 0.5) * 44;
      const startY = y + (Math.random() - 0.5) * 30 - 8;

      const spanX = (220 + Math.random() * 280) * dirX;
      const spanY = -(190 + Math.random() * 240);

      // Smooth cubic Bezier path sweeping up into open sky
      const p0 = { x: startX, y: startY };
      const p1 = {
        x: startX + spanX * (0.28 + Math.random() * 0.14),
        y: startY + spanY * (0.55 + Math.random() * 0.2),
      };
      const p2 = {
        x: startX + spanX * (0.72 + Math.random() * 0.14),
        y: startY + spanY * (0.78 + Math.random() * 0.18),
      };
      const p3 = {
        x: startX + spanX,
        y: Math.min(this.height * 0.22, startY + spanY),
      };

      const isLeader = i === 0;
      this.birds.push({
        p0,
        p1,
        p2,
        p3,
        age: -i * (0.16 + Math.random() * 0.16), // Staggered takeoff
        duration: 3.4 + Math.random() * 1.6,
        scale: (isLeader ? 1.05 : 0.72 + Math.random() * 0.3) * (0.9 + Math.random() * 0.22),
        flapFreq: 5.4 + Math.random() * 2.1,
        flapPhase: Math.random() * Math.PI * 2,
        glideBias: Math.random() * 0.35,
        trail: [],
      });
    }

    if (this.birds.length > 28) {
      this.birds.splice(0, this.birds.length - 28);
    }
  }

  /**
   * Gently nudges active birds along the wind gust if wind-clear triggers.
   */
  accelerateWithWind(direction) {
    for (const b of this.birds) {
      b.p3.x += direction * 260;
      b.p2.x += direction * 150;
      b.duration = Math.min(b.duration, Math.max(b.age + 1.2, 1.8));
    }
  }

  clearAll() {
    this.birds = [];
  }

  _evalCubic(b, t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;

    const x =
      uuu * b.p0.x +
      3 * uu * t * b.p1.x +
      3 * u * tt * b.p2.x +
      ttt * b.p3.x;
    const y =
      uuu * b.p0.y +
      3 * uu * t * b.p1.y +
      3 * u * tt * b.p2.y +
      ttt * b.p3.y;

    // Tangent derivative for natural flight heading
    const dx =
      3 * uu * (b.p1.x - b.p0.x) +
      6 * u * t * (b.p2.x - b.p1.x) +
      3 * tt * (b.p3.x - b.p2.x);
    const dy =
      3 * uu * (b.p1.y - b.p0.y) +
      6 * u * t * (b.p2.y - b.p1.y) +
      3 * tt * (b.p3.y - b.p2.y);

    return { x, y, dx, dy };
  }

  update(dt) {
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i];
      b.age += dt;
      if (b.age >= b.duration) {
        this.birds.splice(i, 1);
        continue;
      }

      if (b.age > 0) {
        const t = Math.min(1, b.age / b.duration);
        const pos = this._evalCubic(b, t);
        // Record brief soft ink-mist wake only during early ascent
        if (t < 0.45 && Math.random() < 0.45) {
          b.trail.push({ x: pos.x, y: pos.y, age: 0, maxAge: 0.55 });
        }
      }

      for (let j = b.trail.length - 1; j >= 0; j--) {
        b.trail[j].age += dt;
        if (b.trail[j].age >= b.trail[j].maxAge) {
          b.trail.splice(j, 1);
        }
      }
    }
  }

  render(ctx) {
    for (const b of this.birds) {
      if (b.age < 0) continue;

      const t = Math.min(1, b.age / b.duration);
      // Smooth takeoff ease-in, serene distant glide
      const pos = this._evalCubic(b, t);

      // Perspective fade: crisp charcoal ink near lotus → pale distant grey mist
      const fadeIn = Math.min(1, t * 7.5);
      const fadeOut = t > 0.62 ? Math.pow(1 - (t - 0.62) / 0.38, 1.55) : 1;
      const alpha = fadeIn * fadeOut * 0.86;
      if (alpha < 0.01) continue;

      // Render whisper-faint ink mist wake near takeoff
      for (const tr of b.trail) {
        const tp = tr.age / tr.maxAge;
        const ta = (1 - tp) * 0.09;
        ctx.fillStyle = `rgba(60, 66, 65, ${ta})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 1.5 + tp * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shrink gracefully as bird flies into distant sky
      const distScale = b.scale * (1.05 - t * 0.64);
      const heading = Math.atan2(pos.dy, pos.dx);
      const facingLeft = pos.dx < 0;

      // Realistic wingbeat: quicker beats on takeoff, occasional serene glide higher up
      const flapCycle = b.age * b.flapFreq + b.flapPhase;
      const glideMod = t > 0.45 ? 0.55 + 0.45 * Math.cos(t * Math.PI * 2.5 + b.glideBias) : 1;
      // Asymmetric downstroke / upstroke wave
      const rawFlap = Math.sin(flapCycle) + 0.22 * Math.sin(flapCycle * 2);
      const wingLift = rawFlap * glideMod;

      // Lighten ink color as bird enters distant mist; pale moonlight silver in Night mode!
      const isNight = this.theme === 'night';
      const inkTone = isNight ? Math.round(224 - t * 44) : Math.round(28 + t * 54);
      const inkColor = isNight
        ? `rgba(${inkTone}, ${inkTone + 10}, ${inkTone + 12}, ${alpha})`
        : `rgba(${inkTone}, ${inkTone + 4}, ${inkTone + 3}, ${alpha})`;
      const tipColor = isNight
        ? `rgba(${inkTone - 16}, ${inkTone}, ${inkTone + 8}, ${alpha * 0.58})`
        : `rgba(${inkTone + 22}, ${inkTone + 26}, ${inkTone + 24}, ${alpha * 0.58})`;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      // Slight gentle pitch aligned with flight path
      const pitch = facingLeft
        ? Math.atan2(pos.dy, -pos.dx) * -0.45
        : heading * 0.45;
      ctx.rotate(pitch);
      if (facingLeft) ctx.scale(-1, 1);
      ctx.scale(distScale, distScale);

      // 1. Minimalist curved calligraphic bird body + slender swallow tail (写意躯干与燕尾)
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.moveTo(9, -0.8); // beak/head
      ctx.quadraticCurveTo(2, -3.4, -6.5, -0.5); // arched back
      ctx.lineTo(-14, 2.2); // upper forked tail
      ctx.lineTo(-9.5, 1.1);
      ctx.lineTo(-12.5, 4.2); // lower forked tail
      ctx.quadraticCurveTo(-3, 2.4, 6, 1.2); // breast
      ctx.closePath();
      ctx.fill();

      // 2. Far wing (slightly lighter ink, foreshortened)
      const farTipX = -2 - wingLift * 2.5;
      const farTipY = -12 - wingLift * 10.5;
      ctx.beginPath();
      ctx.moveTo(2.5, -1.2);
      ctx.quadraticCurveTo(0, -6 - wingLift * 6, farTipX, farTipY);
      ctx.quadraticCurveTo(-4.5, -4 - wingLift * 4, -3.5, -0.6);
      ctx.closePath();
      ctx.fillStyle = tipColor;
      ctx.fill();

      // 3. Near wing (expressive calligraphic brush stroke with dynamic arch!)
      const nearMidX = -1.5;
      const nearMidY = -6.5 - wingLift * 8.5;
      const nearTipX = -11 - wingLift * 3.2;
      const nearTipY = -13.5 - wingLift * 13.5;

      ctx.beginPath();
      ctx.moveTo(3.5, -0.4);
      ctx.quadraticCurveTo(nearMidX + 4, nearMidY - 2, nearTipX, nearTipY);
      ctx.quadraticCurveTo(nearMidX - 2, nearMidY + 3.2, -4.5, 0.5);
      ctx.closePath();
      ctx.fillStyle = inkColor;
      ctx.fill();

      ctx.restore();
    }
  }
}
