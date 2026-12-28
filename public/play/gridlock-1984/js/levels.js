// GRIDLOCK 1984｜高壓調度 — Verified level data & graph builders (ES module, zero DOM)

export const PUZZLE_LEVELS = [
  {
    id: 1, code: '01', isTutorial: true,
    name: '連鎖復電', en: 'First Restore',
    spaceLabel: '教學 1/3',
    toggleBudget: 0, sparkBudget: 1,
    edges: [[0,1],[0,2],[1,2]],
    edgeInit: [true, true, true],
    vents: [0, 0, 2],
    types: ['normal', 'normal', 'target'],
    init: [1, 1, 2],
    pos: [[0.26, 0.30], [0.26, 0.72], [0.72, 0.51]],
    solution: [{ kind: 'spark', idx: 0 }],
    validSolutions: [[{ kind: 'spark', idx: 0 }], [{ kind: 'spark', idx: 1 }]],
    goal: '讓金色核心區滿載復電！直供只會到 3/4——改向左側中繼站送電，引發雙站往復突波！',
    insight: '外圈每格 LED 代表 1 單位乘載量。利用相鄰兩站互灌湧浪（往復迴流），1 次送電就能灌飽高負載核心區。'
  },
  {
    id: 2, code: '02', isTutorial: true,
    name: '拉閘卸載', en: 'Trip to Surge',
    spaceLabel: '教學 2/3 · 唯一解',
    toggleBudget: 1, sparkBudget: 0,
    edges: [[0,1],[1,2],[1,3]],
    edgeInit: [true, true, true],
    vents: [0, 1, 0, 1],
    types: ['target', 'normal', 'target', 'normal'],
    init: [0, 3, 0, 0],
    pos: [[0.22, 0.26], [0.50, 0.52], [0.22, 0.78], [0.80, 0.52]],
    solution: [{ kind: 'toggle', idx: 2 }],
    validSolutions: [[{ kind: 'toggle', idx: 2 }]],
    goal: '0 備用電力！拉開右側高壓閘刀：兩端乘載各 −1，中央站立刻從 3/4 變 3/3 卸載復電！',
    insight: '拉開閘刀（切線）會同時降低兩端乘載上限，不用備用電力就能觸發湧浪；但不可讓任一站點斷線歸零。'
  },
  {
    id: 3, code: '03', isTutorial: true,
    name: '併聯防爆', en: 'Parallel Shield',
    spaceLabel: '教學 3/3 · 順序關',
    toggleBudget: 1, sparkBudget: 1,
    edges: [[0,1],[0,2],[2,3]],
    edgeInit: [true, true, false],
    vents: [0, 1, 1, 1],
    types: ['normal', 'target', 'glass', 'normal'],
    init: [1, 1, 1, 0],
    pos: [[0.20, 0.52], [0.46, 0.24], [0.50, 0.74], [0.82, 0.74]],
    solution: [{ kind: 'toggle', idx: 2 }, { kind: 'spark', idx: 0 }],
    validSolutions: [
      [{ kind: 'toggle', idx: 2 }, { kind: 'spark', idx: 0 }],
      [{ kind: 'toggle', idx: 2 }, { kind: 'spark', idx: 1 }]
    ],
    goal: '紅色六角是「危急變電所」（絕不可滿載）！先合上綠色備用線路併聯擴容 +1，再送電復電！',
    insight: '合上備用線路（併聯）可同時替兩端擴充 +1 乘載上限，是保護危急變電所的護盾。「先併後送」順序不可顛倒！'
  },
  {
    id: 4, code: '04', isTutorial: false,
    name: '斷線隔離', en: 'Line Isolation',
    spaceLabel: '唯一解 1/6',
    toggleBudget: 1, sparkBudget: 0,
    edges: [[0,1],[1,2],[1,3],[3,4],[0,4],[0,3]],
    edgeInit: [true, true, true, true, true, true],
    vents: [0, 0, 1, 0, 1],
    types: ['target', 'target', 'glass', 'normal', 'normal'],
    init: [2, 2, 0, 2, 1],
    pos: [[0.22, 0.28], [0.54, 0.24], [0.84, 0.26], [0.52, 0.76], [0.20, 0.76]],
    solution: [{ kind: 'toggle', idx: 1 }],
    validSolutions: [[{ kind: 'toggle', idx: 1 }]],
    goal: '拉開唯一正確的輸電線，隔離危急變電所並完成雙站復電（其餘 5 線全會爆站）。',
    insight: '拉開 (1–2) 同時讓核心區 #1 卸載觸發（2/3→2/2）並隔離危急變電所 #2，承受 5 波 8 次跳電湧浪仍安然過關。'
  },
  {
    id: 5, code: '05', isTutorial: false,
    name: '先併後送', en: 'Parallel First',
    spaceLabel: '唯一解 1/96',
    toggleBudget: 1, sparkBudget: 1,
    edges: [[0,1],[1,2],[2,3],[3,4],[1,5],[2,4],[0,5],[3,5]],
    edgeInit: [true, false, true, false, true, true, true, true],
    vents: [0, 0, 0, 1, 0, 0],
    types: ['target', 'target', 'glass', 'glass', 'normal', 'normal'],
    init: [1, 1, 1, 2, 0, 2],
    pos: [[0.15, 0.34], [0.34, 0.72], [0.64, 0.76], [0.66, 0.26], [0.86, 0.52], [0.38, 0.22]],
    solution: [{ kind: 'toggle', idx: 3 }, { kind: 'spark', idx: 5 }],
    validSolutions: [[{ kind: 'toggle', idx: 3 }, { kind: 'spark', idx: 5 }]],
    goal: '1 次切閘 + 1 次送電。先送電必爆站——先併聯護住 #3 變電所，再啟動 #5！',
    insight: '操作時序不可交換：必須先合上備用線 (3–4) 替變電所 #3 擴容（2/3→2/4），再向 #5 送電，雙站恰好停在 1/2 與 3/4。'
  },
  {
    id: 6, code: '06', isTutorial: false,
    name: '雙閘時序', en: 'Relay Sequence',
    spaceLabel: '唯一解 1/56',
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0,1],[1,2],[0,3],[1,4],[2,5],[4,5],[1,3],[2,4]],
    edgeInit: [false, false, true, true, true, true, true, true],
    vents: [1, 1, 0, 0, 0, 1],
    types: ['target', 'target', 'glass', 'normal', 'normal', 'normal'],
    init: [0, 2, 1, 1, 0, 2],
    pos: [[0.15, 0.28], [0.42, 0.44], [0.72, 0.24], [0.18, 0.74], [0.58, 0.76], [0.86, 0.62]],
    solution: [{ kind: 'toggle', idx: 3 }, { kind: 'toggle', idx: 2 }],
    validSolutions: [[{ kind: 'toggle', idx: 3 }, { kind: 'toggle', idx: 2 }]],
    goal: '0 備用電力、2 次切閘。按唯一順序連拉兩道閘刀，將湧浪傳導至 #0 復電！',
    insight: '核心區 #0 初始 0/2 無法直接跳電；先拉開 (1–4) 依序充飽 #1→#3→#0，再拉開 (0–3) 將 #0 從 1/2 卸載復電！'
  },
  {
    id: 7, code: '07', isTutorial: false,
    name: '雙站互援', en: 'Twin Busbar',
    spaceLabel: '唯一解 1/72',
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0,1],[1,2],[0,3],[2,4],[0,5],[1,4],[2,3],[1,5],[4,5]],
    edgeInit: [true, true, true, false, true, true, false, true, true],
    vents: [0, 0, 1, 0, 0, 0],
    types: ['target', 'target', 'glass', 'glass', 'normal', 'normal'],
    init: [2, 3, 1, 0, 1, 2],
    pos: [[0.22, 0.62], [0.56, 0.54], [0.52, 0.20], [0.16, 0.26], [0.84, 0.52], [0.44, 0.84]],
    solution: [{ kind: 'toggle', idx: 6 }, { kind: 'toggle', idx: 0 }],
    validSolutions: [[{ kind: 'toggle', idx: 6 }, { kind: 'toggle', idx: 0 }]],
    goal: '兩座危急變電所都在爆表邊緣！先合上兩站聯絡線「互撐擴容 +1」，再拉閘復電。',
    insight: '雙站併聯互援：合上 (2–3) 同時替 #2 與 #3 增加 +1 乘載量，再拉開 (0–1) 即可安全引發 4 站連鎖復電。'
  },
  {
    id: 8, code: '08', isTutorial: false,
    name: '防爆迴路', en: 'Breaker Firewall',
    spaceLabel: '唯一解 1/8',
    toggleBudget: 1, sparkBudget: 0,
    edges: [[0,1],[0,2],[2,3],[3,4],[0,5],[4,5],[1,4],[1,5]],
    edgeInit: [true, true, true, true, true, true, true, true],
    vents: [0, 0, 1, 1, 1, 0],
    types: ['target', 'target', 'glass', 'glass', 'normal', 'normal'],
    init: [2, 2, 1, 1, 2, 2],
    pos: [[0.46, 0.24], [0.86, 0.50], [0.16, 0.26], [0.16, 0.76], [0.48, 0.78], [0.66, 0.50]],
    solution: [{ kind: 'toggle', idx: 1 }],
    validSolutions: [[{ kind: 'toggle', idx: 1 }]],
    goal: '8 條高壓線全通、僅 1 次拉閘權限！切斷唯一能隔開雙變電所的防爆斷點。',
    insight: '拉開 (0–2) 隔離變電所 #2 後，核心 #0 連續迴流 3 次（u=3），變電所 #3 恰好停在 2/3 紅區邊緣不爆。'
  },
  {
    id: 9, code: '09', isTutorial: false,
    name: '全網極限', en: 'Gridlock Finale',
    spaceLabel: '唯一解 1/72',
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0,1],[0,2],[2,3],[0,4],[3,5],[4,5],[1,5],[1,4],[0,5]],
    edgeInit: [true, true, false, true, true, true, true, true, false],
    vents: [0, 0, 0, 1, 0, 1],
    types: ['target', 'target', 'glass', 'glass', 'normal', 'normal'],
    init: [2, 2, 0, 1, 2, 2],
    pos: [[0.42, 0.22], [0.86, 0.50], [0.15, 0.24], [0.18, 0.74], [0.66, 0.50], [0.48, 0.78]],
    solution: [{ kind: 'toggle', idx: 2 }, { kind: 'toggle', idx: 1 }],
    validSolutions: [[{ kind: 'toggle', idx: 2 }, { kind: 'toggle', idx: 1 }]],
    goal: '危急變電所 #2 僅連 1 線禁止斷絕！先併聯解鎖拓撲，再拉閘完成 5 波全網復電！',
    insight: '極限調度：先合上 (2–3) 保住 #2 不孤立並替 #3 擴容（1/2→1/3），再拉開 (0–2) 觸發 3 連湧浪完美收網。'
  }
];

export function createDuelGraph() {
  const edges = [], edgeInit = [], pos = [[0.50, 0.50]];
  const vents = [0], types = ['glass'], init = [2];
  const R = 0.34;
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 3;
    pos.push([0.50 + Math.cos(ang) * R, 0.50 + Math.sin(ang) * R * 1.02]);
    edges.push([0, i + 1]); edgeInit.push(true);
    edges.push([i + 1, ((i + 1) % 6) + 1]); edgeInit.push(true);
    vents.push(1); types.push('normal'); init.push(i % 2 === 0 ? 1 : 2);
  }
  return { edges, edgeInit, vents, types, init, pos, name: '六邊主網' };
}

export function createGridSandbox() {
  const N = 5;
  const edges = [], edgeInit = [], vents = [], types = [], init = [], pos = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const id = r * N + c;
      pos.push([0.16 + c * (0.68 / (N - 1)), 0.14 + r * (0.72 / (N - 1))]);
      let v = 0;
      if (r === 0) v++; if (r === N - 1) v++; if (c === 0) v++; if (c === N - 1) v++;
      vents.push(v); types.push('normal'); init.push((r + c) % 3);
      if (c + 1 < N) { edges.push([id, id + 1]); edgeInit.push(true); }
      if (r + 1 < N) { edges.push([id, id + N]); edgeInit.push(true); }
    }
  }
  return { edges, edgeInit, vents, types, init, pos, name: '5×5 城區配電網', isGrid: true };
}

export function createWheelSandbox() {
  const edges = [], edgeInit = [], vents = [], types = [], init = [], pos = [];
  pos.push([0.50, 0.50]); vents.push(0); types.push('normal'); init.push(3);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    pos.push([0.50 + Math.cos(a) * 0.20, 0.50 + Math.sin(a) * 0.22]);
    edges.push([0, i + 1]); edgeInit.push(true);
    edges.push([i + 1, ((i + 1) % 6) + 1]); edgeInit.push(true);
    vents.push(0); types.push('normal'); init.push(2);
  }
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 3 + Math.PI / 6;
    pos.push([0.50 + Math.cos(a) * 0.38, 0.50 + Math.sin(a) * 0.40]);
    edges.push([i + 1, i + 7]); edgeInit.push(true);
    edges.push([((i + 1) % 6) + 1, i + 7]); edgeInit.push(true);
    edges.push([i + 7, ((i + 1) % 6) + 7]); edgeInit.push(true);
    vents.push(1); types.push('normal'); init.push(i % 2 === 0 ? 3 : 2);
  }
  return { edges, edgeInit, vents, types, init, pos, name: '13 站雙環電網' };
}

// Pure synchronous sequence runner (usable from Node verification scripts)
export function runSeq(lv, seq) {
  const n = lv.types.length;
  const active = lv.edgeInit.slice();
  const chips = lv.init.slice();
  const odom = new Array(n).fill(0);
  let waves = 0;

  for (const act of seq) {
    if (act.kind === 'toggle') active[act.idx] = !active[act.idx];
    else chips[act.idx]++;
    const deg = lv.vents.slice();
    for (let e = 0; e < lv.edges.length; e++) {
      if (active[e]) { deg[lv.edges[e][0]]++; deg[lv.edges[e][1]]++; }
    }
    if (deg.some(d => d <= 0)) return { invalid: true, win: false };

    let localW = 0;
    while (true) {
      const firing = [];
      for (let i = 0; i < n; i++) if (chips[i] >= deg[i]) firing.push(i);
      if (!firing.length) break;
      localW++; waves++;
      if (localW > 60) return { infinite: true, win: false };
      for (const u of firing) {
        chips[u] -= deg[u];
        odom[u]++;
        if (lv.types[u] === 'glass') return { win: false, shattered: true, waves, odom };
      }
      for (let e = 0; e < lv.edges.length; e++) {
        if (!active[e]) continue;
        const [a, b] = lv.edges[e];
        if (firing.includes(a)) chips[b]++;
        if (firing.includes(b)) chips[a]++;
      }
    }
  }

  return {
    win: lv.types.every((t, i) => t !== 'target' || odom[i] >= 1) &&
         lv.types.every((t, i) => t !== 'glass' || odom[i] === 0),
    shattered: lv.types.some((t, i) => t === 'glass' && odom[i] > 0),
    waves,
    topples: odom.reduce((a, b) => a + b, 0),
    maxOdom: Math.max(...odom),
    odom,
    chips
  };
}
