/**
 * AtmosphereSystem.js
 * Natural Eastern seasonal atmosphere:
 * - 江南烟雨微澜 (Gentle slanted misty rain + delicate surface rain ripples)
 * - 月夜荷塘流萤 (Warm golden-amber fireflies hovering near lotuses & responding to pointer/hand)
 */

export class AtmosphereSystem {
  constructor() {
    this.width = 1280;
    this.height = 720;
    this.theme = 'day';
    this.rainEnabled = false;
    this.rainIntensity = 0; // Smoothly fades 0..1 when toggled
    this.fireflyIntensity = 0; // Smoothly fades 0..1 in night mode

    this.raindrops = [];
    this.rainRipples = [];
    this.fireflies = [];
    this.time = 0;
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (this.raindrops.length === 0) {
      this._initRaindrops();
    }
    if (this.fireflies.length === 0) {
      this._initFireflies();
    }
  }

  setTheme(theme) {
    this.theme = theme === 'night' ? 'night' : 'day';
  }

  setRainEnabled(enabled) {
    this.rainEnabled = Boolean(enabled);
  }

  _initRaindrops() {
    this.raindrops = [];
    const count = 88;
    for (let i = 0; i < count; i++) {
      this.raindrops.push(this._makeRaindrop(true));
    }
  }

  _makeRaindrop(randomY = false) {
    return {
      x: Math.random() * (this.width + 180) - 90,
      y: randomY ? Math.random() * this.height : -20 - Math.random() * 140,
      len: 14 + Math.random() * 24,
      speed: 440 + Math.random() * 280,
      alpha: 0.08 + Math.random() * 0.14,
      width: 0.65 + Math.random() * 0.55,
      splashY: this.height * (0.28 + Math.random() * 0.68),
    };
  }

  _initFireflies() {
    this.fireflies = [];
    const count = 28;
    for (let i = 0; i < count; i++) {
      this.fireflies.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 18,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 1.4 + Math.random() * 1.8,
        radius: 1.8 + Math.random() * 2.1,
        orbitSeed: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, { lotuses = [], pointer = null } = {}) {
    this.time += dt;

    // Smoothly fade rain & fireflies in/out
    const targetRain = this.rainEnabled ? 1 : 0;
    this.rainIntensity += (targetRain - this.rainIntensity) * Math.min(1, dt * 2.8);

    const targetFirefly = this.theme === 'night' ? 1 : 0;
    this.fireflyIntensity += (targetFirefly - this.fireflyIntensity) * Math.min(1, dt * 2.2);

    // 1. Update Jiangnan rain & pool ripples
    if (this.rainIntensity > 0.01) {
      const windSlant = -0.17; // Gentle slanted Jiangnan drizzle
      for (let i = 0; i < this.raindrops.length; i++) {
        const d = this.raindrops[i];
        d.x += d.speed * windSlant * dt;
        d.y += d.speed * dt;

        // Spawn delicate surface rain ripple upon touching pond plane
        if (d.y >= d.splashY) {
          if (this.rainRipples.length < 44 && Math.random() < 0.48 * this.rainIntensity) {
            this.rainRipples.push({
              x: d.x,
              y: d.splashY,
              age: 0,
              duration: 0.78 + Math.random() * 0.48,
              maxR: 13 + Math.random() * 18,
              alpha: 0.14 + Math.random() * 0.14,
            });
          }
          this.raindrops[i] = this._makeRaindrop(false);
        } else if (d.y > this.height + 30) {
          this.raindrops[i] = this._makeRaindrop(false);
        }
      }
    }

    for (let i = this.rainRipples.length - 1; i >= 0; i--) {
      const r = this.rainRipples[i];
      r.age += dt;
      if (r.age >= r.duration) {
        this.rainRipples.splice(i, 1);
      }
    }

    // 2. Update warm golden-amber night fireflies (月夜流萤)
    if (this.fireflyIntensity > 0.01) {
      for (let i = 0; i < this.fireflies.length; i++) {
        const f = this.fireflies[i];
        f.phase += dt * f.pulseSpeed;

        // Organic floating drift
        let ax = Math.sin(this.time * 0.55 + f.orbitSeed) * 12;
        let ay = Math.cos(this.time * 0.48 + f.orbitSeed * 1.3) * 10 - 1.5;

        // Tenderly linger around bloomed lotuses if any exist
        if (lotuses.length > 0) {
          const home = lotuses[i % lotuses.length];
          const dx = home.x + Math.cos(this.time * 0.35 + f.orbitSeed) * 72 - f.x;
          const dy = home.y + Math.sin(this.time * 0.42 + f.orbitSeed) * 58 - f.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 38) {
            ax += (dx / dist) * 16;
            ay += (dy / dist) * 16;
          }
        }

        // Playfully swirl & gather near pointer/hand
        if (pointer && pointer.visible) {
          const pdx = pointer.x - f.x;
          const pdy = pointer.y - f.y;
          const pd = Math.hypot(pdx, pdy);
          if (pd > 24 && pd < 220) {
            // Soft orbital swirl + gentle pull
            ax += (pdx / pd) * 28 - (pdy / pd) * 18;
            ay += (pdy / pd) * 28 + (pdx / pd) * 18;
          }
        }

        f.vx = (f.vx + ax * dt) * Math.pow(0.28, dt);
        f.vy = (f.vy + ay * dt) * Math.pow(0.28, dt);
        f.x += f.vx * dt;
        f.y += f.vy * dt;

        // Soft wrap around edges
        if (f.x < -30) f.x = this.width + 25;
        if (f.x > this.width + 30) f.x = -25;
        if (f.y < -30) f.y = this.height + 25;
        if (f.y > this.height + 30) f.y = -25;
      }
    }
  }

  /**
   * Renders delicate rain surface ripples (placed under lotuses/birds).
   */
  renderRipples(ctx) {
    if (this.rainRipples.length === 0) return;
    const isNight = this.theme === 'night';

    for (const r of this.rainRipples) {
      const p = r.age / r.duration;
      const ease = 1 - Math.pow(1 - p, 2.2);
      const rad = 2 + r.maxR * ease;
      const a = r.alpha * (1 - p) * (1 - p);
      if (a < 0.005) continue;

      ctx.strokeStyle = isNight
        ? `rgba(176, 214, 222, ${a})`
        : `rgba(72, 88, 86, ${a})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rad, rad * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  /**
   * Renders falling misty rain filaments and glowing moonlit fireflies (placed over scene).
   */
  renderOverlay(ctx) {
    const isNight = this.theme === 'night';

    // 1. Slanted Jiangnan fine misty rain threads (烟雨丝)
    if (this.rainIntensity > 0.01) {
      ctx.save();
      ctx.lineCap = 'round';
      for (const d of this.raindrops) {
        const a = d.alpha * this.rainIntensity;
        ctx.strokeStyle = isNight
          ? `rgba(188, 218, 228, ${a * 0.95})`
          : `rgba(74, 88, 86, ${a})`;
        ctx.lineWidth = d.width;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.17, d.y + d.len);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Moonlit pond golden-amber fireflies (荷塘流萤)
    if (this.fireflyIntensity > 0.01) {
      ctx.save();
      for (const f of this.fireflies) {
        const pulse = 0.38 + 0.62 * (0.5 + 0.5 * Math.sin(f.phase));
        const a = pulse * this.fireflyIntensity;
        if (a < 0.02) continue;

        const haloR = f.radius * (5.2 + pulse * 2.8);
        const grad = ctx.createRadialGradient(f.x, f.y, 0.4, f.x, f.y, haloR);
        grad.addColorStop(0, `rgba(255, 246, 198, ${a * 0.92})`);
        grad.addColorStop(0.28, `rgba(246, 206, 108, ${a * 0.54})`);
        grad.addColorStop(0.65, `rgba(222, 168, 68, ${a * 0.14})`);
        grad.addColorStop(1, 'rgba(222, 168, 68, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp warm firefly core
        ctx.fillStyle = `rgba(255, 250, 224, ${a})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
