// 關卡定義。目標點由「參考解」模擬後沿路徑取點產生，保證每關都可解。
// pick：完整路徑上的索引（0..筆劃點數 為畫線階段，之後為播放的每一步）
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

export const RULE_TEXT = {
  none: { name: '不變', desc: '每次重複都與原筆劃相同' },
  mirror: { name: '鏡像', desc: '每次重複沿筆劃方向左右翻轉' },
  rotate: { name: '旋轉', desc: '每次重複再旋轉' },
};

// picks：[第幾份複本（0＝畫的那一筆）, 複本內的比例 0..1]
const DEFS = [
  {
    name: '起筆', rule: { type: 'none' },
    hint: '在任意處下筆，墨水用完軌跡就會從終點開始重複。左右兩側會反彈。',
    solution: line(110, 130, 205, 185, 2),
    picks: [[0, 0.5], [2, 0.5], [4, 0.5], [6, 0.5]],
    obstacles: [dot(470, 120, 18), dot(150, 520, 18), dot(300, 760, 18)],
  },
  {
    name: '鋸齒', rule: { type: 'none' },
    hint: '直線過不去，試著畫出會轉彎的形狀。',
    solution: path(line(60, 280, 120, 400, 2), line(120, 400, 180, 280, 2)),
    picks: [[1, 0.5], [2, 0], [2, 0.5], [3, 0], [3, 0.5]],
    obstacles: [dot(240, 320, 12), dot(300, 360, 12), dot(360, 320, 12), dot(420, 360, 12), dot(480, 320, 12)],
  },
  {
    name: '倒影', rule: { type: 'mirror' },
    hint: '鏡像：每次重複時，形狀會沿「起點→終點」的方向左右翻轉。',
    solution: arc(300, 170, 50, -90, -270, 64),
    picks: [[1, 0.5], [2, 0.5], [3, 0.5], [4, 0.5], [5, 0.5]],
    obstacles: [dot(300, 270, 14), dot(300, 370, 14), dot(300, 470, 14), dot(300, 570, 14), dot(300, 670, 14)],
  },
  {
    name: '階梯', rule: { type: 'mirror' },
    hint: '一筆轉角，鏡像後會變成大小交錯的階梯。',
    solution: path(line(90, 100, 160, 100, 2), line(160, 100, 160, 170, 2)),
    picks: [[1, 0.5], [2, 0.5], [3, 0.5], [5, 0.5], [6, 0.5]],
    obstacles: [dot(230, 300, 14), dot(370, 440, 14), dot(510, 580, 14), dot(230, 170, 14), dot(510, 450, 14)],
  },
  {
    name: '四方', rule: { type: 'rotate', deg: 90 },
    hint: '旋轉：每次重複再順時針轉 90°。軌跡會繞成封閉的圖形。',
    solution: line(200, 330, 400, 330, 2),
    picks: [[0, 0.5], [1, 0.5], [2, 0.5], [3, 0.5]],
    obstacles: [dot(300, 430, 22), dot(300, 230, 14), dot(300, 630, 14), dot(100, 430, 14), dot(500, 430, 14)],
    maxCopies: 10,
  },
  {
    name: '三葉', rule: { type: 'rotate', deg: 120 },
    hint: '彎曲的筆劃旋轉後會長出花瓣。',
    solution: arc(250, 400, 60, 180, 360, 64),
    picks: [[0, 0.5], [1, 0.5], [2, 0.5]],
    centerObstacle: 22,
    maxCopies: 12,
  },
  {
    name: '星芒', rule: { type: 'rotate', deg: 144 },
    hint: '旋轉 144°，五次之後回到起點。',
    solution: line(140, 330, 460, 330, 2),
    picks: [[1, 0], [2, 0], [3, 0], [4, 0]],
    centerObstacle: 26,
    maxCopies: 12,
  },
  {
    name: '門', rule: { type: 'none' },
    hint: '傳送門：從一端進入，從另一端出來，方向不變。',
    solution: line(100, 105, 200, 163, 2),
    portals: [{ a: { x: 300, y: 220 }, b: { x: 140, y: 560 }, r: 32 }],
    picks: [[3, 0.6], [5, 0.5], [7, 0.5], [8, 0.7]],
    obstacles: [dot(395, 276, 16), dot(455, 311, 16), dot(515, 346, 16), dot(575, 380, 16),
      dot(60, 480, 14), dot(140, 470, 14), dot(220, 480, 14), dot(300, 500, 14)],
  },
  {
    name: '反彈', rule: { type: 'mirror' },
    hint: '反彈牆會把之後的軌跡整個鏡射。',
    solution: arc(140, 140, 40, -135, 45, 40),
    walls: [wall(430, 330, 430, 500), wall(90, 700, 300, 700)],
    picks: [[2, 0.5], [4, 0.5], [6, 0.5], [8, 0.5], [10, 0.5]],
    obstacles: [dot(520, 520, 16), dot(560, 470, 16), dot(40, 790, 16), dot(110, 760, 16)],
  },
  {
    name: '迴旋門', rule: { type: 'rotate', deg: 90 },
    hint: '旋轉加上傳送門：圖形會被搬到另一個地方繼續畫。',
    solution: line(120, 160, 280, 160, 2),
    portals: [{ a: { x: 280, y: 240 }, b: { x: 380, y: 560 }, r: 22 }],
    picks: [[2, 0.5], [3, 0.5], [4, 0.5], [6, 0.5], [7, 0.5]],
    obstacles: [dot(330, 560, 16), dot(200, 240, 16)],
    maxCopies: 14,
  },
];

export function buildLevels() {
  return DEFS.map((def, n) => {
    const base = {
      id: n + 1, name: def.name, rule: def.rule, ink: inkOf(def.solution), hint: def.hint,
      walls: def.walls || [], portals: def.portals || [], obstacles: [...(def.obstacles || [])],
      targets: [], maxCopies: def.maxCopies || 40,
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
