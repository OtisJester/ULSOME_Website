// 三關「受戰役啟發的抽象關卡」。地形以函式描述（世界座標 960×600），敵軍以方陣描述。
// 方陣：cols = 正面寬度（沿 y 軸人數），rows = 縱深（沿 x 軸人數）。
import { T, GRID, SCALE, LK } from './config.js';

const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => v * v * (3 - 2 * v);

// ── 第 1 關：半渡而擊 ──
const riverX = (y) => 470 + 26 * Math.sin(y / 105);
const L1 = {
  id: 1,
  name: '半渡而擊',
  inspire: '靈感：《孫子兵法》「客絕水而來，令半濟而擊之，利」',
  hint: '敵軍只能從兩處渡口過河。河中的部隊又慢又擠——趁他們渡到一半時打。',
  budget: 120,
  terrain(x, y) {
    if (Math.abs(x - riverX(y)) < 32) {
      if ((y > 125 && y < 180) || (y > 400 && y < 455)) return T.FORD;
      return T.RIVER;
    }
    if (ell(x, y, 300, 520, 78, 55) || ell(x, y, 290, 85, 68, 50)) return T.FOREST;
    return T.PLAIN;
  },
  elev: () => 0,
  deploy: (x, y) => x > 16 && x < 400 && y > 12 && y < 588,
  enemy: [
    { type: 'inf', x: 700, y: 152, cols: 7, rows: 10, path: [[540, 152], [400, 152], [250, 230]], after: 'attack' },
    { type: 'inf', x: 700, y: 428, cols: 7, rows: 10, path: [[540, 428], [400, 428], [250, 360]], after: 'attack' },
    { type: 'spear', x: 780, y: 290, cols: 8, rows: 5, path: [[620, 300], [560, 428], [420, 428], [260, 330]], after: 'attack' },
    { type: 'archer', x: 860, y: 290, cols: 12, rows: 2, path: [[565, 290]], after: 'hold' },
    { type: 'cav', x: 840, y: 120, cols: 4, rows: 5, path: [[600, 150], [420, 152], [220, 220]], after: 'attack' },
  ],
};

// ── 第 2 關：居高臨下 ──
const L2 = {
  id: 2,
  name: '居高臨下',
  inspire: '靈感：據守高地、待敵仰攻的會戰',
  hint: '你佔著山丘。弓兵在山頂射得更遠；騎兵往下坡衝更快更重。南邊沼澤會拖住繞路的敵騎。',
  budget: 115,
  terrain(x, y) {
    if (y > 440 + 12 * Math.sin(x / 40) && x > 360 && x < 790) return T.MARSH;
    return T.PLAIN;
  },
  elev(x, y) {
    const d = Math.hypot((x - 230) / 1.0, (y - 300) / 1.15);
    return smooth(clamp01(1 - d / 250));
  },
  deploy: (x, y) => x > 16 && x < 380 && y > 12 && y < 588,
  enemy: [
    { type: 'spear', x: 700, y: 300, cols: 12, rows: 6, path: [[300, 300]], after: 'attack' },
    { type: 'inf', x: 780, y: 300, cols: 12, rows: 9, path: [[320, 300]], after: 'attack' },
    { type: 'archer', x: 860, y: 300, cols: 12, rows: 4, path: [[480, 300]], after: 'hold' },
    { type: 'cav', x: 770, y: 110, cols: 4, rows: 6, path: [[420, 100], [200, 130]], after: 'attack' },
    { type: 'cav', x: 770, y: 500, cols: 4, rows: 6, path: [[480, 500], [220, 450]], after: 'attack' },
  ],
};

// ── 第 3 關：兩翼包圍 ──
const forest3 = (x, y) => x > 250 && x < 640 && (y < 125 + 10 * Math.sin(x / 33) || y > 475 + 10 * Math.sin(x / 29));
const L3 = {
  id: 3,
  name: '兩翼包圍',
  inspire: '靈感：坎尼會戰（中央誘敵、兩翼合圍）',
  hint: '敵方大方陣只會直直往前推。兩側森林可以藏兵——讓中央撐住，從側後方咬住它。',
  budget: 110,
  terrain(x, y) {
    if (forest3(x, y)) return T.FOREST;
    if (x > 880 + 14 * Math.sin(y / 37)) return T.MARSH;
    return T.PLAIN;
  },
  elev: () => 0,
  deploy: (x, y) => y > 12 && y < 588 && ((x > 16 && x < 320) || (x >= 320 && x < 560 && forest3(x, y))),
  enemy: [
    { type: 'spear', x: 650, y: 300, cols: 20, rows: 5, path: [[150, 300]], after: 'attack' },
    { type: 'inf', x: 710, y: 300, cols: 20, rows: 7, path: [[170, 300]], after: 'attack' },
    { type: 'archer', x: 790, y: 300, cols: 18, rows: 3, path: [[420, 300]], after: 'hold' },
  ],
};

// ── 第 4 關：峽道伏擊 ──
const forest4 = (x, y) => x > 150 && x < 600 &&
  ((y > 40 && y < 228 + 10 * Math.sin(x / 31)) || (y > 372 + 10 * Math.sin(x / 27) && y < 560));
const L4 = {
  id: 4,
  name: '峽道伏擊',
  inspire: '靈感：馬陵之戰（夾道設伏、萬弩齊發）',
  hint: '敵軍排成長縱隊穿過兩側森林夾住的谷道。伏兵藏在林中，等隊伍拉長再截斷它；只堵出口會被整條縱隊推倒。',
  budget: 90,
  terrain(x, y) {
    if (forest4(x, y)) return T.FOREST;
    return T.PLAIN;
  },
  elev: () => 0,
  deploy: (x, y) => y > 12 && y < 588 && ((x > 16 && x < 150) || forest4(x, y)),
  // 縱隊：cols = 隊伍寬度，rows = 隊伍長度；split: 'x' 沿行進方向切成前後幾段
  enemy: [
    { type: 'cav', x: 615, y: 300, cols: 4, rows: 5, path: [[60, 300]], after: 'attack', split: 'x' },
    { type: 'inf', x: 730, y: 300, cols: 6, rows: 22, path: [[60, 300]], after: 'attack', split: 'x' },
    { type: 'spear', x: 860, y: 300, cols: 6, rows: 9, path: [[60, 300]], after: 'attack', split: 'x' },
    { type: 'archer', x: 925, y: 300, cols: 6, rows: 4, path: [[60, 300]], after: 'attack', split: 'x' },
  ],
};

// ── 第 5 關：泥地箭陣 ──
const forest5 = (x, y) => x > 300 && x < 780 && (y < 140 + 10 * Math.sin(x / 33) || y > 460 + 10 * Math.sin(x / 29));
const mud5 = (x, y) => x > 360 + 12 * Math.sin(y / 37) && x < 640 + 10 * Math.sin(y / 41);
const L5 = {
  id: 5,
  name: '泥地箭陣',
  inspire: '靈感：阿金庫爾戰役（泥濘田地、長弓與木樁）',
  hint: '兩片森林把戰場夾成一條走廊，中間是剛下過雨的泥地。敵方重騎重步只能硬踩過來——讓他們在泥裡多待一點。',
  budget: 105,
  terrain(x, y) {
    if (forest5(x, y)) return T.FOREST;
    if (mud5(x, y)) return T.MARSH;
    return T.PLAIN;
  },
  elev: () => 0,
  deploy: (x, y) => y > 12 && y < 588 && ((x > 16 && x < 330) || (x >= 330 && x < 440 && forest5(x, y))),
  enemy: [
    { type: 'cav', x: 760, y: 215, cols: 5, rows: 6, path: [[300, 230], [150, 280]], after: 'attack' },
    { type: 'cav', x: 760, y: 385, cols: 5, rows: 6, path: [[300, 370], [150, 320]], after: 'attack' },
    { type: 'inf', x: 830, y: 300, cols: 16, rows: 8, path: [[150, 300]], after: 'attack' },
    { type: 'spear', x: 900, y: 300, cols: 16, rows: 4, path: [[170, 300]], after: 'attack' },
  ],
};

// ── 第 6 關：隘口死守 ──
const L6 = {
  id: 6,
  name: '隘口死守',
  inspire: '靈感：溫泉關之戰（山海之間的窄道）',
  hint: '北面是山壁，南面是海。窄道只容一小段正面——在隘口裡擋住他們，人數就不再是優勢；退到開闊地就會被包圍。',
  budget: 85,
  cliffs: true,
  terrain(x, y) {
    if (x > 380 && x < 640) {
      if (y < 236 + 12 * Math.sin(x / 25)) return T.CLIFF;
      if (y > 334 + 10 * Math.sin(x / 31)) return T.RIVER;
    }
    if (y > 520 + 14 * Math.sin(x / 45)) return T.RIVER;
    return T.PLAIN;
  },
  elev: () => 0,
  deploy: (x, y) => y > 12 && y < 588 && x > 16 && x < 520,
  enemy: [
    { type: 'spear', x: 705, y: 285, cols: 12, rows: 6, path: [[600, 285], [380, 285], [150, 300]], after: 'attack', funnel: true },
    { type: 'inf', x: 795, y: 285, cols: 16, rows: 12, path: [[620, 285], [380, 285], [160, 300]], after: 'attack', funnel: true },
    { type: 'archer', x: 895, y: 285, cols: 16, rows: 3, path: [[700, 285]], after: 'hold' },
    { type: 'cav', x: 930, y: 285, cols: 6, rows: 4, path: [[640, 285], [380, 285], [150, 300]], after: 'attack', funnel: true },
  ],
};

// ── 第 7 關：背水一戰 ──
const riverX7 = (y) => 64 + 10 * Math.sin(y / 40);
const forest7 = (x, y) => x > 200 && x < 760 && y < 128 + 10 * Math.sin(x / 30);
const L7 = {
  id: 7,
  name: '背水一戰',
  inspire: '靈感：井陘之戰（背水列陣、奇兵奪營）',
  hint: '背後是河，無路可退：我軍士氣較高，但潰散的部隊只能往河裡逃。敵營在東邊，一旦營中部隊潰散，前線敵軍全軍士氣大挫。北面森林可以繞過去。',
  budget: 100,
  playerMorale: 130,
  terrain(x, y) {
    if (x < riverX7(y)) return T.RIVER;
    if (forest7(x, y)) return T.FOREST;
    return T.PLAIN;
  },
  elev: () => 0,
  deploy: (x, y) => y > 12 && y < 588 && ((x > riverX7(y) + 6 && x < 360) || (x >= 360 && x < 520 && forest7(x, y))),
  enemy: [
    { type: 'inf', x: 600, y: 320, cols: 14, rows: 10, path: [[160, 320]], after: 'attack' },
    { type: 'spear', x: 680, y: 320, cols: 14, rows: 5, path: [[180, 320]], after: 'attack' },
    // 敵營：原地駐守（stay），潰散時全軍士氣 −shock
    { type: 'archer', x: 870, y: 300, cols: 12, rows: 3, path: [[870, 300]], after: 'hold', shock: 40, stay: true },
    { type: 'cav', x: 860, y: 160, cols: 4, rows: 6, path: [[860, 160]], after: 'hold', shock: 40, stay: true },
    { type: 'cav', x: 860, y: 440, cols: 4, rows: 6, path: [[860, 440]], after: 'hold', shock: 40, stay: true },
  ],
};

export const LEVELS = [L1, L2, L3, L4, L5, L6, L7];

// 依兵力規模放大：預算 ×SCALE；敵方方陣正面與縱深各 ×√SCALE（實際佔地不變，只是更密）
for (const lv of LEVELS) {
  lv.budget = Math.round(lv.budget * SCALE);
  for (const f of lv.enemy) {
    f.cols = Math.round(f.cols * Math.sqrt(SCALE));
    f.rows = Math.round(f.rows * Math.sqrt(SCALE));
  }
}

// 依方陣描述產生敵兵位置（佈陣預覽與戰鬥共用）
export function spawnFormation(f) {
  const sp = f.type === 'cav' ? 10 * LK : GRID;
  const out = [];
  for (let r = 0; r < f.rows; r++) {
    for (let c = 0; c < f.cols; c++) {
      out.push({
        x: f.x + (r - (f.rows - 1) / 2) * sp,
        y: f.y + (c - (f.cols - 1) / 2) * sp,
      });
    }
  }
  return out;
}

export function enemyCount(level) {
  return level.enemy.reduce((n, f) => n + f.cols * f.rows, 0);
}
