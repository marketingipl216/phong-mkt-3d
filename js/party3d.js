// Party Room 3D — bên phải Chợ Tech Studio (X: 34 → 58).
// Bàn tiệc lớn 10+2 ghế, bếp nấu + nướng BBQ, tủ lạnh bia, quầy bia rượu, bàn bida,
// sân khấu karaoke, khu hút thuốc có vách kính, đèn disco.
import * as THREE from "three";
import { PARTY } from "./data.js";
import { makeCanvasTex, getLightWoodTexture, createPlantMesh } from "./world3d.js";

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, ...extra });
const glow = (color, intensity = 1.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.3 });

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, material, x = 0, y = 0, z = 0, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
function tagPoi(obj, poiId) {
  obj.traverse((o) => { o.userData.poiId = poiId; });
  return obj;
}

function neonTex(text, color, w = 768, h = 192, font = 110) {
  return makeCanvasTex(w, h, (ctx) => {
    ctx.fillStyle = "#120d24";
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let fs = font;
    ctx.font = `900 ${fs}px 'Be Vietnam Pro', Arial, sans-serif`;
    while (fs > 24 && ctx.measureText(text).width > w - 60) {
      fs -= 4;
      ctx.font = `900 ${fs}px 'Be Vietnam Pro', Arial, sans-serif`;
    }
    ctx.shadowColor = color;
    ctx.shadowBlur = 28;
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, h / 2 + 4);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.55;
    ctx.fillText(text, w / 2, h / 2 + 4);
  });
}

const LYRICS = [
  "♪ Một, hai, ba... cùng nâng ly nào ♪",
  "♪ Anh em IPL mình chung một nhà ♪",
  "♪ Năm nay doanh số tăng gấp đôi ♪",
  "♪ Qua bao mùa KPI vẫn cười tươi ♪",
  "♪ Hát lên cho đêm nay thật vui ♪",
  "♪ Rise up, grow stronger, cùng đi xa ♪"
];

function drawKaraoke(ctx, w, h, line, playing) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#1e1b4b");
  g.addColorStop(1, "#581c87");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.05 + (i % 5) * 0.03})`;
    ctx.beginPath();
    ctx.arc((i * 97) % w, (i * 53) % h, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = "center";
  ctx.font = "800 30px 'Be Vietnam Pro', Arial, sans-serif";
  ctx.fillStyle = "#f0abfc";
  ctx.fillText(playing ? "🎤 IPL KARAOKE • ĐANG HÁT" : "🎤 IPL KARAOKE", w / 2, 50);
  ctx.font = "800 34px 'Be Vietnam Pro', Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(LYRICS[line % LYRICS.length], w / 2, h / 2 + 8);
  ctx.fillStyle = "#67e8f9";
  ctx.font = "700 28px 'Be Vietnam Pro', Arial, sans-serif";
  ctx.fillText(LYRICS[(line + 1) % LYRICS.length], w / 2, h / 2 + 60);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(60, h - 40, (w - 120) * (playing ? ((line % 6) + 1) / 6 : 0.05), 10);
}

export function buildPartyRoom(world) {
  const P = PARTY;
  const root = new THREE.Group();
  world.add(root);
  const W = P.maxX - P.minX; // 24
  const D = 26;
  const cx = P.centerX;

  // ---------- Sàn ----------
  const plate = box(W, 0.44, D, mat("#4a3b6b", { roughness: 0.45 }), cx, -0.22, 0);
  plate.castShadow = false;
  root.add(plate);
  const studs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 10), mat("#56477a", { roughness: 0.3 }), 28 * 30);
  const dummy = new THREE.Object3D();
  let k = 0;
  for (let ix = 0; ix < 28; ix++) {
    for (let iz = 0; iz < 30; iz++) {
      dummy.position.set(P.minX + 0.75 + ix * 0.84, 0.035, -D / 2 + 0.8 + iz * 0.84);
      dummy.updateMatrix();
      studs.setMatrixAt(k++, dummy.matrix);
    }
  }
  studs.receiveShadow = true;
  root.add(studs);

  // Thảm gỗ dưới bàn tiệc
  const woodMat = new THREE.MeshStandardMaterial({ map: getLightWoodTexture(), roughness: 0.45 });
  const tableRug = box(11.5, 0.06, 6.4, mat("#7c2d12", { roughness: 0.85 }), P.table.x, 0.05, P.table.z);
  tableRug.castShadow = false;
  const tableRugIn = box(10.9, 0.065, 5.8, mat("#b45309", { roughness: 0.85 }), P.table.x, 0.055, P.table.z);
  tableRugIn.castShadow = false;
  root.add(tableRug, tableRugIn);

  // ---------- Tường ----------
  const wallMat = mat("#2a2250", { roughness: 0.5 });
  const backWall = box(W, 5.4, 0.46, wallMat, cx, 2.7, -D / 2 + 0.23);
  root.add(backWall);
  const neonPink = glow("#ec4899", 1.4);
  const neonCyan = glow("#22d3ee", 1.4);
  root.add(box(W, 0.12, 0.12, neonPink, cx, 5.2, -D / 2 + 0.5));
  root.add(box(W, 0.12, 0.12, neonCyan, cx, 0.35, -D / 2 + 0.5));
  const rimMat = mat("#7c3aed");
  root.add(box(W + 0.4, 0.46, 0.28, rimMat, cx, -0.22, D / 2 + 0.08));
  root.add(box(0.28, 0.46, D + 0.4, rimMat, P.maxX + 0.08, -0.22, 0));

  // Tường ngăn với Chợ Tech + cửa
  const divMat = mat("#fff4df", { roughness: 0.34 });
  const dz1 = P.door.z1, dz2 = P.door.z2, doorH = 3.9, wx = P.minX;
  const segA = box(0.46, 5.4, dz1 + D / 2, divMat, wx, 2.7, (-D / 2 + dz1) / 2);
  const segB = box(0.46, 5.4, D / 2 - dz2, divMat, wx, 2.7, (dz2 + D / 2) / 2);
  const lintel = box(0.46, 5.4 - doorH, dz2 - dz1, divMat, wx, doorH + (5.4 - doorH) / 2, (dz1 + dz2) / 2);
  root.add(segA, segB, lintel);
  // Mặt tường phía Party sơn tím
  const purpleFace = mat("#3b2d6b");
  root.add(box(0.04, 5.4, dz1 + D / 2, purpleFace, wx + 0.25, 2.7, (-D / 2 + dz1) / 2));
  root.add(box(0.04, 5.4, D / 2 - dz2, purpleFace, wx + 0.25, 2.7, (dz2 + D / 2) / 2));
  [dz1, dz2].forEach((zz) => root.add(box(0.62, doorH, 0.18, neonPink, wx, doorH / 2, zz)));
  root.add(box(0.62, 0.18, dz2 - dz1 + 0.18, neonPink, wx, doorH, (dz1 + dz2) / 2));
  const doorSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshStandardMaterial({ map: neonTex("PARTY 🍻", "#f472b6", 512, 128, 72), emissive: "#ffffff", emissiveIntensity: 0.25 }));
  doorSign.rotation.y = -Math.PI / 2;
  doorSign.position.set(wx - 0.25, doorH + 0.75, (dz1 + dz2) / 2);
  root.add(doorSign);

  // Biển neon lớn trên tường sau
  const bigNeonMat = new THREE.MeshStandardMaterial({ map: neonTex("PARTY ROOM 🍻", "#f472b6"), emissive: "#ffffff", emissiveMap: null, emissiveIntensity: 0.0 });
  bigNeonMat.emissiveMap = bigNeonMat.map;
  bigNeonMat.emissiveIntensity = 0.9;
  const bigNeon = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), bigNeonMat);
  bigNeon.position.set(48, 4.25, -D / 2 + 0.48);
  root.add(bigNeon);

  // ---------- Bàn tiệc lớn ----------
  const table = new THREE.Group();
  table.position.set(P.table.x, 0, P.table.z);
  table.add(box(P.table.w, 0.14, P.table.d, woodMat, 0, 1.0, 0));
  [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]].forEach(([sx, sz]) => {
    table.add(box(0.18, 0.95, 0.18, mat("#3f2a1c"), sx * (P.table.w / 2 - 0.3), 0.47, sz * (P.table.d / 2 - 0.25)));
  });
  // 2 nồi lẩu + bếp ga mini
  [-2, 2].forEach((ox) => {
    table.add(cyl(0.32, 0.32, 0.12, mat("#1f2937"), ox, 1.13, 0, 16));
    table.add(cyl(0.38, 0.32, 0.26, mat("#cbd5e1", { metalness: 0.6, roughness: 0.2 }), ox, 1.32, 0, 18));
    table.add(cyl(0.34, 0.34, 0.02, mat("#dc2626", { roughness: 0.6 }), ox, 1.45, 0, 18));
  });
  // Đĩa thịt, rau, bia
  for (let i = 0; i < 5; i++) {
    const x = -3.2 + i * 1.6;
    [-0.8, 0.8].forEach((oz) => {
      table.add(cyl(0.22, 0.22, 0.025, mat("#ffffff"), x, 1.08, oz, 16));
      const bottle = new THREE.Group();
      bottle.add(cyl(0.06, 0.07, 0.26, new THREE.MeshStandardMaterial({ color: "#15803d", transparent: true, opacity: 0.85, roughness: 0.1 }), 0, 0.13, 0, 10));
      bottle.add(cyl(0.025, 0.05, 0.1, new THREE.MeshStandardMaterial({ color: "#15803d", transparent: true, opacity: 0.85 }), 0, 0.31, 0, 8));
      bottle.position.set(x + 0.4, 1.07, oz * 0.55);
      table.add(bottle);
    });
  }
  [-0.9, 0.9].forEach((ox) => {
    table.add(cyl(0.3, 0.26, 0.06, mat("#fef3c7"), ox, 1.1, 0, 14));
    table.add(cyl(0.24, 0.2, 0.05, mat("#16a34a"), ox, 1.15, 0, 10));
  });
  tagPoi(table, "party_table");
  root.add(table);

  // Ghế tiệc
  const chairMat = mat("#7f1d1d", { roughness: 0.6 });
  const seatPos = [];
  [-3.2, -1.6, 0, 1.6, 3.2].forEach((ox) => {
    [-1, 1].forEach((side) => seatPos.push([P.table.x + ox, P.table.z + side * 2.1, side < 0 ? 0 : Math.PI]));
  });
  seatPos.push([P.table.x - P.table.w / 2 - 0.9, P.table.z, Math.PI / 2], [P.table.x + P.table.w / 2 + 0.9, P.table.z, -Math.PI / 2]);
  seatPos.forEach(([x, z, r]) => {
    const ch = new THREE.Group();
    ch.position.set(x, 0, z);
    ch.rotation.y = r;
    ch.add(box(0.66, 0.12, 0.6, chairMat, 0, 0.55, 0));
    ch.add(box(0.66, 0.75, 0.1, chairMat, 0, 0.98, -0.27));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => ch.add(box(0.07, 0.52, 0.07, mat("#1c1917"), a * 0.27, 0.26, b * 0.24)));
    tagPoi(ch, "party_table");
    root.add(ch);
  });

  // Đèn disco + 3 đèn màu
  const disco = new THREE.Group();
  disco.position.set(P.table.x, 4.6, P.table.z);
  disco.add(cyl(0.015, 0.015, 1.0, mat("#111827"), 0, 0.6, 0, 4));
  const ballMat = new THREE.MeshStandardMaterial({ color: "#e5e7eb", metalness: 1, roughness: 0.15, flatShading: true });
  disco.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), ballMat));
  root.add(disco);
  const colorLights = ["#ec4899", "#22d3ee", "#a855f7"].map((c) => {
    const l = new THREE.PointLight(c, 1.8, 16);
    l.position.set(P.table.x, 3.8, P.table.z);
    root.add(l);
    return l;
  });

  // ---------- Bếp nấu + nướng ----------
  const kc = P.kitchen;
  const klen = kc.x2 - kc.x1;
  const kitchen = new THREE.Group();
  kitchen.add(box(klen, 0.95, kc.depth - 0.08, mat("#1f2937"), (kc.x1 + kc.x2) / 2, 0.475, kc.z));
  kitchen.add(box(klen + 0.06, 0.1, kc.depth + 0.04, mat("#d6d3d1", { roughness: 0.25 }), (kc.x1 + kc.x2) / 2, 1.0, kc.z));
  // Bếp nướng than
  const grill = new THREE.Group();
  grill.position.set(kc.grillX, 1.05, kc.z);
  grill.add(box(1.4, 0.2, 0.8, mat("#111827"), 0, 0.1, 0));
  const coalMat = new THREE.MeshStandardMaterial({ color: "#7c2d12", emissive: "#f97316", emissiveIntensity: 0.4 });
  grill.add(box(1.25, 0.05, 0.68, coalMat, 0, 0.2, 0));
  for (let i = 0; i < 6; i++) grill.add(box(0.05, 0.02, 0.7, mat("#94a3b8", { metalness: 0.7 }), -0.55 + i * 0.22, 0.25, 0));
  ["#b91c1c", "#ea580c", "#b91c1c", "#65a30d"].forEach((c, i) => grill.add(box(0.22, 0.05, 0.3, mat(c), -0.45 + i * 0.3, 0.28, (i % 2 ? 0.12 : -0.12))));
  const smoke = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: "#d1d5db", transparent: true, opacity: 0 }));
    s.userData.phase = i / 6;
    grill.add(s);
    smoke.push(s);
  }
  kitchen.add(grill);
  // Bếp từ + nồi
  kitchen.add(box(1.2, 0.04, 0.7, mat("#0f172a", { roughness: 0.1 }), kc.prepX + 1.1, 1.07, kc.z));
  kitchen.add(cyl(0.3, 0.28, 0.32, mat("#cbd5e1", { metalness: 0.6, roughness: 0.2 }), kc.prepX + 1.1, 1.25, kc.z, 16));
  // Thớt, dao, rổ rau
  kitchen.add(box(0.7, 0.05, 0.45, mat("#d6a46a"), kc.prepX - 0.4, 1.08, kc.z + 0.1));
  kitchen.add(cyl(0.25, 0.2, 0.15, mat("#a16207"), kc.prepX - 1.2, 1.12, kc.z, 12));
  kitchen.add(cyl(0.2, 0.2, 0.1, mat("#22c55e"), kc.prepX - 1.2, 1.2, kc.z, 10));
  // Máy hút mùi
  kitchen.add(box(1.6, 0.4, 0.9, mat("#9ca3af", { metalness: 0.6, roughness: 0.25 }), kc.grillX, 3.4, kc.z + 0.1));
  kitchen.add(box(0.5, 1.6, 0.5, mat("#9ca3af", { metalness: 0.6, roughness: 0.25 }), kc.grillX, 4.4, kc.z - 0.1));
  tagPoi(kitchen, "party_kitchen");
  root.add(kitchen);

  // ---------- Tủ lạnh bia cửa kính ----------
  const fr = new THREE.Group();
  fr.position.set(P.beerFridge.x, 0, P.beerFridge.z);
  fr.add(box(1.7, 3.3, 1.4, mat("#111827", { metalness: 0.3 }), 0, 1.65, 0));
  const fridgeGlowMat = new THREE.MeshStandardMaterial({ color: "#e0f2fe", emissive: "#bae6fd", emissiveIntensity: 0.55 });
  fr.add(box(1.45, 2.8, 0.05, fridgeGlowMat, 0, 1.7, 0.6));
  for (let sh = 0; sh < 4; sh++) {
    const y = 0.55 + sh * 0.68;
    fr.add(box(1.45, 0.03, 0.9, mat("#94a3b8"), 0, y, 0.15));
    for (let i = 0; i < 6; i++) {
      const c = sh % 2 ? "#15803d" : "#a16207";
      fr.add(cyl(0.065, 0.075, 0.38, new THREE.MeshStandardMaterial({ color: c, roughness: 0.1 }), -0.55 + i * 0.22, y + 0.2, 0.45, 8));
    }
  }
  fr.add(box(1.55, 2.95, 0.04, new THREE.MeshStandardMaterial({ color: "#bae6fd", transparent: true, opacity: 0.22, roughness: 0.05 }), 0, 1.7, 0.72));
  fr.add(box(0.06, 1.0, 0.08, mat("#e5e7eb", { metalness: 0.7 }), 0.68, 1.7, 0.78));
  const frSign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshStandardMaterial({ map: neonTex("BEER", "#facc15", 384, 96, 70), emissive: "#ffffff", emissiveIntensity: 0.3 }));
  frSign.position.set(0, 3.12, 0.72);
  fr.add(frSign);
  tagPoi(fr, "beer_fridge");
  root.add(fr);

  // ---------- Quầy bia rượu ----------
  const b = P.bar;
  const blen = b.x2 - b.x1;
  const bcx = (b.x1 + b.x2) / 2;
  const bar = new THREE.Group();
  bar.add(box(blen, 1.15, b.depth, mat("#3f1d0e"), bcx, 0.575, b.z));
  bar.add(box(blen, 0.08, 0.05, neonCyan, bcx, 0.3, b.z + b.depth / 2 + 0.02));
  bar.add(box(blen + 0.2, 0.1, b.depth + 0.3, mat("#111827", { roughness: 0.15, metalness: 0.2 }), bcx, 1.2, b.z + 0.05));
  // Vòi bia tươi
  [-1.2, -0.6, 0].forEach((ox, i) => {
    bar.add(cyl(0.05, 0.05, 0.45, mat("#d1d5db", { metalness: 0.8, roughness: 0.15 }), bcx + ox, 1.47, b.z - 0.2, 8));
    bar.add(box(0.12, 0.2, 0.06, mat(["#facc15", "#dc2626", "#16a34a"][i]), bcx + ox, 1.75, b.z - 0.2));
  });
  // Ly trên quầy
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    g.add(cyl(0.09, 0.08, 0.24, new THREE.MeshStandardMaterial({ color: "#f59e0b", transparent: true, opacity: 0.85, roughness: 0.1 }), 0, 0.12, 0, 10));
    g.add(cyl(0.095, 0.095, 0.06, mat("#fffbeb"), 0, 0.26, 0, 10));
    g.position.set(b.x1 + 0.6 + i * 0.7, 1.25, b.z + 0.25);
    bar.add(g);
  }
  // Kệ rượu sau quầy (sát tường)
  bar.add(box(blen, 3.0, 0.6, mat("#1c1917"), bcx, 1.5, -12.5));
  [1.2, 2.0, 2.8].forEach((y) => {
    bar.add(box(blen - 0.2, 0.05, 0.5, glow("#a855f7", 0.6), bcx, y, -12.35));
    for (let i = 0; i < 14; i++) {
      const c = ["#a16207", "#15803d", "#7f1d1d", "#e5e7eb", "#1e3a8a", "#f59e0b"][(i + Math.round(y * 3)) % 6];
      const h = 0.38 + ((i * 7) % 3) * 0.08;
      bar.add(cyl(0.07, 0.08, h, new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.88, roughness: 0.1 }), b.x1 + 0.35 + i * 0.48, y + h / 2 + 0.03, -12.3, 8));
    }
  });
  // Ghế quầy bar
  for (let i = 0; i < 5; i++) {
    const x = b.x1 + 0.9 + i * 1.3;
    bar.add(cyl(0.05, 0.05, 0.9, mat("#9ca3af", { metalness: 0.8 }), x, 0.45, b.z + 1.25, 8));
    bar.add(cyl(0.28, 0.28, 0.1, mat("#dc2626"), x, 0.92, b.z + 1.25, 14));
    bar.add(cyl(0.25, 0.28, 0.04, mat("#4b5563"), x, 0.02, b.z + 1.25, 14));
  }
  tagPoi(bar, "party_bar");
  root.add(bar);

  // ---------- Bàn bida ----------
  const pl = P.pool;
  const pool = new THREE.Group();
  pool.position.set(pl.x, 0, pl.z);
  pool.add(box(pl.w, 0.3, pl.l, mat("#5b3a1f"), 0, 0.85, 0));
  pool.add(box(pl.w - 0.3, 0.06, pl.l - 0.3, mat("#15803d", { roughness: 0.9 }), 0, 1.02, 0));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => pool.add(box(0.28, 0.75, 0.28, mat("#3f2a1c"), a * (pl.w / 2 - 0.2), 0.37, c * (pl.l / 2 - 0.25))));
  [-1, 0, 1].forEach((zz) => [-1, 1].forEach((xx) => pool.add(cyl(0.09, 0.09, 0.03, mat("#0a0a0a"), xx * (pl.w / 2 - 0.18), 1.06, zz * (pl.l / 2 - 0.18), 10))));
  const balls = [];
  const ballColors = ["#ffffff", "#facc15", "#1d4ed8", "#dc2626", "#7c3aed", "#f97316", "#16a34a", "#7f1d1d", "#111827", "#facc15"];
  ballColors.forEach((c, i) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.15 }));
    const row = Math.floor((-1 + Math.sqrt(1 + 8 * Math.max(0, i - 1))) / 2);
    const x0 = i === 0 ? 0 : (-(row) * 0.08 + ((i - 1) - (row * (row + 1)) / 2) * 0.16);
    const z0 = i === 0 ? 1.2 : -0.6 - row * 0.14;
    ball.position.set(x0, 1.12, z0);
    ball.userData.v = new THREE.Vector2(0, 0);
    ball.userData.home = new THREE.Vector2(x0, z0);
    pool.add(ball);
    balls.push(ball);
  });
  // Giá cơ
  const cueRack = new THREE.Group();
  cueRack.position.set(pl.x + 2.6, 0, pl.z - 2.6);
  cueRack.add(box(0.5, 1.6, 0.15, mat("#3f2a1c"), 0, 0.8, 0));
  for (let i = 0; i < 4; i++) {
    const cue = cyl(0.02, 0.03, 1.5, mat("#d6a46a"), -0.18 + i * 0.12, 0.85, 0.1, 6);
    cueRack.add(cue);
  }
  pool.add(new THREE.Object3D());
  // Đèn treo bàn bida
  const poolLampMat = glow("#86efac", 0.9);
  pool.add(cyl(0.01, 0.01, 1.6, mat("#111827"), 0, 4.5, 0, 4));
  pool.add(box(0.7, 0.18, 2.6, mat("#14532d"), 0, 3.7, 0));
  pool.add(box(0.55, 0.04, 2.4, poolLampMat, 0, 3.6, 0));
  tagPoi(pool, "pool");
  tagPoi(cueRack, "pool");
  root.add(pool, cueRack);

  // ---------- Sân khấu karaoke ----------
  const st = P.stage;
  const kara = new THREE.Group();
  const stW = st.x2 - st.x1;
  const stD = st.z2 - st.z1;
  kara.add(box(stW, 0.22, stD, mat("#1e1b4b", { roughness: 0.3 }), (st.x1 + st.x2) / 2, 0.11, (st.z1 + st.z2) / 2));
  const stageEdge = box(0.06, 0.06, stD, neonPink, st.x1 + 0.03, 0.24, (st.z1 + st.z2) / 2);
  kara.add(stageEdge);
  // Màn hình lớn treo tường sau
  const kc2 = document.createElement("canvas");
  kc2.width = 768;
  kc2.height = 384;
  const kctx = kc2.getContext("2d");
  drawKaraoke(kctx, 768, 384, 0, false);
  const kTex = new THREE.CanvasTexture(kc2);
  kTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshStandardMaterial({ map: kTex, emissive: "#ffffff", emissiveMap: kTex, emissiveIntensity: 0.6 });
  kara.add(box(4.0, 2.2, 0.15, mat("#0a0a0a"), (st.x1 + st.x2) / 2, 3.2, -12.45));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.95), screenMat);
  screen.position.set((st.x1 + st.x2) / 2, 3.2, -12.36);
  kara.add(screen);
  // Loa thùng
  [[57.1, -11.2], [53.9, -11.6]].forEach(([x, z]) => {
    kara.add(box(0.9, 1.6, 0.9, mat("#111827"), x, 1.0, z));
    kara.add(cyl(0.28, 0.28, 0.04, mat("#374151"), x, 1.2, z + 0.46, 16).rotateX(Math.PI / 2));
    kara.add(cyl(0.14, 0.14, 0.04, mat("#374151"), x, 1.65, z + 0.46, 12).rotateX(Math.PI / 2));
  });
  // Màn hình nhắc lời dưới sàn (nghiêng về phía ca sĩ)
  const mon = box(0.5, 0.45, 0.9, mat("#111827"), 54.0, 0.45, -8.0);
  mon.rotation.z = 0.35;
  kara.add(mon);
  const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.36), screenMat);
  monScreen.rotation.y = Math.PI / 2;
  monScreen.rotation.x = 0;
  monScreen.position.set(54.27, 0.52, -8.0);
  kara.add(monScreen);
  // Chân micro
  [-8.8, -6.6].forEach((z) => {
    kara.add(cyl(0.02, 0.02, 1.5, mat("#9ca3af", { metalness: 0.8 }), 56.4, 0.97, z, 6));
    kara.add(cyl(0.2, 0.22, 0.04, mat("#111827"), 56.4, 0.24, z, 10));
  });
  // Đèn spot karaoke
  const kLight = new THREE.SpotLight("#f0abfc", 0, 14, 0.5, 0.6);
  kLight.position.set(51.5, 5.2, -4.5);
  kLight.target.position.set(55.4, 0.5, -8);
  root.add(kLight, kLight.target);
  tagPoi(kara, "karaoke");
  root.add(kara);
  // Sofa khán giả karaoke
  const kSofa = new THREE.Group();
  kSofa.position.set(51.6, 0, -4.3);
  kSofa.rotation.y = 2.32;
  kSofa.add(box(2.4, 0.42, 0.95, mat("#581c87", { roughness: 0.7 }), 0, 0.27, 0));
  kSofa.add(box(2.4, 0.75, 0.22, mat("#581c87", { roughness: 0.7 }), 0, 0.8, -0.38));
  tagPoi(kSofa, "karaoke");
  root.add(kSofa);

  // ---------- Khu hút thuốc ----------
  const sm = P.smoke;
  const smoke2 = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({ color: "#a5f3fc", transparent: true, opacity: 0.28, roughness: 0.05 });
  const frameMat = mat("#374151", { metalness: 0.6 });
  smoke2.add(box(sm.gapX - sm.x1, 2.6, 0.08, glassMat, (sm.x1 + sm.gapX) / 2, 1.3, sm.z1));
  smoke2.add(box(0.08, 2.6, sm.z2 - sm.z1 + 0.2, glassMat, sm.x1, 1.3, (sm.z1 + sm.z2) / 2 + 0.1));
  smoke2.add(box(sm.gapX - sm.x1, 0.08, 0.12, frameMat, (sm.x1 + sm.gapX) / 2, 2.62, sm.z1));
  smoke2.add(box(0.12, 0.08, sm.z2 - sm.z1 + 0.2, frameMat, sm.x1, 2.62, (sm.z1 + sm.z2) / 2 + 0.1));
  const smFloor = box(sm.x2 - sm.x1, 0.05, sm.z2 - sm.z1 + 0.2, mat("#57534e", { roughness: 0.9 }), (sm.x1 + sm.x2) / 2, 0.05, (sm.z1 + sm.z2) / 2 + 0.1);
  smFloor.castShadow = false;
  smoke2.add(smFloor);
  // Thùng gạt tàn đứng
  smoke2.add(cyl(0.22, 0.22, 0.85, mat("#9ca3af", { metalness: 0.7, roughness: 0.2 }), 54.5, 0.43, 11.0, 14));
  smoke2.add(cyl(0.24, 0.24, 0.04, mat("#e5e7eb"), 54.5, 0.87, 11.0, 14));
  // Máy lọc khí
  smoke2.add(box(0.6, 1.5, 0.45, mat("#e5e7eb"), 57.0, 0.75, 12.3));
  smoke2.add(box(0.45, 0.45, 0.02, mat("#94a3b8"), 57.0, 1.15, 12.06));
  // Ghế đẩu
  [[52.4, 12.0], [53.4, 12.2]].forEach(([x, z]) => smoke2.add(cyl(0.25, 0.25, 0.55, mat("#78350f"), x, 0.28, z, 12)));
  const smSign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), new THREE.MeshStandardMaterial({ map: neonTex("🚬 KHU HÚT THUỐC", "#fb923c", 768, 160, 72), emissive: "#ffffff", emissiveIntensity: 0.2, side: THREE.DoubleSide }));
  smSign.position.set((sm.x1 + sm.gapX) / 2, 2.95, sm.z1);
  smoke2.add(smSign);
  const cigSmoke = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: "#e5e7eb", transparent: true, opacity: 0 }));
    s.userData.phase = i / 5;
    smoke2.add(s);
    cigSmoke.push(s);
  }
  tagPoi(smoke2, "smoking");
  root.add(smoke2);

  // Cây + đèn dây
  [[35.0, 12.0, 1.4], [35.0, -9.4, 1.3], [57.0, 7.4, 1.2]].forEach(([x, z, s]) => {
    const p = createPlantMesh(s);
    p.position.set(x, 0, z);
    root.add(p);
  });
  const bulbs = [];
  for (let i = 0; i < 22; i++) {
    const x = 35 + i * 1.05;
    const m = glow(["#facc15", "#ec4899", "#22d3ee", "#a3e635"][i % 4], 1.2);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), m);
    bl.position.set(x, 4.9 - Math.sin((i / 21) * Math.PI) * 0.6, -12.2);
    root.add(bl);
    bulbs.push(m);
  }

  // ---------- Hoạt ảnh ----------
  const active = {};
  const setActive = (id, on) => {
    active[id] = Math.max(0, (active[id] || 0) + (on ? 1 : -1));
  };
  let lyricLine = 0;
  let lyricT = 0;

  function update(dt, elapsed) {
    disco.rotation.y += dt * 0.8;
    colorLights.forEach((l, i) => {
      const a = elapsed * 0.9 + (i * Math.PI * 2) / 3;
      l.position.set(P.table.x + Math.cos(a) * 5, 3.8, P.table.z + Math.sin(a) * 4);
    });
    bulbs.forEach((m, i) => { m.emissiveIntensity = 0.6 + Math.max(0, Math.sin(elapsed * 3 + i)) * 0.9; });

    // Khói bếp nướng
    const grillOn = true; // bếp than luôn đỏ lửa trong tiệc
    coalMat.emissiveIntensity = 0.5 + Math.sin(elapsed * 5) * 0.15 + (active.party_kitchen ? 0.5 : 0);
    smoke.forEach((s) => {
      const t = (elapsed * (active.party_kitchen ? 0.7 : 0.35) + s.userData.phase) % 1;
      s.position.set(Math.sin(t * 8 + s.userData.phase * 5) * 0.2, 0.3 + t * 1.6, Math.cos(t * 6) * 0.1);
      s.material.opacity = (grillOn ? 0.35 : 0) * (1 - t);
      s.scale.setScalar(0.7 + t * 2);
    });

    // Khói thuốc
    cigSmoke.forEach((s) => {
      const t = (elapsed * 0.3 + s.userData.phase) % 1;
      s.position.set(54.5 + Math.sin(t * 6 + s.userData.phase * 4) * 0.4, 1.6 + t * 1.6, 10.6 + Math.cos(t * 5) * 0.3);
      s.material.opacity = (active.smoking ? 0.4 : 0.12) * (1 - t);
      s.scale.setScalar(0.8 + t * 2.4);
    });

    // Bida: bi lăn khi có người chơi
    const playing = Boolean(active.pool);
    balls.forEach((ball, i) => {
      const v = ball.userData.v;
      if (playing && Math.random() < dt * 0.6) {
        const a = Math.random() * Math.PI * 2;
        v.set(Math.cos(a) * 1.2, Math.sin(a) * 1.2);
      }
      ball.position.x += v.x * dt;
      ball.position.z += v.y * dt;
      const hx = pl.w / 2 - 0.25, hz = pl.l / 2 - 0.25;
      if (Math.abs(ball.position.x) > hx) { v.x *= -1; ball.position.x = Math.sign(ball.position.x) * hx; }
      if (Math.abs(ball.position.z) > hz) { v.y *= -1; ball.position.z = Math.sign(ball.position.z) * hz; }
      v.multiplyScalar(1 - Math.min(1, dt * 0.9));
      if (!playing && v.length() < 0.02 && i === 0) v.set(0, 0);
    });

    // Karaoke
    const singing = Boolean(active.karaoke);
    kLight.intensity = singing ? 6 + Math.sin(elapsed * 4) * 2 : 0;
    lyricT += dt;
    if (lyricT > (singing ? 1.6 : 4)) {
      lyricT = 0;
      if (singing) lyricLine++;
      drawKaraoke(kctx, 768, 384, lyricLine, singing);
      kTex.needsUpdate = true;
    }
    fridgeGlowMat.emissiveIntensity = active.beer_fridge ? 1.0 : 0.55;
  }

  return { root, setActive, update };
}
