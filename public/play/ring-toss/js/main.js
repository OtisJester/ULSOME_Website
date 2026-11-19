// 夜市套圈圈 — 主程式（第七版：一條長場地 + 布幕揭幕 + 望遠鏡 + 跟拍 + 永久存檔 + 撲滿）
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as C from './config.js';
import { sfx } from './audio.js';
import * as M from './models.js';

const { THROW, RING, ECON, BUFF, PRIZES, ROUNDS, FAN, PENDULUM, CONSUMABLES, PENALTIES, LAYER, LAYERS, ACTS, WALL, SCOPE, REACH } = C;
const freshBuffs = () => Object.fromEntries(Object.keys(CONSUMABLES).map((k) => [k, 0]));
const rad = (d) => (d * Math.PI) / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const gauss = () => {
  let u = 0;
  for (let i = 0; i < 4; i++) u += Math.random();
  return (u - 2) / 0.577; // 約略常態分布，σ≈1
};
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function weighted(pool) {
  const entries = Object.entries(pool);
  let t = Math.random() * entries.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of entries) if ((t -= w) <= 0) return k;
  return entries[0][0];
}
const $ = (id) => document.getElementById(id);

// ───────────────────────── 存檔 ─────────────────────────

const SAVE_KEY = 'ringtoss.v7';
const freshSave = () => ({
  revealed: 1, // 已揭露到第幾幕
  hits: 0, // 目前最後一層已套中次數
  perm: { band: [0, 0, 0], hoop: [0, 0, 0] }, // ③ 永久紀念品（每幕各拿幾個）
  bank: 0,
  up: { start: 0, price: 0, steady: 0, scope: 0 },
  best: 0,
  deep: 0, // 歷史上套中過最深的層
  runs: 0,
});
function loadSave() {
  const f = freshSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { ...f, ...d, perm: { ...f.perm, ...(d.perm || {}) }, up: { ...f.up, ...(d.up || {}) } };
    }
  } catch (e) { /* 無痕模式等情況 */ }
  return f;
}
let SV = loadSave();
function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(SV));
  } catch (e) { /* 無痕模式等情況 */ }
}
const permCount = (id) => SV.perm[id].reduce((a, b) => a + b, 0);

// ───────────────────────── 場地幾何 ─────────────────────────

const PH = LAYER.platformH;
const ALL_LAYERS = C.PLAYABLE_ACTS * LAYER.perAct;
const openLayers = () => Math.min(SV.revealed, C.PLAYABLE_ACTS) * LAYER.perAct; // 已揭露、可以玩的層數
const fieldEndZ = () => C.layerBack(openLayers());
const curtainZ = (act) => C.layerBack(act * LAYER.perAct) - 0.05;
const wipZ = () => curtainZ(C.PLAYABLE_ACTS) - 1.2;
// 擋住圈圈的最後一道牆：還沒拉開的布幕，或第三幕施工看板
const barrierZ = () => (SV.revealed <= C.PLAYABLE_ACTS ? curtainZ(SV.revealed) : wipZ() + 0.08);
const layerOfZ = (z) => (z > LAYER.z0 ? 0 : Math.floor((LAYER.z0 - z) / LAYER.depth) + 1);
function surfaceAt(x, z) {
  return z <= LAYER.z0 && z >= fieldEndZ() && Math.abs(x) <= WALL.x ? PH : 0;
}

// ───────────────────────── 渲染 ─────────────────────────

const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07060e);
const FOG = { near: 18, far: 46 };
scene.fog = new THREE.Fog(0x07060e, FOG.near, FOG.far);

const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120);
const CAM_POS = new THREE.Vector3(0, 2.4, 2.8);
const CAM_LOOK = new THREE.Vector3(0, 0.3, -6.5);
let baseFov = 50;

scene.add(new THREE.HemisphereLight(0x8090ff, 0x2a1a10, 0.6));
const key = new THREE.DirectionalLight(0xfff0dd, 0.85);
key.position.set(0, 8, 4);
scene.add(key);
for (let z = -1; z >= C.layerBack(ALL_LAYERS) - 1; z -= 7) {
  const p = new THREE.PointLight(0xffd29a, 12, 13, 1.4);
  p.position.set(0, 4.4, z);
  scene.add(p);
}

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.5, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

M.buildCorridor(scene, ALL_LAYERS);

// 布幕（每幕結尾一面）＋ 第三幕施工看板
const curtains = [];
for (let a = 1; a <= C.PLAYABLE_ACTS; a++) {
  const c = M.buildCurtain();
  c.position.set(0, 0, curtainZ(a));
  scene.add(c);
  curtains.push(c);
}
const wipBoard = M.buildWipBoard();
wipBoard.position.set(0, 0, wipZ());
scene.add(wipBoard);

// 老闆（第一幕）與倉庫阿姨（第二幕），都站在牆外
const boss = M.buildBoss();
boss.position.set(WALL.x + 1.1, 0, -5.5);
boss.rotation.y = -1.0;
boss.scale.setScalar(0.85);
scene.add(boss);
const aunt = M.buildBoss('aunt');
aunt.position.set(-WALL.x - 1.1, 0, (C.layerFront(7) + C.layerBack(7)) / 2);
aunt.rotation.y = 1.0;
aunt.scale.setScalar(0.8);
scene.add(aunt);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloom.resolution.set(w / 2, h / 2);
  camera.aspect = w / h;
  // 確保場地左右兩邊都看得到（直式手機會拉大 FOV）
  const needHalfH = Math.tan(rad(38));
  const vHalf = Math.max(Math.tan(rad(24)), needHalfH / camera.aspect);
  baseFov = Math.min(100, (Math.atan(vHalf) * 2 * 180) / Math.PI);
  camera.fov = baseFov;
  camera.updateProjectionMatrix();
  layoutPip();
}

// ───────────────────────── 遊戲狀態 ─────────────────────────

const G = {
  phase: 'title',
  roundIdx: 0,
  money: ECON.startMoney,
  ringsLeft: 0,
  souvenirs: [], // ② 這一趟的紀念品
  runPerm: [], // 這一趟拿到的 ③（顯示用）
  runDeep: 0, // 這一趟套中最深的層
  newDeep: false, // 這一趟有沒有破最遠紀錄
  haul: [],
  roundSouvenirs: [],
  buffs: freshBuffs(),
  sodaBonusUsed: false,
  penalty: null, // 副作用：只影響下一投
  shake: 0,
  prizes: [],
  rings: [],
  deadRings: [],
  flyingPrizes: [],
  paused: false,
  fanLevel: 0,
  windBonus: 0,
  pendT: 0,
  pendingReveal: false,
  bossMode: 'sleep',
  focus: null, // 望遠鏡設定的焦點 {x, z}
  px: 0, // 玩家站的位置（繩子上的 x）
  walkTo: null, // 自動走到這個 x
  scope: { on: false, toggle: false, look: new THREE.Vector3(0, PH, -8), px: 0, py: 0 },
  stats: { throws: 0, catches: 0, burps: 0, pendulumHits: 0, walls: 0, earned: 0 },
  bankrupt: false,
};

const owned = (id) => G.souvenirs.filter((s) => s === id).length;
const hasCombo = (i) => C.COMBOS[i].ids.every((id) => owned(id) > 0);
const souvenirDef = (id) => [...C.SOUVENIRS_ITEM, ...C.SOUVENIRS_STAT].find((s) => s.id === id);
const isStat = (id) => C.SOUVENIRS_STAT.some((s) => s.id === id);

// 由紀念品、撲滿升級與當前效果推導出的數值
function S() {
  const pow = 1 + 0.25 * owned('bigcup');
  let rin = RING.innerRadius * (1 + 0.06 * permCount('hoop'));
  if (G.buffs.sausage > 0) rin *= 1 + BUFF.sausageRadius * pow;
  return {
    rin,
    pow,
    restitution: G.buffs.aiyu > 0 ? BUFF.aiyuRest : RING.restitution,
    friction: RING.friction * (G.buffs.aiyu > 0 ? BUFF.aiyuFriction : 1),
    slack: G.buffs.papaya > 0 ? BUFF.papayaSlack * pow : 0,
    jitter: 0.85 ** SV.up.steady,
    showZone: !G.penalty?.noPreview,
    price: Math.max(5, ECON.ringPrice - SV.up.price),
    startMoney: ECON.startMoney + 30 * SV.up.start,
    extraThrows: owned('contract'),
    noSide: owned('antacid') > 0,
    stack: owned('togo') > 0,
    zoom: SCOPE.zoom[SV.up.scope],
  };
}
const sodaBonus = () => REACH.soda + REACH.perBigcup * owned('bigcup');
const baseLayers = () => REACH.base + REACH.perBand * permCount('band') - (G.penalty?.reach || 0);
const reachLayers = () => baseLayers() + (G.buffs.soda > 0 ? sodaBonus() : 0) + (G.buffs.energy > 0 ? BUFF.energyLayers : 0);
const layersToDist = (n) => ORIGIN.z - C.layerBack(n);
const ORIGIN = new THREE.Vector3(THROW.originX, THROW.originY, THROW.originZ);
// 力氣上限是「距離」（扇形），正前方剛好到第 n 層後緣
const maxDist = () => layersToDist(reachLayers());
const distTo = (x, z) => Math.hypot(x - ORIGIN.x, ORIGIN.z - z);
const trapsFrozen = () => G.buffs.tofu > 0 || G.rings.some((r) => r.frozen);
const wind = () => (FAN.strength[G.fanLevel] || 0) + G.windBonus;
const windAt = (z) => (z <= FAN.zoneFront && z >= FAN.zoneBack ? wind() : 0);

// ───────────────────────── 文字效果 ─────────────────────────

const tmpV = new THREE.Vector3();
function toScreen(v) {
  tmpV.copy(v).project(camera);
  return { x: ((tmpV.x + 1) / 2) * window.innerWidth, y: ((1 - tmpV.y) / 2) * window.innerHeight, behind: tmpV.z > 1 };
}

function floatText(text, pos, cls = '') {
  const el = document.createElement('div');
  el.className = `float ${cls}`;
  el.textContent = text;
  let s = pos ? toScreen(pos) : null;
  if (!s || s.behind) s = { x: window.innerWidth / 2, y: window.innerHeight * 0.4 };
  el.style.left = `${clamp(s.x, 60, window.innerWidth - 60)}px`;
  el.style.top = `${clamp(s.y, 60, window.innerHeight - 60)}px`;
  $('floats').appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

let bubbleTimer = 0;
let bubbleAge = 99;
let speaker = boss;
function say(cat, chance = 1, force = false, who = 'boss') {
  if (Math.random() > chance) return;
  if (!force && bubbleAge < 0.9) return;
  const lines = (who === 'aunt' ? C.AUNT_LINES : C.BOSS_LINES)[cat];
  if (!lines) return;
  speaker = who === 'aunt' ? aunt : boss;
  const b = $('bubble');
  b.textContent = pick(lines);
  b.classList.toggle('aunt', who === 'aunt');
  b.classList.remove('hidden');
  bubbleTimer = 2.6;
  bubbleAge = 0;
}

function banner(title, sub = '') {
  const el = $('banner');
  el.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}`;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

// ───────────────────────── 場地配置 ─────────────────────────

function clearPrizes() {
  for (const p of G.prizes) scene.remove(p.group);
  G.prizes = [];
}

function addPrize(key, slot, souvenirId = null) {
  const def = PRIZES[key];
  const sdef = souvenirId ? souvenirDef(souvenirId) : null;
  const group = M.buildPrize(def.model, def.radius, sdef ? sdef.icon : def.variant || '');
  const jit = def.kind === 'obstacle' ? 0.02 : 0.06;
  const x = slot.x + (Math.random() - 0.5) * jit;
  const z = slot.z + (Math.random() - 0.5) * jit;
  group.position.set(x, PH, z);
  group.rotation.y = (Math.random() - 0.5) * 0.8;
  scene.add(group);
  G.prizes.push({
    key, def, souvenirId, sdef, x, z, layer: slot.layer,
    baseY: PH, top: PH + group.userData.height, r: def.radius,
    group, alive: true, wobble: 0, phase: Math.random() * 10,
  });
}

function layoutLayer(L) {
  const cfg = LAYERS[L - 1];
  const act = Math.ceil(L / LAYER.perAct);
  const zf = C.layerFront(L);
  const slots = shuffle(LAYER.rowOffsets.flatMap((o) => LAYER.xs.map((x) => ({ x, z: zf - o, layer: L }))));
  const put = (k, sid = null) => {
    const s = slots.pop();
    if (s) addPrize(k, s, sid);
  };
  const specials = { ...(cfg.specials || {}) };
  if (L === 1) {
    if (owned('sample')) specials.soda = (specials.soda || 0) + owned('sample');
    for (let i = 0; i < owned('member'); i++) {
      const k = pick(Object.keys(CONSUMABLES));
      specials[k] = (specials[k] || 0) + 1;
    }
  }
  for (const [k, n] of Object.entries(specials)) for (let i = 0; i < n; i++) put(k);
  for (let i = 0; i < (cfg.crates || 0); i++) put('crate');
  if (cfg.item) {
    put('souvenir', 'bigcup'); // 加大杯每幕保底
    const others = C.SOUVENIRS_ITEM.filter((s) => s.id !== 'bigcup' && (s.stack || !owned(s.id)));
    if (others.length) put('souvenir', pick(others).id);
  }
  if (cfg.stat) for (const s of C.SOUVENIRS_STAT) if (SV.perm[s.id][act - 1] < s.capPerAct) put('souvenir', s.id);
  for (const s of slots) if (Math.random() < cfg.fill) addPrize(weighted(cfg.pool), s);
}

function layoutAll() {
  clearPrizes();
  for (let L = 1; L <= openLayers(); L++) layoutLayer(L);
}

// ───────────────────────── 布幕 / 揭幕 ─────────────────────────

function refreshStage() {
  curtains.forEach((c, i) => {
    const act = i + 1;
    const open = SV.revealed > act;
    if (c.userData.raise < 0) c.visible = !open;
    if (!open && act === SV.revealed) c.userData.setSign(SV.hits, ACTS[act - 1].need, '套中布幕前的獎品');
    else if (!open) c.userData.setSign(0, ACTS[act - 1].need, '？？？');
  });
  wipBoard.visible = SV.revealed > C.PLAYABLE_ACTS;
  aunt.visible = SV.revealed >= 2;
  if (SV.revealed >= 2) {
    if (!pendulum) {
      pendulum = M.buildPendulum(PENDULUM.kind);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, WALL.x * 2 + 0.4, 8), new THREE.MeshStandardMaterial({ color: 0x666a70, metalness: 0.6 }));
      bar.rotation.z = Math.PI / 2;
      pendulum.add(bar);
      scene.add(pendulum);
    }
  }
}

function onLastLayerHit(pr, at) {
  const act = SV.revealed;
  if (act > C.PLAYABLE_ACTS || pr.layer !== act * LAYER.perAct || G.pendingReveal) return;
  SV.hits++;
  persist();
  const need = ACTS[act - 1].need;
  refreshStage();
  setTimeout(() => floatText(`布幕 ${Math.min(SV.hits, need)}/${need}`, at, 'gold'), 350);
  if (SV.hits >= need) G.pendingReveal = true;
  else say('curtain', 0.6);
}

function openCurtain() {
  if (!G.pendingReveal) return;
  G.pendingReveal = false;
  const act = SV.revealed;
  SV.revealed++;
  SV.hits = 0;
  persist();
  const c = curtains[act - 1];
  c.userData.raise = 0;
  CAM.mode = 'show';
  CAM.t = 0;
  CAM.showZ = curtainZ(act);
  sfx.fanfare();
  G.shake = 0.4;
  if (SV.revealed <= C.PLAYABLE_ACTS) {
    for (let L = act * LAYER.perAct + 1; L <= SV.revealed * LAYER.perAct; L++) layoutLayer(L);
    const a = ACTS[SV.revealed - 1];
    banner(`${a.name}・${a.title}`, '布幕拉開了！後面還有更多好東西');
    setTimeout(() => say('intro', 1, true, 'aunt'), 1600);
  } else {
    banner('第三幕・施工中', '老闆還在搬貨，請期待正式版');
  }
  refreshStage();
}

// ───────────────────────── 陷阱 ─────────────────────────

let fan = null;
let pendulum = null;
const windParticles = (() => {
  const n = 110;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = lerp(-WALL.x, WALL.x, Math.random());
    pos[i * 3 + 1] = lerp(0.6, 3.4, Math.random());
    pos[i * 3 + 2] = lerp(FAN.zoneBack, FAN.zoneFront, Math.random());
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcfe8ff, size: 0.05, transparent: true, opacity: 0.55, depthWrite: false }));
  pts.visible = false;
  scene.add(pts);
  return pts;
})();

function setFan(level) {
  G.fanLevel = level;
  if (fan) scene.remove(fan);
  fan = null;
  if (level > 0) {
    fan = M.buildFan();
    const s = FAN.scale[level];
    fan.scale.setScalar(s);
    fan.position.set(-WALL.x - 0.5 - s * 0.4, 0.2, (FAN.zoneFront + FAN.zoneBack) / 2);
    scene.add(fan);
  }
  windParticles.visible = level > 0;
}

function pendulumBob() {
  const a = rad(PENDULUM.amplitudeDeg) * Math.sin((2 * Math.PI * G.pendT) / PENDULUM.period);
  return { a, pos: new THREE.Vector3(PENDULUM.pivot.x + PENDULUM.length * Math.sin(a), PENDULUM.pivot.y - PENDULUM.length * Math.cos(a), PENDULUM.pivot.z) };
}

// ───────────────────────── 投擲 ─────────────────────────

// 往 (tx, tz) 丟：固定仰角，解出初速；落點高度用附近物品頂端，讓高矮物品手感一致
function launchVelocity(tx, tz) {
  const th = rad(THROW.angleDeg);
  const dx = tx - ORIGIN.x;
  const dz = tz - ORIGIN.z;
  const D = Math.max(0.5, Math.hypot(dx, dz));
  let y1 = surfaceAt(tx, tz) + 0.15;
  let nd = 0.3;
  for (const pr of G.prizes) {
    if (!pr.alive) continue;
    const d = Math.hypot(pr.x - tx, pr.z - tz);
    if (d < nd) {
      nd = d;
      y1 = pr.top;
    }
  }
  const denom = Math.max(0.1, 2 * Math.cos(th) ** 2 * (ORIGIN.y + D * Math.tan(th) - y1));
  const v = Math.sqrt((THROW.gravity * D * D) / denom);
  const h = v * Math.cos(th);
  return { vel: new THREE.Vector3((h * dx) / D, v * Math.sin(th), (h * dz) / D), T: D / h, y1 };
}

function dragToAim(d) {
  const pull = clamp((d.y - d.y0) / d.scale, 0, 1);
  const side = clamp(-(d.x - d.x0) / d.sideScale, -1, 1);
  let depth;
  let tx;
  if (G.focus) {
    depth = ORIGIN.z - G.focus.z + (pull - 0.5) * 2 * THROW.focusDepth;
    const maxOff = Math.max(0.2, depth) * Math.tan(rad(THROW.maxYawDeg));
    tx = clamp(G.focus.x + side * THROW.focusX, ORIGIN.x - maxOff, ORIGIN.x + maxOff);
  } else {
    const D = lerp(THROW.pullMin, Math.max(THROW.pullMax, maxDist()), pull ** THROW.pullCurve);
    const yaw = side * rad(THROW.maxYawDeg);
    tx = ORIGIN.x + D * Math.sin(yaw);
    depth = D * Math.cos(yaw);
  }
  depth = Math.max(1, depth);
  let dist = Math.hypot(tx - ORIGIN.x, depth);
  const cap = maxDist();
  const capped = dist > cap;
  if (capped) {
    const k = cap / dist;
    tx = ORIGIN.x + (tx - ORIGIN.x) * k;
    depth *= k;
    dist = cap;
  }
  return { pull, side, tx, tz: ORIGIN.z - depth, depth, dist, capped, cap };
}

// 拉弓的可用距離：從按下的位置到畫面底部，保證一定拉得滿
function dragScales(y0) {
  const H = window.innerHeight;
  const want = Math.min(THROW.maxDragPx, H * 0.36);
  return { scale: clamp(H - y0 - 18, 40, want), sideScale: Math.min(THROW.maxDragPx, window.innerWidth * 0.3) };
}

function canThrow() {
  return G.phase === 'play' && G.rings.length === 0 && !G.paused && G.ringsLeft > 0 && !G.scope.on && CAM.mode === 'home' && !G.pendingReveal;
}

function spawnRing(tx, tz, s, opts) {
  const { vel } = launchVelocity(tx, tz);
  const group = M.buildRing(s.rin, RING.tube, opts.sausage);
  scene.add(group);
  const r = {
    group,
    pos: ORIGIN.clone(),
    vel,
    state: 'flying',
    rin: s.rin,
    rm: s.rin + RING.tube,
    rest: s.restitution,
    fric: s.friction,
    slack: s.slack,
    slippery: opts.sausage && !s.noSide,
    frozen: opts.frozen,
    spin: (Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 3),
    tilt: 0,
    rimHits: 0,
    wallHits: 0,
    knocked: false,
    restT: 0,
    age: 0,
  };
  G.rings.push(r);
  return r;
}

// 手抖的標準差（公尺）：sd 前後、sx 左右。瞄準時的扇形和實際投擲用同一組數字
function jitterSigma(depth) {
  const s = S();
  const jm = s.jitter * (G.penalty?.jitter || 1);
  const kf = G.buffs.herbal > 0 ? BUFF.herbalJitter ** s.pow : 1; // 青草茶：前後
  const kl = G.buffs.melon > 0 ? BUFF.melonJitter ** s.pow : 1; // 冬瓜茶：左右
  return { sd: (THROW.jitterBase + THROW.jitterPerM * depth) * jm * kf, sx: (THROW.jitterLatBase + THROW.jitterLatPerM * depth) * jm * kl };
}

function throwRing(aim) {
  const s = S();
  const { sd, sx } = jitterSigma(aim.depth);
  G.penalty = null;
  const opts = { sausage: G.buffs.sausage > 0, frozen: G.buffs.tofu > 0 };
  // 手抖是沿著瞄準方向（前後）與垂直方向（左右）
  const phi = Math.atan2(aim.tx - ORIGIN.x, aim.depth);
  const ef = gauss() * sd;
  const el = gauss() * sx;
  const tx = aim.tx + ef * Math.sin(phi) + el * Math.cos(phi);
  const tz = aim.tz - ef * Math.cos(phi) + el * Math.sin(phi);
  const main = spawnRing(tx, tz, s, opts);
  main.trace = { aim: { x: aim.tx, z: aim.tz }, jit: { x: tx, z: tz }, phi, y1: launchVelocity(tx, tz).y1 };
  if (G.buffs.boba > 0) {
    const extra = s.noSide ? 1 : 2.5;
    for (const sgn of [-1, 1]) spawnRing(tx + sgn * BUFF.bobaSpread + gauss() * sx * extra, tz - gauss() * sd * extra, s, opts);
  }
  G.ringsLeft--;
  G.stats.throws++;
  sfx.throw();
  if (aim.capped && G.bossMode !== 'sleep') say('short', 0.6);
  // 深處投擲：跟拍鏡頭
  if (aim.dist > THROW.deepFrom) {
    CAM.mode = 'follow';
    CAM.ring = main;
    CAM.target = new THREE.Vector3(tx, launchVelocity(tx, tz).y1, tz);
    CAM.t = 0;
  }
  // 這一投消耗掉一次效果
  for (const k of Object.keys(G.buffs)) {
    if (G.buffs[k] > 0) {
      G.buffs[k]--;
      if (G.buffs[k] === 0) onBuffExpire(k);
    }
  }
}

function ringStep(r, h) {
  const p = r.pos;
  const v = r.vel;
  const prevX = p.x;
  const prevY = p.y;
  const prevZ = p.z;
  const tube = RING.tube;

  if (r.state === 'flying') {
    v.y -= THROW.gravity * h;
    if (!r.frozen) v.x += windAt(p.z) * h;
  } else if (r.state === 'sliding') {
    const hv = Math.hypot(v.x, v.z);
    const dec = r.fric * (r.slippery ? 0.25 : 1) * h;
    if (hv <= dec) {
      v.x = 0;
      v.z = 0;
    } else {
      v.x -= (v.x / hv) * dec;
      v.z -= (v.z / hv) * dec;
    }
  }
  p.addScaledVector(v, h);
  const tr = r.trace;
  if (tr && !tr.land && v.y < 0 && prevY >= tr.y1 && p.y < tr.y1) {
    const k = (prevY - tr.y1) / (prevY - p.y);
    tr.land = { x: prevX + (p.x - prevX) * k, z: prevZ + (p.z - prevZ) * k };
  }

  // 擺槌
  if (pendulum && !r.knocked && !r.frozen && r.state === 'flying') {
    const bob = pendulumBob().pos;
    if (p.distanceTo(bob) < PENDULUM.bobRadius + r.rm * 0.6) {
      const dir = p.clone().sub(bob).normalize();
      const swingV = Math.cos((2 * Math.PI * G.pendT) / PENDULUM.period) * 3;
      v.set(dir.x * 3 + swingV, Math.max(2, dir.y * 3), Math.max(dir.z * 2.5, 1.5));
      r.knocked = true;
      G.stats.pendulumHits++;
      sfx.pop();
      floatText('啵！', p, 'big');
      say('pendulum', 0.8, true);
      G.shake = 0.25;
    }
  }

  // 獎品
  if (r.state === 'flying' || r.state === 'sliding') {
    for (const pr of G.prizes) {
      if (!pr.alive) continue;
      const dx = p.x - pr.x;
      const dz = p.z - pr.z;
      if (Math.abs(dx) > 0.7 || Math.abs(dz) > 0.7) continue;
      const d = Math.hypot(dx, dz);
      if (r.state === 'flying' && prevY >= pr.top && p.y < pr.top) {
        if (pr.def.kind !== 'obstacle' && d + pr.r <= r.rin + r.slack) {
          startCapture(r, pr);
          return;
        }
        if (d < pr.r + r.rm + tube) {
          // 砸到頂端 → 誇張彈開
          const n = d > 1e-3 ? { x: dx / d, z: dz / d } : { x: Math.random() - 0.5, z: 0.5 };
          const hv = Math.hypot(v.x, v.z);
          const out = Math.max(0.7, hv * 0.35) * (r.rimHits > 2 ? 0.5 : 1);
          v.x = n.x * out + v.x * 0.12;
          v.z = n.z * out + v.z * 0.12;
          v.y = Math.abs(v.y) * 0.25 + (r.rimHits > 2 ? 0.3 : 1.1);
          p.y = pr.top + 0.005;
          r.rimHits++;
          markLand(r);
          pr.wobble = 1;
          sfx.boing();
          if (r.rimHits === 1) floatText(pr.def.kind === 'obstacle' ? '咚！' : '噹！', p);
          say('rim', 0.25);
          return;
        }
      } else if (p.y < pr.top && p.y > pr.baseY - 0.03 && d < r.rm + pr.r && d >= r.rm - pr.r) {
        // 側面碰撞 → 推開
        const n = d > 1e-3 ? { x: dx / d, z: dz / d } : { x: 1, z: 0 };
        const td = r.rm + pr.r + 0.005;
        p.x = pr.x + n.x * td;
        p.z = pr.z + n.z * td;
        const vn = v.x * n.x + v.z * n.z;
        if (vn < 0) {
          v.x -= 1.6 * vn * n.x;
          v.z -= 1.6 * vn * n.z;
        }
        v.x *= 0.7;
        v.z *= 0.7;
        pr.wobble = Math.max(pr.wobble, 0.5);
        sfx.clack();
      }
    }
  }

  // 左右牆：反彈（牆比較矮，飛太高會越過去）
  const wx = WALL.x - r.rm;
  if (Math.abs(p.x) > wx && Math.abs(prevX) <= wx + 0.001 && p.y < WALL.height + 0.02) {
    p.x = Math.sign(p.x) * wx;
    v.x = -v.x * WALL.bounce;
    r.wallHits++;
    G.stats.walls++;
    sfx.clack();
    if (r.wallHits === 1) {
      floatText('彈牆！', p, 'big');
      say('wall', 0.3);
    }
  }

  // 布幕 / 施工看板
  const bz = barrierZ();
  if (p.z < bz && prevZ >= bz && p.y < C.CURTAIN.height) {
    p.z = bz + 0.01;
    v.z = Math.abs(v.z) * 0.22;
    v.x *= 0.5;
    if (v.y > 0) v.y *= 0.3;
    sfx.thud();
    floatText('噗（布幕）', p);
  }

  // 平台（統一高度）
  const sNew = surfaceAt(p.x, p.z);
  const sPrev = surfaceAt(prevX, prevZ);
  if (sNew - sPrev > 0.01 && prevY - tube < sNew - 0.003) {
    // 撞到平台前緣立面
    p.x = prevX;
    p.z = prevZ;
    v.z = Math.abs(v.z) * 0.35;
    sfx.clack();
  } else if (p.y - tube <= sNew) {
    if (r.state === 'flying' && v.y < 0) {
      markLand(r);
      p.y = sNew + tube;
      if (v.y < -1.0) {
        v.y = -v.y * r.rest;
        v.x *= 0.6;
        v.z *= 0.6;
        sfx.thud();
      } else {
        v.y = 0;
        r.state = 'sliding';
      }
    } else if (r.state === 'sliding') {
      p.y = sNew + tube;
    }
  } else if (r.state === 'sliding' && p.y - tube > sNew + 0.01) {
    r.state = 'flying'; // 滑下平台
  }

  if (r.state === 'sliding' && Math.hypot(v.x, v.z) < 0.05) {
    r.state = 'resting';
    r.restT = 0;
  }
  // 落在平台外 → 沒中
  const off = p.z > LAYER.z0 || Math.abs(p.x) > WALL.x + 0.05 || p.z < fieldEndZ();
  if ((off && p.y < PH * 0.6) || p.y < -1 || Math.abs(p.x) > 12 || p.z > 5) resolveMiss(r);
}

function updateRing(r, dt) {
  r.age += dt;
  if (r.age > THROW.flightTimeout && r.state !== 'capturing') {
    resolveMiss(r); // 卡太久（在獎品之間彈來彈去）就算沒中
    return;
  }
  if (r.state === 'flying' || r.state === 'sliding') {
    const n = Math.ceil(dt / 0.004);
    const h = dt / n;
    for (let i = 0; i < n && !r.done && (r.state === 'flying' || r.state === 'sliding'); i++) ringStep(r, h);
  }
  if (r.done) return;
  if (r.state === 'resting') {
    r.restT += dt;
    if (r.restT > 0.35) resolveMiss(r);
  }
  if (r.state === 'capturing') {
    const c = r.cap;
    c.t = Math.min(1, c.t + dt / 0.5);
    const e = 1 - (1 - c.t) ** 3;
    r.pos.set(lerp(c.from.x, c.pr.x, e), lerp(c.from.y, c.pr.baseY + RING.tube + 0.005, e), lerp(c.from.z, c.pr.z, e));
    r.tilt = Math.sin(c.t * 30) * 0.22 * (1 - c.t);
    if (c.t >= 1) resolveCapture(r, c.pr);
  }
  if (r.done) return;
  r.group.position.copy(r.pos);
  if (r.state === 'flying') {
    r.group.rotation.y += r.spin * dt;
    r.tilt = Math.sin(performance.now() / 120) * 0.08;
  }
  r.group.userData.torus.rotation.x = Math.PI / 2 + r.tilt;
}

// 第一次碰到東西的位置 = 落點（之後的彈跳、滑動不算）
function markLand(r) {
  if (r.trace && !r.trace.land) r.trace.land = { x: r.pos.x, z: r.pos.z };
}

function startCapture(r, pr) {
  markLand(r);
  r.state = 'capturing';
  r.cap = { pr, t: 0, from: r.pos.clone() };
  pr.alive = false;
  pr.wobble = 1;
}

function removeRing(r) {
  r.done = true;
  G.rings = G.rings.filter((x) => x !== r);
}

const actOfZ = (z) => Math.max(1, Math.ceil(layerOfZ(z) / LAYER.perAct));

function resolveMiss(r) {
  if (r.done) return;
  recordTrace(r, false);
  G.deadRings.push({ group: r.group, t: 0 });
  removeRing(r);
  if (actOfZ(r.pos.z) === 2) say('miss', 0.3, false, 'aunt');
  else if (G.bossMode !== 'sleep') say('miss', 0.3);
  afterThrow();
}

function resolveCapture(r, pr) {
  recordTrace(r, true);
  G.stats.catches++;
  const def = pr.def;
  const at = new THREE.Vector3(pr.x, pr.top + 0.15, pr.z);
  const awake = G.bossMode !== 'sleep';
  const inWarehouse = pr.layer > LAYER.perAct;
  if (def.kind === 'normal') {
    sfx.ding();
    G.haul.push(pr.key);
    floatText(`${def.name} +$${def.value}`, at);
    if (inWarehouse) say(def.value >= 150 ? 'catchBig' : 'catch', def.value >= 150 ? 1 : 0.5, def.value >= 150, 'aunt');
    else if (awake) {
      if (pr.key === 'stock') say('catchStock', 1, true);
      else say(def.value >= 90 ? 'catchBig' : 'catchSmall', def.value >= 90 ? 1 : 0.35, def.value >= 90);
    }
  } else if (def.kind === 'consumable') {
    sfx.gulp();
    floatText(def.effect === 'soda' || def.effect === 'boba' ? '咕嚕咕嚕！' : '吧唧吧唧！', at, 'big');
    drink(def.effect);
  } else if (def.kind === 'souvenir') {
    sfx.bigDing();
    const id = pr.souvenirId;
    if (isStat(id)) {
      const act = Math.ceil(pr.layer / LAYER.perAct);
      SV.perm[id][act - 1]++;
      persist();
      G.runPerm.push(id);
      floatText(`永久紀念品：${pr.sdef.name}！`, at, 'big gold');
      setTimeout(() => floatText(id === 'band' ? '力氣永久 +1 層' : '圈圈永久變大', null, 'huge gold'), 500);
      say('catchPerm', 1, true);
    } else {
      gainSouvenir(id);
      floatText(`紀念品：${pr.sdef.name}`, at, 'big gold');
      if (awake) say('catchSouvenir', 1, true);
    }
    G.roundSouvenirs.push(id);
  }
  noteDepth(pr);
  onLastLayerHit(pr, at);
  // 獎品飛走
  G.flyingPrizes.push({ group: pr.group, ring: r.group, t: 0, from: pr.group.position.clone() });
  removeRing(r);
  afterThrow();
}

// ── 最遠紀錄：地上的終點線＋新紀錄慶祝（驗證「往深處推進有成長感」）──
const recordMark = (() => {
  const g = new THREE.Group();
  const tape = new THREE.Mesh(
    new THREE.PlaneGeometry(WALL.x * 2, 0.1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.6, 1.4), transparent: true, opacity: 0.85, depthWrite: false }),
  );
  tape.renderOrder = 3;
  g.add(tape);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  sp.scale.set(1.5, 0.28, 1);
  sp.position.set(-WALL.x + 0.95, 0.3, 0);
  sp.renderOrder = 5;
  g.add(sp);
  g.visible = false;
  scene.add(g);
  const draw = (L) => {
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 96);
    ctx.fillStyle = 'rgba(60,10,40,0.8)';
    ctx.beginPath();
    ctx.roundRect(4, 4, 504, 88, 44);
    ctx.fill();
    ctx.fillStyle = '#ff9ad5';
    ctx.font = 'bold 46px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🏁 最遠紀錄 第 ${L} 層`, 256, 50);
    t.needsUpdate = true;
  };
  return { group: g, draw };
})();
function updateRecordMark() {
  const L = SV.deep;
  recordMark.group.visible = L > 0 && G.phase === 'play';
  if (L <= 0) return;
  if (recordMark.shown !== L) {
    recordMark.shown = L;
    recordMark.draw(L);
    const z = C.layerBack(L) + 0.06;
    recordMark.group.position.set(0, surfaceAt(0, z + 0.05) + 0.02, z);
  }
}
function noteDepth(pr) {
  const L = pr.layer;
  if (!L) return;
  if (L > G.runDeep) G.runDeep = L;
  if (L <= SV.deep) return;
  const first = SV.deep === 0; // 第一次套中不算「破紀錄」，只設起點
  SV.deep = L;
  persist();
  if (first) return;
  G.newDeep = true;
  setTimeout(() => {
    sfx.fanfare();
    if (!G.pendingReveal) banner(`新紀錄：第 ${L} 層！`, '比以前都丟得更遠');
    else floatText(`新紀錄：第 ${L} 層！`, null, 'huge gold');
  }, 350);
}

let afterTimer = null;
function afterThrow() {
  if (G.rings.length > 0) return; // 珍奶分裂的其他圈還在飛
  clearTimeout(afterTimer);
  if (G.pendingReveal) {
    afterTimer = setTimeout(openCurtain, 900);
    return;
  }
  if (G.ringsLeft <= 0) afterTimer = setTimeout(() => G.phase === 'play' && G.rings.length === 0 && !G.pendingReveal && endRound(), 1300);
}

function gainSouvenir(id) {
  const before = C.COMBOS.map((_, i) => hasCombo(i));
  G.souvenirs.push(id);
  C.COMBOS.forEach((c, i) => {
    if (!before[i] && hasCombo(i)) setTimeout(() => floatText(`組合效果：${c.name}！`, null, 'huge gold'), 700);
  });
}

// ───────────────────────── 消耗品（投數制） ─────────────────────────

function drink(effect) {
  const s = S();
  const n = CONSUMABLES[effect].throws + s.extraThrows;
  if (G.buffs[effect] > 0 && s.stack) G.buffs[effect] += n;
  else G.buffs[effect] = n;
  if (effect === 'soda') {
    G.sodaBonusUsed = false;
    say('soda', 0.5);
  }
  if (effect === 'sausage') say('sausage', 0.7, true);
  if (effect === 'tofu') say('tofu', 1, true);
  if (effect === 'boba') say('boba', 0.8, true);
  if (effect === 'energy') say('energy', 1, true);
  else if (['papaya', 'herbal', 'melon', 'aiyu'].includes(effect)) say('drink', 0.6);
}

function addPenalty(p) {
  const cur = G.penalty;
  if (!cur) G.penalty = { ...p };
  else {
    G.penalty = {
      name: `${cur.name}＋${p.name}`,
      desc: `${cur.desc}；${p.desc}`,
      jitter: (cur.jitter || 1) * (p.jitter || 1),
      reach: (cur.reach || 0) + (p.reach || 0),
      noPreview: cur.noPreview || p.noPreview,
    };
  }
}

function onBuffExpire(effect) {
  const s = S();
  if (effect === 'soda' && hasCombo(0) && !G.sodaBonusUsed) {
    G.sodaBonusUsed = true;
    G.buffs.soda = 1;
    floatText('外帶加大杯：再送 1 投！', null, 'gold');
    return;
  }
  if (s.noSide) return;
  if (effect === 'tofu') {
    G.windBonus += BUFF.tofuWindAfter;
    floatText('老闆生氣地把風扇開大了', null, 'warn');
    return;
  }
  const p = PENALTIES[effect];
  if (!p) return;
  addPenalty(p);
  if (effect === 'soda') {
    sfx.burp();
    G.shake = 0.9;
    G.stats.burps++;
    floatText('嗝～～～！', null, 'huge');
    if (G.bossMode !== 'sleep') say('burp', 1, true);
  } else {
    sfx.boing();
    floatText(`${p.name}！`, null, 'warn');
  }
}

// ───────────────────────── 回合流程 ─────────────────────────

function startRun() {
  SV.runs++;
  persist();
  Object.assign(G, {
    roundIdx: 0,
    money: S().startMoney,
    souvenirs: [],
    runPerm: [],
    haul: [],
    bankrupt: false,
    focus: null,
    px: 0,
    walkTo: null,
    lastThrow: null,
    runDeep: 0,
    newDeep: false,
    stats: { throws: 0, catches: 0, burps: 0, pendulumHits: 0, walls: 0, earned: 0 },
  });
  clearTraces();
  refreshStage();
  showShop();
}

function showShop() {
  G.phase = 'shop';
  const cfg = ROUNDS[G.roundIdx];
  const price = S().price;
  const afford = Math.min(ECON.maxRings, Math.floor(G.money / price));
  if (afford < ECON.minRings) {
    G.bankrupt = true;
    showEnd();
    return;
  }
  let n = clamp(ECON.defaultRings, ECON.minRings, afford);
  const render = () => {
    panel(`
      <div class="eyebrow">${cfg.time}・第 ${G.roundIdx + 1} / ${ROUNDS.length} 輪</div>
      <h2>買一桶圈圈</h2>
      <p class="muted">一圈 <b>$${price}</b>（老闆說不二價）・你有 <b>$${G.money}</b></p>
      <div class="stepper">
        <button data-d="-1">−</button>
        <div class="count"><b>${n}</b> 個圈<br><span>$${n * price}</span></div>
        <button data-d="1">＋</button>
      </div>
      <div class="quick">
        <button data-n="${ECON.minRings}">最少 ${ECON.minRings}</button>
        <button data-n="${Math.min(10, afford)}">${Math.min(10, afford)} 個</button>
        <button data-n="${afford}">全買 ${afford}</button>
      </div>
      <p class="muted small">剩下 $${G.money - n * price}。錢只能買圈；收攤後剩下的錢會存進撲滿。</p>
      <button class="primary" id="go">開始投！</button>
    `);
    $('panel').querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { n = clamp(n + Number(b.dataset.d), ECON.minRings, afford); render(); }));
    $('panel').querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { n = clamp(Number(b.dataset.n), ECON.minRings, afford); render(); }));
    $('go').onclick = () => {
      sfx.coin();
      G.money -= n * price;
      G.ringsLeft = n;
      startRound();
    };
  };
  render();
}

function startRound() {
  hidePanel();
  const cfg = ROUNDS[G.roundIdx];
  G.haul = [];
  G.roundSouvenirs = [];
  G.buffs = freshBuffs();
  G.penalty = null;
  G.windBonus = 0;
  G.pendT = 0;
  G.pendingReveal = false;
  for (const r of G.rings) scene.remove(r.group);
  G.rings = [];
  for (const d of G.deadRings) scene.remove(d.group);
  G.deadRings = [];
  CAM.mode = 'home';
  layoutAll();
  setFan(cfg.fan);
  G.bossMode = cfg.boss;
  boss.userData.shades.visible = cfg.boss === 'shades';
  boss.userData.wig.visible = true;
  boss.userData.wig.position.set(0, 0.27, 0);
  G.phase = 'play';
  banner(`${cfg.time}・第 ${G.roundIdx + 1} 輪`, cfg.intro);
  if (cfg.boss === 'sleep') say('sleep', 1, true);
  else if (G.roundIdx === 1) say('wake', 1, true);
  else say('roundStart', 1, true);
  if (G.roundIdx === 0 && SV.runs <= 2) $('hint').classList.remove('hidden');
}

function endRound() {
  if (G.phase !== 'play') return;
  G.phase = 'settle';
  G.buffs = freshBuffs();
  G.penalty = null;
  const counts = {};
  for (const k of G.haul) counts[k] = (counts[k] || 0) + 1;
  const total = G.haul.reduce((a, k) => a + PRIZES[k].value, 0);
  G.money += total;
  G.stats.earned += total;
  const rows = Object.entries(counts)
    .sort((a, b) => PRIZES[b[0]].value * b[1] - PRIZES[a[0]].value * a[1])
    .map(([k, c]) => `<li><span>${PRIZES[k].name} × ${c}</span><b>$${PRIZES[k].value * c}</b></li>`)
    .join('') || '<li class="muted"><span>什麼都沒換到……</span><b>$0</b></li>';
  const souv = G.roundSouvenirs.map((id) => souvenirDef(id)).map((d) => `<span class="${isStat(d.id) ? 'perm' : ''}">${d.icon} ${d.name}</span>`).join('');
  const last = G.roundIdx >= ROUNDS.length - 1;
  sfx.coin();
  panel(`
    <div class="eyebrow">${ROUNDS[G.roundIdx].time} 結算</div>
    <h2>老闆不情願地把錢塞給你</h2>
    <ul class="receipt">${rows}</ul>
    <div class="total"><span>本輪收入</span><b>$${total}</b></div>
    <div class="total sub"><span>現在有</span><b>$${G.money}</b></div>
    ${souv ? `<p class="muted small">這輪套到的紀念品（不換錢，留著用；金框的是永久的）</p><div class="souv-list">${souv}</div>` : ''}
    <button class="primary" id="next">${last ? '收攤！存進撲滿' : `前往 ${ROUNDS[G.roundIdx + 1].time}`}</button>
  `);
  $('next').onclick = () => {
    if (last) showEnd();
    else {
      G.roundIdx++;
      showShop();
    }
  };
}

function showEnd() {
  G.phase = 'end';
  clearPrizes();
  setFan(0);
  G.focus = null;
  let t = C.TITLES.find((x) => G.money >= x.min);
  if (G.bankrupt) t = { title: '提早回家的人', desc: '錢不夠買圈了，老闆幫你叫了車。' };
  else if (G.money < 600 && G.stats.pendulumHits >= 3) t = { title: '被豬腳打敗的人', desc: `你被擺槌打飛了 ${G.stats.pendulumHits} 次。` };
  else if (G.money < 600 && G.stats.burps >= 4) t = { title: '打嗝王', desc: `你今晚打了 ${G.stats.burps} 個嗝，整條街都聽到了。` };
  const isBest = G.money > SV.best;
  if (isBest) SV.best = G.money;
  const deposit = G.money;
  SV.bank += deposit;
  persist();
  if (G.bankrupt) sfx.sad();
  else sfx.fanfare();
  const perm = G.runPerm.map((id) => souvenirDef(id)).map((d) => `<span class="perm">${d.icon} ${d.name}</span>`).join('');
  panel(`
    <div class="eyebrow">${G.bankrupt ? `${ROUNDS[G.roundIdx].time} 提早離場` : '24:00 收攤'}</div>
    <div class="title-badge">${t.title}</div>
    <p>${t.desc}</p>
    <div class="stats">
      <div><b>${G.stats.throws}</b><span>投擲</span></div>
      <div><b>${G.stats.catches}</b><span>套中</span></div>
      <div><b>${G.stats.walls}</b><span>彈牆</span></div>
      <div><b>${G.stats.burps}</b><span>打嗝</span></div>
    </div>
    ${perm ? `<p class="muted small">這趟帶回家的永久紀念品</p><div class="souv-list">${perm}</div>` : ''}
    <div class="deep${G.newDeep ? ' new' : ''}"><span>這趟最遠</span><b>${G.runDeep ? `第 ${G.runDeep} 層` : '—'}</b><small>${G.newDeep ? '🎉 新紀錄！' : `歷史最遠：第 ${SV.deep} 層`}</small></div>
    <div class="total"><span>存進撲滿 🐷</span><b>+$${deposit}</b></div>
    <p class="muted small">${isBest ? '🎉 單趟新紀錄！' : `單趟最佳 $${SV.best}`}</p>
    <button class="primary" id="tobank">打開撲滿</button>
  `);
  $('tobank').onclick = showBank;
}

function showBank() {
  G.phase = 'end';
  const render = () => {
    const rows = C.BANK.map((u) => {
      const lv = SV.up[u.id];
      const maxed = lv >= u.max;
      const cost = maxed ? 0 : u.cost[lv];
      return `<div class="upg">
        <i>${u.icon}</i>
        <div><b>${u.name} <small>Lv ${lv}/${u.max}</small></b><span>${u.desc}</span></div>
        <button data-id="${u.id}" ${maxed || SV.bank < cost ? 'disabled' : ''}>${maxed ? '已滿' : `$${cost}`}</button>
      </div>`;
    }).join('');
    panel(`
      <div class="eyebrow">撲滿</div>
      <h2>🐷 撲滿裡有 <span class="gold">$${SV.bank}</span></h2>
      <p class="muted small">錢在夜市裡只能買圈；這裡的升級是一直有效的。射程和圈圈大小只能靠場上的永久紀念品。</p>
      <div class="upgs">${rows}</div>
      <button class="primary" id="again">再逛一次夜市</button>
      <button class="link" id="home">回標題</button>
    `);
    $('panel').querySelectorAll('.upg button').forEach((b) => {
      b.onclick = () => {
        const u = C.BANK.find((x) => x.id === b.dataset.id);
        const lv = SV.up[u.id];
        if (lv >= u.max || SV.bank < u.cost[lv]) return;
        SV.bank -= u.cost[lv];
        SV.up[u.id]++;
        persist();
        sfx.coin();
        render();
      };
    });
    $('again').onclick = startRun;
    $('home').onclick = showTitle;
  };
  render();
}

// ───────────────────────── UI ─────────────────────────

function panel(html) {
  $('panel').innerHTML = html;
  $('overlay').classList.remove('hidden');
}
function hidePanel() {
  $('overlay').classList.add('hidden');
}

function itemShelf() {
  const m = new Map();
  for (const id of G.souvenirs) m.set(id, (m.get(id) || 0) + 1);
  return [...m.entries()].map(([id, n]) => [souvenirDef(id), n]);
}
function permShelf() {
  return C.SOUVENIRS_STAT.map((d) => [d, permCount(d.id)]).filter(([, n]) => n > 0);
}

let hudTick = 0;
function updateHUD() {
  const cfg = ROUNDS[G.roundIdx];
  $('clock').innerHTML = `${cfg ? cfg.time : ''} <small>第 ${G.roundIdx + 1}/${ROUNDS.length} 輪</small>`;
  $('money').textContent = `💰 $${G.money}`;
  $('rings').textContent = `⭕ × ${G.ringsLeft}`;
  const haulValue = G.haul.reduce((a, k) => a + PRIZES[k].value, 0);
  $('last').innerHTML = lastThrowHtml();
  $('haul').innerHTML = `<span>腳邊（結算換錢）</span><div>${G.haul.length ? `${G.haul.length} 件・約 $${haulValue}` : '<span class="muted">空空的</span>'}</div>`;
  const icons = (list) => list.map(([d, n]) => `<b title="${d.name}：${d.desc}">${d.icon}${n > 1 ? `<sub>×${n}</sub>` : ''}</b>`).join('');
  const items = itemShelf();
  const perms = permShelf();
  const combos = C.COMBOS.filter((_, i) => hasCombo(i));
  $('souvenirs').innerHTML = `<span>紀念品架</span><div class="shelf">${items.length ? icons(items) : '<span class="muted">—</span>'}${perms.length ? `<i class="sep"></i><span class="permrow">${icons(perms)}</span>` : ''}</div>${combos.length ? `<em>${combos.map((c) => `✨${c.name}`).join(' ')}</em>` : ''}`;
  let buffHtml = '';
  for (const [k, n] of Object.entries(G.buffs)) {
    if (n <= 0) continue;
    const e = CONSUMABLES[k];
    buffHtml += `<div class="buff" style="--c:${e.color}"><b>${e.name}</b><span>${e.desc.replace(/^接下來 \d+ 投|^下一投/, '').replace(/^，/, '')}</span><em>剩 ${n} 投</em></div>`;
  }
  if (G.penalty) buffHtml += `<div class="buff burp"><b>${G.penalty.name}</b><span>${G.penalty.desc}</span></div>`;
  $('buffs').innerHTML = buffHtml;
  $('focus-chip').classList.toggle('hidden', !G.focus || G.phase !== 'play');
  $('hud').classList.toggle('hidden', G.phase === 'title' || G.phase === 'end');
}

function updatePowerMeter(aim) {
  const pm = $('power');
  pm.classList.toggle('focus', !!G.focus);
  let capPct;
  const cap = maxDist();
  if (G.focus) {
    const dx = G.focus.x - ORIGIN.x;
    const capDepth = Math.sqrt(Math.max(0, cap * cap - dx * dx));
    capPct = clamp((capDepth - (ORIGIN.z - G.focus.z)) / (2 * THROW.focusDepth) + 0.5, 0, 1) * 100;
  } else capPct = clamp((cap - THROW.pullMin) / (Math.max(THROW.pullMax, cap) - THROW.pullMin), 0, 1) ** (1 / THROW.pullCurve) * 100;
  $('power-cap').style.bottom = `${capPct}%`;
  pm.classList.toggle('boosted', G.buffs.soda > 0);
  const fill = $('power-fill');
  if (aim) {
    fill.style.height = `${aim.pull * 100}%`;
    fill.classList.toggle('over', aim.capped);
  } else {
    fill.style.height = '0%';
    fill.classList.remove('over');
  }
}

$('mute').onclick = () => {
  const m = sfx.toggleMute();
  $('mute').textContent = m ? '🔇' : '🔊';
};
$('focus-chip').onclick = () => {
  G.focus = null;
  sfx.pop();
};

// ── 物品提示框（滑鼠停留 / 手機長按 / 望遠鏡準星）──

function prizeAtScreen(px, py) {
  let best = null;
  let bestD = Infinity;
  for (const pr of G.prizes) {
    if (!pr.alive) continue;
    const c = toScreen(new THREE.Vector3(pr.x, (pr.baseY + pr.top) / 2, pr.z));
    if (c.behind) continue;
    const edge = toScreen(new THREE.Vector3(pr.x + pr.r, (pr.baseY + pr.top) / 2, pr.z));
    const rpx = Math.max(12, Math.abs(edge.x - c.x) * 1.3);
    const d = Math.hypot(px - c.x, py - c.y);
    if (d < rpx && d < bestD) {
      best = pr;
      bestD = d;
    }
  }
  return best;
}
function prizeNear(x, z, maxD) {
  let best = null;
  let bd = maxD;
  for (const pr of G.prizes) {
    if (!pr.alive) continue;
    const d = Math.hypot(pr.x - x, pr.z - z);
    if (d < bd) {
      bd = d;
      best = pr;
    }
  }
  return best;
}

function difficulty(pr) {
  const tol = S().rin - pr.r;
  if (tol >= 0.1) return '好套';
  if (tol >= 0.065) return '普通';
  return '難套';
}

function showTip(pr, px, py) {
  const tip = $('tip');
  if (!pr) {
    tip.classList.add('hidden');
    return;
  }
  const def = pr.def;
  let body = '';
  if (def.kind === 'normal') body = `<p>一般獎品・結算換 <b>$${def.value}</b></p>${def.note ? `<p class="muted">${def.note}</p>` : ''}`;
  else if (def.kind === 'obstacle') body = `<p class="muted">${def.note}</p>`;
  else if (def.kind === 'consumable') {
    const c = CONSUMABLES[def.effect];
    body = `<p class="tag c1">① 消耗品・套到立刻吃</p><p>${c.desc}</p><p class="muted">副作用：${c.side}</p>`;
  } else if (def.kind === 'souvenir') {
    const stat = isStat(pr.souvenirId);
    const have = stat ? permCount(pr.souvenirId) : owned(pr.souvenirId);
    body = `<p class="tag ${stat ? 'c3' : 'c2'}">${stat ? '③ 永久紀念品・帶回家' : '② 強化道具・這一趟有效'}</p><p>${pr.sdef.desc}</p><p class="muted">套到就是你的，不換錢${have ? `・已有 ${have} 個` : ''}</p>`;
  }
  const ang = Math.abs(Math.atan2(pr.x - ORIGIN.x, ORIGIN.z - pr.z));
  const turn = ang > rad(THROW.maxYawDeg) && def.kind !== 'obstacle' ? `<p class="warn">角度不夠：往${pr.x > ORIGIN.x ? '右' : '左'}走過去才丟得到</p>` : '';
  const reach = distTo(pr.x, pr.z) > maxDist() && def.kind !== 'obstacle' ? '<p class="warn">現在力氣不夠，丟不到這裡</p>' : '';
  const diff = def.kind === 'obstacle' ? '套不進' : difficulty(pr);
  tip.innerHTML = `<b>${def.kind === 'souvenir' ? `${pr.sdef.icon} ${pr.sdef.name}` : def.name}</b><span class="diff">${diff}</span>${body}${reach}${turn}`;
  tip.classList.remove('hidden');
  const w = tip.offsetWidth;
  const h = tip.offsetHeight;
  tip.style.left = `${clamp(px + 16, 8, window.innerWidth - w - 8)}px`;
  tip.style.top = `${clamp(py - h - 12, 8, window.innerHeight - h - 8)}px`;
}

// ───────────────────────── 望遠鏡 ─────────────────────────

const SCOPE_POS = new THREE.Vector3(0, 2.6, 2.2);

function scopeAimFromPointer(px, py) {
  const fx = clamp(px / window.innerWidth, 0, 1);
  const fy = clamp(py / window.innerHeight, 0, 1);
  G.scope.look.set(lerp(-WALL.x + 0.3, WALL.x - 0.3, fx), PH, lerp(fieldEndZ() + 0.4, LAYER.z0 - 0.3, fy));
}

function scopeOn(px, py, toggle = false) {
  if (G.phase !== 'play' || G.rings.length || CAM.mode !== 'home') return;
  if (drag) endDrag(false);
  G.scope.on = true;
  G.scope.toggle = toggle;
  if (toggle) {
    // 手機：從焦點或第 4 層附近開始，拖曳平移
    const f = G.focus;
    G.scope.look.set(f ? f.x : 0, PH, f ? f.z : (C.layerFront(4) + C.layerBack(4)) / 2);
  } else scopeAimFromPointer(px, py);
  scene.fog.near = 60;
  scene.fog.far = 140;
  $('scope-ui').classList.remove('hidden');
  $('scope-ui').classList.toggle('touch', toggle);
  $('hint').classList.add('hidden');
  sfx.clack();
}
function scopeOff() {
  if (!G.scope.on) return;
  G.scope.on = false;
  scene.fog.near = FOG.near;
  scene.fog.far = FOG.far;
  $('scope-ui').classList.add('hidden');
  showTip(null);
}
function setFocusFromScope() {
  const L = G.scope.look;
  const pr = prizeNear(L.x, L.z, 0.4);
  G.focus = pr ? { x: pr.x, z: pr.z } : { x: L.x, z: L.z };
  walkTo(G.focus.x);
  sfx.pop();
  floatText('📍 焦點設定！', null, 'gold');
}

// 焦點旗子（場景裡）
const focusFlag = (() => {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.1, 0.25), transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.01;
  g.add(ring);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd })).translateY(0.45));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.45, 0.1), side: THREE.DoubleSide }));
  flag.position.set(0.14, 0.8, 0);
  g.add(flag);
  g.visible = false;
  scene.add(g);
  return g;
})();

// ── 投擲範圍扇形：目前力氣（黃）＋喝汽水能多到哪（藍）；被左右牆切掉 ──
renderer.localClippingEnabled = true;
const wallClip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), WALL.x), new THREE.Plane(new THREE.Vector3(-1, 0, 0), WALL.x)];
const fanMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, clippingPlanes: wallClip });
const FAN_COL = { base: new THREE.Color(0xffe08a), baseEdge: new THREE.Color(2.0, 1.6, 0.6), boost: new THREE.Color(0x7fe0ff), boostEdge: new THREE.Color(0.6, 1.7, 2.3) };
const rangeFan = {
  group: new THREE.Group(),
  key: '',
  fill: fanMat(FAN_COL.base, 0.07),
  edge: fanMat(FAN_COL.baseEdge, 0.85),
  side: fanMat(new THREE.Color(1, 0.9, 0.65), 0.28),
  extFill: fanMat(FAN_COL.boost, 0.05),
  extEdge: fanMat(FAN_COL.boostEdge, 0.55),
  meshes: [],
};
rangeFan.group.position.set(ORIGIN.x, PH + 0.012, ORIGIN.z);
scene.add(rangeFan.group);
const extLabel = (() => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(10,30,50,0.75)';
  ctx.beginPath();
  ctx.roundRect(4, 4, 504, 88, 44);
  ctx.fill();
  ctx.fillStyle = '#9fe8ff';
  ctx.font = 'bold 48px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🥤 喝汽水可以到這裡', 256, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  sp.scale.set(1.9, 0.36, 1);
  sp.renderOrder = 5;
  rangeFan.group.add(sp);
  return sp;
})();
function sectorGeo(r0, r1) {
  const yaw = rad(THROW.maxYawDeg);
  const g = new THREE.RingGeometry(r0, r1, 40, 1, Math.PI / 2 - yaw, 2 * yaw);
  g.rotateX(-Math.PI / 2);
  return g;
}
function updateRangeFan() {
  const cur = maxDist();
  const boosted = G.buffs.soda > 0 || G.buffs.energy > 0;
  const pot = G.buffs.soda > 0 ? cur : layersToDist(reachLayers() + sodaBonus());
  const key = `${cur.toFixed(2)}|${pot.toFixed(2)}|${boosted}`;
  if (key !== rangeFan.key) {
    rangeFan.key = key;
    for (const m of rangeFan.meshes) {
      rangeFan.group.remove(m);
      m.geometry.dispose();
    }
    rangeFan.meshes = [];
    const add = (geo, mat) => {
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = 2;
      rangeFan.group.add(m);
      rangeFan.meshes.push(m);
    };
    rangeFan.fill.color.copy(boosted ? FAN_COL.boost : FAN_COL.base);
    rangeFan.edge.color.copy(boosted ? FAN_COL.boostEdge : FAN_COL.baseEdge);
    add(sectorGeo(cur - 0.07, cur), rangeFan.edge);
    const r0 = ORIGIN.z - LAYER.z0 + 0.05;
    for (const sg of [-1, 1]) add(wedge(r0, cur, sg * rad(THROW.maxYawDeg), 0.0025), rangeFan.side);
    extLabel.visible = pot > cur + 0.1;
    if (extLabel.visible) {
      add(sectorGeo(pot - 0.05, pot), rangeFan.extEdge);
      extLabel.position.set(0, 0.32, -pot + 0.2);
    }
  }
  rangeFan.group.visible = G.phase === 'play';
  const aiming = drag && drag.moved && !drag.tipOnly;
  rangeFan.fill.opacity = aiming ? 0.15 : 0.06;
  rangeFan.extFill.opacity = aiming ? 0.09 : 0.04;
}

// ── 手抖扇形：瞄準方向 + 落點範圍（±2σ，大約 95% 的投擲會落在亮區裡）──
const aimFan = {
  group: new THREE.Group(),
  cone: fanMat(new THREE.Color(1, 0.95, 0.8), 0.1),
  zone: fanMat(new THREE.Color(1.6, 1.4, 0.5), 0.35),
  edge: fanMat(new THREE.Color(2.2, 1.9, 0.7), 0.95),
  meshes: [],
};
aimFan.group.position.set(ORIGIN.x, PH + 0.016, ORIGIN.z);
aimFan.group.visible = false;
scene.add(aimFan.group);
function wedge(r0, r1, phi, half) {
  const g = new THREE.RingGeometry(r0, r1, 20, 1, Math.PI / 2 - phi - half, 2 * half);
  g.rotateX(-Math.PI / 2);
  return g;
}
function updateAimFan(aim) {
  for (const m of aimFan.meshes) {
    aimFan.group.remove(m);
    m.geometry.dispose();
  }
  aimFan.meshes = [];
  aimFan.group.visible = !!aim;
  zoneEl.visible = !!aim;
  if (!aim) return;
  const { sd, sx } = jitterSigma(aim.depth);
  const phi = Math.atan2(aim.tx - ORIGIN.x, aim.depth);
  const half = Math.atan2(2 * sx, aim.dist);
  const r0 = Math.min(ORIGIN.z - LAYER.z0 + 0.05, aim.dist * 0.5);
  const near = Math.max(r0, aim.dist - 2 * sd);
  const shaky = (G.penalty?.jitter || 1) > 1;
  aimFan.cone.color.copy(shaky ? new THREE.Color(1.6, 0.5, 0.4) : new THREE.Color(1, 0.95, 0.8));
  zoneEl.fill.color.copy(shaky ? new THREE.Color(2, 0.5, 0.4) : new THREE.Color(1.6, 1.4, 0.5));
  zoneEl.edge.color.copy(shaky ? new THREE.Color(2.4, 0.6, 0.5) : new THREE.Color(2.2, 1.9, 0.7));
  // 從腳下延伸到落點範圍的方向扇形
  const m = new THREE.Mesh(wedge(r0, near, phi, half), aimFan.cone);
  m.renderOrder = 3;
  aimFan.group.add(m);
  aimFan.meshes.push(m);
  // 落點範圍：橢圓，左右寬 ±2σx、前後長 ±2σd（約 95% 的投擲會落在裡面），越遠越大
  const { y1 } = launchVelocity(aim.tx, aim.tz);
  zoneEl.group.position.set(aim.tx, y1 + 0.012, aim.tz);
  zoneEl.group.rotation.y = -phi;
  zoneEl.shape.scale.set(Math.max(0.03, 2 * sx), Math.max(0.03, 2 * sd), 1);
}

// 落點橢圓（不被物品擋住，主畫面與子母畫面都看得到）
const zoneEl = (() => {
  const group = new THREE.Group();
  const shape = new THREE.Group();
  shape.rotation.x = -Math.PI / 2; // 平躺：本地 x＝左右、本地 y＝前後
  group.add(shape);
  const mk = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest: false, side: THREE.DoubleSide, clippingPlanes: wallClip });
  const fill = mk(new THREE.Color(1.6, 1.4, 0.5), 0.3);
  const edge = mk(new THREE.Color(2.2, 1.9, 0.7), 0.95);
  const dot = mk(new THREE.Color(2.2, 2.2, 2.2), 0.95);
  const add = (geo, mat, parent) => {
    const o = new THREE.Mesh(geo, mat);
    o.renderOrder = 9;
    parent.add(o);
    return o;
  };
  add(new THREE.CircleGeometry(1, 40), fill, shape);
  add(new THREE.RingGeometry(0.9, 1, 48), edge, shape);
  const d = add(new THREE.CircleGeometry(0.025, 12), dot, group);
  d.rotation.x = -Math.PI / 2;
  group.visible = false;
  scene.add(group);
  return { group, shape, fill, edge, get visible() { return group.visible; }, set visible(v) { group.visible = v; } };
})();

// ── 投擲痕跡：瞄準點（白圈）→ 實際落點（綠＝套中、紅＝沒中），保留最近 3 投 ──
const traces = [];
const traceAimGeo = new THREE.RingGeometry(0.09, 0.12, 24).rotateX(-Math.PI / 2);
const traceLandGeo = new THREE.CircleGeometry(0.065, 16).rotateX(-Math.PI / 2);
const TRACE_FADE = [1, 0.5, 0.25];
function clearTraces() {
  for (const t of traces) {
    scene.remove(t.group);
    t.lineGeo.dispose();
    t.mats.forEach((m) => m.dispose());
  }
  traces.length = 0;
  G.lastThrow = null;
}
function recordTrace(r, caught) {
  const t = r.trace;
  if (!t) return;
  r.trace = null;
  const land = t.land || { x: r.pos.x, z: r.pos.z };
  const yA = surfaceAt(t.aim.x, t.aim.z) + 0.022;
  const yL = surfaceAt(land.x, land.z) + 0.024;
  const g = new THREE.Group();
  const mk = (color, base) => {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: base, depthWrite: false, side: THREE.DoubleSide });
    m.userData.base = base;
    return m;
  };
  const aimMat = mk(new THREE.Color(1.6, 1.6, 1.6), 0.95);
  const landMat = mk(caught ? new THREE.Color(0.5, 2.2, 0.7) : new THREE.Color(2.4, 0.5, 0.4), 0.95);
  const lineMat = new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.07, gapSize: 0.05, transparent: true, opacity: 0.8, depthWrite: false });
  lineMat.userData.base = 0.8;
  const a = new THREE.Mesh(traceAimGeo, aimMat);
  a.position.set(t.aim.x, yA, t.aim.z);
  const l = new THREE.Mesh(traceLandGeo, landMat);
  l.position.set(land.x, yL, land.z);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([a.position.clone(), l.position.clone()]);
  const line = new THREE.Line(lineGeo, lineMat);
  line.computeLineDistances();
  [a, l, line].forEach((o) => {
    o.renderOrder = 4;
    g.add(o);
  });
  scene.add(g);
  traces.unshift({ group: g, lineGeo, mats: [aimMat, landMat, lineMat] });
  while (traces.length > TRACE_FADE.length) {
    const o = traces.pop();
    scene.remove(o.group);
    o.lineGeo.dispose();
    o.mats.forEach((m) => m.dispose());
  }
  traces.forEach((tr, i) => tr.mats.forEach((m) => (m.opacity = m.userData.base * TRACE_FADE[i])));
  // 拆解：手抖（隨機）vs 風／其他（固定，可以修正）
  const fwd = (v) => v.x * Math.sin(t.phi) - v.z * Math.cos(t.phi);
  const lat = (v) => v.x * Math.cos(t.phi) + v.z * Math.sin(t.phi);
  const jit = { x: t.jit.x - t.aim.x, z: t.jit.z - t.aim.z };
  const env = { x: land.x - t.jit.x, z: land.z - t.jit.z };
  G.lastThrow = { caught, shake: { f: fwd(jit), l: lat(jit) }, env: { f: fwd(env), l: lat(env) } };
}

function lastThrowHtml() {
  const L = G.lastThrow;
  if (!L) return '<span>上一投</span><div class="muted">還沒投。地上會留下瞄準點（白圈）和落點</div>';
  const cm = (v) => Math.round(Math.abs(v) * 100);
  const dir = (f, l, eps) => {
    const parts = [];
    if (Math.abs(l) >= eps) parts.push(`${l > 0 ? '偏右' : '偏左'} ${cm(l)}cm`);
    if (Math.abs(f) >= eps) parts.push(`${f > 0 ? '偏遠' : '偏近'} ${cm(f)}cm`);
    return parts.join('・') || '幾乎沒有';
  };
  const fixParts = [];
  if (Math.abs(L.env.l) >= 0.06) fixParts.push(`往${L.env.l > 0 ? '左' : '右'}修 ${cm(L.env.l)}cm`);
  if (Math.abs(L.env.f) >= 0.08) fixParts.push(`往${L.env.f > 0 ? '近' : '遠'}修 ${cm(L.env.f)}cm`);
  const fix = fixParts.length ? `<em>下一投瞄準：${fixParts.join('、')}</em>` : '<em class="ok">偏差主要是手抖（每次隨機），瞄準不用改</em>';
  return `<span>上一投 ${L.caught ? '✅ 套中' : '❌ 沒中'}</span><div>手抖：${dir(L.shake.f, L.shake.l, 0.02)}</div><div>風／其他：${dir(L.env.f, L.env.l, 0.04)}</div>${fix}`;
}

// ── 子母畫面：瞄深處時自動出現，看得到落點圈（只有子畫面看得到，layer 1）──
const pipCam = new THREE.PerspectiveCamera(42, 4 / 3, 0.05, 60);
pipCam.layers.enable(1);
const pipRect = { x: 0, y: 0, w: 0, h: 0 };
function layoutPip() {
  const w = Math.round(Math.min(320, window.innerWidth * 0.42));
  const h = Math.round(w * 0.72);
  pipRect.w = w;
  pipRect.h = h;
  pipRect.x = window.innerWidth - w - 16;
  pipRect.y = 112; // 距離上緣（CSS 座標），避開右上角的焦點標籤
  const el = $('pip');
  el.style.left = `${pipRect.x}px`;
  el.style.top = `${pipRect.y}px`;
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
  pipCam.aspect = w / h;
  pipCam.updateProjectionMatrix();
}
const landMarker = new THREE.Mesh(
  new THREE.RingGeometry(0.85, 1, 40),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.2, 0.6), transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthTest: false }),
);
landMarker.rotation.x = -Math.PI / 2;
landMarker.layers.set(1);
landMarker.renderOrder = 10;
landMarker.visible = false;
scene.add(landMarker);
const landDot = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), landMarker.material);
landDot.rotation.x = -Math.PI / 2;
landDot.layers.set(1);
landDot.renderOrder = 10;
scene.add(landDot);
let pipOn = false;

// ───────────────────────── 鏡頭（一般 / 跟拍 / 揭幕秀 / 望遠鏡）─────────────────────────

const CAM = { mode: 'home', t: 0, pos: CAM_POS.clone(), look: CAM_LOOK.clone(), ring: null, target: null, showZ: 0, holdPos: new THREE.Vector3(), holdLook: new THREE.Vector3() };
const wantPos = new THREE.Vector3();
const wantLook = new THREE.Vector3();

function updateCamera(dt) {
  let k = 1 - Math.exp(-dt * 6);
  let fov = baseFov;
  if (G.scope.on) {
    wantPos.copy(SCOPE_POS);
    wantLook.copy(G.scope.look);
    fov = baseFov / S().zoom;
    k = 1 - Math.exp(-dt * 12);
  } else {
    switch (CAM.mode) {
      case 'follow': {
        const r = CAM.ring;
        const tgt = CAM.target;
        if (!r || r.done) {
          CAM.mode = 'hold';
          CAM.t = 0;
          CAM.holdPos.copy(CAM.pos);
          CAM.holdLook.copy(CAM.look);
          wantPos.copy(CAM.pos);
          wantLook.copy(CAM.look);
          break;
        }
        const near = Math.hypot(r.pos.x - tgt.x, r.pos.z - tgt.z) < 4.5;
        if (r.state !== 'flying' || (r.vel.y < 0 && near)) {
          // 落下時切成俯視特寫
          wantPos.set(tgt.x * 0.6, tgt.y + 2.3, tgt.z + 2.0);
          wantLook.set(r.pos.x, PH, r.pos.z);
          k = 1 - Math.exp(-dt * 5);
        } else {
          wantPos.set(r.pos.x * 0.5, r.pos.y + 0.9, r.pos.z + 2.8);
          wantLook.set(r.pos.x, r.pos.y - 0.4, r.pos.z - 3);
          k = 1 - Math.exp(-dt * 9);
        }
        break;
      }
      case 'hold':
        CAM.t += dt;
        wantPos.copy(CAM.holdPos);
        wantLook.copy(CAM.holdLook);
        if (CAM.t > 0.8) CAM.mode = 'return';
        break;
      case 'show': {
        CAM.t += dt;
        wantPos.set(0, 3.0, CAM.showZ + 9);
        wantLook.set(0, 1.4, CAM.showZ - 4);
        k = 1 - Math.exp(-dt * 2.5);
        if (CAM.t > 3.4) CAM.mode = 'return';
        break;
      }
      case 'return':
        wantPos.copy(CAM_POS);
        wantLook.copy(CAM_LOOK);
        k = 1 - Math.exp(-dt * 7);
        if (CAM.pos.distanceTo(CAM_POS) < 0.03 && CAM.look.distanceTo(CAM_LOOK) < 0.05) CAM.mode = 'home';
        break;
      default:
        wantPos.copy(CAM_POS);
        wantLook.copy(CAM_LOOK);
        k = 1;
    }
  }
  CAM.pos.lerp(wantPos, k);
  CAM.look.lerp(wantLook, k);
  camera.position.copy(CAM.pos);
  if (G.shake > 0) {
    const m = G.shake * 0.1;
    camera.position.x += (Math.random() - 0.5) * m;
    camera.position.y += (Math.random() - 0.5) * m;
  }
  camera.lookAt(CAM.look);
  const nf = lerp(camera.fov, fov, G.scope.on || Math.abs(camera.fov - fov) > 0.05 ? 1 - Math.exp(-dt * 14) : 1);
  if (Math.abs(nf - camera.fov) > 1e-4) {
    camera.fov = nf;
    camera.updateProjectionMatrix();
  }
}

// 跟拍中點一下：直接快轉到結果
function skipFollow() {
  for (let i = 0; i < 900 && G.rings.length; i++) for (const r of G.rings.slice()) updateRing(r, 1 / 60);
  CAM.mode = 'return';
}

// ───────────────────────── 輸入 ─────────────────────────

let drag = null;
const previewN = 22;
const previewGeo = new THREE.BufferGeometry();
previewGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(previewN * 3), 3));
const previewMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.9, depthWrite: false });
const preview = new THREE.Points(previewGeo, previewMat);
preview.visible = false;
preview.layers.enable(1);
scene.add(preview);

const HAND = new THREE.Vector3(0.0, 1.25, 1.0);
const handRing = M.buildRing(RING.innerRadius, RING.tube);
handRing.position.copy(HAND);
scene.add(handRing);

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  if (G.phase !== 'play' || G.paused) return;
  $('hint').classList.add('hidden');
  // 跟拍 / 揭幕中：點一下跳過
  if (CAM.mode === 'follow' || CAM.mode === 'hold') {
    skipFollow();
    return;
  }
  if (e.button === 2) {
    scopeOn(e.clientX, e.clientY);
    return;
  }
  if (G.scope.on) {
    if (G.scope.toggle) {
      G.scope.pan = { x: e.clientX, y: e.clientY, moved: false };
      canvas.setPointerCapture(e.pointerId);
    } else if (e.button === 0) setFocusFromScope();
    return;
  }
  drag = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, tipOnly: false, moved: false, ...dragScales(e.clientY) };
  canvas.setPointerCapture(e.pointerId);
  const d = drag;
  d.timer = setTimeout(() => {
    if (drag === d && !d.moved) {
      const pr = prizeAtScreen(d.x0, d.y0);
      if (pr) {
        d.tipOnly = true;
        showTip(pr, d.x0, d.y0);
      }
    }
  }, 400);
});
canvas.addEventListener('pointermove', (e) => {
  G.scope.px = e.clientX;
  G.scope.py = e.clientY;
  if (G.scope.on) {
    if (G.scope.toggle) {
      const p = G.scope.pan;
      if (p) {
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (Math.hypot(dx, dy) > 6) p.moved = true;
        p.x = e.clientX;
        p.y = e.clientY;
        const L = G.scope.look;
        L.x = clamp(L.x - dx * 0.012, -WALL.x + 0.3, WALL.x - 0.3);
        L.z = clamp(L.z + dy * 0.05, fieldEndZ() + 0.4, LAYER.z0 - 0.3);
      }
    } else scopeAimFromPointer(e.clientX, e.clientY);
    return;
  }
  if (!drag) {
    if (e.pointerType === 'mouse' && G.phase === 'play' && !G.paused && CAM.mode === 'home') showTip(prizeAtScreen(e.clientX, e.clientY), e.clientX, e.clientY);
    return;
  }
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 10) {
    drag.moved = true;
    if (!drag.tipOnly) showTip(null);
  }
});
const endDrag = (fire) => {
  if (!drag) return;
  const d = drag;
  clearTimeout(d.timer);
  drag = null;
  preview.visible = false;
  $('band').classList.add('hidden');
  updatePowerMeter(null);
  if (d.tipOnly) {
    setTimeout(() => showTip(null), 1200);
    return;
  }
  const aim = dragToAim(d);
  if (fire && d.y - d.y0 > THROW.fireMinPx && canThrow()) throwRing(aim);
};
canvas.addEventListener('pointerup', (e) => {
  if (e.button === 2) {
    if (!G.scope.toggle) scopeOff();
    return;
  }
  if (G.scope.on && G.scope.toggle && G.scope.pan) {
    const p = G.scope.pan;
    G.scope.pan = null;
    if (!p.moved) {
      setFocusFromScope();
      scopeOff();
    }
    return;
  }
  endDrag(true);
});
canvas.addEventListener('pointercancel', () => endDrag(false));
canvas.addEventListener('pointerleave', (e) => {
  if (!drag && e.pointerType === 'mouse') showTip(null);
});
window.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat) return;
  e.preventDefault();
  if (G.phase === 'play' && (CAM.mode === 'follow' || CAM.mode === 'hold')) {
    skipFollow();
    return;
  }
  scopeOn(G.scope.px || window.innerWidth / 2, G.scope.py || window.innerHeight / 2);
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && !G.scope.toggle) scopeOff();
});
window.addEventListener('blur', () => {
  if (!G.scope.toggle) scopeOff();
});
$('scope-btn').onclick = () => {
  if (G.scope.on) scopeOff();
  else scopeOn(0, 0, true);
};

function updateAim() {
  pipOn = false;
  landMarker.visible = false;
  landDot.visible = false;
  if (!drag || drag.tipOnly || !drag.moved || !canThrow()) {
    updateAimFan(null);
    if (drag && !drag.tipOnly && !canThrow() && G.phase !== 'play') endDrag(false);
    updatePowerMeter(null);
    preview.visible = false;
    $('band').classList.add('hidden');
    return;
  }
  const aim = dragToAim(drag);
  updatePowerMeter(aim);
  const band = $('band');
  band.classList.remove('hidden');
  const line = band.querySelector('line');
  line.setAttribute('x1', drag.x0);
  line.setAttribute('y1', drag.y0);
  line.setAttribute('x2', drag.x);
  line.setAttribute('y2', drag.y);
  // 空中軌跡已移除，改看地上的落點範圍（橢圓）
  const showZone = S().showZone;
  preview.visible = false;
  updateAimFan(showZone ? aim : null);
  if (showZone) {
    zoneEl.edge.color.copy(aim.capped ? new THREE.Color(2.4, 0.5, 0.4) : zoneEl.edge.color);
  }
  handRing.rotation.y = Math.atan2(-(aim.tx - ORIGIN.x), aim.depth);
  handRing.position.set(HAND.x, HAND.y - aim.pull * 0.12, HAND.z + aim.pull * 0.2);
  // 深處：子母畫面 + 落點圈
  if (aim.dist > THROW.deepFrom && showZone) {
    pipOn = true;
    pipCam.position.set(aim.tx * 0.7, PH + 3.0, aim.tz + 2.4);
    pipCam.lookAt(aim.tx, PH, aim.tz - 0.2);
  }
}


// ───────────────────────── 走位（沿著繩子左右走）─────────────────────────

const keys = { left: false, right: false };
const playerMark = (() => {
  const g = new THREE.Group();
  const tri = new THREE.Mesh(new THREE.CircleGeometry(0.22, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.4, 0.4), transparent: true, opacity: 0.7, depthWrite: false }));
  tri.rotation.x = -Math.PI / 2;
  tri.rotation.z = Math.PI / 2; // 尖端朝前
  g.add(tri);
  g.position.set(0, 0.01, 0.45);
  scene.add(g);
  return g;
})();
const canWalk = () => G.phase === 'play' && G.rings.length === 0 && CAM.mode === 'home' && !G.scope.on;
function walkTo(x) {
  G.walkTo = clamp(x, -C.WALK.maxX, C.WALK.maxX);
}
function updateWalk(dt) {
  const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  let moving = false;
  if (canWalk()) {
    if (dir) {
      G.walkTo = null;
      G.px += dir * C.WALK.speed * dt;
      moving = true;
    } else if (G.walkTo != null) {
      const d = G.walkTo - G.px;
      const st = C.WALK.autoSpeed * dt;
      if (Math.abs(d) <= st) {
        G.px = G.walkTo;
        G.walkTo = null;
      } else G.px += Math.sign(d) * st;
      moving = true;
    }
  }
  G.px = clamp(G.px, -C.WALK.maxX, C.WALK.maxX);
  ORIGIN.x = G.px;
  CAM_POS.x = G.px;
  CAM_LOOK.x = G.px;
  SCOPE_POS.x = G.px;
  HAND.x = G.px;
  rangeFan.group.position.x = G.px;
  aimFan.group.position.x = G.px;
  playerMark.position.x = G.px;
  playerMark.visible = G.phase === 'play';
  if (moving && Math.floor(elapsed * 4) !== Math.floor((elapsed - dt) * 4)) sfx.clack();
}
const keyDir = (e) => (['KeyA', 'ArrowLeft'].includes(e.code) ? 'left' : ['KeyD', 'ArrowRight'].includes(e.code) ? 'right' : null);
window.addEventListener('keydown', (e) => {
  const k = keyDir(e);
  if (k) {
    keys[k] = true;
    e.preventDefault();
  }
});
window.addEventListener('keyup', (e) => {
  const k = keyDir(e);
  if (k) keys[k] = false;
});
for (const [id, k] of [['walk-l', 'left'], ['walk-r', 'right']]) {
  const b = $(id);
  const on = (e) => {
    e.preventDefault();
    keys[k] = true;
  };
  const off = () => (keys[k] = false);
  b.addEventListener('pointerdown', on);
  b.addEventListener('pointerup', off);
  b.addEventListener('pointerleave', off);
  b.addEventListener('pointercancel', off);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ───────────────────────── 主迴圈 ─────────────────────────

let last = performance.now();
let elapsed = 0;

function update(dt) {
  elapsed += dt;
  const frozen = trapsFrozen();

  // 擺槌
  if (pendulum) {
    if (!frozen) G.pendT += dt;
    pendulum.userData.arm.rotation.z = pendulumBob().a;
  }
  // 電風扇與風
  if (fan && !frozen) fan.userData.blades.rotation.x += dt * (12 + G.fanLevel * 10);
  if (windParticles.visible && !frozen) {
    const arr = windParticles.geometry.attributes.position.array;
    const sp = 1.2 + wind() * 3;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] += sp * dt * (0.7 + ((i * 7) % 5) * 0.12);
      if (arr[i] > WALL.x) arr[i] = -WALL.x;
    }
    windParticles.geometry.attributes.position.needsUpdate = true;
  }

  for (const r of G.rings.slice()) updateRing(r, dt);

  // 布幕拉起動畫
  for (const c of curtains) {
    const u = c.userData;
    if (u.raise < 0) continue;
    u.raise = Math.min(1, u.raise + dt / 2.4);
    const e = u.raise * u.raise * (3 - 2 * u.raise);
    u.cloth.scale.y = 1 - e * 0.92;
    u.cloth.position.y = C.CURTAIN.height + e * 0.6;
    u.sign.visible = e < 0.2;
    if (u.raise >= 1) u.raise = -2; // 完成（保持拉起）
  }

  // 獎品待機動畫
  for (const pr of G.prizes) {
    const inner = pr.group.children[0];
    if (pr.wobble > 0) {
      pr.wobble = Math.max(0, pr.wobble - dt * 1.8);
      inner.rotation.z = Math.sin(elapsed * 28) * 0.12 * pr.wobble;
    }
    if (pr.key === 'souvenir' || pr.key === 'goldbar') {
      const sp = inner.getObjectByName('sparkle');
      if (sp) sp.position.y = (pr.key === 'souvenir' ? 0.3 : 0.32) + Math.sin(elapsed * 3 + pr.phase) * 0.04;
    }
  }
  // 套中的獎品飛走（飛回玩家腳邊）
  G.flyingPrizes = G.flyingPrizes.filter((f) => {
    f.t += dt;
    const k = clamp(f.t / 0.9, 0, 1);
    const p = f.from.clone().lerp(new THREE.Vector3(ORIGIN.x, 0.9, 1.4), k * k);
    p.y += Math.sin(k * Math.PI) * 1.0;
    f.group.position.copy(p);
    f.ring.position.set(p.x, p.y + 0.04, p.z);
    f.group.scale.setScalar(1 - k * 0.7);
    f.ring.scale.setScalar(1 - k * 0.7);
    if (k >= 1) {
      scene.remove(f.group);
      scene.remove(f.ring);
      return false;
    }
    return true;
  });
  // 沒套中的圈慢慢消失
  G.deadRings = G.deadRings.filter((d) => {
    d.t += dt;
    if (d.t > 1.4) {
      const k = clamp((d.t - 1.4) / 0.8, 0, 1);
      d.group.scale.setScalar(1 - k);
      if (k >= 1) {
        scene.remove(d.group);
        return false;
      }
    }
    return true;
  });

  // 老闆
  const ud = boss.userData;
  if (G.bossMode === 'sleep') {
    ud.head.rotation.x = 0.25 + Math.sin(elapsed * 1.2) * 0.06;
    ud.eyes.forEach((e) => (e.scale.y = 0.15));
    if (bubbleAge > 4 && G.phase === 'play' && CAM.mode === 'home') say('sleep', 1, true);
  } else {
    ud.eyes.forEach((e) => (e.scale.y = G.buffs.tofu > 0 ? 0.3 : 1));
    const r0 = G.rings[0];
    const target = r0 ? clamp((r0.pos.z - boss.position.z) * 0.12, -0.7, 0.7) : 0;
    ud.head.rotation.y = lerp(ud.head.rotation.y, target, 0.1);
    if (G.bossMode === 'shades') {
      ud.head.rotation.x = Math.sin(elapsed * 9) * 0.12;
      ud.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (0.6 + Math.sin(elapsed * 9 + i * Math.PI) * 0.5)));
    } else {
      ud.head.rotation.x = Math.sin(elapsed * 0.8) * 0.03;
      ud.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (G.buffs.tofu > 0 && i === 0 ? 1.6 : 0.25)));
    }
  }
  ud.pole.rotation.z = 0.5 + Math.sin(elapsed * 0.9) * 0.05;
  if (G.fanLevel >= 2 && !frozen) {
    const w = ud.wig;
    if (G.fanLevel >= 3) {
      if (w.visible) {
        w.position.x += dt * 2.5;
        w.position.y += dt * 0.8;
        w.rotation.z += dt * 6;
        if (w.position.x > 6) w.visible = false;
      }
    } else {
      w.position.x = Math.sin(elapsed * 14) * 0.04 + 0.05;
      w.rotation.z = Math.sin(elapsed * 14) * 0.15;
    }
  }
  boss.position.y = G.bossMode === 'sleep' ? Math.sin(elapsed * 1.2) * 0.02 : 0;
  if (aunt.visible) {
    const au = aunt.userData;
    au.head.rotation.x = Math.sin(elapsed * 1.7) * 0.05;
    au.arms[1].rotation.z = 0.4 + Math.sin(elapsed * 3) * 0.3; // 搧風
  }

  // 手上的圈
  handRing.visible = canThrow() || (G.phase === 'play' && G.scope.on);
  if (!drag || drag.tipOnly || !drag.moved) {
    handRing.position.set(HAND.x, HAND.y + Math.sin(elapsed * 2) * 0.015, HAND.z);
    handRing.rotation.y = 0;
  }
  const s = S();
  handRing.scale.setScalar(s.rin / RING.innerRadius);
  handRing.userData.torus.material.color.set(G.buffs.sausage > 0 ? 0xc8442a : 0xff4fa0);

  updateWalk(dt);
  updateRecordMark();
  updateRangeFan();
  for (const t of traces) t.group.visible = G.phase === 'play';

  // 焦點旗子
  focusFlag.visible = !!G.focus && G.phase === 'play';
  if (G.focus) {
    const pr = prizeNear(G.focus.x, G.focus.z, 0.05);
    focusFlag.position.set(G.focus.x, pr ? pr.top : PH, G.focus.z);
    focusFlag.children[2].rotation.y = Math.sin(elapsed * 3) * 0.3;
  }

  updateAim();

  // 望遠鏡準星提示
  if (G.scope.on) {
    const L = G.scope.look;
    const pr = prizeNear(L.x, L.z, 0.4);
    if (pr) {
      const sc = toScreen(new THREE.Vector3(pr.x, pr.top, pr.z));
      showTip(pr, sc.x + 20, sc.y);
    } else showTip(null);
  }

  // 對話框
  bubbleAge += dt;
  if (bubbleTimer > 0) {
    bubbleTimer -= dt;
    if (bubbleTimer <= 0) $('bubble').classList.add('hidden');
  }
  const sc = toScreen(new THREE.Vector3(speaker.position.x, 2.75, speaker.position.z));
  $('bubble').style.left = `${clamp(sc.x, 120, window.innerWidth - 120)}px`;
  $('bubble').style.top = `${clamp(sc.y, 60, window.innerHeight - 160)}px`;
  $('bubble').style.visibility = sc.behind || G.scope.on ? 'hidden' : 'visible';

  // 鏡頭
  G.shake = Math.max(0, G.shake - dt);
  updateCamera(dt);
  $('pip').classList.toggle('hidden', !pipOn);
  $('skip').classList.toggle('hidden', !(CAM.mode === 'follow' || CAM.mode === 'hold'));

  hudTick += dt;
  if (hudTick > 0.08) {
    hudTick = 0;
    updateHUD();
  }
}

function render() {
  composer.render();
  if (pipOn) {
    const H = window.innerHeight;
    const { x, y, w, h } = pipRect;
    renderer.setScissorTest(true);
    renderer.setScissor(x, H - y - h, w, h);
    renderer.setViewport(x, H - y - h, w, h);
    const fog = scene.fog;
    scene.fog = null;
    renderer.render(scene, pipCam);
    scene.fog = fog;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, window.innerWidth, H);
  }
}

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.paused) update(dt);
  render();
}

// ───────────────────────── 標題 ─────────────────────────

function showTitle() {
  G.phase = 'title';
  scopeOff();
  clearPrizes();
  setFan(0);
  refreshStage();
  const perms = permShelf().map(([d, n]) => `${d.icon}×${n}`).join(' ');
  const progress = SV.runs > 0 ? `<p class="muted small">已揭開 ${Math.min(SV.revealed, C.PLAYABLE_ACTS)} 幕・撲滿 $${SV.bank}${perms ? `・永久紀念品 ${perms}` : ''}</p>` : '';
  let confirmReset = false;
  panel(`
    <div class="eyebrow">夜市小遊戲・原型</div>
    <h1>夜市套圈圈</h1>
    <p class="tagline">套什麼，拿什麼。</p>
    <ul class="rules">
      <li><b>按住往下拉、放開投出</b>，左右拉可以瞄準。拉弓時地上的<b>亮色扇形</b>是手抖範圍；投完會留下瞄準點和落點，方便下一投修正。</li>
      <li>出手角度有限，<b>A／D、方向鍵或畫面上的 ◀ ▶</b> 沿著繩子左右走；用望遠鏡設焦點會自動走過去。</li>
      <li>場地很長，一開始只丟得到前面幾層。<b>套到彈珠汽水</b>會當場喝掉，力氣暫時變大。</li>
      <li><b>按住右鍵或空白鍵</b>（手機按 🔭）開望遠鏡看後面；左鍵點一下設成焦點，之後拉弓就是在焦點附近微調。</li>
      <li>布幕前那一層套中幾次，<b>布幕就會拉開</b>。後面的永久紀念品可以帶回家。</li>
      <li>錢只能買圈；收攤後剩下的錢存進<b>撲滿</b>做升級。</li>
    </ul>
    ${progress}
    <button class="primary" id="start">進夜市</button>
    ${SV.runs > 0 ? '<button class="link" id="reset">重置進度</button>' : ''}
  `);
  $('start').onclick = () => {
    sfx.unlock();
    startRun();
  };
  const rb = $('reset');
  if (rb) {
    rb.onclick = () => {
      if (!confirmReset) {
        confirmReset = true;
        rb.textContent = '真的要重置？布幕、撲滿、永久紀念品都會清空。再按一次確定';
        rb.classList.add('danger');
        return;
      }
      SV = freshSave();
      persist();
      curtains.forEach((c) => {
        c.userData.raise = -1;
        c.userData.cloth.scale.y = 1;
        c.userData.cloth.position.y = C.CURTAIN.height;
        c.userData.sign.visible = true;
      });
      if (pendulum) {
        scene.remove(pendulum);
        pendulum = null;
      }
      showTitle();
    };
  }
}

// 起動
window.addEventListener('resize', resize);
resize();
camera.position.copy(CAM_POS);
camera.lookAt(CAM_LOOK);
// 已經拉開的布幕直接保持拉起
curtains.forEach((c, i) => {
  if (SV.revealed > i + 1) {
    c.userData.raise = -2;
    c.userData.cloth.scale.y = 0.08;
    c.userData.cloth.position.y = C.CURTAIN.height + 0.6;
    c.userData.sign.visible = false;
  }
});
showTitle();
updateHUD();
requestAnimationFrame(loop);

// 測試用
window.__ringToss = {
  G,
  S,
  C,
  CAM,
  get SV() {
    return SV;
  },
  reach: () => ({ layers: reachLayers(), depth: maxDist() }),
  // 手動推進模擬（分頁在背景時 rAF 不會跑）
  step(seconds, dt = 1 / 60) {
    for (let t = 0; t < seconds; t += dt) if (!G.paused) update(dt);
  },
  goRound(i, rings = 30) {
    G.roundIdx = i;
    G.ringsLeft = rings;
    startRound();
  },
  // 直接對 (x, z) 丟（會套用射程上限與手震）
  throwAt(x, z) {
    const dist = distTo(x, z);
    const cap = maxDist();
    const k = dist > cap ? cap / dist : 1;
    const depth = (ORIGIN.z - z) * k;
    throwRing({ pull: 1, tx: ORIGIN.x + (x - ORIGIN.x) * k, tz: ORIGIN.z - depth, depth, dist: dist * k, capped: k < 1, cap });
  },
  scopeOn,
  scopeOff,
  setFocus(x, z) {
    G.focus = { x, z };
  },
  render,
};
