// 戰鬥模擬（無 DOM 依賴，可在 node 中無頭執行）
import { SCALE, LK, W, H, T, TERRAIN, HILL, UNITS, CHARGE, STAKE, MORALE, BATTLE } from './config.js';
import { spawnFormation } from './levels.js';

// 每名騎兵在同樣深度內撞到的人數約為 √SCALE 倍，每一下的士氣打擊相應減少
const CHARGE_HIT = 1 / Math.sqrt(SCALE);
// 空間雜湊：查詢用粗格（分隊伍，查敵人時不必掃過友軍），碰撞用細格（格寬 = 最大接觸距離）
const HC = 16;
const HOFF = 100;
const HCOLS = Math.ceil((W + 2 * HOFF) / HC);
const HROWS = Math.ceil((H + 2 * HOFF) / HC);
const CC = 2 * Math.max(...Object.values(UNITS).map((d) => d.r)) + 0.01;
const CCOLS = Math.ceil((W + 2 * HOFF) / CC);
const CROWS = Math.ceil((H + 2 * HOFF) / CC);
const NEAR_REFRESH = 0.12; // 每名士兵快取最近敵人的更新間隔（秒）
const NEAR_SLACK = 8; // 格子重建後士兵在同一幀內最多可能移動的距離（含碰撞推擠），遠大於實際值
const qcell = (x, y) => {
  const cx = Math.max(0, Math.min(HCOLS - 1, ((x + HOFF) / HC) | 0));
  const cy = Math.max(0, Math.min(HROWS - 1, ((y + HOFF) / HC) | 0));
  return cy * HCOLS + cx;
};

export class Battle {
  /**
   * @param level 關卡資料
   * @param playerSquads [{ type, members:[{x,y}], path:[[x,y]]|null, wait:boolean }]
   * @param stakes [{x,y}]（我方拒馬，只阻擋敵軍）
   * @param rng 0~1 亂數函式（測試時可注入固定種子）
   */
  constructor(level, playerSquads, stakes, rng = Math.random) {
    this.level = level;
    this.rng = rng;
    this.time = 0;
    this.units = [];
    this.squads = [];
    this.stakes = stakes.map((s) => ({ x: s.x, y: s.y, team: 0 }));
    this.arrows = [];
    this.events = []; // { kind, x, y, ... } 給渲染層做特效，取走後清空
    this.result = null;
    this.tickT = 0;
    this.visT = 0;
    this.winT = 0;
    this.qHead = [new Int32Array(HCOLS * HROWS), new Int32Array(HCOLS * HROWS)];
    this.cHead = new Int32Array(CCOLS * CROWS);
    // 拒馬是靜態的：開戰時建一次格子
    this.stakeCells = new Map();
    for (const k of this.stakes) {
      const c = qcell(k.x, k.y);
      if (!this.stakeCells.has(c)) this.stakeCells.set(c, []);
      this.stakeCells.get(c).push(k);
    }

    for (const ps of playerSquads) {
      if (!ps.members.length) continue;
      this.addSquad(0, ps.type, ps.members, ps.path && ps.path.length ? ps.path : null, ps.wait, 'attack', 1);
    }
    // 敵方大方陣沿正面切成多支約 30 人的部隊：側擊能先打崩一段，再靠潰散連鎖擴大
    for (const f of level.enemy) {
      const k = Math.max(1, Math.round((f.cols * f.rows) / (MORALE.squadSize * SCALE)));
      const pts = spawnFormation(f);
      const ax = f.split === 'x' ? 'x' : 'y';
      const vs = [...new Set(pts.map((p) => p[ax]))].sort((a, b) => a - b);
      for (let i = 0; i < k; i++) {
        const lo = vs[Math.floor((i * vs.length) / k)], hi = vs[Math.floor(((i + 1) * vs.length) / k) - 1];
        const part = pts.filter((p) => p[ax] >= lo && p[ax] <= hi);
        // 沿正面切的各段平移路線保持隊形；縱隊與 funnel 各段走同一條路
        const dy = ax === 'y' && !f.funnel ? (lo + hi) / 2 - f.y : 0; // funnel：全部擠向同一條路（隘口）
        const path = f.path.map(([x, y]) => [x, y + dy]);
        const s = this.addSquad(1, f.type, part, path, false, f.after || 'attack', -1);
        s.shock = f.shock || 0;
        s.stay = !!f.stay; // 駐守部隊（敵營）：不會因為沒目標而前壓
      }
    }
    this.initial = [0, 0];
    for (const s of this.squads) this.initial[s.team] += s.initial;
    this.cliffs = !!level.cliffs; // 有山壁的關卡才做阻擋判定
    const n = this.units.length;
    this.qNext = new Int32Array(n);
    this.cNext = new Int32Array(n);
    // 最近敵人的快取更新錯開到不同幀，避免同一幀全部重查
    this.units.forEach((u, i) => {
      u.idx = i; u.cc = 0; u.px = u.x; u.py = u.y; u.near = null; u.nearT = (i % 7) * (NEAR_REFRESH / 7); u.inRange = false; u.rangeT = 0;
    });
  }

  addSquad(team, type, members, path, wait, after, fwd) {
    const def = UNITS[type];
    const s = {
      id: this.squads.length, team, type, units: [], initial: members.length, alive: members.length,
      morale: team === 1 ? (this.level.enemyMorale ?? MORALE.enemyStart) : (this.level.playerMorale ?? MORALE.start), path, pi: 0, after: path ? after : 'hold', wait,
      state: wait ? 'wait' : path ? 'move' : 'hold',
      cx: 0, cy: 0, lastCombat: -99, lastMelee: -99, fwd, tgt: null, visible: true, routedAt: -1,
    };
    s.maxMorale = s.morale;
    let cx = 0, cy = 0;
    for (const m of members) { cx += m.x; cy += m.y; }
    cx /= members.length; cy /= members.length;
    s.cx = cx; s.cy = cy;
    for (const m of members) {
      const u = {
        team, type, def, sq: s, x: m.x, y: m.y, vx: 0, vy: 0, fx: fwd, fy: 0,
        hp: def.hp, cd: this.rng() * def.cd, fire: this.rng() * (def.fireCd || 1), stun: 0, hitT: 0,
        alive: true, hidden: false, contactT: -99, stuckT: 0, rallyT: 0, ox: m.x - cx, oy: m.y - cy, hx: m.x, hy: m.y, downT: 0,
      };
      s.units.push(u);
      this.units.push(u);
    }
    this.squads.push(s);
    return s;
  }

  terr(x, y) { return this.level.terrain(x, y); }
  blocked(x, y) { return this.level.terrain(x, y) === T.CLIFF; }

  // 撞進山壁時：先試只走 x、再試只走 y（沿壁滑動），都不行就退回
  unblock(u, x0, y0) {
    if (this.blocked(u.x, u.y)) {
      if (!this.blocked(u.x, y0)) { u.y = y0; u.vy = 0; }
      else if (!this.blocked(x0, u.y)) { u.x = x0; u.vx = 0; }
      else { u.x = x0; u.y = y0; u.vx = 0; u.vy = 0; }
    }
    u.px = u.x; u.py = u.y;
  }
  elev(x, y) { return this.level.elev(x, y); }

  // ── 空間雜湊 ──
  rebuildHash() {
    const us = this.units, qh0 = this.qHead[0], qh1 = this.qHead[1], ch = this.cHead, qn = this.qNext, cn = this.cNext;
    qh0.fill(-1); qh1.fill(-1); ch.fill(-1);
    for (let i = 0; i < us.length; i++) {
      const u = us[i];
      if (!u.alive) continue;
      const q = qcell(u.x, u.y), h = u.team === 0 ? qh0 : qh1;
      qn[i] = h[q]; h[q] = i;
      const cx = Math.max(0, Math.min(CCOLS - 1, ((u.x + HOFF) / CC) | 0));
      const cy = Math.max(0, Math.min(CROWS - 1, ((u.y + HOFF) / CC) | 0));
      const c = cy * CCOLS + cx;
      u.cc = c; cn[i] = ch[c]; ch[c] = i;
    }
  }

  // 由近而遠一圈圈掃描敵方格子；已找到的比下一圈可能的最近距離還近就停。
  // 掃描範圍限制在 (x±r, y±r) 涵蓋的格子內，與舊版逐格掃描的結果完全一致
  // （同一幀內士兵已移動、但格子還沒重建，所以提早停止時多留 NEAR_SLACK 的餘裕）
  nearest(x, y, team, r, visibleOnly = true) {
    const head = this.qHead[1 - team], next = this.qNext, us = this.units;
    const bx0 = Math.max(0, ((x - r + HOFF) / HC) | 0), bx1 = Math.min(HCOLS - 1, ((x + r + HOFF) / HC) | 0);
    const by0 = Math.max(0, ((y - r + HOFF) / HC) | 0), by1 = Math.min(HROWS - 1, ((y + r + HOFF) / HC) | 0);
    const cx = Math.max(bx0, Math.min(bx1, ((x + HOFF) / HC) | 0));
    const cy = Math.max(by0, Math.min(by1, ((y + HOFF) / HC) | 0));
    const kMax = Math.max(cx - bx0, bx1 - cx, cy - by0, by1 - cy);
    let best = null, bd = r * r;
    for (let k = 0; k <= kMax; k++) {
      const lb = (k - 1) * HC - NEAR_SLACK;
      if (lb > 0 && bd <= lb * lb) break;
      const y0 = cy - k, y1 = cy + k, x0 = cx - k, x1 = cx + k;
      for (let gy = Math.max(by0, y0); gy <= Math.min(by1, y1); gy++) {
        const edge = gy === y0 || gy === y1;
        for (let gx = Math.max(bx0, x0); gx <= Math.min(bx1, x1); gx++) {
          if (!edge && gx !== x0 && gx !== x1) { gx = x1 - 1; continue; } // 中間列只看左右兩端
          for (let i = head[gy * HCOLS + gx]; i >= 0; i = next[i]) {
            const o = us[i];
            if (!o.alive || (visibleOnly && o.hidden)) continue;
            const d = (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y);
            if (d < bd) { bd = d; best = o; }
          }
        }
      }
    }
    return best;
  }

  nearestEnemy(u, r, visibleOnly = true) { return this.nearest(u.x, u.y, u.team, r, visibleOnly); }

  // 對範圍內每名敵方士兵呼叫 fn；fn 回傳 true 就提早結束
  forEnemies(x, y, team, r, fn) {
    const head = this.qHead[1 - team], next = this.qNext, us = this.units;
    const x0 = Math.max(0, ((x - r + HOFF) / HC) | 0), x1 = Math.min(HCOLS - 1, ((x + r + HOFF) / HC) | 0);
    const y0 = Math.max(0, ((y - r + HOFF) / HC) | 0), y1 = Math.min(HROWS - 1, ((y + r + HOFF) / HC) | 0);
    for (let gy = y0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        for (let i = head[gy * HCOLS + gx]; i >= 0; i = next[i]) if (us[i].alive && fn(us[i])) return;
      }
    }
  }

  anyEnemy(x, y, team, r, visibleOnly) {
    let hit = false;
    const r2 = r * r;
    this.forEnemies(x, y, team, r, (o) => {
      if (visibleOnly && o.hidden) return false;
      hit = (o.x - x) ** 2 + (o.y - y) ** 2 < r2;
      return hit;
    });
    return hit;
  }

  // 快取的最近可見敵人（engageR 內）；目標陣亡、隱身或跑出範圍就提早重查
  cachedNear(u, dt) {
    u.nearT -= dt;
    let n = u.near;
    if (u.nearT <= 0 || (n && (!n.alive || n.hidden || (n.x - u.x) ** 2 + (n.y - u.y) ** 2 > BATTLE.engageR ** 2))) {
      n = u.near = this.nearest(u.x, u.y, u.team, BATTLE.engageR);
      u.nearT = NEAR_REFRESH;
    }
    return n;
  }

  // ── 主迴圈 ──
  step(dt = BATTLE.dt) {
    if (this.result) return;
    this.time += dt;
    this.rebuildHash();

    this.visT -= dt;
    if (this.visT <= 0) { this.visT = 0.25; this.updateVisibility(); }
    this.tickT -= dt;
    if (this.tickT <= 0) { this.tickT = 0.2; this.squadTick(0.2); }

    for (const u of this.units) if (u.alive) this.moveUnit(u, dt);
    this.rebuildHash();
    this.collide(dt);
    // 碰撞推擠不能把人推進山壁：退回本幀移動後的位置
    if (this.cliffs) for (const u of this.units) if (u.alive && this.blocked(u.x, u.y)) { u.x = u.px; u.y = u.py; }
    for (const u of this.units) if (u.alive) this.combat(u, dt);
    this.updateArrows(dt);
    this.cleanup();

    this.winT -= dt;
    if (this.winT <= 0) { this.winT = 0.5; this.checkResult(); }
  }

  updateVisibility() {
    for (const u of this.units) {
      if (!u.alive) continue;
      if (!TERRAIN[this.terr(u.x, u.y)].hide) { u.hidden = false; continue; }
      u.hidden = !this.anyEnemy(u.x, u.y, u.team, BATTLE.hideR, false);
    }
    for (const s of this.squads) s.visible = s.units.some((u) => u.alive && !u.hidden);
  }

  squadTick(dt) {
    const t = this.time;
    // 駐守部隊（敵營）在自家前線全數潰散或陣亡後出營迎戰
    const front = [0, 1].map((tm) => this.squads.some((o) => o.team === tm && !o.stay && o.state !== 'rout' && o.state !== 'dead'));
    for (const s of this.squads) {
      if (s.state === 'dead') continue;
      if (s.stay && !front[s.team] && s.state === 'hold') { s.stay = false; s.state = 'attack'; }
      let cx = 0, cy = 0, n = 0;
      for (const u of s.units) if (u.alive) { cx += u.x; cy += u.y; n++; }
      s.alive = n;
      if (!n) { s.state = 'dead'; continue; }
      s.cx = cx / n; s.cy = cy / n;
      if (s.state === 'rout') continue;

      if (s.morale <= 0 || n < s.initial * MORALE.breakFrac) { this.rout(s); continue; }
      if (t - s.lastCombat > MORALE.calmTime) s.morale = Math.min(s.maxMorale, s.morale + MORALE.recover * dt);

      if (s.state === 'wait') {
        const trig = this.anyEnemy(s.cx, s.cy, s.team, BATTLE.waitTrigger, true);
        if (trig || t - s.lastCombat < 0.5) {
          s.state = s.path ? 'move' : 'attack';
          this.events.push({ kind: 'trigger', x: s.cx, y: s.cy, team: s.team });
        }
      } else if (s.state === 'move') {
        const wp = s.path[s.pi];
        if ((wp[0] - s.cx) ** 2 + (wp[1] - s.cy) ** 2 < 18 * 18) {
          s.pi++;
          if (s.pi >= s.path.length) this.arrive(s);
        }
        // 非騎兵在行軍途中被近戰咬住，就轉為接戰
        if (s.state === 'move' && s.type !== 'cav' && t - s.lastMelee < 0.6) s.state = 'attack';
        // 騎兵走完路線前若已停下纏鬥太久，也轉為接戰
        if (s.state === 'move' && s.type === 'cav' && t - s.lastMelee < 0.3 && this.avgSpeed(s) < 15) s.state = 'attack';
      }

      // 敵方弓兵待命太久沒目標，就前壓
      if (s.team === 1 && s.state === 'hold' && s.type === 'archer' && !s.stay && t - (s.lastShot ?? 0) > 6) s.state = 'attack';
      if (s.state === 'attack') s.tgt = this.findTargetSquad(s);
    }
  }

  avgSpeed(s) {
    let v = 0, n = 0;
    for (const u of s.units) if (u.alive) { v += Math.hypot(u.vx, u.vy); n++; }
    return n ? v / n : 0;
  }

  arrive(s) {
    s.state = s.after;
    if (s.state === 'hold') for (const u of s.units) { u.hx = u.x; u.hy = u.y; }
  }

  // 優先找看得到的敵方部隊；全都藏起來時，朝最近的敵方部隊搜索前進
  findTargetSquad(s) {
    let best = null, bd = Infinity, hid = null, hd = Infinity;
    for (const o of this.squads) {
      if (o.team === s.team || o.state === 'dead' || o.state === 'rout') continue;
      const d = (o.cx - s.cx) ** 2 + (o.cy - s.cy) ** 2;
      if (o.visible) { if (d < bd) { bd = d; best = o; } }
      else if (d < hd) { hd = d; hid = o; }
    }
    return best || hid;
  }

  rout(s) {
    if (s.shock) {
      for (const o of this.squads) if (o !== s && o.team === s.team && o.state !== 'rout' && o.state !== 'dead') o.morale -= s.shock;
      this.events.push({ kind: 'shock', x: s.cx, y: s.cy, team: s.team });
    }
    s.state = 'rout';
    s.routedAt = this.time;
    this.events.push({ kind: 'rout', x: s.cx, y: s.cy, team: s.team });
    for (const o of this.squads) {
      if (o === s || o.team !== s.team || o.state === 'rout' || o.state === 'dead') continue;
      if ((o.cx - s.cx) ** 2 + (o.cy - s.cy) ** 2 < MORALE.cascadeR ** 2) o.morale -= MORALE.cascade;
    }
  }

  speedCap(u) {
    const tr = TERRAIN[this.terr(u.x, u.y)];
    let cap = u.def.speed * (u.type === 'cav' ? tr.cavSpeed : tr.speed);
    // 坡度：沿速度方向取樣高度差
    const sp = Math.hypot(u.vx, u.vy);
    if (sp > 1) {
      const ahead = this.elev(u.x + (u.vx / sp) * 10, u.y + (u.vy / sp) * 10);
      const slope = ahead - this.elev(u.x, u.y);
      if (slope > 0.005) cap *= Math.max(HILL.uphill, 1 - slope * 12);
      else if (slope < -0.005 && u.type === 'cav') { cap *= HILL.downCavCap; u.downT = 1.0; }
    }
    if (u.type === 'cav' && this.time - u.contactT < CHARGE.bogTime) cap *= CHARGE.bogged;
    if (u.team === 1 && this.onStake(u)) cap *= STAKE.slow;
    if (u.sq.state === 'rout') cap *= 1.15;
    return cap;
  }

  // 回傳碰到的拒馬（格寬遠大於接觸距離，查 3×3 格即可）
  onStake(u) {
    if (!this.stakes.length) return null;
    const cx = Math.max(0, Math.min(HCOLS - 1, ((u.x + HOFF) / HC) | 0));
    const cy = Math.max(0, Math.min(HROWS - 1, ((u.y + HOFF) / HC) | 0));
    const rs2 = (STAKE.r + u.def.r) ** 2;
    for (let gy = cy - 1; gy <= cy + 1; gy++) {
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        const list = this.stakeCells.get(gy * HCOLS + gx);
        if (list) for (const k of list) if ((k.x - u.x) ** 2 + (k.y - u.y) ** 2 < rs2) return k;
      }
    }
    return null;
  }

  moveUnit(u, dt) {
    u.cd -= dt; u.fire -= dt; u.hitT -= dt; u.downT -= dt;
    if (u.stun > 0) {
      u.stun -= dt;
      const f = Math.max(0, 1 - 4 * dt);
      u.vx *= f; u.vy *= f;
      const x0 = u.x, y0 = u.y;
      u.x += u.vx * dt; u.y += u.vy * dt;
      if (this.cliffs) this.unblock(u, x0, y0);
      return;
    }
    const s = u.sq;
    let tx = u.x, ty = u.y, go = false;

    // 騎兵衝勢用盡、卡在人群裡：脫離、拉開距離，再衝一次
    if (u.type === 'cav' && s.state !== 'rout') {
      const slow = Math.hypot(u.vx, u.vy) < 14 && this.time - u.contactT < 0.3;
      u.stuckT = slow ? u.stuckT + dt : 0;
      if (u.stuckT > CHARGE.rallyAfter) { u.rallyT = CHARGE.rallyTime; u.stuckT = 0; }
      u.rallyT -= dt;
    }
    if (s.state === 'rout') {
      tx = u.team === 0 ? -60 : W + 60; ty = u.y; go = true;
    } else if (u.rallyT > 0) {
      const near = this.nearestEnemy(u, 40, false);
      if (near) { tx = u.x + (u.x - near.x) * 4; ty = u.y + (u.y - near.y) * 4; }
      else { tx = u.x - s.fwd * 30; ty = u.y; }
      go = true;
    } else {
      const near = this.cachedNear(u, dt);
      const isArcher = u.type === 'archer';
      if (s.state === 'hold' || s.state === 'wait') {
        if (near && !isArcher && (near.x - u.hx) ** 2 + (near.y - u.hy) ** 2 < BATTLE.holdLeash ** 2 && s.state === 'hold') {
          tx = near.x; ty = near.y; go = true;
        } else if ((u.hx - u.x) ** 2 + (u.hy - u.y) ** 2 > 4) {
          tx = u.hx; ty = u.hy; go = true;
        }
      } else if (s.state === 'move') {
        const wp = s.path[s.pi] || s.path[s.path.length - 1];
        if (near && u.type !== 'cav' && (near.x - u.x) ** 2 + (near.y - u.y) ** 2 < 18 * 18) {
          tx = near.x; ty = near.y;
        } else {
          tx = wp[0] + u.ox; ty = wp[1] + u.oy;
        }
        go = true;
      } else if (s.state === 'attack') {
        if (isArcher) {
          u.rangeT -= dt;
          if (u.rangeT <= 0) { u.inRange = !!this.nearestEnemy(u, this.archerRange(u) * 0.85); u.rangeT = 0.2; }
          if (!u.inRange && s.tgt) { tx = s.tgt.cx; ty = s.tgt.cy; go = true; }
        } else if (near) {
          tx = near.x; ty = near.y; go = true;
        } else if (s.tgt) {
          tx = s.tgt.cx + u.ox * 0.5; ty = s.tgt.cy + u.oy * 0.5; go = true;
        }
      }
    }

    let dvx = 0, dvy = 0;
    const cap = this.speedCap(u);
    if (go) {
      const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
      if (d > 0.5) {
        const k = cap * Math.min(1, d / 8);
        dvx = (dx / d) * k; dvy = (dy / d) * k;
      }
    }
    const a = Math.min(1, u.def.steer * dt);
    u.vx += (dvx - u.vx) * a;
    u.vy += (dvy - u.vy) * a;
    const sp = Math.hypot(u.vx, u.vy);
    if (sp > cap) { u.vx *= cap / sp; u.vy *= cap / sp; }
    const x0 = u.x, y0 = u.y;
    u.x += u.vx * dt; u.y += u.vy * dt;
    if (this.cliffs) this.unblock(u, x0, y0);
    if (s.state !== 'rout') {
      u.x = Math.max(2, Math.min(W - 2, u.x));
      u.y = Math.max(2, Math.min(H - 2, u.y));
    }

    // 面向：移動時朝向速度；靜止時朝最近的接戰敵人，否則朝部隊前方
    let fx = s.fwd, fy = 0;
    if (sp > 8) { fx = u.vx / sp; fy = u.vy / sp; }
    else {
      let near = u.near;
      if (near && (!near.alive || near.hidden || (near.x - u.x) ** 2 + (near.y - u.y) ** 2 > 24 * 24)) near = null;
      if (near) { const d = Math.hypot(near.x - u.x, near.y - u.y) || 1; fx = (near.x - u.x) / d; fy = (near.y - u.y) / d; }
      else if (s.state === 'attack' && s.tgt) { const d = Math.hypot(s.tgt.cx - u.x, s.tgt.cy - u.y) || 1; fx = (s.tgt.cx - u.x) / d; fy = (s.tgt.cy - u.y) / d; }
    }
    this.turnToward(u, fx, fy, u.def.turn * dt);
  }

  turnToward(u, fx, fy, maxA) {
    const cur = Math.atan2(u.fy, u.fx), tgt = Math.atan2(fy, fx);
    let d = tgt - cur;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const a = cur + Math.max(-maxA, Math.min(maxA, d));
    u.fx = Math.cos(a); u.fy = Math.sin(a);
  }

  archerRange(u) {
    return u.def.range * (1 + HILL.archerRange * Math.min(1, this.elev(u.x, u.y) / 0.6));
  }

  // ── 碰撞、衝擊、拒馬 ──
  collide() {
    const us = this.units, head = this.cHead, next = this.cNext;
    for (let i = 0; i < us.length; i++) {
      const u = us[i];
      if (!u.alive) continue;
      // 同格排在後面的，加上右、左下、下、右下四格：每對只算一次
      for (let j = next[i]; j >= 0; j = next[j]) this.pair(u, us[j]);
      const c = u.cc, cx = c % CCOLS, cy = (c / CCOLS) | 0;
      if (cx + 1 < CCOLS) for (let j = head[c + 1]; j >= 0; j = next[j]) this.pair(u, us[j]);
      if (cy + 1 < CROWS) {
        const b = c + CCOLS;
        if (cx > 0) for (let j = head[b - 1]; j >= 0; j = next[j]) this.pair(u, us[j]);
        for (let j = head[b]; j >= 0; j = next[j]) this.pair(u, us[j]);
        if (cx + 1 < CCOLS) for (let j = head[b + 1]; j >= 0; j = next[j]) this.pair(u, us[j]);
      }
    }
    // 拒馬：騎兵高速撞上即停下受傷（步兵只減速，由 speedCap 處理）
    if (!this.stakes.length) return;
    for (const u of us) {
      if (!u.alive || u.team !== 1 || u.type !== 'cav') continue;
      const sp = Math.hypot(u.vx, u.vy);
      if (sp < STAKE.cavMinSpeed) continue;
      const k = this.onStake(u);
      if (!k) continue;
      const dx = u.x - k.x, dy = u.y - k.y, rs = STAKE.r + u.def.r;
      const d = Math.hypot(dx, dy) || 0.01;
      this.damage(u, STAKE.dmg + sp * STAKE.speedDmg, null);
      u.vx *= 0.05; u.vy *= 0.05; u.stun = 0.35;
      u.x = k.x + (dx / d) * rs; u.y = k.y + (dy / d) * rs;
      u.sq.morale -= 0.6;
      u.sq.lastCombat = this.time;
      this.events.push({ kind: 'stake', x: k.x, y: k.y });
    }
  }

  pair(u, o) {
    if (!u.alive || !o.alive) return;
    // 編號小的先算（與舊版逐一掃描的順序一致）：騎兵對撞時先算的一方會讓對方失衡，
    // 我方部隊編號較小，所以正面騎兵對撞由我方佔上風（平衡依此調過，見討論文件 X13）
    if (o.idx < u.idx) { const t = u; u = o; o = t; }
    const dx = o.x - u.x, dy = o.y - u.y;
    const rs = u.def.r + o.def.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= rs * rs) return;
    const d = Math.sqrt(d2) || 0.01;
    const nx = dx / d, ny = dy / d;
    if (u.team !== o.team) {
      if (u.type === 'cav') this.impact(u, o, nx, ny);
      if (o.type === 'cav') this.impact(o, u, -nx, -ny);
      u.contactT = o.contactT = this.time;
      u.sq.lastMelee = o.sq.lastMelee = this.time;
      u.sq.lastCombat = o.sq.lastCombat = this.time;
    }
    // 位置分離（依質量）
    const mu = this.effMass(u, o), mo = this.effMass(o, u);
    const ov = rs - d;
    const soft = u.team === o.team ? 0.5 : 0.8;
    const wu = mo / (mu + mo), wo = mu / (mu + mo);
    u.x -= nx * ov * wu * soft; u.y -= ny * ov * wu * soft;
    o.x += nx * ov * wo * soft; o.y += ny * ov * wo * soft;
  }

  effMass(u, other) {
    let m = u.def.mass;
    if (u.stun > 0) m *= 0.4;
    if (u.type === 'spear' && other.type === 'cav' && this.braced(u, other)) m *= 4;
    if (u.sq.state === 'rout') m *= 0.5;
    return m;
  }

  braced(sp, cav) {
    if (sp.stun > 0 || sp.sq.state === 'rout') return false;
    const dx = cav.x - sp.x, dy = cav.y - sp.y, d = Math.hypot(dx, dy) || 1;
    return (sp.fx * dx + sp.fy * dy) / d > CHARGE.braceArc;
  }

  impact(c, o, nx, ny) {
    if (o.hitT > 0 || c.stun > 0) return;
    if (TERRAIN[this.terr(c.x, c.y)].noCharge) return;
    const closing = (c.vx - o.vx) * nx + (c.vy - o.vy) * ny;
    if (closing < CHARGE.minSpeed) return;
    o.hitT = 0.35;
    c.sq.lastCombat = this.time;
    if (o.type === 'spear' && this.braced(o, c)) {
      this.damage(c, CHARGE.braceDmg + closing * CHARGE.braceSpeedDmg, o);
      c.vx *= CHARGE.braceKeep; c.vy *= CHARGE.braceKeep; c.stun = 0.4;
      c.sq.morale -= CHARGE.braceMorale;
      this.events.push({ kind: 'brace', x: (c.x + o.x) / 2, y: (c.y + o.y) / 2 });
      return;
    }
    const down = c.downT > 0 ? HILL.downImpact : 1;
    // 面向騎兵且站穩的正面較耐撞；側後方被撞傷害與士氣打擊都更重
    const front = (o.fx * -nx + o.fy * -ny);
    const flanked = front < 0.3;
    const steady = !flanked && front > 0.5 && o.stun <= 0 && o.type !== 'cav' && Math.hypot(o.vx, o.vy) < 15;
    const k = steady ? CHARGE.steadyFront : flanked ? CHARGE.flankDmg : 1;
    // 一名騎兵撞到的人數約 √SCALE 倍，單下傷害按比例降低，總殺傷與兵力成正比
    const dmg = (CHARGE.baseDmg + closing * CHARGE.speedDmg) * down * k * LK;
    this.damage(o, dmg, c);
    const push = LK * closing * CHARGE.knock * (c.def.mass / (c.def.mass + o.def.mass)) * (steady ? CHARGE.steadyFront : 1);
    o.vx += nx * push; o.vy += ny * push;
    o.stun = CHARGE.stun * (steady ? 0.6 : 1);
    // 人排得越密，同樣深度要撞的人越多：每撞一人的減速按 √SCALE 放緩，衝勢能穿透的距離不變
    const keep = (steady ? CHARGE.steadyKeep : CHARGE.keep) ** LK;
    c.vx *= keep; c.vy *= keep;
    o.sq.morale -= (CHARGE.morale / Math.max(o.sq.initial, 20 * SCALE)) * CHARGE_HIT * (flanked ? CHARGE.flankMorale : 1) * (steady ? 0.6 : 1);
    o.sq.lastCombat = this.time;
    this.events.push({ kind: 'impact', x: o.x, y: o.y, power: closing * down, team: o.team });
  }

  // ── 近戰與弓箭 ──
  combat(u, dt) {
    if (u.stun > 0 || u.sq.state === 'rout') return;
    if (u.cd <= 0) {
      const reach = u.def.r + 4.5 * LK;
      let best = null, bd = 1e9;
      this.forEnemies(u.x, u.y, u.team, reach + 5, (o) => {
        const d = Math.hypot(o.x - u.x, o.y - u.y) - o.def.r;
        if (d < reach && d < bd) { bd = d; best = o; }
        return false;
      });
      if (best) {
        const o = best;
        let dmg = u.def.dmg;
        const dx = u.x - o.x, dy = u.y - o.y, d = Math.hypot(dx, dy) || 1;
        const dot = (o.fx * dx + o.fy * dy) / d;
        if (dot < -0.35) { dmg *= 1.6; o.sq.morale -= MORALE.rearHit / SCALE; }
        else if (dot < 0.35) { dmg *= 1.25; o.sq.morale -= MORALE.flankHit / SCALE; }
        if (u.type === 'cav' && o.type === 'archer') dmg *= u.def.vsArcher;
        if (this.elev(u.x, u.y) - this.elev(o.x, o.y) > 0.08) dmg *= HILL.highGround;
        if (o.sq.state === 'rout') dmg *= 1.5;
        if (dot >= 0.35 && o.sq.state === 'hold') dmg *= MORALE.holdFront;
        this.damage(o, dmg, u);
        u.cd = u.def.cd * (0.85 + 0.3 * this.rng());
        u.sq.lastMelee = o.sq.lastMelee = this.time;
        u.sq.lastCombat = o.sq.lastCombat = this.time;
        return;
      }
    }
    if (u.type === 'archer' && u.fire <= 0 && u.sq.state !== 'move') {
      if (this.nearestEnemy(u, 10)) return; // 被近身時不能射
      const range = this.archerRange(u);
      const tgt = this.nearestEnemy(u, range);
      if (!tgt) { u.fire = 0.3; return; }
      u.sq.lastShot = this.time;
      const d = Math.hypot(tgt.x - u.x, tgt.y - u.y);
      const sd = 5 + d * 0.05;
      const g = () => (this.rng() + this.rng() + this.rng() - 1.5) * 1.15;
      this.arrows.push({
        x0: u.x, y0: u.y, x1: tgt.x + g() * sd, y1: tgt.y + g() * sd,
        t: 0, T: d / u.def.arrowSpeed, team: u.team, dmg: u.def.arrowDmg,
      });
      u.fire = u.def.fireCd * (0.85 + 0.3 * this.rng());
    }
  }

  updateArrows(dt) {
    for (const a of this.arrows) {
      a.t += dt;
      if (a.t < a.T) continue;
      a.done = true;
      if (TERRAIN[this.terr(a.x1, a.y1)].arrowMiss && this.rng() < TERRAIN[this.terr(a.x1, a.y1)].arrowMiss) continue;
      let hits = 0;
      this.forEnemies(a.x1, a.y1, a.team, 8, (o) => {
        if ((o.x - a.x1) ** 2 + (o.y - a.y1) ** 2 < (o.def.r + 2.5 * LK) ** 2) {
          this.damage(o, a.dmg, null);
          o.sq.morale -= MORALE.arrowHit / SCALE;
          o.sq.lastCombat = this.time;
          hits++;
        }
        return hits >= 2;
      });
    }
    this.arrows = this.arrows.filter((a) => !a.done);
  }

  damage(o, dmg, src) {
    if (!o.alive) return;
    o.hp -= dmg * TERRAIN[this.terr(o.x, o.y)].dmgTaken;
    if (o.hp <= 0) {
      o.alive = false;
      o.sq.alive--;
      o.sq.morale -= MORALE.perDeath / Math.max(o.sq.initial, MORALE.minSize * SCALE);
      this.events.push({ kind: 'death', x: o.x, y: o.y, team: o.team, type: o.type });
    }
  }

  cleanup() {
    for (const u of this.units) {
      if (!u.alive) continue;
      if (u.sq.state === 'rout' && (u.x < -20 || u.x > W + 20)) {
        u.alive = false; u.fled = true; u.sq.alive--;
      }
    }
  }

  fighting(team) {
    let n = 0;
    for (const s of this.squads) if (s.team === team && s.state !== 'rout' && s.state !== 'dead') n += s.units.reduce((k, u) => k + (u.alive ? 1 : 0), 0);
    return n;
  }

  checkResult() {
    const p = this.fighting(0), e = this.fighting(1);
    const eBroken = e <= this.initial[1] * BATTLE.winFrac;
    if (eBroken && p === 0) { this.result = 'draw'; this.drawReason = 'mutual'; } // 同時崩潰算兩敗俱傷
    else if (eBroken) this.result = 'win';
    else if (p === 0) this.result = 'lose';
    else if (this.time >= BATTLE.timeLimit) { this.result = 'draw'; this.drawReason = 'time'; }
  }

  stats() {
    const c = (team, f) => this.units.filter((u) => u.team === team && f(u)).length;
    return {
      time: this.time,
      p: { initial: this.initial[0], alive: c(0, (u) => u.alive), dead: c(0, (u) => !u.alive && !u.fled), fighting: this.fighting(0) },
      e: { initial: this.initial[1], alive: c(1, (u) => u.alive), dead: c(1, (u) => !u.alive && !u.fled), fighting: this.fighting(1) },
    };
  }
}
