// GRIDLOCK 1984｜高壓調度 — 20 verified planar levels & graph builders (ES module, zero DOM)

export const PUZZLE_LEVELS = [
  // =========================================================
  // CHAPTER 1: 循序引導教學 (01–05)
  // =========================================================
  {
    id: 1, code: '01', isTutorial: true,
    name: '點亮目標', en: 'Direct Power',
    spaceLabel: '教學 1/5',
    worldW: 560, worldH: 380,
    toggleBudget: 0, sparkBudget: 1,
    edges: [[0, 1]],
    edgeInit: [true],
    vents: [1, 1],
    types: ['target', 'normal'],
    init: [1, 0],
    pos: [[0.32, 0.50], [0.68, 0.50]],
    solution: [{ kind: 'spark', idx: 0 }],
    validSolutions: [[{ kind: 'spark', idx: 0 }]],
    goal: '直接點擊金色核心區送電！外圈 LED 滿格即會觸發復電。',
    insight: '金色菱形是「核心區」：每格 LED 代表 1 單位乘載量。負載達到上限時核心區便會放電復電（⚡）。'
  },
  {
    id: 2, code: '02', isTutorial: true,
    name: '連鎖灌能', en: 'Surge Cascade',
    spaceLabel: '教學 2/5',
    worldW: 640, worldH: 420,
    toggleBudget: 0, sparkBudget: 1,
    edges: [[0, 1], [0, 2], [1, 2]],
    edgeInit: [true, true, true],
    vents: [0, 0, 2],
    types: ['normal', 'normal', 'target'],
    init: [1, 1, 2],
    pos: [[0.26, 0.28], [0.26, 0.72], [0.74, 0.50]],
    solution: [{ kind: 'spark', idx: 0 }],
    validSolutions: [[{ kind: 'spark', idx: 0 }], [{ kind: 'spark', idx: 1 }]],
    goal: '直供核心區只會到 3/4！改向左側中繼站送電，引發雙站往復突波！',
    insight: '當站點滿載跳電時，會向每條連線送出 +1 湧浪。利用相鄰兩站互灌（往復迴流），1 次送電就能灌飽高負載核心區。'
  },
  {
    id: 3, code: '03', isTutorial: true,
    name: '拉閘卸載', en: 'Trip to Surge',
    spaceLabel: '教學 3/5 · 唯一解',
    worldW: 660, worldH: 430,
    toggleBudget: 1, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [1, 3]],
    edgeInit: [true, true, true],
    vents: [0, 1, 0, 1],
    types: ['target', 'normal', 'target', 'normal'],
    init: [0, 3, 0, 0],
    pos: [[0.20, 0.26], [0.50, 0.50], [0.20, 0.74], [0.82, 0.50]],
    solution: [{ kind: 'toggle', idx: 2 }],
    validSolutions: [[{ kind: 'toggle', idx: 2 }]],
    goal: '0 備用電力！拉開右側高壓閘刀：兩端乘載各 −1，中央站從 3/4 變 3/3 卸載湧浪！',
    insight: '拉開閘刀（切線）會同時降低兩端乘載上限，不用備用電力就能觸發湧浪；但不可讓任一站點斷線歸零。'
  },
  {
    id: 4, code: '04', isTutorial: true,
    name: '併聯防爆', en: 'Parallel Shield',
    spaceLabel: '教學 4/5 · 順序關',
    worldW: 680, worldH: 440,
    toggleBudget: 1, sparkBudget: 1,
    edges: [[0, 1], [0, 2], [2, 3]],
    edgeInit: [true, true, false],
    vents: [0, 1, 1, 1],
    types: ['normal', 'target', 'glass', 'normal'],
    init: [1, 1, 1, 0],
    pos: [[0.18, 0.50], [0.46, 0.24], [0.50, 0.74], [0.82, 0.74]],
    solution: [{ kind: 'toggle', idx: 2 }, { kind: 'spark', idx: 0 }],
    validSolutions: [
      [{ kind: 'toggle', idx: 2 }, { kind: 'spark', idx: 0 }],
      [{ kind: 'toggle', idx: 2 }, { kind: 'spark', idx: 1 }]
    ],
    goal: '紅色六角是「危急變電所」（絕不可滿載）！先合上綠色備用線併聯擴容 +1，再送電！',
    insight: '合上備用線路（併聯）可同時替兩端擴充 +1 乘載上限，是保護危急變電所的護盾。「先併後送」順序不可顛倒！'
  },
  {
    id: 5, code: '05', isTutorial: true,
    name: '斷線隔離', en: 'Line Isolation',
    spaceLabel: '教學 5/5 · 唯一解',
    worldW: 720, worldH: 460,
    toggleBudget: 1, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [1, 3], [3, 4], [0, 4], [0, 3]],
    edgeInit: [true, true, true, true, true, true],
    vents: [0, 0, 1, 0, 1],
    types: ['target', 'target', 'glass', 'normal', 'normal'],
    init: [2, 2, 0, 2, 1],
    pos: [[0.20, 0.26], [0.54, 0.24], [0.84, 0.26], [0.52, 0.76], [0.20, 0.76]],
    solution: [{ kind: 'toggle', idx: 1 }],
    validSolutions: [[{ kind: 'toggle', idx: 1 }]],
    goal: '拉開唯一正確的輸電線，隔離危急變電所並完成雙站復電（其餘 5 線全會爆站）。',
    insight: '拉開 (1–2) 同時讓核心區 #1 卸載觸發並隔離危急變電所 #2，承受多波湧浪仍安然過關。'
  },

  // =========================================================
  // CHAPTER 2: 嚴格唯一順序解調度任務 (06–20)
  // =========================================================
  {
    id: 6, code: '06', isTutorial: false,
    name: '先併後送', en: 'Parallel First',
    spaceLabel: '唯一解 1/90',
    worldW: 760, worldH: 480,
    toggleBudget: 1, sparkBudget: 1,
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [2, 4], [0, 5], [3, 5]],
    edgeInit: [true, false, true, false, true, true, true, true],
    vents: [0, 0, 0, 1, 0, 0],
    types: ['target', 'target', 'glass', 'glass', 'normal', 'normal'],
    init: [1, 1, 1, 2, 0, 2],
    pos: [[0.14, 0.34], [0.34, 0.72], [0.64, 0.76], [0.66, 0.26], [0.86, 0.52], [0.38, 0.22]],
    solution: [{ kind: 'toggle', idx: 3 }, { kind: 'spark', idx: 5 }],
    validSolutions: [[{ kind: 'toggle', idx: 3 }, { kind: 'spark', idx: 5 }]],
    goal: '1 次切閘 + 1 次送電。先送電必爆站——先併聯護住 #3 變電所，再啟動 #5！',
    insight: '操作時序不可交換：必須先合上備用線 (3–4) 替變電所 #3 擴容（2/3→2/4），再向 #5 送電。'
  },
  {
    id: 7, code: '07', isTutorial: false,
    name: '雙閘時序', en: 'Relay Sequence',
    spaceLabel: '唯一解 1/62',
    worldW: 760, worldH: 480,
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [4, 5], [1, 3], [2, 4]],
    edgeInit: [false, false, true, true, true, true, true, true],
    vents: [1, 1, 0, 0, 0, 1],
    types: ['target', 'target', 'glass', 'normal', 'normal', 'normal'],
    init: [0, 2, 1, 1, 0, 2],
    pos: [[0.14, 0.28], [0.42, 0.44], [0.72, 0.24], [0.18, 0.74], [0.58, 0.76], [0.86, 0.62]],
    solution: [{ kind: 'toggle', idx: 3 }, { kind: 'toggle', idx: 2 }],
    validSolutions: [[{ kind: 'toggle', idx: 3 }, { kind: 'toggle', idx: 2 }]],
    goal: '0 備用電力、2 次切閘。按唯一順序連拉兩道閘刀，將湧浪傳導至 #0 復電！',
    insight: '先拉開 (1–4) 依序充飽 #1→#3→#0，再拉開 (0–3) 將核心區 #0 從 1/2 卸載復電。'
  },
  {
    id: 8, code: '08', isTutorial: false,
    name: '雙站互援', en: 'Twin Busbar',
    spaceLabel: '唯一解 1/71',
    worldW: 760, worldH: 480,
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [0, 3], [2, 4], [0, 5], [1, 4], [2, 3], [1, 5], [4, 5]],
    edgeInit: [true, true, true, false, true, true, false, true, true],
    vents: [0, 0, 1, 0, 0, 0],
    types: ['target', 'target', 'glass', 'glass', 'normal', 'normal'],
    init: [2, 3, 1, 0, 1, 2],
    pos: [[0.22, 0.62], [0.56, 0.54], [0.52, 0.18], [0.16, 0.24], [0.84, 0.52], [0.44, 0.84]],
    solution: [{ kind: 'toggle', idx: 6 }, { kind: 'toggle', idx: 0 }],
    validSolutions: [[{ kind: 'toggle', idx: 6 }, { kind: 'toggle', idx: 0 }]],
    goal: '兩座危急變電所都在爆表邊緣！先合上兩站聯絡線「互撐擴容 +1」，再拉閘復電。',
    insight: '合上 (2–3) 同時替 #2 與 #3 增加 +1 乘載量，再拉開 (0–1) 即可安全引發連鎖復電。'
  },
  {
    id: 9, code: '09', isTutorial: false,
    name: '環網切點', en: 'Ring Breaker',
    spaceLabel: '唯一解 1/9',
    worldW: 780, worldH: 500,
    toggleBudget: 1, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 3], [0, 4], [1, 3]],
    edgeInit: [true, true, true, true, true, true, true, true, true],
    vents: [0, 0, 1, 0, 0, 1],
    types: ['normal', 'target', 'glass', 'normal', 'normal', 'target'],
    init: [3, 2, 0, 3, 2, 2],
    pos: [[0.24, 0.22], [0.76, 0.22], [0.88, 0.52], [0.74, 0.80], [0.26, 0.80], [0.12, 0.52]],
    solution: [{ kind: 'toggle', idx: 8 }],
    validSolutions: [[{ kind: 'toggle', idx: 8 }]],
    goal: '9 條高壓線緊密成環！切斷唯一對角線讓雙核心區復電，同時守住右側變電所 #2。',
    insight: '切斷對角線 (1–3) 同步降低 #1 與 #3 乘載上限，使湧浪沿外環雙向推進而恰好避開 #2 跳脫。'
  },
  {
    id: 10, code: '10', isTutorial: false,
    name: '雙列分流', en: 'Dual Bus Cut',
    spaceLabel: '唯一解 1/48',
    worldW: 780, worldH: 480,
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]],
    edgeInit: [false, true, true, true, true, true, true],
    vents: [1, 1, 1, 1, 1, 0],
    types: ['target', 'normal', 'glass', 'target', 'glass', 'normal'],
    init: [0, 0, 2, 2, 2, 0],
    pos: [[0.16, 0.24], [0.50, 0.22], [0.84, 0.24], [0.16, 0.78], [0.50, 0.80], [0.84, 0.78]],
    solution: [{ kind: 'toggle', idx: 2 }, { kind: 'toggle', idx: 4 }],
    validSolutions: [[{ kind: 'toggle', idx: 2 }, { kind: 'toggle', idx: 4 }]],
    goal: '雙母線匯流排！連拉兩閘切斷高危支路並卸載左側雙核心區。',
    insight: '先切 (3–4) 引發 #3 卸載並隔離變電所 #4，再拉開 (0–3) 讓核心區 #0 也同步降載復電。'
  },
  {
    id: 11, code: '11', isTutorial: false,
    name: '防爆迴路', en: 'Breaker Firewall',
    spaceLabel: '唯一解 1/8',
    worldW: 780, worldH: 480,
    toggleBudget: 1, sparkBudget: 0,
    edges: [[0, 1], [0, 2], [2, 3], [3, 4], [0, 5], [4, 5], [1, 4], [1, 5]],
    edgeInit: [true, true, true, true, true, true, true, true],
    vents: [0, 0, 1, 1, 1, 0],
    types: ['target', 'target', 'glass', 'glass', 'normal', 'normal'],
    init: [2, 2, 1, 1, 2, 2],
    pos: [[0.46, 0.24], [0.86, 0.50], [0.16, 0.26], [0.16, 0.76], [0.48, 0.78], [0.66, 0.50]],
    solution: [{ kind: 'toggle', idx: 1 }],
    validSolutions: [[{ kind: 'toggle', idx: 1 }]],
    goal: '8 條高壓線全通、僅 1 次拉閘權限！切斷唯一能隔開雙變電所的防爆斷點。',
    insight: '拉開 (0–2) 隔離變電所 #2 後，核心 #0 連續迴流湧浪，變電所 #3 恰好停在紅區邊緣不爆。'
  },
  {
    id: 12, code: '12', isTutorial: false,
    name: '全網解鎖', en: 'Gridlock Unlock',
    spaceLabel: '唯一解 1/71',
    worldW: 780, worldH: 480,
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0, 1], [0, 2], [2, 3], [0, 4], [3, 5], [4, 5], [1, 5], [1, 4], [0, 5]],
    edgeInit: [true, true, false, true, true, true, true, true, false],
    vents: [0, 0, 0, 1, 0, 1],
    types: ['target', 'target', 'glass', 'glass', 'normal', 'normal'],
    init: [2, 2, 0, 1, 2, 2],
    pos: [[0.42, 0.22], [0.86, 0.50], [0.15, 0.24], [0.18, 0.74], [0.66, 0.50], [0.48, 0.78]],
    solution: [{ kind: 'toggle', idx: 2 }, { kind: 'toggle', idx: 1 }],
    validSolutions: [[{ kind: 'toggle', idx: 2 }, { kind: 'toggle', idx: 1 }]],
    goal: '危急變電所 #2 僅連 1 線禁止斷絕！先併聯解鎖拓撲，再拉閘完成全網復電。',
    insight: '先合上 (2–3) 保住 #2 不孤立並替 #3 擴容（1/2→1/3），再拉開 (0–2) 觸發連鎖湧浪收網。'
  },
  {
    id: 13, code: '13', isTutorial: false,
    name: '七站星環', en: 'Star Ring',
    spaceLabel: '唯一解 1/140',
    worldW: 860, worldH: 600,
    toggleBudget: 1, sparkBudget: 1,
    edges: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [0, 2], [0, 3], [0, 4], [0, 5]],
    edgeInit: [true, true, true, false, true, false, true, true, true, true],
    vents: [0, 1, 0, 0, 0, 0, 1],
    types: ['normal', 'glass', 'normal', 'target', 'target', 'normal', 'glass'],
    init: [2, 1, 2, 2, 1, 1, 0],
    pos: [[0.50, 0.50], [0.50, 0.13], [0.82, 0.32], [0.82, 0.68], [0.50, 0.87], [0.18, 0.69], [0.18, 0.31]],
    solution: [{ kind: 'toggle', idx: 5 }, { kind: 'spark', idx: 2 }],
    validSolutions: [[{ kind: 'toggle', idx: 5 }, { kind: 'spark', idx: 2 }]],
    goal: '大型環網開放拖曳縮放！先合閘替上方兩座變電所互援擴容，再點 #2 送電！',
    insight: '先合上 (6–1) 把兩座危急變電所乘載各 +1，隨後啟動 #2 引發順時針星環連鎖。'
  },
  {
    id: 14, code: '14', isTutorial: false,
    name: '星環互鎖', en: 'Ring Interlock',
    spaceLabel: '唯一解 1/77',
    worldW: 860, worldH: 600,
    toggleBudget: 2, sparkBudget: 0,
    edges: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [0, 1], [0, 2], [0, 3], [0, 5]],
    edgeInit: [true, true, true, true, false, true, true, true, true, false],
    vents: [0, 0, 0, 1, 0, 0, 0],
    types: ['target', 'target', 'normal', 'normal', 'normal', 'glass', 'glass'],
    init: [2, 2, 2, 2, 0, 0, 0],
    pos: [[0.50, 0.50], [0.50, 0.13], [0.82, 0.32], [0.82, 0.68], [0.50, 0.87], [0.18, 0.69], [0.18, 0.31]],
    solution: [{ kind: 'toggle', idx: 4 }, { kind: 'toggle', idx: 5 }],
    validSolutions: [[{ kind: 'toggle', idx: 4 }, { kind: 'toggle', idx: 5 }]],
    goal: '0 備用電力！先替左側變電所併聯擴容，再切斷外環卸載雙核心區。',
    insight: '先合上 (5–6) 替兩座危急變電所建立緩衝容量，再拉開 (6–1) 卸載點亮 #1 與中央核心 #0。'
  },
  {
    id: 15, code: '15', isTutorial: false,
    name: '三核星爆', en: 'Triple Core Star',
    spaceLabel: '唯一解 1/9',
    worldW: 860, worldH: 600,
    toggleBudget: 1, sparkBudget: 0,
    edges: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [0, 4], [0, 5], [0, 6]],
    edgeInit: [true, true, true, true, true, true, true, true, true],
    vents: [0, 0, 1, 0, 0, 0, 0],
    types: ['target', 'target', 'glass', 'glass', 'normal', 'normal', 'target'],
    init: [2, 0, 0, 0, 2, 2, 2],
    pos: [[0.50, 0.50], [0.50, 0.13], [0.82, 0.32], [0.82, 0.68], [0.50, 0.87], [0.18, 0.69], [0.18, 0.31]],
    solution: [{ kind: 'toggle', idx: 2 }],
    validSolutions: [[{ kind: 'toggle', idx: 2 }]],
    goal: '僅 1 次切閘，同時點亮 3 座金色核心區並守住右側雙變電所！',
    insight: '拉開 (3–4) 讓 #4 瞬間卸載並與 #0、#5、#6 形成星爆連鎖，恰好在衝垮右側變電所前止波。'
  },
  {
    id: 16, code: '16', isTutorial: false,
    name: '八站走廊', en: 'Corridor Surge',
    spaceLabel: '唯一解 1/11',
    worldW: 1000, worldH: 560,
    toggleBudget: 1, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [0, 4], [1, 5], [2, 6], [3, 7], [2, 5]],
    edgeInit: [true, true, true, true, true, true, true, true, true, true, true],
    vents: [0, 0, 0, 1, 0, 0, 0, 0],
    types: ['glass', 'target', 'normal', 'normal', 'glass', 'target', 'target', 'normal'],
    init: [0, 2, 3, 1, 0, 3, 2, 1],
    pos: [[0.10, 0.24], [0.37, 0.22], [0.63, 0.22], [0.90, 0.24], [0.10, 0.76], [0.37, 0.78], [0.63, 0.78], [0.90, 0.76]],
    solution: [{ kind: 'toggle', idx: 7 }],
    validSolutions: [[{ kind: 'toggle', idx: 7 }]],
    goal: '三座核心區橫跨長走廊，左側雙變電所嚴禁過載！找出唯一防爆切點。',
    insight: '切斷垂直聯絡線 (1–5) 同時觸發 #1 與 #5 卸載，將主湧浪導入 #6 而阻斷向左側雙變電所的逆流。'
  },
  {
    id: 17, code: '17', isTutorial: false,
    name: '走廊雙閘', en: 'Corridor Dual',
    spaceLabel: '唯一解 1/75',
    worldW: 1000, worldH: 560,
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [0, 4], [1, 5], [2, 6], [3, 7]],
    edgeInit: [false, false, true, true, true, true, true, true, true, true],
    vents: [0, 0, 0, 0, 1, 1, 0, 0],
    types: ['target', 'target', 'glass', 'normal', 'normal', 'normal', 'glass', 'glass'],
    init: [0, 0, 1, 1, 1, 3, 1, 1],
    pos: [[0.10, 0.24], [0.37, 0.22], [0.63, 0.22], [0.90, 0.24], [0.10, 0.76], [0.37, 0.78], [0.63, 0.78], [0.90, 0.76]],
    solution: [{ kind: 'toggle', idx: 4 }, { kind: 'toggle', idx: 3 }],
    validSolutions: [[{ kind: 'toggle', idx: 4 }, { kind: 'toggle', idx: 3 }]],
    goal: '三座變電所逼近紅區！按唯一順序切斷下排兩閘，將湧浪引導至左上雙核心區。',
    insight: '先切 (5–6) 隔離右側並觸發 #5，再切 (4–5) 將剩餘能量單向灌往 #0 與 #1 完成復電。'
  },
  {
    id: 18, code: '18', isTutorial: false,
    name: '九宮城網', en: 'Metro 3×3',
    spaceLabel: '唯一解 1/141',
    worldW: 960, worldH: 720,
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8]],
    edgeInit: [true, true, true, false, true, false, true, true, true, true, true, true],
    vents: [0, 0, 1, 0, 1, 0, 0, 0, 1],
    types: ['glass', 'normal', 'normal', 'glass', 'normal', 'target', 'glass', 'normal', 'target'],
    init: [1, 1, 2, 2, 2, 1, 1, 0, 0],
    pos: [[0.14, 0.14], [0.50, 0.14], [0.86, 0.14], [0.14, 0.50], [0.50, 0.50], [0.86, 0.50], [0.14, 0.86], [0.50, 0.86], [0.86, 0.86]],
    solution: [{ kind: 'toggle', idx: 1 }, { kind: 'toggle', idx: 11 }],
    validSolutions: [[{ kind: 'toggle', idx: 1 }, { kind: 'toggle', idx: 11 }]],
    goal: '3×3 城區配電網，左側整排皆為危急變電所！雙閘精準導流至右下雙核心區。',
    insight: '先切 (1–2) 推動右路 #2→#5 湧浪，再切 (5–8) 將能量精準卸載灌入 #8，左側 3 站全數無傷。'
  },
  {
    id: 19, code: '19', isTutorial: false,
    name: '九宮斷流', en: 'Metro Cutback',
    spaceLabel: '唯一解 1/142',
    worldW: 960, worldH: 720,
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8]],
    edgeInit: [false, true, false, true, true, true, true, true, true, true, true, true],
    vents: [1, 1, 0, 1, 1, 1, 0, 0, 0],
    types: ['target', 'glass', 'normal', 'target', 'normal', 'glass', 'glass', 'normal', 'normal'],
    init: [0, 2, 0, 2, 3, 0, 0, 2, 1],
    pos: [[0.14, 0.14], [0.50, 0.14], [0.86, 0.14], [0.14, 0.50], [0.50, 0.50], [0.86, 0.50], [0.14, 0.86], [0.50, 0.86], [0.86, 0.86]],
    solution: [{ kind: 'toggle', idx: 7 }, { kind: 'toggle', idx: 6 }],
    validSolutions: [[{ kind: 'toggle', idx: 7 }, { kind: 'toggle', idx: 6 }]],
    goal: '雙核心區盤踞左上，三座變電所三角包夾！以精準雙閘順序完成斷流復電。',
    insight: '先拉開 (3–6) 隔離左下變電所 #6 並引發 #3 卸載，再拉開 (0–3) 讓 #0 恰好滿載復電。'
  },
  {
    id: 20, code: '20', isTutorial: false,
    name: '雙城總網', en: 'Twin-City Finale',
    spaceLabel: '終局唯一解 1/156',
    worldW: 1180, worldH: 620,
    toggleBudget: 2, sparkBudget: 0,
    edges: [[0, 1], [1, 2], [1, 3], [3, 4], [0, 4], [0, 3], [4, 5], [5, 6], [5, 7], [6, 7], [6, 8], [7, 9], [8, 9]],
    edgeInit: [true, true, true, true, true, true, true, true, true, true, true, true, false],
    vents: [0, 0, 1, 0, 0, 0, 0, 1, 0, 1],
    types: ['target', 'target', 'glass', 'normal', 'normal', 'normal', 'target', 'normal', 'glass', 'glass'],
    init: [2, 2, 0, 2, 1, 2, 2, 2, 0, 1],
    pos: [[0.12, 0.22], [0.26, 0.18], [0.42, 0.18], [0.28, 0.78], [0.44, 0.52], [0.58, 0.52], [0.72, 0.24], [0.72, 0.78], [0.88, 0.24], [0.88, 0.78]],
    solution: [{ kind: 'toggle', idx: 12 }, { kind: 'toggle', idx: 1 }],
    validSolutions: [[{ kind: 'toggle', idx: 12 }, { kind: 'toggle', idx: 1 }]],
    goal: '雙城 10 站總決戰！156 種組合中僅 1 組唯一解：跨城併聯護住東城，再回拉西城隔離閘！',
    insight: '先合上東城聯絡線 (8–9) 同時為兩座變電所擴容，再拉開西城隔離閘 (1–2)，引發 10 波 20 次跨城連鎖湧浪，3 座變電所全數停在爆表邊緣！'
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
  return { edges, edgeInit, vents, types, init, pos, name: '六邊主網', worldW: 720, worldH: 580 };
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
  return { edges, edgeInit, vents, types, init, pos, name: '5×5 城區配電網', isGrid: true, worldW: 760, worldH: 640 };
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
  return { edges, edgeInit, vents, types, init, pos, name: '13 站雙環電網', worldW: 840, worldH: 660 };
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
