/**
 * main.js
 * Master orchestrator for 《水墨画卷 · 步步生莲》:
 * - Brush modes: 毛笔水墨 / 写意墨竹 / 寒梅点红 / 步步生莲
 * - Living pond wildlife: 墨池锦鲤游曳 & 点水蜻蜓驻莲
 * - Atmospheres: 白昼生宣 ↔ 月夜青墨流萤 & 江南烟雨微澜
 * - Ceremonial art: 晕墨逐字题诗, 四枚朱砂闲章, 握拳/长按聚气开「并蒂双莲」
 * - Clear transitions: 一阵清风吹散 / 烟雨洇洗 / 墨云漫卷
 * - MediaPipe gestures + Mouse/Touch + Procedural Eastern Audio + High-Res PNG Export
 */

import { InkScrollEngine } from './engine/InkScrollEngine.js';
import { CLEAR_MODES } from './engine/WindSystem.js';
import { BRUSH_STYLES } from './engine/BrushSystem.js';
import { InkGestureEngine, INK_GESTURES } from './gesture/InkGestureEngine.js';
import { EasternAudioEngine } from './audio/EasternAudioEngine.js';

const canvas = document.getElementById('scroll-canvas');
const introOverlay = document.getElementById('intro-overlay');
const btnEnterGesture = document.getElementById('btn-enter-gesture');
const btnEnterTouch = document.getElementById('btn-enter-touch');

const controlDock = document.getElementById('control-dock');
const btnShowDock = document.getElementById('btn-show-dock');
const atelierDrawer = document.getElementById('atelier-drawer');
const btnDrawer = document.getElementById('btn-drawer');

const toolBtns = document.querySelectorAll('[data-tool]');
const inkOptBtns = document.querySelectorAll('[data-ink]');
const clearModeBtns = document.querySelectorAll('[data-clear-mode]');
const sealBtns = document.querySelectorAll('[data-seal]');

const btnTheme = document.getElementById('btn-theme');
const themeGlyph = document.getElementById('theme-glyph');
const themeLabel = document.getElementById('theme-label');
const btnRain = document.getElementById('btn-rain');
const btnPoem = document.getElementById('btn-poem');
const btnWind = document.getElementById('btn-wind');
const clearGlyph = document.getElementById('clear-glyph');
const clearLabel = document.getElementById('clear-label');
const btnSave = document.getElementById('btn-save');
const btnDecor = document.getElementById('btn-decor');
const btnKoi = document.getElementById('btn-koi');
const btnDragonfly = document.getElementById('btn-dragonfly');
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
let activeTool = 'ink'; // 'ink' | 'bamboo' | 'plum' | 'lotus'
let showDecor = true;
let rainOn = false;
let koiOn = true;
let dragonflyOn = true;
let drawerOpen = false;
let dockHidden = false;
let cameraActive = false;
let toastTimer = null;

const audio = new EasternAudioEngine();

const engine = new InkScrollEngine(canvas, {
  onBrushMove(speed, style) {
    audio.pulseBrush(speed, style);
  },
  onLotusBloom({ birdCount, isTwin }) {
    if (isTwin) {
      audio.playTwinLotusBloom();
      showWhisper('并蒂双莲', '墨气凝香 · 双莲竞绽惊远鸟', true, 2800);
    } else {
      audio.playLotusBloom(birdCount);
    }
  },
  onWindStart(direction, mode) {
    audio.playWindClear(direction, mode);
    const meta = CLEAR_MODES[mode] || CLEAR_MODES.wind;
    showWhisper(meta.label, meta.desc, true, 2400);
  },
  onWindComplete() {
    if (cameraActive) {
      showWhisper('素纸已净', '单指执笔 · 张掌生莲 · 握拳开并蒂莲', false, 0);
    }
  },
});

engine.start();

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

function setDrawerOpen(open) {
  drawerOpen = Boolean(open);
  atelierDrawer.classList.toggle('hidden', !drawerOpen);
  btnDrawer.classList.toggle('active', drawerOpen);
}

// --- Tool / Brush selection ---
function selectTool(tool, announce = true) {
  activeTool = tool;
  toolBtns.forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));

  if (tool === 'ink' || tool === 'bamboo' || tool === 'plum') {
    engine.setBrushStyle(tool);
  }

  if (announce) {
    const tips = {
      ink: ['毛笔水墨', '拖动晕染墨韵 · 轻点生莲 · 长按开并蒂莲'],
      bamboo: ['写意墨竹', '拖动绘出竹节翠叶 · 轻点依然生莲'],
      plum: ['寒梅点红', '拖动绘出老干虬枝与朱砂寒梅'],
      lotus: ['步步生莲', '轻点或慢滑之处皆生荷花 · 长按开并蒂莲'],
    };
    const [t, s] = tips[tool] || tips.ink;
    showWhisper(t, s, tool === 'plum' || tool === 'lotus', 2200);
  }
}

function cycleBrushStyleForGesture() {
  const order = ['ink', 'bamboo', 'plum'];
  const curr = engine.getBrushStyle();
  const next = order[(order.indexOf(curr) + 1) % order.length];
  selectTool(next, false);
  audio.playPoeticChime(true);
  const styleName = BRUSH_STYLES[next]?.name || '毛笔水墨';
  showWhisper(`切换笔意 · ${styleName}`, '单指滑动即可落笔成画', next === 'plum', 2400);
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
        gesture === INK_GESTURES.OPEN_PALM ||
        gesture === INK_GESTURES.FIST ||
        gesture === INK_GESTURES.WIND_WAVE;
      showWhisper(meta.label, meta.hint, isHighlight, 0);
    },
    onBrushStart(x, y) {
      controlDock.classList.add('is-drawing');
      setDrawerOpen(false);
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
      engine.setCursor(x, y, 'palm', false, charge, 0);
    },
    onPalmBloom(x, y) {
      engine.bloomLotusAt(x, y);
      engine.setCursor(x, y, 'palm', false, 0, 0);
    },
    onFistCharge(x, y, charge) {
      engine.setCursor(x, y, 'qi', true, 0, charge);
    },
    onTwinLotusBloom(x, y) {
      engine.bloomTwinLotusAt(x, y);
      engine.setCursor(x, y, 'palm', false, 0, 0);
    },
    onCycleBrushStyle() {
      cycleBrushStyleForGesture();
    },
    onWindWave(direction) {
      engine.triggerWindClear(direction);
    },
    onHover(x, y) {
      engine.setCursor(x, y, 'hover', false, 0, 0);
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
    showWhisper('静候入画', '单指执笔 · 张掌生莲 · 握拳开并蒂莲 · 比耶换笔', false, 0);
  }
}

function disableCameraGesture() {
  gestureEngine.stop();
  cameraActive = false;
  btnCamera.classList.remove('active');
  cameraFrame.classList.add('hidden');
  engine.hideCursor();
  showWhisper('已收手势镜', '拖动绘墨竹梅 · 轻点生莲 · 长按开并蒂莲', false, 2200);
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
    showWhisper('展卷入画', '拖动绘墨 · 轻点生莲 · 长按聚气开并蒂双莲', false, 3600);
  }
}

btnEnterGesture.addEventListener('click', () => enterScroll(true));
btnEnterTouch.addEventListener('click', () => enterScroll(false));

// --- Pointer (Mouse & Touch) Interaction with Long-Press Qi-Gather for Twin Lotus! ---
let pointerDown = false;
let pointerIdActive = null;
let downX = 0;
let downY = 0;
let downTime = 0;
let draggedAsBrush = false;
let qiChargeRaf = null;
let qiChargedReady = false;
let lastTrailLotusX = -999;
let lastTrailLotusY = -999;

function cancelQiLoop() {
  if (qiChargeRaf) {
    cancelAnimationFrame(qiChargeRaf);
    qiChargeRaf = null;
  }
  qiChargedReady = false;
}

function startLongPressQiLoop() {
  cancelQiLoop();
  const loop = () => {
    if (!pointerDown || draggedAsBrush) {
      cancelQiLoop();
      return;
    }
    const elapsed = (performance.now() - downTime) / 1000;
    if (elapsed > 0.2) {
      // Charge swirling qi vortex from 0.2s -> 0.88s
      const charge = Math.min(1, (elapsed - 0.2) / 0.68);
      engine.setCursor(downX, downY, 'qi', true, 0, charge);
      if (charge >= 0.45) {
        qiChargedReady = true;
      }
      if (charge >= 1) {
        // Automatically blossom Twin Lotus upon reaching full qi!
        cancelQiLoop();
        pointerDown = false;
        pointerIdActive = null;
        engine.bloomTwinLotusAt(downX, downY);
        engine.setCursor(downX, downY, 'palm', false, 0, 0);
        return;
      }
    }
    qiChargeRaf = requestAnimationFrame(loop);
  };
  qiChargeRaf = requestAnimationFrame(loop);
}

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (!entered) return;
  audio.ensureStarted();
  engine.bloomLotusAt(e.clientX, e.clientY);
});

canvas.addEventListener('pointerdown', (e) => {
  if (!entered || e.button === 2) return;
  audio.ensureStarted();
  if (drawerOpen) setDrawerOpen(false);

  pointerDown = true;
  pointerIdActive = e.pointerId;
  downX = e.clientX;
  downY = e.clientY;
  downTime = performance.now();
  draggedAsBrush = false;
  qiChargedReady = false;

  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }

  // Start checking for stationary long-press qi gathering (长按聚气开并蒂双莲)
  startLongPressQiLoop();
});

canvas.addEventListener('pointermove', (e) => {
  if (!entered) return;

  if (!pointerDown || e.pointerId !== pointerIdActive) {
    if (!cameraActive) {
      engine.setCursor(
        e.clientX,
        e.clientY,
        activeTool === 'lotus' ? 'palm' : 'brush',
        false,
        0,
        0
      );
    }
    return;
  }

  const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);

  if (activeTool === 'lotus') {
    if (moveDist > 12) {
      cancelQiLoop();
      if (!draggedAsBrush) {
        draggedAsBrush = true;
        engine.bloomLotusAt(downX, downY);
        lastTrailLotusX = downX;
        lastTrailLotusY = downY;
      }
      const dist = Math.hypot(e.clientX - lastTrailLotusX, e.clientY - lastTrailLotusY);
      if (dist > 118) {
        engine.bloomLotusAt(e.clientX, e.clientY);
        lastTrailLotusX = e.clientX;
        lastTrailLotusY = e.clientY;
      }
      engine.setCursor(e.clientX, e.clientY, 'palm', true, 0.35, 0);
    }
    return;
  }

  // Ink / Bamboo / Plum mode: drag > 7px cancels qi-gather and paints cleanly!
  if (!draggedAsBrush && moveDist > 7) {
    cancelQiLoop();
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

  const wasQiReady = qiChargedReady;
  cancelQiLoop();

  if (draggedAsBrush) {
    if (activeTool !== 'lotus') {
      engine.endBrush();
      controlDock.classList.remove('is-drawing');
    }
  } else if (wasQiReady) {
    // Released after stationary qi-gathering → Twin Lotus (并蒂双莲)!
    engine.bloomTwinLotusAt(e.clientX, e.clientY);
  } else {
    // Crisp tap/click → Single Lotus (步步生莲)!
    engine.bloomLotusAt(e.clientX, e.clientY);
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
toolBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectTool(btn.dataset.tool, true);
  });
});

// Day ↔ Moonlit Night toggle (白昼生宣 / 月夜青墨流萤)
function toggleTheme() {
  audio.ensureStarted();
  const next = engine.getTheme() === 'day' ? 'night' : 'day';
  engine.setTheme(next);
  document.body.dataset.theme = next;
  btnTheme.classList.toggle('active', next === 'night');
  themeGlyph.textContent = next === 'night' ? '昼' : '月';
  themeLabel.textContent = next === 'night' ? '白昼' : '月夜';
  audio.playPoeticChime(next === 'night');
  showWhisper(
    next === 'night' ? '月夜青墨' : '白昼生宣',
    next === 'night' ? '冷月照荷池 · 暖金流萤绕莲舞' : '温润生宣展卷 · 墨青淡胭脂',
    next === 'night',
    2600
  );
}

btnTheme.addEventListener('click', toggleTheme);

// Jiangnan Rain toggle (江南烟雨微澜)
function toggleRain() {
  audio.ensureStarted();
  rainOn = !rainOn;
  engine.setRainEnabled(rainOn);
  audio.setRainAmbient(rainOn);
  btnRain.classList.toggle('active', rainOn);
  showWhisper(
    rainOn ? '江南烟雨' : '雨歇云轻',
    rainOn ? '斜织细雨落池面 · 微澜听雨观荷' : '池面重归宁静',
    false,
    2400
  );
}

btnRain.addEventListener('click', toggleRain);

// Ink-Bloom Poem inscription (晕墨逐字题诗)
function triggerPoem() {
  audio.ensureStarted();
  const poem = engine.inscribeNextPoem();
  btnPoem.classList.toggle('active', Boolean(poem));
  audio.playPoeticChime(true);
  if (poem) {
    showWhisper('晕墨题诗', `${poem.lines[0]}，${poem.lines[1]}`, true, 2800);
  } else {
    showWhisper('留白收诗', '画卷左侧重归素白留白', false, 1800);
  }
}

btnPoem.addEventListener('click', triggerPoem);

// Clear canvas with active transition mode
btnWind.addEventListener('click', () => {
  audio.ensureStarted();
  engine.triggerWindClear(1);
});

// Save high-resolution scroll PNG
btnSave.addEventListener('click', () => {
  audio.ensureStarted();
  engine.exportScrollPNG();
  showWhisper('画卷已藏', '高清宣纸水墨画卷已保存至本地', true, 2600);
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

btnDrawer.addEventListener('click', (e) => {
  e.stopPropagation();
  setDrawerOpen(!drawerOpen);
});

// --- "雅器微匣" Popover Options ---
inkOptBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.ink;
    engine.setInkPreset(key);
    inkOptBtns.forEach((b) => b.classList.toggle('active', b === btn));
    const names = { deep: '焦墨沉厚', balanced: '润墨清雅', mist: '淡烟微岚' };
    showWhisper(names[key] || '调墨', '落笔可见墨韵浓淡变化', false, 1600);
  });
});

clearModeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.clearMode;
    engine.setClearMode(mode);
    clearModeBtns.forEach((b) => b.classList.toggle('active', b === btn));
    const meta = CLEAR_MODES[mode];
    clearGlyph.textContent = mode === 'rain' ? '洗' : mode === 'cloud' ? '云' : '风';
    clearLabel.textContent = meta.short;
    showWhisper(`重画诗意 · ${meta.label}`, meta.desc, false, 2000);
  });
});

sealBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.seal);
    const seal = engine.setSealIndex(idx);
    sealBtns.forEach((b) => b.classList.toggle('active', b === btn));
    if (!showDecor) {
      showDecor = true;
      engine.setShowDecor(true);
      btnDecor.classList.add('active');
    }
    audio.playPoeticChime(false);
    showWhisper(`朱砂闲章 · ${seal.label}`, seal.sub, true, 2000);
  });
});

btnDecor.addEventListener('click', () => {
  showDecor = !showDecor;
  engine.setShowDecor(showDecor);
  btnDecor.classList.toggle('active', showDecor);
  showWhisper(showDecor ? '展远山落款' : '归素纸全白', '', false, 1600);
});

btnKoi.addEventListener('click', () => {
  koiOn = !koiOn;
  engine.setKoiEnabled(koiOn);
  btnKoi.classList.toggle('active', koiOn);
  showWhisper(koiOn ? '墨池锦鲤游来' : '锦鲤暂隐池底', '', false, 1600);
});

btnDragonfly.addEventListener('click', () => {
  dragonflyOn = !dragonflyOn;
  engine.setDragonflyEnabled(dragonflyOn);
  btnDragonfly.classList.toggle('active', dragonflyOn);
  showWhisper(dragonflyOn ? '点水蜻蜓翩至' : '蜻蜓暂别荷塘', '', false, 1600);
});

function toggleDockVisibility() {
  dockHidden = !dockHidden;
  controlDock.classList.toggle('hidden', dockHidden);
  btnShowDock.classList.toggle('hidden', !dockHidden);
  if (dockHidden) setDrawerOpen(false);
}

btnShowDock.addEventListener('click', toggleDockVisibility);

// --- Keyboard Shortcuts ---
window.addEventListener('keydown', (e) => {
  if (!entered) return;
  if (e.key === '1') {
    selectTool('ink', true);
  } else if (e.key === '2') {
    selectTool('bamboo', true);
  } else if (e.key === '3') {
    selectTool('plum', true);
  } else if (e.key === '4') {
    selectTool('lotus', true);
  } else if (e.key === 'n' || e.key === 'N') {
    toggleTheme();
  } else if (e.key === 'r' || e.key === 'R') {
    toggleRain();
  } else if (e.key === 'p' || e.key === 'P') {
    triggerPoem();
  } else if (e.code === 'Space' || e.key === 'c' || e.key === 'C') {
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
