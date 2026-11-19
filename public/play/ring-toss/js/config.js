// 夜市套圈圈 — 所有可調數值集中在這裡，方便測試後調整。
// 第七版：一條長場地（每層 3m、統一高度平台）+ 布幕分幕 + 望遠鏡 + 永久存檔 + 撲滿。

const cols = (from, to, step) => {
  const out = [];
  for (let x = from; x <= to + 1e-6; x += step) out.push(Math.round(x * 100) / 100);
  return out;
};

// ── 場地（玩家站在 z=0 的繩子後面，往 -z 方向丟）──
// 第 L 層：前緣 z = z0 - depth*(L-1)，後緣 z = z0 - depth*L
export const LAYER = {
  z0: -1.0,
  depth: 3.0,
  perAct: 5,
  platformH: 0.4, // 所有層統一高度
  rowOffsets: [0.6, 1.5, 2.4], // 每層 3 排，距離該層前緣
  xs: cols(-3.6, 3.6, 0.9), // 9 欄，間距 0.9m
};
export const layerFront = (L) => LAYER.z0 - LAYER.depth * (L - 1);
export const layerBack = (L) => LAYER.z0 - LAYER.depth * L;

export const WALL = { x: 4.5, height: 1.6, bounce: 0.7 };
// 玩家沿著繩子左右走
export const WALK = { speed: 2.8, autoSpeed: 4.0, maxX: 3.9 };
export const CURTAIN = { height: 5.4 };

// 幕。need = 套中「目前揭露的最後一層」幾次後拉開下一幕的布幕
export const ACTS = [
  { name: '第一幕', title: '攤位前段', need: 3 },
  { name: '第二幕', title: '老闆的倉庫', need: 4 },
  { name: '第三幕', title: '施工中', need: 5, wip: true },
];
export const PLAYABLE_ACTS = 2; // 第一版做到第二幕（10 層）

// 射程以「層」計：基礎第 3 層；汽水 +1 層；每個加大杯讓汽水再 +1 層；健身手環（永久）+1 層
export const REACH = { base: 3, soda: 1, perBigcup: 1, perBand: 1 };

export const THROW = {
  originX: 0,
  originY: 1.3,
  originZ: 0.2,
  angleDeg: 40,
  gravity: 9.8,
  // 沒設焦點：拉弓 0~100% 對應深度（左右用角度瞄準）
  pullMin: 1.3, // 平台最前緣
  pullMax: 17,
  pullCurve: 1.6, // >1：近距離拉得細、遠距離拉得粗（最前排約要拉 12%）
  fireMinPx: 12, // 拖曳超過這麼多像素才算投出
  maxYawDeg: 15, // 出手角度限制：要丟哪就先走過去
  // 有焦點：拉到一半 = 焦點；上下 ±focusDepth、左右 ±focusX 微調
  focusDepth: 3,
  focusX: 1.5,
  maxDragPx: 260,
  // 手震（σ，公尺）= base + perM × 深度
  jitterBase: 0.015,
  jitterPerM: 0.0045,
  jitterLatBase: 0.01,
  jitterLatPerM: 0.0034,
  previewFrac: 0.3,
  // 瞄準超過這個深度（第 3 層後緣）就開子母畫面、投出後跟拍
  deepFrom: 10.2,
  flightTimeout: 6,
};

export const RING = {
  innerRadius: 0.2,
  tube: 0.022,
  restitution: 0.45,
  friction: 3.2,
};

export const SCOPE = {
  zoom: [4, 5, 6.5, 8], // 依撲滿升級等級
};

export const ECON = {
  startMoney: 120,
  ringPrice: 10,
  minRings: 3,
  maxRings: 25,
  defaultRings: 10,
};

// 撲滿升級（跑完一趟，剩下的錢存進撲滿）
export const BANK = [
  { id: 'start', name: '起始零用錢', icon: '💵', desc: '每次逛夜市多帶 $30', max: 3, cost: [80, 160, 240] },
  { id: 'price', name: '跟老闆裝熟', icon: '🤝', desc: '每個圈便宜 $1', max: 3, cost: [120, 240, 360] },
  { id: 'steady', name: '深蹲練下盤', icon: '🦵', desc: '手震 −15%', max: 3, cost: [100, 200, 300] },
  { id: 'scope', name: '望遠鏡升級', icon: '🔭', desc: '倍率更高，遠方物品看得更清楚', max: 3, cost: [60, 140, 220] },
];

// 消耗品（①）：效果以「投數」計
export const CONSUMABLES = {
  soda: { name: '彈珠汽水', throws: 3, desc: '接下來 3 投力氣多 1 層', side: '效果結束後的下一投會打嗝手抖', color: '#5fd3ff' },
  sausage: { name: '大腸包小腸', throws: 2, desc: '接下來 2 投圈變大 25%', side: '圈油油的，落地會多滑', color: '#ff8a5c' },
  tofu: { name: '臭豆腐', throws: 2, desc: '接下來 2 投老闆摀鼻子，風扇和擺槌停止', side: '效果結束後老闆把風扇開更大', color: '#9be36b' },
  boba: { name: '珍珠奶茶', throws: 1, desc: '下一投分裂成 3 個圈', side: '分裂的圈會亂飄', color: '#d8a26b' },
  papaya: { name: '木瓜牛奶', throws: 3, desc: '接下來 3 投圈變重，擦邊也會吞進去', side: '效果結束後肚子脹，下一投力氣少 1 層', color: '#ffb36b' },
  herbal: { name: '青草茶', throws: 3, desc: '接下來 3 投前後手抖 −60%（落點範圍變短）', side: '效果結束後冰到頭痛，下一投手抖', color: '#7bc96f' },
  melon: { name: '冬瓜茶', throws: 3, desc: '接下來 3 投左右手抖 −60%（落點範圍變窄）', side: '效果結束後甜到頭暈，下一投看不到落點範圍', color: '#d9a066' },
  aiyu: { name: '檸檬愛玉', throws: 2, desc: '接下來 2 投圈黏黏的，落地不彈不滑', side: '效果結束後酸到瞇眼，下一投手抖', color: '#f4e04d' },
  energy: { name: '提神飲料', throws: 1, desc: '下一投力氣 +2 層', side: '效果結束後心悸，下一投手抖得很厲害', color: '#ff5a5a' },
};
export const BUFF = {
  sausageRadius: 0.25,
  burpJitter: 5,
  bobaSpread: 0.35, // 分裂圈左右間距（公尺）
  tofuWindAfter: 0.4,
  papayaSlack: 0.03, // 木瓜牛奶：判定多吃幾公分
  herbalJitter: 0.4, // 青草茶：前後手抖倍率
  melonJitter: 0.4, // 冬瓜茶：左右手抖倍率
  aiyuRest: 0.08, // 檸檬愛玉：落地反彈
  aiyuFriction: 4, // 檸檬愛玉：摩擦倍率
  energyLayers: 2, // 提神飲料：力氣 +2 層
};
// 副作用（效果結束後的「下一投」）
export const PENALTIES = {
  soda: { name: '打嗝中', desc: '下一投手會抖！', jitter: 5 },
  papaya: { name: '肚子脹', desc: '下一投力氣少 1 層', reach: 1 },
  herbal: { name: '頭好痛', desc: '冰到頭痛，下一投手抖', jitter: 2.5 },
  melon: { name: '甜到頭暈', desc: '下一投看不到落點範圍', noPreview: true },
  aiyu: { name: '酸到瞇眼', desc: '下一投手抖', jitter: 2 },
  energy: { name: '心悸', desc: '下一投手抖得很厲害', jitter: 4 },
};

// kind: normal 換錢 / consumable 消耗品 / souvenir 紀念品 / obstacle 擋路（套不進去）
export const PRIZES = {
  // 第一幕：攤位
  duck: { name: '小黃鴨', kind: 'normal', model: 'duck', radius: 0.09, value: 10 },
  dice: { name: '大骰子', kind: 'normal', model: 'dice', radius: 0.085, value: 8 },
  figure: { name: '迷你公仔', kind: 'normal', model: 'figure', radius: 0.08, value: 12 },
  minipig: { name: '陶瓷小豬', kind: 'normal', model: 'pig', radius: 0.1, value: 15 },
  candy: { name: '糖果罐', kind: 'normal', model: 'candy', radius: 0.1, value: 12 },
  keychain: { name: '鑰匙圈', kind: 'normal', model: 'keychain', radius: 0.07, value: 6 },
  pudding: { name: '雞蛋布丁', kind: 'normal', model: 'pudding', radius: 0.085, value: 8 },
  yogurt: { name: '乳酸飲料', kind: 'normal', model: 'yogurt', radius: 0.065, value: 5 },
  bank: { name: '小豬撲滿', kind: 'normal', model: 'pig', radius: 0.12, value: 35 },
  clock: { name: '吵死人鬧鐘', kind: 'normal', model: 'clock', radius: 0.115, value: 40 },
  thermos: { name: '阿嬤的保溫瓶', kind: 'normal', model: 'thermos', radius: 0.09, value: 30 },
  cards: { name: '撲克牌', kind: 'normal', model: 'cards', radius: 0.11, value: 25 },
  perfume: { name: '來路不明的香水', kind: 'normal', model: 'perfume', radius: 0.1, value: 45 },
  toast: { name: '一整條吐司', kind: 'normal', model: 'toast', radius: 0.12, value: 30 },
  cooker: { name: '萬能電鍋', kind: 'normal', model: 'cooker', radius: 0.135, value: 120 },
  bear: { name: '巨型熊熊', kind: 'normal', model: 'bear', radius: 0.14, value: 150 },
  rccar: { name: '盒裝超跑', kind: 'normal', model: 'rccar', radius: 0.13, value: 100 },
  noodles: { name: '一整箱泡麵', kind: 'normal', model: 'noodles', radius: 0.135, value: 90 },
  tablet: { name: '平板（其實是砧板）', kind: 'normal', model: 'tablet', radius: 0.13, value: 110 },
  stock: { name: '台G電股票 100 股', kind: 'normal', model: 'stock', radius: 0.14, value: 300, note: '老闆手寫的。到底能不能兌現，老闆說「看心情」。' },
  // 第二幕：倉庫
  tissue: { name: '整串衛生紙', kind: 'normal', model: 'tissue', radius: 0.11, value: 40 },
  wnoodles: { name: '過期泡麵（一箱）', kind: 'normal', model: 'noodles', radius: 0.13, value: 60, note: '過期三天而已，老闆說還能吃。' },
  wclock: { name: '一箱鬧鐘（全部同時響）', kind: 'normal', model: 'clock', radius: 0.11, value: 70 },
  wbear: { name: '受潮的熊熊', kind: 'normal', model: 'bear', radius: 0.135, value: 90 },
  wtablet: { name: '一疊砧板', kind: 'normal', model: 'tablet', radius: 0.125, value: 120 },
  wrccar: { name: '超跑（只有盒子）', kind: 'normal', model: 'rccar', radius: 0.125, value: 110 },
  wcooker: { name: '業務用電鍋', kind: 'normal', model: 'cooker', radius: 0.13, value: 160 },
  wbank: { name: '老闆的私房錢撲滿', kind: 'normal', model: 'pig', radius: 0.12, value: 200, note: '搖起來沙沙響，應該是硬幣吧。' },
  goldbar: { name: '金條（巧克力）', kind: 'normal', model: 'goldbar', radius: 0.12, value: 400, note: '包裝紙是真的金色。' },
  crate: { name: '紙箱', kind: 'obstacle', model: 'crate', radius: 0.29, value: 0, note: '倉庫的紙箱，擋路用的。太大了套不進去。' },
  // 特殊
  soda: { name: '彈珠汽水', kind: 'consumable', effect: 'soda', model: 'soda', radius: 0.07, value: 0 },
  sausage: { name: '大腸包小腸', kind: 'consumable', effect: 'sausage', model: 'sausage', radius: 0.1, value: 0 },
  tofu: { name: '臭豆腐', kind: 'consumable', effect: 'tofu', model: 'tofu', radius: 0.11, value: 0 },
  boba: { name: '珍珠奶茶', kind: 'consumable', effect: 'boba', model: 'boba', radius: 0.09, value: 0 },
  papaya: { name: '木瓜牛奶', kind: 'consumable', effect: 'papaya', model: 'cup', variant: '#ffa65c', radius: 0.085, value: 0 },
  herbal: { name: '青草茶', kind: 'consumable', effect: 'herbal', model: 'cup', variant: '#3b5a22', radius: 0.085, value: 0 },
  melon: { name: '冬瓜茶', kind: 'consumable', effect: 'melon', model: 'cup', variant: '#a8662a', radius: 0.085, value: 0 },
  aiyu: { name: '檸檬愛玉', kind: 'consumable', effect: 'aiyu', model: 'cup', variant: '#f2e15a', radius: 0.085, value: 0 },
  energy: { name: '提神飲料', kind: 'consumable', effect: 'energy', model: 'drinkbottle', variant: '#5a2a10', radius: 0.065, value: 0, note: '瓶子長得很像某個牌子，但仔細看是「蠻力」。' },
  souvenir: { name: '紀念品', kind: 'souvenir', model: 'souvenir', radius: 0.13, value: 0 },
};

// 每層的內容。pool 一般獎品權重；specials 固定放的特殊物品；item 放 ② 紀念品；stat 放 ③ 紀念品；crates 紙箱數
const ACT1_CHEAP = { duck: 3, dice: 3, figure: 3, keychain: 2, pudding: 3, yogurt: 3 };
export const LAYERS = [
  // 第一幕
  { fill: 0.75, pool: ACT1_CHEAP, specials: { soda: 3, sausage: 1, herbal: 1 } },
  { fill: 0.75, pool: { minipig: 2, candy: 2, figure: 2, pudding: 2, cards: 2, thermos: 2 }, specials: { tofu: 1, papaya: 1, melon: 1 } },
  { fill: 0.75, pool: { bank: 3, clock: 2, thermos: 3, cards: 3, perfume: 2, toast: 2 }, specials: { boba: 1, soda: 1, aiyu: 1 } },
  { fill: 0.7, pool: { clock: 2, perfume: 2, toast: 2, noodles: 2, rccar: 2 }, specials: { soda: 1, energy: 1 }, item: true },
  { fill: 0.7, pool: { cooker: 3, bear: 2, rccar: 3, noodles: 3, tablet: 2 }, specials: { stock: 1 }, stat: true },
  // 第二幕
  { fill: 0.65, pool: { tissue: 3, wnoodles: 3, wclock: 2 }, specials: { soda: 2, sausage: 1, tofu: 1, herbal: 1, papaya: 1 }, crates: 3 },
  { fill: 0.65, pool: { tissue: 2, wnoodles: 2, wclock: 2, wbear: 2 }, crates: 3 },
  { fill: 0.65, pool: { wclock: 2, wbear: 3, wtablet: 2, wrccar: 2 }, specials: { boba: 1, soda: 1, aiyu: 1, energy: 1 }, crates: 3 },
  { fill: 0.6, pool: { wbear: 2, wtablet: 2, wrccar: 2, wcooker: 2 }, specials: { soda: 1, melon: 1, energy: 1 }, item: true, crates: 2 },
  { fill: 0.6, pool: { wcooker: 3, wtablet: 2, wrccar: 2, wbank: 1 }, specials: { goldbar: 1 }, stat: true, crates: 2 },
];

// 每輪（夜市時間）：只影響老闆心情與風扇強度；場地每輪重新補貨
export const ROUNDS = [
  { time: '18:00', boss: 'sleep', fan: 1, intro: '老闆在旁邊打呼……前面三層隨便你套。' },
  { time: '19:00', boss: 'awake', fan: 1, intro: '想丟更遠？先套一瓶彈珠汽水來喝。' },
  { time: '20:00', boss: 'awake', fan: 1, intro: '按住右鍵或空白鍵，用望遠鏡看看後面有什麼。' },
  { time: '21:00', boss: 'awake', fan: 2, intro: '老闆把後段的風扇開大了。' },
  { time: '22:00', boss: 'awake', fan: 2, intro: '夜深了，老闆開始打哈欠。' },
  { time: '23:00', boss: 'shades', fan: 3, intro: '老闆戴上墨鏡，放起電音。最後一輪！' },
];

// 電風扇：只在第一幕第 4~5 層上方吹（z 範圍）
export const FAN = {
  zoneFront: layerFront(4),
  zoneBack: layerBack(5),
  strength: [0, 0.45, 0.8, 1.2], // 橫向風加速度（m/s²）
  scale: [0, 1.0, 1.4, 2.0],
  names: ['', '小桌扇', '工業大風扇', '直升機螺旋槳'],
};

// 擺槌：第二幕第 7 層上方
export const PENDULUM = {
  pivot: { x: 0, y: 6.6, z: (layerFront(7) + layerBack(7)) / 2 },
  length: 3.0,
  amplitudeDeg: 50,
  period: 2.4,
  bobRadius: 0.42,
  kind: 1, // 1 豬腳 / 2 鹹魚
};

// ② 強化道具的紀念品（只在這一趟有效）
export const SOUVENIRS_ITEM = [
  { id: 'bigcup', name: '加大杯', icon: '🧋', desc: '彈珠汽水的力氣再 +1 層；其他消耗品效果 +25%（可疊加）', stack: true },
  { id: 'contract', name: '汽水贊助合約', icon: '📜', desc: '所有消耗品效果 +1 投（可疊加）', stack: true },
  { id: 'antacid', name: '胃藥', icon: '💊', desc: '消除消耗品的副作用' },
  { id: 'sample', name: '試吃券', icon: '🎟️', desc: '每輪最前面多 1 瓶彈珠汽水（可疊加）', stack: true },
  { id: 'member', name: '攤販聯盟會員卡', icon: '💳', desc: '每輪最前面多 1 個隨機消耗品（可疊加）', stack: true },
  { id: 'togo', name: '外帶杯', icon: '🥤', desc: '效果期間再吃同種，投數疊加而非重置' },
];
// ③ 永久紀念品（存檔）。capPerAct：每一幕的那層最多拿幾個
export const SOUVENIRS_STAT = [
  { id: 'band', name: '健身手環', icon: '💪', desc: '永久：力氣 +1 層（起點往前推）', capPerAct: 2 },
  { id: 'hoop', name: '金色呼拉圈', icon: '⭕', desc: '永久：圈圈內徑 +6%', capPerAct: 1 },
];
export const COMBOS = [
  { ids: ['togo', 'bigcup'], name: '外帶加大杯', desc: '汽水效果結束時不打嗝，改成再送 1 投' },
];

export const BOSS_LINES = {
  sleep: ['Zzz……', 'Zzz……錢……', '呼嚕……'],
  wake: ['蛤？有客人喔？', '……誰把我吵醒的'],
  roundStart: ['一圈十塊，不二價！', '套不中不退錢喔～', '來來來，套到就是你的！'],
  catchSmall: ['那個很便宜啦', '好啦好啦給你', '運氣不錯嘛'],
  catchBig: ['欸！那個很貴欸！', '我的電鍋！！', '你是職業的喔？'],
  catchStock: ['那張股票是我手寫的你也要？', '兌不兌現看我心情喔'],
  catchSouvenir: ['那個不是要給客人的啦！', '我的寶貝……'],
  catchPerm: ['那是我的健身手環！', '你拿走就不會還我了對吧'],
  miss: ['差一點點～（偷笑）', '噗', '再來一圈嘛', '圈圈很難的啦'],
  rim: ['噹～', '這是物理，不是我', '彈得真漂亮'],
  wall: ['撞牆也算技術喔？', '我的牆！'],
  short: ['力氣太小了吧？', '後面要用力一點喔～（偷笑）', '要不要先喝個汽水？'],
  curtain: ['布幕後面？沒、沒有東西啦', '不要一直套那排！'],
  soda: ['喝那麼快小心打嗝', '那是給你喝的嗎？算了'],
  burp: ['……你很沒禮貌', '我聞到了', '整條街都聽到了'],
  tofu: ['好臭！！', '誰在我攤位吃臭豆腐！'],
  sausage: ['你在吃我的大腸包小腸嗎', '圈圈怎麼變香腸了'],
  boba: ['珍珠不要亂吐！', '一個圈變三個？這不合規定吧'],
  drink: ['那杯是我的飲料！', '你喝的是我的下午茶', '喝完杯子要回收喔'],
  energy: ['你喝那個會不會太拚', '眼睛怎麼在發光'],
  pendulum: ['豬腳Q彈吧？', '啵～', '那是我的晚餐'],
};
export const AUNT_LINES = {
  intro: ['你是誰？這裡是倉庫喔', '老闆！有客人跑進倉庫了！'],
  catch: ['那是倉庫的貨欸！', '阿姨要記帳了喔', '唉唷，被你搬走了'],
  catchBig: ['那個不能拿啦！！', '老闆會罵我的！'],
  miss: ['唉唷差一點', '阿姨幫你加油', '紙箱擋到了齁'],
};

export const TITLES = [
  { min: 900, title: '夜市公敵', desc: '老闆已經把你的照片貼在攤位上了。' },
  { min: 600, title: '老闆的噩夢', desc: '老闆今晚會夢到你。' },
  { min: 350, title: '套圈圈好手', desc: '老闆勉強承認你有一套。' },
  { min: 0, title: '普通的夜市路人', desc: '至少你有吃到東西。' },
];
