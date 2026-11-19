// 以寡擊眾：所有可調數值集中在這裡（見 Doc/Discussion_Outnumbered_Tactics_1119.md 第 5 節）

// 兵力規模：雙方人數 ×SCALE，戰場大小不變，單兵縮小、排得更密。
// 網址 ?scale=1～10 可切換（無頭測試用環境變數 SCALE）；預設 2。
const urlScale = Number(globalThis.location ? new URLSearchParams(globalThis.location.search).get('scale') : NaN);
const envScale = Number(globalThis.process?.env?.SCALE);
export const SCALE = [urlScale, envScale].find((v) => v >= 1 && v <= 10) || 2;
export const LK = 1 / Math.sqrt(SCALE); // 單兵尺寸與間距的縮放

export const W = 960;
export const H = 600;
export const GRID = 8 * LK; // 佈陣網格（密度固定）

export const T = { PLAIN: 0, RIVER: 1, FORD: 2, FOREST: 3, MARSH: 4, CLIFF: 5 };

export const TERRAIN = [
  { name: '平原', speed: 1, cavSpeed: 1, dmgTaken: 1 },
  { name: '河流', speed: 0.3, cavSpeed: 0.3, dmgTaken: 1.3, noCharge: true },
  { name: '渡口', speed: 0.75, cavSpeed: 0.75, dmgTaken: 1 },
  { name: '森林', speed: 0.85, cavSpeed: 0.5, dmgTaken: 1, hide: true, arrowMiss: 0.5 },
  { name: '沼澤', speed: 0.35, cavSpeed: 0.35, dmgTaken: 1.15, noCharge: true },
  { name: '山壁', speed: 1, cavSpeed: 1, dmgTaken: 1, block: true }, // 不可通行，士兵沿壁滑動
];

export const HILL = {
  uphill: 0.7,         // 上坡速度倍率（坡度越陡越接近此值）
  downCavCap: 1.3,     // 騎兵下坡衝鋒速度上限倍率
  downImpact: 1.35,    // 下坡衝擊傷害倍率
  archerRange: 0.4,    // 弓兵在山頂射程加成
  highGround: 1.15,    // 近戰時居高臨下的傷害倍率
};

export const UNITS = {
  inf:    { name: '步兵', cost: 1, hp: 10, dmg: 2.0, cd: 1.0, speed: 30, steer: 6, mass: 1.0, r: 3.2 * LK, turn: 4 },
  spear:  { name: '槍兵', cost: 1, hp: 11, dmg: 1.8, cd: 1.1, speed: 25, steer: 6, mass: 1.4, r: 3.2 * LK, turn: 1.2 },
  archer: { name: '弓兵', cost: 1, hp: 6, dmg: 0.8, cd: 1.2, speed: 30, steer: 6, mass: 0.9, r: 3.0 * LK, turn: 4,
            range: 200, fireCd: 2.6, arrowDmg: 2.6, arrowSpeed: 230 },
  cav:    { name: '騎兵', cost: 2, hp: 18, dmg: 2.6, cd: 0.9, speed: 82, steer: 1.4, mass: 3.0, r: 4.2 * LK, turn: 5,
            vsArcher: 1.5 },
};

export const CHARGE = {
  minSpeed: 38,       // 相對接近速度超過此值才算衝擊
  baseDmg: 2,
  speedDmg: 0.07,     // 每單位速度額外傷害
  knock: 1.1,         // 擊退力道
  stun: 0.6,          // 被撞後失衡秒數
  keep: 0.72,         // 每撞一人騎兵保留的速度比例
  morale: 55,         // 每次衝擊的士氣打擊（除以被撞部隊初始人數，大部隊較耐撞）
  flankMorale: 1.7,   // 從側後方撞上時士氣打擊倍率
  flankDmg: 1.3,      // 從側後方撞上時傷害倍率
  steadyFront: 0.5,   // 正面撞上穩住陣腳（面向騎兵、未失衡）的步兵：傷害與擊退倍率
  steadyKeep: 0.5,    // 撞上穩住陣腳的正面時騎兵保留的速度
  braceArc: Math.cos(Math.PI / 3), // 槍兵正面 ±60°
  braceDmg: 7,
  braceSpeedDmg: 0.12,
  braceKeep: 0.08,
  braceMorale: 1.0,
  bogged: 0.35,       // 騎兵陷入接戰後的速度上限倍率（衝勢用完就無法在人群中重新加速）
  bogTime: 0.6,
  rallyAfter: 1.2,    // 騎兵陷在人群中、速度低於門檻超過此秒數，就脫離重整
  rallyTime: 1.4,     // 脫離後往回拉開的秒數，之後再次衝鋒
};

export const STAKE = { cost: 1, r: 3.5 * LK, cavMinSpeed: 22, dmg: 2, speedDmg: 0.12, slow: 0.4 };

export const MORALE = {
  start: 100,
  enemyStart: 65,    // 敵軍多為徵召兵：人多但士氣低，以寡擊眾的關鍵在打崩它
  perDeath: 170,     // 除以部隊初始人數：損失約六成會崩潰
  flankHit: 0.5,
  rearHit: 1.2,
  arrowHit: 0.5,
  recover: 3,        // 脫離交戰後每秒回復
  calmTime: 2.5,
  cascadeR: 150,
  cascade: 16,
  breakFrac: 0.15,   // 人數低於此比例直接潰散
  squadSize: 30,     // 敵方方陣切分成部隊的目標人數
  minSize: 30,       // 士氣計算時部隊人數下限（小部隊不至於一碰就崩）
  holdFront: 0.75,   // 原地堅守的部隊正面挨打時的傷害倍率（站穩陣形）
};

export const BATTLE = {
  dt: 1 / 60,
  timeLimit: 150,
  winFrac: 0.15,
  waitTrigger: 160,
  holdLeash: 46,
  engageR: 60,
  hideR: 60,
};

export const BRUSH = [8, 18, 30, 60]; // 1× 時的半徑；實際半徑 × LK，一筆塗到的人數不隨規模改變

export const COLORS = {
  0: { inf: '#6aa8ff', spear: '#8fe3ff', archer: '#c6b4ff', cav: '#2f5fff' },
  1: { inf: '#e8573f', spear: '#ff9b62', archer: '#ffc77d', cav: '#a3121f' },
  stake: '#e6d3a3',
};
