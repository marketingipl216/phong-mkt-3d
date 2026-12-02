// Nhân vật LEGO tối ưu cho tòa nhà ~70 người:
// - Mỗi bộ phận chuyển động (2 chân, 2 tay, thân, đầu, tóc) chỉ còn 1 lưới → ~8 draw call / người (bản cũ ~22)
// - Hình học & vật liệu & texture được cache dùng chung giữa mọi nhân vật
// - Áo theo màu logo từng khối (IPL / iCare / iRecovery / iSolution) kèm logo thật in ở ngực
// API trả về giữ nguyên như bản cũ (root, body, pivot tay chân, headGroup, labelDiv…)
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { mergeParts, composeMatrix } from "./batch.js";
import { BRANDS } from "./org.js";

const SKIN = "#ffd12e";
const SHOE = "#1e293b";
const VC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.03 });
const geoCache = new Map();
const texCache = new Map();
const matCache = new Map();
function cached(map, key, make) {
  if (!map.has(key)) map.set(key, make());
  return map.get(key);
}

// ---------- Texture mặt ----------
function createFaceTexture({ glasses = false, eyelashes = false }) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = SKIN;
  ctx.fillRect(0, 0, c.width, c.height);
  const cx = 128;
  const ey = 54;
  ctx.strokeStyle = "#3b2314";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 32, ey - 16);
  ctx.quadraticCurveTo(cx - 22, ey - 22, cx - 12, ey - 16);
  ctx.moveTo(cx + 12, ey - 16);
  ctx.quadraticCurveTo(cx + 22, ey - 22, cx + 32, ey - 16);
  ctx.stroke();
  ctx.fillStyle = "#16181f";
  ctx.beginPath();
  ctx.arc(cx - 21, ey, 6.5, 0, Math.PI * 2);
  ctx.arc(cx + 21, ey, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx - 19, ey - 2.5, 2.2, 0, Math.PI * 2);
  ctx.arc(cx + 23, ey - 2.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (eyelashes) {
    ctx.strokeStyle = "#16181f";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx - 28, ey - 2);
    ctx.lineTo(cx - 33, ey - 6);
    ctx.moveTo(cx + 28, ey - 2);
    ctx.lineTo(cx + 33, ey - 6);
    ctx.stroke();
  }
  if (glasses) {
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(cx - 36, ey - 12, 29, 22, 6);
    ctx.roundRect(cx + 7, ey - 12, 29, 22, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 7, ey - 2);
    ctx.lineTo(cx + 7, ey - 2);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(244, 114, 114, 0.35)";
  ctx.beginPath();
  ctx.ellipse(cx - 32, ey + 15, 7, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 32, ey + 15, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1a1c24";
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(cx, ey + 12, 16, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------- Logo in lên áo (tô 1 màu để nổi trên nền áo) ----------
const logoImgs = {};
function withLogo(src, cb) {
  let rec = logoImgs[src];
  if (!rec) {
    rec = logoImgs[src] = { img: new Image(), ready: false, waiters: [] };
    rec.img.onload = () => {
      rec.ready = true;
      rec.waiters.forEach((f) => f(rec.img));
      rec.waiters = [];
    };
    rec.img.src = src;
  }
  if (rec.ready) cb(rec.img);
  else rec.waiters.push(cb);
}
function drawTintedLogo(ctx, img, ink, x, y, maxW, maxH) {
  const k = Math.min(maxW / img.width, maxH / img.height);
  const w = Math.round(img.width * k);
  const h = Math.round(img.height * k);
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const o = off.getContext("2d");
  o.drawImage(img, 0, 0, w, h);
  o.globalCompositeOperation = "source-in";
  o.fillStyle = ink;
  o.fillRect(0, 0, w, h);
  ctx.drawImage(off, Math.round(x - w / 2), Math.round(y - h / 2));
}

// Texture thân áo. Quy ước: góc trái giữa (u≈0.02,v≈0.5) = màu áo, dải trên cùng (v≈0.97) = màu cổ áo
function torsoTexture(outfit) {
  const key = JSON.stringify(outfit);
  return cached(texCache, `torso|${key}`, () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    if (outfit.style === "suit") {
      ctx.fillStyle = outfit.color;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.moveTo(84, 0); ctx.lineTo(128, 150); ctx.lineTo(172, 0); ctx.fill();
      ctx.fillStyle = outfit.tie || "#dc2626";
      ctx.beginPath(); ctx.moveTo(118, 10); ctx.lineTo(138, 10); ctx.lineTo(134, 120); ctx.lineTo(128, 135); ctx.lineTo(122, 120); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(84, 0); ctx.lineTo(128, 150); ctx.lineTo(172, 0); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      [170, 205].forEach((y) => { ctx.beginPath(); ctx.arc(128, y, 6, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = outfit.color;
      ctx.fillRect(0, 0, 40, 18);
      return tex;
    }
    // Áo đồng phục theo khối (mặc định: IPL)
    const brand = BRANDS[outfit.brand] || BRANDS.ipl;
    const base = brand.color;
    const dark = brand.dark;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, 256, 22);
    // cổ áo chữ V
    ctx.beginPath(); ctx.moveTo(86, 0); ctx.lineTo(128, 52); ctx.lineTo(170, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(100, 0); ctx.lineTo(128, 34); ctx.lineTo(156, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = base;
    ctx.beginPath(); ctx.moveTo(106, 0); ctx.lineTo(128, 26); ctx.lineTo(150, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(0, 238, 256, 18);
    // chữ tạm trong lúc chờ ảnh logo
    ctx.fillStyle = brand.ink;
    ctx.font = "900 34px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(brand.label, 128, 120);
    if (brand.logo) {
      withLogo(brand.logo, (img) => {
        ctx.fillStyle = base;
        ctx.fillRect(10, 64, 236, 110);
        drawTintedLogo(ctx, img, brand.ink, 128, 118, 212, 96);
        tex.needsUpdate = true;
      });
    }
    return tex;
  });
}

function outfitColors(outfit) {
  if (outfit.style === "suit") return { shirt: outfit.color, collar: outfit.color, cuff: null };
  const brand = BRANDS[outfit.brand] || BRANDS.ipl;
  return { shirt: brand.color, collar: brand.dark, cuff: brand.dark };
}

// ---------- Hình học các bộ phận (cache theo màu) ----------
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sleeve: new THREE.CylinderGeometry(0.095, 0.085, 0.25, 10),
  cuff: new THREE.CylinderGeometry(0.092, 0.092, 0.05, 10),
  forearm: new THREE.CylinderGeometry(0.08, 0.075, 0.26, 10),
  hand: new THREE.TorusGeometry(0.075, 0.028, 6, 10, Math.PI * 1.45),
  skirt: new THREE.CylinderGeometry(0.28, 0.4, 0.38, 14),
  head: new THREE.CylinderGeometry(0.27, 0.27, 0.44, 20),
  stud: new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12),
  neck: new THREE.CylinderGeometry(0.13, 0.13, 0.14, 10),
  ring: new THREE.RingGeometry(0.55, 0.74, 28)
};
const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => composeMatrix(x, y, z, rx, ry, rz, sx, sy, sz);

function armGeo(shirt, cuff) {
  return cached(geoCache, `arm|${shirt}|${cuff}`, () => {
    const parts = [
      { geo: G.sleeve, matrix: M(0, -0.125, 0), color: shirt },
      { geo: G.forearm, matrix: M(0, -0.34, 0.04, -0.22), color: SKIN },
      { geo: G.hand, matrix: M(0, -0.48, 0.09, 0, Math.PI / 2, 0.6), color: SKIN }
    ];
    if (cuff) parts.push({ geo: G.cuff, matrix: M(0, -0.235, 0), color: cuff });
    return mergeParts(parts);
  });
}
function legGeo(gender, pants) {
  return cached(geoCache, `leg|${gender}|${pants}`, () => {
    if (gender === "female") {
      return mergeParts([
        { geo: G.box, matrix: M(0, -0.26, 0, 0, 0, 0, 0.2, 0.48, 0.22), color: SKIN },
        { geo: G.box, matrix: M(0, -0.55, 0.03, 0, 0, 0, 0.22, 0.14, 0.28), color: SHOE }
      ]);
    }
    return mergeParts([
      { geo: G.box, matrix: M(0, -0.27, 0, 0, 0, 0, 0.24, 0.54, 0.28), color: pants },
      { geo: G.box, matrix: M(0, -0.57, 0.02, 0, 0, 0, 0.25, 0.08, 0.3), color: SHOE }
    ]);
  });
}
function hipsGeo(gender, pants) {
  return cached(geoCache, `hips|${gender}|${pants}`, () => {
    const parts = [{ geo: G.box, matrix: M(0, 0.66, 0, 0, 0, 0, 0.56, 0.14, 0.3), color: pants }];
    if (gender === "female") parts.push({ geo: G.skirt, matrix: M(0, 0.46, 0, 0, 0, 0, 1.12, 1, 0.78), color: pants });
    return mergeParts(parts);
  });
}
function torsoGeo() {
  return cached(geoCache, "torso", () => {
    const g = new THREE.BoxGeometry(0.62, 0.68, 0.32);
    // mặt trước (+z, 4 đỉnh 16–19) giữ UV gốc; mặt trên → dải cổ áo; các mặt khác → màu áo
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const face = Math.floor(i / 4);
      if (face === 4) continue;
      if (face === 2) uv.setXY(i, 0.5, 0.975);
      else uv.setXY(i, 0.02, 0.5);
    }
    uv.needsUpdate = true;
    return g;
  });
}
function headGeo() {
  return cached(geoCache, "head", () => {
    // mặt (side) dùng UV gốc của trụ; nắp trên/dưới + núm + cổ → điểm màu da (góc texture)
    const head = G.head;
    const sideCount = head.groups[0].count; // số index mặt bên
    const parts = [
      {
        geo: head,
        matrix: M(0, 0, 0, 0, -Math.PI / 2, 0),
        uvFn: (i, U) => (i < (20 + 1) * 2 ? [U.getX(i), U.getY(i)] : [0.02, 0.06])
      },
      { geo: G.stud, matrix: M(0, 0.25, 0), uv: [0.02, 0.06] },
      { geo: G.neck, matrix: M(0, -0.22, 0), uv: [0.02, 0.06] }
    ];
    void sideCount;
    return mergeParts(parts, { withColor: false });
  });
}
function hairGeo(style, color) {
  return cached(geoCache, `hair|${style}|${color}`, () => {
    const parts = [];
    const add = (geo, m) => parts.push({ geo, matrix: m, color });
    add(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), M(0, 0.08, 0));
    const sph = (r) => new THREE.SphereGeometry(r, 8, 8);
    if (style === "curly") {
      [[-0.22, 0.22, 0.14], [0, 0.29, 0.16], [0.22, 0.22, 0.14], [-0.25, 0.16, -0.05], [0.25, 0.16, -0.05], [0, 0.28, -0.1], [-0.14, 0.26, 0.22], [0.14, 0.26, 0.22]]
        .forEach(([x, y, z]) => add(sph(0.11), M(x, y, z)));
    } else if (style === "wavyLong") {
      add(G.box, M(-0.27, -0.08, -0.04, 0, 0, 0, 0.14, 0.56, 0.34));
      add(G.box, M(0.27, -0.08, -0.04, 0, 0, 0, 0.14, 0.56, 0.34));
      add(G.box, M(0, -0.08, -0.22, 0, 0, 0, 0.56, 0.58, 0.18));
    } else if (style === "bun") {
      add(sph(0.16), M(0, 0.36, -0.14));
      add(G.box, M(0, 0.02, -0.22, 0, 0, 0, 0.5, 0.32, 0.16));
    } else if (style === "bob") {
      add(G.box, M(-0.27, -0.02, -0.02, 0, 0, 0, 0.12, 0.44, 0.38));
      add(G.box, M(0.27, -0.02, -0.02, 0, 0, 0, 0.12, 0.44, 0.38));
      add(G.box, M(0, -0.02, -0.22, 0, 0, 0, 0.56, 0.44, 0.18));
      add(G.box, M(0, 0.17, 0.24, 0, 0, 0, 0.46, 0.12, 0.12));
    } else if (style === "ponytail") {
      add(new THREE.CylinderGeometry(0.08, 0.13, 0.48, 8), M(0, 0.02, -0.34, 0.45));
    } else if (style === "spiky" || style === "messy") {
      const cone = new THREE.ConeGeometry(0.13, 0.22, 7);
      add(cone, M(0.06, 0.34, 0.14, 0.35));
      add(cone, M(-0.1, 0.33, 0.1, 0, 0, 0.35));
      if (style === "messy") add(cone, M(0.16, 0.3, -0.05, -0.3, 0, -0.4));
    } else {
      add(G.box, M(0.03, 0.24, 0.14, 0, 0, -0.1, 0.46, 0.13, 0.24));
    }
    return mergeParts(parts);
  });
}
function headsetGeo() {
  return cached(geoCache, "headset", () => {
    const dark = "#1e293b";
    return mergeParts([
      { geo: new THREE.TorusGeometry(0.32, 0.035, 6, 16, Math.PI), matrix: M(0, 0.1, 0), color: dark },
      { geo: new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), matrix: M(-0.32, 0, 0, 0, 0, Math.PI / 2), color: dark },
      { geo: new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), matrix: M(0.32, 0, 0, 0, 0, Math.PI / 2), color: dark },
      { geo: G.box, matrix: M(-0.28, -0.08, 0.14, 0, 0, 0, 0.025, 0.025, 0.26), color: dark },
      { geo: new THREE.SphereGeometry(0.035, 6, 6), matrix: M(-0.22, -0.09, 0.26), color: "#da2633" }
    ]);
  });
}
function mugGeo() {
  return cached(geoCache, "mug", () => mergeParts([
    { geo: new THREE.CylinderGeometry(0.085, 0.075, 0.17, 10), matrix: M(0, 0, 0), color: "#0d72b9" },
    { geo: new THREE.CircleGeometry(0.07, 10), matrix: M(0, 0.086, 0, -Math.PI / 2), color: "#4a2c18" },
    { geo: new THREE.TorusGeometry(0.045, 0.015, 6, 10), matrix: M(0.085, 0, 0), color: "#ffffff" }
  ]));
}

function faceMat(look) {
  const k = `${look.glasses ? 1 : 0}${look.eyelashes ? 1 : 0}`;
  return cached(matCache, `face|${k}`, () => new THREE.MeshStandardMaterial({ map: createFaceTexture(look), roughness: 0.24, metalness: 0.02 }));
}
function torsoMat(outfit) {
  return cached(matCache, `torso|${JSON.stringify(outfit)}`, () => new THREE.MeshStandardMaterial({ map: torsoTexture(outfit), roughness: 0.32, metalness: 0.04 }));
}
function ringMat(color) {
  return cached(matCache, `ring|${color}`, () => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false }));
}

function mesh(geo, mat, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  return m;
}

export function createLegoMinifigure(member, statusColor) {
  const look = member.appearance || {};
  const outfit = look.outfit && look.outfit.style !== "icare" ? look.outfit : { style: "brand", brand: member.brand || "ipl" };
  const colors = outfitColors(outfit);
  const gender = look.gender === "female" ? "female" : "male";
  const pants = look.pantsColor || "#d5be9a";

  const root = new THREE.Group();
  root.userData = { type: "member", memberId: member.id };

  // Vòng chọn nhân vật (ẩn khi không phải người chơi)
  const selectionRing = new THREE.Mesh(G.ring, ringMat(member.accent || "#0ea5e9"));
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.03;
  selectionRing.visible = false;
  root.add(selectionRing);

  const body = new THREE.Group();
  root.add(body);
  body.add(mesh(hipsGeo(gender, pants), VC));

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.15, 0.62, 0);
  leftLegPivot.add(mesh(legGeo(gender, pants), VC));
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.15, 0.62, 0);
  rightLegPivot.add(mesh(legGeo(gender, pants), VC));
  body.add(leftLegPivot, rightLegPivot);

  const torso = mesh(torsoGeo(), torsoMat(outfit));
  torso.position.y = 1.06;
  torso.receiveShadow = true;
  body.add(torso);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.38, 1.32, 0);
  leftArmPivot.add(mesh(armGeo(colors.shirt, colors.cuff), VC));
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.38, 1.32, 0);
  rightArmPivot.add(mesh(armGeo(colors.shirt, colors.cuff), VC));

  const heldCoffee = mesh(mugGeo(), VC, false);
  heldCoffee.position.set(0, -0.5, 0.16);
  heldCoffee.visible = false;
  rightArmPivot.add(heldCoffee);
  body.add(leftArmPivot, rightArmPivot);

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.66;
  headGroup.add(mesh(headGeo(), faceMat(look)));
  headGroup.add(mesh(hairGeo(look.hairStyle || "shortNeat", look.hairColor || "#2b1d17"), VC));
  if (look.headset) headGroup.add(mesh(headsetGeo(), VC, false));
  body.add(headGroup);

  root.traverse((obj) => {
    obj.userData.memberId = member.id;
  });

  // Nhãn tên nổi 3D — kèm chip phòng ban để phân biệt người trùng tên
  const brand = BRANDS[member.brand] || null;
  const labelDiv = document.createElement("div");
  labelDiv.className = "lego-name-bubble";
  labelDiv.dataset.memberId = member.id;
  const deptChip = member.deptShort && member.dept !== "mkt"
    ? `<span class="bubble-dept" style="background:${brand ? brand.color : "#475569"};color:${brand && member.brand === "isolution" ? "#2f2400" : "#fff"}">${member.deptShort}</span>`
    : "";
  labelDiv.innerHTML = `
    <div class="speech-3d" id="speech3d-${member.id}"></div>
    <div class="bubble-card">
      <span class="bubble-live-tag" id="livetag-${member.id}">LIVE</span>
      <span class="bubble-status-dot" id="dot3d-${member.id}" style="background:${statusColor}"></span>
      <div class="bubble-name">${member.name}${deptChip}</div>
      <div class="bubble-role" style="background:${member.badgeColor}">${member.role}</div>
    </div>
  `;
  const labelObj = new CSS2DObject(labelDiv);
  labelObj.position.set(0, 3.35, 0);
  root.add(labelObj);

  return { root, body, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot, heldCoffee, headGroup, selectionRing, labelDiv, labelObj };
}
