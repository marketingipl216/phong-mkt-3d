import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

function createFaceTexture({ glasses = false, eyelashes = false }) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");

  // Classic LEGO yellow head
  ctx.fillStyle = "#ffd12e";
  ctx.fillRect(0, 0, c.width, c.height);

  // Center of front face is around x = 128
  const cx = 128;
  const ey = 54;

  // Eyebrows
  ctx.strokeStyle = "#3b2314";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 32, ey - 16);
  ctx.quadraticCurveTo(cx - 22, ey - 22, cx - 12, ey - 16);
  ctx.moveTo(cx + 12, ey - 16);
  ctx.quadraticCurveTo(cx + 22, ey - 22, cx + 32, ey - 16);
  ctx.stroke();

  // Eyes
  ctx.fillStyle = "#16181f";
  ctx.beginPath();
  ctx.arc(cx - 21, ey, 6.5, 0, Math.PI * 2);
  ctx.arc(cx + 21, ey, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Eye shine dots
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx - 19, ey - 2.5, 2.2, 0, Math.PI * 2);
  ctx.arc(cx + 23, ey - 2.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Optional eyelashes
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

  // Optional glasses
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

  // Cheerful rosy cheeks
  ctx.fillStyle = "rgba(244, 114, 114, 0.35)";
  ctx.beginPath();
  ctx.ellipse(cx - 32, ey + 15, 7, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 32, ey + 15, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm LEGO smile
  ctx.strokeStyle = "#1a1c24";
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(cx, ey + 12, 16, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIplPoloTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  // Official IPL Ocean Blue uniform shirt (#0D72B9)
  ctx.fillStyle = "#0d72b9";
  ctx.fillRect(0, 0, 256, 256);

  // Subtle darker navy-blue collar with crisp white trim
  ctx.fillStyle = "#09548c";
  ctx.fillRect(0, 0, 256, 28);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 24, 256, 5);

  // Polo placket & buttons
  ctx.fillStyle = "#0a5e9c";
  ctx.fillRect(116, 28, 24, 64);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(128, 50, 4, 0, Math.PI * 2);
  ctx.arc(128, 72, 4, 0, Math.PI * 2);
  ctx.fill();

  // Official white IPL logo mark on left chest
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 38px 'Be Vietnam Pro', Arial, sans-serif";
  ctx.fillText("IPL", 158, 108);
  ctx.font = "700 13px 'Be Vietnam Pro', Arial, sans-serif";
  ctx.fillText("®", 216, 86);

  // Clean bottom hem line
  ctx.fillStyle = "#09548c";
  ctx.fillRect(0, 236, 256, 20);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let sharedPoloTex = null;
function getPoloTexture() {
  if (!sharedPoloTex) sharedPoloTex = createIplPoloTexture();
  return sharedPoloTex;
}

function buildHairMesh(style, color) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.04 });
  const group = new THREE.Group();

  // Main hair cap
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mat
  );
  cap.position.y = 0.08;
  cap.castShadow = true;
  group.add(cap);

  if (style === "curly") {
    const offsets = [
      [-0.22, 0.22, 0.14], [0, 0.29, 0.16], [0.22, 0.22, 0.14],
      [-0.25, 0.16, -0.05], [0.25, 0.16, -0.05], [0, 0.28, -0.1],
      [-0.14, 0.26, 0.22], [0.14, 0.26, 0.22]
    ];
    offsets.forEach(([x, y, z]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mat);
      puff.position.set(x, y, z);
      group.add(puff);
    });
  } else if (style === "wavyLong") {
    const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.34), mat);
    leftSide.position.set(-0.27, -0.08, -0.04);
    const rightSide = leftSide.clone();
    rightSide.position.x = 0.27;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.18), mat);
    back.position.set(0, -0.08, -0.22);
    group.add(leftSide, rightSide, back);
  } else if (style === "bun") {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), mat);
    bun.position.set(0, 0.36, -0.14);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.16), mat);
    back.position.set(0, 0.02, -0.22);
    group.add(bun, back);
  } else if (style === "bob") {
    const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.38), mat);
    leftSide.position.set(-0.27, -0.02, -0.02);
    const rightSide = leftSide.clone();
    rightSide.position.x = 0.27;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.18), mat);
    back.position.set(0, -0.02, -0.22);
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.12), mat);
    bangs.position.set(0, 0.17, 0.24);
    group.add(leftSide, rightSide, back, bangs);
  } else if (style === "ponytail") {
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.48, 10), mat);
    tail.position.set(0, 0.02, -0.34);
    tail.rotation.x = 0.45;
    group.add(tail);
  } else if (style === "spiky" || style === "messy") {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 8), mat);
    tuft.position.set(0.06, 0.34, 0.14);
    tuft.rotation.x = 0.35;
    const tuft2 = tuft.clone();
    tuft2.position.set(-0.1, 0.33, 0.1);
    tuft2.rotation.z = 0.35;
    group.add(tuft, tuft2);
  } else {
    // shortNeat (Trí)
    const swoop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.24), mat);
    swoop.position.set(0.03, 0.24, 0.14);
    swoop.rotation.z = -0.1;
    group.add(swoop);
  }

  return group;
}

function buildHeadsetMesh() {
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.35, metalness: 0.25 });
  const accentMat = new THREE.MeshStandardMaterial({ color: "#da2633", roughness: 0.3 });
  const group = new THREE.Group();

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 18, Math.PI), darkMat);
  band.position.y = 0.1;
  group.add(band);

  const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), darkMat);
  cupL.rotation.z = Math.PI / 2;
  cupL.position.set(-0.32, 0.0, 0);
  const cupR = cupL.clone();
  cupR.position.x = 0.32;
  group.add(cupL, cupR);

  const micArm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.26), darkMat);
  micArm.position.set(-0.28, -0.08, 0.14);
  const micTip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), accentMat);
  micTip.position.set(-0.22, -0.09, 0.26);
  group.add(micArm, micTip);

  return group;
}

// Áo vest / sơ mi cho nhân vật khách (lãnh đạo) — khác áo polo IPL của team MKT
function createOutfitTexture(base, tie, style) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  if (style === "suit") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(84, 0);
    ctx.lineTo(128, 150);
    ctx.lineTo(172, 0);
    ctx.fill();
    ctx.fillStyle = tie;
    ctx.beginPath();
    ctx.moveTo(118, 10);
    ctx.lineTo(138, 10);
    ctx.lineTo(134, 120);
    ctx.lineTo(128, 135);
    ctx.lineTo(122, 120);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(84, 0);
    ctx.lineTo(128, 150);
    ctx.lineTo(172, 0);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    [170, 205].forEach((y) => { ctx.beginPath(); ctx.arc(128, y, 6, 0, Math.PI * 2); ctx.fill(); });
  } else if (style === "icare") {
    // Áo đồng phục iCare60: trắng, viền cổ đỏ, logo ngực trái
    ctx.fillStyle = tie;
    ctx.fillRect(0, 0, 256, 14);
    ctx.beginPath();
    ctx.moveTo(78, 0); ctx.lineTo(128, 58); ctx.lineTo(178, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.moveTo(98, 0); ctx.lineTo(128, 36); ctx.lineTo(158, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(0, 248, 256, 8);
    const tex0 = new THREE.CanvasTexture(c);
    tex0.colorSpace = THREE.SRGBColorSpace;
    const img = new Image();
    img.onload = () => {
      const w = 200;
      const h = (img.height / img.width) * w;
      ctx.drawImage(img, 28, 92, w, h);
      tex0.needsUpdate = true;
    };
    img.src = "assets/logo-icare60.png";
    return tex0;
  } else {
    // sơ mi: cổ áo + hàng cúc + túi ngực
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(90, 0); ctx.lineTo(128, 40); ctx.lineTo(166, 0); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(125, 40, 6, 216);
    for (let y = 70; y < 256; y += 45) { ctx.beginPath(); ctx.arc(128, y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 4;
    ctx.strokeRect(160, 80, 50, 50);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLegoMinifigure(member, statusColor) {
  const root = new THREE.Group();
  root.userData = { type: "member", memberId: member.id };

  const yellowMat = new THREE.MeshStandardMaterial({ color: "#ffd12e", roughness: 0.25, metalness: 0.03 });
  const outfit = member.appearance.outfit || null; // { style: "suit"|"shirt", color, tie }
  const shirtBlueMat = new THREE.MeshStandardMaterial({ color: outfit ? outfit.color : "#0d72b9", roughness: 0.3, metalness: 0.03 });
  const collarBlueMat = new THREE.MeshStandardMaterial({ color: outfit ? (outfit.style === "icare" ? outfit.tie : outfit.color) : "#09548c", roughness: 0.28, metalness: 0.04 });
  const cuffMat = outfit && outfit.style === "icare" ? new THREE.MeshStandardMaterial({ color: outfit.tie, roughness: 0.3 }) : null;
  const khakiMat = new THREE.MeshStandardMaterial({ color: member.appearance.pantsColor || "#d5be9a", roughness: 0.36, metalness: 0.02 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.35 });
  const torsoMat = new THREE.MeshStandardMaterial({
    map: outfit ? createOutfitTexture(outfit.color, outfit.tie || "#b91c1c", outfit.style) : getPoloTexture(),
    roughness: 0.32,
    metalness: 0.04
  });
  const isFemale = member.appearance.gender === "female";

  // Ground Selection / Control Ring
  const ringGeo = new THREE.RingGeometry(0.55, 0.74, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: member.accent,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.0
  });
  const selectionRing = new THREE.Mesh(ringGeo, ringMat);
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.03;
  root.add(selectionRing);

  // Inner Body Container (so bounce/sit height animates independently of ring)
  const body = new THREE.Group();
  root.add(body);

  // Hips / Waist + Beige Khaki Skirt for Females!
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.3), khakiMat);
  hips.position.y = 0.66;
  hips.castShadow = true;
  body.add(hips);

  if (isFemale) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.38, 16), khakiMat);
    skirt.scale.set(1.12, 1, 0.78);
    skirt.position.y = 0.46;
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    body.add(skirt);
  }

  // Left & Right Articulated Legs (Khaki trousers for male; lower legs + shoes under beige skirt for female)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.15, 0.62, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.15, 0.62, 0);

  if (isFemale) {
    const legUpperGeo = new THREE.BoxGeometry(0.2, 0.48, 0.22);
    const shoeGeo = new THREE.BoxGeometry(0.22, 0.14, 0.28);

    const lLeg = new THREE.Mesh(legUpperGeo, yellowMat);
    lLeg.position.y = -0.26;
    lLeg.castShadow = true;
    const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
    lShoe.position.set(0, -0.55, 0.03);
    leftLegPivot.add(lLeg, lShoe);

    const rLeg = new THREE.Mesh(legUpperGeo, yellowMat);
    rLeg.position.y = -0.26;
    rLeg.castShadow = true;
    const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rShoe.position.set(0, -0.55, 0.03);
    rightLegPivot.add(rLeg, rShoe);
  } else {
    const legGeo = new THREE.BoxGeometry(0.24, 0.62, 0.28);
    const leftLeg = new THREE.Mesh(legGeo, khakiMat);
    leftLeg.position.y = -0.31;
    leftLeg.castShadow = true;
    leftLegPivot.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, khakiMat);
    rightLeg.position.y = -0.31;
    rightLeg.castShadow = true;
    rightLegPivot.add(rightLeg);
  }
  body.add(leftLegPivot, rightLegPivot);

  // Classic LEGO Torso (Ocean-Blue IPL Polo shirt!)
  const torsoMaterials = [
    shirtBlueMat,  // +x
    shirtBlueMat,  // -x
    collarBlueMat, // +y collar top
    shirtBlueMat,  // -y
    torsoMat,      // +z front
    shirtBlueMat   // -z back
  ];
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.32), torsoMaterials);
  torso.position.y = 1.06;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Left & Right Articulated Arms (Ocean-blue polo sleeves + Yellow C-Hands)
  function buildArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.38, 1.32, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.25, 10), shirtBlueMat);
    sleeve.position.y = -0.125;
    sleeve.castShadow = true;
    if (cuffMat) {
      // viền tay áo màu đỏ
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.05, 10), cuffMat);
      cuff.position.y = -0.235;
      pivot.add(cuff);
    }

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.26, 10), yellowMat);
    forearm.position.set(0, -0.34, 0.04);
    forearm.rotation.x = -0.22;
    forearm.castShadow = true;

    const hand = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.028, 8, 12, Math.PI * 1.45), yellowMat);
    hand.position.set(0, -0.48, 0.09);
    hand.rotation.y = Math.PI / 2;
    hand.rotation.z = 0.6;

    pivot.add(sleeve, forearm, hand);
    return pivot;
  }

  const leftArmPivot = buildArm(-1);
  const rightArmPivot = buildArm(1);

  // Holdable 3D Coffee Mug prop attached to right hand (hidden by default, toggled via Coffee Bar / Cheer!)
  const heldCoffee = new THREE.Group();
  const mugBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.075, 0.17, 12),
    new THREE.MeshStandardMaterial({ color: "#0d72b9", roughness: 0.25 })
  );
  const mugCoffeeTop = new THREE.Mesh(
    new THREE.CircleGeometry(0.07, 10),
    new THREE.MeshStandardMaterial({ color: "#4a2c18", roughness: 0.4 })
  );
  mugCoffeeTop.rotation.x = -Math.PI / 2;
  mugCoffeeTop.position.y = 0.086;
  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.015, 6, 10),
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3 })
  );
  mugHandle.position.set(0.085, 0, 0);
  heldCoffee.add(mugBody, mugCoffeeTop, mugHandle);
  heldCoffee.position.set(0, -0.5, 0.16);
  heldCoffee.visible = false;
  rightArmPivot.add(heldCoffee);

  body.add(leftArmPivot, rightArmPivot);

  // Neck + Cylindrical Yellow LEGO Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.66;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 12), yellowMat);
  neck.position.y = -0.22;
  headGroup.add(neck);

  const faceTex = createFaceTexture(member.appearance);
  const headSideMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.24, metalness: 0.02 });
  const headMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.27, 0.44, 20),
    [headSideMat, yellowMat, yellowMat]
  );
  // Rotate cylinder so center of texture (u=0.5) faces +Z
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Iconic LEGO head stud on top
  const headStud = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 14), yellowMat);
  headStud.position.y = 0.25;
  headGroup.add(headStud);

  // Hair & optional Headset
  headGroup.add(buildHairMesh(member.appearance.hairStyle, member.appearance.hairColor));
  if (member.appearance.headset) {
    headGroup.add(buildHeadsetMesh());
  }

  body.add(headGroup);

  // Tag every child mesh for raycast clicking
  root.traverse((obj) => {
    obj.userData.memberId = member.id;
  });

  // Floating 3D-tracked HTML Name Bubble (CSS2DObject)
  const labelDiv = document.createElement("div");
  labelDiv.className = "lego-name-bubble";
  labelDiv.dataset.memberId = member.id;
  labelDiv.innerHTML = `
    <div class="speech-3d" id="speech3d-${member.id}"></div>
    <div class="bubble-card">
      <span class="bubble-live-tag" id="livetag-${member.id}">LIVE</span>
      <span class="bubble-status-dot" id="dot3d-${member.id}" style="background:${statusColor}"></span>
      <div class="bubble-name">${member.name}</div>
      <div class="bubble-role" style="background:${member.badgeColor}">${member.role}</div>
    </div>
  `;

  const labelObj = new CSS2DObject(labelDiv);
  // High anchor well above hair top (~2.1) so bubbles NEVER cover any minifigure's face!
  labelObj.position.set(0, 3.35, 0);
  root.add(labelObj);

  return {
    root,
    body,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    heldCoffee,
    headGroup,
    selectionRing,
    labelDiv,
    labelObj
  };
}
