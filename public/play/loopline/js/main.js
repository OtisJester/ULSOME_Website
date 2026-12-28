import { W, H, STEP, Run, feedStroke, probe, allWalls, firstWallHit, copyMatrix, reflectAbout, apply } from './sim.js';
import { buildLevels, RULE_TEXT, CHAPTERS } from './levels.js';
import { sfx, setMuted, isMuted } from './audio.js';

const LEVELS = buildLevels();
const DEBUG = new URLSearchParams(location.search).has('debug');
const SPEED = 270; // px/s
const $ = (id) => document.getElementById(id);
const cv = $('c');
const ctx = cv.getContext('2d');

const COLORS = {
  paper: '#efe9dd', grid: 'rgba(31,42,74,0.07)', ink: '#1f2a4a', inkSoft: 'rgba(31,42,74,0.18)',
  target: ['#e0532f', '#e39b1b', '#3a8fd1', '#c0418a', '#3aa36b'], obstacle: '#141414',
  wall: '#2a8c82', portal: ['#7a4fd0', '#d0662a'],
};

// ---------- 存檔（失敗時不影響遊玩） ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem('loopline:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('loopline:' + k, JSON.stringify(v)); } catch { /* ignore */ } },
};
const done = new Set(store.get('done', []));

// ---------- 狀態 ----------
let lvIndex = Math.min(store.get('level', 0), LEVELS.length - 1);
let level = LEVELS[lvIndex];
let walls = allWalls(level);
let state = 'idle'; // idle | drawing | playing | won | failed
let stroke = null;
let collected = new Set();
let run = null;
let acc = 0;
let fx = []; // 特效
let failTimer = 0;
let pops = new Map(); // 目標被收集的時間
let t0 = performance.now();
let inkSteps = 0;
let fails = 0; // 本關失敗次數，2 次後出現提示
let showHint = false;
let preview = null; // 畫線中：下一次重複的預覽路徑
let prevRuleKey = null;
let activeDemo = 'none';

// ---------- 版面 ----------
let view = { s: 1, ox: 0, oy: 0, dpr: 1 };
function layout() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  const top = Math.max(90, $('hud').getBoundingClientRect().bottom + 10), bottom = ($('hint').offsetHeight || 20) + 24;
  const s = Math.min((innerWidth - 16) / W, (innerHeight - top - bottom) / H);
  view = { s, ox: (innerWidth - W * s) / 2, oy: top + (innerHeight - top - bottom - H * s) / 2, dpr };
  const rc = $('rulecard');
  rc.style.left = `${view.ox + (W * s) / 2}px`;
  rc.style.top = `${view.oy + H * s * 0.46}px`;
}
addEventListener('resize', layout);
layout();
const toBoard = (e) => ({ x: (e.clientX - view.ox) / view.s, y: (e.clientY - view.oy) / view.s });

// ---------- 關卡 ----------
function ruleIcon(rule) {
  const base = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
  if (rule.type === 'mirror') return base + '<path d="M3 16 Q7 6 11 12"/><path d="M13 12 Q17 18 21 8" opacity=".55"/><path d="M12 3v18" stroke-dasharray="2 3" stroke-width="1.3"/></svg>';
  if (rule.type === 'rotate') return base + '<path d="M19 12a7 7 0 1 1-3-5.7"/><path d="M16 3v4h4"/></svg>';
  return base + '<path d="M3 15 Q6 8 9 12"/><path d="M9 12 Q12 5 15 9" opacity=".7"/><path d="M15 9 Q18 2 21 6" opacity=".45"/></svg>';
}
function loadLevel(i) {
  lvIndex = (i + LEVELS.length) % LEVELS.length;
  level = LEVELS[lvIndex];
  walls = allWalls(level);
  inkSteps = Math.round(level.ink / STEP);
  store.set('level', lvIndex);
  $('lv-num').textContent = `${lvIndex + 1} / ${LEVELS.length}`;
  $('lv-name').textContent = level.name;
  const rt = RULE_TEXT[level.rule.type];
  const extra = level.rule.type === 'rotate' ? ` ${level.rule.deg}°` : '';
  const ruleKey = `${level.rule.type}:${level.rule.deg || ''}`;
  $('rule').innerHTML = `${ruleIcon(level.rule)}<span><small>重複規則　</small><b>${rt.name}${extra}</b></span>`;
  let shouldShowCard = false;
  if (level.reveal) {
    $('rc-kicker').textContent = `${level.reveal.badge}・第 ${lvIndex + 1} 關 ${level.name}`;
    $('rc-title').textContent = level.reveal.title;
    $('rc-desc').textContent = level.reveal.desc;
    activeDemo = level.reveal.demo || level.rule.type;
    shouldShowCard = true;
  } else {
    $('rc-kicker').textContent = `第 ${lvIndex + 1} 關・${level.name}`;
    $('rc-title').textContent = `重複規則：${rt.name}${extra}`;
    $('rc-desc').textContent = level.rule.type === 'rotate' ? `每次重複再順時針轉 ${level.rule.deg}°` : rt.desc;
    activeDemo = level.rule.type;
    shouldShowCard = prevRuleKey !== null && ruleKey !== prevRuleKey;
  }
  prevRuleKey = ruleKey;
  $('rule').classList.remove('pulse'); void $('rule').offsetWidth; $('rule').classList.add('pulse');
  $('hint').textContent = level.hint;
  layout();
  fails = 0; showHint = false;
  $('hint-btn').classList.add('hidden'); $('hint-btn').classList.remove('on');
  resetAttempt();
  showRuleCard(shouldShowCard);
}

// ---------- 規則卡（關卡開始時置中顯示，下筆後收起） ----------
let ruleCardOn = false;
let demoT0 = 0;
function showRuleCard(on) {
  const rc = $('rulecard');
  ruleCardOn = on;
  if (on) {
    rc.classList.remove('hidden');
    requestAnimationFrame(() => rc.classList.remove('fade'));
    demoT0 = performance.now();
  } else if (!rc.classList.contains('hidden')) {
    rc.classList.add('fade');
    setTimeout(() => { if (!ruleCardOn) rc.classList.add('hidden'); }, 260);
  }
}
// 示範筆劃：一小段彎曲的線，套用本關規則重複數次
const demoStroke = (bulge) => Array.from({ length: 13 }, (_, i) => {
  const t = i / 12;
  return { x: 60 * t, y: -bulge * 4 * t * (1 - t) + 6 * t };
});
function demoPath(rule) {
  // 旋轉關用較直的筆劃，才看得出整體繞成的形狀
  const DEMO_STROKE = demoStroke(rule.type === 'rotate' ? 7 : 26);
  const d = [];
  for (let i = 0; i < DEMO_STROKE.length - 1; i++) d.push([DEMO_STROKE[i + 1].x - DEMO_STROKE[i].x, DEMO_STROKE[i + 1].y - DEMO_STROKE[i].y]);
  const D = [DEMO_STROKE.at(-1).x - DEMO_STROKE[0].x, DEMO_STROKE.at(-1).y - DEMO_STROKE[0].y];
  const axis = reflectAbout(D[0], D[1]);
  let copies = rule.type === 'none' ? 3 : rule.type === 'mirror' ? 4 : Math.min(10, 360 / gcd(360, rule.deg));
  const out = [];
  let x = 0, y = 0;
  for (let k = 0; k < copies; k++) {
    const seg = [{ x, y }];
    const M = copyMatrix(rule, k, axis);
    for (const [dx, dy] of d) { const [vx, vy] = apply(M, dx, dy); x += vx; y += vy; seg.push({ x, y }); }
    out.push(seg);
  }
  return out;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
let demoCache = null;
function drawDemo(now) {
  const c = $('rc-demo'), g = c.getContext('2d');
  if (['obstacle', 'edge', 'wall', 'portal', 'rotateWall'].includes(activeDemo)) {
    drawMechanicDemo(g, c, activeDemo, now);
    return;
  }
  if (!demoCache || demoCache.rule !== level.rule) {
    const segs = demoPath(level.rule);
    const all = segs.flat();
    const minX = Math.min(...all.map((p) => p.x)), maxX = Math.max(...all.map((p) => p.x));
    const minY = Math.min(...all.map((p) => p.y)), maxY = Math.max(...all.map((p) => p.y));
    const sc = Math.min((c.width - 60) / (maxX - minX || 1), (c.height - 50) / (maxY - minY || 1), 3);
    demoCache = { rule: level.rule, segs, sc, ox: (c.width - (maxX - minX) * sc) / 2 - minX * sc, oy: (c.height - (maxY - minY) * sc) / 2 - minY * sc };
  }
  const { segs, sc, ox, oy } = demoCache;
  g.clearRect(0, 0, c.width, c.height);
  const per = 0.55; // 每份複本的動畫秒數
  const total = segs.length * per + 1.2;
  const t = ((now - demoT0) / 1000) % total;
  // 播完兩輪自動收起，讓玩家看清關卡
  if (now - demoT0 > total * 2000 && state === 'idle') { showRuleCard(false); return; }
  g.lineCap = 'round'; g.lineJoin = 'round';
  segs.forEach((seg, k) => {
    const f = k === 0 ? 1 : Math.max(0, Math.min(1, (t - k * per) / per));
    if (f <= 0) return;
    const n = Math.max(1, Math.round((seg.length - 1) * f));
    g.strokeStyle = k === 0 ? COLORS.ink : COLORS.target[(k - 1) % COLORS.target.length];
    g.globalAlpha = k === 0 ? 1 : 0.85;
    g.lineWidth = k === 0 ? 7 : 5;
    if (k > 0) g.setLineDash([10, 8]); else g.setLineDash([]);
    g.beginPath();
    g.moveTo(ox + seg[0].x * sc, oy + seg[0].y * sc);
    for (let i = 1; i <= n; i++) g.lineTo(ox + seg[i].x * sc, oy + seg[i].y * sc);
    g.stroke();
  });
  g.setLineDash([]); g.globalAlpha = 1;
  // 起點與「你畫的」標記
  const s0 = segs[0][0], e0 = segs[0].at(-1);
  g.fillStyle = COLORS.ink;
  g.beginPath(); g.arc(ox + s0.x * sc, oy + s0.y * sc, 6, 0, 7); g.fill();
  g.font = 'bold 20px "Noto Sans TC", sans-serif'; g.textAlign = 'center';
  g.fillText('你畫的', ox + ((s0.x + e0.x) / 2) * sc, oy + Math.min(...segs[0].map((p) => p.y)) * sc - 10);
}
function drawPartialLine(g, pts, progress) {
  if (pts.length < 2 || progress <= 0) return;
  const total = pts.length - 1;
  const exact = Math.min(total, progress * total);
  const full = Math.floor(exact);
  const frac = exact - full;
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i <= full; i++) g.lineTo(pts[i].x, pts[i].y);
  if (full < total && frac > 0) {
    g.lineTo(
      pts[full].x + (pts[full + 1].x - pts[full].x) * frac,
      pts[full].y + (pts[full + 1].y - pts[full].y) * frac,
    );
  }
  g.stroke();
}
function samplePoly(pts, step = 4) {
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let j = 1; j <= n; j++) out.push({ x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n });
  }
  return out;
}
function drawWallGraphic(g, x0, y0, x1, y1) {
  g.save();
  g.strokeStyle = COLORS.wall; g.lineCap = 'round'; g.lineWidth = 10;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.setLineDash([4, 6]);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.restore();
}
function drawPortalGraphic(g, x, y, r, dir, time) {
  const col = COLORS.portal[0];
  g.save(); g.translate(x, y);
  g.fillStyle = col + '22'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.rotate(time * 1.6 * dir);
  g.strokeStyle = col; g.lineWidth = 3; g.setLineDash([6, 5]);
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  g.setLineDash([]);
  g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 0.45, 0, 7); g.stroke();
  g.restore();
}
function drawMechanicDemo(g, c, kind, now) {
  const elapsed = (now - demoT0) / 1000;
  const total = kind === 'rotateWall' ? 3.8 : 3.2;
  if (elapsed > total * 2 && state === 'idle') { showRuleCard(false); return; }
  const t = elapsed % total;
  const time = (now - t0) / 1000;
  g.clearRect(0, 0, c.width, c.height);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const segProg = (k, per = 0.55) => Math.max(0, Math.min(1, (t - k * per) / per));

  const drawLabel = (text, x, y) => {
    g.save();
    g.setLineDash([]);
    g.fillStyle = COLORS.ink;
    g.font = 'bold 20px "Noto Sans TC", sans-serif';
    g.textAlign = 'center';
    g.fillText(text, x, y);
    g.restore();
  };
  const drawStartDot = (p) => {
    g.fillStyle = COLORS.ink;
    g.beginPath(); g.arc(p.x, p.y, 6, 0, 7); g.fill();
  };
  const drawBounceRing = (x, y, col, f) => {
    if (f <= 0 || f >= 1) return;
    g.save();
    g.strokeStyle = col; g.globalAlpha = 1 - f; g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, 6 + f * 20, 0, 7); g.stroke();
    g.restore();
  };

  if (kind === 'obstacle') {
    const dots = [130, 240, 350];
    dots.forEach((x) => {
      g.fillStyle = COLORS.obstacle; g.beginPath(); g.arc(x, 168, 14, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.arc(x - 4, 164, 5, 0, 7); g.fill();
    });
    const arch = (cx) => Array.from({ length: 25 }, (_, i) => {
      const a = Math.PI + (Math.PI * i) / 24;
      return { x: cx + 55 * Math.cos(a), y: 168 + 55 * Math.sin(a) };
    });
    const segs = dots.map(arch);
    segs.forEach((pts, k) => {
      const f = k === 0 ? 1 : segProg(k);
      if (f <= 0) return;
      g.strokeStyle = k === 0 ? COLORS.ink : COLORS.target[(k - 1) % COLORS.target.length];
      g.lineWidth = k === 0 ? 7 : 5;
      g.setLineDash(k === 0 ? [] : [10, 8]);
      drawPartialLine(g, pts, f);
    });
    g.setLineDash([]);
    drawStartDot(segs[0][0]);
    drawLabel('你畫的', 130, 96);
  } else if (kind === 'edge') {
    g.fillStyle = 'rgba(31,42,74,0.28)';
    g.fillRect(390, 24, 10, 212);
    const s0 = samplePoly([{ x: 118, y: 60 }, { x: 386, y: 146 }]);
    const s1 = samplePoly([{ x: 386, y: 146 }, { x: 118, y: 232 }]);
    g.strokeStyle = COLORS.ink; g.lineWidth = 7; g.setLineDash([]);
    drawPartialLine(g, s0, Math.max(0, Math.min(1, t / 0.55)));
    const f1 = segProg(1, 0.7);
    if (f1 > 0) {
      g.strokeStyle = COLORS.target[0]; g.lineWidth = 5; g.setLineDash([10, 8]);
      drawPartialLine(g, s1, f1);
      g.setLineDash([]);
      drawBounceRing(386, 146, COLORS.ink, Math.min(1, (t - 0.55) / 0.45));
    }
    drawStartDot(s0[0]);
    drawLabel('你畫的', 225, 62);
  } else if (kind === 'wall') {
    drawWallGraphic(g, 290, 58, 390, 158);
    const s0 = samplePoly([{ x: 82, y: 108 }, { x: 334, y: 108 }]);
    const s1 = samplePoly([{ x: 334, y: 108 }, { x: 334, y: 232 }]);
    g.strokeStyle = COLORS.ink; g.lineWidth = 7; g.setLineDash([]);
    drawPartialLine(g, s0, Math.max(0, Math.min(1, t / 0.55)));
    const f1 = segProg(1, 0.65);
    if (f1 > 0) {
      g.strokeStyle = COLORS.target[0]; g.lineWidth = 5; g.setLineDash([10, 8]);
      drawPartialLine(g, s1, f1);
      g.setLineDash([]);
      drawBounceRing(334, 108, COLORS.wall, Math.min(1, (t - 0.55) / 0.45));
    }
    drawStartDot(s0[0]);
    drawLabel('你畫的', 180, 90);
  } else if (kind === 'portal') {
    drawPortalGraphic(g, 206, 92, 28, 1, time);
    drawPortalGraphic(g, 266, 178, 28, -1, time);
    const s0 = samplePoly([{ x: 64, y: 92 }, { x: 206, y: 92 }]);
    const s1 = samplePoly([{ x: 266, y: 178 }, { x: 420, y: 178 }]);
    g.strokeStyle = COLORS.ink; g.lineWidth = 7; g.setLineDash([]);
    drawPartialLine(g, s0, Math.max(0, Math.min(1, t / 0.55)));
    const f1 = segProg(1, 0.65);
    if (f1 > 0) {
      g.strokeStyle = COLORS.target[0]; g.lineWidth = 5; g.setLineDash([10, 8]);
      drawPartialLine(g, s1, f1);
      g.setLineDash([]);
      drawBounceRing(266, 178, COLORS.portal[0], Math.min(1, (t - 0.55) / 0.45));
    }
    drawStartDot(s0[0]);
    drawLabel('你畫的', 120, 74);
  } else if (kind === 'rotateWall') {
    drawWallGraphic(g, 196, 96, 240, 140);
    const segs = [
      samplePoly([{ x: 162, y: 218 }, { x: 162, y: 118 }]),
      samplePoly([{ x: 162, y: 118 }, { x: 218, y: 118 }, { x: 218, y: 162 }]),
      samplePoly([{ x: 218, y: 162 }, { x: 318, y: 162 }]),
      samplePoly([{ x: 318, y: 162 }, { x: 318, y: 62 }]),
      samplePoly([{ x: 318, y: 62 }, { x: 218, y: 62 }]),
    ];
    segs.forEach((pts, k) => {
      const f = k === 0 ? 1 : segProg(k, 0.48);
      if (f <= 0) return;
      g.strokeStyle = k === 0 ? COLORS.ink : COLORS.target[(k - 1) % COLORS.target.length];
      g.lineWidth = k === 0 ? 7 : 5;
      g.setLineDash(k === 0 ? [] : [10, 8]);
      drawPartialLine(g, pts, f);
    });
    g.setLineDash([]);
    if (t > 0.72) drawBounceRing(218, 118, COLORS.wall, Math.min(1, (t - 0.72) / 0.42));
    drawStartDot(segs[0][0]);
    drawLabel('你畫的', 118, 174);
  }
}
function resetAttempt() {
  state = 'idle'; stroke = null; run = null; preview = null; collected = new Set(); pops = new Map(); acc = 0; failTimer = 0;
  updateHud();
}
function updateHud() {
  const used = stroke ? (stroke.length - 1) / inkSteps : 0;
  $('ink-fill').style.transform = `scaleX(${state === 'playing' || state === 'won' ? 0 : 1 - used})`;
  const got = run ? run.collected.size : collected.size;
  $('count').textContent = `目標 ${got} / ${level.targets.length}`;
}

let toastTimer = 0;
function toast(msg, ms = 1100) {
  const el = $('toast');
  el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

// ---------- 輸入 ----------
function startStroke(p) {
  if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) return;
  resetAttempt();
  const pr = probe(level, p.x, p.y, collected);
  if (pr.dead) { toast('不能從障礙上起筆'); return; }
  stroke = [{ x: p.x, y: p.y }];
  state = 'drawing';
  showRuleCard(false);
  for (const i of pr.collected) collect(i, p.x, p.y);
  sfx('start');
}
function extendStroke(p) {
  const x = Math.max(0, Math.min(W, p.x)), y = Math.max(-20, Math.min(H + 20, p.y));
  let prev = stroke[stroke.length - 1];
  const { added, full } = feedStroke(stroke, x, y, inkSteps);
  for (const q of added) {
    if (firstWallHit(walls, prev.x, prev.y, q.x, q.y)) return fail('筆劃不能穿過牆', q);
    const pr = probe(level, q.x, q.y, collected);
    for (const i of pr.collected) collect(i, q.x, q.y);
    if (pr.dead) return fail('撞到障礙', q);
    prev = q;
  }
  updatePreview();
  updateHud();
  if (full) launch();
}
function launch() {
  preview = null;
  run = new Run(level, stroke, collected);
  state = 'playing';
  acc = 0;
  sfx('launch');
  if (collected.size === level.targets.length) win();
}
function collect(i, x, y) {
  if (collected.has(i) && !run) return;
  collected.add(i);
  pops.set(i, performance.now());
  const t = level.targets[i];
  burst(t.x, t.y, COLORS.target[i % COLORS.target.length], 14);
  sfx('collect', (run ? run.collected.size : collected.size) - 1);
  updateHud();
}
function fail(msg, at) {
  state = 'failed';
  failTimer = 0.9;
  if (at) burst(at.x, at.y, COLORS.obstacle, 18);
  sfx('fail');
  toast(msg);
  fails++;
  if (fails >= 2) $('hint-btn').classList.remove('hidden');
}
// 把目前畫到的部分當成完整一筆，預覽它的下一次重複（教規則，不替玩家解題）
const PREVIEW_LEVEL_CACHE = new WeakMap();
function updatePreview() {
  if (!stroke || stroke.length < 6) { preview = null; return; }
  let ghost = PREVIEW_LEVEL_CACHE.get(level);
  if (!ghost) {
    ghost = { ...level, obstacles: [], targets: [{ x: -9999, y: -9999, r: 1 }], maxCopies: 99 };
    PREVIEW_LEVEL_CACHE.set(level, ghost);
  }
  const r = new Run(ghost, stroke, new Set());
  for (let i = 0; i < stroke.length - 1 && r.status === 'running'; i++) r.step();
  preview = r.history.slice(stroke.length - 1);
}
function win() {
  state = 'won';
  sfx('win');
  done.add(level.id); store.set('done', [...done]);
  const last = lvIndex === LEVELS.length - 1;
  $('clear-title').textContent = last ? '全部通關' : '通關';
  $('clear-sub').textContent = run ? `重複了 ${Math.max(0, run.k - 1)} 次` : '一筆就完成了';
  $('next').textContent = last ? '回到第一關' : '下一關 →';
  setTimeout(() => state === 'won' && $('clear').classList.remove('hidden'), 650);
}

cv.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  ensureAudio();
  cv.setPointerCapture(e.pointerId);
  if (state === 'won') return;
  startStroke(toBoard(e));
});
cv.addEventListener('pointermove', (e) => {
  if (state !== 'drawing') return;
  let evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  if (!evs.length) evs = [e];
  for (const ev of evs) { if (state !== 'drawing') break; extendStroke(toBoard(ev)); }
});
const endStroke = () => {
  if (state !== 'drawing') return;
  toast('墨水要用完才會放手');
  sfx('cancel');
  resetAttempt();
};
cv.addEventListener('pointerup', endStroke);
cv.addEventListener('pointercancel', endStroke);

addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') resetAttempt();
  if (e.key === 'n' || e.key === 'N' || e.key === ']') { $('clear').classList.add('hidden'); loadLevel(lvIndex + 1); }
  if (e.key === 'p' || e.key === 'P' || e.key === '[') { $('clear').classList.add('hidden'); loadLevel(lvIndex - 1); }
  if (DEBUG && (e.key === 's' || e.key === 'S')) playSolution();
});

// 除錯：自動畫出參考解
function playSolution() {
  const pts = level.solution;
  startStroke(pts[0]);
  for (let i = 1; i < pts.length && state === 'drawing'; i++) extendStroke(pts[i]);
}

// ---------- UI ----------
let audioReady = false;
function ensureAudio() { if (!audioReady) { audioReady = true; sfx('init'); } }
$('start').onclick = () => { ensureAudio(); $('intro').classList.add('hidden'); store.set('seen', 1); };
if (store.get('seen', 0)) $('intro').classList.add('hidden');
$('menu-btn').onclick = () => { buildMenu(); $('menu').classList.remove('hidden'); };
$('menu-close').onclick = () => $('menu').classList.add('hidden');
$('menu').onclick = (e) => { if (e.target.id === 'menu') $('menu').classList.add('hidden'); };
$('again').onclick = () => { $('clear').classList.add('hidden'); resetAttempt(); };
$('next').onclick = () => { $('clear').classList.add('hidden'); loadLevel(lvIndex + 1); };
$('rulecard').onclick = () => showRuleCard(false);
$('rule').onclick = () => { if (state !== 'drawing' && state !== 'playing') showRuleCard(!ruleCardOn); };
$('hint-btn').onclick = () => { showHint = !showHint; $('hint-btn').classList.toggle('on', showHint); };
$('mute').onclick = () => { setMuted(!isMuted()); $('mute').textContent = isMuted() ? '🔇' : '🔊'; store.set('muted', isMuted()); };
setMuted(store.get('muted', false)); $('mute').textContent = isMuted() ? '🔇' : '🔊';
function buildMenu() {
  const box = $('levels');
  box.innerHTML = '';
  CHAPTERS.forEach((ch) => {
    const items = LEVELS.map((lv, i) => ({ lv, i })).filter(({ lv }) => lv.chapter === ch.id);
    if (!items.length) return;
    const group = document.createElement('div');
    group.className = 'ch-group';
    const head = document.createElement('div');
    head.className = 'ch-head';
    head.innerHTML = `<b>${ch.id}. ${ch.name}</b><span>${ch.subtitle}</span>`;
    group.appendChild(head);
    const grid = document.createElement('div');
    grid.className = items.length >= 5 ? 'ch-grid cols-5' : 'ch-grid';
    items.forEach(({ lv, i }) => {
      const b = document.createElement('button');
      const r = RULE_TEXT[lv.rule.type].name;
      b.innerHTML = `${i + 1}<small>${lv.name}・${r}</small>`;
      if (done.has(lv.id)) b.classList.add('done');
      if (i === lvIndex) b.classList.add('cur');
      b.onclick = () => { $('menu').classList.add('hidden'); loadLevel(i); };
      grid.appendChild(b);
    });
    group.appendChild(grid);
    box.appendChild(group);
  });
}

// ---------- 特效 ----------
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 160;
    fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.3, t: 0, color, r: 2 + Math.random() * 3 });
  }
}

// ---------- 主迴圈 ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render(now);
  if (ruleCardOn) drawDemo(now);
  requestAnimationFrame(frame);
}
function update(dt) {
  if (state === 'playing' && run) {
    acc += dt * SPEED / STEP;
    while (acc >= 1 && run.status === 'running') {
      acc -= 1;
      run.step();
      for (const ev of run.events) handleEvent(ev);
      run.events.length = 0;
    }
    if (run.status === 'won') win();
    else if (run.status === 'dead') fail('撞到障礙', { x: run.x, y: run.y });
    else if (run.status === 'out') fail('軌跡離開畫面');
    else if (run.status === 'exhausted') fail('繞不到所有目標');
  }
  if (state === 'failed') {
    failTimer -= dt;
    if (failTimer <= 0) resetAttempt();
  }
  for (const p of fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; }
  fx = fx.filter((p) => p.t < p.life);
}
function handleEvent(ev) {
  if (ev.type === 'collect') {
    pops.set(ev.idx, performance.now());
    const t = level.targets[ev.idx];
    burst(t.x, t.y, COLORS.target[ev.idx % COLORS.target.length], 14);
    sfx('collect', run.collected.size - 1);
    updateHud();
  } else if (ev.type === 'bounce') { sfx('bounce'); burst(ev.x, ev.y, ev.edge ? COLORS.inkSoft : COLORS.wall, 5); }
  else if (ev.type === 'portal') { sfx('portal'); burst(ev.to.x, ev.to.y, COLORS.portal[0], 10); }
  else if (ev.type === 'copy') sfx('tick');
}

function render(now) {
  const { s, ox, oy, dpr } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#d9d1c1';
  ctx.fillRect(0, 0, innerWidth, innerHeight);
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
  const time = (now - t0) / 1000;

  // 紙面
  ctx.fillStyle = COLORS.paper;
  roundRect(0, 0, W, H, 14); ctx.fill();
  ctx.save();
  roundRect(0, 0, W, H, 14); ctx.clip();
  ctx.fillStyle = COLORS.grid;
  for (let x = 30; x < W; x += 30) for (let y = 30; y < H; y += 30) { ctx.beginPath(); ctx.arc(x, y, 1.2, 0, 7); ctx.fill(); }

  // 左右反彈邊（僅在啟用邊界反彈的關卡顯示）
  if (level.edgeBounce !== false) {
    ctx.fillStyle = 'rgba(31,42,74,0.22)';
    ctx.fillRect(0, 0, 4, H); ctx.fillRect(W - 4, 0, 4, H);
  }

  if (DEBUG && level.solution) drawDebug();

  // 傳送門
  (level.portals || []).forEach((pp, i) => {
    const c = COLORS.portal[i % COLORS.portal.length];
    for (const [end, dir] of [[pp.a, 1], [pp.b, -1]]) {
      ctx.save(); ctx.translate(end.x, end.y);
      ctx.fillStyle = c + '22'; ctx.beginPath(); ctx.arc(0, 0, pp.r, 0, 7); ctx.fill();
      ctx.rotate(time * 1.6 * dir);
      ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.arc(0, 0, pp.r, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, pp.r * 0.45, 0, 7); ctx.stroke();
      ctx.restore();
    }
  });

  // 牆
  for (const w of level.walls || []) {
    ctx.strokeStyle = COLORS.wall; ctx.lineCap = 'round'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(w.a.x, w.a.y); ctx.lineTo(w.b.x, w.b.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(w.a.x, w.a.y); ctx.lineTo(w.b.x, w.b.y); ctx.stroke(); ctx.setLineDash([]);
  }

  // 障礙
  for (const o of level.obstacles) {
    ctx.fillStyle = COLORS.obstacle; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(o.x - o.r * 0.3, o.y - o.r * 0.3, o.r * 0.35, 0, 7); ctx.fill();
  }

  // 目標
  const got = run ? run.collected : collected;
  level.targets.forEach((t, i) => {
    const c = COLORS.target[i % COLORS.target.length];
    if (got.has(i)) {
      const k = Math.min(1, (now - (pops.get(i) || 0)) / 350);
      if (k < 1) {
        ctx.strokeStyle = c; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(t.x, t.y, t.r * (1 + k * 1.2), 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = c + '40'; ctx.lineWidth = 2; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r * 0.7, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      return;
    }
    const pulse = 1 + Math.sin(time * 3 + i) * 0.06;
    ctx.strokeStyle = c; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r * pulse - 2, 0, 7); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(t.x, t.y, 4.5, 0, 7); ctx.fill();
  });

  if (showHint) drawHint();

  // 軌跡
  if (state === 'drawing' && preview) drawPreview(preview);
  if (state === 'drawing' && stroke) drawTrail(stroke, 1, false);
  if ((state === 'playing' || state === 'won') && run) drawTrail(run.trail, 1, true);
  if (state === 'failed') {
    const tr = run ? run.trail : stroke;
    if (tr) drawTrail(tr, Math.max(0, failTimer / 0.9), true, true);
  }

  // 粒子
  for (const p of fx) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  ctx.strokeStyle = 'rgba(31,42,74,0.35)'; ctx.lineWidth = 1.5 / s;
  roundRect(0, 0, W, H, 14); ctx.stroke();
}

function drawTrail(pts, alpha, fade, broken) {
  if (!pts || pts.length < 2) return;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const n = pts.length;
  // 分段畫出尾端漸淡
  const segs = 12;
  for (let g = 0; g < segs; g++) {
    const a = Math.floor((g * (n - 1)) / segs), b = Math.floor(((g + 1) * (n - 1)) / segs);
    if (b <= a) continue;
    const k = fade ? 0.25 + 0.75 * ((g + 1) / segs) : 1;
    ctx.globalAlpha = alpha * k;
    ctx.strokeStyle = broken ? '#5a5248' : COLORS.ink;
    ctx.lineWidth = 8;
    // 分段之間用平頭，避免半透明圓頭重疊成一顆顆深色點
    ctx.lineCap = 'butt';
    if (g === 0) {
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, 4, 0, 7); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y);
    for (let i = a + 1; i <= b; i++) {
      if (pts[i].brk) ctx.moveTo(pts[i].x, pts[i].y); else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
  const h = pts[n - 1];
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath(); ctx.arc(h.x, h.y, 7, 0, 7); ctx.fill();
  ctx.fillStyle = COLORS.paper;
  ctx.beginPath(); ctx.arc(h.x, h.y, 2.5, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
}

function drawPreview(pts) {
  ctx.save();
  ctx.strokeStyle = 'rgba(31,42,74,0.32)'; ctx.lineWidth = 3; ctx.setLineDash([6, 7]); ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 || p.brk ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}
let hintCache = null;
function drawHint() {
  if (!hintCache || hintCache.lv !== level) hintCache = { lv: level, pts: resampleForDebug(level.solution) };
  const pts = hintCache.pts;
  ctx.save();
  ctx.strokeStyle = 'rgba(224,83,47,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([2, 7]); ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  const a = pts[0], b = pts[pts.length - 1];
  ctx.fillStyle = 'rgba(224,83,47,0.85)';
  ctx.beginPath(); ctx.arc(a.x, a.y, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(224,83,47,0.85)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('起', a.x, a.y + 0.5);
  ctx.restore();
}

let debugCache = null;
function drawDebug() {
  if (!debugCache || debugCache.lv !== level) {
    const r = new Run(level, resampleForDebug(level.solution), new Set());
    r.level = { ...level, targets: [{ x: -9999, y: -9999, r: 1 }] };
    for (let i = 0; i < 4000 && r.status === 'running'; i++) r.step();
    debugCache = { lv: level, hist: r.history };
  }
  ctx.strokeStyle = 'rgba(224,83,47,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath();
  debugCache.hist.forEach((p, i) => (i === 0 || p.brk ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
}
function resampleForDebug(pts) {
  const st = [{ ...pts[0] }];
  for (let i = 1; i < pts.length; i++) feedStroke(st, pts[i].x, pts[i].y, Math.round(level.ink / STEP));
  return st;
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

loadLevel(lvIndex);
requestAnimationFrame(frame);
window.__loopline = { LEVELS, loadLevel, playSolution, renderNow: () => render(performance.now()), get state() { return state; }, get run() { return run; } };
