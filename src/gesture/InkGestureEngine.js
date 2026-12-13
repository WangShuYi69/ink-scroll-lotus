/**
 * InkGestureEngine.js
 * MediaPipe HandLandmarker gesture suite for 《水墨画卷 · 步步生莲》:
 * 1. 单指滑动 (POINT)       → 绘墨 / 写意墨竹 / 寒梅点红
 * 2. 张开手掌轻按 (PALM)     → 激起水波、绽放荷花、惊起飞鸟
 * 3. 握拳聚气松手 (FIST)     → 墨气旋聚，松开绽放「并蒂双莲」
 * 4. 双指比耶 (PEACE ✌️)    → 凌空切换笔意（毛笔水墨 ↔ 写意墨竹 ↔ 寒梅点红）
 * 5. 挥手拂袖 (WIND_WAVE)    → 触发清风/烟雨/墨云重画
 */

import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export const INK_GESTURES = {
  NONE: 'NONE',
  POINT: 'POINT',
  OPEN_PALM: 'OPEN_PALM',
  FIST: 'FIST',
  PEACE: 'PEACE',
  WIND_WAVE: 'WIND_WAVE',
  RELAXED: 'RELAXED',
};

export const INK_GESTURE_META = {
  [INK_GESTURES.NONE]: { label: '静候入画', hint: '单指执笔 · 张掌生莲 · 握拳聚气 · 比耶换笔 · 挥手重画' },
  [INK_GESTURES.POINT]: { label: '单指执笔', hint: '缓滑积墨晕染 · 疾扫飞白成锋' },
  [INK_GESTURES.OPEN_PALM]: { label: '张掌生莲', hint: '掌心稍停轻按 · 波起莲开惊鸟' },
  [INK_GESTURES.FIST]: { label: '握拳聚气', hint: '聚气充盈后松掌 · 绽放并蒂双莲' },
  [INK_GESTURES.PEACE]: { label: '比耶换笔', hint: '切换毛笔水墨 · 写意墨竹 · 寒梅点红' },
  [INK_GESTURES.WIND_WAVE]: { label: '拂袖重画', hint: '清风烟雨拂过画卷 · 素纸待续' },
  [INK_GESTURES.RELAXED]: { label: '悬腕观画', hint: '单指执笔 · 张掌生莲 · 握拳开并蒂莲' },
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

    this.smoothIndexX = 0.5;
    this.smoothIndexY = 0.5;
    this.smoothPalmX = 0.5;
    this.smoothPalmY = 0.5;
    this.hasSmoothPos = false;

    this.isBrushing = false;
    this.pointLostFrames = 0;

    // Open-palm gentle press bloom state
    this.palmHoldTime = 0;
    this.palmPressDuration = 0.32;
    this.palmBaseScale = 0;
    this.lastBloomTime = 0;
    this.lastBloomX = -1;
    this.lastBloomY = -1;

    // Fist qi-gather → Twin Lotus state (握拳聚气开并蒂双莲)
    this.fistHoldTime = 0;
    this.fistChargeDuration = 0.68;
    this.fistLastX = 0;
    this.fistLastY = 0;
    this.lastTwinTime = 0;

    // Peace sign brush-style switch state (比耶切换墨/竹/梅)
    this.peaceHoldTime = 0;
    this.lastPeaceSwitchTime = 0;

    // Wave detection history
    this.palmHistory = [];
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
    this.fistHoldTime = 0;
    this.peaceHoldTime = 0;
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
      this.fistHoldTime = 0;
      this.peaceHoldTime = 0;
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

    const rawIdxX = 1 - indexTip.x;
    const rawIdxY = indexTip.y;
    const rawPalmX = 1 - palmCenter.x;
    const rawPalmY = palmCenter.y;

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
    const isPeace = indexExt && middleExt && !ringExt && !pinkyExt;
    const isFist = !indexExt && !middleExt && !ringExt && !pinkyExt;
    const isOpenPalm = indexExt && middleExt && ringExt && (pinkyExt || extendedCount >= 4);

    const mapCoord = (v) => Math.max(0.01, Math.min(0.99, (v - 0.06) / 0.88));
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;
    const px = mapCoord(this.smoothPalmX) * screenW;
    const py = mapCoord(this.smoothPalmY) * screenH;

    // Release from charged Fist → Bloom rare Twin Lotus (握拳聚气松手开并蒂双莲!)
    if (!isFist && this.fistHoldTime >= this.fistChargeDuration * 0.55) {
      const bx = this.fistLastX || px;
      const by = this.fistLastY || py;
      this.fistHoldTime = 0;
      if (now - this.lastTwinTime > 1200) {
        this.lastTwinTime = now;
        this.lastBloomTime = now + 450; // prevent immediate extra single lotus
        this._resetPalmHold();
        if (this.callbacks.onTwinLotusBloom) {
          this.callbacks.onTwinLotusBloom(bx, by);
        }
        return;
      }
    }

    if (isOpenPalm) {
      this.palmHistory.push({ x: rawPalmX, y: rawPalmY, t: now });
      const cutoff = now - 520;
      while (this.palmHistory.length > 0 && this.palmHistory[0].t < cutoff) {
        this.palmHistory.shift();
      }
    } else if (this.palmHistory.length > 0) {
      if (now - this.palmHistory[this.palmHistory.length - 1].t > 180) {
        this.palmHistory = [];
      }
    }

    // 1. Check WIND_WAVE (brisk horizontal hand wave)
    if (isOpenPalm && now - this.lastWaveTime > 2200) {
      const waveDir = this._detectWaveDirection(now);
      if (waveDir !== 0) {
        this.lastWaveTime = now;
        this.palmHistory = [];
        this.fistHoldTime = 0;
        this.peaceHoldTime = 0;
        this._endBrushIfNeeded();
        this._resetPalmHold();
        this._setGesture(INK_GESTURES.WIND_WAVE);
        if (this.callbacks.onWindWave) {
          this.callbacks.onWindWave(waveDir);
        }
        return;
      }
    }

    if (now - this.lastWaveTime < 1200) {
      return;
    }

    // 2. Fist Qi-Gather (握拳聚气蓄力)
    if (isFist) {
      this._endBrushIfNeeded();
      this._resetPalmHold();
      this.peaceHoldTime = 0;
      this._setGesture(INK_GESTURES.FIST);

      if (now - this.lastTwinTime > 1100) {
        this.fistHoldTime = Math.min(this.fistChargeDuration * 1.2, this.fistHoldTime + dt);
        this.fistLastX = px;
        this.fistLastY = py;
        const charge = Math.min(1, this.fistHoldTime / this.fistChargeDuration);
        if (this.callbacks.onFistCharge) {
          this.callbacks.onFistCharge(px, py, charge);
        }
      }
      return;
    } else {
      this.fistHoldTime = Math.max(0, this.fistHoldTime - dt * 3);
    }

    // 3. Peace Sign (比耶 ✌️ → switch ink / bamboo / plum brush!)
    if (isPeace) {
      this._endBrushIfNeeded();
      this._resetPalmHold();
      this._setGesture(INK_GESTURES.PEACE);

      if (now - this.lastPeaceSwitchTime > 1350) {
        this.peaceHoldTime += dt;
        if (this.peaceHoldTime >= 0.32) {
          this.peaceHoldTime = 0;
          this.lastPeaceSwitchTime = now;
          if (this.callbacks.onCycleBrushStyle) {
            this.callbacks.onCycleBrushStyle();
          }
        }
      }
      if (this.callbacks.onHover) {
        this.callbacks.onHover(px, py);
      }
      return;
    } else {
      this.peaceHoldTime = 0;
    }

    // 4. Single-finger calligraphy brush (单指绘墨 / 墨竹 / 寒梅)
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
      this.pointLostFrames++;
      if (this.pointLostFrames > 2) {
        this._endBrushIfNeeded();
      } else {
        return;
      }
    }

    // 5. Open palm gentle press → bloom lotus (张掌轻按步步生莲)
    if (isOpenPalm) {
      this._setGesture(INK_GESTURES.OPEN_PALM);

      const recent = this.palmHistory.length >= 2 ? this.palmHistory[this.palmHistory.length - 2] : null;
      const lateralSpeed = recent
        ? Math.hypot(rawPalmX - recent.x, rawPalmY - recent.y) /
          Math.max(0.016, (now - recent.t) / 1000)
        : 0;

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
          this.palmBaseScale = palmScale;
        }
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

    // 6. Neutral / relaxed hovering
    this._resetPalmHold();
    this._setGesture(INK_GESTURES.RELAXED);
    if (this.callbacks.onHover) {
      this.callbacks.onHover(px, py);
    }
  }

  _isFingerExtended(lm, tipIdx, pipIdx, mcpIdx, wrist, ratio = 1.14) {
    const tipDist = dist2D(lm[tipIdx], wrist);
    const pipDist = dist2D(lm[pipIdx], wrist);
    const mcpDist = dist2D(lm[mcpIdx], wrist);
    return tipDist > pipDist * ratio && tipDist > mcpDist * 1.24;
  }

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

    const swiftSweep =
      horizDominance &&
      Math.abs(netDx) > 0.31 &&
      Math.abs(peakVelX) > 1.35 &&
      elapsedSec < 0.48;

    const backAndForthWave =
      horizDominance &&
      directionChanges >= 1 &&
      totalAbsDx > 0.44 &&
      spanX > 0.16 &&
      Math.abs(peakVelX) > 1.05;

    if (swiftSweep) return netDx >= 0 ? 1 : -1;
    if (backAndForthWave) return peakVelDir || 1;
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
