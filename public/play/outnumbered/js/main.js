// 以寡擊眾：畫筆佈陣、指令工具、渲染與流程
import { W, H, GRID, LK, SCALE, T, UNITS, STAKE, BRUSH, COLORS } from './config.js';
import { LEVELS, spawnFormation, enemyCount } from './levels.js';
import { Battle } from './sim.js';

const $ = (id) => document.getElementById(id);
const canvas = $('c');
const ctx = canvas.getContext('2d');

const state = {
  mode: 'menu',           // menu | deploy | battle | result
  level: null,
  placed: new Map(),      // "gx,gy" -> { type, pathId, wait }
  paths: new Map(),       // pathId -> [[x,y], ...]
  nextPath: 1,
  tool: 'cav',
  brush: 1,
  battle: null,
  speed: 1,
  acc: 0, // 尚未執行的模擬步數
  terrainImg: null,
  decal: null,
  fx: [],
  shake: 0,
  pointer: null,          // { x, y, inside }
  drag: null,             // 進行中的拖曳
  enemyPreview: [],
  cleared: new Set(),
};

// ── 畫面配置與鏡頭 ──
// 模擬的世界固定是 W×H，人數放大時單兵縮成 LK 倍。鏡頭預設放大 1/LK 倍，
// 讓士兵在畫面上和 1× 一樣大、部隊看起來佔更大的範圍；可縮放、平移看全圖。
const WK = 1 / LK;
const ZMAX = Math.max(4, WK * 2);
let view = { s: 1, dpr: 1, ax: 0, ay: 0, aw: 1, ah: 1 }; // s：全圖剛好塞進可用區域的比例
const cam = { z: 1, cx: W / 2, cy: H / 2 };                // z：在全圖比例上再放大幾倍；(cx,cy)：畫面中心的世界座標
const S = () => view.s * cam.z;                              // 世界 → 螢幕（CSS px）
const ui = () => 1 / cam.z;                                  // 介面元素（士氣條、路線、文字）在畫面上保持固定大小

function layout() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = window.innerWidth, ch = window.innerHeight;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  const tb = $('top').getBoundingClientRect(), hb = $('hint').getBoundingClientRect();
  const top = Math.max(tb.bottom, hb.height ? hb.bottom : 0) + 8;
  const bottom = ($('tools').classList.contains('hidden') ? 0 : $('tools').offsetHeight) + 18;
  const aw = cw - 16, ah = Math.max(120, ch - top - bottom);
  view = { s: Math.min(aw / W, ah / H), dpr, ax: 8, ay: top, aw, ah };
  $('zoom').style.bottom = `${bottom}px`;
  clampCam();
}
window.addEventListener('resize', layout);

// 地圖比可用區域大時，邊緣不能拉進可用區域內；比較小時置中
function clampCam() {
  cam.z = Math.max(1, Math.min(ZMAX, cam.z));
  const hw = view.aw / 2 / S(), hh = view.ah / 2 / S();
  cam.cx = hw * 2 >= W ? W / 2 : Math.max(hw, Math.min(W - hw, cam.cx));
  cam.cy = hh * 2 >= H ? H / 2 : Math.max(hh, Math.min(H - hh, cam.cy));
}

// 螢幕（相對畫布左上角的 CSS px）↔ 世界
const originX = () => view.ax + view.aw / 2 - cam.cx * S();
const originY = () => view.ay + view.ah / 2 - cam.cy * S();
function screenToWorld(sx, sy) { return { x: (sx - originX()) / S(), y: (sy - originY()) / S() }; }

function toWorld(e) {
  const r = canvas.getBoundingClientRect();
  const { x, y } = screenToWorld(e.clientX - r.left, e.clientY - r.top);
  return { x, y, inside: x >= 0 && y >= 0 && x <= W && y <= H };
}

// 以螢幕上 (sx,sy) 為定點縮放
function zoomAt(sx, sy, factor) {
  const w = screenToWorld(sx, sy);
  cam.z = Math.max(1, Math.min(ZMAX, cam.z * factor));
  cam.cx = w.x - (sx - view.ax - view.aw / 2) / S();
  cam.cy = w.y - (sy - view.ay - view.ah / 2) / S();
  clampCam();
}
function zoomCenter(factor) { zoomAt(view.ax + view.aw / 2, view.ay + view.ah / 2, factor); }

// 進入關卡時：放大到士兵和 1× 一樣大，鏡頭對準我方佈陣區
function resetCam(level) {
  let x = 0, y = 0, n = 0;
  for (let gy = 10; gy < H; gy += 20) for (let gx = 10; gx < W; gx += 20) if (level.deploy(gx, gy)) { x += gx; y += gy; n++; }
  cam.z = WK;
  cam.cx = n ? x / n : W / 2;
  cam.cy = n ? y / n : H / 2;
  clampCam();
}

// ── 地形底圖（逐像素） ──
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// 底圖解析度跟著鏡頭預設倍率提高（最多 2.5 倍），放大時才不會糊成一片
const TEX = Math.min(2.5, WK);

function buildTerrain(level) {
  const off = document.createElement('canvas');
  const tw = Math.round(W * TEX), th = Math.round(H * TEX);
  off.width = tw; off.height = th;
  const g = off.getContext('2d');
  const img = g.createImageData(tw, th);
  const px = img.data;
  for (let iy = 0; iy < th; iy++) {
    for (let ix = 0; ix < tw; ix++) {
      const x = (ix + 0.5) / TEX, y = (iy + 0.5) / TEX;
      const t = level.terrain(x, y);
      const e = level.elev(x, y);
      const n = vnoise(x / 9, y / 9) * 0.6 + vnoise(x / 31, y / 31) * 0.4;
      let r, gg, b;
      switch (t) {
        case T.RIVER: { const w = Math.sin((y + vnoise(x / 20, y / 6) * 30) / 5) * 0.5 + 0.5; r = 38 + w * 10; gg = 78 + w * 14; b = 112 + w * 18; break; }
        case T.FORD: r = 96 + n * 20; gg = 120 + n * 18; b = 118 + n * 14; break;
        case T.FOREST: { const k = vnoise(x / 4, y / 4); r = 34 + n * 14 - k * 10; gg = 66 + n * 22 - k * 18; b = 36 + n * 8; break; }
        case T.CLIFF: { const k = vnoise(x / 5, y / 5), c = vnoise(x / 2, y / 14); r = 92 + n * 26 - k * 30; gg = 86 + n * 22 - k * 28; b = 78 + n * 18 - k * 24; if (c > 0.78) { r -= 30; gg -= 30; b -= 26; } break; }
        case T.MARSH: { const k = vnoise(x / 6, y / 3); r = 74 + n * 16; gg = 84 + n * 16; b = 58 + n * 10 + (k > 0.62 ? 26 : 0); break; }
        default: r = 92 + n * 22; gg = 106 + n * 22; b = 64 + n * 14;
      }
      if (e > 0.01) {
        const lit = e * 46;
        r += lit; gg += lit * 0.9; b += lit * 0.55;
        const c = (e * 7) % 1;
        if (c < 0.07 || c > 0.97) { r -= 22; gg -= 22; b -= 18; }
      }
      const i = (iy * tw + ix) * 4;
      px[i] = r; px[i + 1] = gg; px[i + 2] = b; px[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  g.scale(TEX, TEX);
  // 森林樹冠點綴
  for (let y = 4; y < H; y += 9) {
    for (let x = 4; x < W; x += 9) {
      const jx = x + (hash2(x, y) - 0.5) * 6, jy = y + (hash2(y, x) - 0.5) * 6;
      if (level.terrain(jx, jy) !== T.FOREST) continue;
      g.fillStyle = 'rgba(18,40,20,0.55)';
      g.beginPath(); g.arc(jx, jy, 3.6, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(80,120,60,0.35)';
      g.beginPath(); g.arc(jx - 1, jy - 1, 2, 0, Math.PI * 2); g.fill();
    }
  }
  return off;
}

function buildDeployMask(level) {
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  const g = off.getContext('2d');
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (level.deploy(x + 0.5, y + 0.5)) continue;
      const i = (y * W + x) * 4;
      img.data[i + 3] = 92;
    }
  }
  g.putImageData(img, 0, 0);
  return off;
}

// ── 佈陣資料 ──
const key = (gx, gy) => gx + ',' + gy;
const gpos = (gx, gy) => [gx * GRID + GRID / 2, gy * GRID + GRID / 2];
const costOf = (type) => (type === 'stake' ? STAKE.cost : UNITS[type].cost);

function used() {
  let n = 0;
  for (const p of state.placed.values()) n += costOf(p.type);
  return n;
}
function headcount() {
  let n = 0;
  for (const p of state.placed.values()) if (p.type !== 'stake') n++;
  return n;
}

function canPlace(x, y) {
  const lv = state.level;
  if (x < 4 || y < 4 || x > W - 4 || y > H - 4) return false;
  if (!lv.deploy(x, y)) return false;
  const t = lv.terrain(x, y);
  if (t === T.RIVER || t === T.CLIFF) return false;
  return true;
}

let budgetWarned = false;
const brushR = () => BRUSH[state.brush] * LK;

function paint(wx, wy) {
  const R = brushR();
  const type = state.tool;
  const budget = state.level.budget;
  let total = used();
  let hitBudget = false;
  for (let gy = Math.floor((wy - R) / GRID); gy <= Math.ceil((wy + R) / GRID); gy++) {
    for (let gx = Math.floor((wx - R) / GRID); gx <= Math.ceil((wx + R) / GRID); gx++) {
      const [x, y] = gpos(gx, gy);
      if ((x - wx) ** 2 + (y - wy) ** 2 > R * R) continue;
      const k = key(gx, gy);
      if (state.placed.has(k) || !canPlace(x, y)) continue;
      const c = costOf(type);
      if (total + c > budget) { hitBudget = true; continue; }
      // 鄰接的同兵種單位：繼承它的指令
      let inherit = null;
      for (let dy = -1; dy <= 1 && !inherit; dy++) for (let dx = -1; dx <= 1; dx++) {
        const n = state.placed.get(key(gx + dx, gy + dy));
        if (n && n.type === type) { inherit = n; break; }
      }
      state.placed.set(k, { type, pathId: inherit ? inherit.pathId : 0, wait: inherit ? inherit.wait : false });
      total += c;
    }
  }
  if (hitBudget && !budgetWarned) { toast('兵力點數用完了——擦掉一些再重新分配'); budgetWarned = true; }
  if (!hitBudget) budgetWarned = false;
  updateHud();
}

function erase(wx, wy) {
  const R = brushR() + 2 * LK;
  for (const [k] of state.placed) {
    const [gx, gy] = k.split(',').map(Number);
    const [x, y] = gpos(gx, gy);
    if ((x - wx) ** 2 + (y - wy) ** 2 <= R * R) state.placed.delete(k);
  }
  prunePaths();
  updateHud();
}

function prunePaths() {
  const live = new Set();
  for (const p of state.placed.values()) if (p.pathId) live.add(p.pathId);
  for (const id of [...state.paths.keys()]) if (!live.has(id)) state.paths.delete(id);
}

function nearestPlacedKey(wx, wy, r) {
  let best = null, bd = r * r;
  for (const [k, p] of state.placed) {
    if (p.type === 'stake') continue;
    const [gx, gy] = k.split(',').map(Number);
    const [x, y] = gpos(gx, gy);
    const d = (x - wx) ** 2 + (y - wy) ** 2;
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}

// 同兵種、8 鄰接相連的一群 = 一支部隊
function clusterOf(k0) {
  const t = state.placed.get(k0).type;
  const out = [k0], seen = new Set(out);
  for (let i = 0; i < out.length; i++) {
    const [gx, gy] = out[i].split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const k = key(gx + dx, gy + dy);
      if (seen.has(k)) continue;
      const p = state.placed.get(k);
      if (p && p.type === t) { seen.add(k); out.push(k); }
    }
  }
  return out;
}

function allClusters() {
  const seen = new Set(), list = [];
  for (const [k, p] of state.placed) {
    if (p.type === 'stake' || seen.has(k)) continue;
    const c = clusterOf(k);
    c.forEach((x) => seen.add(x));
    list.push(c);
  }
  return list;
}

function centroid(keys) {
  let x = 0, y = 0;
  for (const k of keys) { const [gx, gy] = k.split(',').map(Number); const p = gpos(gx, gy); x += p[0]; y += p[1]; }
  return [x / keys.length, y / keys.length];
}

// ── 指令 ──
function setPath(keys, pts) {
  for (const k of keys) {
    const p = state.placed.get(k);
    if (p) p.pathId = 0;
  }
  if (pts && pts.length >= 2) {
    const id = state.nextPath++;
    state.paths.set(id, pts);
    for (const k of keys) state.placed.get(k).pathId = id;
  }
  prunePaths();
}

function toggleAmbush(keys) {
  const on = !state.placed.get(keys[0]).wait;
  for (const k of keys) state.placed.get(k).wait = on;
  toast(on ? '埋伏：敵人靠近前原地不動' : '取消埋伏');
}

// ── 輸入 ──
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
const touches = new Map(); // pointerId -> 畫布內螢幕座標，用於雙指縮放
let pinch = null;
let spaceDown = false;
const local = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
function pinchInfo() {
  const [a, b] = [...touches.values()];
  return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
}

canvas.addEventListener('pointerdown', (e) => {
  if (state.mode === 'menu') return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* 合成事件沒有真的指標 */ }
  touches.set(e.pointerId, local(e));
  if (touches.size === 2) {
    // 第二根手指：取消進行中的塗抹或路線，改成雙指縮放平移
    state.drag = null;
    const q = pinchInfo();
    pinch = { d0: q.d, z0: cam.z, w: screenToWorld(q.mx, q.my) };
    return;
  }
  if (touches.size > 2) return;
  // 平移：中鍵、空白鍵＋左鍵、移動工具，或戰鬥中用左鍵拖曳
  if (e.button === 1 || spaceDown || state.tool === 'pan' || (state.mode !== 'deploy' && e.button === 0)) {
    e.preventDefault();
    state.drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, cx: cam.cx, cy: cam.cy };
    return;
  }
  if (state.mode !== 'deploy') return;
  const p = toWorld(e);
  state.pointer = p;
  const erasing = e.button === 2 || state.tool === 'erase';
  if (erasing) { state.drag = { kind: 'erase' }; erase(p.x, p.y); return; }
  if (state.tool === 'arrow') {
    const k = nearestPlacedKey(p.x, p.y, 16 * ui());
    if (!k) { toast('從一支部隊身上開始拖曳路線'); return; }
    const keys = clusterOf(k);
    state.drag = { kind: 'arrow', keys, pts: [centroid(keys), [p.x, p.y]] };
    return;
  }
  if (state.tool === 'ambush') {
    const k = nearestPlacedKey(p.x, p.y, 16 * ui());
    if (k) toggleAmbush(clusterOf(k));
    else toast('點一支部隊來切換埋伏');
    return;
  }
  state.drag = { kind: 'paint', last: p };
  paint(p.x, p.y);
});
canvas.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, local(e));
  if (pinch && touches.size === 2) {
    const q = pinchInfo();
    cam.z = Math.max(1, Math.min(ZMAX, pinch.z0 * (q.d / pinch.d0)));
    cam.cx = pinch.w.x - (q.mx - view.ax - view.aw / 2) / S();
    cam.cy = pinch.w.y - (q.my - view.ay - view.ah / 2) / S();
    clampCam();
    return;
  }
  const p = toWorld(e);
  state.pointer = p;
  const d = state.drag;
  if (d && d.kind === 'pan') {
    cam.cx = d.cx - (e.clientX - d.sx) / S();
    cam.cy = d.cy - (e.clientY - d.sy) / S();
    clampCam();
    return;
  }
  if (!d || state.mode !== 'deploy') return;
  if (d.kind === 'erase') {
    erase(p.x, p.y);
  } else if (d.kind === 'paint') {
    // 沿拖曳線段補點，快速塗抹不會斷
    const step = Math.max(4 * LK, brushR() * 0.5);
    const dx = p.x - d.last.x, dy = p.y - d.last.y, len = Math.hypot(dx, dy);
    for (let t = step; t <= len; t += step) paint(d.last.x + (dx * t) / len, d.last.y + (dy * t) / len);
    paint(p.x, p.y);
    d.last = p;
  } else if (d.kind === 'arrow') {
    const last = d.pts[d.pts.length - 1];
    if (Math.hypot(p.x - last[0], p.y - last[1]) > 14 * ui()) d.pts.push([Math.max(0, Math.min(W, p.x)), Math.max(0, Math.min(H, p.y))]);
  }
});
const endDrag = () => {
  const d = state.drag;
  state.drag = null;
  if (!d) return;
  if (d.kind === 'arrow') {
    const pts = d.pts.slice(1); // 第一點是部隊中心，路線從拖曳起點之後算
    const len = pts.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
    if (len < 24 * ui()) { setPath(d.keys, null); toast('已清除這支部隊的路線'); }
    else setPath(d.keys, pts);
  }
  updateHud();
};
const pointerUp = (e) => {
  touches.delete(e.pointerId);
  if (pinch) { if (touches.size < 2) pinch = null; state.drag = null; return; }
  endDrag();
};
canvas.addEventListener('pointerup', pointerUp);
canvas.addEventListener('pointercancel', pointerUp);
canvas.addEventListener('pointerleave', () => { state.pointer = null; });
// 滾輪（觸控板雙指）縮放，以游標為定點
canvas.addEventListener('wheel', (e) => {
  if (state.mode === 'menu') return;
  e.preventDefault();
  const q = local(e);
  zoomAt(q.x, q.y, Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015)));
}, { passive: false });
window.addEventListener('keydown', (e) => {
  if (state.mode === 'menu') return;
  if (e.key === ' ') { spaceDown = true; e.preventDefault(); return; }
  const k = e.key.toLowerCase();
  const pan = 80 / S();
  if (k === 'arrowleft' || k === 'a') cam.cx -= pan;
  else if (k === 'arrowright' || k === 'd') cam.cx += pan;
  else if (k === 'arrowup' || k === 'w') cam.cy -= pan;
  else if (k === 'arrowdown' || k === 's') cam.cy += pan;
  else if (k === '=' || k === '+') zoomCenter(1.25);
  else if (k === '-' || k === '_') zoomCenter(0.8);
  else if (k === '0') { cam.z = 1; }
  else if (state.mode === 'deploy' && e.key >= '1' && e.key <= String(BRUSH.length)) setBrush(Number(e.key) - 1);
  clampCam();
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') spaceDown = false; });
document.querySelectorAll('#zoom .btn').forEach((b) => b.addEventListener('click', () => {
  const z = b.dataset.zoom;
  if (z === 'in') zoomCenter(1.4);
  else if (z === 'out') zoomCenter(1 / 1.4);
  else { cam.z = cam.z > 1.01 ? 1 : WK > 1 ? WK : 2; clampCam(); }
}));

document.querySelectorAll('.tool[data-tool]').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
document.querySelectorAll('.size').forEach((b) => b.addEventListener('click', () => setBrush(Number(b.dataset.size))));
$('clear').addEventListener('click', () => { state.placed.clear(); state.paths.clear(); updateHud(); });
$('fight').addEventListener('click', startBattle);
$('menu-btn').addEventListener('click', showMenu);
$('res-redeploy').addEventListener('click', () => enterDeploy(false));
$('res-menu').addEventListener('click', showMenu);
document.querySelectorAll('#speed .btn').forEach((b) => b.addEventListener('click', () => { state.speed = Number(b.dataset.speed); updateHud(); }));

function setTool(t) {
  state.tool = t;
  canvas.style.cursor = t === 'pan' ? 'grab' : 'crosshair';
  document.querySelectorAll('.tool[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
}
function setBrush(i) {
  state.brush = i;
  document.querySelectorAll('.size').forEach((b) => b.classList.toggle('on', Number(b.dataset.size) === i));
}

let toastT = 0;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.add('hidden'), 1800);
}

// ── 流程 ──
function showMenu() {
  state.mode = 'menu';
  state.battle = null;
  const box = $('levels');
  box.innerHTML = '';
  for (const lv of LEVELS) {
    const b = document.createElement('button');
    b.className = 'lv';
    const e = enemyCount(lv);
    b.innerHTML = `<b>${lv.id}．${lv.name}</b><span class="muted">${lv.inspire}</span>` +
      `<span class="ratio">兵力點數 <b>${lv.budget}</b> ／ 敵軍 <b>${e}</b> 人</span>` +
      (state.cleared.has(lv.id) ? '<span class="done">✓ 已擊潰</span>' : '');
    b.addEventListener('click', () => loadLevel(lv));
    box.appendChild(b);
  }
  $('scale-note').innerHTML = `兵力規模 <b>×${SCALE}</b>　<span class="muted">（網址加上 ?scale=1～10 可切換）</span>`;
  $('menu').classList.remove('hidden');
  $('result').classList.add('hidden');
  $('top').classList.add('hidden');
  $('zoom').classList.add('hidden');
}

function loadLevel(lv) {
  if (state.level !== lv) {
    state.level = lv;
    state.placed.clear();
    state.paths.clear();
    state.terrainImg = buildTerrain(lv);
    state.deployMask = buildDeployMask(lv);
    state.enemyPreview = lv.enemy.map((f) => ({ f, pts: spawnFormation(f) }));
    resetCam(lv);
  }
  enterDeploy(true);
}

function enterDeploy() {
  state.mode = 'deploy';
  state.battle = null;
  state.fx = [];
  state.decal = document.createElement('canvas');
  state.decal.width = Math.round(W * TEX); state.decal.height = Math.round(H * TEX);
  state.decal.getContext('2d').scale(TEX, TEX);
  $('menu').classList.add('hidden');
  $('result').classList.add('hidden');
  $('lv-name').textContent = `${state.level.id}．${state.level.name}`;
  $('lv-inspire').textContent = state.level.inspire;
  $('hint').textContent = state.level.hint;
  updateHud();
  layout(); // 工具列顯示後才量得到高度
}

function startBattle() {
  if (state.mode !== 'deploy') return;
  if (headcount() === 0) { toast('先在左側佈陣區塗上部隊'); return; }
  const squads = allClusters().map((keys) => {
    const p0 = state.placed.get(keys[0]);
    return {
      type: p0.type,
      members: keys.map((k) => { const [gx, gy] = k.split(',').map(Number); const [x, y] = gpos(gx, gy); return { x, y }; }),
      path: p0.pathId ? state.paths.get(p0.pathId) : null,
      wait: p0.wait,
    };
  });
  const stakes = [];
  for (const [k, p] of state.placed) if (p.type === 'stake') { const [gx, gy] = k.split(',').map(Number); const [x, y] = gpos(gx, gy); stakes.push({ x, y }); }
  state.battle = new Battle(state.level, squads, stakes);
  state.mode = 'battle';
  state.acc = 0;
  $('hint').textContent = '';
  updateHud();
  layout();
}

function finishBattle() {
  const b = state.battle;
  const st = b.stats();
  state.mode = 'result';
  const title = { win: '敵軍潰散——以寡擊眾！', lose: '我軍潰敗', draw: b.drawReason === 'mutual' ? '兩敗俱傷' : '僵持不下（時間到）' }[b.result];
  if (b.result === 'win') state.cleared.add(state.level.id);
  $('res-title').textContent = title;
  const ratio = (st.e.initial / st.p.initial).toFixed(1);
  $('res-body').innerHTML =
    `兵力比 <b>1 : ${ratio}</b>　歷時 ${st.time.toFixed(0)} 秒<br>` +
    `我軍：${st.p.initial} 人，陣亡 ${st.p.dead}，仍在戰鬥 ${st.p.fighting}<br>` +
    `敵軍：${st.e.initial} 人，陣亡 ${st.e.dead}，仍在戰鬥 ${st.e.fighting}` +
    (b.result !== 'win' ? '<br><span class="muted">試試別的地形、別的兵種組合、或從側面下手。</span>' : '');
  $('result').classList.remove('hidden');
  updateHud();
}

function updateHud() {
  const lv = state.level;
  const deploy = state.mode === 'deploy';
  const battle = state.mode === 'battle' || state.mode === 'result';
  $('tools').classList.toggle('hidden', !deploy);
  $('fight').classList.toggle('hidden', !deploy);
  $('budget').classList.toggle('hidden', !deploy);
  $('clock').classList.toggle('hidden', !battle);
  $('speed').classList.toggle('hidden', state.mode !== 'battle');
  $('top').classList.toggle('hidden', state.mode === 'menu');
  $('zoom').classList.toggle('hidden', state.mode === 'menu');
  if (!lv) return;
  const e = enemyCount(lv);
  if (deploy) {
    const n = headcount(), u = used();
    $('budget').textContent = `點數 ${u} / ${lv.budget}`;
    $('budget').classList.toggle('out', u >= lv.budget);
    $('ratio').innerHTML = `我軍 <b class="p">${n}</b> vs 敵軍 <b class="e">${e}</b>` + (n ? `　1 : ${(e / n).toFixed(1)}` : '');
  } else if (state.battle) {
    const b = state.battle;
    $('ratio').innerHTML = `戰鬥中 <b class="p">${b.fighting(0)}</b> vs <b class="e">${b.fighting(1)}</b>`;
    $('clock').textContent = `${Math.floor(b.time)}s`;
  }
  document.querySelectorAll('#speed .btn').forEach((b) => b.classList.toggle('on', Number(b.dataset.speed) === state.speed));
}

// ── 渲染 ──
// 同隊、同兵種、同透明度的士兵合成一條路徑一次填色（10 倍規模約四千人）
const UNIT_TYPES = ['inf', 'spear', 'archer', 'cav'];
const ALPHAS = [1, 0.55, 0.45];
const buckets = Array.from({ length: 2 * UNIT_TYPES.length * ALPHAS.length }, () => []);
const bucketOf = (team, type, ai) => buckets[(team * UNIT_TYPES.length + UNIT_TYPES.indexOf(type)) * ALPHAS.length + ai];

// 沿面向 (fx,fy) 從 a0 到 a1、半寬 w 的矩形
function quad(x, y, fx, fy, a0, a1, w) {
  const px = -fy * w, py = fx * w;
  ctx.moveTo(x + fx * a0 + px, y + fy * a0 + py);
  ctx.lineTo(x + fx * a1 + px, y + fy * a1 + py);
  ctx.lineTo(x + fx * a1 - px, y + fy * a1 - py);
  ctx.lineTo(x + fx * a0 - px, y + fy * a0 - py);
  ctx.closePath();
}

// list 的元素需有 x、y；有 fx、fy 就用，否則用預設面向
function fillUnits(team, type, alpha, list, fx0 = 1, fy0 = 0) {
  if (!list.length) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = COLORS[team][type];
  ctx.beginPath();
  if (type === 'cav') {
    const L = 4.6 * LK, w = 2.6 * LK;
    for (const u of list) quad(u.x, u.y, u.fx ?? fx0, u.fy ?? fy0, -L, L, w);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    for (const u of list) quad(u.x, u.y, u.fx ?? fx0, u.fy ?? fy0, 2 * LK, L, w);
    ctx.fill();
  } else if (type === 'archer') {
    const r = 2.9 * LK;
    for (const u of list) { ctx.moveTo(u.x + r, u.y); ctx.arc(u.x, u.y, r, 0, Math.PI * 2); }
    ctx.fill();
  } else {
    const h = 3 * LK;
    for (const u of list) ctx.rect(u.x - h, u.y - h, h * 2, h * 2);
    ctx.fill();
    if (type === 'spear') {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = Math.max(0.6, LK);
      ctx.beginPath();
      for (const u of list) {
        const fx = u.fx ?? fx0, fy = u.fy ?? fy0;
        ctx.moveTo(u.x + fx * 1.5 * LK, u.y + fy * 1.5 * LK); ctx.lineTo(u.x + fx * 6.5 * LK, u.y + fy * 6.5 * LK);
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function flushBuckets() {
  for (let team = 0; team < 2; team++) {
    for (const type of UNIT_TYPES) {
      for (let ai = 0; ai < ALPHAS.length; ai++) {
        const list = bucketOf(team, type, ai);
        fillUnits(team, type, ALPHAS[ai], list, team ? -1 : 1, 0);
        list.length = 0;
      }
    }
  }
}

function drawStakes(list) {
  if (!list.length) return;
  ctx.strokeStyle = COLORS.stake;
  ctx.lineWidth = 1.4 * LK;
  const h = 3 * LK;
  ctx.beginPath();
  for (const { x, y } of list) {
    ctx.moveTo(x - h, y - h); ctx.lineTo(x + h, y + h);
    ctx.moveTo(x + h, y - h); ctx.lineTo(x - h, y + h);
  }
  ctx.stroke();
}

function drawArrowPath(pts, color, dashed, width = 2) {
  if (pts.length < 2) return;
  const k = ui();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width * k;
  ctx.setLineDash(dashed ? [6 * k, 6 * k] : []);
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.setLineDash([]);
  const a = pts[pts.length - 1], b = pts[pts.length - 2];
  const ang = Math.atan2(a[1] - b[1], a[0] - b[0]);
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(a[0] - Math.cos(ang - 0.45) * 10 * k, a[1] - Math.sin(ang - 0.45) * 10 * k);
  ctx.lineTo(a[0] - Math.cos(ang + 0.45) * 10 * k, a[1] - Math.sin(ang + 0.45) * 10 * k);
  ctx.closePath(); ctx.fill();
}

function drawDeploy() {
  ctx.drawImage(state.deployMask, 0, 0);
  // 敵軍預覽與預定路線
  for (const { f, pts } of state.enemyPreview) {
    fillUnits(1, f.type, 0.9, pts, -1, 0);
    drawArrowPath([[f.x, f.y], ...f.path], 'rgba(255,120,100,0.55)', true, 1.5);
  }
  // 我方
  const stakes = [];
  for (const [k, p] of state.placed) {
    const [gx, gy] = k.split(',').map(Number);
    const [x, y] = gpos(gx, gy);
    if (p.type === 'stake') stakes.push({ x, y });
    else bucketOf(0, p.type, 0).push({ x, y });
  }
  drawStakes(stakes);
  flushBuckets();
  // 路線與埋伏標記
  const shown = new Set();
  for (const keys of allClusters()) {
    const p0 = state.placed.get(keys[0]);
    const [cx, cy] = centroid(keys);
    if (p0.pathId && state.paths.has(p0.pathId) && !shown.has(p0.pathId)) {
      shown.add(p0.pathId);
      drawArrowPath([[cx, cy], ...state.paths.get(p0.pathId)], 'rgba(255,255,255,0.85)', false);
    }
    if (p0.wait) {
      const k = ui();
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath(); ctx.arc(cx, cy - 2 * k, 9 * k, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0c35a';
      ctx.font = `bold ${11 * k}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('伏', cx, cy - 1.5 * k);
    }
  }
  if (state.drag && state.drag.kind === 'arrow') drawArrowPath(state.drag.pts, '#f0c35a', false);
  // 筆刷游標
  const p = state.pointer;
  if (p && p.inside) {
    if (state.tool === 'pan' || spaceDown) {
      // 移動模式不畫筆刷游標
    } else if (['arrow', 'ambush'].includes(state.tool)) {
      const k = nearestPlacedKey(p.x, p.y, 16 * ui());
      if (k) {
        ctx.strokeStyle = '#f0c35a'; ctx.lineWidth = ui();
        for (const kk of clusterOf(k)) { const [gx, gy] = kk.split(',').map(Number); const [x, y] = gpos(gx, gy); ctx.strokeRect(x - GRID / 2, y - GRID / 2, GRID, GRID); }
      }
    } else {
      ctx.strokeStyle = state.tool === 'erase' ? '#ff8c7a' : 'rgba(255,255,255,0.8)';
      ctx.lineWidth = ui();
      ctx.beginPath(); ctx.arc(p.x, p.y, brushR(), 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawBattle() {
  const b = state.battle;
  ctx.drawImage(state.decal, 0, 0, W, H);
  drawStakes(b.stakes);
  for (const u of b.units) {
    if (!u.alive) continue;
    bucketOf(u.team, u.type, u.sq.state === 'rout' ? 2 : u.hidden ? 1 : 0).push(u);
  }
  flushBuckets();
  // 弓箭（拋物線）
  ctx.strokeStyle = 'rgba(255,245,220,0.8)';
  ctx.lineWidth = Math.max(LK, 0.6 * ui());
  ctx.beginPath();
  for (const a of b.arrows) {
    const t = a.t / a.T;
    const x = a.x0 + (a.x1 - a.x0) * t, y = a.y0 + (a.y1 - a.y0) * t - Math.sin(t * Math.PI) * 18;
    const dx = (a.x1 - a.x0) / (a.T * 60), dy = (a.y1 - a.y0) / (a.T * 60) - Math.cos(t * Math.PI) * 1.5;
    const l = Math.hypot(dx, dy) || 1;
    ctx.moveTo(x, y); ctx.lineTo(x - (dx / l) * 4 * LK, y - (dy / l) * 4 * LK);
  }
  ctx.stroke();
  // 士氣條
  for (const s of b.squads) {
    if (s.state === 'dead' || s.state === 'rout' || s.initial < 4 || s.alive === 0) continue;
    const k = ui();
    if (s.team === 0 && s.state === 'wait') {
      ctx.fillStyle = '#f0c35a'; ctx.font = `bold ${10 * k}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('伏', s.cx, s.cy - 14 * k);
    }
    const w = 22 * k, m = Math.min(1, Math.max(0, s.morale) / 100);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(s.cx - w / 2 - k, s.cy - 11 * k, w + 2 * k, 4 * k);
    ctx.fillStyle = m > 0.5 ? (s.team ? '#ff9b7a' : '#8fc4ff') : m > 0.25 ? '#f0c35a' : '#ff4b3a';
    ctx.fillRect(s.cx - w / 2, s.cy - 10 * k, w * m, 2 * k);
  }
  // 特效
  for (const f of state.fx) {
    const k = f.t / f.T;
    if (f.kind === 'dust') {
      ctx.fillStyle = `rgba(230,215,180,${0.5 * (1 - k)})`;
      ctx.beginPath(); ctx.arc(f.x, f.y, (2 + k * f.r) * LK, 0, Math.PI * 2); ctx.fill();
    } else if (f.kind === 'spark') {
      ctx.strokeStyle = `rgba(255,240,200,${1 - k})`; ctx.lineWidth = 1.5 * LK;
      ctx.beginPath(); ctx.arc(f.x, f.y, (2 + k * 7) * LK, 0, Math.PI * 2); ctx.stroke();
    } else if (f.kind === 'text') {
      ctx.globalAlpha = 1 - k;
      const u = ui();
      ctx.fillStyle = f.color; ctx.font = `bold ${16 * u}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y - k * 18 * u);
      ctx.globalAlpha = 1;
    }
  }
}

function consumeEvents() {
  const b = state.battle;
  const g = state.decal.getContext('2d');
  for (const ev of b.events) {
    if (ev.kind === 'death') {
      g.fillStyle = ev.team === 0 ? 'rgba(40,60,110,0.55)' : 'rgba(110,35,28,0.55)';
      g.fillRect(ev.x - 1.5 * LK, ev.y - 1.5 * LK, 3 * LK, 3 * LK);
    } else if (ev.kind === 'impact') {
      if (state.fx.length < 400) state.fx.push({ kind: 'dust', x: ev.x, y: ev.y, t: 0, T: 0.6, r: 4 + ev.power * 0.06 });
      state.shake = Math.min(6, state.shake + ev.power * 0.012);
    } else if (ev.kind === 'brace' || ev.kind === 'stake') {
      if (state.fx.length < 400) state.fx.push({ kind: 'spark', x: ev.x, y: ev.y, t: 0, T: 0.35 });
    } else if (ev.kind === 'rout') {
      state.fx.push({ kind: 'text', text: '潰', x: ev.x, y: ev.y, t: 0, T: 1.6, color: ev.team ? '#ffb39b' : '#9fc8ff' });
    } else if (ev.kind === 'shock') {
      state.fx.push({ kind: 'text', text: '營破！全軍動搖', x: ev.x, y: ev.y, t: 0, T: 2.2, color: '#f0c35a' });
      state.shake = Math.min(6, state.shake + 3);
    } else if (ev.kind === 'trigger') {
      state.fx.push({ kind: 'text', text: '殺！', x: ev.x, y: ev.y, t: 0, T: 1.2, color: '#f0c35a' });
    }
  }
  b.events.length = 0;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (state.mode === 'battle') {
    const b = state.battle;
    // 固定 60Hz 步進；每幀模擬最多花 12ms，算不完就讓戰鬥放慢，而不是讓畫面卡住
    state.acc = Math.min(state.acc + dt * 60 * state.speed, 16);
    const t0 = performance.now();
    while (state.acc >= 1 && !b.result) {
      b.step();
      state.acc--;
      if (performance.now() - t0 > 12) { state.acc = Math.min(state.acc, 1); break; }
    }
    consumeEvents();
    if (b.result) finishBattle();
    else if ((now | 0) % 6 === 0) updateHud();
  }
  for (const f of state.fx) f.t += dt;
  state.fx = state.fx.filter((f) => f.t < f.T);
  state.shake *= Math.pow(0.02, dt);

  const { dpr } = view;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#12140f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (state.level && state.mode !== 'menu') {
    const sx = (Math.random() - 0.5) * state.shake, sy = (Math.random() - 0.5) * state.shake;
    const sc = S();
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (originX() + sx), dpr * (originY() + sy));
    ctx.drawImage(state.terrainImg, 0, 0, W, H);
    if (state.mode === 'deploy') drawDeploy();
    else if (state.battle) drawBattle();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2 * ui();
    ctx.strokeRect(0, 0, W, H);
  }
  requestAnimationFrame(frame);
}

setTool('cav');
setBrush(1);
layout();
showMenu();
updateHud();
requestAnimationFrame(frame);

// 供除錯與自動驗證使用
window.__outnumbered = { state, LEVELS, loadLevel, startBattle, paint, erase, setTool, setBrush, allClusters, setPath, toggleAmbush, clusterOf, nearestPlacedKey, cam, view, zoomAt };
