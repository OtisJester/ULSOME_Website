/**
 * Grid Hanoi 關卡包生成器
 *
 * 原理：本遊戲的每一步移動皆可逆（落點頂端必比移動者大，搬回去必然合法），
 * 因此從「終局狀態」做一次完整 BFS，即可得到每一個可達盤面的精確最短解步數
 * (par)。生成器據此「按精確難度取樣」，輸出保證可解、par 已知的關卡包 JSON。
 *
 * 狀態編碼：格內堆疊順序由圓盤尺寸唯一決定（小疊大），所以「每顆盤所在的
 * 格子索引」就是完整狀態，編碼為 base-C 整數（C = 格子數）。
 *
 * 執行：node --max-old-space-size=4096 scripts/generate-hanoi-levels.mjs
 * 輸出：public/play/grid-hanoi/levels/<preset>.json
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '..', 'public', 'play', 'grid-hanoi', 'levels');

// 難度階梯：disks = 每塔層數（與 game.js 的 diskCount 語意相同）
// parMin/parMax 依全空間 BFS 實測的平均難度與直徑選定（見 scratch/hanoi_analysis2.js）
const PRESETS = {
    easy: {
        label: '入門',
        configs: [
            { w: 3, h: 3, disks: 5, towers: 1, parMin: 9, parMax: 13, perPar: 60 },
        ],
    },
    advanced: {
        label: '進階',
        configs: [
            { w: 3, h: 3, disks: 6, towers: 1, parMin: 11, parMax: 16, perPar: 40 },
            { w: 3, h: 3, disks: 7, towers: 1, parMin: 14, parMax: 20, perPar: 40 },
        ],
    },
    hard: {
        label: '困難',
        configs: [
            { w: 3, h: 3, disks: 8, towers: 1, parMin: 17, parMax: 24, perPar: 40 },
            { w: 3, h: 3, disks: 4, towers: 2, parMin: 14, parMax: 20, perPar: 40 },
        ],
    },
};

// 與 game.js calculateTargets 相同的終點格配置
function calculateTargets(w, h, towers) {
    if (towers === 1) return [{ x: Math.floor(w / 2), y: Math.floor(h / 2) }];
    if (towers === 2) return [{ x: 0, y: 0 }, { x: w - 1, y: h - 1 }];
    return [{ x: 0, y: 0 }, { x: w - 1, y: h - 1 }, { x: w - 1, y: 0 }];
}

// 可重現的偽隨機數（固定種子，重跑生成同樣的關卡包）
function mulberry32(seed) {
    return function () {
        seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * 從終局 BFS 整個可達空間。
 * 盤 id = g*M + (s-1)，g=塔組(0-based)、s=尺寸(1..M)。
 * 回傳 dist (Int8Array，-1=不可達) 與輔助函數。
 */
function bfsFromGoal({ w, h, disks, towers }) {
    const C = w * h;
    const M = disks, T = towers, N = M * T;
    const pow = [1];
    for (let d = 1; d <= N; d++) pow.push(pow[d - 1] * C);
    const total = pow[N];
    if (total > 6e7) throw new Error(`狀態空間過大: ${total}`);

    const sizeOf = new Uint8Array(N), groupOf = new Uint8Array(N);
    for (let g = 0; g < T; g++) for (let s = 1; s <= M; s++) {
        sizeOf[g * M + s - 1] = s;
        groupOf[g * M + s - 1] = g;
    }

    const targets = calculateTargets(w, h, T).map(t => t.y * w + t.x);
    const ownerOf = new Int8Array(C).fill(-1);
    targets.forEach((c, i) => { ownerOf[c] = i; });

    const rookCells = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const a = [];
        for (let nx = 0; nx < w; nx++) if (nx !== x) a.push(y * w + nx);
        for (let ny = 0; ny < h; ny++) if (ny !== y) a.push(ny * w + x);
        rookCells.push(a);
    }

    const pos = new Uint8Array(N);
    const topId = new Int8Array(C);
    const topSize = new Uint8Array(C);

    function genMoves(s, out) {
        out.length = 0;
        let t = s;
        for (let k = 0; k < N; k++) { const p = t % C; pos[k] = p; t = (t - p) / C; }
        topId.fill(-1);
        for (let k = 0; k < N; k++) {
            const c = pos[k];
            if (topId[c] === -1 || sizeOf[k] < topSize[c]) { topId[c] = k; topSize[c] = sizeOf[k]; }
        }
        for (let k = 0; k < N; k++) {
            const c = pos[k];
            if (topId[c] !== k) continue;
            const sz = sizeOf[k], g = groupOf[k];
            for (const c2 of rookCells[c]) {
                if (T > 1) { const ow = ownerOf[c2]; if (ow !== -1 && ow !== g) continue; }
                const t2 = topId[c2];
                if (t2 === -1 || sizeOf[t2] > sz) out.push(s + (c2 - c) * pow[k]);
            }
        }
    }

    let goal = 0;
    for (let k = 0; k < N; k++) goal += targets[groupOf[k]] * pow[k];

    const dist = new Int8Array(total).fill(-1);
    dist[goal] = 0;
    let frontier = [goal];
    const buf = [];
    let d = 0;
    while (frontier.length) {
        const next = [];
        for (const s of frontier) {
            genMoves(s, buf);
            for (const s2 of buf) if (dist[s2] === -1) { dist[s2] = d + 1; next.push(s2); }
        }
        frontier = next;
        d++;
    }

    const decodePos = (s) => {
        const arr = new Array(N);
        let t = s;
        for (let k = 0; k < N; k++) { const p = t % C; arr[k] = p; t = (t - p) / C; }
        return arr;
    };

    return { dist, total, N, C, genMoves, decodePos, diameter: d - 1 };
}

// 按精確 par 取樣：每個 par 值用水塘抽樣挑 perPar 個狀態
function sampleLevels(space, cfg, rng) {
    const { dist, total, decodePos } = space;
    const buckets = new Map(); // par -> states
    const seen = new Map();    // par -> 掃描到的總數（水塘抽樣計數）
    for (let p = cfg.parMin; p <= cfg.parMax; p++) { buckets.set(p, []); seen.set(p, 0); }

    for (let s = 0; s < total; s++) {
        const p = dist[s];
        if (p < cfg.parMin || p > cfg.parMax) continue;
        const n = seen.get(p) + 1;
        seen.set(p, n);
        const bucket = buckets.get(p);
        if (bucket.length < cfg.perPar) {
            bucket.push(s);
        } else {
            const j = Math.floor(rng() * n);
            if (j < cfg.perPar) bucket[j] = s;
        }
    }

    const levels = [];
    for (let p = cfg.parMin; p <= cfg.parMax; p++) {
        for (const s of buckets.get(p)) {
            levels.push({ w: cfg.w, h: cfg.h, disks: cfg.disks, towers: cfg.towers, par: p, pos: decodePos(s) });
        }
    }
    return levels;
}

// ==========================================
// 驗證 1：貪婪下降——每個關卡都必須存在一條「距離每步 -1」的路徑走回終局
// （驗證 par 正確性與移動生成的一致性）
// ==========================================
function verifyGreedyDescent(space, levels, cfg, sampleCount, rng) {
    const { dist, genMoves } = space;
    const pow = [1];
    for (let d = 1; d <= space.N; d++) pow.push(pow[d - 1] * space.C);
    const buf = [];
    const picks = [...levels].sort(() => rng() - 0.5).slice(0, sampleCount);
    for (const lv of picks) {
        let s = lv.pos.reduce((acc, c, k) => acc + c * pow[k], 0);
        if (dist[s] !== lv.par) throw new Error(`par 不符: 記錄 ${lv.par}, 實際 ${dist[s]}`);
        let steps = 0;
        while (dist[s] > 0) {
            genMoves(s, buf);
            const better = buf.find(s2 => dist[s2] === dist[s] - 1);
            if (better === undefined) throw new Error(`距離 ${dist[s]} 處找不到下降步`);
            s = better;
            steps++;
        }
        if (steps !== lv.par) throw new Error(`下降步數 ${steps} != par ${lv.par}`);
    }
    return picks.length;
}

// ==========================================
// 驗證 2：交叉驗證——用「棋盤堆疊表示 + game.js 同款規則」的獨立正向 BFS
// 重解小型關卡，par 必須一致（驗證整數編碼與遊戲實際規則相符）
// ==========================================
function buildBoardFromLevel(level) {
    const { w, h, disks: M, towers: T, pos } = level;
    const board = [];
    for (let y = 0; y < h; y++) { const row = []; for (let x = 0; x < w; x++) row.push([]); board.push(row); }
    const cellDisks = new Map();
    pos.forEach((cell, id) => {
        const g = Math.floor(id / M), s = (id % M) + 1;
        const val = (g + 1) * 100 + s; // 與 game.js 的圓盤數值格式相同
        if (!cellDisks.has(cell)) cellDisks.set(cell, []);
        cellDisks.get(cell).push(val);
    });
    for (const [cell, disks] of cellDisks) {
        disks.sort((a, b) => (b % 100) - (a % 100)); // 大在底、小在頂
        board[Math.floor(cell / w)][cell % w] = disks;
    }
    return board;
}

function forwardSolveBoard(level) {
    // 完全依照 game.js / solver.js 的資料表示與規則重新實作的正向 BFS
    const { w, h, disks: M, towers: T } = level;
    const targets = calculateTargets(w, h, T);
    const getSize = v => v % 100;
    const getGroup = v => Math.floor(v / 100);
    const ownerAt = (x, y) => { const i = targets.findIndex(t => t.x === x && t.y === y); return i === -1 ? 0 : i + 1; };
    const serialize = b => b.map(r => r.map(st => st.join(',')).join('|')).join(';');
    const clone = b => b.map(r => r.map(st => [...st]));

    const goalBoard = [];
    for (let y = 0; y < h; y++) { const row = []; for (let x = 0; x < w; x++) row.push([]); goalBoard.push(row); }
    for (let i = 0; i < T; i++) {
        const stack = [];
        for (let d = M; d >= 1; d--) stack.push((i + 1) * 100 + d);
        goalBoard[targets[i].y][targets[i].x] = stack;
    }
    const goalStr = serialize(goalBoard);

    const startBoard = buildBoardFromLevel(level);
    const startStr = serialize(startBoard);
    if (startStr === goalStr) return 0;

    const queue = [{ b: startBoard, steps: 0 }];
    const visited = new Set([startStr]);
    let qi = 0;
    let found = -1;
    while (qi < queue.length && found === -1) {
        const { b, steps } = queue[qi++];
        for (let y = 0; y < h && found === -1; y++) for (let x = 0; x < w && found === -1; x++) {
            const stack = b[y][x];
            if (stack.length === 0) continue;
            const top = stack[stack.length - 1];
            const sz = getSize(top), g = getGroup(top);
            const tryDest = (dx, dy) => {
                if (found !== -1) return;
                if (T > 1) { const ow = ownerAt(dx, dy); if (ow !== 0 && ow !== g) return; }
                const dst = b[dy][dx];
                if (dst.length > 0 && getSize(dst[dst.length - 1]) <= sz) return;
                const nb = clone(b);
                nb[dy][dx].push(nb[y][x].pop());
                const key = serialize(nb);
                if (key === goalStr) { found = steps + 1; return; }
                if (!visited.has(key)) { visited.add(key); queue.push({ b: nb, steps: steps + 1 }); }
            };
            for (let nx = 0; nx < w; nx++) if (nx !== x) tryDest(nx, y);
            for (let ny = 0; ny < h; ny++) if (ny !== y) tryDest(x, ny);
        }
    }
    if (found === -1) throw new Error('正向 BFS 無解（不應發生）');
    return found;
}

// ==========================================
// 主流程
// ==========================================
mkdirSync(OUT_DIR, { recursive: true });
const rng = mulberry32(20260710);

for (const [key, preset] of Object.entries(PRESETS)) {
    const levels = [];
    const stats = [];
    for (const cfg of preset.configs) {
        const t0 = Date.now();
        const space = bfsFromGoal(cfg);
        const sampled = sampleLevels(space, cfg, rng);
        const verified = verifyGreedyDescent(space, sampled, cfg, 30, rng);
        levels.push(...sampled);
        const secs = ((Date.now() - t0) / 1000).toFixed(1);
        stats.push(`${cfg.w}x${cfg.h} ${cfg.disks}層x${cfg.towers}塔: ${sampled.length} 關 (par ${cfg.parMin}-${cfg.parMax}, 直徑 ${space.diameter}, 貪婪驗證 ${verified} 關通過, ${secs}s)`);
    }
    // 打亂關卡順序，遊戲端「隨機挑一關」時 par 分布均勻
    for (let i = levels.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [levels[i], levels[j]] = [levels[j], levels[i]];
    }
    const pack = {
        preset: key,
        label: preset.label,
        generated: new Date().toISOString().slice(0, 10),
        levels,
    };
    const outPath = join(OUT_DIR, `${key}.json`);
    writeFileSync(outPath, JSON.stringify(pack));
    console.log(`[${preset.label}] ${outPath}`);
    stats.forEach(s => console.log('  ' + s));
}

// 交叉驗證：用獨立的棋盤堆疊正向 BFS 重解入門包的 10 個小關卡，par 必須一致
console.log('\n交叉驗證（獨立正向 BFS vs 整數編碼 par）...');
{
    const cfg = PRESETS.easy.configs[0];
    const space = bfsFromGoal(cfg);
    const sampled = sampleLevels(space, { ...cfg, perPar: 2 }, mulberry32(42));
    let checked = 0;
    for (const lv of sampled.filter((_, i) => i % 2 === 0).slice(0, 10)) {
        const solved = forwardSolveBoard(lv);
        if (solved !== lv.par) throw new Error(`交叉驗證失敗: 正向解 ${solved} != par ${lv.par}`);
        checked++;
    }
    console.log(`  入門配置 ${checked} 關交叉驗證通過`);
    // 多塔規則交叉驗證（用小型雙塔配置，狀態空間小可正向重解）
    const twinCfg = { w: 3, h: 3, disks: 2, towers: 2, parMin: 5, parMax: 8, perPar: 3 };
    const twinSpace = bfsFromGoal(twinCfg);
    const twinSampled = sampleLevels(twinSpace, twinCfg, mulberry32(7));
    let twinChecked = 0;
    for (const lv of twinSampled.slice(0, 8)) {
        const solved = forwardSolveBoard(lv);
        if (solved !== lv.par) throw new Error(`雙塔交叉驗證失敗: 正向解 ${solved} != par ${lv.par}`);
        twinChecked++;
    }
    console.log(`  雙塔配置 ${twinChecked} 關交叉驗證通過`);
}
console.log('\n全部完成 ✓');
