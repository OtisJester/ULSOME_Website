// GRIDLOCK 1984｜高壓調度 — Game engine, canvas renderer & UI controller (ES module)
import { PUZZLE_LEVELS, createDuelGraph, createGridSandbox, createWheelSandbox } from './levels.js';

const store = {
  get(k, fallback) {
    try {
      const v = localStorage.getItem('gridlock1984:' + k);
      return v == null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('gridlock1984:' + k, JSON.stringify(v));
    } catch {
      // Ignore storage errors in privacy mode
    }
  }
};

/* =========================================================
   1. AUDIO ENGINE (Mechanical Relay + Electrical Synth)
   ========================================================= */
let audioCtx = null;
let audioEnabled = store.get('audio', true);
const PENTATONIC = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];

function ensureAudio() {
  if (!audioEnabled) return null;
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function playTone(freq, dur = 0.18, vol = 0.08, type = 'triangle', endFreq = null) {
  const c = ensureAudio();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
  g.gain.setValueAtTime(0.001, now);
  g.gain.exponentialRampToValueAtTime(vol, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function playRelayClick(high = true) {
  const c = ensureAudio();
  if (!c) return;
  const len = Math.floor(c.sampleRate * 0.028);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
  const src = c.createBufferSource();
  src.buffer = buf;
  const flt = c.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.value = high ? 1600 : 880;
  flt.Q.value = 1.6;
  const g = c.createGain();
  g.gain.value = 0.14;
  src.connect(flt);
  flt.connect(g);
  g.connect(c.destination);
  src.start();
}

const playDropSound = () => playTone(440, 0.08, 0.055, 'sine', 587);
const playCutSound = () => { playRelayClick(true); playTone(520, 0.08, 0.06, 'square', 140); };
const playBridgeSound = () => {
  playRelayClick(false);
  playTone(196, 0.12, 0.065, 'triangle', 294);
  setTimeout(() => playTone(440, 0.14, 0.05, 'sine'), 40);
};
const playWaveSound = (wi, cnt) => playTone(PENTATONIC[Math.min(PENTATONIC.length - 1, wi)], 0.22, Math.min(0.11, 0.05 + cnt * 0.012), 'triangle');
const playWinSound = () => [261.63, 329.63, 392.00, 493.88, 587.33].forEach((f, i) => setTimeout(() => playTone(f, 0.42, 0.065, 'triangle'), i * 70));
const playShatterSound = () => {
  playRelayClick(false);
  playTone(120, 0.45, 0.14, 'sawtooth', 42);
  playTone(60, 0.55, 0.11, 'square', 38);
};

/* =========================================================
   2. THEME PALETTE
   ========================================================= */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let palette = {};

function refreshPalette() {
  const cs = getComputedStyle(document.documentElement);
  const get = (k, fb) => cs.getPropertyValue(k).trim() || fb;
  const isLight = document.documentElement.classList.contains('light');
  palette = {
    isLight,
    bg: get('--content', isLight ? '#f3f6f9' : '#0d131c'),
    card: get('--card', isLight ? '#ffffff' : '#121923'),
    border: get('--border', isLight ? '#cbd5e1' : '#263345'),
    fg: get('--foreground', isLight ? '#0f172a' : '#eef4fb'),
    fgText: get('--fg', isLight ? '#0f172a' : '#eef4fb'),
    muted: get('--muted', isLight ? '#64748b' : '#8ea1b8'),
    primary: get('--primary', isLight ? '#0284c7' : '#38bdf8'),
    warning: get('--warning', isLight ? '#d97706' : '#f59e0b'),
    error: get('--error', isLight ? '#dc2626' : '#ef4444'),
    success: get('--success', isLight ? '#059669' : '#10b981'),
    wireActive: isLight ? 'rgba(51,65,85,0.56)' : 'rgba(148,163,184,0.48)',
    wireStandby: isLight ? 'rgba(5,150,105,0.68)' : 'rgba(52,211,153,0.72)',
    ground: isLight ? 'rgba(71,85,105,0.60)' : 'rgba(148,163,184,0.52)',
    slot: isLight ? 'rgba(15,23,42,0.12)' : 'rgba(241,245,249,0.16)',
    gridMinor: isLight ? 'rgba(15,23,42,0.032)' : 'rgba(56,189,248,0.032)',
    gridMajor: isLight ? 'rgba(15,23,42,0.068)' : 'rgba(56,189,248,0.068)',
    spotlightInner: isLight ? 'rgba(217,119,6,0.05)' : 'rgba(245,158,11,0.065)',
    spotlightOuter: 'rgba(0,0,0,0)'
  };
}

function applySavedTheme() {
  const saved = store.get('theme', 'dark');
  document.documentElement.classList.toggle('light', saved === 'light');
  document.getElementById('themeBtn').textContent = saved === 'light' ? '☾' : '☀';
  refreshPalette();
}

function toggleTheme() {
  const nextLight = !document.documentElement.classList.contains('light');
  document.documentElement.classList.toggle('light', nextLight);
  store.set('theme', nextLight ? 'light' : 'dark');
  document.getElementById('themeBtn').textContent = nextLight ? '☾' : '☀';
  refreshPalette();
  updateAllUI();
}

/* =========================================================
   3. GLOBAL STATE
   ========================================================= */
let mode = 'puzzle';
let xray = false;
let animating = false;
let hoverNode = -1;
let hoverEdge = -1;
let hintTarget = null;
let hintTimer = 0;
let hintToastTimer = null;

let graph = null;
let edgeActive = [];
let deg = [];
let adj = [];
let chips = [];
let odom = [];
let sinkTotal = 0;
let waveCount = 0;
let maxOdom = 0;

let projectiles = [];
let ripples = [];
let slashes = [];
let particles = [];
let popups = [];
let pulses = [];
let shatterShake = 0;
let rafId = 0;
let lastTs = 0;
let ambientPhase = 0;

// Camera (pan & zoom over world space)
const CAM_MIN_SCALE = 0.42;
const CAM_MAX_SCALE = 2.2;
const cam = { x: 0, y: 0, scale: 1 };
let camDirty = false;
let resultDockVisible = false;

let puzzleIdx = 0;
let puzzleTogglesLeft = 0;
let puzzleSparksLeft = 0;
let puzzleUndoStack = [];
let puzzleActionHistory = [];
const puzzleSolved = new Set(store.get('solved', []));
let puzzleEnded = false;

const DUEL_WIN_SCORE = 8;
let duelTurn = 'player';
let duelPlayerScore = 0;
let duelAiScore = 0;
let duelLockedEdge = -1;
let duelOver = false;
let duelLog = '我方先手！點中繼站送電 ⚡，或點輸電線拉閘／併聯（先 8 分勝，禁爆主變）。';
let duelAiTimer = null;

let sbPreset = 'grid';
let sbAuto = false;
let sbAutoTimer = null;
let sbHeatmap = false;
let sbDropsCount = 0;
let sbLastAv = 0;
let sbMaxAv = 0;
let sbAvEvents = 0;
let sbBins = [0, 0, 0, 0, 0];

/* =========================================================
   4. TOPOLOGY & SIMULATION
   ========================================================= */
function recomputeTopology() {
  const n = graph.n;
  adj = Array.from({ length: n }, () => []);
  deg = graph.vents.slice();
  for (let e = 0; e < graph.edges.length; e++) {
    if (!edgeActive[e]) continue;
    const [u, v] = graph.edges[e];
    adj[u].push(v);
    adj[v].push(u);
    deg[u]++;
    deg[v]++;
  }
}

function isEdgeToggleLegal(eIdx) {
  if (!edgeActive[eIdx]) return { ok: true, verb: 'bridge' };
  const [u, v] = graph.edges[eIdx];
  const du = deg[u] - 1;
  const dv = deg[v] - 1;
  if (du <= 0 || dv <= 0) return { ok: false, reason: '禁止孤立站點 (deg=0)' };
  if (mode === 'duel' && ((u === 0 && du < 2) || (v === 0 && dv < 2))) {
    return { ok: false, reason: '主變至少保留 2 條線' };
  }
  return { ok: true, verb: 'cut' };
}

function loadGraphState(def) {
  stopAutoSandbox();
  clearTimeout(duelAiTimer);
  graph = { ...def, n: def.types.length };
  edgeActive = def.edgeInit.slice();
  recomputeTopology();
  chips = def.init.slice();
  odom = new Array(graph.n).fill(0);
  sinkTotal = 0;
  waveCount = 0;
  maxOdom = 0;
  projectiles = [];
  ripples = [];
  slashes = [];
  particles = [];
  popups = [];
  pulses = new Array(graph.n).fill(0);
  shatterShake = 0;
  animating = false;
  hintTarget = null;
  hintTimer = 0;
  hideHintToast();
  hideResultDock();
  fitCamera(false);
  updateAllUI();
  ensureAnimLoop();
}

function simDuelAction(stateChips, stateActive, act) {
  const n = graph.n;
  const c = stateChips.slice();
  const ae = stateActive.slice();
  if (act.kind === 'toggle') ae[act.idx] = !ae[act.idx];
  else c[act.idx]++;
  const d = graph.vents.slice();
  const localAdj = Array.from({ length: n }, () => []);
  for (let e = 0; e < graph.edges.length; e++) {
    if (!ae[e]) continue;
    const [u, v] = graph.edges[e];
    localAdj[u].push(v);
    localAdj[v].push(u);
    d[u]++;
    d[v]++;
  }
  if (d[0] < 2 || d.some(x => x <= 0)) return { invalid: true };
  let outerTopples = 0;
  let coreMelted = false;
  let waves = 0;
  while (waves < 80) {
    const firing = [];
    for (let i = 0; i < n; i++) if (c[i] >= d[i]) firing.push(i);
    if (!firing.length) break;
    waves++;
    for (const u of firing) {
      c[u] -= d[u];
      if (u === 0) coreMelted = true;
      else outerTopples++;
      for (const v of localAdj[u]) c[v]++;
    }
    if (coreMelted) break;
  }
  return { invalid: false, chips: c, active: ae, deg: d, gain: outerTopples, melted: coreMelted, waves };
}

function listDuelLegalActions(stateActive, lockedEdge) {
  const actions = [];
  for (let i = 0; i < graph.n; i++) actions.push({ kind: 'spark', idx: i });
  const d = graph.vents.slice();
  for (let e = 0; e < graph.edges.length; e++) {
    if (stateActive[e]) { d[graph.edges[e][0]]++; d[graph.edges[e][1]]++; }
  }
  for (let e = 0; e < graph.edges.length; e++) {
    if (e === lockedEdge) continue;
    if (!stateActive[e]) {
      actions.push({ kind: 'toggle', idx: e });
    } else {
      const [u, v] = graph.edges[e];
      const du = d[u] - 1;
      const dv = d[v] - 1;
      if (du > 0 && dv > 0 && !((u === 0 && du < 2) || (v === 0 && dv < 2))) {
        actions.push({ kind: 'toggle', idx: e });
      }
    }
  }
  return actions;
}

/* =========================================================
   5. CAMERA, COORDINATES & EFFECTS
   ========================================================= */
const wait = ms => new Promise(res => setTimeout(res, ms));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function getCanvasSize() {
  const rect = document.getElementById('canvasWrap').getBoundingClientRect();
  return { w: Math.max(260, rect.width), h: Math.max(300, rect.height) };
}

function getWorldSize() {
  return {
    ww: graph?.worldW || 780,
    wh: graph?.worldH || 520
  };
}

function getWorldNodeRadius() {
  return graph?.isGrid ? 24 : 33;
}

function nodeWorldPos(i) {
  const { ww, wh } = getWorldSize();
  return {
    x: graph.pos[i][0] * ww,
    y: graph.pos[i][1] * wh
  };
}

function worldToScreen(wx, wy) {
  return {
    x: cam.x + wx * cam.scale,
    y: cam.y + wy * cam.scale
  };
}

function screenToWorld(sx, sy) {
  return {
    x: (sx - cam.x) / cam.scale,
    y: (sy - cam.y) / cam.scale
  };
}

function clampCamera() {
  if (!graph) return;
  const { w, h } = getCanvasSize();
  const { ww, wh } = getWorldSize();
  const scaledW = ww * cam.scale;
  const scaledH = wh * cam.scale;
  const padX = Math.min(110, w * 0.24);
  const padY = Math.min(110, h * 0.22);
  const minX = padX - scaledW;
  const maxX = w - padX;
  const minY = padY - scaledH;
  const maxY = h - padY;
  cam.x = minX <= maxX ? clamp(cam.x, minX, maxX) : (w - scaledW) / 2;
  cam.y = minY <= maxY ? clamp(cam.y, minY, maxY) : (h - scaledH) / 2;
}

function fitCamera(exactFit = false) {
  if (!graph) return;
  const { w, h } = getCanvasSize();
  const { ww, wh } = getWorldSize();
  const isMobile = w < 640;
  const sidePad = isMobile ? 16 : 34;
  const topPad = isMobile ? 90 : 66;
  const botPad = isMobile ? 74 : 72;
  const safeW = Math.max(160, w - sidePad * 2);
  const safeH = Math.max(180, h - topPad - botPad);
  const fitScale = Math.min(safeW / ww, safeH / wh);
  const minInit = exactFit ? CAM_MIN_SCALE : (isMobile ? 0.50 : CAM_MIN_SCALE);
  cam.scale = clamp(fitScale, minInit, exactFit ? 1.25 : 1.22);
  cam.x = sidePad + (safeW - ww * cam.scale) / 2;
  cam.y = topPad + (safeH - wh * cam.scale) / 2;
  camDirty = false;
}

function zoomAt(sx, sy, nextScale) {
  const clamped = clamp(nextScale, CAM_MIN_SCALE, CAM_MAX_SCALE);
  if (Math.abs(clamped - cam.scale) < 1e-4) return;
  const wp = screenToWorld(sx, sy);
  cam.scale = clamped;
  cam.x = sx - wp.x * cam.scale;
  cam.y = sy - wp.y * cam.scale;
  camDirty = true;
  clampCamera();
}

function canShowToggleUI() {
  return mode !== 'puzzle' || (PUZZLE_LEVELS[puzzleIdx]?.toggleBudget || 0) > 0;
}

function spawnRipple(x, y, r, color) {
  ripples.push({ x, y, r: r * 0.85, maxR: r * 2.55, t: 0, dur: 760, color });
}

function spawnBurst(x, y, color, count = 11, shard = false) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = (shard ? 76 : 52) + Math.random() * (shard ? 140 : 96);
    particles.push({
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: shard ? 3.5 + Math.random() * 3.5 : 2.2 + Math.random() * 2.6,
      t: 0,
      dur: shard ? 720 + Math.random() * 240 : 650 + Math.random() * 250,
      color,
      shard
    });
  }
}

function spawnPopup(x, y, text, color) {
  popups.push({ x, y, text, color, t: 0, dur: 1350 });
}

function triggerShatterFlash() {
  const f = document.getElementById('shatterFlash');
  f.style.opacity = '1';
  setTimeout(() => { f.style.opacity = '0'; }, 280);
}

function spawnWaveProjectiles(firing, dur) {
  const r = getWorldNodeRadius();
  for (const u of firing) {
    const pu = nodeWorldPos(u);
    const col = graph.types[u] === 'glass' ? palette.error : (graph.types[u] === 'target' ? palette.warning : palette.primary);
    for (const v of adj[u]) {
      const pv = nodeWorldPos(v);
      projectiles.push({ x0: pu.x, y0: pu.y, x1: pv.x, y1: pv.y, t: 0, dur, color: col, isVent: false });
    }
    if (graph.vents[u] > 0) {
      for (const ang of getVentAngles(u, graph.vents[u])) {
        projectiles.push({
          x0: pu.x + Math.cos(ang) * r,
          y0: pu.y + Math.sin(ang) * r,
          x1: pu.x + Math.cos(ang) * (r + 30),
          y1: pu.y + Math.sin(ang) * (r + 30),
          t: 0, dur, color: palette.muted, isVent: true
        });
      }
    }
  }
}

async function resolveWaves(opts = {}) {
  const fast = Boolean(opts.fast);
  const stepDur = fast ? 280 : 570;
  let localWaves = 0;
  let localTopples = 0;
  let localOuterTopples = 0;
  let glassHit = false;
  const maxWaves = mode === 'sandbox' ? 120 : 60;
  const r = getWorldNodeRadius();

  while (localWaves < maxWaves) {
    const firing = [];
    for (let i = 0; i < graph.n; i++) if (chips[i] >= deg[i]) firing.push(i);
    if (!firing.length) break;

    localWaves++;
    waveCount++;
    localTopples += firing.length;
    for (const u of firing) {
      chips[u] -= deg[u];
      odom[u]++;
      if (odom[u] > maxOdom) maxOdom = odom[u];
      pulses[u] = 1.28;
      sinkTotal += graph.vents[u];
      const pu = nodeWorldPos(u);

      if (graph.types[u] === 'glass') {
        glassHit = true;
        shatterShake = 1.25;
        triggerShatterFlash();
        spawnRipple(pu.x, pu.y, r, palette.error);
        if (!fast) {
          spawnBurst(pu.x, pu.y, palette.error, 20, true);
          spawnPopup(pu.x, pu.y - r, '💥 爆站!', palette.error);
        }
      } else if (graph.types[u] === 'target') {
        spawnRipple(pu.x, pu.y, r, palette.warning);
        if (!fast) {
          spawnBurst(pu.x, pu.y, odom[u] === 1 ? palette.warning : palette.success, 12, false);
          spawnPopup(pu.x, pu.y - r, odom[u] === 1 ? '⚡ 復電!' : `×${odom[u]} 湧浪!`, odom[u] === 1 ? palette.warning : palette.success);
        }
      } else {
        spawnRipple(pu.x, pu.y, r, palette.primary);
        if (!fast) {
          spawnBurst(pu.x, pu.y, palette.primary, 9, false);
          if (odom[u] >= 2) spawnPopup(pu.x, pu.y - r, `×${odom[u]} 迴流!`, palette.primary);
          else if (localWaves >= 2) spawnPopup(pu.x, pu.y - r, '跳電!', palette.primary);
        }
      }
      if (u !== 0) localOuterTopples++;
    }

    if (!opts.silent) {
      if (glassHit && mode !== 'sandbox') playShatterSound();
      else playWaveSound(localWaves - 1, firing.length);
    }
    spawnWaveProjectiles(firing, stepDur);
    updateAllUI();
    ensureAnimLoop();
    await wait(stepDur);

    for (const u of firing) {
      for (const v of adj[u]) {
        chips[v]++;
        pulses[v] = Math.max(pulses[v], 0.72);
      }
    }
    updateAllUI();
    ensureAnimLoop();
    await wait(fast ? 80 : 180);
    if (glassHit && mode !== 'sandbox') break;
  }
  return { waves: localWaves, topples: localTopples, outerTopples: localOuterTopples, glassHit };
}

async function executeAction(act, opts = {}) {
  if (animating) return null;
  animating = true;
  const fast = Boolean(opts.fast);
  const r = getWorldNodeRadius();

  let verb = 'spark';
  if (act.kind === 'toggle') {
    const wasActive = edgeActive[act.idx];
    verb = wasActive ? 'cut' : 'bridge';
    edgeActive[act.idx] = !wasActive;
    recomputeTopology();
    const [u, v] = graph.edges[act.idx];
    const pu = nodeWorldPos(u);
    const pv = nodeWorldPos(v);
    const mx = (pu.x + pv.x) / 2;
    const my = (pu.y + pv.y) / 2;
    pulses[u] = 0.88;
    pulses[v] = 0.88;
    slashes.push({ x: mx, y: my, t: 0, dur: 600, color: verb === 'cut' ? palette.error : palette.success, kind: verb });
    if (!fast) {
      spawnBurst(mx, my, verb === 'cut' ? palette.error : palette.success, 10, verb === 'cut');
      spawnPopup(mx, my - 14, verb === 'cut' ? '拉閘 −1' : '併聯 +1', verb === 'cut' ? palette.error : palette.success);
    }
    if (!opts.silent) {
      if (verb === 'cut') playCutSound();
      else playBridgeSound();
    }
  } else {
    chips[act.idx]++;
    pulses[act.idx] = 1.05;
    const p = nodeWorldPos(act.idx);
    spawnRipple(p.x, p.y, r, palette.primary);
    if (!opts.silent) playDropSound();
  }

  updateAllUI();
  ensureAnimLoop();
  await wait(fast ? 130 : 300);
  const res = await resolveWaves(opts);
  animating = false;
  updateAllUI();
  return { ...res, verb };
}

/* =========================================================
   6. MODE CONTROLLERS
   ========================================================= */
function switchMode(newMode) {
  mode = newMode;
  stopAutoSandbox();
  clearTimeout(duelAiTimer);
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === newMode);
  });
  document.getElementById('stageStrip').classList.toggle('hidden', mode !== 'puzzle');
  document.getElementById('hudPuzzle').classList.toggle('hidden', mode !== 'puzzle');
  document.getElementById('hudDuel').classList.toggle('hidden', mode !== 'duel');
  document.getElementById('hudSandbox').classList.toggle('hidden', mode !== 'sandbox');
  document.getElementById('ctrlPuzzle').classList.toggle('hidden', mode !== 'puzzle');
  document.getElementById('ctrlDuel').classList.toggle('hidden', mode !== 'duel');
  document.getElementById('sbHistBox').classList.toggle('hidden', mode !== 'sandbox');
  document.getElementById('bottomPillWrap').classList.toggle('hidden', mode === 'sandbox');

  if (mode === 'puzzle') loadPuzzle(puzzleIdx);
  else if (mode === 'duel') resetDuel();
  else loadSandbox(sbPreset);
}

function loadPuzzle(idx) {
  puzzleIdx = idx;
  const lv = PUZZLE_LEVELS[idx];
  puzzleTogglesLeft = lv.toggleBudget;
  puzzleSparksLeft = lv.sparkBudget;
  puzzleUndoStack = [];
  puzzleActionHistory = [];
  puzzleEnded = false;
  loadGraphState(lv);
  renderStageStrip();
}

function renderStageStrip() {
  const tBox = document.getElementById('tutorialPills');
  const cBox = document.getElementById('challengePills');
  tBox.innerHTML = '';
  cBox.innerHTML = '';
  let activeBtn = null;
  PUZZLE_LEVELS.forEach((lv, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isCur = i === puzzleIdx;
    const isDone = puzzleSolved.has(i);
    btn.textContent = isDone ? `${lv.code}⚡` : lv.code;
    btn.title = `${lv.code} ${lv.name}`;
    btn.className = `stage-pill mono${isCur ? ' current' : isDone ? ' done' : ''}`;
    btn.addEventListener('click', () => loadPuzzle(i));
    (lv.isTutorial ? tBox : cBox).appendChild(btn);
    if (isCur) activeBtn = btn;
  });
  document.getElementById('progressBadge').textContent = `復電 ${puzzleSolved.size} / ${PUZZLE_LEVELS.length}`;
  if (activeBtn) {
    const scroller = activeBtn.closest('.stage-groups');
    if (scroller && scroller.scrollWidth > scroller.clientWidth) {
      const targetLeft = activeBtn.offsetLeft - scroller.offsetLeft - (scroller.clientWidth - activeBtn.offsetWidth) / 2;
      scroller.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }
}

async function handlePuzzleAction(act) {
  if (animating || puzzleEnded) return;
  if (act.kind === 'toggle') {
    if (puzzleTogglesLeft <= 0) { showHintToast('本任務已無剩餘 ⏻ 閘刀次數！', 1800); return; }
    const leg = isEdgeToggleLegal(act.idx);
    if (!leg.ok) { showHintToast(leg.reason, 2000); return; }
  } else if (puzzleSparksLeft <= 0) {
    showHintToast('本任務 0 備用電力，請點選輸電線閘刀／備用線！', 2000);
    return;
  }

  puzzleUndoStack.push({
    chips: chips.slice(),
    edgeActive: edgeActive.slice(),
    odom: odom.slice(),
    sinkTotal, waveCount, maxOdom,
    togglesLeft: puzzleTogglesLeft,
    sparksLeft: puzzleSparksLeft,
    history: puzzleActionHistory.slice()
  });
  hintTarget = null;
  hintTimer = 0;
  hideHintToast();
  if (act.kind === 'toggle') puzzleTogglesLeft--;
  else puzzleSparksLeft--;
  puzzleActionHistory.push({ kind: act.kind, idx: act.idx });

  const res = await executeAction(act);
  if (!res) return;

  const lv = PUZZLE_LEVELS[puzzleIdx];
  const glassFailed = graph.types.some((t, i) => t === 'glass' && odom[i] > 0);
  const targetsOk = graph.types.every((t, i) => t !== 'target' || odom[i] >= 1);

  if (glassFailed) {
    puzzleEnded = true;
    showResultDock({
      icon: '💥', iconColor: palette.error,
      title: '變電所過載跳脫！', sub: '紅色六角變電所一旦滿載就會爆站（可拖曳檢視最終電網）。',
      stats: [`${waveCount} 波湧浪`, `${odom.reduce((a, b) => a + b, 0)} 次跳電`],
      insight: '試試先合上備用線路擴容護站，或拉閘隔離衝擊迴路。',
      actions: [
        { label: '↩ 復原上一步', action: undoPuzzle },
        { label: '↻ 重新調度', action: () => loadPuzzle(puzzleIdx), primary: true }
      ]
    });
  } else if (targetsOk) {
    puzzleEnded = true;
    puzzleSolved.add(puzzleIdx);
    store.set('solved', [...puzzleSolved]);
    playWinSound();
    renderStageStrip();
    const hasNext = puzzleIdx < PUZZLE_LEVELS.length - 1;
    showResultDock({
      icon: '⚡', iconColor: palette.warning,
      title: lv.isTutorial ? `教學完成 · ${lv.name}` : 'GRID RESTORED!',
      sub: `${lv.code} · ${lv.name} (${lv.en})`,
      stats: [`${waveCount} 波湧浪`, `${odom.reduce((a, b) => a + b, 0)} 次跳電`, `最大 u=${maxOdom}`],
      insight: lv.insight,
      actions: [
        { label: '重玩本關', action: () => loadPuzzle(puzzleIdx) },
        ...(hasNext ? [{ label: puzzleIdx === 4 ? '進入任務 06 →' : '下一任務 →', action: () => loadPuzzle(puzzleIdx + 1), primary: true }] : [])
      ]
    });
  } else if (puzzleTogglesLeft === 0 && puzzleSparksLeft === 0) {
    puzzleEnded = true;
    showResultDock({
      icon: '⏻', iconColor: palette.warning,
      title: '調度指令耗盡', sub: '尚有核心區未達滿載復電。',
      stats: [`${waveCount} 波`, `${odom.reduce((a, b) => a + b, 0)} 跳電`],
      insight: lv.insight,
      actions: [
        { label: '↩ 復原上一步', action: undoPuzzle },
        { label: '↻ 重新調度', action: () => loadPuzzle(puzzleIdx), primary: true }
      ]
    });
  }
  updateAllUI();
}

function undoPuzzle() {
  if (animating || !puzzleUndoStack.length) return;
  const s = puzzleUndoStack.pop();
  chips = s.chips;
  edgeActive = s.edgeActive;
  recomputeTopology();
  odom = s.odom;
  sinkTotal = s.sinkTotal;
  waveCount = s.waveCount;
  maxOdom = s.maxOdom;
  puzzleTogglesLeft = s.togglesLeft;
  puzzleSparksLeft = s.sparksLeft;
  puzzleActionHistory = s.history;
  puzzleEnded = false;
  hintTarget = null;
  hintTimer = 0;
  hideResultDock();
  hideHintToast();
  updateAllUI();
  ensureAnimLoop();
}

function triggerSmartHint() {
  if (puzzleEnded) return;
  const lv = PUZZLE_LEVELS[puzzleIdx];
  const k = puzzleActionHistory.length;
  const matchSol = lv.validSolutions.find(sol => {
    if (k >= sol.length) return false;
    for (let i = 0; i < k; i++) {
      if (puzzleActionHistory[i].kind !== sol[i].kind || puzzleActionHistory[i].idx !== sol[i].idx) return false;
    }
    return true;
  });
  if (!matchSol) {
    hintTarget = null;
    showHintToast('已偏離正解路徑，請點「復原」或「重置」。', 3000);
    return;
  }
  const next = matchSol[k];
  hintTarget = next;
  hintTimer = 3800;
  if (next.kind === 'toggle') {
    const [u, v] = lv.edges[next.idx];
    showHintToast(`調度建議：${edgeActive[next.idx] ? '拉開閘刀' : '合上備用線'} (${u}–${v})`, 3800);
  } else {
    showHintToast(`調度建議：向中繼站 #${next.idx} 送電 ⚡`, 3800);
  }
  ensureAnimLoop();
}

// --- DUEL ---
function resetDuel() {
  clearTimeout(duelAiTimer);
  duelTurn = 'player';
  duelPlayerScore = 0;
  duelAiScore = 0;
  duelLockedEdge = -1;
  duelOver = false;
  duelLog = '我方先手！點中繼站送電 ⚡，或點輸電線拉閘／併聯（先 8 分勝，禁爆主變）。';
  loadGraphState(createDuelGraph());
}

async function handleDuelAction(act) {
  if (animating || duelOver || duelTurn !== 'player') return;
  if (act.kind === 'toggle') {
    if (act.idx === duelLockedEdge) { showHintToast('此線剛操作過，鎖閘冷卻中（1 回合）。', 2200); return; }
    const leg = isEdgeToggleLegal(act.idx);
    if (!leg.ok) { showHintToast(leg.reason, 2000); return; }
  }
  const res = await executeAction(act);
  if (!res) return;
  duelLockedEdge = act.kind === 'toggle' ? act.idx : -1;
  const eLabel = act.kind === 'toggle' ? `(${graph.edges[act.idx][0]}–${graph.edges[act.idx][1]})` : '';
  if (res.glassHit) {
    duelOver = true;
    showResultDock({
      icon: '💥', iconColor: palette.error, title: '主變過載 · 我方落敗',
      sub: '中央主變電所在我方回合跳脫爆站。',
      stats: [`我方 ${duelPlayerScore}`, `AI ${duelAiScore}`],
      insight: '善用「拉閘壓縮」逼迫對手踏入無解死局，或在危機時「併聯擴容」續命！',
      actions: [{ label: '↻ 再戰一局', action: resetDuel, primary: true }]
    });
    updateAllUI();
    return;
  }

  duelPlayerScore += res.outerTopples;
  duelLog = act.kind === 'toggle'
    ? `我方${res.verb === 'cut' ? '拉閘' : '併聯'} ${eLabel}${res.outerTopples ? `，觸發 ${res.outerTopples} 次跳電 (+${res.outerTopples} 分)` : `（主變 ${chips[0]}/${deg[0]}）`}`
    : `我方對 #${act.idx} 送電${res.outerTopples ? `，+${res.outerTopples} 分` : `，蓄能（主變 ${chips[0]}/${deg[0]}）`}`;

  if (duelPlayerScore >= DUEL_WIN_SCORE) {
    duelOver = true;
    playWinSound();
    showResultDock({
      icon: '⚡', iconColor: palette.warning, title: 'VICTORY · 調度獲勝！',
      sub: '我方率先安全達成 8 分調度配額！',
      stats: [`我方 ${duelPlayerScore}`, `AI ${duelAiScore}`],
      insight: '完美的負載平衡與拓撲控場！',
      actions: [{ label: '↻ 再戰一局', action: resetDuel, primary: true }]
    });
    updateAllUI();
    return;
  }
  duelTurn = 'ai';
  updateAllUI();
  duelAiTimer = setTimeout(runAiTurn, 520);
}

function pickAiDuelMove() {
  const myMoves = listDuelLegalActions(edgeActive, duelLockedEdge);
  const safeMoves = [];
  for (const m of myMoves) {
    const r1 = simDuelAction(chips, edgeActive, m);
    if (r1.invalid || r1.melted) continue;
    if (duelAiScore + r1.gain >= DUEL_WIN_SCORE) return m;
    const nextKo = m.kind === 'toggle' ? m.idx : -1;
    const replies = listDuelLegalActions(r1.active, nextKo);
    let playerSafeCount = 0;
    let bestPlayerThreat = -999;
    for (const rp of replies) {
      const r2 = simDuelAction(r1.chips, r1.active, rp);
      if (r2.invalid || r2.melted) continue;
      playerSafeCount++;
      const threat = duelPlayerScore + r2.gain >= DUEL_WIN_SCORE ? 100 : r2.gain * 3.2;
      if (threat > bestPlayerThreat) bestPlayerThreat = threat;
    }
    if (playerSafeCount === 0) return m;
    let score = r1.gain * 3.2 - bestPlayerThreat + (playerSafeCount <= 3 ? 5 : 0) + Math.random() * 0.5;
    if (r1.chips[0] === r1.deg[0] - 1) score += 1.5;
    if (m.kind === 'toggle' && r1.gain === 0 && bestPlayerThreat > 0) score -= 0.4;
    safeMoves.push({ m, score });
  }
  if (!safeMoves.length) return myMoves[0] || { kind: 'spark', idx: 0 };
  safeMoves.sort((a, b) => b.score - a.score);
  return safeMoves[0].m;
}

async function runAiTurn() {
  if (mode !== 'duel' || duelOver || duelTurn !== 'ai') return;
  const m = pickAiDuelMove();
  const res = await executeAction(m);
  if (!res) return;
  duelLockedEdge = m.kind === 'toggle' ? m.idx : -1;
  const eLabel = m.kind === 'toggle' ? `(${graph.edges[m.idx][0]}–${graph.edges[m.idx][1]})` : '';
  if (res.glassHit) {
    duelOver = true;
    playWinSound();
    showResultDock({
      icon: '⚡', iconColor: palette.warning, title: 'VICTORY · AI 主變爆站',
      sub: '我方迫著成功讓 AI 無路可退！',
      stats: [`我方 ${duelPlayerScore}`, `AI ${duelAiScore}`],
      insight: '標準的迫著勝利：壓縮對手剩餘安全負載直至系統崩潰。',
      actions: [{ label: '↻ 再戰一局', action: resetDuel, primary: true }]
    });
    updateAllUI();
    return;
  }

  duelAiScore += res.outerTopples;
  duelLog = m.kind === 'toggle'
    ? `AI ${res.verb === 'cut' ? '拉閘' : '併聯'} ${eLabel}${res.outerTopples ? `，+${res.outerTopples} 分` : `（主變 ${chips[0]}/${deg[0]}）`}`
    : `AI 對 #${m.idx} 送電${res.outerTopples ? `，+${res.outerTopples} 分` : `，蓄能（主變 ${chips[0]}/${deg[0]}）`}`;

  if (duelAiScore >= DUEL_WIN_SCORE) {
    duelOver = true;
    playShatterSound();
    showResultDock({
      icon: '✕', iconColor: palette.error, title: 'AI 率先達標',
      sub: '對方搶先完成 8 分調度配額。',
      stats: [`我方 ${duelPlayerScore}`, `AI ${duelAiScore}`],
      insight: '搶分時多留意主變電所 LED 餘格與可拉閘刀，能有效反制 AI。',
      actions: [{ label: '↻ 再戰一局', action: resetDuel, primary: true }]
    });
    updateAllUI();
    return;
  }
  duelTurn = 'player';
  updateAllUI();
}

// --- SANDBOX ---
function loadSandbox(preset) {
  sbPreset = preset;
  sbDropsCount = 0;
  sbLastAv = 0;
  sbMaxAv = 0;
  sbAvEvents = 0;
  sbBins = [0, 0, 0, 0, 0];
  loadGraphState(preset === 'grid' ? createGridSandbox() : createWheelSandbox());
}

function recordAvalanche(topples) {
  sbDropsCount++;
  sbLastAv = topples;
  if (topples > sbMaxAv) sbMaxAv = topples;
  if (topples > 0) {
    sbAvEvents++;
    if (topples === 1) sbBins[0]++;
    else if (topples <= 3) sbBins[1]++;
    else if (topples <= 7) sbBins[2]++;
    else if (topples <= 15) sbBins[3]++;
    else sbBins[4]++;
  }
}

async function handleSandboxAction(act, fast = false) {
  if (animating) return;
  if (act.kind === 'toggle') {
    const leg = isEdgeToggleLegal(act.idx);
    if (!leg.ok) { showHintToast(leg.reason, 1800); return; }
  }
  const res = await executeAction(act, { fast, silent: fast });
  if (res && (act.kind === 'spark' || res.topples > 0)) {
    recordAvalanche(res.topples);
    updateAllUI();
  }
}

async function drop10Random() {
  if (animating || mode !== 'sandbox') return;
  for (let k = 0; k < 10; k++) {
    if (mode !== 'sandbox') break;
    await handleSandboxAction({ kind: 'spark', idx: Math.floor(Math.random() * graph.n) }, true);
  }
}

function toggleAutoSandbox() {
  if (sbAuto) stopAutoSandbox();
  else {
    sbAuto = true;
    updateAllUI();
    const tick = async () => {
      if (!sbAuto || mode !== 'sandbox') return;
      if (!animating) await handleSandboxAction({ kind: 'spark', idx: Math.floor(Math.random() * graph.n) }, true);
      sbAutoTimer = setTimeout(tick, 180);
    };
    tick();
  }
}

function stopAutoSandbox() {
  sbAuto = false;
  clearTimeout(sbAutoTimer);
}

/* =========================================================
   7. MODALS, TOASTS & UI SYNC
   ========================================================= */
function showHintToast(text, dur = 2600) {
  clearTimeout(hintToastTimer);
  document.getElementById('hintToastText').textContent = text;
  document.getElementById('hintToast').classList.remove('hidden');
  hintToastTimer = setTimeout(hideHintToast, dur);
}

function hideHintToast() {
  document.getElementById('hintToast').classList.add('hidden');
}

function showResultDock({ icon, iconColor, title, sub, stats, insight, actions }) {
  document.getElementById('dockIcon').textContent = icon;
  document.getElementById('dockIcon').style.color = iconColor;
  document.getElementById('dockTitle').textContent = title;
  document.getElementById('dockSub').textContent = sub;
  document.getElementById('dockStats').innerHTML = (stats || []).map(s => `<span class="stat-chip">${s}</span>`).join('');
  document.getElementById('dockInsight').textContent = insight || '';
  const actEl = document.getElementById('dockActions');
  actEl.innerHTML = '';
  for (const a of actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = a.label;
    b.className = `modal-btn${a.primary ? ' primary' : ''}`;
    b.addEventListener('click', a.action);
    actEl.appendChild(b);
  }
  resultDockVisible = true;
  document.getElementById('resultDock').classList.remove('hidden');
  document.getElementById('bottomPillWrap').classList.add('hidden');
}

function hideResultDock() {
  resultDockVisible = false;
  document.getElementById('resultDock').classList.add('hidden');
  document.getElementById('bottomPillWrap').classList.toggle('hidden', mode === 'sandbox');
}

function updateAllUI() {
  if (!graph) return;
  if (mode === 'puzzle') {
    const lv = PUZZLE_LEVELS[puzzleIdx];
    const tag = document.getElementById('hudStageTag');
    tag.textContent = `${lv.isTutorial ? '教學' : '任務'} ${lv.code}`;
    tag.style.background = lv.isTutorial ? palette.success : palette.primary;
    tag.style.color = palette.card;
    document.getElementById('hudStageName').textContent = lv.name;

    const chipToggle = document.getElementById('chipToggle');
    chipToggle.classList.toggle('hidden', lv.toggleBudget === 0);
    document.getElementById('hudToggleVal').textContent = `${puzzleTogglesLeft}/${lv.toggleBudget}`;
    chipToggle.style.opacity = puzzleTogglesLeft > 0 ? '1' : '0.42';
    chipToggle.style.borderColor = puzzleTogglesLeft > 0 ? palette.success : palette.border;

    const chipSpark = document.getElementById('chipSpark');
    document.getElementById('hudSparkVal').textContent = `${puzzleSparksLeft}/${lv.sparkBudget}`;
    chipSpark.style.opacity = lv.sparkBudget === 0 ? '0.42' : (puzzleSparksLeft > 0 ? '1' : '0.42');
    chipSpark.style.borderColor = puzzleSparksLeft > 0 ? palette.warning : palette.border;

    document.getElementById('hudTargets').innerHTML = graph.types.map((t, i) => t !== 'target' ? '' :
      `<span style="color:${odom[i] >= 1 ? palette.warning : palette.muted}; font-size:13px" title="核心區 #${i}">${odom[i] >= 1 ? '⚡' : '◇'}</span>`
    ).join('');
    document.getElementById('undoBtn').disabled = animating || puzzleUndoStack.length === 0;
    document.getElementById('bottomPill').textContent = getHoverText() || lv.goal;
    if (!resultDockVisible) document.getElementById('bottomPillWrap').classList.remove('hidden');
  } else if (mode === 'duel') {
    document.getElementById('duelPlayerScore').textContent = duelPlayerScore;
    document.getElementById('duelAiScore').textContent = duelAiScore;
    document.getElementById('duelCoreText').textContent = `${chips[0]}/${deg[0]}`;

    const ledBox = document.getElementById('duelCoreLeds');
    const total = Math.max(1, deg[0]);
    const fillCol = chips[0] >= total - 1 ? palette.error : chips[0] >= total - 2 ? palette.warning : palette.success;
    let html = '';
    for (let k = 0; k < total; k++) {
      const lit = k < chips[0];
      html += `<span style="display:inline-block;width:8px;height:12px;border-radius:2px;background:${lit ? fillCol : palette.slot};border:1px solid ${lit ? fillCol : palette.border}"></span>`;
    }
    ledBox.innerHTML = html;

    const tb = document.getElementById('duelTurnBadge');
    tb.textContent = duelOver ? '對局結束' : duelTurn === 'player' ? '我方調度' : 'AI 調度中…';
    tb.style.background = duelOver ? palette.muted : duelTurn === 'player' ? palette.primary : palette.warning;
    tb.style.color = palette.card;
    const kb = document.getElementById('duelKoBadge');
    if (duelLockedEdge >= 0) {
      kb.classList.remove('hidden');
      kb.textContent = `鎖閘 (${graph.edges[duelLockedEdge][0]}–${graph.edges[duelLockedEdge][1]})`;
    } else kb.classList.add('hidden');
    document.getElementById('bottomPill').textContent = getHoverText() || duelLog;
  } else {
    document.getElementById('sbGridBtn').style.background = sbPreset === 'grid' ? palette.primary : '';
    document.getElementById('sbGridBtn').style.color = sbPreset === 'grid' ? palette.card : '';
    document.getElementById('sbWheelBtn').style.background = sbPreset === 'wheel' ? palette.primary : '';
    document.getElementById('sbWheelBtn').style.color = sbPreset === 'wheel' ? palette.card : '';
    document.getElementById('sbAutoBtn').textContent = sbAuto ? '停止' : '自動';
    document.getElementById('sbAutoBtn').style.background = sbAuto ? palette.warning : '';
    document.getElementById('sbAutoBtn').style.color = sbAuto ? palette.card : '';
    document.getElementById('sbHeatmapBtn').style.background = sbHeatmap ? palette.primary : '';
    document.getElementById('sbHeatmapBtn').style.color = sbHeatmap ? palette.card : '';
    document.getElementById('sbStatsLine').textContent = `浪${sbDropsCount} · 大${sbMaxAv}`;
    const maxBin = Math.max(1, ...sbBins);
    document.getElementById('sbHist').innerHTML = sbBins.map((v, i) => {
      const hPct = Math.round((v / maxBin) * 100);
      const col = i >= 3 ? palette.error : i === 2 ? palette.warning : palette.primary;
      return `<div class="sb-hist-bar-slot"><div class="sb-hist-bar" style="height:${Math.max(v ? 10 : 3, hPct)}%; background:${col}; opacity:${v ? 0.92 : 0.2}"></div></div>`;
    }).join('');
  }

  document.getElementById('hoverBadge').textContent = getHoverText() || (mode === 'puzzle' ? PUZZLE_LEVELS[puzzleIdx].spaceLabel : '');

  document.getElementById('mathDrawer').classList.toggle('hidden', !xray);
  if (xray) {
    const actE = edgeActive.filter(Boolean).length;
    const sumU = odom.reduce((a, b) => a + b, 0);
    const crit = chips.filter((c, i) => c === deg[i] - 1).length;
    document.getElementById('mathTotals').textContent = `E=${actE}/${graph.edges.length} · Σu=${sumU}`;
    document.getElementById('mathCritBadge').textContent = `臨界率 ${Math.round((crit / graph.n) * 100)}% (${crit}/${graph.n})`;
    document.getElementById('mathVecC').textContent = `[${chips.join(', ')}]`;
    document.getElementById('mathVecD').textContent = `[${deg.join(', ')}]`;
    document.getElementById('mathVecU').textContent = `[${odom.join(', ')}]`;
    document.getElementById('mathSink').textContent = `${sinkTotal} 次`;
  }
}

function getHoverText() {
  if (hoverNode >= 0 && hoverNode < graph.n) {
    const name = graph.types[hoverNode] === 'target' ? '核心區' : graph.types[hoverNode] === 'glass' ? '變電所' : '中繼站';
    if (mode === 'puzzle' && puzzleSparksLeft === 0) return `${name} #${hoverNode} (${chips[hoverNode]}/${deg[hoverNode]}) · 本任務 0 備用電力`;
    const fire = chips[hoverNode] + 1 >= deg[hoverNode];
    return `${name} #${hoverNode} · ${chips[hoverNode]}/${deg[hoverNode]} → +1${fire ? (graph.types[hoverNode] === 'glass' ? ' ⚠ 爆站!' : ' ⚡ 湧浪!') : ''}`;
  }
  if (hoverEdge >= 0 && hoverEdge < graph.edges.length && canShowToggleUI()) {
    const [u, v] = graph.edges[hoverEdge];
    if (mode === 'duel' && hoverEdge === duelLockedEdge) return `線路 (${u}–${v}) · 鎖閘冷卻`;
    const leg = isEdgeToggleLegal(hoverEdge);
    if (!leg.ok) return `線路 (${u}–${v}) · ${leg.reason}`;
    if (edgeActive[hoverEdge]) {
      const uF = chips[u] >= deg[u] - 1;
      const vF = chips[v] >= deg[v] - 1;
      const warn = (uF && graph.types[u] === 'glass') || (vF && graph.types[v] === 'glass') ? ' ⚠ 爆站!' : (uF || vF ? ' ⚡ 湧浪!' : '');
      return `⏻ 拉閘 (${u}–${v}) · 兩端 −1 乘載${warn}`;
    }
    return `＋ 併聯 (${u}–${v}) · 兩端 +1 乘載`;
  }
  return '';
}

/* =========================================================
   8. ON-CANVAS TUTORIAL CALLOUTS (01–04)
   ========================================================= */
function getTutorialCallouts() {
  if (mode !== 'puzzle' || puzzleEnded || animating) return [];
  const lv = PUZZLE_LEVELS[puzzleIdx];
  if (!lv.isTutorial) return [];
  const step = puzzleActionHistory.length;
  if (lv.id === 1 && step === 0) {
    return [
      { kind: 'node', idx: 0, text: '點此送電 ⚡ 讓金色核心區復電！', dy: -1, color: palette.warning }
    ];
  }
  if (lv.id === 2 && step === 0) {
    return [
      { kind: 'node', idx: 0, text: '點此送電 ⚡ 觸發往復突波', dy: -1, color: palette.primary },
      { kind: 'node', idx: 2, text: '停電核心 2/4（充飽即復電）', dy: 1, color: palette.warning }
    ];
  }
  if (lv.id === 3 && step === 0) {
    return [
      { kind: 'edge', idx: 2, text: '點此拉開閘刀（乘載 −1）', dy: -1, color: palette.error },
      { kind: 'node', idx: 1, text: '3/4 → 3/3 瞬間卸載湧浪！', dy: -1, color: palette.warning }
    ];
  }
  if (lv.id === 4) {
    if (step === 0) {
      return [
        { kind: 'edge', idx: 2, text: '① 先合閘併聯（擴容 +1 護站）', dy: -1, color: palette.success },
        { kind: 'node', idx: 2, text: '危急變電所 1/2（滿載即爆！）', dy: 1, color: palette.error }
      ];
    }
    if (step === 1 && edgeActive[2]) {
      return [{ kind: 'node', idx: 0, text: '② 已併聯防爆！點此送電 ⚡', dy: -1, color: palette.primary }];
    }
  }
  return [];
}

function drawCallouts(worldPositions, rWorld, w, h) {
  const list = getTutorialCallouts();
  if (!list.length) return;
  ctx.save();
  for (const c of list) {
    let sp;
    let anchorOffset = rWorld * cam.scale + 11;
    if (c.kind === 'node') {
      sp = worldToScreen(worldPositions[c.idx].x, worldPositions[c.idx].y);
    } else {
      const [u, v] = graph.edges[c.idx];
      sp = worldToScreen(
        (worldPositions[u].x + worldPositions[v].x) / 2,
        (worldPositions[u].y + worldPositions[v].y) / 2
      );
      anchorOffset = 15 * cam.scale;
    }
    const ax = sp.x;
    const ay = sp.y;
    ctx.font = '700 12px system-ui, -apple-system, sans-serif';
    const tw = ctx.measureText(c.text).width;
    const bw = Math.min(w - 20, tw + 18);
    const bh = 26;
    const byCenter = ay + c.dy * (anchorOffset + 26);
    const bx = Math.max(10, Math.min(w - bw - 10, ax - bw / 2));
    const by = Math.max(w < 640 ? 88 : 66, Math.min(h - bh - 62, byCenter - bh / 2));

    ctx.beginPath();
    ctx.moveTo(ax, ay + c.dy * anchorOffset);
    ctx.lineTo(Math.max(bx + 12, Math.min(bx + bw - 12, ax)), c.dy < 0 ? by + bh : by);
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = palette.card;
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 2;
    roundRect(ctx, bx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.fgText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.text, bx + bw / 2, by + bh / 2 + 0.5);
  }
  ctx.restore();
}

/* =========================================================
   9. ELECTRICAL DRAFTING CANVAS RENDERER (NO NEEDLES!)
   ========================================================= */
function getVentAngles(u, count) {
  const ux = graph.pos[u][0];
  const uy = graph.pos[u][1];
  let sx = 0;
  let sy = 0;
  for (const v of adj[u]) {
    const dx = graph.pos[v][0] - ux;
    const dy = graph.pos[v][1] - uy;
    const len = Math.hypot(dx, dy) || 1;
    sx += dx / len;
    sy += dy / len;
  }
  const baseAng = Math.hypot(sx, sy) > 0.05 ? Math.atan2(-sy, -sx) : Math.atan2(uy - 0.5, ux - 0.5);
  if (count === 1) return [baseAng];
  const spread = Math.min(0.68, 0.42 + count * 0.08);
  return Array.from({ length: count }, (_, i) => baseAng + (i - (count - 1) / 2) * spread);
}

function drawHex(cx, cy, r) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 6 + (k * Math.PI) / 3;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawDiamond(cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

function heatColor(u) {
  if (maxOdom === 0 || u === 0) return palette.card;
  const t = Math.min(1, u / maxOdom);
  if (t < 0.35) return palette.isLight ? 'rgba(2,132,199,0.22)' : 'rgba(56,189,248,0.30)';
  if (t < 0.7) return palette.isLight ? 'rgba(217,119,6,0.28)' : 'rgba(245,158,11,0.38)';
  return palette.isLight ? 'rgba(220,38,38,0.34)' : 'rgba(239,68,68,0.44)';
}

function drawGroundSymbol(x, y, ang) {
  const nx = -Math.sin(ang);
  const ny = Math.cos(ang);
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const widths = [7, 4.5, 2];
  ctx.beginPath();
  widths.forEach((hw, i) => {
    const off = i * 3.5;
    const cx = x + dx * off;
    const cy = y + dy * off;
    ctx.moveTo(cx - nx * hw, cy - ny * hw);
    ctx.lineTo(cx + nx * hw, cy + ny * hw);
  });
  ctx.stroke();
}

function draw(now = performance.now()) {
  if (!graph) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const { w, h } = getCanvasSize();
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  ctx.lineWidth = 1;
  ctx.strokeStyle = palette.gridMinor;
  ctx.beginPath();
  for (let x = 20; x < w; x += 20) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 20; y < h; y += 20) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();
  ctx.strokeStyle = palette.gridMajor;
  ctx.beginPath();
  for (let x = 80; x < w; x += 80) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 80; y < h; y += 80) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, Math.max(w, h) * 0.56);
  grad.addColorStop(0, palette.spotlightInner);
  grad.addColorStop(1, palette.spotlightOuter);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (shatterShake > 0.01) {
    const mag = shatterShake * 8;
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }
  ctx.translate(cam.x, cam.y);
  ctx.scale(cam.scale, cam.scale);

  const rBase = getWorldNodeRadius();
  const positions = Array.from({ length: graph.n }, (_, i) => nodeWorldPos(i));
  const breath = 0.5 + 0.5 * Math.sin(now * 0.0065);
  const showToggleUI = canShowToggleUI();
  const canToggleNow = showToggleUI && ((mode !== 'puzzle') || puzzleTogglesLeft > 0);

  // 1. Ground (⏚) dashed stubs in world space
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = palette.ground;
  for (let i = 0; i < graph.n; i++) {
    if (graph.vents[i] <= 0) continue;
    const p = positions[i];
    const stubLen = graph.isGrid ? rBase + 13 : rBase + 22;
    for (const a of getVentAngles(i, graph.vents[i])) {
      const x1 = p.x + Math.cos(a) * (rBase + 5);
      const y1 = p.y + Math.sin(a) * (rBase + 5);
      const x2 = p.x + Math.cos(a) * stubLen;
      const y2 = p.y + Math.sin(a) * stubLen;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      drawGroundSymbol(x2, y2, a);
    }
  }

  // 2. High-Voltage Transmission Lines + Rectangular Breaker Switches
  for (let e = 0; e < graph.edges.length; e++) {
    const [u, v] = graph.edges[e];
    const pu = positions[u];
    const pv = positions[v];
    const isAct = edgeActive[e];
    const isHover = hoverEdge === e && !animating;
    const isLocked = mode === 'duel' && e === duelLockedEdge;
    const isHintEdge = hintTarget && hintTarget.kind === 'toggle' && hintTarget.idx === e && hintTimer > 0;
    const isNodeAdj = hoverNode === u || hoverNode === v;

    if (isHintEdge) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pu.x, pu.y);
      ctx.lineTo(pv.x, pv.y);
      ctx.strokeStyle = palette.success;
      ctx.lineWidth = 11 + breath * 5;
      ctx.globalAlpha = 0.28 + breath * 0.16;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pu.x, pu.y);
    ctx.lineTo(pv.x, pv.y);
    if (isAct) {
      ctx.strokeStyle = isLocked ? palette.warning : (isHover ? palette.error : (isHintEdge ? palette.success : (isNodeAdj ? palette.primary : palette.wireActive)));
      ctx.lineWidth = isHover || isHintEdge ? 4.4 : (isNodeAdj ? 3.4 : 2.9);
    } else {
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -ambientPhase * 18;
      ctx.strokeStyle = isLocked ? palette.warning : (isHover || isHintEdge ? palette.success : palette.wireStandby);
      ctx.lineWidth = isHover || isHintEdge ? 3.6 : 2.5;
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    if (isAct && !graph.isGrid && (chips[u] >= deg[u] - 1 || chips[v] >= deg[v] - 1)) {
      const t = ((ambientPhase * 0.5) + e * 0.23) % 1;
      const dir = chips[u] >= deg[u] - 1 ? t : 1 - t;
      const px = pu.x + (pv.x - pu.x) * dir;
      const py = pu.y + (pv.y - pu.y) * dir;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = (chips[u] >= deg[u] - 1 && graph.types[u] === 'glass') || (chips[v] >= deg[v] - 1 && graph.types[v] === 'glass') ? palette.error : palette.warning;
      ctx.globalAlpha = 0.68;
      ctx.fill();
      ctx.restore();
    }

    if (showToggleUI && (!graph.isGrid || isHover || isLocked || !isAct)) {
      const mx = (pu.x + pv.x) / 2;
      const my = (pu.y + pv.y) / 2;
      const leg = isEdgeToggleLegal(e);
      const showPill = isHover || isLocked || isHintEdge || !isAct || (canToggleNow && mode !== 'sandbox');
      if (showPill) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (isLocked) {
          roundRect(ctx, mx - 11, my - 10, 22, 20, 5);
          ctx.fillStyle = palette.card;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = palette.warning;
          ctx.stroke();
          ctx.fillStyle = palette.warning;
          ctx.font = '700 10px sans-serif';
          ctx.fillText('鎖', mx, my + 0.5);
        } else if (!isAct) {
          ctx.beginPath();
          ctx.arc(mx, my, isHover || isHintEdge ? 12 : 10, 0, Math.PI * 2);
          ctx.fillStyle = palette.card;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = palette.success;
          ctx.stroke();
          ctx.fillStyle = palette.success;
          ctx.font = '800 14px ui-monospace, monospace';
          ctx.fillText('+', mx, my + 0.5);
        } else {
          const hw = isHover || isHintEdge ? 12 : 9;
          const hh = isHover || isHintEdge ? 10 : 7;
          roundRect(ctx, mx - hw, my - hh, hw * 2, hh * 2, 4);
          ctx.fillStyle = palette.card;
          ctx.fill();
          ctx.lineWidth = isHover || isHintEdge ? 2.2 : 1.5;
          ctx.strokeStyle = isHover ? (leg.ok ? palette.error : palette.muted) : (isHintEdge ? palette.success : palette.wireActive);
          ctx.stroke();
          if (isHover || isHintEdge) {
            ctx.fillStyle = leg.ok ? (isHintEdge ? palette.success : palette.error) : palette.muted;
            ctx.font = '800 12px ui-monospace, monospace';
            ctx.fillText(leg.ok ? '×' : '!', mx, my + 0.5);
          } else {
            ctx.beginPath();
            ctx.moveTo(mx - 4, my);
            ctx.lineTo(mx + 4, my);
            ctx.strokeStyle = palette.primary;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }
  }

  // 3. Ripples
  for (const rp of ripples) {
    const p = rp.t / rp.dur;
    ctx.save();
    ctx.globalAlpha = Math.max(0, (1 - p) * 0.7);
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r + (rp.maxR - rp.r) * (1 - Math.pow(1 - p, 2)), 0, Math.PI * 2);
    ctx.strokeStyle = rp.color;
    ctx.lineWidth = 3 * (1 - p) + 1;
    ctx.stroke();
    ctx.restore();
  }

  // 4. Breaker Arc / Link Flash
  for (const sl of slashes) {
    const p = sl.t / sl.dur;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.strokeStyle = sl.color;
    ctx.lineWidth = 3.2;
    const s = 10 + p * 20;
    if (sl.kind === 'cut') {
      ctx.beginPath();
      ctx.moveTo(sl.x - s, sl.y - s);
      ctx.lineTo(sl.x + s, sl.y + s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sl.x + s, sl.y - s);
      ctx.lineTo(sl.x - s, sl.y + s);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(sl.x, sl.y, s, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Electric Surge Projectiles
  for (const pr of projectiles) {
    const p = Math.min(1, pr.t / pr.dur);
    const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const ptPrev = Math.max(0, p - 0.16);
    const easePrev = ptPrev < 0.5 ? 2 * ptPrev * ptPrev : 1 - Math.pow(-2 * ptPrev + 2, 2) / 2;
    const px = pr.x0 + (pr.x1 - pr.x0) * ease;
    const py = pr.y0 + (pr.y1 - pr.y0) * ease;
    const tx = pr.x0 + (pr.x1 - pr.x0) * easePrev;
    const ty = pr.y0 + (pr.y1 - pr.y0) * easePrev;

    ctx.save();
    ctx.globalAlpha = pr.isVent ? Math.max(0, 1 - p) : 1;
    if (!pr.isVent) {
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(px, py);
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.45;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(px, py, pr.isVent ? 3.8 : 6, 0, Math.PI * 2);
    ctx.fillStyle = pr.color;
    ctx.fill();
    if (!pr.isVent) {
      ctx.beginPath();
      ctx.arc(px, py, 11, 0, Math.PI * 2);
      ctx.globalAlpha = 0.24;
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Stations (NO Analog Needles — Pure Digital Segmented LED Blocks!)
  const hoverEdgeEnds = (hoverEdge >= 0 && !animating) ? graph.edges[hoverEdge] : null;
  for (let i = 0; i < graph.n; i++) {
    const p = positions[i];
    const d = deg[i];
    const c = chips[i];
    const type = graph.types[i];
    const isCrit = d > 0 && c >= d - 1;
    const isTargetLit = type === 'target' && odom[i] >= 1;
    const isGlassDead = type === 'glass' && odom[i] > 0;
    const isHover = hoverNode === i && !animating;
    const isHintNode = hintTarget && hintTarget.kind === 'spark' && hintTarget.idx === i && hintTimer > 0;
    const isEndOfHoverEdge = hoverEdgeEnds && (hoverEdgeEnds[0] === i || hoverEdgeEnds[1] === i);

    const scale = 1 + pulses[i] * 0.16 + (isHover ? 0.07 : 0);
    const r = rBase * scale;
    const accent = type === 'glass' ? palette.error : type === 'target' ? palette.warning : palette.primary;

    if (isHintNode) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 11 + breath * 5, 0, Math.PI * 2);
      ctx.strokeStyle = palette.success;
      ctx.lineWidth = 2.8;
      ctx.globalAlpha = 0.78;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.restore();
    }

    if ((isCrit && !isGlassDead && (!graph.isGrid || sbHeatmap)) || isTargetLit) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 6 + breath * 3.5, 0, Math.PI * 2);
      ctx.fillStyle = isTargetLit ? palette.warning : accent;
      ctx.globalAlpha = (type === 'glass' ? 0.25 : 0.14) + breath * 0.09;
      ctx.fill();
      ctx.restore();
    }

    const safeDeg = Math.max(1, d);
    const gap = safeDeg > 4 ? 0.16 : 0.20;
    const seg = (Math.PI * 2) / safeDeg;
    ctx.lineWidth = graph.isGrid ? 4 : 6;
    ctx.lineCap = 'butt';
    for (let k = 0; k < safeDeg; k++) {
      const a0 = -Math.PI / 2 + k * seg + gap / 2;
      const a1 = -Math.PI / 2 + (k + 1) * seg - gap / 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 5, a0, a1);
      ctx.strokeStyle = k < c ? accent : palette.slot;
      ctx.stroke();
    }

    ctx.fillStyle = palette.card;
    ctx.lineWidth = isHover || isEndOfHoverEdge ? 2.8 : 2.2;
    ctx.strokeStyle = isHover ? accent : (isGlassDead ? palette.error : isTargetLit ? palette.warning : isEndOfHoverEdge ? (edgeActive[hoverEdge] ? palette.error : palette.success) : palette.border);

    if (type === 'glass') drawHex(p.x, p.y, r - 1);
    else if (type === 'target') drawDiamond(p.x, p.y, r + 1);
    else { ctx.beginPath(); ctx.arc(p.x, p.y, r - 1, 0, Math.PI * 2); }
    ctx.fill();

    if (mode === 'sandbox' && sbHeatmap && odom[i] > 0) {
      ctx.fillStyle = heatColor(odom[i]);
      ctx.fill();
    } else if (type === 'target' && isTargetLit) {
      ctx.fillStyle = palette.isLight ? 'rgba(217,119,6,0.18)' : 'rgba(245,158,11,0.24)';
      ctx.fill();
    } else if (type === 'glass' && (isCrit || isGlassDead)) {
      ctx.fillStyle = palette.isLight ? 'rgba(220,38,38,0.14)' : 'rgba(239,68,68,0.22)';
      ctx.fill();
    }
    ctx.stroke();

    ctx.fillStyle = isGlassDead ? palette.error : palette.fgText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = graph.isGrid ? 12 : (graph.n <= 4 ? 16 : 14);
    ctx.font = `800 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    if (isGlassDead) ctx.fillText('✕', p.x, p.y + 0.5);
    else if (graph.isGrid) ctx.fillText(`${c}`, p.x, p.y + 0.5);
    else ctx.fillText(`${c}/${d}`, p.x, p.y + 0.5);

    if (type === 'target' && isTargetLit) {
      ctx.beginPath();
      ctx.arc(p.x + r * 0.74, p.y - r * 0.74, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = palette.warning;
      ctx.fill();
      ctx.fillStyle = palette.card;
      ctx.font = '800 10px sans-serif';
      ctx.fillText('⚡', p.x + r * 0.74, p.y - r * 0.72);
    }

    if (isEndOfHoverEdge) {
      const leg = isEdgeToggleLegal(hoverEdge);
      const isCut = edgeActive[hoverEdge];
      let badgeTxt = isCut ? '−1' : '+1';
      let badgeCol = isCut ? palette.error : palette.success;
      if (!leg.ok) { badgeTxt = '禁'; badgeCol = palette.muted; }
      else if (isCut && c >= d - 1) {
        badgeTxt = type === 'glass' ? '爆!' : '湧浪!';
        badgeCol = type === 'glass' ? palette.error : palette.warning;
      }
      const bx = p.x;
      const by = p.y - r - 16;
      ctx.font = '700 11px ui-monospace, sans-serif';
      const tw = ctx.measureText(badgeTxt).width + 10;
      ctx.fillStyle = badgeCol;
      roundRect(ctx, bx - tw / 2, by - 9, tw, 18, 5);
      ctx.fill();
      ctx.fillStyle = palette.card;
      ctx.fillText(badgeTxt, bx, by + 0.5);
    }

    if (xray) {
      const bx = p.x;
      const by = p.y + r + 16;
      ctx.font = '700 12px ui-monospace, monospace';
      const txt = `u=${odom[i]}`;
      const tw = ctx.measureText(txt).width + 8;
      ctx.fillStyle = palette.card;
      ctx.strokeStyle = odom[i] > 0 ? palette.primary : palette.border;
      ctx.lineWidth = 1.2;
      roundRect(ctx, bx - tw / 2, by - 9, tw, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = odom[i] > 0 ? palette.primary : palette.muted;
      ctx.fillText(txt, bx, by + 0.5);
    } else if (!graph.isGrid && mode !== 'sandbox' && !PUZZLE_LEVELS[puzzleIdx]?.isTutorial) {
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.fillStyle = palette.muted;
      ctx.fillText(`#${i}`, p.x, p.y + r + 15);
    }
  }

  // 7. Particles & Shards
  for (const pt of particles) {
    const p = pt.t / pt.dur;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.fillStyle = pt.color;
    if (pt.shard) {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(p * 6);
      ctx.fillRect(-pt.r / 2, -pt.r / 2, pt.r, pt.r);
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * (1 - p * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 8. Floating Popups
  for (const pp of popups) {
    const p = pp.t / pp.dur;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - Math.pow(p, 1.8));
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, pp.y - p * 34);
    ctx.restore();
  }

  ctx.restore();
  drawCallouts(positions, rBase, w, h);
}

function tickEffects(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(48, ts - lastTs);
  lastTs = ts;
  ambientPhase += dt * 0.001;

  for (let i = projectiles.length - 1; i >= 0; i--) { projectiles[i].t += dt; if (projectiles[i].t >= projectiles[i].dur) projectiles.splice(i, 1); }
  for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].t += dt; if (ripples[i].t >= ripples[i].dur) ripples.splice(i, 1); }
  for (let i = slashes.length - 1; i >= 0; i--) { slashes[i].t += dt; if (slashes[i].t >= slashes[i].dur) slashes.splice(i, 1); }
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.t += dt;
    pt.x += pt.vx * (dt / 1000);
    pt.y += pt.vy * (dt / 1000);
    pt.vx *= Math.pow(0.92, dt / 16.67);
    pt.vy *= Math.pow(0.92, dt / 16.67);
    if (pt.t >= pt.dur) particles.splice(i, 1);
  }
  for (let i = popups.length - 1; i >= 0; i--) { popups[i].t += dt; if (popups[i].t >= popups[i].dur) popups.splice(i, 1); }
  for (let i = 0; i < pulses.length; i++) {
    if (pulses[i] > 0.01) pulses[i] *= Math.pow(0.86, dt / 16.67);
    else pulses[i] = 0;
  }
  if (shatterShake > 0.01) shatterShake *= Math.pow(0.82, dt / 16.67);
  else shatterShake = 0;
  if (hintTimer > 0) { hintTimer -= dt; if (hintTimer <= 0) hintTarget = null; }

  draw(ts);
  rafId = requestAnimationFrame(tickEffects);
}

function ensureAnimLoop() {
  if (!rafId) rafId = requestAnimationFrame(tickEffects);
}

/* =========================================================
   10. HIT-TESTING & EVENTS
   ========================================================= */
function pointToSegDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function hitTest(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const wp = screenToWorld(clientX - rect.left, clientY - rect.top);
  const mx = wp.x;
  const my = wp.y;
  const r = getWorldNodeRadius();
  const padNode = 10 / cam.scale;
  let bestNode = -1;
  let bestND = r + Math.min(18, padNode);
  for (let i = 0; i < graph.n; i++) {
    const p = nodeWorldPos(i);
    const d = Math.hypot(mx - p.x, my - p.y);
    if (d <= bestND) { bestND = d; bestNode = i; }
  }
  if (bestNode >= 0) return { kind: 'spark', idx: bestNode };

  if (!canShowToggleUI()) return null;

  let bestEdge = -1;
  let bestED = Math.max(16, 18 / cam.scale);
  for (let e = 0; e < graph.edges.length; e++) {
    const [u, v] = graph.edges[e];
    const pu = nodeWorldPos(u);
    const pv = nodeWorldPos(v);
    const md = Math.hypot(mx - (pu.x + pv.x) / 2, my - (pu.y + pv.y) / 2);
    const sd = pointToSegDist(mx, my, pu.x, pu.y, pv.x, pv.y);
    const dist = Math.min(sd, md - 3);
    if (dist < bestED) { bestED = dist; bestEdge = e; }
  }
  if (bestEdge >= 0) return { kind: 'toggle', idx: bestEdge };
  return null;
}

// Pointer pan/drag, 2-finger pinch zoom & wheel zoom
const activePointers = new Map();
let dragLast = null;
let dragDist = 0;
let isDragging = false;
let pinchPrevDist = 0;
let wasPinch = false;

function dispatchCanvasTap(clientX, clientY) {
  ensureAudio();
  const act = hitTest(clientX, clientY);
  if (!act) return;
  if (mode === 'puzzle') handlePuzzleAction(act);
  else if (mode === 'duel') handleDuelAction(act);
  else handleSandboxAction(act);
}

canvas.addEventListener('pointerdown', e => {
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
  canvas.setPointerCapture(e.pointerId);
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 1) {
    dragLast = { x: e.clientX, y: e.clientY };
    dragDist = 0;
    isDragging = false;
    wasPinch = false;
  } else if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    pinchPrevDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    wasPinch = true;
    isDragging = true;
    canvas.classList.add('dragging');
    hoverNode = -1;
    hoverEdge = -1;
    updateAllUI();
  }
});

canvas.addEventListener('pointermove', e => {
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = canvas.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
      if (pinchPrevDist > 6) zoomAt(midX, midY, cam.scale * (dist / pinchPrevDist));
      pinchPrevDist = dist;
      return;
    }
    if (activePointers.size === 1 && dragLast) {
      const dx = e.clientX - dragLast.x;
      const dy = e.clientY - dragLast.y;
      dragLast = { x: e.clientX, y: e.clientY };
      dragDist += Math.hypot(dx, dy);
      if (dragDist > 7) {
        isDragging = true;
        cam.x += dx;
        cam.y += dy;
        camDirty = true;
        clampCamera();
        canvas.classList.add('dragging');
        canvas.classList.remove('hover-target');
        if (hoverNode !== -1 || hoverEdge !== -1) {
          hoverNode = -1;
          hoverEdge = -1;
          updateAllUI();
        }
      }
      return;
    }
  }

  if (e.pointerType === 'touch') return;
  const h = hitTest(e.clientX, e.clientY);
  const hn = h && h.kind === 'spark' ? h.idx : -1;
  const he = h && h.kind === 'toggle' ? h.idx : -1;
  canvas.classList.toggle('hover-target', hn >= 0 || he >= 0);
  if (hn !== hoverNode || he !== hoverEdge) {
    hoverNode = hn;
    hoverEdge = he;
    updateAllUI();
  }
});

function handlePointerUpOrCancel(e) {
  const wasSingle = activePointers.size === 1;
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) pinchPrevDist = 0;
  if (wasSingle) {
    canvas.classList.remove('dragging');
    if (e.type === 'pointerup' && !isDragging && !wasPinch) {
      dispatchCanvasTap(e.clientX, e.clientY);
    }
    dragLast = null;
    isDragging = false;
    wasPinch = false;
  } else if (activePointers.size === 1) {
    const [rem] = activePointers.values();
    dragLast = { x: rem.x, y: rem.y };
  }
}

canvas.addEventListener('pointerup', handlePointerUpOrCancel);
canvas.addEventListener('pointercancel', handlePointerUpOrCancel);

canvas.addEventListener('pointerleave', e => {
  if (activePointers.size > 0) return;
  hoverNode = -1;
  hoverEdge = -1;
  canvas.classList.remove('hover-target');
  updateAllUI();
});

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
  zoomAt(sx, sy, cam.scale * factor);
}, { passive: false });

document.getElementById('zoomOutBtn').addEventListener('click', () => {
  const { w, h } = getCanvasSize();
  zoomAt(w / 2, h / 2, cam.scale / 1.2);
});
document.getElementById('zoomInBtn').addEventListener('click', () => {
  const { w, h } = getCanvasSize();
  zoomAt(w / 2, h / 2, cam.scale * 1.2);
});
document.getElementById('zoomFitBtn').addEventListener('click', () => {
  fitCamera(true);
});

document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

document.getElementById('themeBtn').addEventListener('click', toggleTheme);

const audioBtn = document.getElementById('audioBtn');
audioBtn.textContent = audioEnabled ? '🔊' : '🔇';
audioBtn.addEventListener('click', () => {
  audioEnabled = !audioEnabled;
  store.set('audio', audioEnabled);
  audioBtn.textContent = audioEnabled ? '🔊' : '🔇';
});

document.getElementById('xrayBtn').addEventListener('click', () => {
  xray = !xray;
  document.getElementById('xrayBtn').classList.toggle('active', xray);
  updateAllUI();
});

document.getElementById('undoBtn').addEventListener('click', undoPuzzle);
document.getElementById('resetBtn').addEventListener('click', () => loadPuzzle(puzzleIdx));
document.getElementById('hintBtn').addEventListener('click', triggerSmartHint);
document.getElementById('duelResetBtn').addEventListener('click', resetDuel);

document.getElementById('sbGridBtn').addEventListener('click', () => loadSandbox('grid'));
document.getElementById('sbWheelBtn').addEventListener('click', () => loadSandbox('wheel'));
document.getElementById('sbDrop10Btn').addEventListener('click', drop10Random);
document.getElementById('sbAutoBtn').addEventListener('click', toggleAutoSandbox);
document.getElementById('sbHeatmapBtn').addEventListener('click', () => { sbHeatmap = !sbHeatmap; updateAllUI(); });
document.getElementById('sbResetBtn').addEventListener('click', () => loadSandbox(sbPreset));

window.addEventListener('resize', () => {
  if (!camDirty) fitCamera(false);
  else clampCamera();
  draw();
});

// Expose debug handle matching repo prototype convention
window.__gridlock1984 = {
  PUZZLE_LEVELS,
  switchMode,
  loadPuzzle,
  fitCamera,
  get cam() { return { ...cam }; },
  get state() { return { mode, puzzleIdx, chips, deg, edgeActive, odom, duelPlayerScore, duelAiScore, duelLockedEdge }; }
};

// Init
applySavedTheme();
switchMode('puzzle');
