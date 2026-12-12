/**
 * InkGestureEngine.js
 * Lightweight, accurate MediaPipe HandLandmarker engine tailored specifically for
 * 《水墨画卷 · 步步生莲》:
 * 1. 单指滑动 (POINT)       → 毛笔晕染水墨
 * 2. 张开手掌轻按 (PALM)     → 激起水波、绽放荷花、惊起飞鸟 (步步生莲)
 * 3. 挥手拂袖 (WIND_WAVE)    → 顺挥手方向吹散重画
 */

import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export const INK_GESTURES = {
  NONE: 'NONE',
  POINT: 'POINT',
  OPEN_PALM: 'OPEN_PALM',
  WIND_WAVE: 'WIND_WAVE',
  RELAXED: 'RELAXED',
};

export const INK_GESTURE_META = {
  [INK_GESTURES.NONE]: { label: '静候入画', hint: '伸出单指绘墨 · 张掌轻按生莲 · 挥手清风重画' },
  [INK_GESTURES.POINT]: { label: '单指执笔', hint: '缓滑积墨晕染 · 疾扫飞白成锋' },
  [INK_GESTURES.OPEN_PALM]: { label: '张掌生莲', hint: '掌心稍停轻按 · 波起莲开惊鸟' },
  [INK_GESTURES.WIND_WAVE]: { label: '拂袖清风', hint: '一阵清风吹散画卷 · 素纸待续' },
  [INK_GESTURES.RELAXED]: { label: '悬腕观画', hint: '单指滑墨 · 张掌生莲 · 挥手重画' },
};

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const MODEL_CDN_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export class InkGestureEngine {
  constructor({ videoEl, canvasEl, callbacks = {} }) {
    this.video = videoEl;
    this.canvas = canvasEl;
    this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
    this.callbacks = callbacks;

    this.handLandmarker = null;
    this.stream = null;
    this.running = false;
    this.initializing = false;
    this.rafId = null;
    this.lastVideoTime = -1;

    // Adaptive smoothed screen coordinates (0..1 normalized)
    this.smoothIndexX = 0.5;
    this.smoothIndexY = 0.5;
    this.smoothPalmX = 0.5;
    this.smoothPalmY = 0.5;
    this.hasSmoothPos = false;

    // Brush stroke state
    this.isBrushing = false;
    this.pointLostFrames = 0;

    // Open-palm gentle press bloom state (步步生莲)
    this.palmHoldTime = 0;
    this.palmPressDuration = 0.32; // seconds of steady open palm to bloom
    this.palmAnchorX = -1;
    this.palmAnchorY = -1;
    this.palmBaseScale = 0;
    this.lastBloomTime = 0;
    this.lastBloomX = -1;
    this.lastBloomY = -1;

    // Wave / sweep detection history
    this.palmHistory = []; // { x, y, t }
    this.lastWaveTime = 0;

    this.currentGesture = INK_GESTURES.NONE;
    this.lastFrameTs = 0;
  }

  async _loadLandmarker() {
    if (this.handLandmarker) return this.handLandmarker;

    this._emitStatus('正在唤醒水墨手势感知…');
    const localWasm = new URL('./mediapipe/wasm', window.location.href).href.replace(/\/$/, '');
    const localModel = new URL('./mediapipe/hand_landmarker.task', window.location.href).href;

    let vision;
    try {
      vision = await FilesetResolver.forVisionTasks(localWasm);
    } catch {
      vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
      );
    }

    let modelBuffer = null;
    try {
      const res = await fetch(localModel);
      if (res.ok) {
        modelBuffer = new Uint8Array(await res.arrayBuffer());
      }
    } catch {
      modelBuffer = null;
    }

    const baseOptions = modelBuffer
      ? { modelAssetBuffer: modelBuffer, delegate: 'GPU' }
      : { modelAssetPath: MODEL_CDN_URL, delegate: 'GPU' };

    try {
      this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions,
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.5,
      });
    } catch {
      // Fallback to CPU if WebGL/GPU delegate is unavailable
      this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { ...baseOptions, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.5,
      });
    }

    return this.handLandmarker;
  }

  async start() {
    if (this.running || this.initializing) return true;
    this.initializing = true;

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前浏览器不支持摄像头访问');
      }

      this._emitStatus('正在请求摄像头权限…');
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      this.video.srcObject = this.stream;
      await this.video.play();

      await this._loadLandmarker();

      this.running = true;
      this.initializing = false;
      this.lastVideoTime = -1;
      this.lastFrameTs = performance.now();
      this._emitStatus('手势镜已就绪');
      this._loop();
      return true;
    } catch (err) {
      this.initializing = false;
      this.stop();
      this._emitStatus(err?.message || '无法开启摄像头');
      if (this.callbacks.onError) {
        this.callbacks.onError(err);
      }
      return false;
    }
  }

  stop() {
    this.running = false;
    this.initializing = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
    }
    this._endBrushIfNeeded();
    this._resetPalmHold();
    this.palmHistory = [];
    this.hasSmoothPos = false;
    this._setGesture(INK_GESTURES.NONE);
    if (this.callbacks.onHandLost) {
      this.callbacks.onHandLost();
    }
  }

  _emitStatus(msg) {
    if (this.callbacks.onStatus) {
      this.callbacks.onStatus(msg);
    }
  }

  _setGesture(g) {
    if (this.currentGesture !== g) {
      this.currentGesture = g;
      if (this.callbacks.onGestureChange) {
        this.callbacks.onGestureChange(g, INK_GESTURE_META[g]);
      }
    }
  }

  _loop() {
    if (!this.running) return;

    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0.005, (now - this.lastFrameTs) / 1000));
    this.lastFrameTs = now;

    if (
      this.handLandmarker &&
      this.video.readyState >= 2 &&
      this.video.currentTime !== this.lastVideoTime
    ) {
      this.lastVideoTime = this.video.currentTime;
      const result = this.handLandmarker.detectForVideo(this.video, now);
      this._processDetection(result, now, dt);
    }

    this.rafId = requestAnimationFrame(() => this._loop());
  }

  _processDetection(result, now, dt) {
    const landmarksList = result?.landmarks || [];
    this._drawPreviewOverlay(landmarksList);

    if (landmarksList.length === 0) {
      this._endBrushIfNeeded();
      this._resetPalmHold();
      this.palmHistory = [];
      this.hasSmoothPos = false;
      this._setGesture(INK_GESTURES.NONE);
      if (this.callbacks.onHandLost) {
        this.callbacks.onHandLost();
      }
      return;
    }

    const lm = landmarksList[0];
    const wrist = lm[0];
    const indexTip = lm[8];
    const palmCenter = {
      x: (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5,
      y: (lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) / 5,
    };

    // Mirror horizontally so moving hand right moves right on the scroll
    const rawIdxX = 1 - indexTip.x;
    const rawIdxY = indexTip.y;
    const rawPalmX = 1 - palmCenter.x;
    const rawPalmY = palmCenter.y;

    // Velocity-adaptive smoothing: steady when slow, snappy when sweeping fast
    if (!this.hasSmoothPos) {
      this.smoothIndexX = rawIdxX;
      this.smoothIndexY = rawIdxY;
      this.smoothPalmX = rawPalmX;
      this.smoothPalmY = rawPalmY;
      this.hasSmoothPos = true;
    } else {
      const idxDelta = Math.hypot(rawIdxX - this.smoothIndexX, rawIdxY - this.smoothIndexY);
      const idxAlpha = Math.min(0.62, 0.2 + idxDelta * 3.8);
      this.smoothIndexX += (rawIdxX - this.smoothIndexX) * idxAlpha;
      this.smoothIndexY += (rawIdxY - this.smoothIndexY) * idxAlpha;

      const palmDelta = Math.hypot(rawPalmX - this.smoothPalmX, rawPalmY - this.smoothPalmY);
      const palmAlpha = Math.min(0.58, 0.22 + palmDelta * 3.2);
      this.smoothPalmX += (rawPalmX - this.smoothPalmX) * palmAlpha;
      this.smoothPalmY += (rawPalmY - this.smoothPalmY) * palmAlpha;
    }

    // Finger extension analysis (scale-normalized to palm size)
    const palmScale = Math.max(0.06, dist2D(wrist, lm[9]));
    const indexExt = this._isFingerExtended(lm, 8, 6, 5, wrist, 1.15);
    const middleExt = this._isFingerExtended(lm, 12, 10, 9, wrist, 1.14);
    const ringExt = this._isFingerExtended(lm, 16, 14, 13, wrist, 1.12);
    const pinkyExt = this._isFingerExtended(lm, 20, 18, 17, wrist, 1.1);
    const thumbExt = dist2D(lm[4], lm[17]) > palmScale * 0.92;

    const extendedCount =
      (indexExt ? 1 : 0) +
      (middleExt ? 1 : 0) +
      (ringExt ? 1 : 0) +
      (pinkyExt ? 1 : 0) +
      (thumbExt ? 1 : 0);

    const isPoint = indexExt && !middleExt && !ringExt && !pinkyExt;
    const isOpenPalm = indexExt && middleExt && ringExt && (pinkyExt || extendedCount >= 4);

    // Record palm motion history for wave detection (when palm is open / mostly open)
    if (isOpenPalm) {
      this.palmHistory.push({ x: rawPalmX, y: rawPalmY, t: now });
      const cutoff = now - 520;
      while (this.palmHistory.length > 0 && this.palmHistory[0].t < cutoff) {
        this.palmHistory.shift();
      }
    } else if (this.palmHistory.length > 0) {
      // Decay history quickly when not open palm
      if (now - this.palmHistory[this.palmHistory.length - 1].t > 180) {
        this.palmHistory = [];
      }
    }

    // 1. Check WIND_WAVE (brisk hand wave or swift horizontal sweep with open palm)
    if (isOpenPalm && now - this.lastWaveTime > 2200) {
      const waveDir = this._detectWaveDirection(now);
      if (waveDir !== 0) {
        this.lastWaveTime = now;
        this.palmHistory = [];
        this._endBrushIfNeeded();
        this._resetPalmHold();
        this._setGesture(INK_GESTURES.WIND_WAVE);
        if (this.callbacks.onWindWave) {
          this.callbacks.onWindWave(waveDir);
        }
        return;
      }
    }

    // Keep WIND_WAVE badge briefly visible after trigger
    if (now - this.lastWaveTime < 1200) {
      return;
    }

    // Map slightly padded webcam area (0.06..0.94) to full viewport (0..1) so corners are easy to reach
    const mapCoord = (v) => Math.max(0.01, Math.min(0.99, (v - 0.06) / 0.88));
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;

    // 2. Single-finger calligraphy brush (单指滑动绘墨)
    if (isPoint) {
      this.pointLostFrames = 0;
      this._resetPalmHold();
      this._setGesture(INK_GESTURES.POINT);

      const sx = mapCoord(this.smoothIndexX) * screenW;
      const sy = mapCoord(this.smoothIndexY) * screenH;

      if (!this.isBrushing) {
        this.isBrushing = true;
        if (this.callbacks.onBrushStart) this.callbacks.onBrushStart(sx, sy);
      } else if (this.callbacks.onBrushMove) {
        this.callbacks.onBrushMove(sx, sy);
      }
      return;
    } else if (this.isBrushing) {
      // Small 2-frame debounce prevents broken ink lines on tiny landmark jitters
      this.pointLostFrames++;
      if (this.pointLostFrames > 2) {
        this._endBrushIfNeeded();
      } else {
        return;
      }
    }

    // 3. Open palm gentle press → bloom lotus + water ripples + startled birds (步步生莲)
    if (isOpenPalm) {
      this._setGesture(INK_GESTURES.OPEN_PALM);
      const px = mapCoord(this.smoothPalmX) * screenW;
      const py = mapCoord(this.smoothPalmY) * screenH;

      // Measure current palm lateral speed (to distinguish gentle press from waving!)
      const recent = this.palmHistory.length >= 2 ? this.palmHistory[this.palmHistory.length - 2] : null;
      const lateralSpeed = recent
        ? Math.hypot(rawPalmX - recent.x, rawPalmY - recent.y) /
          Math.max(0.016, (now - recent.t) / 1000)
        : 0;

      // Check whether we moved far enough from the previous bloom or waited past cooldown
      const distFromLastBloom =
        this.lastBloomX < 0
          ? 999
          : Math.hypot(px - this.lastBloomX, py - this.lastBloomY);
      const minMoveToRebloom = Math.min(screenW, screenH) * 0.13;
      const canBloomHere =
        now - this.lastBloomTime > 950 ||
        (now - this.lastBloomTime > 480 && distFromLastBloom > minMoveToRebloom);

      if (lateralSpeed < 0.52 && canBloomHere) {
        if (this.palmHoldTime === 0) {
          this.palmAnchorX = px;
          this.palmAnchorY = py;
          this.palmBaseScale = palmScale;
        }
        // Pressing palm slightly closer to camera accelerates bloom naturally!
        const pushBoost = palmScale > this.palmBaseScale * 1.07 ? 1.85 : 1.0;
        this.palmHoldTime += dt * pushBoost;

        const charge = Math.min(1, this.palmHoldTime / this.palmPressDuration);
        if (this.callbacks.onPalmHover) {
          this.callbacks.onPalmHover(px, py, charge);
        }

        if (charge >= 1) {
          this.lastBloomTime = now;
          this.lastBloomX = px;
          this.lastBloomY = py;
          this.palmHoldTime = 0;
          if (this.callbacks.onPalmBloom) {
            this.callbacks.onPalmBloom(px, py);
          }
        }
      } else {
        this.palmHoldTime = Math.max(0, this.palmHoldTime - dt * 2.5);
        if (this.callbacks.onPalmHover) {
          this.callbacks.onPalmHover(px, py, this.palmHoldTime / this.palmPressDuration);
        }
      }
      return;
    }

    // 4. Relaxed / neutral hand hovering
    this._resetPalmHold();
    this._setGesture(INK_GESTURES.RELAXED);
    if (this.callbacks.onHover) {
      this.callbacks.onHover(
        mapCoord(this.smoothPalmX) * screenW,
        mapCoord(this.smoothPalmY) * screenH
      );
    }
  }

  _isFingerExtended(lm, tipIdx, pipIdx, mcpIdx, wrist, ratio = 1.14) {
    const tipDist = dist2D(lm[tipIdx], wrist);
    const pipDist = dist2D(lm[pipIdx], wrist);
    const mcpDist = dist2D(lm[mcpIdx], wrist);
    return tipDist > pipDist * ratio && tipDist > mcpDist * 1.24;
  }

  /**
   * Detects a clear open-hand wave or swift horizontal sweep to blow clear the scroll.
   * Returns +1 (left→right), -1 (right→left), or 0 (no wave).
   */
  _detectWaveDirection(now) {
    const hist = this.palmHistory;
    if (hist.length < 5) return 0;

    let minX = 1;
    let maxX = 0;
    let totalAbsDx = 0;
    let totalAbsDy = 0;
    let directionChanges = 0;
    let prevSign = 0;
    let peakVelX = 0;
    let peakVelDir = 0;

    for (let i = 1; i < hist.length; i++) {
      const a = hist[i - 1];
      const b = hist[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dtSec = Math.max(0.012, (b.t - a.t) / 1000);
      const vx = dx / dtSec;

      if (Math.abs(vx) > Math.abs(peakVelX)) {
        peakVelX = vx;
        peakVelDir = vx >= 0 ? 1 : -1;
      }

      minX = Math.min(minX, b.x);
      maxX = Math.max(maxX, b.x);
      totalAbsDx += Math.abs(dx);
      totalAbsDy += Math.abs(dy);

      if (Math.abs(dx) > 0.018) {
        const sign = dx > 0 ? 1 : -1;
        if (prevSign !== 0 && sign !== prevSign) {
          directionChanges++;
        }
        prevSign = sign;
      }
    }

    const spanX = maxX - minX;
    const netDx = hist[hist.length - 1].x - hist[0].x;
    const elapsedSec = Math.max(0.05, (now - hist[0].t) / 1000);
    const horizDominance = totalAbsDx > totalAbsDy * 1.45;

    // Pattern A: Brisk single wide horizontal sweep ("拂袖一挥")
    const swiftSweep =
      horizDominance &&
      Math.abs(netDx) > 0.31 &&
      Math.abs(peakVelX) > 1.35 &&
      elapsedSec < 0.48;

    // Pattern B: Clear back-and-forth hand wave ("轻挥散去")
    const backAndForthWave =
      horizDominance &&
      directionChanges >= 1 &&
      totalAbsDx > 0.44 &&
      spanX > 0.16 &&
      Math.abs(peakVelX) > 1.05;

    if (swiftSweep) {
      return netDx >= 0 ? 1 : -1;
    }
    if (backAndForthWave) {
      return peakVelDir || 1;
    }
    return 0;
  }

  _endBrushIfNeeded() {
    if (this.isBrushing) {
      this.isBrushing = false;
      this.pointLostFrames = 0;
      if (this.callbacks.onBrushEnd) {
        this.callbacks.onBrushEnd();
      }
    }
  }

  _resetPalmHold() {
    this.palmHoldTime = 0;
  }

  /**
   * Renders a minimalist ink-scroll styled hand skeleton on the small corner preview canvas.
   */
  _drawPreviewOverlay(landmarksList) {
    if (!this.ctx || !this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    if (!landmarksList.length) return;
    const lm = landmarksList[0];

    ctx.save();
    ctx.strokeStyle = 'rgba(245, 238, 224, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';

    for (const [a, b] of HAND_CONNECTIONS) {
      const pa = lm[a];
      const pb = lm[b];
      ctx.beginPath();
      ctx.moveTo((1 - pa.x) * w, pa.y * h);
      ctx.lineTo((1 - pb.x) * w, pb.y * h);
      ctx.stroke();
    }

    // Highlight index fingertip in subtle cinnabar-rouge & other joints in ivory ink
    for (let i = 0; i < lm.length; i++) {
      const p = lm[i];
      const isTip = i === 8;
      ctx.fillStyle = isTip
        ? 'rgba(218, 88, 92, 0.95)'
        : 'rgba(248, 243, 232, 0.85)';
      ctx.beginPath();
      ctx.arc((1 - p.x) * w, p.y * h, isTip ? 3.8 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
