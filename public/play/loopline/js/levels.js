// 關卡定義。目標點由「參考解」模擬後沿路徑取點產生，保證每關都可解。
// picks：[第幾份複本（0＝畫的那一筆）, 複本內的比例 0..1]
import { simulate, feedStroke, H, W, STEP } from './sim.js';

// 參考解能畫出的完整步數 → 該關墨水長度
function inkOf(points) {
  const st = [{ ...points[0] }];
  for (let i = 1; i < points.length; i++) feedStroke(st, points[i].x, points[i].y, 1e9);
  return (st.length - 1) * STEP;
}

const line = (x0, y0, x1, y1, n = 2) =>
  Array.from({ length: n }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / (n - 1), y: y0 + ((y1 - y0) * i) / (n - 1) }));
const arc = (cx, cy, r, a0, a1, n = 48) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
const path = (...parts) => parts.flat();
const TARGET_R = 24;
const dot = (x, y, r = 16) => ({ x, y, r });
const wall = (x0, y0, x1, y1) => ({ a: { x: x0, y: y0 }, b: { x: x1, y: y1 } });
const ringDots = (cx, cy, r, count, startDeg, dotR = 14) =>
  Array.from({ length: count }, (_, i) => {
    const a = ((startDeg + (360 / count) * i) * Math.PI) / 180;
    return dot(Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)), dotR);
  });

export const RULE_TEXT = {
  none: { name: '不變', desc: '每次重複都與原筆劃相同' },
  mirror: { name: '鏡像', desc: '每次重複沿筆劃方向左右翻轉' },
  rotate: { name: '旋轉', desc: '每次重複再旋轉' },
};

export const CHAPTERS = [
  { id: 1, name: '起筆', subtitle: '平移與形狀' },
  { id: 2, name: '鏡像', subtitle: '沿軸左右翻轉' },
  { id: 3, name: '旋轉', subtitle: '封閉幾何與花紋' },
  { id: 4, name: '反彈牆', subtitle: '折光與逆轉' },
  { id: 5, name: '傳送門', subtitle: '躍遷與終章交匯' },
];

// picks：[第幾份複本（0＝畫的那一筆）, 複本內的比例 0..1]
const DEFS = [
  // ---------- 第 1 章：起筆（平移與形狀，第 1–4 關） ----------
  {
    chapter: 1, name: '延伸', rule: { type: 'none' }, edgeBounce: false,
    reveal: { badge: '基礎操作', title: '一筆重複', desc: '畫完墨水後，筆劃會從終點照原樣不斷延伸。', demo: 'none' },
    hint: '在任意處下筆，墨水用完軌跡就會從終點照原樣延伸。',
    solution: line(100, 450, 200, 450, 2),
    picks: [[0, 0.5], [1, 0.5], [2, 0.5], [3, 0.5]],
    obstacles: [],
  },
  {
    chapter: 1, name: '繞道', rule: { type: 'none' }, edgeBounce: false,
    reveal: { badge: '新機制', title: '障礙與彎曲', desc: '碰到黑點會消失。試著畫出弧線，它會帶著同樣的彎度一路跳過去。', demo: 'obstacle' },
    hint: '直線會撞上黑點，試著畫出一道拱形跳過去。',
    solution: arc(140, 450, 60, 180, 360, 48),
    picks: [[0, 0], [1, 0], [2, 0], [3, 0]],
    obstacles: [dot(140, 450, 18), dot(260, 450, 18), dot(380, 450, 18), dot(500, 450, 18)],
  },
  {
    chapter: 1, name: '借邊', rule: { type: 'none' }, edgeBounce: true,
    reveal: { badge: '新機制', title: '左右邊界反彈', desc: '左右兩側的邊框會反彈軌跡，利用斜角把線導向另一邊。', demo: 'edge' },
    hint: '左右邊界會反彈軌跡，試著斜畫撞向右邊界。',
    solution: line(140, 190, 244, 250, 2),
    picks: [[1, 0.5], [3, 0.5], [5, 0.5], [7, 0.5]],
    obstacles: [dot(300, 460, 20), dot(160, 400, 18)],
  },
  {
    chapter: 1, name: '折返', rule: { type: 'none' }, edgeBounce: true,
    hint: '善用左右邊界連續兩次反彈，在黑點之間切出 Z 字路線。',
    solution: line(160, 120, 264, 180, 2),
    picks: [[2, 0.5], [5, 0.5], [8, 0.5], [11, 0.5]],
    obstacles: [dot(310, 390, 18), dot(450, 200, 18), dot(150, 480, 18), dot(300, 660, 18)],
  },

  // ---------- 第 2 章：鏡像（沿軸左右翻轉，第 5–7 關） ----------
  {
    chapter: 2, name: '波紋', rule: { type: 'mirror' },
    reveal: { badge: '新規則', title: '重複規則：鏡像', desc: '每次重複時，形狀會沿「起點→終點」的方向左右翻轉。', demo: 'mirror' },
    hint: '向下畫一道弧線，鏡像會讓它自動左右交替擺動。',
    solution: arc(300, 195, 55, -90, 90, 48),
    picks: [[0, 0.5], [1, 0.5], [2, 0.5], [3, 0.5], [4, 0.5]],
    obstacles: [],
  },
  {
    chapter: 2, name: '穿針', rule: { type: 'mirror' },
    hint: '控制弧線的彎度，讓波紋緊貼中軸黑點兩側穿過去。',
    solution: arc(300, 165, 55, -90, 90, 48),
    picks: [[0, 0.5], [1, 0.5], [2, 0.5], [3, 0.5], [4, 0.5]],
    obstacles: [dot(300, 165, 14), dot(300, 275, 14), dot(300, 385, 14), dot(300, 495, 14), dot(300, 605, 14)],
  },
  {
    chapter: 2, name: '階梯', rule: { type: 'mirror' },
    hint: '畫出一個直角轉彎，鏡像後會沿著斜線展開成階梯。',
    solution: path(line(90, 140, 170, 140, 2), line(170, 140, 170, 220, 2)),
    picks: [[1, 0.5], [2, 0.5], [3, 0.5], [4, 0.5], [5, 0.5]],
    obstacles: [dot(130, 180, 14), dot(210, 260, 14), dot(290, 340, 14), dot(370, 420, 14), dot(450, 500, 14)],
  },

  // ---------- 第 3 章：旋轉（封閉幾何與花紋，第 8–11 關） ----------
  {
    chapter: 3, name: '四方', rule: { type: 'rotate', deg: 90 },
    reveal: { badge: '新規則', title: '重複規則：旋轉 90°', desc: '每次重複再順時針轉 90°，一條線就能繞成封閉圖形。', demo: 'rotate' },
    hint: '旋轉 90°：畫出一條邊，它會自動順時針繞成正方形。',
    solution: line(190, 340, 410, 340, 2),
    picks: [[0, 0.5], [1, 0.5], [2, 0.5], [3, 0.5]],
    centerObstacle: 32,
    obstacles: [],
    maxCopies: 10,
  },
  {
    chapter: 3, name: '三瓣', rule: { type: 'rotate', deg: 120 },
    hint: '旋轉 120°：直線會撞到內側黑點，試著向外畫出拱形花瓣。',
    solution: arc(300, 380, 80, 180, 360, 48),
    picks: [[0, 0.5], [1, 0.5], [2, 0.5]],
    obstacles: [dot(300, 380, 16), dot(340, 449, 16), dot(260, 449, 16)],
    maxCopies: 12,
  },
  {
    chapter: 3, name: '五瓣', rule: { type: 'rotate', deg: 72 },
    hint: '旋轉 72°：外側黑點擋住了直線，向內凹一個 V 字就能繞成五瓣星花。',
    solution: path(line(200, 280, 300, 340, 2), line(300, 340, 400, 280, 2)),
    picks: [[0, 0.5], [1, 0.5], [2, 0.5], [3, 0.5], [4, 0.5]],
    centerObstacle: 28,
    obstacles: ringDots(300, 418, 138, 5, -90, 14),
    maxCopies: 14,
  },
  {
    chapter: 3, name: '星芒', rule: { type: 'rotate', deg: 144 },
    hint: '旋轉 144°：五次之後回到起點，一條橫線就能織出五角星。',
    solution: line(140, 380, 460, 380, 2),
    picks: [[1, 0], [2, 0], [3, 0], [4, 0]],
    centerObstacle: 26,
    obstacles: [],
    maxCopies: 12,
  },

  // ---------- 第 4 章：反彈牆（折光與逆轉，第 12–15 關） ----------
  {
    chapter: 4, name: '折光', rule: { type: 'none' },
    reveal: { badge: '新機制', title: '反彈牆', desc: '青綠色的牆會把之後的軌跡整個鏡射反彈。畫線時不能穿過牆。', demo: 'wall' },
    hint: '水平射向 45° 斜牆，讓反彈牆把軌跡垂直折向下方目標。',
    solution: line(100, 210, 210, 210, 2),
    walls: [wall(380, 130, 520, 270)],
    picks: [[1, 0.5], [3, 0.5], [5, 0.5], [7, 0.5]],
    obstacles: [dot(260, 370, 20), dot(260, 490, 20), dot(350, 320, 18)],
  },
  {
    chapter: 4, name: '雙鏡', rule: { type: 'none' },
    hint: '連續借用兩面斜牆折向，繞過中央障礙區。',
    solution: line(90, 170, 200, 170, 2),
    walls: [wall(390, 90, 530, 230), wall(530, 550, 390, 690)],
    picks: [[1, 0.5], [4, 0.5], [6, 0.5], [9, 0.5], [10, 0.5]],
    obstacles: [dot(260, 330, 20), dot(260, 460, 20), dot(360, 395, 20)],
  },
  {
    chapter: 4, name: '迴廊', rule: { type: 'mirror' },
    hint: '鏡像搭配反彈牆：讓斜向波紋在牆面折返並閃過障礙。',
    solution: arc(250, 170, 44, -135, 45, 44),
    walls: [wall(440, 240, 440, 510), wall(150, 490, 150, 790)],
    picks: [[1, 0.5], [3, 0.5], [5, 0.5], [7, 0.5], [9, 0.5]],
    obstacles: [dot(300, 415, 16), dot(300, 635, 16)],
  },
  {
    chapter: 4, name: '逆轉', rule: { type: 'rotate', deg: 90 },
    reveal: { badge: '機制交會', title: '旋轉遇上反彈牆', desc: '旋轉中的軌跡撞到牆後，順時針會反轉成逆時針，在另一側展開對稱圖形。', demo: 'rotateWall' },
    hint: '試著從左下方往上畫，讓順時針方框撞上斜牆後翻成逆時針。',
    solution: line(160, 630, 160, 450, 2),
    walls: [wall(220, 410, 300, 490)],
    picks: [[0, 0.5], [2, 0.25], [3, 0.5], [4, 0.5], [7, 0.5]],
    obstacles: [dot(220, 565, 16), dot(370, 435, 16)],
    maxCopies: 14,
  },

  // ---------- 第 5 章：傳送門（躍遷與終章交匯，第 16–20 關） ----------
  {
    chapter: 5, name: '躍遷', rule: { type: 'none' },
    reveal: { badge: '新機制', title: '傳送門', desc: '從一端進入會從另一端出來，前進方向保持不變。', demo: 'portal' },
    hint: '穿過紫色傳送門，直接越過中間的黑點防線。',
    solution: line(90, 210, 200, 210, 2),
    portals: [{ a: { x: 430, y: 210 }, b: { x: 110, y: 610 }, r: 34 }],
    picks: [[1, 0.5], [4, 0.5], [5, 0.5], [6, 0.5]],
    obstacles: [dot(90, 410, 20), dot(195, 410, 20), dot(300, 410, 20), dot(405, 410, 20), dot(510, 410, 20)],
  },
  {
    chapter: 5, name: '雙門', rule: { type: 'none' },
    hint: '紫門進、橘門接力，一次把三層目標全部串起來。',
    solution: line(80, 160, 190, 160, 2),
    portals: [
      { a: { x: 440, y: 160 }, b: { x: 100, y: 450 }, r: 34 },
      { a: { x: 450, y: 450 }, b: { x: 100, y: 740 }, r: 34 },
    ],
    picks: [[1, 0.5], [4, 0.5], [5, 0.5], [8, 0.5], [9, 0.5]],
    obstacles: [dot(140, 305, 18), dot(300, 305, 18), dot(460, 305, 18), dot(140, 595, 18), dot(300, 595, 18), dot(460, 595, 18)],
  },
  {
    chapter: 5, name: '渡波', rule: { type: 'mirror' },
    hint: '讓鏡像波紋從上方墜入傳送門，在右側繼續左右擺動。',
    solution: arc(175, 165, 50, -90, 90, 48),
    portals: [{ a: { x: 175, y: 415 }, b: { x: 425, y: 240 }, r: 34 }],
    picks: [[0, 0.5], [1, 0.5], [2, 0.5], [4, 0.5], [5, 0.5], [6, 0.5]],
    obstacles: [dot(175, 165, 12), dot(175, 265, 12), dot(175, 365, 12), dot(425, 390, 12), dot(425, 490, 12), dot(425, 590, 12)],
  },
  {
    chapter: 5, name: '迴旋門', rule: { type: 'rotate', deg: 90 },
    hint: '旋轉加上傳送門：方框的一邊被傳送到遠處繼續旋轉。',
    solution: line(110, 190, 280, 190, 2),
    portals: [{ a: { x: 280, y: 275 }, b: { x: 420, y: 540 }, r: 34 }],
    picks: [[0, 0.5], [2, 0.5], [3, 0.5], [4, 0.5], [6, 0.5]],
    obstacles: [dot(195, 275, 18), dot(335, 540, 18)],
    maxCopies: 14,
  },
  {
    chapter: 5, name: '迴線', rule: { type: 'rotate', deg: 90 },
    reveal: { badge: '終章', title: '最終試煉：迴線', desc: '結合旋轉、反彈牆逆轉與傳送門躍遷，一筆貫穿全場。', demo: 'rotateWall' },
    hint: '最終關：先以旋轉撞上斜牆逆轉方向，再借傳送門躍入下方收尾。',
    solution: line(160, 450, 160, 270, 2),
    walls: [wall(220, 230, 300, 310)],
    portals: [{ a: { x: 436, y: 260 }, b: { x: 436, y: 720 }, r: 34 }],
    picks: [[0, 0.5], [2, 0.5], [4, 0.5], [5, 0.5], [6, 0.5]],
    obstacles: [dot(220, 385, 16), dot(360, 260, 16), dot(350, 720, 18)],
    maxCopies: 14,
  },
];

export function buildLevels() {
  return DEFS.map((def, n) => {
    const base = {
      id: n + 1,
      chapter: def.chapter,
      name: def.name,
      rule: def.rule,
      edgeBounce: def.edgeBounce,
      reveal: def.reveal || null,
      ink: inkOf(def.solution),
      hint: def.hint,
      walls: def.walls || [],
      portals: def.portals || [],
      obstacles: [...(def.obstacles || [])],
      targets: [],
      maxCopies: def.maxCopies || 40,
    };
    const steps = base.ink / STEP;
    // 先無目標跑一次參考解，取得完整路徑
    const ref = simulate({ ...base, obstacles: [], targets: [{ x: -9999, y: -9999, r: 1 }], maxCopies: Math.max(base.maxCopies, 60) }, def.solution, 8000);
    const hist = ref.run ? ref.run.history : [];
    base.targets = def.picks
      .map(([k, f]) => hist[Math.round(steps * (k + f))])
      .filter(Boolean)
      .map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), r: TARGET_R }));
    if (def.centerObstacle) {
      // 旋轉關：圖形中心（一整個週期的路徑平均）
      const per = Math.round(360 / gcd(360, def.rule.deg));
      const seg = hist.slice(0, steps * per);
      const cx = seg.reduce((a, p) => a + p.x, 0) / seg.length, cy = seg.reduce((a, p) => a + p.y, 0) / seg.length;
      base.obstacles.push(dot(Math.round(cx), Math.round(cy), def.centerObstacle));
    }
    base.solution = def.solution;
    return base;
  });
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
