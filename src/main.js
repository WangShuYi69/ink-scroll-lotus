/**
 * main.js
 * Orchestrates 《水墨画卷 · 步步生莲》:
 * - InkScrollEngine (warm Xuan paper, ink brush, lotus blooms, startled birds, wind clear)
 * - InkGestureEngine (MediaPipe single-finger brush, open-palm lotus bloom, wave wind clear)
 * - EasternAudioEngine (procedural Guqin pentatonic harmonics, pond drop, paper brush, wind)
 * - Seamless Mouse & Touch fallback + High-Res PNG scroll export
 */

import { InkScrollEngine } from './engine/InkScrollEngine.js';
import { InkGestureEngine, INK_GESTURES } from './gesture/InkGestureEngine.js';
import { EasternAudioEngine } from './audio/EasternAudioEngine.js';

const canvas = document.getElementById('scroll-canvas');
const introOverlay = document.getElementById('intro-overlay');
const btnEnterGesture = document.getElementById('btn-enter-gesture');
const btnEnterTouch = document.getElementById('btn-enter-touch');

const controlDock = document.getElementById('control-dock');
const btnShowDock = document.getElementById('btn-show-dock');
const modeSmartBtn = document.getElementById('mode-smart');
const modeLotusBtn = document.getElementById('mode-lotus');
const inkDotBtns = document.querySelectorAll('.ink-dot-btn');
const btnWind = document.getElementById('btn-wind');
const btnSave = document.getElementById('btn-save');
const btnDecor = document.getElementById('btn-decor');
const btnCamera = document.getElementById('btn-camera');
const btnAudio = document.getElementById('btn-audio');

const whisperBadge = document.getElementById('whisper-badge');
const whisperTitle = document.getElementById('whisper-title');
const whisperSub = document.getElementById('whisper-sub');

const cameraFrame = document.getElementById('camera-frame');
const cameraStatus = document.getElementById('camera-status');
const btnCloseCamera = document.getElementById('btn-close-camera');
const videoEl = document.getElementById('gesture-video');
const overlayCanvas = document.getElementById('gesture-overlay');

// App state
let entered = false;
let pointerMode = 'smart'; // 'smart' (drag=ink brush, tap/right-click=lotus) | 'lotus'
let showDecor = true;
let dockHidden = false;
let cameraActive = false;
let toastTimer = null;

const audio = new EasternAudioEngine();

const engine = new InkScrollEngine(canvas, {
  onBrushMove(speed) {
    audio.pulseBrush(speed);
  },
  onLotusBloom({ birdCount }) {
    audio.playLotusBloom(birdCount);
  },
  onWindStart(direction) {
    audio.playWindClear(direction);
    showWhisper('清风拂袖', '墨韵化烟 · 落英随风归素白', true, 2400);
  },
  onWindComplete() {
    if (cameraActive) {
      showWhisper('素纸已净', '单指绘墨 · 张掌生莲 · 挥手清风', false, 0);
    }
  },
});

engine.start();

// Resize cleanly
window.addEventListener('resize', () => {
  engine.resize();
});

// --- Whisper notification helper ---
function showWhisper(title, sub = '', cinnabar = false, autoHideMs = 2400) {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  whisperTitle.textContent = title;
  whisperSub.textContent = sub;
  whisperBadge.classList.toggle('is-cinnabar', cinnabar);
  whisperBadge.classList.remove('hidden');

  if (autoHideMs > 0) {
    toastTimer = setTimeout(() => {
      if (!cameraActive) {
        whisperBadge.classList.add('hidden');
      }
    }, autoHideMs);
  }
}

// --- Gesture Engine Setup ---
const gestureEngine = new InkGestureEngine({
  videoEl,
  canvasEl: overlayCanvas,
  callbacks: {
    onStatus(msg) {
      cameraStatus.textContent = msg;
    },
    onError(err) {
      cameraActive = false;
      btnCamera.classList.remove('active');
      cameraFrame.classList.add('hidden');
      showWhisper('未能开启手势镜', err?.message || '可继续使用鼠标或触控作画', true, 3600);
    },
    onGestureChange(gesture, meta) {
      if (!cameraActive) return;
      const isHighlight =
        gesture === INK_GESTURES.OPEN_PALM || gesture === INK_GESTURES.WIND_WAVE;
      showWhisper(meta.label, meta.hint, isHighlight, 0);
    },
    onBrushStart(x, y) {
      controlDock.classList.add('is-drawing');
      engine.startBrush(x, y);
    },
    onBrushMove(x, y) {
      engine.moveBrush(x, y);
    },
    onBrushEnd() {
      controlDock.classList.remove('is-drawing');
      engine.endBrush();
    },
    onPalmHover(x, y, charge) {
      engine.setCursor(x, y, 'palm', false, charge);
    },
    onPalmBloom(x, y) {
      engine.bloomLotusAt(x, y);
      engine.setCursor(x, y, 'palm', false, 0);
    },
    onWindWave(direction) {
      engine.triggerWindClear(direction);
    },
    onHover(x, y) {
      engine.setCursor(x, y, 'hover', false, 0);
    },
    onHandLost() {
      controlDock.classList.remove('is-drawing');
      engine.endBrush();
      engine.hideCursor();
    },
  },
});

async function enableCameraGesture() {
  audio.ensureStarted();
  cameraFrame.classList.remove('hidden');
  btnCamera.classList.add('active');
  cameraStatus.textContent = '正在唤醒手势镜…';
  showWhisper('唤醒手势镜', '请允许浏览器访问摄像头', false, 0);

  const ok = await gestureEngine.start();
  if (ok) {
    cameraActive = true;
    showWhisper('静候入画', '单指绘墨 · 张掌生莲 · 挥手清风', false, 0);
  }
}

function disableCameraGesture() {
  gestureEngine.stop();
  cameraActive = false;
  btnCamera.classList.remove('active');
  cameraFrame.classList.add('hidden');
  engine.hideCursor();
  showWhisper('已收手势镜', '拖动绘墨 · 轻点生莲', false, 2000);
}

// --- Opening Scroll Entrance ---
function enterScroll(withGesture = false) {
  if (entered) return;
  entered = true;
  audio.ensureStarted();

  introOverlay.classList.add('hidden');
  setTimeout(() => {
    introOverlay.style.display = 'none';
  }, 900);

  controlDock.classList.remove('hidden');

  if (withGesture) {
    enableCameraGesture();
  } else {
    showWhisper('展卷入画', '拖动晕染水墨 · 轻点步步生莲', false, 3400);
  }
}

btnEnterGesture.addEventListener('click', () => enterScroll(true));
btnEnterTouch.addEventListener('click', () => enterScroll(false));

// --- Pointer (Mouse & Touch) Interaction ---
let pointerDown = false;
let pointerIdActive = null;
let downX = 0;
let downY = 0;
let draggedAsBrush = false;
let lastTrailLotusX = -999;
let lastTrailLotusY = -999;

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (!entered) return;
  audio.ensureStarted();
  engine.bloomLotusAt(e.clientX, e.clientY);
});

canvas.addEventListener('pointerdown', (e) => {
  if (!entered || e.button === 2) return;
  audio.ensureStarted();

  pointerDown = true;
  pointerIdActive = e.pointerId;
  downX = e.clientX;
  downY = e.clientY;
  draggedAsBrush = false;

  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }

  if (pointerMode === 'lotus') {
    engine.bloomLotusAt(e.clientX, e.clientY);
    lastTrailLotusX = e.clientX;
    lastTrailLotusY = e.clientY;
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!entered) return;

  if (!pointerDown || e.pointerId !== pointerIdActive) {
    if (!cameraActive) {
      engine.setCursor(
        e.clientX,
        e.clientY,
        pointerMode === 'lotus' ? 'palm' : 'brush',
        false,
        0
      );
    }
    return;
  }

  if (pointerMode === 'lotus') {
    // Dragging in 步莲 mode blossoms lotuses harmoniously spaced along path
    const dist = Math.hypot(e.clientX - lastTrailLotusX, e.clientY - lastTrailLotusY);
    if (dist > 118) {
      engine.bloomLotusAt(e.clientX, e.clientY);
      lastTrailLotusX = e.clientX;
      lastTrailLotusY = e.clientY;
    }
    engine.setCursor(e.clientX, e.clientY, 'palm', true, 0.35);
    return;
  }

  // Smart mode: drag > 6px transitions cleanly into calligraphy ink brush!
  const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
  if (!draggedAsBrush && moveDist > 6) {
    draggedAsBrush = true;
    controlDock.classList.add('is-drawing');
    engine.startBrush(downX, downY);
    engine.moveBrush(e.clientX, e.clientY);
  } else if (draggedAsBrush) {
    engine.moveBrush(e.clientX, e.clientY);
  }
});

function finishPointer(e) {
  if (!pointerDown || (pointerIdActive !== null && e.pointerId !== pointerIdActive)) return;

  if (pointerMode === 'smart') {
    if (draggedAsBrush) {
      engine.endBrush();
      controlDock.classList.remove('is-drawing');
    } else {
      // Gentle tap / click in place → 步步生莲 (water ripple + lotus + startled birds!)
      engine.bloomLotusAt(e.clientX, e.clientY);
    }
  }

  pointerDown = false;
  pointerIdActive = null;
  draggedAsBrush = false;
}

canvas.addEventListener('pointerup', finishPointer);
canvas.addEventListener('pointercancel', finishPointer);
canvas.addEventListener('pointerleave', () => {
  if (!pointerDown && !cameraActive) {
    engine.hideCursor();
  }
});

// --- Dock Controls ---
modeSmartBtn.addEventListener('click', () => {
  pointerMode = 'smart';
  modeSmartBtn.classList.add('active');
  modeLotusBtn.classList.remove('active');
  showWhisper('墨莲灵犀', '拖动绘墨晕染 · 轻点波起生莲', false, 2000);
});

modeLotusBtn.addEventListener('click', () => {
  pointerMode = 'lotus';
  modeLotusBtn.classList.add('active');
  modeSmartBtn.classList.remove('active');
  showWhisper('步步生莲', '轻点或慢滑之处皆生荷花惊鸟', true, 2000);
});

inkDotBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.ink;
    engine.setInkPreset(key);
    inkDotBtns.forEach((b) => b.classList.toggle('active', b === btn));
    const names = { deep: '焦墨沉厚', balanced: '润墨清雅', mist: '淡烟微岚' };
    showWhisper(names[key] || '调墨', '单指或拖动落笔试墨', false, 1600);
  });
});

btnWind.addEventListener('click', () => {
  audio.ensureStarted();
  engine.triggerWindClear(1);
});

btnSave.addEventListener('click', () => {
  audio.ensureStarted();
  engine.exportScrollPNG();
  showWhisper('画卷已藏', '高清宣纸水墨画卷已保存至本地', true, 2600);
});

btnDecor.addEventListener('click', () => {
  showDecor = !showDecor;
  engine.setShowDecor(showDecor);
  btnDecor.classList.toggle('active', showDecor);
  showWhisper(showDecor ? '展远山印款' : '归素纸全白', '', false, 1600);
});

btnCamera.addEventListener('click', () => {
  if (cameraActive) {
    disableCameraGesture();
  } else {
    enableCameraGesture();
  }
});

btnCloseCamera.addEventListener('click', () => {
  disableCameraGesture();
});

btnAudio.addEventListener('click', () => {
  audio.ensureStarted();
  const nextMuted = !audio.isMuted();
  audio.setMuted(nextMuted);
  btnAudio.classList.toggle('active', !nextMuted);
  showWhisper(nextMuted ? '雅乐暂歇' : '古琴水韵已启', '', false, 1600);
});

function toggleDockVisibility() {
  dockHidden = !dockHidden;
  controlDock.classList.toggle('hidden', dockHidden);
  btnShowDock.classList.toggle('hidden', !dockHidden);
}

btnShowDock.addEventListener('click', toggleDockVisibility);

// --- Keyboard Shortcuts ---
window.addEventListener('keydown', (e) => {
  if (!entered) return;
  if (e.code === 'Space' || e.key === 'c' || e.key === 'C') {
    e.preventDefault();
    audio.ensureStarted();
    engine.triggerWindClear(1);
  } else if (e.key === 's' || e.key === 'S') {
    e.preventDefault();
    engine.exportScrollPNG();
    showWhisper('画卷已藏', '高清宣纸水墨画卷已保存至本地', true, 2600);
  } else if (e.key === 'm' || e.key === 'M') {
    btnAudio.click();
  } else if (e.key === 'h' || e.key === 'H') {
    toggleDockVisibility();
  }
});
