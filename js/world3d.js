import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { POIS_3D } from "./data.js";

export function makeCanvasTex(width, height, drawFn) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createLightWoodTexture() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#e3c18f";
    ctx.fillRect(0, 0, w, h);
    // Subtle natural light-oak wood grain streaks
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(180, 134, 78, 0.14)" : "rgba(255, 240, 214, 0.16)";
      const y = (i / 42) * h;
      ctx.fillRect(0, y, w, 3 + (i % 3));
    }
    ctx.strokeStyle = "rgba(160, 118, 68, 0.16)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 16 + i * 32);
      ctx.bezierCurveTo(w * 0.3, 10 + i * 32, w * 0.7, 22 + i * 32, w, 16 + i * 32);
      ctx.stroke();
    }
  });
}

let sharedWoodTex = null;
export function getLightWoodTexture() {
  if (!sharedWoodTex) sharedWoodTex = createLightWoodTexture();
  return sharedWoodTex;
}

function createOnAirTexture(isLive = true) {
  return makeCanvasTex(320, 96, (ctx, w, h) => {
    ctx.fillStyle = isLive ? "#dc2626" : "#334155";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    ctx.fillStyle = isLive ? "#fde047" : "#94a3b8";
    ctx.beginPath();
    ctx.arc(46, h / 2, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 40px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(isLive ? "ON AIR" : "OFF AIR", 78, h / 2 + 2);
  });
}

function createLiveCommentScreenTexture() {
  return makeCanvasTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f97316";
    ctx.fillRect(0, 0, w, 26);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 13px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.fillText("🔴 LIVE • CHỢ TECH • 1.4K", 10, 18);

    ctx.fillStyle = "#fef3c7";
    ctx.font = "600 12px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.fillText("💬 Minh: Laptop này giá sao ạ?", 12, 52);
    ctx.fillText("💬 Linh: Tư vấn giúp mình nhé ❤️", 12, 78);
    ctx.fillText("💬 Hùng: Quá xịn Chợ Tech ơi 🔥", 12, 104);
    ctx.fillStyle = "#fb923c";
    ctx.fillRect(12, 122, 155, 24);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 12px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.fillText("DEAL HOT HÔM NAY ⚡", 20, 138);
  });
}

function createIplWallLogoTexture() {
  return makeCanvasTex(640, 280, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#0d72b9";
    ctx.font = "900 120px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("IPL®", w / 2, 165);
    ctx.font = "700 32px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.fillText("Information Power Link", w / 2, 232);
  });
}

function createWikiBoardTexture() {
  return makeCanvasTex(420, 420, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);

    ctx.fillStyle = "#142645";
    ctx.font = "900 44px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("WIKI TEAM", w / 2, 82);

    ctx.fillStyle = "#da2633";
    ctx.fillRect(72, 102, w - 144, 6);

    const items = ["Be Professional", "Be Creative", "Be Together"];
    ctx.textAlign = "left";
    ctx.font = "700 34px 'Be Vietnam Pro', Arial, sans-serif";
    items.forEach((txt, i) => {
      const y = 178 + i * 76;
      ctx.strokeStyle = "#da2633";
      ctx.lineWidth = 6;
      ctx.strokeRect(48, y - 28, 30, 30);
      ctx.beginPath();
      ctx.moveTo(54, y - 12);
      ctx.lineTo(62, y - 3);
      ctx.lineTo(75, y - 22);
      ctx.stroke();

      ctx.fillStyle = "#142645";
      ctx.fillText(txt, 96, y);
    });
  });
}

function createTogetherStandeeTexture() {
  return makeCanvasTex(320, 440, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#142645";
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = "#142645";
    ctx.textAlign = "center";
    ctx.font = "900 42px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.fillText("Together", w / 2, 92);
    ctx.fillText("We Grow", w / 2, 144);

    // Red bar chart
    const bars = [55, 88, 125, 168];
    bars.forEach((bh, i) => {
      ctx.fillStyle = i % 2 === 0 ? "#da2633" : "#1e3a8a";
      ctx.fillRect(46 + i * 60, 385 - bh, 42, bh);
    });

    // Upward red trend arrow
    ctx.strokeStyle = "#da2633";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(46, 310);
    ctx.lineTo(130, 265);
    ctx.lineTo(200, 232);
    ctx.lineTo(268, 182);
    ctx.stroke();
  });
}

function createPartitionChartTexture() {
  return makeCanvasTex(360, 300, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    // Growth line chart top
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(40, 125);
    ctx.lineTo(115, 92);
    ctx.lineTo(185, 108);
    ctx.lineTo(290, 42);
    ctx.stroke();

    // Pie chart bottom-left
    const cx = 110, cy = 220, r = 52;
    const slices = [
      { a: 0, b: 2.2, c: "#da2633" },
      { a: 2.2, b: 4.3, c: "#2563eb" },
      { a: 4.3, b: Math.PI * 2, c: "#22c55e" }
    ];
    slices.forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, s.a, s.b);
      ctx.fillStyle = s.c;
      ctx.fill();
    });

    // Metric lines bottom-right
    ctx.fillStyle = "#cbd5e1";
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(190, 184 + i * 22, 120 - i * 12, 10);
    }
  });
}

function createMonitorScreenTexture(theme = "seo") {
  return makeCanvasTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = theme === "seo" ? "#0f172a" : "#eff6ff";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#142645";
    ctx.fillRect(0, 0, w, 24);

    if (theme === "seo") {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(18, 42, 95, 10);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(18, 62, 140, 10);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(18, 82, 80, 10);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(145 + i * 18, 138 - (i + 1) * 16, 12, (i + 1) * 16);
      }
    } else if (theme === "design") {
      ctx.fillStyle = "#60a5fa";
      ctx.fillRect(24, 38, 140, 96);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(135, 65, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1e3a8a";
      ctx.beginPath();
      ctx.moveTo(30, 134);
      ctx.lineTo(78, 76);
      ctx.lineTo(120, 134);
      ctx.fill();
      // Tool palette
      ["#da2633", "#2563eb", "#22c55e", "#f59e0b"].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(184, 42 + i * 24, 44, 16);
      });
    } else if (theme === "video") {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(18, 34, 220, 66);
      ctx.fillStyle = "#da2633";
      ctx.fillRect(18, 110, 120, 14);
      ctx.fillStyle = "#8b5cf6";
      ctx.fillRect(48, 130, 160, 14);
    } else if (theme === "leader") {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i === 4 ? "#da2633" : "#2563eb";
        ctx.fillRect(32 + i * 38, 138 - (28 + i * 20), 24, 28 + i * 20);
      }
      ctx.strokeStyle = "#da2633";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(30, 108);
      ctx.lineTo(222, 42);
      ctx.stroke();
    } else {
      // Content / CSKH
      ctx.fillStyle = "#cbd5e1";
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(22, 42 + i * 20, 195 - (i % 2) * 35, 10);
      }
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(22, 136, 68, 12);
    }
  });
}

export function createPlantMesh(scale = 1) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * scale, 0.17 * scale, 0.34 * scale, 10),
    new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.3 })
  );
  pot.position.y = 0.17 * scale;
  pot.castShadow = true;
  g.add(pot);

  const leafMat = new THREE.MeshStandardMaterial({ color: "#22a047", roughness: 0.35 });
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 0.38 * scale, 0.08 * scale), leafMat);
    leaf.position.set(Math.cos(angle) * 0.14 * scale, 0.48 * scale, Math.sin(angle) * 0.14 * scale);
    leaf.rotation.z = -Math.cos(angle) * 0.45;
    leaf.rotation.x = Math.sin(angle) * 0.45;
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

export function createOfficeChair(color = "#c82333") {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.4 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 12), darkMat);
  base.position.y = 0.04;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.44, 10), darkMat);
  stem.position.y = 0.28;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.64), mat);
  seat.position.y = 0.54;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.72, 0.12), mat);
  back.position.set(0, 0.92, -0.27);
  back.castShadow = true;

  g.add(base, stem, seat, back);
  return g;
}

function createMonitor(screenTex, screenMats) {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.35 });
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: new THREE.Color("#ffffff"),
    emissiveMap: screenTex,
    emissiveIntensity: 0.18,
    roughness: 0.2
  });
  screenMats.push(screenMat);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.14), darkMat);
  stand.position.y = 0.12;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.24), darkMat);
  base.position.y = 0.02;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.6, 0.08), darkMat);
  frame.position.y = 0.52;
  frame.castShadow = true;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.5), screenMat);
  screen.position.set(0, 0.52, 0.045);

  g.add(stand, base, frame, screen);
  return g;
}

function createLaptop(screenTex, screenMats) {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.35 });
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: new THREE.Color("#ffffff"),
    emissiveMap: screenTex,
    emissiveIntensity: 0.22,
    roughness: 0.2
  });
  screenMats.push(screenMat);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.46), darkMat);
  base.position.y = 0.025;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.04), darkMat);
  lid.position.set(0, 0.23, -0.21);
  lid.rotation.x = -0.22;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.36), screenMat);
  screen.position.set(0, 0.23, -0.185);
  screen.rotation.x = -0.22;

  g.add(base, lid, screen);
  return g;
}

export function createDesk(width, depth, accentColor = "#f8fafc") {
  const g = new THREE.Group();
  // Warm Light Oak Wood tabletop!
  const topMat = new THREE.MeshStandardMaterial({
    map: getLightWoodTexture(),
    roughness: 0.42,
    metalness: 0.02
  });
  const bodyMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.32 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, depth), topMat);
  top.position.y = 0.96;
  top.castShadow = true;
  top.receiveShadow = true;

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, depth - 0.1), bodyMat);
  legL.position.set(-width / 2 + 0.16, 0.46, 0);
  legL.castShadow = true;
  legL.receiveShadow = true;

  const legR = legL.clone();
  legR.position.x = width / 2 - 0.16;

  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(width - 0.3, 0.72, 0.12), bodyMat);
  backPanel.position.set(0, 0.54, depth / 2 - 0.12);
  backPanel.castShadow = true;

  g.add(top, legL, legR, backPanel);
  return g;
}

function createIplRobot() {
  const g = new THREE.Group();
  g.userData = { type: "poi", poiId: "robot" };

  const whiteMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.2, metalness: 0.08 });
  const iplBlueMat = new THREE.MeshStandardMaterial({ color: "#0d72b9", roughness: 0.25 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    roughness: 0.15,
    metalness: 0.3
  });
  const cyanGlow = new THREE.MeshBasicMaterial({ color: "#38bdf8" });

  // Legs
  const footL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.45, 12), iplBlueMat);
  footL.position.set(-0.22, 0.225, 0);
  const footR = footL.clone();
  footR.position.x = 0.22;

  // Body
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.75, 18), whiteMat);
  torso.position.y = 0.8;
  torso.castShadow = true;

  // Chest official blue IPL badge
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.08), iplBlueMat);
  chest.position.set(0, 0.84, 0.42);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.66), whiteMat);
  head.position.y = 1.56;
  head.castShadow = true;

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.08), visorMat);
  visor.position.set(0, 1.56, 0.32);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), cyanGlow);
  eyeL.position.set(-0.18, 1.6, 0.36);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.18;

  // Ear pods & antenna
  const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 12), iplBlueMat);
  earL.rotation.z = Math.PI / 2;
  earL.position.set(-0.52, 1.56, 0);
  const earR = earL.clone();
  earR.position.x = 0.52;

  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8), iplBlueMat);
  ant.position.set(0, 2.02, 0);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), iplBlueMat);
  antTip.position.set(0, 2.16, 0);

  // Waving right arm pivot
  const waveArm = new THREE.Group();
  waveArm.position.set(-0.52, 1.05, 0);
  const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.42, 6, 10), whiteMat);
  armMesh.position.y = 0.22;
  const handMesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), new THREE.MeshStandardMaterial({ color: "#fbbf24" }));
  handMesh.position.y = 0.46;
  waveArm.add(armMesh, handMesh);
  waveArm.rotation.z = 0.55;

  const otherArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.42, 6, 10), whiteMat);
  otherArm.position.set(0.55, 0.82, 0);
  otherArm.rotation.z = -0.35;

  g.add(footL, footR, torso, chest, head, visor, eyeL, eyeR, earL, earR, ant, antTip, waveArm, otherArm);
  g.traverse((o) => { o.userData.poiId = "robot"; });
  return { group: g, waveArm };
}

export function buildIplOfficeWorld(scene, opts = {}) {
  const world = new THREE.Group();
  scene.add(world);

  const texLoader = new THREE.TextureLoader();
  const screenMats = [];
  const poiMarkers = [];

  // 1. Dual-Room Foundation:
  //    - Phòng MKT IPL: X in [-18, +18] (width 36)
  //    - Phòng Chợ Tech Studio: X in [+18, +34] (width 16)
  //    - Combined Z in [-13, +13] (depth 26)
  const floorW = 36;
  const studioW = 16;
  const floorD = 26;
  const totalW = floorW + studioW; // 52

  // Invisible unified floor raycast plane covering ALL 3 rooms (Pantry + MKT + Studio) for Click-to-Move!
  const pantryW = 16;
  const floorPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(totalW + pantryW + 24, floorD),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.set((studioW - pantryW + 24) / 2, 0.05, 0); // phủ -34..58 (Pantry → Party Room)
  world.add(floorPlane);

  // Phòng MKT Baseplate (Pastel Blue LEGO slab)
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(floorW, 0.44, floorD),
    new THREE.MeshStandardMaterial({ color: "#cbe3f6", roughness: 0.34, metalness: 0.03 })
  );
  basePlate.position.set(0, -0.22, 0);
  basePlate.receiveShadow = true;
  world.add(basePlate);

  // Phòng Chợ Tech Studio Baseplate (Warm Cream-Amber LEGO slab)
  const studioPlate = new THREE.Mesh(
    new THREE.BoxGeometry(studioW, 0.44, floorD),
    new THREE.MeshStandardMaterial({ color: "#fce8c5", roughness: 0.34, metalness: 0.03 })
  );
  studioPlate.position.set(floorW / 2 + studioW / 2, -0.22, 0); // X = +26
  studioPlate.receiveShadow = true;
  world.add(studioPlate);

  // Outer Trim around entire dual-room complex
  const rimMat = new THREE.MeshStandardMaterial({ color: "#64748b", roughness: 0.45 });
  const rimFront = new THREE.Mesh(new THREE.BoxGeometry(totalW + pantryW + 0.4, 0.46, 0.28), rimMat);
  rimFront.position.set((studioW - pantryW) / 2, -0.22, floorD / 2 + 0.08);
  const rimRight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.46, floorD + 0.4), new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.35 }));
  rimRight.position.set(floorW / 2 + studioW + 0.08, -0.22, 0);
  world.add(rimFront, rimRight);

  // Instanced LEGO Studs across MKT floor
  const studGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.07, 10);
  const studMat = new THREE.MeshStandardMaterial({ color: "#bfd9ef", roughness: 0.28, metalness: 0.04 });
  const cols = 42;
  const rows = 30;
  const studMesh = new THREE.InstancedMesh(studGeo, studMat, cols * rows);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let ix = 0; ix < cols; ix++) {
    for (let iz = 0; iz < rows; iz++) {
      dummy.position.set(-floorW / 2 + 0.8 + ix * 0.84, 0.035, -floorD / 2 + 0.8 + iz * 0.84);
      dummy.updateMatrix();
      studMesh.setMatrixAt(idx++, dummy.matrix);
    }
  }
  studMesh.receiveShadow = true;
  world.add(studMesh);

  // Instanced Warm Amber LEGO Studs across Chợ Tech Studio floor
  const sCols = 18;
  const studioStudMat = new THREE.MeshStandardMaterial({ color: "#f6d59e", roughness: 0.3 });
  const studioStudMesh = new THREE.InstancedMesh(studGeo, studioStudMat, sCols * rows);
  let sIdx = 0;
  for (let ix = 0; ix < sCols; ix++) {
    for (let iz = 0; iz < rows; iz++) {
      dummy.position.set(floorW / 2 + 0.85 + ix * 0.84, 0.035, -floorD / 2 + 0.8 + iz * 0.84);
      dummy.updateMatrix();
      studioStudMesh.setMatrixAt(sIdx++, dummy.matrix);
    }
  }
  studioStudMesh.receiveShadow = true;
  world.add(studioStudMesh);

  // MASSIVE CEMENT GREY WALKWAYS (#9199A1) throughout MKT Room & connecting into Chợ Tech Studio!
  const cementMat = new THREE.MeshStandardMaterial({ color: "#9199a1", roughness: 0.68, metalness: 0.03 });
  const cementLightMat = new THREE.MeshStandardMaterial({ color: "#aeb6be", roughness: 0.65, metalness: 0.02 });

  const walkwayCenter = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.08, 21.0), cementMat);
  walkwayCenter.position.set(0.0, 0.04, 0.4);
  walkwayCenter.receiveShadow = true;

  // Extended cross walkway going ALL THE WAY through the wide open doorway into Chợ Tech Studio!
  const walkwayCross = new THREE.Mesh(new THREE.BoxGeometry(42.5, 0.08, 5.4), cementMat);
  walkwayCross.position.set(5.5, 0.04, -2.4);
  walkwayCross.receiveShadow = true;

  const walkwayFront = new THREE.Mesh(new THREE.BoxGeometry(25.0, 0.08, 2.8), cementMat);
  walkwayFront.position.set(0.6, 0.04, 10.2);
  walkwayFront.receiveShadow = true;

  const centerLane = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.085, 11.2), cementLightMat);
  centerLane.position.set(2.8, 0.042, -0.4);
  centerLane.receiveShadow = true;

  world.add(walkwayCenter, walkwayCross, walkwayFront, centerLane);

  // 2. Walls (MKT Room + Orange-Yellow Chợ Tech Studio + Open Archway Divider)
  const wallMat = new THREE.MeshStandardMaterial({ color: "#f3f7fc", roughness: 0.34 });
  const iplBlueMat = new THREE.MeshStandardMaterial({ color: "#0d72b9", roughness: 0.28 });
  const orangeWallMat = new THREE.MeshStandardMaterial({ color: "#fff4df", roughness: 0.34 });
  const orangeAccentMat = new THREE.MeshStandardMaterial({ color: "#f7941d", roughness: 0.26 });
  const yellowAccentMat = new THREE.MeshStandardMaterial({ color: "#fbbf24", roughness: 0.28 });
  const frameMat = new THREE.MeshStandardMaterial({ color: "#142645", roughness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#7dd3fc",
    emissive: "#bae6fd",
    emissiveIntensity: 0.25,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78
  });

  // Back wall MKT (-Z)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(floorW, 5.4, 0.46), wallMat);
  backWall.position.set(0, 2.7, -floorD / 2 + 0.23);
  backWall.receiveShadow = true;
  world.add(backWall);

  // Left wall MKT (-X) — trổ cửa sang phòng Pantry tại Z: 5.2 → 9.2 (vị trí cũ của kệ thành tích)
  const doorZ1 = 5.2;
  const doorZ2 = 9.2;
  const doorH = 3.9;
  const lwX = -floorW / 2 + 0.23;
  const leftWallA = new THREE.Mesh(new THREE.BoxGeometry(0.46, 5.4, doorZ1 + floorD / 2), wallMat);
  leftWallA.position.set(lwX, 2.7, (-floorD / 2 + doorZ1) / 2);
  const leftWallB = new THREE.Mesh(new THREE.BoxGeometry(0.46, 5.4, floorD / 2 - doorZ2), wallMat);
  leftWallB.position.set(lwX, 2.7, (doorZ2 + floorD / 2) / 2);
  const leftWallLintel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 5.4 - doorH, doorZ2 - doorZ1), wallMat);
  leftWallLintel.position.set(lwX, doorH + (5.4 - doorH) / 2, (doorZ1 + doorZ2) / 2);
  [leftWallA, leftWallB, leftWallLintel].forEach((w) => { w.receiveShadow = true; w.castShadow = true; world.add(w); });

  // Khung cửa Pantry (viền xanh mint) + biển tên phía phòng MKT
  const doorTrimMat = new THREE.MeshStandardMaterial({ color: "#14b8a6", roughness: 0.3 });
  [doorZ1, doorZ2].forEach((zz) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.62, doorH, 0.18), doorTrimMat);
    post.position.set(lwX, doorH / 2, zz);
    world.add(post);
  });
  const doorTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, doorZ2 - doorZ1 + 0.18), doorTrimMat);
  doorTop.position.set(lwX, doorH, (doorZ1 + doorZ2) / 2);
  world.add(doorTop);
  const pantrySignTex = makeCanvasTex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = "#0f766e";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = "#0f766e";
    ctx.font = "900 62px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(opts.leftDoorSign || "PANTRY  🧋", w / 2, h / 2 + 4);
  });
  const pantrySign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.8),
    new THREE.MeshStandardMaterial({ map: pantrySignTex, roughness: 0.3 })
  );
  pantrySign.rotation.y = Math.PI / 2;
  pantrySign.position.set(lwX + 0.25, doorH + 0.75, (doorZ1 + doorZ2) / 2);
  world.add(pantrySign);
  // Thảm chùi chân trước cửa
  const doorMat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 3.4), new THREE.MeshStandardMaterial({ color: "#0f766e", roughness: 0.8 }));
  doorMat.position.set(-16.6, 0.06, (doorZ1 + doorZ2) / 2);
  doorMat.receiveShadow = true;
  world.add(doorMat);

  // Official IPL Ocean-Blue LEGO cornice along MKT walls
  const blueTopL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 16.5), iplBlueMat);
  blueTopL.position.set(-floorW / 2 + 0.23, 5.5, -4.5);
  const blueTopB = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.42, 0.55), iplBlueMat);
  blueTopB.position.set(-floorW / 2 + 6.25, 5.5, -floorD / 2 + 0.23);
  world.add(blueTopL, blueTopB);

  // Panoramic Window Panels on MKT back wall
  [-9.0, -1.2, 14.4].forEach((wx) => {
    const winW = wx === 14.4 ? 5.2 : 6.4;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(winW, 3.1, 0.2), frameMat);
    frame.position.set(wx, 3.15, -floorD / 2 + 0.48);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.32, 2.76, 0.24), glassMat);
    pane.position.set(wx, 3.15, -floorD / 2 + 0.48);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.0, 0.26), frameMat);
    mullion.position.set(wx, 3.15, -floorD / 2 + 0.48);
    world.add(frame, pane, mullion);
  });

  // 3. REAL OFFICIAL IPL® LOGO SIGN on Left Wall (loaded from assets/logo-ipl.png!)
  const iplLogoTex = texLoader.load("./assets/logo-ipl.png");
  iplLogoTex.colorSpace = THREE.SRGBColorSpace;
  iplLogoTex.anisotropy = 4;

  const iplSignFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.1, 8.2), iplBlueMat);
  iplSignFrame.position.set(-floorW / 2 + 0.5, 3.1, -4.5);
  world.add(iplSignFrame);

  const iplSignBg = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 3.8, 7.9),
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.25 })
  );
  iplSignBg.position.set(-floorW / 2 + 0.55, 3.1, -4.5);
  world.add(iplSignBg);

  const iplSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 3.3),
    new THREE.MeshStandardMaterial({ map: iplLogoTex, transparent: true, roughness: 0.22, side: THREE.DoubleSide })
  );
  iplSign.rotation.y = Math.PI / 2;
  iplSign.position.set(-floorW / 2 + 0.62, 3.1, -4.5);
  world.add(iplSign);

  // =========================================================================
  // NEW ADJACENT ROOM: CHỢ TECH STUDIO (LIVESTREAM — ORANGE & YELLOW THEME!)
  // =========================================================================
  const studioCenterX = floorW / 2 + studioW / 2; // +26

  // Divider wall between MKT & Chợ Tech Studio at X = +18 with HUGE 8-unit open archway (Z: -6.2 to +1.8)
  const divBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 5.4, 6.8), wallMat);
  divBack.position.set(18, 2.7, -9.6);
  divBack.castShadow = true;
  divBack.receiveShadow = true;

  const divFront = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.4, 11.2), wallMat); // Low half-wall in front so visibility stays airy!
  divFront.position.set(18, 1.2, 7.4);
  divFront.castShadow = true;
  divFront.receiveShadow = true;

  const divFrontTrim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 11.2), orangeAccentMat);
  divFrontTrim.position.set(18, 2.48, 7.4);

  // Overhead archway lintel connecting the two rooms
  const archHeader = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.15, 8.2), orangeAccentMat);
  archHeader.position.set(18, 4.85, -2.2);
  world.add(divBack, divFront, divFrontTrim, archHeader);

  // Chợ Tech Studio Back Wall (-Z, warm orange-cream with vibrant orange-yellow top cornice)
  const studioBackWall = new THREE.Mesh(new THREE.BoxGeometry(studioW, 5.4, 0.46), orangeWallMat);
  studioBackWall.position.set(studioCenterX, 2.7, -floorD / 2 + 0.23);
  studioBackWall.receiveShadow = true;
  world.add(studioBackWall);

  const studioTopCornice = new THREE.Mesh(new THREE.BoxGeometry(studioW + 0.4, 0.44, 0.56), orangeAccentMat);
  studioTopCornice.position.set(studioCenterX, 5.5, -floorD / 2 + 0.23);
  const studioYellowStripe = new THREE.Mesh(new THREE.BoxGeometry(studioW, 0.36, 0.5), yellowAccentMat);
  studioYellowStripe.position.set(studioCenterX, 0.32, -floorD / 2 + 0.25);
  world.add(studioTopCornice, studioYellowStripe);

  // Official Chợ Tech Logo Livestream Backdrop Wall (loaded from assets/logo-chotech.png with exact aspect ratio!)
  const choTechLogoTex = texLoader.load("./assets/logo-chotech.png");
  choTechLogoTex.colorSpace = THREE.SRGBColorSpace;
  choTechLogoTex.anisotropy = 4;
  // Trim top/bottom whitespace of the 1:1 PNG so the wide Chợ Tech wordmark renders huge & undistorted!
  choTechLogoTex.repeat.set(0.92, 0.38);
  choTechLogoTex.offset.set(0.04, 0.31);

  const backdropFrame = new THREE.Mesh(new THREE.BoxGeometry(10.8, 4.1, 0.16), orangeAccentMat);
  backdropFrame.position.set(studioCenterX, 2.75, -floorD / 2 + 0.52);
  world.add(backdropFrame);

  const backdropBg = new THREE.Mesh(
    new THREE.BoxGeometry(10.3, 3.7, 0.12),
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.25 })
  );
  backdropBg.position.set(studioCenterX, 2.75, -floorD / 2 + 0.58);
  world.add(backdropBg);

  const backdropLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 3.5),
    new THREE.MeshStandardMaterial({ map: choTechLogoTex, transparent: true, roughness: 0.22 })
  );
  backdropLogo.position.set(studioCenterX, 2.75, -floorD / 2 + 0.66);
  backdropLogo.userData.poiId = "chotech";
  world.add(backdropLogo);

  // Glowing ON AIR Sign right above the Chợ Tech backdrop!
  const onAirOnTex = createOnAirTexture(true);
  const onAirOffTex = createOnAirTexture(false);
  const onAirMat = new THREE.MeshStandardMaterial({
    map: onAirOnTex,
    emissive: new THREE.Color("#ef4444"),
    emissiveMap: onAirOnTex,
    emissiveIntensity: 0.75,
    roughness: 0.2
  });
  const onAirSign = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 0.18), onAirMat);
  onAirSign.position.set(studioCenterX, 5.15, -floorD / 2 + 0.6);
  onAirSign.userData.poiId = "chotech";
  world.add(onAirSign);

  // Orange-Yellow Livestream Stage Carpet Platform
  const liveStageMat = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 0.12, 8.2),
    new THREE.MeshStandardMaterial({ color: "#f7941d", roughness: 0.32 })
  );
  liveStageMat.position.set(studioCenterX, 0.06, -5.8);
  liveStageMat.receiveShadow = true;
  const liveStageInner = new THREE.Mesh(
    new THREE.BoxGeometry(9.4, 0.13, 7.4),
    new THREE.MeshStandardMaterial({ color: "#fde68a", roughness: 0.35 })
  );
  liveStageInner.position.set(studioCenterX, 0.065, -5.8);
  liveStageInner.receiveShadow = true;
  world.add(liveStageMat, liveStageInner);

  // Livestream Host Desk (Light Wood top + vibrant Orange front!)
  const liveDesk = createDesk(5.0, 1.5, "#f7941d");
  liveDesk.position.set(studioCenterX, 0.06, -4.5);
  liveDesk.traverse((o) => { o.userData.poiId = "chotech"; });
  world.add(liveDesk);

  // 2 Livestream Host Chairs behind the table facing camera (+Z)
  const liveChair1 = createOfficeChair("#f7941d");
  liveChair1.position.set(studioCenterX - 1.2, 0.06, -6.2);
  const liveChair2 = createOfficeChair("#fbbf24");
  liveChair2.position.set(studioCenterX + 1.2, 0.06, -6.2);
  world.add(liveChair1, liveChair2);

  // Tech Demo Products on Livestream Desk (Laptop, Router Box, Broadcast Mic)
  const liveCommentTex = createLiveCommentScreenTexture();
  const demoLaptop = createLaptop(liveCommentTex, screenMats);
  demoLaptop.position.set(studioCenterX - 1.3, 1.09, -4.45);
  demoLaptop.rotation.y = Math.PI;
  const demoBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.45, 0.65),
    new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.25, metalness: 0.2 })
  );
  demoBox.position.set(studioCenterX + 1.15, 1.31, -4.5);
  demoBox.castShadow = true;
  const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), frameMat);
  micStand.position.set(studioCenterX, 1.35, -4.3);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.4 }));
  micHead.position.set(studioCenterX, 1.66, -4.3);
  world.add(demoLaptop, demoBox, micStand, micHead);

  // Glowing LED Ring Light + Livestream Camera Rig facing the Host Desk!
  const ringLightGroup = new THREE.Group();
  ringLightGroup.position.set(studioCenterX, 0, 0.4);
  const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.3, 10), frameMat);
  standPole.position.y = 1.15;
  const standFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.08, 14), frameMat);
  standFoot.position.y = 0.04;
  const ringLightMat = new THREE.MeshStandardMaterial({
    color: "#fffbeb",
    emissive: new THREE.Color("#fde047"),
    emissiveIntensity: 1.4,
    roughness: 0.1
  });
  const ringTorus = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.075, 12, 28), ringLightMat);
  ringTorus.position.y = 2.45;
  const liveCam = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.34, 0.4), frameMat);
  liveCam.position.set(0, 2.45, 0.08);
  ringLightGroup.add(standPole, standFoot, ringTorus, liveCam);
  ringLightGroup.traverse((o) => { o.userData.poiId = "chotech"; });
  world.add(ringLightGroup);

  // 2 Studio Softboxes flanking the Livestream Stage
  [-3.8, 3.8].forEach((ox) => {
    const sb = new THREE.Group();
    sb.position.set(studioCenterX + ox, 0, -0.6);
    sb.rotation.y = ox < 0 ? 0.55 : -0.55;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 8), frameMat);
    pole.position.y = 1.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.4), frameMat);
    head.position.y = 2.45;
    const diffuser = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 0.72),
      new THREE.MeshBasicMaterial({ color: "#fef9c3" })
    );
    diffuser.position.set(0, 2.45, -0.21);
    diffuser.rotation.y = Math.PI;
    sb.add(pole, head, diffuser);
    world.add(sb);
  });

  // Live Studio Warm Spotlight (toggled by ON AIR button!)
  const studioSpotLight = new THREE.PointLight("#ffedd5", 2.2, 18);
  studioSpotLight.position.set(studioCenterX, 4.4, -3.2);
  world.add(studioSpotLight);

  // Chợ Tech Orange-Yellow Product Display Shelf on Right Edge (X = +32.4)
  const techShelf = new THREE.Group();
  techShelf.position.set(32.4, 0, -5.0);
  const tsBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.0, 6.2), orangeAccentMat);
  tsBody.position.y = 1.5;
  tsBody.castShadow = true;
  const tsBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 5.8), new THREE.MeshStandardMaterial({ color: "#fff7ed", roughness: 0.3 }));
  tsBack.position.set(-0.56, 1.5, 0);
  techShelf.add(tsBody, tsBack);
  [-1.9, 0, 1.9].forEach((tz, i) => {
    const item = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.45, 0.85),
      new THREE.MeshStandardMaterial({ color: i === 1 ? "#0d72b9" : "#1e293b", roughness: 0.25 })
    );
    item.position.set(-0.25, 3.22, tz);
    techShelf.add(item);
  });
  techShelf.traverse((o) => { o.userData.poiId = "chotech"; });
  world.add(techShelf);

  // =========================================================================
  // MKT ROOM FURNITURE & PROPS
  // =========================================================================

  // 4. WIKI TEAM Whiteboard on Back-Right Wall
  const wikiBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 3.2, 0.16),
    [wallMat, wallMat, wallMat, wallMat, new THREE.MeshStandardMaterial({ map: createWikiBoardTexture(), roughness: 0.25 }), wallMat]
  );
  wikiBoard.position.set(9.0, 3.05, -floorD / 2 + 0.52);
  wikiBoard.userData.poiId = "wiki";
  world.add(wikiBoard);

  // 5. Left Trophy & Brand Shelf (spacious front-left corner)
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-16.4, 0, 11.3);
  const shelfBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.7, 2.8), frameMat);
  shelfBody.position.y = 1.35;
  shelfBody.castShadow = true;
  shelfGroup.add(shelfBody);

  const whiteFrontMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.25 });
  const lowerDrawer = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 2.5), whiteFrontMat);
  lowerDrawer.position.set(0.59, 0.55, 0);
  shelfGroup.add(lowerDrawer);

  const cubbyBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 2.5), new THREE.MeshStandardMaterial({ color: "#dbeafe", roughness: 0.35 }));
  cubbyBack.position.set(0.58, 1.82, 0);
  shelfGroup.add(cubbyBack);

  const goldMat = new THREE.MeshStandardMaterial({ color: "#fbbf24", roughness: 0.2, metalness: 0.72 });
  [-0.75, 0.75].forEach((tz) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.52, 12), goldMat);
    cup.position.set(0.15, 2.96, tz);
    cup.castShadow = true;
    shelfGroup.add(cup);
  });
  const midTrophy = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.44, 12), goldMat);
  midTrophy.position.set(0.66, 1.62, 0);
  shelfGroup.add(midTrophy);

  shelfGroup.traverse((o) => { o.userData.poiId = "trophies"; });
  world.add(shelfGroup);

  // 6. All 4 Spacious Team Desk Clusters (Light Oak Wood tops!)
  const seoScreen = createMonitorScreenTexture("seo");
  const contentScreen = createMonitorScreenTexture("content");
  const designScreen = createMonitorScreenTexture("design");
  const videoScreen = createMonitorScreenTexture("video");
  const leaderScreen = createMonitorScreenTexture("leader");

  // --- SEO DƯƠNG ---
  const deskDuong = createDesk(2.6, 1.3);
  deskDuong.position.set(-9.0, 0, -8.2);
  world.add(deskDuong);
  const monD1 = createMonitor(seoScreen, screenMats);
  monD1.position.set(-9.55, 1.03, -8.1);
  monD1.rotation.y = Math.PI;
  const monD2 = createMonitor(seoScreen, screenMats);
  monD2.position.set(-8.45, 1.03, -8.1);
  monD2.rotation.y = Math.PI;
  world.add(monD1, monD2);
  const chairDuong = createOfficeChair("#0d72b9");
  chairDuong.position.set(-9.0, 0, -10.0);
  world.add(chairDuong);

  // --- SEO THẢO + MAI ---
  const deskSeoContent = createDesk(5.8, 1.3);
  deskSeoContent.position.set(2.4, 0, -7.8);
  world.add(deskSeoContent);
  const lapThao = createLaptop(contentScreen, screenMats);
  lapThao.position.set(0.6, 1.03, -7.8);
  lapThao.rotation.y = Math.PI;
  const monMai = createMonitor(contentScreen, screenMats);
  monMai.position.set(4.2, 1.03, -7.7);
  monMai.rotation.y = Math.PI;
  world.add(lapThao, monMai);
  const chairThao = createOfficeChair("#0d72b9");
  chairThao.position.set(0.6, 0, -9.6);
  const chairMai = createOfficeChair("#0d72b9");
  chairMai.position.set(4.2, 0, -9.6);
  world.add(chairThao, chairMai);

  // --- MEDIA NỮ + CHINH ---
  const deskMedia = createDesk(5.6, 1.3);
  deskMedia.position.set(-10.5, 0, 2.8);
  world.add(deskMedia);
  const monNu = createMonitor(designScreen, screenMats);
  monNu.position.set(-12.2, 1.03, 2.95);
  monNu.rotation.y = Math.PI;
  const monChinh = createMonitor(videoScreen, screenMats);
  monChinh.position.set(-8.8, 1.03, 2.95);
  monChinh.rotation.y = Math.PI;
  world.add(monNu, monChinh);
  const chairNu = createOfficeChair("#0d72b9");
  chairNu.position.set(-12.2, 0, 1.0);
  const chairChinh = createOfficeChair("#0d72b9");
  chairChinh.position.set(-8.8, 0, 1.0);
  world.add(chairNu, chairChinh);

  // Studio Camera on Tripod tucked neatly beside Chinh
  const studioGroup = new THREE.Group();
  studioGroup.position.set(-6.2, 0, 3.6);
  const darkMat = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.35 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), darkMat);
    leg.position.set(Math.cos(a) * 0.22, 0.7, Math.sin(a) * 0.22);
    leg.rotation.z = Math.cos(a) * 0.28;
    leg.rotation.x = -Math.sin(a) * 0.28;
    studioGroup.add(leg);
  }
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.38, 0.44), darkMat);
  camBody.position.set(0, 1.52, 0);
  camBody.castShadow = true;
  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.26, 14), darkMat);
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, 1.52, 0.3);
  const recLightMat = new THREE.MeshStandardMaterial({
    color: "#ef4444",
    emissive: new THREE.Color("#ef4444"),
    emissiveIntensity: 0.15,
    roughness: 0.2
  });
  const recLed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), recLightMat);
  recLed.position.set(0.22, 1.66, 0.2);
  studioGroup.add(camBody, camLens, recLed);
  studioGroup.traverse((o) => { o.userData.poiId = "studio"; });
  world.add(studioGroup);

  // --- NEW INTERACTIVE 3D COFFEE BAR (Back-left corner X = -15.1, Z = -11.7) ---
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(-15.1, 0, -11.7);
  const coffeeCounter = createDesk(3.2, 1.4, "#ffffff");
  coffeeGroup.add(coffeeCounter);
  const espressoMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.25, metalness: 0.35 });
  const espressoBody = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.65), espressoMat);
  espressoBody.position.set(-0.6, 1.46, 0);
  espressoBody.castShadow = true;
  const espressoAccent = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 0.68), iplBlueMat);
  espressoAccent.position.set(-0.6, 1.84, 0);
  coffeeGroup.add(espressoBody, espressoAccent);
  // 3 stacked coffee mugs on counter
  [0.35, 0.72, 1.08].forEach((mx, i) => {
    const cMug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.09, 0.2, 10),
      i === 1 ? orangeAccentMat : iplBlueMat
    );
    cMug.position.set(mx, 1.13, 0.1);
    coffeeGroup.add(cMug);
  });
  coffeeGroup.traverse((o) => { o.userData.poiId = "coffee"; });
  world.add(coffeeGroup);

  // --- CSKH VIỆT + HOÀNG ---
  const deskCskh = createDesk(5.6, 1.3);
  deskCskh.position.set(10.5, 0, 2.4);
  world.add(deskCskh);
  const monViet = createMonitor(seoScreen, screenMats);
  monViet.position.set(8.8, 1.03, 2.55);
  monViet.rotation.y = Math.PI;
  const monHoang = createMonitor(contentScreen, screenMats);
  monHoang.position.set(12.2, 1.03, 2.55);
  monHoang.rotation.y = Math.PI;
  world.add(monViet, monHoang);
  const chairViet = createOfficeChair("#0d72b9");
  chairViet.position.set(8.8, 0, 0.6);
  const chairHoang = createOfficeChair("#0d72b9");
  chairHoang.position.set(12.2, 0, 0.6);
  world.add(chairViet, chairHoang);

  // --- LEADER TRÍ (Facing INWARD -Z, huge open plaza all around!) ---
  const deskTri = createDesk(2.8, 1.3);
  deskTri.position.set(0.0, 0, 6.2);
  world.add(deskTri);
  const lapTri = createLaptop(leaderScreen, screenMats);
  lapTri.position.set(-0.1, 1.03, 6.3);
  world.add(lapTri);
  const chairTri = createOfficeChair("#142645");
  chairTri.position.set(0.0, 0, 8.1);
  chairTri.rotation.y = Math.PI;
  world.add(chairTri);

  // Blue IPL Mug on Trí's desk
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 10), iplBlueMat);
  mug.position.set(0.95, 1.12, 6.4);
  world.add(mug);

  // Freestanding Chart Partition beside Trí
  const partBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.9, 1.65),
    [new THREE.MeshStandardMaterial({ map: createPartitionChartTexture(), roughness: 0.28 }), wallMat, wallMat, wallMat, wallMat, wallMat]
  );
  partBoard.position.set(1.65, 0.95, 6.15);
  partBoard.castShadow = true;
  world.add(partBoard);

  // 7. "Together We Grow" Front Standee Easel
  const standeeGroup = new THREE.Group();
  standeeGroup.position.set(-6.8, 0, 8.6);
  standeeGroup.rotation.y = 0.28;
  const standeePanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 1.72, 0.1),
    [frameMat, frameMat, frameMat, frameMat, new THREE.MeshStandardMaterial({ map: createTogetherStandeeTexture(), roughness: 0.25 }), frameMat]
  );
  standeePanel.position.y = 1.0;
  standeePanel.rotation.x = -0.18;
  standeePanel.castShadow = true;
  const standeeBackLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.1), frameMat);
  standeeBackLeg.position.set(0, 0.74, -0.35);
  standeeBackLeg.rotation.x = 0.35;
  standeeGroup.add(standeePanel, standeeBackLeg);
  standeeGroup.traverse((o) => { o.userData.poiId = "standee"; });
  world.add(standeeGroup);

  // 8. Cute Animated 3D IPL Robot in Back-Right Corner of MKT Room
  const robot = createIplRobot();
  robot.group.position.set(15.0, 0, -9.5);
  robot.group.rotation.y = -0.55;
  world.add(robot.group);

  // 9. Potted LEGO Greenery tucked cleanly along outer walls (including Chợ Tech Studio!)
  [
    [-16.4, 1.5, 1.3],
    [-4.5, -11.6, 1.35],
    [12.0, -11.5, 1.25],
    [20.0, -11.2, 1.3],
    [32.2, 9.5, 1.35],
    [1.05, 5.9, 0.7]
  ].forEach(([px, pz, sc]) => {
    const p = createPlantMesh(sc);
    p.position.set(px, px === 1.05 ? 1.03 : 0, pz);
    world.add(p);
  });

  // 10. Floating 3D POI Pins (CSS2DObject) — tòa nhà nhiều tầng tự tạo ghim theo tầng (opts.pins = false)
  (opts.pins === false ? [] : POIS_3D).forEach((poi) => {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "poi-3d-pin" + (poi.id === "chotech" ? " poi-chotech" : "") + (poi.pantry ? " poi-pantry" : "") + (poi.id === "milktea" ? " poi-milktea" : "") + (poi.party ? " poi-party" : "");
    pin.dataset.poiId = poi.id;
    pin.innerHTML = `<span>${poi.icon}</span><span>${poi.label}</span>`;
    const obj = new CSS2DObject(pin);
    obj.position.set(
      poi.x,
      poi.pinY ?? (poi.id === "wiki" ? 5.15 : poi.id === "chotech" ? 4.35 : poi.id === "trophies" ? 3.55 : 2.65),
      poi.z
    );
    world.add(obj);
    poiMarkers.push({ poi, element: pin, obj });
  });

  // 11. Click-to-Move Floor Target Marker
  const targetMarker = new THREE.Group();
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.56, 28),
    new THREE.MeshBasicMaterial({ color: "#0ea5e9", side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.14;
  const targetDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 18),
    new THREE.MeshBasicMaterial({ color: "#f7941d", side: THREE.DoubleSide })
  );
  targetDot.rotation.x = -Math.PI / 2;
  targetDot.position.y = 0.15;
  targetMarker.add(targetRing, targetDot);
  targetMarker.visible = false;
  world.add(targetMarker);

  return {
    world,
    floorPlane,
    robot,
    screenMats,
    glassMat,
    poiMarkers,
    targetMarker,
    livestream: {
      onAirMat,
      onAirOnTex,
      onAirOffTex,
      ringLightMat,
      studioSpotLight,
      isLive: true
    },
    studioCam: {
      recLightMat,
      isRecording: false
    }
  };
}
