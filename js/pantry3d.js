// Phòng Pantry 3D — nằm bên trái phòng MKT (X: -34 → -18), cửa trổ ở tường kệ thành tích.
// Gồm: dãy bếp (tủ lạnh, bồn rửa, bếp từ, lò vi sóng, máy pha cà phê), cây nước,
// bàn ăn chung 6 ghế, góc sofa nghỉ, và quầy trà sữa IPL sát tường trái.
import * as THREE from "three";
import { PANTRY } from "./data.js";
import { makeCanvasTex, getLightWoodTexture, createPlantMesh } from "./world3d.js";

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, ...extra });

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

function createSubwayTileTexture() {
  return makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#d9efe9";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffffff";
    const tw = 32, th = 16;
    for (let r = 0; r < h / th; r++) {
      for (let c = -1; c < w / tw + 1; c++) {
        const x = c * tw + (r % 2 ? tw / 2 : 0);
        ctx.fillRect(x + 1.5, r * th + 1.5, tw - 3, th - 3);
      }
    }
  });
}

function createCheckerTexture(a, b, n = 8) {
  const tex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const s = w / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        ctx.fillStyle = (i + j) % 2 ? a : b;
        ctx.fillRect(i * s, j * s, s, s);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createMenuTexture() {
  return makeCanvasTex(768, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "#7c2d12");
    g.addColorStop(1, "#9a3412");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = "#fef3c7";
    ctx.font = "900 58px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🧋 TRÀ SỮA IPL", w / 2, 78);
    ctx.font = "700 27px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.textAlign = "left";
    const items = [
      ["Trân châu đường đen", "#fbbf24"],
      ["Matcha latte", "#86efac"],
      ["Trà đào cam sả", "#fdba74"],
      ["Hồng trà kem cheese", "#fca5a5"]
    ];
    items.forEach(([t, c], i) => {
      const x = i % 2 === 0 ? 48 : w / 2 + 24;
      const y = 140 + Math.floor(i / 2) * 58;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + 10, y - 9, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff7ed";
      ctx.fillText(t, x + 30, y);
    });
  });
}

function createClockTexture() {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0f766e";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillRect(w / 2 + Math.cos(a) * 46 - 2, h / 2 + Math.sin(a) * 46 - 2, 4, 4);
    }
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2, h / 2 - 34);
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2 + 24, h / 2 + 8);
    ctx.stroke();
  });
}

function createNoteBoardTexture() {
  return makeCanvasTex(256, 192, (ctx, w, h) => {
    ctx.fillStyle = "#c08552";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d9a56b";
    ctx.fillRect(8, 8, w - 16, h - 16);
    const notes = [
      ["#fde047", "Rửa ly sau\nkhi dùng 🙏"],
      ["#f9a8d4", "Thứ 6:\nTrà sữa team!"],
      ["#86efac", "Đồ trong tủ\nghi tên nha"],
      ["#93c5fd", "Sinh nhật\nMai 12/12 🎂"]
    ];
    notes.forEach(([c, t], i) => {
      const x = 18 + (i % 2) * 118;
      const y = 18 + Math.floor(i / 2) * 84;
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 104, 72);
      ctx.fillStyle = "#1f2937";
      ctx.font = "700 14px 'Be Vietnam Pro', Arial, sans-serif";
      t.split("\n").forEach((line, li) => ctx.fillText(line, x + 8, y + 26 + li * 20));
    });
  });
}

// Ly trà sữa nhỏ dùng để trang trí quầy
function createDecorCup(liquidColor) {
  const g = new THREE.Group();
  const cup = cyl(0.1, 0.08, 0.26, new THREE.MeshStandardMaterial({ color: liquidColor, roughness: 0.25, transparent: true, opacity: 0.9 }), 0, 0.13, 0, 12);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.7 }));
  lid.position.y = 0.26;
  const straw = cyl(0.015, 0.015, 0.3, mat("#ec4899"), 0.03, 0.4, 0, 6);
  g.add(cup, lid, straw);
  return g;
}

export function buildPantryRoom(world) {
  const P = PANTRY;
  const root = new THREE.Group();
  world.add(root);

  const W = P.maxX - P.minX; // 16
  const D = 26;
  const cx = P.centerX;

  // ---------- Sàn + tường ----------
  const plate = box(W, 0.44, D, mat("#f4e4d0", { roughness: 0.4 }), cx, -0.22, 0);
  plate.castShadow = false;
  root.add(plate);

  const studGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.07, 10);
  const studs = new THREE.InstancedMesh(studGeo, mat("#ead3b6", { roughness: 0.3 }), 18 * 30);
  const dummy = new THREE.Object3D();
  let k = 0;
  for (let ix = 0; ix < 18; ix++) {
    for (let iz = 0; iz < 30; iz++) {
      dummy.position.set(P.minX + 0.85 + ix * 0.84, 0.035, -D / 2 + 0.8 + iz * 0.84);
      dummy.updateMatrix();
      studs.setMatrixAt(k++, dummy.matrix);
    }
  }
  studs.receiveShadow = true;
  root.add(studs);

  // Sàn gạch bông caro khu bếp
  const checkerTex = createCheckerTexture("#0f766e", "#f8fafc", 8);
  checkerTex.repeat.set(6, 2);
  const kitchenFloor = box(W - 0.5, 0.08, 4.6, new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.4 }), cx, 0.04, -10.6);
  kitchenFloor.castShadow = false;
  root.add(kitchenFloor);

  // Thảm tròn dưới bàn ăn & thảm quầy trà sữa
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.05, 36), mat("#fcd34d", { roughness: 0.9 }));
  rug.position.set(P.table.x, 0.05, P.table.z);
  rug.receiveShadow = true;
  const rugInner = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.055, 36), mat("#fde68a", { roughness: 0.9 }));
  rugInner.position.set(P.table.x, 0.055, P.table.z);
  rugInner.receiveShadow = true;
  const barRug = box(2.4, 0.05, 6.6, mat("#fbcfe8", { roughness: 0.9 }), -29.9, 0.05, 3.7);
  barRug.castShadow = false;
  root.add(rug, rugInner, barRug);

  const wallMat = mat("#e7f6f1", { roughness: 0.34 });
  const tealMat = mat("#0f766e", { roughness: 0.3 });
  const backWall = box(W, 5.4, 0.46, wallMat, cx, 2.7, -D / 2 + 0.23);
  const leftWall = box(0.46, 5.4, D, wallMat, P.minX + 0.23, 2.7, 0);
  const corniceB = box(W, 0.42, 0.56, tealMat, cx, 5.5, -D / 2 + 0.23);
  const corniceL = box(0.56, 0.42, D, tealMat, P.minX + 0.23, 5.5, 0);
  const rimLeft = box(0.28, 0.46, D + 0.4, tealMat, P.minX - 0.08, -0.22, 0);
  root.add(backWall, leftWall, corniceB, corniceL, rimLeft);

  // Gạch ốp tường bếp
  const tileTex = createSubwayTileTexture();
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.repeat.set(5, 1);
  const backsplash = new THREE.Mesh(new THREE.PlaneGeometry(P.counter.x2 - P.counter.x1, 1.3), new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.25 }));
  backsplash.position.set((P.counter.x1 + P.counter.x2) / 2, 1.7, -D / 2 + 0.47);
  root.add(backsplash);

  // Cửa sổ phía trên bồn rửa
  const frameMat = mat("#142645", { roughness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: "#7dd3fc", emissive: "#bae6fd", emissiveIntensity: 0.25, roughness: 0.1, transparent: true, opacity: 0.78 });
  const winX = -28.3;
  root.add(box(3.8, 2.0, 0.2, frameMat, winX, 3.55, -D / 2 + 0.5));
  const pane = box(3.5, 1.72, 0.24, glassMat, winX, 3.55, -D / 2 + 0.5);
  pane.castShadow = false;
  root.add(pane, box(0.12, 1.9, 0.26, frameMat, winX, 3.55, -D / 2 + 0.5));

  // ---------- Tủ lạnh 2 cánh ----------
  const fridge = new THREE.Group();
  fridge.position.set(P.fridge.x, 0, P.fridge.z);
  const steel = new THREE.MeshStandardMaterial({ color: "#d4dbe4", roughness: 0.22, metalness: 0.55 });
  const steelDark = new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.25, metalness: 0.6 });
  fridge.add(box(1.75, 3.5, 1.4, steel, 0, 1.75, 0));
  const fridgeInside = box(1.55, 2.1, 0.06, new THREE.MeshStandardMaterial({ color: "#f8fafc", emissive: "#fef9c3", emissiveIntensity: 0.0 }), 0, 1.2, 0.68);
  fridge.add(fridgeInside);
  // Ngăn đá (trên)
  fridge.add(box(1.7, 1.0, 0.06, steel, 0, 2.95, 0.72));
  fridge.add(box(0.06, 0.6, 0.08, steelDark, 0.62, 2.95, 0.78));
  // Cánh ngăn mát — có bản lề để mở ra khi tương tác
  const fridgeDoor = new THREE.Group();
  fridgeDoor.position.set(-0.85, 0, 0.72);
  const doorPanel = box(1.7, 2.25, 0.08, steel, 0.85, 1.22, 0);
  const doorHandle = box(0.06, 1.0, 0.08, steelDark, 1.47, 1.5, 0.07);
  const magnets = ["#ef4444", "#22c55e", "#3b82f6"].map((c, i) => box(0.14, 0.14, 0.04, mat(c), 0.4 + i * 0.28, 1.9, 0.05));
  const fridgeNote = box(0.36, 0.42, 0.02, mat("#fde047"), 0.9, 1.55, 0.05);
  fridgeDoor.add(doorPanel, doorHandle, fridgeNote, ...magnets);
  fridge.add(fridgeDoor);
  // Đồ bên trong
  ["#f97316", "#22c55e", "#ef4444", "#facc15"].forEach((c, i) => {
    fridge.add(box(0.28, 0.3, 0.28, mat(c), -0.5 + i * 0.33, 0.9 + (i % 2) * 0.7, 0.42));
  });
  tagPoi(fridge, "fridge");
  root.add(fridge);

  // ---------- Dãy tủ bếp ----------
  const counterLen = P.counter.x2 - P.counter.x1;
  const counterCx = (P.counter.x1 + P.counter.x2) / 2;
  const counter = new THREE.Group();
  counter.add(box(counterLen, 0.95, P.counter.depth - 0.08, mat("#f8fafc"), counterCx, 0.475, P.counter.z));
  const topMat = new THREE.MeshStandardMaterial({ map: getLightWoodTexture(), roughness: 0.4 });
  counter.add(box(counterLen + 0.06, 0.1, P.counter.depth + 0.04, topMat, counterCx, 1.0, P.counter.z));
  // Đường chia cánh tủ + tay nắm
  for (let i = 0; i <= 7; i++) {
    const x = P.counter.x1 + 0.2 + i * (counterLen - 0.4) / 7;
    counter.add(box(0.03, 0.85, 0.02, mat("#cbd5e1"), x, 0.48, P.counter.z + P.counter.depth / 2 - 0.03));
    if (i < 7) counter.add(box(0.36, 0.05, 0.05, mat("#0f766e"), x + (counterLen - 0.4) / 14, 0.82, P.counter.z + P.counter.depth / 2));
  }
  // Tủ treo phía trên (khu lò vi sóng + cà phê)
  const upperX1 = -26.4, upperX2 = -21.8;
  counter.add(box(upperX2 - upperX1, 1.2, 0.7, mat("#f8fafc"), (upperX1 + upperX2) / 2, 3.7, -D / 2 + 0.8));
  for (let i = 0; i < 4; i++) {
    const x = upperX1 + 0.6 + i * ((upperX2 - upperX1 - 1.2) / 3);
    counter.add(box(0.05, 0.3, 0.05, mat("#0f766e"), x, 3.3, -D / 2 + 1.18));
  }
  root.add(counter);

  // Bồn rửa + vòi + kệ úp chén
  const sink = new THREE.Group();
  sink.position.set(P.sink.x, 0, P.counter.z);
  sink.add(box(1.25, 0.04, 0.85, mat("#e2e8f0", { metalness: 0.5, roughness: 0.2 }), 0, 1.06, 0.05));
  sink.add(box(1.05, 0.05, 0.65, mat("#64748b", { metalness: 0.4, roughness: 0.25 }), 0, 1.07, 0.05));
  sink.add(cyl(0.04, 0.04, 0.5, steelDark, 0, 1.3, -0.35, 8));
  const spout = cyl(0.035, 0.035, 0.36, steelDark, 0, 1.55, -0.2, 8);
  spout.rotation.x = Math.PI / 2;
  sink.add(spout);
  const sinkWater = cyl(0.025, 0.035, 0.46, new THREE.MeshStandardMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.7, emissive: "#38bdf8", emissiveIntensity: 0.3 }), 0, 1.3, -0.03, 8);
  sinkWater.visible = false;
  sink.add(sinkWater);
  tagPoi(sink, "sink");
  root.add(sink);
  const rack = new THREE.Group();
  rack.position.set(-30.8, 1.05, P.counter.z);
  rack.add(box(0.7, 0.06, 0.5, mat("#94a3b8"), 0, 0.03, 0));
  ["#ffffff", "#bae6fd", "#ffffff", "#fecaca"].forEach((c, i) => {
    const plateM = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 16), mat(c));
    plateM.rotation.x = Math.PI / 2;
    plateM.position.set(-0.24 + i * 0.15, 0.24, 0);
    rack.add(plateM);
  });
  tagPoi(rack, "sink");
  root.add(rack);

  // Bếp từ + ấm đun
  const hob = new THREE.Group();
  hob.position.set(P.hob.x, 0, P.counter.z);
  hob.add(box(1.3, 0.04, 0.8, mat("#0f172a", { roughness: 0.1, metalness: 0.3 }), 0, 1.07, 0.05));
  const hobMat = new THREE.MeshStandardMaterial({ color: "#475569", emissive: "#ef4444", emissiveIntensity: 0.0 });
  [-0.32, 0.32].forEach((ox) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 20), hobMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(ox, 1.1, 0.05);
    hob.add(ring);
  });
  const kettle = new THREE.Group();
  kettle.position.set(0.32, 1.1, 0.05);
  kettle.add(cyl(0.16, 0.19, 0.3, mat("#f97316", { metalness: 0.2 }), 0, 0.15, 0));
  kettle.add(cyl(0.05, 0.05, 0.05, mat("#1f2937"), 0, 0.33, 0, 8));
  const kSpout = cyl(0.025, 0.035, 0.22, mat("#f97316"), 0.2, 0.2, 0, 6);
  kSpout.rotation.z = -0.9;
  kettle.add(kSpout);
  hob.add(kettle);
  // Nồi nhỏ
  hob.add(cyl(0.2, 0.2, 0.2, mat("#cbd5e1", { metalness: 0.6, roughness: 0.2 }), -0.32, 1.2, 0.05));
  tagPoi(hob, "hob");
  root.add(hob);

  // Thớt + rổ trái cây
  root.add(box(0.6, 0.04, 0.4, mat("#d6a46a"), -28.3, 1.07, P.counter.z + 0.1));
  const bowl = new THREE.Group();
  bowl.position.set(-28.3, 1.09, P.counter.z - 0.3);
  bowl.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat("#f8fafc")));
  ["#f97316", "#ef4444", "#facc15", "#22c55e"].forEach((c, i) => {
    const fr = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat(c));
    fr.position.set(Math.cos(i * 1.6) * 0.09, 0.02, Math.sin(i * 1.6) * 0.09);
    bowl.add(fr);
  });
  root.add(bowl);

  // Lò vi sóng
  const micro = new THREE.Group();
  micro.position.set(P.microwave.x, 1.05, P.counter.z);
  micro.add(box(1.05, 0.62, 0.72, mat("#e2e8f0", { metalness: 0.3 }), 0, 0.31, 0));
  micro.add(box(0.68, 0.46, 0.03, mat("#0f172a", { roughness: 0.1 }), -0.12, 0.31, 0.36));
  const microLightMat = new THREE.MeshStandardMaterial({ color: "#fef3c7", emissive: "#fbbf24", emissiveIntensity: 0.0, transparent: true, opacity: 0.0 });
  const microLight = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.4), microLightMat);
  microLight.position.set(-0.12, 0.31, 0.378);
  micro.add(microLight);
  const microDisplayMat = new THREE.MeshStandardMaterial({ color: "#052e16", emissive: "#22c55e", emissiveIntensity: 0.6 });
  micro.add(box(0.2, 0.08, 0.02, microDisplayMat, 0.36, 0.47, 0.37));
  for (let i = 0; i < 3; i++) micro.add(box(0.16, 0.05, 0.02, mat("#64748b"), 0.36, 0.3 - i * 0.09, 0.37));
  tagPoi(micro, "microwave");
  root.add(micro);

  // Nồi cơm điện
  const rice = new THREE.Group();
  rice.position.set(-24.0, 1.05, P.counter.z);
  rice.add(cyl(0.26, 0.24, 0.36, mat("#ffffff"), 0, 0.18, 0, 16));
  rice.add(cyl(0.24, 0.26, 0.1, mat("#ec4899"), 0, 0.41, 0, 16));
  root.add(rice);

  // Máy pha cà phê espresso
  const coffee = new THREE.Group();
  coffee.position.set(P.coffee.x, 1.05, P.counter.z);
  const darkSteel = new THREE.MeshStandardMaterial({ color: "#334155", metalness: 0.5, roughness: 0.25 });
  coffee.add(box(0.85, 0.95, 0.62, darkSteel, 0, 0.475, -0.05));
  coffee.add(box(0.88, 0.12, 0.66, mat("#0d72b9"), 0, 0.98, -0.05));
  coffee.add(box(0.6, 0.06, 0.3, mat("#94a3b8", { metalness: 0.6 }), 0, 0.05, 0.3));
  coffee.add(cyl(0.08, 0.08, 0.12, steelDark, 0, 0.6, 0.3, 10));
  const coffeeLedMat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#38bdf8", emissiveIntensity: 0.4 });
  coffee.add(box(0.3, 0.07, 0.02, coffeeLedMat, 0, 0.82, 0.27));
  coffee.add(cyl(0.07, 0.06, 0.13, mat("#ffffff"), 0, 0.15, 0.3, 10));
  // Hơi nước bốc lên khi đang pha
  const steam = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0 }));
    s.position.set(0, 0.3, 0.3);
    s.userData.phase = i / 4;
    coffee.add(s);
    steam.push(s);
  }
  tagPoi(coffee, "pantry_coffee");
  root.add(coffee);
  // Kệ cốc
  [-21.95, -22.15].forEach((x, i) => root.add(cyl(0.08, 0.07, 0.17, mat(i ? "#f97316" : "#0d72b9"), x, 1.14, P.counter.z - 0.3, 10)));

  // Thùng rác phân loại
  [["#22c55e", -11.6], ["#3b82f6", -12.15]].forEach(([c, z]) => root.add(box(0.42, 0.7, 0.42, mat(c), -21.25, 0.35, z)));

  // ---------- Cây nước nóng lạnh ----------
  const water = new THREE.Group();
  water.position.set(P.water.x, 0, P.water.z);
  water.add(box(0.72, 1.55, 0.6, mat("#f8fafc"), 0, 0.775, 0));
  water.add(box(0.5, 0.35, 0.05, mat("#cbd5e1"), 0, 1.0, 0.31));
  water.add(cyl(0.035, 0.035, 0.08, mat("#ef4444"), -0.12, 1.14, 0.34, 8));
  water.add(cyl(0.035, 0.035, 0.08, mat("#3b82f6"), 0.12, 1.14, 0.34, 8));
  water.add(cyl(0.26, 0.26, 0.6, new THREE.MeshStandardMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.6, roughness: 0.05 }), 0, 1.88, 0, 16));
  water.add(cyl(0.1, 0.24, 0.12, new THREE.MeshStandardMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.6 }), 0, 2.24, 0, 12));
  water.add(cyl(0.06, 0.05, 0.4, mat("#e2e8f0"), 0.42, 1.0, 0.1, 8));
  tagPoi(water, "water");
  root.add(water);

  // ---------- Bàn ăn chung + 6 ghế ----------
  const table = new THREE.Group();
  table.position.set(P.table.x, 0, P.table.z);
  table.add(box(P.table.w, 0.12, P.table.d, topMat, 0, 1.0, 0));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    table.add(box(0.14, 0.95, 0.14, mat("#7c5a3a"), sx * (P.table.w / 2 - 0.25), 0.47, sz * (P.table.d / 2 - 0.2)));
  });
  // Bình hoa + khay
  table.add(cyl(0.12, 0.09, 0.32, mat("#0f766e"), 0, 1.22, 0, 12));
  ["#f472b6", "#facc15", "#fb7185"].forEach((c, i) => {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(c));
    fl.position.set(-0.08 + i * 0.08, 1.45 + (i % 2) * 0.05, 0);
    table.add(fl);
  });
  [-1.4, 0, 1.4].forEach((ox) => {
    [-0.55, 0.55].forEach((oz) => {
      const pl = cyl(0.2, 0.2, 0.025, mat("#ffffff"), ox, 1.075, oz, 16);
      table.add(pl);
    });
  });
  tagPoi(table, "dining");
  root.add(table);

  const chairColors = ["#14b8a6", "#fb7185", "#facc15"];
  const diningSeats = [];
  [-1.4, 0, 1.4].forEach((ox, i) => {
    [-1, 1].forEach((side) => {
      const ch = new THREE.Group();
      const sx = P.table.x + ox;
      const sz = P.table.z + side * 1.9;
      ch.position.set(sx, 0, sz);
      ch.rotation.y = side < 0 ? 0 : Math.PI; // luôn quay mặt vào bàn
      const cm = mat(chairColors[(i + (side > 0 ? 1 : 0)) % 3]);
      ch.add(box(0.62, 0.1, 0.58, cm, 0, 0.55, 0));
      ch.add(box(0.62, 0.62, 0.08, cm, 0, 0.92, -0.26));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => ch.add(box(0.06, 0.52, 0.06, mat("#7c5a3a"), a * 0.25, 0.26, b * 0.22)));
      tagPoi(ch, "dining");
      root.add(ch);
      diningSeats.push({ x: sx, z: sz, rotY: ch.rotation.y });
    });
  });

  // Đèn thả trần trên bàn ăn
  const pendantMats = [];
  [-1.2, 1.2].forEach((ox) => {
    const g = new THREE.Group();
    g.position.set(P.table.x + ox, 0, P.table.z);
    g.add(cyl(0.012, 0.012, 1.6, mat("#1f2937"), 0, 4.6, 0, 4));
    g.add(cyl(0.12, 0.42, 0.4, mat("#0f766e"), 0, 3.65, 0, 16));
    const bm = new THREE.MeshStandardMaterial({ color: "#fffbeb", emissive: "#fde68a", emissiveIntensity: 1.1 });
    pendantMats.push(bm);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), bm);
    bulb.position.y = 3.43;
    g.add(bulb);
    root.add(g);
  });
  const pendantLight = new THREE.PointLight("#ffe8c2", 1.4, 11);
  pendantLight.position.set(P.table.x, 3.2, P.table.z);
  root.add(pendantLight);

  // ---------- Quầy trà sữa IPL (sát tường trái) ----------
  const bar = new THREE.Group();
  const bz = (P.bar.z1 + P.bar.z2) / 2;
  const blen = P.bar.z2 - P.bar.z1;
  bar.position.set(P.bar.x, 0, bz);
  const caramel = mat("#9a5b2e");
  const cream = mat("#fff7ed");
  bar.add(box(P.bar.depth, 1.1, blen, caramel, 0, 0.55, 0));
  bar.add(box(0.05, 0.22, blen - 0.2, mat("#f9a8d4"), P.bar.depth / 2 + 0.01, 0.72, 0));
  bar.add(box(0.05, 0.08, blen - 0.2, mat("#fde68a"), P.bar.depth / 2 + 0.01, 0.45, 0));
  bar.add(box(P.bar.depth + 0.14, 0.1, blen + 0.14, cream, 0, 1.15, 0));
  // 3 bình trà lớn
  const teaColors = ["#a16207", "#65a30d", "#ea580c"];
  teaColors.forEach((c, i) => {
    const dz = -1.8 + i * 0.75;
    bar.add(cyl(0.2, 0.2, 0.55, new THREE.MeshStandardMaterial({ color: "#e0f2fe", transparent: true, opacity: 0.35, roughness: 0.05 }), -0.2, 1.48, dz, 14));
    bar.add(cyl(0.18, 0.18, 0.4, new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 }), -0.2, 1.41, dz, 14));
    bar.add(cyl(0.21, 0.21, 0.05, mat("#1f2937"), -0.2, 1.78, dz, 14));
    bar.add(box(0.06, 0.05, 0.05, mat("#1f2937"), 0.0, 1.28, dz));
  });
  // Hũ trân châu
  bar.add(cyl(0.22, 0.22, 0.45, new THREE.MeshStandardMaterial({ color: "#f1f5f9", transparent: true, opacity: 0.4 }), -0.15, 1.42, 0.6, 14));
  for (let i = 0; i < 14; i++) {
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), mat("#1c1917"));
    pearl.position.set(-0.15 + Math.cos(i * 2.1) * 0.12, 1.25 + Math.floor(i / 5) * 0.07, 0.6 + Math.sin(i * 2.1) * 0.12);
    bar.add(pearl);
  }
  // Máy dập nắp ly + chồng ly + ly mẫu
  bar.add(box(0.45, 0.55, 0.4, mat("#f472b6"), -0.15, 1.48, 1.4));
  bar.add(box(0.3, 0.05, 0.3, mat("#1f2937"), -0.05, 1.32, 1.4));
  for (let i = 0; i < 5; i++) bar.add(cyl(0.1, 0.08, 0.06, new THREE.MeshStandardMaterial({ color: "#fdf2f8", transparent: true, opacity: 0.8 }), 0.25, 1.23 + i * 0.05, 2.3, 10));
  ["#a16207", "#86efac", "#fdba74", "#fca5a5"].forEach((c, i) => {
    const cup = createDecorCup(c);
    cup.position.set(0.38, 1.2, -2.6 + i * 0.28);
    bar.add(cup);
  });
  // Kệ siro phía sau
  bar.add(box(0.4, 2.4, blen, mat("#fde7d1"), -1.6, 1.2 + 0.4, 0));
  [1.5, 2.3].forEach((sy) => {
    bar.add(box(0.5, 0.06, blen, caramel, -1.55, sy, 0));
    for (let i = 0; i < 9; i++) {
      const c = ["#ef4444", "#22c55e", "#f59e0b", "#a855f7", "#ec4899", "#14b8a6"][(i + Math.round(sy)) % 6];
      bar.add(cyl(0.07, 0.07, 0.36, new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.85 }), -1.5, sy + 0.21, -2.6 + i * 0.65, 8));
    }
  });
  tagPoi(bar, "milktea");
  root.add(bar);
  // Bảng menu + đèn
  const menuTex = createMenuTexture();
  const menuMat = new THREE.MeshStandardMaterial({ map: menuTex, emissive: "#ffffff", emissiveMap: menuTex, emissiveIntensity: 0.25, roughness: 0.4 });
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.8), menuMat);
  menu.rotation.y = Math.PI / 2;
  menu.position.set(P.minX + 0.48, 4.05, bz);
  menu.userData.poiId = "milktea";
  root.add(menu);
  [-1.8, 0, 1.8].forEach((oz) => {
    const lamp = new THREE.Group();
    lamp.position.set(P.bar.x + 0.1, 0, bz + oz);
    lamp.add(cyl(0.01, 0.01, 1.4, mat("#1f2937"), 0, 4.75, 0, 4));
    lamp.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat("#f472b6")));
    lamp.children[1].position.y = 3.95;
    lamp.children[1].rotation.x = Math.PI;
    const lb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fde68a", emissiveIntensity: 1.2 }));
    lb.position.y = 3.9;
    lamp.add(lb);
    root.add(lamp);
  });

  // ---------- Góc sofa nghỉ ----------
  const sofa = new THREE.Group();
  sofa.position.set(P.sofa.x, 0, P.sofa.z);
  sofa.rotation.y = -Math.PI / 2; // mặt sofa hướng vào trong phòng (-X)
  const sofaMat = mat("#0f766e", { roughness: 0.6 });
  const cushionMat = mat("#14b8a6", { roughness: 0.7 });
  sofa.add(box(P.sofa.len, 0.4, 1.0, sofaMat, 0, 0.25, 0));
  sofa.add(box(P.sofa.len - 0.5, 0.18, 0.82, cushionMat, 0, 0.53, 0.05));
  sofa.add(box(P.sofa.len, 0.8, 0.24, sofaMat, 0, 0.85, -0.4));
  [-1, 1].forEach((s) => sofa.add(box(0.24, 0.62, 1.0, sofaMat, s * (P.sofa.len / 2 - 0.12), 0.6, 0)));
  [["#facc15", -0.9], ["#fb7185", 0.9]].forEach(([c, x]) => {
    const pillow = box(0.5, 0.42, 0.16, mat(c, { roughness: 0.8 }), x, 0.85, -0.22);
    pillow.rotation.x = -0.2;
    sofa.add(pillow);
  });
  tagPoi(sofa, "sofa");
  root.add(sofa);
  const sTable = new THREE.Group();
  sTable.position.set(P.sofaTable.x, 0, P.sofaTable.z);
  sTable.add(box(0.9, 0.08, 1.6, topMat, 0, 0.55, 0));
  sTable.add(box(0.7, 0.5, 0.08, mat("#7c5a3a"), 0, 0.27, 0));
  sTable.add(box(0.36, 0.03, 0.5, mat("#3b82f6"), 0.1, 0.6, -0.3));
  sTable.add(box(0.36, 0.03, 0.5, mat("#f43f5e"), -0.05, 0.63, -0.25));
  tagPoi(sTable, "sofa");
  root.add(sTable);
  const sofaRug = box(3.0, 0.04, 4.2, mat("#99f6e4", { roughness: 0.9 }), -20.4, 0.05, P.sofa.z);
  sofaRug.castShadow = false;
  root.add(sofaRug);
  // Đèn cây cạnh sofa
  const floorLamp = new THREE.Group();
  floorLamp.position.set(-19.0, 0, -6.4);
  floorLamp.add(cyl(0.25, 0.28, 0.06, mat("#1f2937"), 0, 0.03, 0));
  floorLamp.add(cyl(0.03, 0.03, 2.4, mat("#1f2937"), 0, 1.2, 0, 6));
  floorLamp.add(cyl(0.22, 0.36, 0.45, new THREE.MeshStandardMaterial({ color: "#fef3c7", emissive: "#fde68a", emissiveIntensity: 0.6 }), 0, 2.5, 0));
  root.add(floorLamp);

  // ---------- Trang trí tường trái: đồng hồ + bảng ghim ----------
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshStandardMaterial({ map: createClockTexture() }));
  clock.rotation.y = Math.PI / 2;
  clock.position.set(P.minX + 0.48, 3.9, -6.0);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshStandardMaterial({ map: createNoteBoardTexture(), roughness: 0.6 }));
  board.rotation.y = Math.PI / 2;
  board.position.set(P.minX + 0.48, 2.3, -6.0);
  root.add(clock, board);

  // Cây xanh
  [[-33.0, -8.4, 1.3], [-33.0, 9.6, 1.4], [-19.0, 11.8, 1.3], [-19.1, -1.6, 1.0]].forEach(([x, z, s]) => {
    const p = createPlantMesh(s);
    p.position.set(x, 0, z);
    root.add(p);
  });

  // ---------- Hoạt ảnh thiết bị khi có người dùng ----------
  const active = {};
  const setActive = (poiId, on) => {
    active[poiId] = Math.max(0, (active[poiId] || 0) + (on ? 1 : -1));
  };
  let fridgeAngle = 0;

  function update(dt, elapsed) {
    const targetAngle = active.fridge ? -1.45 : 0;
    fridgeAngle += (targetAngle - fridgeAngle) * Math.min(1, dt * 5);
    fridgeDoor.rotation.y = fridgeAngle;
    fridgeInside.material.emissiveIntensity = Math.min(0.9, Math.abs(fridgeAngle) * 0.7);

    const microOn = Boolean(active.microwave);
    microLightMat.opacity = microOn ? 0.85 : 0.0;
    microLightMat.emissiveIntensity = microOn ? 0.9 + Math.sin(elapsed * 6) * 0.15 : 0;
    microDisplayMat.emissiveIntensity = microOn ? (Math.sin(elapsed * 10) > 0 ? 1.4 : 0.6) : 0.6;

    hobMat.emissiveIntensity += ((active.hob ? 1.2 : 0) - hobMat.emissiveIntensity) * Math.min(1, dt * 3);

    sinkWater.visible = Boolean(active.sink);
    if (sinkWater.visible) sinkWater.scale.x = sinkWater.scale.z = 1 + Math.sin(elapsed * 30) * 0.15;

    const coffeeOn = Boolean(active.pantry_coffee);
    coffeeLedMat.emissiveIntensity = coffeeOn ? 1.2 + Math.sin(elapsed * 8) * 0.4 : 0.4;
    steam.forEach((s) => {
      if (!coffeeOn) {
        s.material.opacity = 0;
        return;
      }
      const t = (elapsed * 0.7 + s.userData.phase) % 1;
      s.position.set(Math.sin(t * 9 + s.userData.phase * 6) * 0.05, 0.3 + t * 0.9, 0.3);
      s.material.opacity = 0.55 * (1 - t);
      s.scale.setScalar(0.6 + t * 1.2);
    });

    menuMat.emissiveIntensity = active.milktea ? 0.45 + Math.sin(elapsed * 4) * 0.12 : 0.25;
  }

  return { root, diningSeats, pendantMats, pendantLight, setActive, update };
}
