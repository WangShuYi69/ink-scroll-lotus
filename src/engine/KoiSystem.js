/**
 * KoiSystem.js
 * Living Song-painting ink & cinnabar Koi fish (墨池锦鲤 · 鱼戏莲间).
 * - Multi-segment articulated spine with organic travelling S-wave tail undulation
 * - Flowing translucent pectoral fins, dorsal accent, and ribbon-like bifurcated tail
 * - Gently drawn toward calm pointer/finger movements and existing lotuses
 * - Startles gracefully with brisk tail flick & water wakes when ripples/lotuses burst nearby
 * - Adapts palette seamlessly between Day (白昼生宣) and Night (月夜青墨) modes
 */

const KOI_VARIANTS = [
  {
    // 朱砂红白锦鲤 (Kohaku vermilion-and-ivory ink koi)
    name: 'cinnabar',
    dayBody: [232, 224, 212],
    daySpot: [188, 56, 44],
    dayFin: [212, 134, 122],
    nightBody: [222, 226, 228],
    nightSpot: [228, 86, 74],
    nightFin: [214, 148, 138],
    scale: 1.04,
  },
  {
    // 墨玉黑鲤 (Sumi ink-black koi)
    name: 'sumi',
    dayBody: [42, 48, 47],
    daySpot: [22, 26, 26],
    dayFin: [76, 86, 84],
    nightBody: [148, 174, 180],
    nightSpot: [92, 122, 132],
    nightFin: [176, 202, 208],
    scale: 0.94,
  },
  {
    // 素金淡红鲤 (Golden-ochre & pale rouge koi)
    name: 'gold',
    dayBody: [228, 198, 142],
    daySpot: [198, 82, 62],
    dayFin: [214, 172, 114],
    nightBody: [236, 206, 136],
    nightSpot: [224, 108, 82],
    nightFin: [228, 186, 120],
    scale: 0.86,
  },
];

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class KoiSystem {
  constructor() {
    this.width = 1280;
    this.height = 720;
    this.enabled = true;
    this.theme = 'day';
    this.koi = [];
    this.wakes = [];
    this._initSchool();
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (this.koi.length === 0) {
      this._initSchool();
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  setTheme(theme) {
    this.theme = theme === 'night' ? 'night' : 'day';
  }

  _initSchool() {
    this.koi = KOI_VARIANTS.map((variant, idx) => {
      const startX = this.width * (0.22 + idx * 0.27);
      const startY = this.height * (0.38 + (idx % 2) * 0.24);
      const heading = (idx * 2.1 + 0.4) % (Math.PI * 2);
      const segCount = 11;
      const segLen = 5.4 * variant.scale;
      const spine = [];
      for (let s = 0; s < segCount; s++) {
        spine.push({
          x: startX - Math.cos(heading) * s * segLen,
          y: startY - Math.sin(heading) * s * segLen,
        });
      }
      return {
        variant,
        x: startX,
        y: startY,
        heading,
        speed: 36 + idx * 5,
        baseSpeed: 34 + idx * 4,
        burstSpeed: 0,
        swimPhase: Math.random() * Math.PI * 2,
        wanderAngle: heading,
        wanderTimer: 1.5 + Math.random() * 2.5,
        segLen,
        spine,
        wakeTimer: 0,
        opacity: 0.86,
      };
    });
  }

  /**
   * Gently startles nearby koi when a lotus blooms or ripple erupts!
   */
  disturbAt(x, y, radius = 240) {
    if (!this.enabled) return;
    for (const f of this.koi) {
      const dx = f.x - x;
      const dy = f.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < radius) {
        const away = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.65;
        f.wanderAngle = away;
        f.burstSpeed = Math.max(f.burstSpeed, 108 * (1 - dist / radius) + 42);
        f.wanderTimer = 1.6 + Math.random() * 1.4;
      }
    }
  }

  /**
   * Gently sweeps koi slightly along a clear-breeze direction.
   */
  nudgeByWind(direction) {
    for (const f of this.koi) {
      f.wanderAngle = direction >= 0 ? (Math.random() - 0.5) * 0.5 : Math.PI + (Math.random() - 0.5) * 0.5;
      f.burstSpeed = 52;
    }
  }

  update(dt, { lotuses = [], pointer = null } = {}) {
    // Update subtle water wake rings
    for (let i = this.wakes.length - 1; i >= 0; i--) {
      const w = this.wakes[i];
      w.age += dt;
      if (w.age >= w.duration) {
        this.wakes.splice(i, 1);
      }
    }

    if (!this.enabled) return;

    const margin = 88;
    for (let idx = 0; idx < this.koi.length; idx++) {
      const f = this.koi[idx];
      f.burstSpeed = Math.max(0, f.burstSpeed - dt * 58);
      const targetSpeed = f.baseSpeed + f.burstSpeed;
      f.speed += (targetSpeed - f.speed) * Math.min(1, dt * 4.2);

      // Decide gentle steering goal
      f.wanderTimer -= dt;
      if (f.wanderTimer <= 0) {
        f.wanderTimer = 2.0 + Math.random() * 3.0;
        // Prefer weaving leisurely near existing lotuses (鱼戏莲叶间)
        if (lotuses.length > 0 && Math.random() < 0.72) {
          const targetLotus = lotuses[Math.floor(Math.random() * lotuses.length)];
          const orbitA = Math.random() * Math.PI * 2;
          const orbitR = 54 + Math.random() * 68;
          const tx = targetLotus.x + Math.cos(orbitA) * orbitR;
          const ty = targetLotus.y + Math.sin(orbitA) * orbitR;
          f.wanderAngle = Math.atan2(ty - f.y, tx - f.x);
        } else {
          f.wanderAngle = f.heading + (Math.random() - 0.5) * 1.5;
        }
      }

      // Curious gentle attraction toward calm pointer/finger when within pond reach
      let desiredAngle = f.wanderAngle;
      if (pointer && pointer.visible && f.burstSpeed < 16) {
        const pdx = pointer.x - f.x;
        const pdy = pointer.y - f.y;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist > 58 && pDist < 270) {
          const toPointer = Math.atan2(pdy, pdx);
          const diff = wrapAngle(toPointer - desiredAngle);
          desiredAngle += diff * 0.42;
        }
      }

      // Softly steer inward if approaching scroll borders
      if (
        f.x < margin ||
        f.x > this.width - margin ||
        f.y < margin ||
        f.y > this.height - margin
      ) {
        const cx = this.width * (0.35 + (idx * 0.14));
        const cy = this.height * 0.52;
        desiredAngle = Math.atan2(cy - f.y, cx - f.x);
      }

      const angleDiff = wrapAngle(desiredAngle - f.heading);
      const turnRate = (1.65 + (f.burstSpeed / 80) * 2.1) * dt;
      f.heading = wrapAngle(f.heading + Math.max(-turnRate, Math.min(turnRate, angleDiff)));

      // Advance head position with slight organic nose sway
      f.swimPhase += dt * (4.2 + f.speed * 0.085);
      const sway = Math.sin(f.swimPhase) * 0.09;
      f.x += Math.cos(f.heading + sway) * f.speed * dt;
      f.y += Math.sin(f.heading + sway) * f.speed * dt;

      // Update articulated spine chain with travelling sinusoidal swim wave
      f.spine[0].x = f.x;
      f.spine[0].y = f.y;
      for (let s = 1; s < f.spine.length; s++) {
        const prev = f.spine[s - 1];
        const curr = f.spine[s];
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const baseA = Math.atan2(dy, dx);
        // Increasing undulation amplitude from mid-body toward tail
        const tailFrac = s / (f.spine.length - 1);
        const wave = Math.sin(f.swimPhase - s * 0.58) * (0.045 + tailFrac * tailFrac * 0.22);
        const a = baseA + wave * dt * 8.5;
        curr.x = prev.x + Math.cos(a) * f.segLen;
        curr.y = prev.y + Math.sin(a) * f.segLen;
      }

      // Emit delicate pond wake ripples periodically (more visible when darting)
      f.wakeTimer -= dt;
      if (f.wakeTimer <= 0) {
        f.wakeTimer = f.burstSpeed > 24 ? 0.11 : 0.34;
        const tail = f.spine[f.spine.length - 2];
        this.wakes.push({
          x: tail.x,
          y: tail.y,
          age: 0,
          duration: f.burstSpeed > 24 ? 1.15 : 0.9,
          maxR: f.burstSpeed > 24 ? 32 : 18,
          alpha: f.burstSpeed > 24 ? 0.2 : 0.11,
        });
      }
    }
  }

  render(ctx) {
    if (!this.enabled) return;
    const isNight = this.theme === 'night';

    // 1. Subtle tail wake rings
    for (const w of this.wakes) {
      const p = w.age / w.duration;
      const r = 3 + w.maxR * (1 - Math.pow(1 - p, 2.2));
      const a = w.alpha * (1 - p) * (1 - p);
      if (a < 0.005) continue;
      ctx.strokeStyle = isNight
        ? `rgba(176, 210, 216, ${a})`
        : `rgba(76, 94, 88, ${a})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Render each articulated ink koi
    for (const f of this.koi) {
      this._renderSingleKoi(ctx, f, isNight);
    }
  }

  _renderSingleKoi(ctx, f, isNight) {
    const sp = f.spine;
    const n = sp.length;
    const sc = f.variant.scale;
    const bodyRgb = isNight ? f.variant.nightBody : f.variant.dayBody;
    const spotRgb = isNight ? f.variant.nightSpot : f.variant.daySpot;
    const finRgb = isNight ? f.variant.nightFin : f.variant.dayFin;

    // Width profile along spine (snout -> plump shoulders -> slender peduncle)
    const widths = [
      3.8, 7.6, 9.2, 8.6, 7.2, 5.6, 4.1, 2.8, 1.9, 1.3, 0.9,
    ].map((w) => w * sc);

    // Compute left & right contour points along spine
    const leftPts = [];
    const rightPts = [];
    const segAngles = [];
    for (let i = 0; i < n; i++) {
      let angle;
      if (i === 0) {
        angle = Math.atan2(sp[0].y - sp[1].y, sp[0].x - sp[1].x);
      } else {
        angle = Math.atan2(sp[i - 1].y - sp[i].y, sp[i - 1].x - sp[i].x);
      }
      segAngles.push(angle);
      const perpX = -Math.sin(angle);
      const perpY = Math.cos(angle);
      leftPts.push({ x: sp[i].x + perpX * widths[i], y: sp[i].y + perpY * widths[i] });
      rightPts.push({ x: sp[i].x - perpX * widths[i], y: sp[i].y - perpY * widths[i] });
    }

    ctx.save();

    // A. Soft underwater ink depth shadow (水下倒影)
    ctx.save();
    ctx.translate(4, 7);
    this._traceBodyPath(ctx, sp, leftPts, rightPts, segAngles[0], sc);
    ctx.fillStyle = isNight ? 'rgba(6, 12, 16, 0.32)' : 'rgba(54, 66, 62, 0.095)';
    ctx.fill();
    ctx.restore();

    // B. Flowing translucent pectoral fins (胸鳍) near shoulder segment 2
    const shoulder = sp[2];
    const sAngle = segAngles[2];
    const finWave = Math.sin(f.swimPhase * 0.85) * 0.16;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(shoulder.x, shoulder.y);
      ctx.rotate(sAngle + side * (1.18 + finWave * side));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(8 * sc, -5 * sc * side, 16.5 * sc, -2 * sc * side);
      ctx.quadraticCurveTo(10 * sc, 5.5 * sc * side, 0, 2.5 * sc * side);
      ctx.closePath();
      const fg = ctx.createLinearGradient(0, 0, 16 * sc, 0);
      fg.addColorStop(0, `rgba(${finRgb[0]}, ${finRgb[1]}, ${finRgb[2]}, 0.44)`);
      fg.addColorStop(1, `rgba(${finRgb[0]}, ${finRgb[1]}, ${finRgb[2]}, 0.05)`);
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.restore();
    });

    // C. Ribbon-like flowing bifurcated tail fin (飘逸尾鳍)
    const tailBase = sp[n - 1];
    const tailAngle = segAngles[n - 1] + Math.PI; // points backward
    const tailFlick = Math.sin(f.swimPhase - 4.4) * 0.34;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(tailBase.x, tailBase.y);
      ctx.rotate(tailAngle + tailFlick + side * 0.28);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10 * sc, side * 7.5 * sc, 21 * sc, side * 6.5 * sc);
      ctx.quadraticCurveTo(13 * sc, side * 1.2 * sc, 0, 0);
      ctx.closePath();
      const tg = ctx.createLinearGradient(0, 0, 21 * sc, 0);
      tg.addColorStop(0, `rgba(${spotRgb[0]}, ${spotRgb[1]}, ${spotRgb[2]}, 0.52)`);
      tg.addColorStop(0.55, `rgba(${finRgb[0]}, ${finRgb[1]}, ${finRgb[2]}, 0.32)`);
      tg.addColorStop(1, `rgba(${finRgb[0]}, ${finRgb[1]}, ${finRgb[2]}, 0.04)`);
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.restore();
    });

    // D. Main watercolor ink body
    this._traceBodyPath(ctx, sp, leftPts, rightPts, segAngles[0], sc);
    const bodyGrad = ctx.createLinearGradient(sp[0].x, sp[0].y, sp[n - 1].x, sp[n - 1].y);
    bodyGrad.addColorStop(0, `rgba(${bodyRgb[0]}, ${bodyRgb[1]}, ${bodyRgb[2]}, 0.84)`);
    bodyGrad.addColorStop(0.7, `rgba(${bodyRgb[0]}, ${bodyRgb[1]}, ${bodyRgb[2]}, 0.72)`);
    bodyGrad.addColorStop(1, `rgba(${finRgb[0]}, ${finRgb[1]}, ${finRgb[2]}, 0.48)`);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // E. Expressive watercolor ink / vermilion markings on back (锦鲤背斑)
    ctx.save();
    ctx.clip();
    const spots = [
      { idx: 1, r: 6.2 * sc, ox: 0, oy: 0 },
      { idx: 3, r: 7.4 * sc, ox: 1.5, oy: -1.5 },
      { idx: 6, r: 5.2 * sc, ox: -1, oy: 1 },
    ];
    for (const st of spots) {
      const p = sp[st.idx];
      const sg = ctx.createRadialGradient(p.x + st.ox, p.y + st.oy, 1, p.x, p.y, st.r);
      sg.addColorStop(0, `rgba(${spotRgb[0]}, ${spotRgb[1]}, ${spotRgb[2]}, 0.85)`);
      sg.addColorStop(0.7, `rgba(${spotRgb[0]}, ${spotRgb[1]}, ${spotRgb[2]}, 0.55)`);
      sg.addColorStop(1, `rgba(${spotRgb[0]}, ${spotRgb[1]}, ${spotRgb[2]}, 0)`);
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle delicate dorsal spine line & tiny ink eyes
    ctx.strokeStyle = `rgba(${spotRgb[0]}, ${spotRgb[1]}, ${spotRgb[2]}, 0.32)`;
    ctx.lineWidth = 1.1 * sc;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sp[2].x, sp[2].y);
    for (let i = 3; i < n - 2; i++) {
      ctx.lineTo(sp[i].x, sp[i].y);
    }
    ctx.stroke();

    // Tiny eyes near segment 1
    const headA = segAngles[0];
    const exPerpX = -Math.sin(headA);
    const exPerpY = Math.cos(headA);
    ctx.fillStyle = isNight ? 'rgba(20, 26, 30, 0.85)' : 'rgba(24, 26, 26, 0.72)';
    [-1, 1].forEach((side) => {
      const ex = sp[0].x - Math.cos(headA) * 2.2 * sc + exPerpX * side * 3.8 * sc;
      const ey = sp[0].y - Math.sin(headA) * 2.2 * sc + exPerpY * side * 3.8 * sc;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.15 * sc, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  _traceBodyPath(ctx, sp, leftPts, rightPts, headAngle, sc) {
    const n = sp.length;
    const noseX = sp[0].x + Math.cos(headAngle) * 5.2 * sc;
    const noseY = sp[0].y + Math.sin(headAngle) * 5.2 * sc;

    ctx.beginPath();
    ctx.moveTo(noseX, noseY);
    for (let i = 0; i < n; i++) {
      ctx.lineTo(leftPts[i].x, leftPts[i].y);
    }
    for (let i = n - 1; i >= 0; i--) {
      ctx.lineTo(rightPts[i].x, rightPts[i].y);
    }
    ctx.closePath();
  }
}
