// 迴線 Loopline — 純邏輯模擬（無 DOM，可在 node 跑驗證）
// 軌跡模型：筆劃重新取樣成等距 STEP 的位移序列 d_i。
// 第 k 次重複時，頭部每一步位移 = F · T^k · d_i
//   T^k：關卡的重複規則（不變／沿筆劃方向鏡像／旋轉 kθ）
//   F  ：反彈累積的鏡射（以原始筆劃為基準，傳送不改變 F）

export const W = 600;
export const H = 900;
export const STEP = 4;
export const HEAD_R = 5; // 線的半寬，用於碰撞容差
export const SNAP_DEG = 15; // 方向輔助的對齊刻度
export const SNAP_TOL = 6; // 偏差在幾度內會被對齊

// ---------- 2x2 矩陣 [a, b, c, d]：x' = a x + b y, y' = c x + d y ----------
export const I = [1, 0, 0, 1];
export const mul = (m, n) => [
  m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3],
  m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
];
export const apply = (m, x, y) => [m[0] * x + m[1] * y, m[2] * x + m[3] * y];
// 以「方向 (ux, uy)」為軸的鏡射
export function reflectAbout(ux, uy) {
  const l = Math.hypot(ux, uy) || 1;
  ux /= l; uy /= l;
  return [2 * ux * ux - 1, 2 * ux * uy, 2 * ux * uy, 2 * uy * uy - 1];
}
export function rot(deg) {
  const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return [c, -s, s, c];
}

// 第 k 份複本的規則矩陣
export function copyMatrix(rule, k, axis) {
  if (rule.type === 'mirror') return k % 2 ? axis : I;
  if (rule.type === 'rotate') return rot(rule.deg * k);
  return I;
}

// ---------- 筆劃取樣 ----------
// 把新的原始點餵進來，產生等距 STEP 的點；回傳是否已用完墨水
export function feedStroke(stroke, x, y, maxSteps) {
  let last = stroke[stroke.length - 1];
  let dx = x - last.x, dy = y - last.y, d = Math.hypot(dx, dy);
  const added = [];
  while (d >= STEP && stroke.length - 1 < maxSteps) {
    const p = { x: last.x + (dx / d) * STEP, y: last.y + (dy / d) * STEP };
    stroke.push(p); added.push(p);
    last = p; dx = x - last.x; dy = y - last.y; d = Math.hypot(dx, dy);
  }
  return { added, full: stroke.length - 1 >= maxSteps };
}

// ---------- 幾何 ----------
// 線段 p→q 與 a→b 相交時回傳 p→q 上的參數 t，否則 -1
function segHit(px, py, qx, qy, ax, ay, bx, by) {
  const rx = qx - px, ry = qy - py, sx = bx - ax, sy = by - ay;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return -1;
  const t = ((ax - px) * sy - (ay - py) * sx) / den;
  const u = ((ax - px) * ry - (ay - py) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
}
export function allWalls(level) {
  if (level.edgeBounce === false) return [...(level.walls || [])];
  return [
    { a: { x: 0, y: -400 }, b: { x: 0, y: H + 400 }, edge: true },
    { a: { x: W, y: -400 }, b: { x: W, y: H + 400 }, edge: true },
    ...(level.walls || []),
  ];
}
export function firstWallHit(walls, px, py, qx, qy) {
  let best = null;
  for (const w of walls) {
    const t = segHit(px, py, qx, qy, w.a.x, w.a.y, w.b.x, w.b.y);
    if (t >= 0 && (!best || t < best.t)) best = { t, w };
  }
  return best;
}

// 檢查一個點對目標／障礙的影響；回傳 { collected:[idx], dead:bool }
export function probe(level, x, y, collected) {
  const res = { collected: [], dead: false };
  (level.targets || []).forEach((t, i) => {
    if (!collected.has(i) && Math.hypot(x - t.x, y - t.y) < t.r + HEAD_R) res.collected.push(i);
  });
  for (const o of level.obstacles || []) {
    if (Math.hypot(x - o.x, y - o.y) < o.r + HEAD_R * 0.6) { res.dead = true; break; }
  }
  return res;
}

// ---------- 播放 ----------
export class Run {
  constructor(level, stroke, collected = new Set()) {
    this.level = level;
    this.walls = allWalls(level);
    this.d = [];
    for (let i = 0; i < stroke.length - 1; i++) {
      this.d.push([stroke[i + 1].x - stroke[i].x, stroke[i + 1].y - stroke[i].y]);
    }
    const s0 = stroke[0], s1 = stroke[stroke.length - 1];
    let Dx = s1.x - s0.x, Dy = s1.y - s0.y;
    // 方向輔助：整體方向接近 15° 的倍數時，重複部分對齊過去（徒手誤差不會越積越大）
    this.snapDeg = 0;
    if (level.assist !== false && Math.hypot(Dx, Dy) > 20) {
      const ang = (Math.atan2(Dy, Dx) * 180) / Math.PI;
      const diff = Math.round(ang / SNAP_DEG) * SNAP_DEG - ang;
      if (Math.abs(diff) <= SNAP_TOL && Math.abs(diff) > 1e-6) {
        const R = rot(diff);
        this.d = this.d.map(([x, y]) => apply(R, x, y));
        [Dx, Dy] = apply(R, Dx, Dy);
        this.snapDeg = diff;
      }
    }
    this.axis = Math.hypot(Dx, Dy) > 1 ? reflectAbout(Dx, Dy) : reflectAbout(1, 0);
    this.F = I;
    this.k = 1;
    this.i = 0;
    this.x = s1.x; this.y = s1.y;
    this.trail = stroke.map((p) => ({ x: p.x, y: p.y }));
    this.history = stroke.map((p) => ({ x: p.x, y: p.y })); // 完整路徑（設計／除錯用）
    this.bodyLen = stroke.length;
    this.collected = new Set(collected);
    this.status = 'running';
    this.events = [];
    this.portalLock = null;
    this.maxCopies = level.maxCopies || 40;
    this.steps = 0;
  }

  stepVec() {
    const M = mul(this.F, copyMatrix(this.level.rule, this.k, this.axis));
    return apply(M, this.d[this.i][0], this.d[this.i][1]);
  }

  step() {
    if (this.status !== 'running' || !this.d.length) return;
    let [vx, vy] = this.stepVec();
    let nx = this.x + vx, ny = this.y + vy;
    const hit = firstWallHit(this.walls, this.x, this.y, nx, ny);
    if (hit) {
      const w = hit.w;
      this.F = mul(reflectAbout(w.b.x - w.a.x, w.b.y - w.a.y), this.F);
      [vx, vy] = this.stepVec();
      nx = this.x + vx; ny = this.y + vy;
      this.events.push({ type: 'bounce', x: this.x, y: this.y, edge: !!w.edge });
      if (firstWallHit(this.walls, this.x, this.y, nx, ny)) { nx = this.x; ny = this.y; }
    }
    this.x = nx; this.y = ny;
    this.trail.push({ x: nx, y: ny });
    this.history.push({ x: nx, y: ny });
    if (this.trail.length > this.bodyLen + 8) this.trail.splice(0, this.trail.length - this.bodyLen);
    this.steps++;

    this.i++;
    if (this.i >= this.d.length) {
      this.i = 0; this.k++;
      this.events.push({ type: 'copy', k: this.k });
    }

    // 傳送門（雙向；離開出口範圍前不再觸發）
    const portals = this.level.portals || [];
    if (this.portalLock) {
      const p = this.portalLock;
      if (Math.hypot(this.x - p.x, this.y - p.y) > p.r + HEAD_R) this.portalLock = null;
    } else {
      for (const pair of portals) {
        for (const [src, dst] of [[pair.a, pair.b], [pair.b, pair.a]]) {
          if (Math.hypot(this.x - src.x, this.y - src.y) < pair.r) {
            const ox = this.x - src.x, oy = this.y - src.y;
            this.x = dst.x + ox; this.y = dst.y + oy;
            this.trail.push({ x: this.x, y: this.y, brk: true });
            this.history.push({ x: this.x, y: this.y, brk: true });
            this.portalLock = { x: dst.x, y: dst.y, r: pair.r };
            this.events.push({ type: 'portal', from: src, to: dst });
            break;
          }
        }
        if (this.portalLock) break;
      }
    }

    const pr = probe(this.level, this.x, this.y, this.collected);
    for (const idx of pr.collected) {
      this.collected.add(idx);
      this.events.push({ type: 'collect', idx });
    }
    if (this.collected.size === (this.level.targets || []).length) {
      this.status = 'won';
      return;
    }
    if (pr.dead) { this.status = 'dead'; this.events.push({ type: 'dead', x: this.x, y: this.y }); return; }
    if (this.x < -30 || this.x > W + 30 || this.y < -30 || this.y > H + 30) { this.status = 'out'; return; }
    if (this.k > this.maxCopies) { this.status = 'exhausted'; }
  }
}

// node 驗證用：給一條原始折線，模擬「畫線＋播放」整個流程
export function simulate(level, rawPoints, maxSteps = 100000) {
  const stroke = [{ ...rawPoints[0] }];
  const collected = new Set();
  const walls = allWalls(level);
  const inkSteps = Math.round(level.ink / STEP);
  let full = false;
  for (let j = 1; j < rawPoints.length && !full; j++) {
    const before = stroke[stroke.length - 1];
    const r = feedStroke(stroke, rawPoints[j].x, rawPoints[j].y, inkSteps);
    full = r.full;
    let prev = before;
    for (const p of r.added) {
      if (firstWallHit(walls, prev.x, prev.y, p.x, p.y)) return { status: 'draw-wall' };
      const pr = probe(level, p.x, p.y, collected);
      pr.collected.forEach((i) => collected.add(i));
      if (pr.dead) return { status: 'draw-dead' };
      prev = p;
    }
  }
  if (!full) return { status: 'short', len: (stroke.length - 1) * STEP };
  const run = new Run(level, stroke, collected);
  for (let s = 0; s < maxSteps && run.status === 'running'; s++) run.step();
  return { status: run.status, copies: run.k, steps: run.steps, collected: run.collected.size, run };
}
