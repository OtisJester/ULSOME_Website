// 程序化低多邊形模型：攤位、獎品、老闆、電風扇、擺槌
import * as THREE from 'three';
import { LAYER, WALL, CURTAIN, PENDULUM, layerFront, layerBack } from './config.js';

const lerp = (a, b, t) => a + (b - a) * t;

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...extra });
const glow = (color, intensity = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) });

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function lathe(points, mat, segments = 20) {
  return new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments), mat);
}

// ───────────────────────── 場景：一條長場地（統一高度平台 + 左右牆 + 燈籠層號）─────────────────────────

const FONT = '"Noto Sans TC", "Microsoft JhengHei", sans-serif';

export function buildCorridor(scene, totalLayers) {
  const g = new THREE.Group();
  const PH = LAYER.platformH;
  const zEnd = layerBack(totalLayers);
  const W = WALL.x * 2;

  // 外圍地面
  const ground = mesh(new THREE.PlaneGeometry(80, 120), std(0x15120f, { roughness: 1 }), 0, -0.002, -30);
  ground.rotation.x = -Math.PI / 2;
  g.add(ground);

  // 平台：每層一塊，頂面是帆布（第一幕紅藍格、第二幕水泥灰）
  const tarp = (base, stripe) => {
    const t = canvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? stripe : 'rgba(255,255,255,0.10)';
        ctx.fillRect((i * w) / 8, 0, w / 16, h);
        ctx.fillRect(0, (i * h) / 8, w, h / 16);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 1.5);
    return t;
  };
  const topA = std(0xffffff, { map: tarp('#2f4f9a', 'rgba(220,60,60,0.55)'), roughness: 0.9 });
  const topB = std(0xffffff, { map: tarp('#5d5a55', 'rgba(255,200,80,0.35)'), roughness: 0.95 });
  const sideA = std(0x8a5a32, { roughness: 0.8 });
  const sideB = std(0xa8703f, { roughness: 0.8 });
  for (let L = 1; L <= totalLayers; L++) {
    const zf = layerFront(L);
    const act2 = L > LAYER.perAct;
    const side = L % 2 ? sideA : sideB;
    const top = act2 ? topB : topA;
    const box = new THREE.Mesh(new THREE.BoxGeometry(W, PH, LAYER.depth - 0.02), [side, side, top, side, side, side]);
    box.position.set(0, PH / 2, zf - LAYER.depth / 2);
    g.add(box);
    // 層與層之間的細縫（視覺上分層）
    g.add(mesh(new THREE.BoxGeometry(W, 0.012, 0.05), std(0x1a120c), 0, PH + 0.002, zf - 0.01));
  }

  // 左右牆（紅白條紋）
  const stripe = canvasTexture(256, 64, (ctx, w, h) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#f3efe6' : '#c4161c';
      ctx.fillRect((i * w) / 8, 0, w / 8, h);
    }
  });
  stripe.wrapS = THREE.RepeatWrapping;
  const wallLen = 0.3 - zEnd + 1.5;
  stripe.repeat.set(wallLen / 1.2, 1);
  const wallMat = std(0xffffff, { map: stripe, roughness: 0.7 });
  const railMat = std(0xd8b25a, { metalness: 0.5, roughness: 0.4 });
  for (const s of [-1, 1]) {
    const wall = mesh(new THREE.BoxGeometry(0.1, WALL.height, wallLen), wallMat, s * (WALL.x + 0.05), WALL.height / 2, 0.3 - wallLen / 2);
    g.add(wall);
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.06, wallLen), railMat, s * (WALL.x + 0.05), WALL.height + 0.03, 0.3 - wallLen / 2));
  }

  // 繩子（投擲線）
  for (const x of [-WALL.x, WALL.x]) g.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 8), std(0x777777, { metalness: 0.5 }), x, 0.45, 0.05));
  const rope = mesh(new THREE.CylinderGeometry(0.015, 0.015, W, 6), std(0xd02020), 0, 0.82, 0.05);
  rope.rotation.z = Math.PI / 2;
  g.add(rope);

  // 燈桿 + 燈泡串（沿著兩側牆）
  const poleMat = std(0x666a70, { metalness: 0.6, roughness: 0.4 });
  const PX = WALL.x + 0.25;
  const bulbGeo = new THREE.SphereGeometry(0.07, 10, 8);
  const bulbColors = [0xffd27a, 0xff7a6b, 0x7ad0ff, 0xb8ff7a, 0xffb0f0];
  const poleZs = [];
  for (let z = -0.6; z >= zEnd - 0.1; z -= 4.5) poleZs.push(z);
  for (const z of poleZs) {
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.6, 8), poleMat, s * PX, 2.3, z));
      g.add(mesh(new THREE.SphereGeometry(0.13, 12, 10), glow(0xfff1c8, 6), s * (PX - 0.1), 4.55, z));
    }
  }
  const wire = (ax, az, bx, bz, n, sag) => {
    for (let i = 1; i < n; i++) {
      const t = i / n;
      g.add(mesh(bulbGeo, glow(bulbColors[i % bulbColors.length], 4), lerp(ax, bx, t), 4.45 - Math.sin(t * Math.PI) * sag, lerp(az, bz, t)));
    }
  };
  for (const z of poleZs) wire(-PX, z, PX, z, 16, 0.35);
  for (let i = 0; i + 1 < poleZs.length; i++) {
    wire(-PX, poleZs[i], -PX, poleZs[i + 1], 8, 0.2);
    wire(PX, poleZs[i], PX, poleZs[i + 1], 8, 0.2);
  }

  // 燈籠層號（唯一顯示層數的地方）
  for (let L = 1; L <= totalLayers; L++) {
    const z = (layerFront(L) + layerBack(L)) / 2;
    for (const s of [-1, 1]) g.add(buildLantern(L, s * (WALL.x + 0.1), WALL.height + 0.4, z));
  }

  scene.add(g);
  return g;
}

const lanternGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.27, 16, 1, true);
const lanternCapGeo = new THREE.CylinderGeometry(0.09, 0.105, 0.05, 12);
function buildLantern(n, x, y, z) {
  const g = new THREE.Group();
  const tex = canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d4231c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `bold 84px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const cx of [w * 0.25, w * 0.75]) ctx.fillText(String(n), cx, h / 2 + 4);
  });
  const body = new THREE.Mesh(lanternGeo, new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.6, 1.4, 1.3), side: THREE.DoubleSide }));
  g.add(body);
  const cap = std(0x2a1a10);
  g.add(mesh(lanternCapGeo, cap, 0, 0.16, 0));
  g.add(mesh(lanternCapGeo, cap, 0, -0.16, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), std(0x333333), 0, 0.33, 0));
  g.position.set(x, y, z);
  return g;
}

// ── 布幕：每一幕結尾一面，套中最後一層 X 次後拉開 ──
export function buildCurtain() {
  const g = new THREE.Group();
  const W = WALL.x * 2 + 0.6;
  const H = CURTAIN.height;
  const geo = new THREE.PlaneGeometry(W, H, 90, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 9) * 0.07);
  geo.computeVertexNormals();
  const cloth = new THREE.Group();
  cloth.add(mesh(geo, std(0x9e0f1e, { roughness: 0.75, side: THREE.DoubleSide }), 0, -H / 2, 0));
  // 剪影（布幕下緣透出的問號箱子）
  const tease = canvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(30,0,6,0.55)';
    for (let i = 0; i < 6; i++) {
      const x = 30 + i * 82;
      const bh = 40 + ((i * 37) % 50);
      ctx.fillRect(x, h - bh, 56, bh);
    }
    ctx.fillStyle = 'rgba(255,220,160,0.5)';
    ctx.font = `bold 40px ${FONT}`;
    for (let i = 0; i < 6; i++) ctx.fillText('?', 46 + i * 82, h - 14);
  });
  cloth.add(mesh(new THREE.PlaneGeometry(W * 0.9, 0.9), new THREE.MeshBasicMaterial({ map: tease, transparent: true, depthWrite: false }), 0, -H + 0.5, 0.09));
  cloth.position.y = H;
  g.add(cloth);
  // 上方金色帷幔
  g.add(mesh(new THREE.BoxGeometry(W + 0.2, 0.5, 0.18), std(0xc8952a, { metalness: 0.5, roughness: 0.4 }), 0, H + 0.2, 0.05));
  for (let i = 0; i < 14; i++) g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), glow(0xffe08a, 3), -W / 2 + 0.25 + (i * (W - 0.5)) / 13, H - 0.08, 0.15));

  // 進度招牌（掛在布幕上）
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 200;
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = mesh(new THREE.PlaneGeometry(2.0, 0.78), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }), 0, -H + 2.2, 0.12);
  cloth.add(sign);
  const setSign = (have, need, label) => {
    const ctx = signCanvas.getContext('2d');
    const w = signCanvas.width;
    const h = signCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,214,90,0.95)';
    ctx.beginPath();
    ctx.roundRect(6, 6, w - 12, h - 12, 24);
    ctx.fill();
    ctx.fillStyle = '#7a0d12';
    ctx.textAlign = 'center';
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText(label, w / 2, 62);
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText(Array.from({ length: need }, (_, i) => (i < have ? '★' : '☆')).join(' '), w / 2, 148);
    signTex.needsUpdate = true;
  };
  g.userData = { cloth, sign, setSign, raise: -1 };
  return g;
}

// ── 第三幕施工中的看板 ──
export function buildWipBoard() {
  const g = new THREE.Group();
  const tex = canvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ffd400';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111';
    for (let i = -4; i < 20; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 80, 0);
      ctx.lineTo(i * 80 + 40, 0);
      ctx.lineTo(i * 80 + 40 - 60, 60);
      ctx.lineTo(i * 80 - 60, 60);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.font = `bold 150px ${FONT}`;
    ctx.fillText('第三幕 施工中', w / 2, 260);
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText('老闆還在搬貨，請下次再來', w / 2, 380);
    ctx.font = `48px ${FONT}`;
    ctx.fillText('🚧🚧🚧', w / 2, 460);
  });
  g.add(mesh(new THREE.BoxGeometry(WALL.x * 2, 3.2, 0.12), std(0xffffff, { map: tex }), 0, 1.6, 0));
  return g;
}


// ───────────────────────── 獎品 ─────────────────────────

const builders = {
  duck() {
    const g = new THREE.Group();
    const yellow = std(0xffd83a);
    const body = mesh(new THREE.SphereGeometry(0.18, 16, 12), yellow, 0, 0.14, 0);
    body.scale.set(1, 0.8, 1.05);
    g.add(body);
    g.add(mesh(new THREE.SphereGeometry(0.1, 14, 10), yellow, 0, 0.29, 0.07));
    const beak = mesh(new THREE.ConeGeometry(0.04, 0.08, 8), std(0xff8a1c), 0, 0.28, 0.18);
    beak.rotation.x = Math.PI / 2;
    g.add(beak);
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.016, 6, 6), std(0x111111), s * 0.045, 0.31, 0.155));
    return g;
  },
  cube() {
    const cols = [0xff3b30, 0xff9500, 0xffffff, 0xffcc00, 0x34c759, 0x007aff].map((c) => std(c, { roughness: 0.3 }));
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), cols);
    m.position.y = 0.13;
    m.rotation.y = 0.5;
    return m;
  },
  pudding() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 20), std(0xffffff), 0, 0.01, 0));
    g.add(lathe([[0, 0.02], [0.15, 0.02], [0.11, 0.17], [0, 0.17]], std(0xffd56b, { roughness: 0.3 })));
    g.add(lathe([[0, 0.17], [0.11, 0.17], [0.1, 0.2], [0, 0.205]], std(0x6b3412, { roughness: 0.2 })));
    return g;
  },
  pig() {
    const g = new THREE.Group();
    const pink = std(0xff9fb8, { roughness: 0.35 });
    const body = mesh(new THREE.SphereGeometry(0.25, 18, 14), pink, 0, 0.2, 0);
    body.scale.set(1, 0.8, 1);
    g.add(body);
    const snout = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14), pink, 0, 0.22, 0.25);
    snout.rotation.x = Math.PI / 2;
    g.add(snout);
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.ConeGeometry(0.06, 0.1, 6), pink, s * 0.12, 0.38, 0.06));
      g.add(mesh(new THREE.SphereGeometry(0.02, 6, 6), std(0x111111), s * 0.08, 0.3, 0.2));
    }
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.01, 0.02), std(0x222222), 0, 0.36, 0));
    return g;
  },
  clock() {
    const g = new THREE.Group();
    const face = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 24), std(0xe23b3b, { metalness: 0.3, roughness: 0.3 }), 0, 0.23, 0);
    face.rotation.x = Math.PI / 2;
    g.add(face);
    const dial = mesh(new THREE.CircleGeometry(0.16, 24), std(0xffffff), 0, 0.23, 0.071);
    g.add(dial);
    g.add(mesh(new THREE.BoxGeometry(0.012, 0.11, 0.01), std(0x111111), 0, 0.27, 0.078));
    const hand = mesh(new THREE.BoxGeometry(0.08, 0.012, 0.01), std(0x111111), 0.03, 0.23, 0.078);
    g.add(hand);
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xd8d8d8, { metalness: 0.8, roughness: 0.2 }), s * 0.12, 0.38, 0));
      const leg = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 6), std(0x444444), s * 0.1, 0.035, 0);
      g.add(leg);
    }
    return g;
  },
  thermos() {
    const g = new THREE.Group();
    g.add(lathe([[0, 0], [0.15, 0], [0.15, 0.44], [0.12, 0.47], [0, 0.47]], std(0xc8e6e0, { metalness: 0.4, roughness: 0.3 })));
    g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 18), std(0xf06a8f), 0, 0.51, 0));
    // 花紋
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.add(mesh(new THREE.SphereGeometry(0.03, 6, 6), std(0xff6b8a), Math.cos(a) * 0.15, 0.22, Math.sin(a) * 0.15));
    }
    return g;
  },
  cooker() {
    const g = new THREE.Group();
    const body = std(0x9fd8b8, { roughness: 0.35 });
    g.add(mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.3, 28), body, 0, 0.15, 0));
    g.add(mesh(new THREE.SphereGeometry(0.31, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), body, 0, 0.28, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), std(0x333333), 0, 0.46, 0));
    const handle = mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 16, Math.PI), std(0x333333), 0, 0.46, 0);
    g.add(handle);
    const sw = mesh(new THREE.BoxGeometry(0.06, 0.08, 0.04), std(0xff4a3a), 0, 0.08, 0.32);
    g.add(sw);
    return g;
  },
  bear() {
    const g = new THREE.Group();
    const fur = std(0xb57a4a, { roughness: 0.9 });
    const light = std(0xf0d2b0, { roughness: 0.9 });
    const body = mesh(new THREE.SphereGeometry(0.32, 18, 14), fur, 0, 0.27, 0);
    body.scale.set(1, 0.9, 0.95);
    g.add(body);
    g.add(mesh(new THREE.SphereGeometry(0.2, 12, 10), light, 0, 0.25, 0.17));
    g.add(mesh(new THREE.SphereGeometry(0.21, 18, 14), fur, 0, 0.6, 0.02));
    g.add(mesh(new THREE.SphereGeometry(0.09, 12, 10), light, 0, 0.56, 0.18));
    g.add(mesh(new THREE.SphereGeometry(0.03, 8, 8), std(0x111111), 0, 0.59, 0.26));
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), fur, s * 0.16, 0.76, 0));
      g.add(mesh(new THREE.SphereGeometry(0.025, 8, 8), std(0x111111), s * 0.07, 0.65, 0.19));
      g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), fur, s * 0.27, 0.3, 0.1));
    }
    const bow = mesh(new THREE.TorusGeometry(0.06, 0.025, 6, 12), std(0xff3366), 0, 0.43, 0.18);
    g.add(bow);
    return g;
  },
  rccar() {
    const tex = canvasTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#ff2d55';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 54px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('超・跑', w / 2, 64);
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('SUPER FAST!!! 1:64', w / 2, 104);
    });
    const plain = std(0xff2d55);
    const front = std(0xffffff, { map: tex });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.34), [plain, plain, plain, plain, front, front]);
    m.position.y = 0.13;
    return m;
  },
  soda() {
    const g = new THREE.Group();
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x7fd8ff, roughness: 0.05, transmission: 0.6, thickness: 0.05, transparent: true, opacity: 0.85 });
    g.add(lathe([[0, 0], [0.12, 0], [0.13, 0.04], [0.13, 0.24], [0.08, 0.31], [0.055, 0.33], [0.07, 0.38], [0.045, 0.42], [0.045, 0.48], [0, 0.48]], glass, 18));
    g.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), std(0x9ad7ff, { roughness: 0.05 }), 0, 0.35, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), std(0x2b8bd6), 0, 0.49, 0));
    const label = mesh(new THREE.CylinderGeometry(0.133, 0.133, 0.08, 18, 1, true), std(0x2b8bd6), 0, 0.15, 0);
    g.add(label);
    return g;
  },
  sausage() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), std(0xffffff), 0, 0.01, 0));
    const rice = mesh(new THREE.CapsuleGeometry(0.075, 0.2, 6, 10), std(0xf3ede0, { roughness: 0.9 }), 0, 0.09, 0);
    rice.rotation.z = Math.PI / 2;
    g.add(rice);
    const s = mesh(new THREE.CapsuleGeometry(0.045, 0.18, 6, 10), std(0xc8442a, { roughness: 0.4 }), 0, 0.17, 0);
    s.rotation.z = Math.PI / 2;
    g.add(s);
    return g;
  },
  tofu() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 20), std(0xffffff), 0, 0.01, 0));
    const fried = std(0xd99a3a, { roughness: 0.9 });
    [[-0.07, -0.06], [0.07, -0.06], [-0.07, 0.07], [0.07, 0.07]].forEach(([x, z]) => {
      const c = mesh(new THREE.BoxGeometry(0.11, 0.09, 0.11), fried, x, 0.065, z);
      c.rotation.y = Math.random();
      g.add(c);
    });
    g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), std(0xd8f0a0), 0, 0.14, 0));
    // 臭味（綠色泡泡）
    for (let i = 0; i < 3; i++) {
      const b = mesh(new THREE.SphereGeometry(0.03 + i * 0.01, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8cff5a, transparent: true, opacity: 0.5 }), (i - 1) * 0.06, 0.25 + i * 0.07, 0);
      b.name = 'stink';
      g.add(b);
    }
    return g;
  },
  bottle() {
    const g = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: 0xe8b030, metalness: 0.6, roughness: 0.35, emissive: 0x3a2200, emissiveIntensity: 0.4 });
    g.add(lathe([[0, 0], [0.3, 0], [0.33, 0.06], [0.33, 0.4], [0.2, 0.55], [0.1, 0.6], [0.1, 0.7], [0.12, 0.72], [0.12, 0.76], [0, 0.76]], gold, 28));
    g.add(mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.12, 28, 1, true), std(0xd8202a), 0, 0.22, 0));
    const star = mesh(new THREE.OctahedronGeometry(0.06), glow(0xfff2a0, 3), 0, 0.22, 0.34);
    g.add(star);
    const sparkle = mesh(new THREE.OctahedronGeometry(0.04), glow(0xfff2a0, 2), 0, 0.95, 0);
    sparkle.name = 'sparkle';
    g.add(sparkle);
    return g;
  },
  dice() {
    const tex = canvasTexture(128, 128, (ctx, w) => {
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(0, 0, w, w);
      ctx.fillStyle = '#c4161c';
      for (const [x, y] of [[0.25, 0.25], [0.75, 0.75], [0.5, 0.5], [0.25, 0.75], [0.75, 0.25]]) {
        ctx.beginPath();
        ctx.arc(x * w, y * w, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const m = mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), std(0xffffff, { map: tex, roughness: 0.3 }), 0, 0.1, 0);
    m.rotation.y = 0.4;
    return m;
  },
  figure() {
    const g = new THREE.Group();
    const col = [0x4aa3ff, 0xff5ea8, 0x9be36b, 0xffb84a][Math.floor(Math.random() * 4)];
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 16), std(0x333333), 0, 0.02, 0));
    g.add(mesh(new THREE.CapsuleGeometry(0.07, 0.12, 4, 10), std(col), 0, 0.17, 0));
    g.add(mesh(new THREE.SphereGeometry(0.1, 14, 10), std(0xffe0c0), 0, 0.33, 0));
    g.add(mesh(new THREE.SphereGeometry(0.105, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), std(col), 0, 0.35, 0));
    return g;
  },
  candy() {
    const g = new THREE.Group();
    const glass = new THREE.MeshStandardMaterial({ color: 0xddeeff, transparent: true, opacity: 0.35, roughness: 0.05 });
    g.add(lathe([[0, 0], [0.15, 0], [0.16, 0.05], [0.16, 0.24], [0.11, 0.27], [0, 0.27]], glass));
    const cols = [0xff3b30, 0xffcc00, 0x34c759, 0x007aff, 0xff9500];
    for (let i = 0; i < 9; i++) g.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), std(cols[i % 5], { roughness: 0.2 }), Math.cos(i * 2.4) * 0.08, 0.05 + (i % 3) * 0.05, Math.sin(i * 2.4) * 0.08));
    g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 16), std(0xff5ea8), 0, 0.29, 0));
    return g;
  },
  keychain() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(0.24, 0.03, 0.12), std(0x222222), 0, 0.015, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 6), std(0xcccccc, { metalness: 0.8 }), 0, 0.12, 0));
    const ring = mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 16), std(0xdddddd, { metalness: 0.9, roughness: 0.2 }), 0, 0.2, 0);
    g.add(ring);
    g.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), std(0xff4fa0), 0, 0.1, 0.03));
    return g;
  },
  yogurt() {
    const g = new THREE.Group();
    g.add(lathe([[0, 0], [0.08, 0], [0.1, 0.06], [0.07, 0.14], [0.09, 0.22], [0.08, 0.26], [0, 0.26]], std(0xfff4e8, { roughness: 0.3 })));
    g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), std(0xe2231a), 0, 0.27, 0));
    return g;
  },
  cards() {
    const tex = canvasTexture(128, 160, (ctx, w, h) => {
      ctx.fillStyle = '#b81d1d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 60px serif';
      ctx.textAlign = 'center';
      ctx.fillText('♠', w / 2, h / 2 + 20);
    });
    const plain = std(0xb81d1d);
    const face = std(0xffffff, { map: tex });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.27, 0.07), [plain, plain, plain, plain, face, face]);
    m.position.y = 0.135;
    return m;
  },
  perfume() {
    const g = new THREE.Group();
    const glass = new THREE.MeshStandardMaterial({ color: 0xff8ad0, transparent: true, opacity: 0.7, roughness: 0.05, metalness: 0.1 });
    const body = mesh(new THREE.SphereGeometry(0.13, 16, 12), glass, 0, 0.13, 0);
    body.scale.set(1, 0.95, 0.6);
    g.add(body);
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 10), std(0xffd34d, { metalness: 0.8 }), 0, 0.27, 0));
    g.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), std(0xffd34d, { metalness: 0.8 }), 0, 0.32, 0));
    return g;
  },
  toast() {
    const g = new THREE.Group();
    const crust = std(0xc98a4a, { roughness: 0.9 });
    g.add(mesh(new THREE.BoxGeometry(0.34, 0.16, 0.2), crust, 0, 0.08, 0));
    const top = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 16, 1, false, 0, Math.PI), crust, 0, 0.16, 0);
    top.rotation.z = Math.PI / 2;
    top.rotation.y = Math.PI / 2;
    g.add(top);
    g.add(mesh(new THREE.BoxGeometry(0.341, 0.12, 0.15), std(0xf6e7c8), 0, 0.09, 0));
    return g;
  },
  noodles() {
    const tex = canvasTexture(256, 160, (ctx, w, h) => {
      ctx.fillStyle = '#c4161c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffd34d';
      ctx.font = 'bold 56px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('泡麵', w / 2, 70);
      ctx.font = 'bold 28px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText('一箱 24 包', w / 2, 120);
    });
    const plain = std(0xd8b27a);
    const face = std(0xffffff, { map: tex });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.3), [plain, plain, plain, plain, face, face]);
    m.position.y = 0.15;
    return m;
  },
  tablet() {
    const tex = canvasTexture(256, 200, (ctx, w, h) => {
      ctx.fillStyle = '#f2f2f2';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#111';
      ctx.font = 'bold 64px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('平板', w / 2, 90);
      ctx.font = '26px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.fillStyle = '#888';
      ctx.fillText('（砧板）', w / 2, 140);
      ctx.fillText('超薄・防水・耐剁', w / 2, 180);
    });
    const plain = std(0xeeeeee);
    const face = std(0xffffff, { map: tex });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.12), [plain, plain, plain, plain, face, face]);
    m.position.y = 0.17;
    return m;
  },
  stock() {
    const g = new THREE.Group();
    const tex = canvasTexture(256, 320, (ctx, w, h) => {
      ctx.fillStyle = '#fff8e0';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#b8862b';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#333';
      ctx.textAlign = 'center';
      ctx.font = 'bold 40px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.fillText('股票', w / 2, 70);
      ctx.font = 'bold 34px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.fillText('台G電', w / 2, 140);
      ctx.fillText('100 股', w / 2, 190);
      ctx.font = 'italic 22px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.fillStyle = '#c4161c';
      ctx.fillText('（老闆手寫）', w / 2, 250);
      ctx.beginPath();
      ctx.arc(w * 0.75, h * 0.85, 26, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(200,20,20,0.7)';
      ctx.fill();
    });
    const easel = std(0x6b4423);
    for (const s of [-1, 1]) {
      const leg = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), easel, s * 0.15, 0.2, -0.04);
      leg.rotation.z = s * -0.1;
      g.add(leg);
    }
    const paper = mesh(new THREE.PlaneGeometry(0.3, 0.38), std(0xffffff, { map: tex, side: THREE.DoubleSide }), 0, 0.25, 0);
    paper.rotation.x = -0.15;
    g.add(paper);
    g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 20), std(0x7a1f22), 0, 0.015, 0));
    return g;
  },
  boba() {
    const g = new THREE.Group();
    const cup = new THREE.MeshStandardMaterial({ color: 0xf5e6d0, transparent: true, opacity: 0.6, roughness: 0.1 });
    g.add(lathe([[0, 0], [0.08, 0], [0.11, 0.3], [0, 0.3]], std(0xc9955b, { roughness: 0.4 })));
    g.add(lathe([[0.081, 0], [0.112, 0.31], [0.115, 0.31], [0.084, 0]], cup));
    for (let i = 0; i < 8; i++) g.add(mesh(new THREE.SphereGeometry(0.022, 6, 6), std(0x2a1608, { roughness: 0.2 }), Math.cos(i) * 0.05, 0.03, Math.sin(i) * 0.05));
    g.add(mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.01, 16), std(0xffffff, { transparent: true, opacity: 0.8 }), 0, 0.31, 0));
    const straw = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), std(0x4aa3ff), 0.03, 0.38, 0);
    straw.rotation.z = -0.2;
    g.add(straw);
    return g;
  },
  crate() {
    const tex = canvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#b8874f';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#9a6d3c';
      ctx.fillRect(0, h * 0.45, w, h * 0.1);
      ctx.fillStyle = '#4a2e14';
      ctx.font = 'bold 54px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('易碎', w / 2, h * 0.32);
      ctx.font = 'bold 34px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.fillText('↑ 這面朝上 ↑', w / 2, h * 0.8);
    });
    const m = mesh(new THREE.BoxGeometry(0.5, 0.42, 0.5), std(0xffffff, { map: tex, roughness: 0.95 }), 0, 0.21, 0);
    m.rotation.y = 0.2;
    return m;
  },
  tissue() {
    const g = new THREE.Group();
    const paper = std(0xf8f8f4, { roughness: 0.95 });
    for (const [x, z] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) {
      g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14), paper, x, 0.07, z));
      g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14), paper, x, 0.21, z));
    }
    g.add(mesh(new THREE.BoxGeometry(0.25, 0.29, 0.25), std(0xff6fa8, { transparent: true, opacity: 0.25 }), 0, 0.145, 0));
    return g;
  },
  goldbar() {
    const g = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.85, roughness: 0.25, emissive: 0x3a2200, emissiveIntensity: 0.5 });
    g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 20), std(0x7a1f22), 0, 0.015, 0));
    const bar = (y, ry) => {
      const b = mesh(new THREE.BoxGeometry(0.22, 0.07, 0.1), gold, 0, y, 0);
      b.rotation.y = ry;
      g.add(b);
    };
    bar(0.065, 0.2);
    bar(0.065, 1.7);
    bar(0.135, 0.9);
    const sparkle = mesh(new THREE.OctahedronGeometry(0.04), glow(0xfff2a0, 2), 0, 0.32, 0);
    sparkle.name = 'sparkle';
    g.add(sparkle);
    return g;
  },
  cup(color = '#ffa65c') {
    // 手搖飲：透明杯 + 有色飲料 + 封膜 + 吸管
    const g = new THREE.Group();
    g.add(lathe([[0, 0], [0.085, 0], [0.105, 0.34], [0, 0.34]], std(color, { roughness: 0.35 })));
    g.add(lathe([[0.086, 0], [0.108, 0.36], [0.112, 0.36], [0.09, 0]], new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1 })));
    g.add(mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.008, 18), std(0xfff3d6, { roughness: 0.4 }), 0, 0.362, 0));
    const straw = mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.2, 8), std(0xff5ea8), -0.02, 0.43, 0);
    straw.rotation.z = 0.18;
    g.add(straw);
    return g;
  },
  drinkbottle(color = '#5a2a10') {
    const g = new THREE.Group();
    g.add(lathe([[0, 0], [0.07, 0], [0.07, 0.17], [0.045, 0.23], [0.03, 0.27], [0, 0.27]], std(color, { roughness: 0.15, metalness: 0.2 })));
    g.add(mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.07, 16, 1, true), std(0xffd400), 0, 0.09, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.05, 12), std(0xd02020, { metalness: 0.6 }), 0, 0.29, 0));
    return g;
  },
  souvenir(icon = '🎁') {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 20), std(0x7a3fbf, { roughness: 0.3, metalness: 0.3 }), 0, 0.06, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 20), glow(0xd7a8ff, 2), 0, 0.125, 0));
    const tex = canvasTexture(128, 128, (ctx, w) => {
      ctx.font = '96px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, w / 2, w / 2 + 6);
    });
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
    sprite.scale.setScalar(0.26);
    sprite.position.y = 0.3;
    sprite.name = 'sparkle';
    g.add(sprite);
    return g;
  },
};

// 各造型的原始尺寸（半徑、高度），用來縮放到 config 指定的半徑
export const MODEL_DIMS = {
  duck: { r: 0.2, h: 0.36 },
  pudding: { r: 0.17, h: 0.21 },
  pig: { r: 0.27, h: 0.4 },
  clock: { r: 0.22, h: 0.44 },
  thermos: { r: 0.16, h: 0.56 },
  cooker: { r: 0.34, h: 0.48 },
  bear: { r: 0.35, h: 0.82 },
  rccar: { r: 0.29, h: 0.26 },
  soda: { r: 0.13, h: 0.49 },
  sausage: { r: 0.2, h: 0.21 },
  tofu: { r: 0.21, h: 0.2 },
  bottle: { r: 0.33, h: 0.76 },
  dice: { r: 0.14, h: 0.2 },
  figure: { r: 0.12, h: 0.43 },
  candy: { r: 0.16, h: 0.32 },
  keychain: { r: 0.14, h: 0.25 },
  yogurt: { r: 0.1, h: 0.29 },
  cards: { r: 0.14, h: 0.27 },
  perfume: { r: 0.14, h: 0.36 },
  toast: { r: 0.2, h: 0.26 },
  noodles: { r: 0.25, h: 0.3 },
  tablet: { r: 0.24, h: 0.34 },
  stock: { r: 0.22, h: 0.45 },
  boba: { r: 0.12, h: 0.32 },
  souvenir: { r: 0.14, h: 0.13 },
  crate: { r: 0.3, h: 0.42 },
  tissue: { r: 0.15, h: 0.29 },
  goldbar: { r: 0.17, h: 0.17 },
  cup: { r: 0.112, h: 0.5 },
  drinkbottle: { r: 0.071, h: 0.32 },
};

const templates = new Map();
const shadowGeo = new THREE.CircleGeometry(1, 20);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false });

// 同一種造型共用幾何與材質（clone 不會複製 geometry），120 個物品也撐得住
export function buildPrize(model, radius, variant = '') {
  const tk = `${model}|${variant}`;
  if (!templates.has(tk)) templates.set(tk, variant ? builders[model](variant) : builders[model]());
  const inner = templates.get(tk).clone(true);
  const dims = MODEL_DIMS[model];
  const s = radius / dims.r;
  inner.scale.multiplyScalar(s);
  const g = new THREE.Group();
  g.add(inner);
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.004;
  shadow.scale.setScalar(radius * 1.15);
  g.add(shadow);
  g.userData.height = dims.h * s;
  return g;
}

// ───────────────────────── 圈圈 ─────────────────────────

export function buildRing(innerRadius, tube, sausage = false) {
  const R = innerRadius + tube;
  const mat = sausage
    ? std(0xc8442a, { roughness: 0.3, metalness: 0.1 })
    : new THREE.MeshStandardMaterial({ color: 0xff4fa0, roughness: 0.35, emissive: 0x401030, emissiveIntensity: 0.6 });
  const m = new THREE.Mesh(new THREE.TorusGeometry(R, sausage ? tube * 1.8 : tube, 10, 40), mat);
  m.rotation.x = Math.PI / 2;
  const g = new THREE.Group();
  g.add(m);
  g.userData.torus = m;
  return g;
}

// ───────────────────────── 老闆 ─────────────────────────

export function buildBoss(variant = 'boss') {
  const g = new THREE.Group();
  const aunt = variant === 'aunt';
  const skin = std(0xe8b48a);
  const shirt = std(aunt ? 0xd94f8a : 0xf5f5f0);
  const body = mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.5, 16), shirt, 0, 0.75, 0);
  g.add(body);
  g.add(mesh(new THREE.SphereGeometry(0.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), shirt, 0, 1.5, 0));
  // 肚子（荒謬地大）
  const belly = mesh(new THREE.SphereGeometry(0.42, 16, 12), shirt, 0, 1.0, 0.18);
  if (aunt) for (let i = 0; i < 10; i++) g.add(mesh(new THREE.SphereGeometry(0.06, 6, 6), std(0xffe14a), Math.cos(i * 2.1) * 0.45, 0.5 + (i % 5) * 0.22, Math.sin(i * 2.1) * 0.45));
  g.add(belly);
  const head = new THREE.Group();
  head.position.set(0, 2.05, 0);
  head.add(mesh(new THREE.SphereGeometry(0.33, 18, 14), skin));
  head.add(mesh(new THREE.SphereGeometry(0.34, 18, 10, 0, Math.PI * 2, 0, Math.PI / 3), std(0x1a1a1a), 0, 0.04, -0.02));
  // 假髮（可被吹走）
  const wig = mesh(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x2b2b2b), 0, 0.27, 0);
  wig.name = 'wig';
  head.add(wig);
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.04, 8, 8), std(0x111111), s * 0.12, 0.04, 0.29);
    head.add(e);
    eyes.push(e);
    const brow = mesh(new THREE.BoxGeometry(0.12, 0.025, 0.02), std(0x111111), s * 0.12, 0.13, 0.3);
    brow.rotation.z = s * 0.2;
    head.add(brow);
  }
  const mouth = mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 12, Math.PI), std(0x6a1a1a), 0, -0.1, 0.3);
  mouth.rotation.z = Math.PI;
  head.add(mouth);
  head.add(mesh(new THREE.SphereGeometry(0.05, 8, 8), skin, 0, -0.01, 0.33));
  // 墨鏡
  const shades = new THREE.Group();
  for (const s of [-1, 1]) shades.add(mesh(new THREE.BoxGeometry(0.17, 0.09, 0.02), std(0x050505, { roughness: 0.1, metalness: 0.8 }), s * 0.12, 0.05, 0.32));
  shades.add(mesh(new THREE.BoxGeometry(0.1, 0.02, 0.02), std(0x050505), 0, 0.07, 0.32));
  shades.visible = false;
  head.add(shades);
  if (aunt) {
    // 燙捲的阿姨頭
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      head.add(mesh(new THREE.SphereGeometry(0.11, 8, 6), std(0x3a2418), Math.cos(a) * 0.28, 0.18 + (i % 2) * 0.06, Math.sin(a) * 0.26 - 0.04));
    }
    head.add(mesh(new THREE.SphereGeometry(0.2, 10, 8), std(0x3a2418), 0, 0.3, -0.05));
    wig.visible = false;
  }
  g.add(head);
  // 手臂
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.5, 1.45, 0);
    arm.add(mesh(new THREE.CapsuleGeometry(0.1, 0.55, 4, 8), skin, 0, -0.35, 0));
    arm.rotation.z = s * 0.25;
    g.add(arm);
    arms.push(arm);
  }
  // 撈圈用的長竹竿
  const pole = new THREE.Group();
  const bamboo = mesh(new THREE.CylinderGeometry(0.025, 0.03, 3.4, 8), std(0xc8b06a, { roughness: 0.7 }), 0, 0, 0);
  pole.add(bamboo);
  pole.add(mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16), std(0x888888, { metalness: 0.7 }), 0, 1.72, 0));
  pole.position.set(0.55, 1.1, 0.25);
  pole.rotation.z = 0.5;
  pole.rotation.x = 0.35;
  g.add(pole);
  g.userData = { head, eyes, mouth, shades, wig, arms, pole };
  return g;
}

// ───────────────────────── 電風扇 ─────────────────────────

export function buildFan() {
  const g = new THREE.Group();
  const grey = std(0xd0d4d8, { metalness: 0.5, roughness: 0.3 });
  g.add(mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.1, 20), grey, 0, 0.05, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8), grey, 0, 0.55, 0));
  const head = new THREE.Group();
  head.position.y = 1.15;
  const motor = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 14), std(0x4aa3ff));
  motor.rotation.z = Math.PI / 2;
  head.add(motor);
  const cage = mesh(new THREE.TorusGeometry(0.5, 0.015, 6, 32), grey, 0.14, 0, 0);
  cage.rotation.y = Math.PI / 2;
  head.add(cage);
  const blades = new THREE.Group();
  blades.position.x = 0.16;
  for (let i = 0; i < 3; i++) {
    const b = mesh(new THREE.BoxGeometry(0.02, 0.44, 0.16), std(0x7ac8ff, { transparent: true, opacity: 0.85 }), 0, 0.22, 0);
    const holder = new THREE.Group();
    holder.rotation.x = (i / 3) * Math.PI * 2;
    holder.add(b);
    blades.add(holder);
  }
  head.add(blades);
  g.add(head);
  g.userData = { blades };
  return g;
}

// ───────────────────────── 擺槌 ─────────────────────────

export function buildPendulum(kind) {
  const g = new THREE.Group();
  g.position.set(PENDULUM.pivot.x, PENDULUM.pivot.y, PENDULUM.pivot.z);
  const arm = new THREE.Group();
  g.add(arm);
  arm.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, PENDULUM.length, 6), std(0xcccccc), 0, -PENDULUM.length / 2, 0));
  const bob = new THREE.Group();
  bob.position.y = -PENDULUM.length;
  if (kind === 2) {
    // 鹹魚
    const fish = mesh(new THREE.SphereGeometry(0.4, 16, 10), std(0x9aa7b0, { metalness: 0.4, roughness: 0.4 }));
    fish.scale.set(0.35, 1.0, 0.6);
    bob.add(fish);
    const tail = mesh(new THREE.ConeGeometry(0.22, 0.3, 4), std(0x8a96a0), 0, 0.42, 0);
    bob.add(tail);
    for (const s of [-1, 1]) bob.add(mesh(new THREE.SphereGeometry(0.04, 8, 8), std(0x111111), s * 0.13, -0.25, 0.12));
  } else {
    // 豬腳
    const meat = mesh(new THREE.CapsuleGeometry(0.26, 0.35, 6, 12), std(0xb8673a, { roughness: 0.25 }));
    bob.add(meat);
    bob.add(mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.18, 12), std(0x3a2418), 0, -0.4, 0));
  }
  arm.add(bob);
  g.userData = { arm, bob };
  return g;
}
