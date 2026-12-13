/**
 * DragonflySystem.js
 * Delicate Eastern ink-and-cinnabar Dragonflies (点水蜻蜓 · 早有蜻蜓立上头).
 * - Glides gracefully over the pond with realistic darting & airy hovering kinematics
 * - Discovers bloomed lotus buds & petal tips and perches softly to rest
 * - Gently flits away when pointer/finger approaches, a ripple erupts, or wind blows
 */

export class DragonflySystem {
  constructor() {
    this.width = 1280;
    this.height = 720;
    this.enabled = true;
    this.theme = 'day';
    this.dragonflies = [];
    this.spawnTimer = 1.8;
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.dragonflies = [];
    }
  }

  setTheme(theme) {
    this.theme = theme === 'night' ? 'night' : 'day';
  }

  /**
   * Gently invites a dragonfly to visit when new lotuses bloom (up to 3 graceful visitors).
   */
  inviteVisitor(targetX, targetY) {
    if (!this.enabled || this.dragonflies.length >= 3) return;
    if (this.dragonflies.length >= 1 && Math.random() > 0.55) return;

    const fromLeft = Math.random() < 0.5;
    const sx = fromLeft ? -36 : this.width + 36;
    const sy = Math.max(60, Math.min(this.height * 0.72, targetY - 120 + (Math.random() - 0.5) * 160));
    const isCrimson = Math.random() < 0.68;

    this.dragonflies.push({
      x: sx,
      y: sy,
      vx: fromLeft ? 95 : -95,
      vy: 0,
      angle: fromLeft ? 0 : Math.PI,
      state: 'seeking', // 'seeking' | 'perched' | 'departing'
      targetLotus: null,
      perchOffsetX: 0,
      perchOffsetY: 0,
      perchTimer: 0,
      hoverPhase: Math.random() * Math.PI * 2,
      wingPhase: Math.random() * Math.PI * 2,
      scale: 0.85 + Math.random() * 0.25,
      isCrimson,
      age: 0,
    });
  }

  /**
   * Startles any perched or nearby dragonflies (on clear transition or big bloom).
   */
  startleAll(direction = 1) {
    for (const d of this.dragonflies) {
      d.state = 'departing';
      d.targetLotus = null;
      d.vx = direction * (160 + Math.random() * 120);
      d.vy = -(75 + Math.random() * 75);
    }
  }

  disturbAt(x, y, radius = 140) {
    for (const d of this.dragonflies) {
      const dist = Math.hypot(d.x - x, d.y - y);
      if (dist < radius && d.state === 'perched') {
        d.state = 'seeking';
        d.targetLotus = null;
        d.perchTimer = 0;
        const away = Math.atan2(d.y - y, d.x - x);
        d.vx = Math.cos(away) * 130;
        d.vy = Math.sin(away) * 130 - 30;
      }
    }
  }

  clearAll() {
    this.dragonflies = [];
  }

  update(dt, { lotuses = [], pointer = null } = {}) {
    if (!this.enabled) return;

    // Occasionally invite a serene dragonfly if lotuses exist and pond has room
    if (lotuses.length > 0 && this.dragonflies.length < Math.min(2, lotuses.length)) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 6.5 + Math.random() * 6;
        const l = lotuses[Math.floor(Math.random() * lotuses.length)];
        this.inviteVisitor(l.x, l.y);
      }
    }

    for (let i = this.dragonflies.length - 1; i >= 0; i--) {
      const d = this.dragonflies[i];
      d.age += dt;
      d.hoverPhase += dt * 3.4;

      if (d.state === 'departing') {
        d.wingPhase += dt * 52;
        d.x += d.vx * dt;
        d.y += (d.vy + Math.sin(d.hoverPhase * 1.4) * 26) * dt;
        d.angle = Math.atan2(d.vy, d.vx);
        if (
          d.x < -80 ||
          d.x > this.width + 80 ||
          d.y < -80 ||
          d.y > this.height + 80
        ) {
          this.dragonflies.splice(i, 1);
        }
        continue;
      }

      // Check if perched lotus disappeared
      if (d.targetLotus && !lotuses.includes(d.targetLotus)) {
        d.targetLotus = null;
        d.state = 'seeking';
      }

      if (d.state === 'perched' && d.targetLotus) {
        // Rest softly on lotus bud or outer petal tip!
        d.wingPhase += dt * 4.5;
        const targetX = d.targetLotus.x + d.perchOffsetX;
        const targetY = d.targetLotus.y + d.perchOffsetY;
        d.x += (targetX - d.x) * Math.min(1, dt * 6);
        d.y += (targetY - d.y) * Math.min(1, dt * 6);

        // Startle away if pointer / fingertip gets close!
        if (pointer && pointer.visible) {
          const pd = Math.hypot(pointer.x - d.x, pointer.y - d.y);
          if (pd < 88) {
            d.state = 'seeking';
            const oldLotus = d.targetLotus;
            d.targetLotus = null;
            const away = Math.atan2(d.y - pointer.y, d.x - pointer.x);
            d.vx = Math.cos(away) * 145;
            d.vy = Math.sin(away) * 145 - 35;
            // Pick a different lotus if available
            const others = lotuses.filter((l) => l !== oldLotus);
            if (others.length === 0 && Math.random() < 0.45) {
              d.state = 'departing';
            }
            continue;
          }
        }

        d.perchTimer -= dt;
        if (d.perchTimer <= 0) {
          d.targetLotus = null;
          d.state = lotuses.length > 1 && Math.random() < 0.72 ? 'seeking' : 'departing';
          if (d.state === 'departing') {
            d.vx = (Math.random() < 0.5 ? -1 : 1) * (110 + Math.random() * 80);
            d.vy = -(55 + Math.random() * 55);
          }
        }
        continue;
      }

      // Seeking state: pick an inviting lotus bud or rim to perch upon
      d.wingPhase += dt * 56;
      if (!d.targetLotus) {
        if (lotuses.length === 0) {
          d.state = 'departing';
          d.vx = d.vx || 110;
          d.vy = -45;
          continue;
        }
        const chosen = lotuses[Math.floor(Math.random() * lotuses.length)];
        d.targetLotus = chosen;
        if (chosen.bud) {
          d.perchOffsetX = chosen.bud.ox;
          d.perchOffsetY = chosen.bud.oy - 4;
        } else {
          const a = Math.random() * Math.PI * 2;
          const r = 24 * chosen.scale;
          d.perchOffsetX = Math.cos(a) * r;
          d.perchOffsetY = Math.sin(a) * r;
        }
      }

      const tx = d.targetLotus.x + d.perchOffsetX;
      const ty = d.targetLotus.y + d.perchOffsetY;
      const dx = tx - d.x;
      const dy = ty - d.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 10) {
        d.state = 'perched';
        d.perchTimer = 3.8 + Math.random() * 4.5;
        d.vx = 0;
        d.vy = 0;
        continue;
      }

      // Graceful darting approach with subtle figure-8 hover flutter near destination
      const desiredSpeed = Math.min(185, Math.max(36, dist * 1.45));
      const wobble = dist < 90 ? Math.sin(d.hoverPhase * 1.9) * 28 : Math.sin(d.hoverPhase) * 14;
      const nx = dx / Math.max(1, dist);
      const ny = dy / Math.max(1, dist);

      const tvx = nx * desiredSpeed - ny * wobble;
      const tvy = ny * desiredSpeed + nx * wobble;

      d.vx += (tvx - d.vx) * Math.min(1, dt * 4.5);
      d.vy += (tvy - d.vy) * Math.min(1, dt * 4.5);
      d.x += d.vx * dt;
      d.y += d.vy * dt;

      if (Math.hypot(d.vx, d.vy) > 8) {
        d.angle = Math.atan2(d.vy, d.vx);
      }
    }
  }

  render(ctx) {
    if (!this.enabled || this.dragonflies.length === 0) return;
    const isNight = this.theme === 'night';

    for (const d of this.dragonflies) {
      const perched = d.state === 'perched';
      const flutter = perched
        ? Math.sin(d.wingPhase) * 0.06
        : Math.sin(d.wingPhase) * 0.42;

      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.scale(d.scale, d.scale);

      // Soft shadow slightly beneath when flying or resting
      ctx.fillStyle = isNight ? 'rgba(0, 0, 0, 0.22)' : 'rgba(42, 48, 44, 0.09)';
      ctx.beginPath();
      ctx.ellipse(-3, perched ? 4 : 11, 11, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 4 Translucent gossamer calligraphic wings (轻透薄翼)
      const wingAlpha = perched ? 0.34 : 0.24;
      const wingStroke = isNight
        ? `rgba(210, 232, 238, ${wingAlpha * 1.35})`
        : `rgba(74, 84, 82, ${wingAlpha * 1.25})`;
      const wingFill = isNight
        ? `rgba(218, 238, 242, ${wingAlpha * 0.55})`
        : `rgba(248, 245, 238, ${wingAlpha * 0.85})`;

      const wingPairs = [
        { ox: 2.2, len: 15.5, w: 3.1, spread: 1.22 },
        { ox: -1.4, len: 13.5, w: 2.8, spread: 1.56 },
      ];

      wingPairs.forEach((wp, pIdx) => {
        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.translate(wp.ox, 0);
          const sweep = side * (wp.spread + flutter * (pIdx === 0 ? 1 : -0.8));
          ctx.rotate(sweep);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(wp.len * 0.55, -wp.w * side, wp.len, 0);
          ctx.quadraticCurveTo(wp.len * 0.55, wp.w * 0.85 * side, 0, 0);
          ctx.closePath();
          ctx.fillStyle = wingFill;
          ctx.fill();
          ctx.strokeStyle = wingStroke;
          ctx.lineWidth = 0.65;
          ctx.stroke();
          ctx.restore();
        });
      });

      // Slender segmented brush-ink abdomen (纤长红尾 / 青墨尾)
      const tailColor = d.isCrimson
        ? isNight
          ? 'rgba(232, 102, 92, 0.92)'
          : 'rgba(186, 56, 48, 0.88)'
        : isNight
          ? 'rgba(142, 198, 192, 0.88)'
          : 'rgba(54, 86, 78, 0.85)';

      ctx.strokeStyle = tailColor;
      ctx.lineWidth = 1.75;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.quadraticCurveTo(-8, 0.6, -18, 0);
      ctx.stroke();

      // Thorax & head in crisp charcoal ink
      const bodyInk = isNight ? 'rgba(218, 232, 234, 0.9)' : 'rgba(34, 38, 36, 0.86)';
      ctx.fillStyle = bodyInk;
      ctx.beginPath();
      ctx.ellipse(2.5, 0, 3.6, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny twin dragonfly eyes at front
      ctx.beginPath();
      ctx.arc(6.5, -1.1, 1.25, 0, Math.PI * 2);
      ctx.arc(6.5, 1.1, 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }
}
