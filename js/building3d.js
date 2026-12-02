// =====================================================================
// TÒA NHÀ 6 TẦNG — dựng hình 3D cho từng tầng
// - Mỗi tầng là 1 THREE.Group; game chỉ gắn tầng đang xem vào scene
// - Đồ nội thất tĩnh của tầng mới được gộp (StaticBatch) → vài draw call/tầng
// - Trả về vật cản theo tầng để tìm đường, ghim POI theo tầng
// =====================================================================
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { StaticBatch, mergeParts, composeMatrix } from "./batch.js";
import { makeCanvasTex, getLightWoodTexture } from "./world3d.js";
import {
  FLOOR_H, FLOORS, ROOMS, BRANDS, CORES, BUILD, HALL, STAFF, SPORTS, MEET_BIG, MEET_SMALL,
  SPOT_LISTS, WATER_SPOT, COFFEE_SPOT, LEGACY_OBSTACLES
} from "./org.js";
import { POIS_3D } from "./data.js";

const PI = Math.PI;
const WALL_H = 5.4;
const DOOR_H = 3.9;
const C = {
  wall: "#f3f7fc", wood: "#e3c18f", darkWood: "#7c4a21", dark: "#1e293b", steel: "#94a3b8", grey: "#cbd5e1",
  white: "#f8fafc", screen: "#93c5fd", green: "#16a34a", mat: "#15803d", black: "#0f172a", plant: "#22a047", pot: "#f1f5f9"
};

// Vật liệu màn hình dùng chung (sáng lên ở chế độ tối)
export const SCREEN_MAT = new THREE.MeshStandardMaterial({ color: "#bfdbfe", emissive: "#60a5fa", emissiveIntensity: 0.25, roughness: 0.2 });
const texLoader = new THREE.TextureLoader();

// ---------- Tiện ích dựng ----------
function makeFloor(n) {
  const group = new THREE.Group();
  group.name = `floor-${n}`;
  group.position.y = (n - 1) * FLOOR_H;
  const pins = new THREE.Group();
  pins.name = `pins-${n}`;
  const tags = new THREE.Group();
  tags.name = `tags-${n}`;
  group.add(pins, tags);
  return { n, group, pins, tags, B: new StaticBatch(), screens: [], obstacles: [], updates: [], poiMarkers: [] };
}
const solid = (F, x1, x2, z1, z2) => F.obstacles.push({ minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2) });

// Tường song song trục Z tại X = x, từ z1 → z2, có cửa (gaps)
function wallX(F, x, z1, z2, opt = {}) {
  const { doors = [], color = C.wall, glass = false, h = WALL_H, t = 0.42, trim = null, collide = true } = opt;
  const segs = [];
  let cur = z1;
  [...doors].sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { if (a > cur) segs.push([cur, a]); cur = b; });
  if (cur < z2) segs.push([cur, z2]);
  segs.forEach(([a, b]) => {
    if (b - a < 0.05) return;
    if (glass) {
      F.B.box(t * 0.4, h - 0.3, b - a, x, (h - 0.3) / 2 + 0.15, (a + b) / 2, "#bae6fd", { glass: true });
      F.B.box(t * 0.6, 0.15, b - a, x, 0.075, (a + b) / 2, C.dark, { cast: false });
      F.B.box(t * 0.6, 0.15, b - a, x, h - 0.075, (a + b) / 2, C.dark, { cast: false });
      for (let zz = a; zz <= b + 0.01; zz += Math.max(1.2, (b - a) / Math.max(1, Math.round((b - a) / 3)))) F.B.box(t * 0.6, h, 0.1, x, h / 2, Math.min(zz, b), C.dark, { cast: false });
    } else {
      F.B.box(t, h, b - a, x, h / 2, (a + b) / 2, color);
      if (trim) F.B.box(t + 0.08, 0.4, b - a, x, h - 0.2, (a + b) / 2, trim);
    }
    if (collide) solid(F, x - t / 2 - 0.05, x + t / 2 + 0.05, a, b);
  });
  doors.forEach(([a, b]) => {
    if (!glass) F.B.box(t, h - DOOR_H, b - a, x, DOOR_H + (h - DOOR_H) / 2, (a + b) / 2, color);
    else F.B.box(t * 0.6, 0.18, b - a, x, DOOR_H, (a + b) / 2, C.dark, { cast: false });
    const dc = trim || C.steel;
    F.B.box(t + 0.16, DOOR_H, 0.16, x, DOOR_H / 2, a, dc, { cast: false });
    F.B.box(t + 0.16, DOOR_H, 0.16, x, DOOR_H / 2, b, dc, { cast: false });
  });
}
// Tường song song trục X tại Z = z
function wallZ(F, z, x1, x2, opt = {}) {
  const { doors = [], color = C.wall, glass = false, h = WALL_H, t = 0.42, trim = null, collide = true } = opt;
  const segs = [];
  let cur = x1;
  [...doors].sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { if (a > cur) segs.push([cur, a]); cur = b; });
  if (cur < x2) segs.push([cur, x2]);
  segs.forEach(([a, b]) => {
    if (b - a < 0.05) return;
    if (glass) {
      F.B.box(b - a, h - 0.3, t * 0.4, (a + b) / 2, (h - 0.3) / 2 + 0.15, z, "#bae6fd", { glass: true });
      F.B.box(b - a, 0.15, t * 0.6, (a + b) / 2, 0.075, z, C.dark, { cast: false });
      F.B.box(b - a, 0.15, t * 0.6, (a + b) / 2, h - 0.075, z, C.dark, { cast: false });
      const n = Math.max(1, Math.round((b - a) / 3));
      for (let i = 0; i <= n; i++) F.B.box(0.1, h, t * 0.6, a + ((b - a) * i) / n, h / 2, z, C.dark, { cast: false });
    } else {
      F.B.box(b - a, h, t, (a + b) / 2, h / 2, z, color);
      if (trim) F.B.box(b - a, 0.4, t + 0.08, (a + b) / 2, h - 0.2, z, trim);
    }
    if (collide) solid(F, a, b, z - t / 2 - 0.05, z + t / 2 + 0.05);
  });
  doors.forEach(([a, b]) => {
    if (!glass) F.B.box(b - a, h - DOOR_H, t, (a + b) / 2, DOOR_H + (h - DOOR_H) / 2, z, color);
    else F.B.box(b - a, 0.18, t * 0.6, (a + b) / 2, DOOR_H, z, C.dark, { cast: false });
    const dc = trim || C.steel;
    F.B.box(0.16, DOOR_H, t + 0.16, a, DOOR_H / 2, z, dc, { cast: false });
    F.B.box(0.16, DOOR_H, t + 0.16, b, DOOR_H / 2, z, dc, { cast: false });
  });
}
function slab(F, x1, x2, z1, z2, color) {
  F.B.box(x2 - x1, 0.44, z2 - z1, (x1 + x2) / 2, -0.22, (z1 + z2) / 2, color, { cast: false });
}
// Biến đổi toạ độ cục bộ (theo hướng ghế) → thế giới
function local(cx, cz, rot) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return (dx, dz) => [cx + dx * c + dz * s, cz - dx * s + dz * c];
}
function obstacleRect(F, cx, cz, w, d, rot) {
  const sideways = Math.abs(Math.sin(rot)) > 0.5;
  const hw = (sideways ? d : w) / 2;
  const hd = (sideways ? w : d) / 2;
  solid(F, cx - hw, cx + hw, cz - hd, cz + hd);
}
function plant(F, x, z, s = 1) {
  F.B.cyl(0.24 * s, 0.18 * s, 0.4 * s, x, 0.2 * s, z, C.pot);
  F.B.sphere(0.42 * s, x, 0.75 * s, z, C.plant, { sy: 1.25 });
  F.B.sphere(0.28 * s, x + 0.18 * s, 1.15 * s, z - 0.1 * s, "#16a34a");
}
function chair(F, x, z, rot, color = "#334155", big = false) {
  const L = local(x, z, rot);
  const k = big ? 1.15 : 1;
  F.B.cyl(0.28, 0.32, 0.08, x, 0.04, z, C.dark, { cast: false, seg: 8 });
  F.B.cyl(0.06, 0.06, 0.44, x, 0.28, z, C.dark, { seg: 6 });
  F.B.box(0.68 * k, 0.12, 0.64 * k, x, 0.54, z, color, { ry: rot });
  const [bx, bz] = L(0, -0.3 * k);
  F.B.box(0.66 * k, (big ? 1.0 : 0.72), 0.12, bx, big ? 1.08 : 0.92, bz, color, { ry: rot });
}
function screenQuad(F, x, y, z, w, h, rot) {
  const g = new THREE.PlaneGeometry(w, h);
  F.screens.push({ geo: g, matrix: composeMatrix(x, y, z, 0, rot, 0) });
}
function monitor(F, L, rot, dx, dz, w = 0.96) {
  const [x, z] = L(dx, dz);
  F.B.box(0.34, 0.04, 0.22, x, 1.05, z, C.dark, { ry: rot, cast: false });
  F.B.box(0.12, 0.26, 0.1, x, 1.17, z, C.dark, { ry: rot, cast: false });
  F.B.box(w, 0.58, 0.07, x, 1.56, z, C.dark, { ry: rot });
  const [sx, sz] = L(dx, dz - 0.045);
  screenQuad(F, sx, 1.56, sz, w - 0.1, 0.48, rot + PI);
}

// Bàn làm việc cho 1 người: ghế tại seat, bàn ở phía trước mặt 1.8
function workstation(F, member, brand) {
  const { x, z, rotY: rot } = member.seat;
  const type = member.desk;
  const fwd = [Math.sin(rot), Math.cos(rot)];
  const exec = type === "exec";
  const dist = exec ? 2.0 : 1.8;
  const cx = x + fwd[0] * dist;
  const cz = z + fwd[1] * dist;
  const L = local(cx, cz, rot);
  const w = exec ? 3.2 : type === "admin" ? 2.6 : 2.3;
  const d = exec ? 1.5 : type === "admin" ? 1.0 : 1.3;
  const topColor = exec ? C.darkWood : C.wood;
  F.B.box(w, 0.12, d, cx, 0.98, cz, topColor, { ry: rot });
  if (type === "admin") {
    // quầy tiếp nhận: mặt trước màu khối
    const [fx, fz] = L(0, d / 2 - 0.06);
    F.B.box(w, 0.92, 0.12, fx, 0.46, fz, brand.color, { ry: rot });
    const [lx, lz] = L(0, d / 2 + 0.02);
    F.B.box(w * 0.7, 0.16, 0.04, lx, 0.62, lz, "#ffffff", { ry: rot, cast: false });
  } else {
    const [ax, az] = L(-w / 2 + 0.12, 0);
    const [bx, bz] = L(w / 2 - 0.12, 0);
    F.B.box(0.16, 0.92, d - 0.1, ax, 0.46, az, exec ? C.darkWood : C.white, { ry: rot });
    F.B.box(0.16, 0.92, d - 0.1, bx, 0.46, bz, exec ? C.darkWood : C.white, { ry: rot });
    const [px, pz] = L(0, d / 2 - 0.1);
    F.B.box(w - 0.3, 0.6, 0.08, px, 0.6, pz, exec ? C.darkWood : brand.light, { ry: rot });
  }
  obstacleRect(F, cx, cz, w, d, rot);
  chair(F, x, z, rot, exec ? "#111827" : brand.dark, exec);
  // đồ trên bàn theo loại
  if (type === "bench" || type === "phone") {
    const [mx, mz] = L(0, 0);
    F.B.box(w - 0.2, 0.02, d - 0.2, mx, 1.05, mz, C.mat, { ry: rot, cast: false }); // thảm chống tĩnh điện
  }
  if (type === "bench") {
    monitor(F, L, rot, 0.6, 0.35, 0.8);
    const [lx, lz] = L(-0.35, -0.05);
    F.B.box(0.62, 0.04, 0.44, lx, 1.08, lz, "#475569", { ry: rot, rx: 0, cast: false });
    const [lidx, lidz] = L(-0.35, 0.2);
    F.B.box(0.62, 0.42, 0.03, lidx, 1.28, lidz, "#475569", { ry: rot, rx: -0.25 });
    const [tx, tz] = L(-0.95, 0.35);
    F.B.box(0.36, 0.5, 0.5, tx, 1.3, tz, "#64748b", { ry: rot }); // thùng PC mở nắp
    F.B.box(0.02, 0.4, 0.4, tx + 0.19, 1.3, tz, "#16a34a", { ry: rot, cast: false });
    const [kx, kz] = L(0.95, -0.35);
    F.B.box(0.4, 0.18, 0.22, kx, 1.13, kz, "#dc2626", { ry: rot }); // hộp đồ nghề
  } else if (type === "phone") {
    const [mx, mz] = L(0.2, 0.15);
    F.B.cyl(0.14, 0.18, 0.06, mx, 1.07, mz, C.dark, { seg: 10 }); // kính hiển vi
    F.B.cyl(0.04, 0.04, 0.55, mx, 1.35, mz + 0.05, "#e2e8f0", { seg: 6 });
    F.B.cyl(0.08, 0.06, 0.24, mx, 1.6, mz - 0.05, C.dark, { seg: 8, rx: 0.5 });
    const [p1x, p1z] = L(-0.6, -0.1);
    F.B.box(0.18, 0.02, 0.36, p1x, 1.07, p1z, "#0f172a", { ry: rot, cast: false });
    const [p2x, p2z] = L(-0.85, 0.15);
    F.B.box(0.18, 0.02, 0.36, p2x, 1.07, p2z, "#334155", { ry: rot, cast: false });
    const [hx, hz] = L(0.85, -0.2);
    F.B.box(0.3, 0.22, 0.24, hx, 1.15, hz, "#f97316", { ry: rot }); // máy khò
    monitor(F, L, rot, -0.5, 0.42, 0.7);
  } else if (type === "lab") {
    monitor(F, L, rot, -0.45, 0.35, 0.86);
    monitor(F, L, rot, 0.5, 0.35, 0.86);
    const [hx, hz] = L(-1.0, -0.2);
    for (let i = 0; i < 3; i++) F.B.box(0.3, 0.06, 0.42, hx, 1.08 + i * 0.07, hz, i % 2 ? "#64748b" : "#94a3b8", { ry: rot, cast: false });
    const [bx, bz] = L(0.95, -0.25);
    F.B.box(0.42, 0.2, 0.32, bx, 1.14, bz, "#1e3a8a", { ry: rot });
    F.B.box(0.3, 0.03, 0.02, bx, 1.18, bz + 0.17, "#22c55e", { ry: rot, cast: false });
  } else if (type === "admin") {
    monitor(F, L, rot, -0.3, -0.05, 0.8);
    const [px, pz] = L(0.85, -0.05);
    F.B.box(0.5, 0.26, 0.42, px, 1.17, pz, "#e2e8f0", { ry: rot }); // máy in
  } else if (type === "exec") {
    monitor(F, L, rot, -0.7, 0.35, 0.9);
    const [nx, nz] = L(0.6, -0.4);
    F.B.box(0.5, 0.12, 0.08, nx, 1.1, nz, "#facc15", { ry: rot, cast: false }); // bảng tên
    const [lx, lz] = L(0.3, 0.1);
    F.B.box(0.5, 0.03, 0.36, lx, 1.06, lz, "#334155", { ry: rot, cast: false });
    const [gx, gz] = L(w / 2 + 0.5, 0);
    plant(F, gx, gz, 0.9);
  } else {
    monitor(F, L, rot, -0.35, 0.35);
    if (type === "lead") monitor(F, L, rot, 0.6, 0.38, 0.8);
    const [kx, kz] = L(-0.3, -0.25);
    F.B.box(0.7, 0.03, 0.22, kx, 1.06, kz, "#334155", { ry: rot, cast: false });
  }
}

// Biển logo trên tường (texture canvas, logo tải bất đồng bộ)
const logoBoardCache = new Map();
function logoBoardMat(brandKey, title) {
  const key = `${brandKey}|${title}`;
  if (logoBoardCache.has(key)) return logoBoardCache.get(key);
  const brand = BRANDS[brandKey];
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 256;
  const ctx = c.getContext("2d");
  const paint = (img) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 768, 256);
    ctx.fillStyle = brand.color;
    ctx.fillRect(0, 0, 768, 14);
    ctx.fillRect(0, 242, 768, 14);
    if (img) {
      const k = Math.min(420 / img.width, 150 / img.height);
      ctx.drawImage(img, 30, 128 - (img.height * k) / 2, img.width * k, img.height * k);
    }
    ctx.fillStyle = brand.dark === "#a87c00" ? "#5b4300" : brand.dark;
    ctx.font = "800 50px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.textAlign = img ? "left" : "center";
    ctx.textBaseline = "middle";
    const words = title.split(" ");
    const lines = title.length > 14 && words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")] : [title];
    lines.forEach((ln, i) => ctx.fillText(ln, img ? 470 : 384, 128 + (i - (lines.length - 1) / 2) * 58, img ? 280 : 700));
  };
  paint(null);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (brand.logo) {
    const img = new Image();
    img.onload = () => { paint(img); tex.needsUpdate = true; };
    img.src = brand.logo;
  }
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
  logoBoardCache.set(key, mat);
  return mat;
}
function wallBoard(F, mat, x, y, z, rot, w = 6, h = 2) {
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  frame.position.set(x, y, z);
  frame.rotation.y = rot;
  F.group.add(frame);
  return frame;
}
function textMat(text, bg, fg, w = 512, h = 128, size = 64) {
  const tex = makeCanvasTex(w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg;
    ctx.font = `900 ${size}px 'Be Vietnam Pro', Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2 + 4, w - 24);
  });
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 });
}

// ---------- Phần chung mỗi tầng: hành lang, 2 lõi thang máy ----------
function buildCommon(F) {
  const n = F.n;
  // Hành lang trước (Z 13 → 17)
  slab(F, BUILD.minX, BUILD.maxX, HALL.z1, HALL.z2, n === 6 ? "#d6d3d1" : "#e2e8f0");
  F.B.box(BUILD.maxX - BUILD.minX, 0.02, 0.4, (BUILD.minX + BUILD.maxX) / 2, 0.01, HALL.z1 + 0.25, "#94a3b8", { cast: false });
  // Lan can kính mặt tiền
  F.B.box(BUILD.maxX - BUILD.minX, 1.0, 0.08, (BUILD.minX + BUILD.maxX) / 2, 0.6, HALL.z2 - 0.1, "#bae6fd", { glass: true });
  F.B.box(BUILD.maxX - BUILD.minX, 0.08, 0.16, (BUILD.minX + BUILD.maxX) / 2, 1.12, HALL.z2 - 0.1, C.steel);
  // 2 lõi thang máy
  CORES.forEach((core) => {
    const west = core.id === "W";
    const cx = (core.x1 + core.x2) / 2;
    slab(F, core.x1, core.x2, BUILD.minZ, HALL.z1, "#d1d5db");
    wallZ(F, -13 + 0.21, core.x1, core.x2, { color: "#e5e7eb" });
    const outer = west ? core.x1 + 0.21 : core.x2 - 0.21;
    const inner = west ? core.x2 - 0.21 : core.x1 + 0.21;
    wallX(F, outer, BUILD.minZ, HALL.z2, { color: "#e5e7eb" });
    wallX(F, inner, BUILD.minZ, HALL.z1, { color: "#e5e7eb" });
    // 2 cửa thang máy trên tường ngoài
    const face = west ? 1 : -1;
    [2.3, 6.1].forEach((zc) => {
      F.B.box(0.1, 3.2, 2.0, outer + face * 0.24, 1.6, zc, "#9ca3af");
      F.B.box(0.11, 3.1, 0.04, outer + face * 0.26, 1.6, zc, "#4b5563", { cast: false });
      F.B.box(0.12, 0.34, 0.9, outer + face * 0.26, 3.55, zc, "#111827", { cast: false });
      F.B.box(0.08, 0.3, 0.16, outer + face * 0.26, 1.3, zc + 1.25, "#f59e0b", { cast: false });
    });
    // biển số tầng
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), textMat(`🛗 TẦNG ${n}`, "#111827", "#fde047", 512, 160, 74));
    sign.position.set(outer + face * 0.3, 4.4, 4.2);
    sign.rotation.y = west ? PI / 2 : -PI / 2;
    F.group.add(sign);
    // cầu thang bộ ở phía sau lõi
    const sx1 = core.x1 + 1.0;
    const sx2 = core.x2 - 1.0;
    for (let i = 0; i < 9; i++) {
      F.B.box(sx2 - sx1, 0.3 * (i + 1), 0.9, (sx1 + sx2) / 2, 0.15 * (i + 1), -12.3 + i * 0.9, i % 2 ? "#cbd5e1" : "#d6dde6");
    }
    F.B.box(0.12, 1.0, 8.2, sx1 - 0.1, 2.2, -8.3, C.steel, { cast: false });
    solid(F, sx1 - 0.3, sx2 + 0.3, -13, -4.0);
    plant(F, west ? -35.2 : 64.8, 11.6, 1.1);
  });
  // Lõi Đông tách khỏi phòng cuối dãy
  wallX(F, 58.0, BUILD.minZ, HALL.z1, { color: "#e5e7eb" });
  // Góc nước + cà phê hành lang
  {
    F.B.block(0.6, 1.35, 0.55, WATER_SPOT.x, 0, 16.4, "#e2e8f0");
    F.B.block(0.36, 0.5, 0.36, WATER_SPOT.x, 1.35, 16.4, "#7dd3fc", { cast: false });
    F.B.block(1.8, 0.95, 0.6, COFFEE_SPOT.x, 0, 16.35, C.darkWood);
    F.B.block(0.5, 0.55, 0.45, COFFEE_SPOT.x, 0.95, 16.35, "#111827");
    solid(F, WATER_SPOT.x - 0.4, COFFEE_SPOT.x + 1.0, 16.0, 17);
  }
  // Mặt phẳng nhận click di chuyển (ẩn)
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(BUILD.maxX - BUILD.minX + 10, HALL.z2 - BUILD.minZ + 6), new THREE.MeshBasicMaterial({ visible: false }));
  plane.rotation.x = -PI / 2;
  plane.position.set((BUILD.minX + BUILD.maxX) / 2, 0.05, (BUILD.minZ + HALL.z2) / 2);
  plane.name = "floor-plane";
  F.group.add(plane);
  F.plane = plane;
}

function brandRoomShell(F, r, opt = {}) {
  const brand = BRANDS[r.brand];
  slab(F, r.x1, r.x2, r.z1, r.z2, opt.floor || brand.floor);
  if (r.z1 === -13 && opt.back !== false) {
    wallZ(F, -13 + 0.23, r.x1, r.x2, { color: opt.wall || C.wall, trim: brand.color });
    if (opt.board !== false) wallBoard(F, logoBoardMat(r.brand, opt.title || r.name), (r.x1 + r.x2) / 2 + (opt.boardDx || 0), 3.7, -12.5, 0, Math.min(7.2, (r.x2 - r.x1) * 0.5), Math.min(2.4, (r.x2 - r.x1) * 0.5 / 3));
  }
  // vạch màu khối dưới chân tường sau
  F.B.box(r.x2 - r.x1, 0.06, 0.6, (r.x1 + r.x2) / 2, 0.03, r.z1 + 0.6, brand.light, { cast: false });
}

function roomTag(F, r) {
  const brand = BRANDS[r.brand];
  const div = document.createElement("div");
  div.className = "room-tag";
  div.style.setProperty("--tag-color", brand.color);
  div.textContent = `${r.icon} ${r.name}`;
  const obj = new CSS2DObject(div);
  obj.position.set((r.x1 + r.x2) / 2, 0.4, Math.min(r.z2, 13) - 0.6);
  F.tags.add(obj);
}

// ---------- TẦNG 1: iCare + Giữ xe ----------
function buildFloor1(F) {
  const icare = BRANDS.icare;
  ROOMS.filter((r) => r.floor === 1 && r.id.startsWith("icare_") && r.id !== "icare_lobby").forEach((r) => {
    brandRoomShell(F, r);
    // mặt kính phía sảnh + cửa
    wallZ(F, r.z2, r.x1, r.x2, { glass: true, doors: [r.door] });
    // biển tên trên cửa
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(5.5, r.x2 - r.x1 - 1), 0.8), textMat(r.name.toUpperCase(), icare.color, "#ffffff", 640, 110, 58));
    sign.position.set((r.x1 + r.x2) / 2, 4.6, r.z2 + 0.08);
    F.group.add(sign);
    // kệ máy chờ sửa
    F.B.block(0.6, 2.2, 3.2, r.x1 + 0.6, 0, -6.2, "#e5e7eb");
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) F.B.box(0.42, 0.05, 0.6, r.x1 + 0.6, 0.45 + i * 0.5, -7.2 + j * 1.0, j % 2 ? "#475569" : "#1f2937", { cast: false });
    solid(F, r.x1 + 0.2, r.x1 + 1.0, -7.9, -4.5);
  });
  // vách giữa các phòng iCare
  [-16, -6, 10].forEach((x) => wallX(F, x, -13, -1, { color: "#fff1f2", trim: icare.color }));
  wallX(F, -34 + 0.21, -13, 13, { color: "#fff1f2" });
  // Sảnh tiếp khách
  const lobby = ROOMS.find((r) => r.id === "icare_lobby");
  slab(F, lobby.x1, lobby.x2, lobby.z1, lobby.z2, "#fdecec");
  F.B.box(52, 0.05, 2.6, -4, 0.03, 5.2, "#fecaca", { cast: false });
  // quầy lễ tân chung
  F.B.block(7.0, 1.1, 1.0, -16, 0, 3.6, icare.color);
  F.B.block(7.2, 0.1, 1.2, -16, 1.1, 3.6, C.white);
  solid(F, -19.6, -12.4, 3.0, 4.2);
  const rec = wallBoard(F, logoBoardMat("icare", "iCare Center"), -16, 1.55, 4.16, 0, 3.0, 0.9);
  rec.position.y = 0.6;
  // ghế chờ khách
  SPOT_LISTS.lobbyWait.forEach((sp) => {
    F.B.block(1.2, 0.45, 0.7, sp.x, 0, sp.z, "#f43f5e");
    F.B.block(1.2, 0.6, 0.18, sp.x, 0.45, sp.z + 0.32, "#be123c");
  });
  [[-29, 2], [-3, 2], [20, 2], [24, 11]].forEach(([x, z]) => plant(F, x, z, 1.3));
  // tủ trưng bày phụ kiện
  [[0, 2.6], [6, 2.6]].forEach(([x, z]) => {
    F.B.block(3.2, 1.0, 0.9, x, 0, z, "#f1f5f9");
    F.B.block(3.0, 0.5, 0.8, x, 1.0, z, "#bae6fd", { glass: true });
    solid(F, x - 1.7, x + 1.7, z - 0.55, z + 0.55);
  });
  // Khu giữ xe
  const pk = ROOMS.find((r) => r.id === "parking");
  slab(F, pk.x1, pk.x2, pk.z1, pk.z2, "#6b7280");
  wallZ(F, -13 + 0.23, pk.x1, pk.x2, { color: "#d1d5db", trim: "#f59e0b" });
  wallX(F, 26, -13, 13, { color: "#fff1f2", doors: [[6.2, 10.4]] });
  for (let i = 0; i < 9; i++) F.B.box(0.12, 0.02, 3.6, 27.6 + i * 3.5, 0.01, -11.2, "#f8fafc", { cast: false });
  F.B.box(30, 0.02, 0.15, 42, 0.01, 4.2, "#fde047", { cast: false });
  // xe máy (instanced: 1 lưới / tất cả xe)
  const bikeGeo = mergeParts([
    { geo: new THREE.BoxGeometry(0.34, 0.42, 1.25), matrix: composeMatrix(0, 0.62, 0), color: "#ffffff" },
    { geo: new THREE.BoxGeometry(0.3, 0.14, 0.62), matrix: composeMatrix(0, 0.9, -0.18), color: "#111827" },
    { geo: new THREE.CylinderGeometry(0.3, 0.3, 0.1, 10), matrix: composeMatrix(0, 0.3, 0.55, 0, 0, PI / 2), color: "#111827" },
    { geo: new THREE.CylinderGeometry(0.3, 0.3, 0.1, 10), matrix: composeMatrix(0, 0.3, -0.55, 0, 0, PI / 2), color: "#111827" },
    { geo: new THREE.BoxGeometry(0.62, 0.05, 0.05), matrix: composeMatrix(0, 1.15, 0.55), color: "#334155" }
  ]);
  const rowsZ = [-10.6, -7.0, -3.4, 0.2];
  const xs = [];
  for (let x = 27.6; x <= 56.6; x += 1.2) xs.push(x);
  const bikes = new THREE.InstancedMesh(bikeGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), rowsZ.length * xs.length);
  const palette = ["#e11d48", "#2563eb", "#f8fafc", "#111827", "#16a34a", "#f59e0b", "#7c3aed", "#64748b"].map((c) => new THREE.Color(c));
  const dummy = new THREE.Object3D();
  let k = 0;
  rowsZ.forEach((z, ri) => xs.forEach((x, xi) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, (ri % 2 ? PI : 0) + Math.sin(xi * 7.3) * 0.08, 0);
    dummy.updateMatrix();
    bikes.setMatrixAt(k, dummy.matrix);
    bikes.setColorAt(k, palette[(xi * 3 + ri * 5) % palette.length]);
    k++;
  }));
  bikes.castShadow = true;
  bikes.receiveShadow = true;
  F.group.add(bikes);
  rowsZ.forEach((z) => solid(F, 27.0, 57.2, z - 0.7, z + 0.7));
  // ô tô
  [[45, 7.6, "#dc2626"], [51.5, 7.6, "#1e293b"]].forEach(([x, z, col]) => {
    F.B.block(4.2, 0.75, 1.9, x, 0.25, z, col);
    F.B.block(2.4, 0.6, 1.7, x - 0.2, 1.0, z, "#93c5fd", { glass: true });
    F.B.block(2.4, 0.06, 1.72, x - 0.2, 1.6, z, col);
    [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]].forEach(([dx, dz]) => F.B.cyl(0.36, 0.36, 0.26, x + dx, 0.36, z + dz, "#111827", { rx: PI / 2, seg: 10 }));
    solid(F, x - 2.2, x + 2.2, z - 1.05, z + 1.05);
  });
  // chốt bảo vệ + barie
  F.B.block(1.6, 2.4, 1.6, 28.6, 0, 11.4, "#f8fafc");
  F.B.block(1.7, 0.2, 1.7, 28.6, 2.4, 11.4, "#f59e0b");
  F.B.block(1.4, 0.9, 0.06, 28.6, 1.1, 10.58, "#bae6fd", { glass: true });
  solid(F, 27.7, 29.5, 10.5, 12.3);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.14), new THREE.MeshStandardMaterial({ color: "#ef4444" }));
  arm.position.set(32.0, 1.05, 12.6);
  F.group.add(arm);
  F.B.block(0.3, 1.1, 0.3, 30.0, 0, 12.6, "#334155");
  F.updates.push((dt, t) => { arm.rotation.z = Math.max(0, Math.sin(t * 0.5)) * 1.2; arm.position.x = 30.0 + Math.cos(arm.rotation.z) * 2.1; arm.position.y = 1.05 + Math.sin(arm.rotation.z) * 2.1; });
}

// ---------- TẦNG 2: TGĐ, iRecovery, iSolution, Server (Pantry dựng riêng) ----------
function buildFloor2(F) {
  const rec = ROOMS.find((r) => r.id === "irecovery");
  const tgd = ROOMS.find((r) => r.id === "tgd");
  const iso = ROOMS.find((r) => r.id === "isolution");
  const srv = ROOMS.find((r) => r.id === "server");
  // tường giữa Pantry và khối bên phải
  wallX(F, -18, -13, 13, { color: "#e7f6f1" });
  // iRecovery
  brandRoomShell(F, rec);
  wallX(F, 14, -13, 1, { color: "#fefce8", trim: BRANDS.isolution.color });
  // phòng sạch (Clean Room)
  const crx1 = -3.5, crx2 = 4.5, crz1 = -12.4, crz2 = -7.2;
  F.B.box(crx2 - crx1, 0.04, crz2 - crz1, (crx1 + crx2) / 2, 0.02, (crz1 + crz2) / 2, "#e0f2fe", { cast: false });
  wallZ(F, crz2, crx1, crx2, { glass: true, h: 3.4, t: 0.25, collide: false });
  wallX(F, crx1, crz1, crz2, { glass: true, h: 3.4, t: 0.25, collide: false });
  wallX(F, crx2, crz1, crz2, { glass: true, h: 3.4, t: 0.25, collide: false });
  F.B.box(crx2 - crx1, 0.2, crz2 - crz1, (crx1 + crx2) / 2, 3.45, (crz1 + crz2) / 2, "#f1f5f9");
  F.B.block(3.6, 1.0, 1.0, 0.5, 0, -11.4, C.white);
  F.B.block(3.6, 1.0, 0.9, 0.5, 1.6, -11.6, "#cbd5e1");
  F.B.box(3.2, 0.04, 0.6, 0.5, 1.55, -11.3, "#a5f3fc", { cast: false });
  solid(F, crx1 - 0.2, crx2 + 0.2, crz1, crz2 + 0.2);
  const crSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), textMat("CLEAN ROOM 100", "#007a55", "#ffffff", 512, 100, 50));
  crSign.position.set(0.5, 3.0, crz2 + 0.15);
  F.group.add(crSign);
  // kệ ổ cứng khách gửi
  F.B.block(0.7, 2.2, 5.0, -17.2, 0, -9.0, "#e5e7eb");
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) F.B.box(0.4, 0.08, 0.55, -17.2, 0.45 + i * 0.5, -11.0 + j * 0.8, j % 2 ? "#64748b" : "#94a3b8", { cast: false });
  solid(F, -17.6, -16.8, -11.6, -6.4);
  // Hành lang nhỏ vào iRecovery
  slab(F, -18, -14, 1, 13, "#e2e8f0");
  // vách kính iRecovery ↔ TGĐ (z = 1)
  wallZ(F, 1, -14, 14, { glass: true });
  wallZ(F, 1, -18, -14, { doors: [[-17.6, -14.4]], color: C.wall, trim: BRANDS.irecovery.color });
  // Phòng TGĐ: sàn kính nhìn xuống sảnh iCare tầng 1
  const gx1 = -3.6, gx2 = 12.6, gz1 = 3.8, gz2 = 12.2;
  slab(F, tgd.x1, gx1, tgd.z1, tgd.z2, "#e7e5e4");
  slab(F, gx2, tgd.x2, tgd.z1, tgd.z2, "#e7e5e4");
  slab(F, gx1, gx2, tgd.z1, gz1, "#e7e5e4");
  slab(F, gx1, gx2, gz2, tgd.z2, "#e7e5e4");
  F.B.box(gx2 - gx1, 0.12, gz2 - gz1, (gx1 + gx2) / 2, -0.06, (gz1 + gz2) / 2, "#a5f3fc", { glass: true });
  for (let x = gx1; x <= gx2 + 0.01; x += (gx2 - gx1) / 4) F.B.box(0.08, 0.06, gz2 - gz1, x, 0.0, (gz1 + gz2) / 2, "#334155", { cast: false });
  for (let z = gz1; z <= gz2 + 0.01; z += (gz2 - gz1) / 2) F.B.box(gx2 - gx1, 0.06, 0.08, (gx1 + gx2) / 2, 0.0, z, "#334155", { cast: false });
  wallX(F, -14, 1, 13, { glass: true, doors: [[8.6, 11.8]] });
  wallX(F, 14, 1, 13, { glass: true });
  wallZ(F, 13, -14, 14, { glass: true, doors: [[-2.2, 1.6]], h: 3.6 });
  // nội thất TGĐ
  F.B.block(5.2, 0.04, 3.6, -9.2, 0, 6.8, "#7f1d1d", { cast: false });
  F.B.block(2.6, 0.45, 0.9, -11.6, 0, 10.6, "#111827");
  F.B.block(2.6, 0.7, 0.2, -11.6, 0.45, 11.0, "#111827");
  F.B.block(1.2, 0.42, 0.8, -8.6, 0, 10.6, C.darkWood);
  solid(F, -12.9, -7.9, 10.1, 11.2);
  [[-12.8, 2.2], [12.6, 2.2], [-12.8, 12.2]].forEach(([x, z]) => plant(F, x, z, 1.25));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.1), logoBoardMat("ipl", "Ban Tổng Giám đốc"));
  flag.position.set(-7.5, 3.2, 1.3);
  F.group.add(flag);
  // iSolution
  brandRoomShell(F, iso, { title: "iSolution" });
  wallX(F, 40, -13, 13, { doors: [[-3.6, 0]], color: "#fefce8", trim: BRANDS.isolution.color });
  // tủ mạng demo
  F.B.block(0.9, 2.6, 5.6, 39.1, 0, 4.8, "#111827");
  for (let i = 0; i < 8; i++) F.B.box(0.05, 0.08, 4.8, 38.62, 0.4 + i * 0.28, 4.8, i % 3 ? "#22c55e" : "#f59e0b", { cast: false });
  solid(F, 38.5, 39.7, 1.9, 7.7);
  // bàn demo camera
  F.B.block(3.2, 0.95, 1.2, 30, 0, 6.4, C.white);
  [[29, 6.4], [30, 6.4], [31, 6.4]].forEach(([x, z]) => { F.B.sphere(0.16, x, 1.12, z, "#f8fafc"); F.B.cyl(0.05, 0.05, 0.2, x, 1.0, z, C.dark, { seg: 6 }); });
  solid(F, 28.3, 31.7, 5.7, 7.1);
  // Server & kho
  slab(F, srv.x1, srv.x2, srv.z1, srv.z2, "#e5e7eb");
  wallZ(F, -13 + 0.23, srv.x1, srv.x2, { color: "#e5e7eb", trim: "#0f172a" });
  for (let r = 0; r < 3; r++) {
    const z = -10.0 + r * 4.0;
    F.B.block(14, 2.4, 1.0, 49, 0, z, "#0f172a");
    for (let i = 0; i < 6; i++) F.B.box(13.6, 0.05, 0.04, 49, 0.4 + i * 0.35, z + 0.52, i % 2 ? "#38bdf8" : "#22c55e", { cast: false });
    solid(F, 41.8, 56.2, z - 0.6, z + 0.6);
  }
  F.B.block(3.0, 1.8, 2.0, 55.8, 0, 6.2, "#cbd5e1");
  solid(F, 54.2, 57.4, 5.1, 7.3);
  const ssign = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.9), textMat("SERVER & KHO", "#0f172a", "#38bdf8", 512, 110, 60));
  ssign.position.set(49, 3.9, -12.5);
  F.group.add(ssign);
  // bàn làm việc nhân sự tầng 2
}

// ---------- TẦNG 3: 3 chi nhánh IPL + phòng họp nhỏ ----------
function buildFloor3(F) {
  ["ipl_tb", "ipl_q5", "ipl_td"].forEach((id) => brandRoomShell(F, ROOMS.find((r) => r.id === id)));
  wallX(F, -34 + 0.21, -13, 13, { color: C.wall });
  [-10, 14].forEach((x) => wallX(F, x, -13, 13, { doors: [[3.2, 7.2]], trim: BRANDS.ipl.color }));
  wallX(F, 40, -13, 13, { doors: [[3.2, 7.2]], trim: "#64748b" });
  // tủ hồ sơ + sofa tiếp khách mỗi phòng IPL
  [[-34, -10], [-10, 14], [14, 40]].forEach(([x1, x2]) => {
    F.B.block(2.4, 0.45, 0.9, x2 - 2.0, 0, 10.8, BRANDS.ipl.color);
    F.B.block(2.4, 0.6, 0.2, x2 - 2.0, 0.45, 11.2, BRANDS.ipl.dark);
    F.B.block(1.0, 0.4, 0.7, x2 - 2.0, 0, 9.4, C.wood);
    solid(F, x2 - 3.3, x2 - 0.7, 9.0, 11.4);
    F.B.block(0.6, 2.0, 3.0, x1 + 0.75, 0, -3.0, "#e2e8f0");
    solid(F, x1 + 0.3, x1 + 1.2, -4.6, -1.4);
    plant(F, x1 + 1.0, 11.8, 1.2);
  });
  // phòng họp nhỏ
  const ms = ROOMS.find((r) => r.id === "meet_small");
  slab(F, ms.x1, ms.x2, ms.z1, ms.z2, "#ede9fe");
  wallZ(F, -13 + 0.23, ms.x1, ms.x2, { color: C.wall, trim: "#7c3aed" });
  const T = MEET_SMALL;
  F.B.block(T.w, 0.1, T.d, T.x, 0.92, T.z, C.darkWood);
  F.B.block(T.w - 1.0, 0.92, T.d - 1.2, T.x, 0, T.z, "#57351a");
  solid(F, T.x - T.w / 2, T.x + T.w / 2, T.z - T.d / 2, T.z + T.d / 2);
  SPOT_LISTS.meetSmall.forEach((sp) => chair(F, sp.x, sp.z, sp.rotY, "#6d28d9"));
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.4), textMat("📊 HỌP GIAO BAN", "#1e1b4b", "#e0e7ff", 640, 340, 64));
  tv.position.set(T.x, 3.0, -12.5);
  F.group.add(tv);
  F.B.box(6.8, 3.8, 0.1, T.x, 3.0, -12.6, C.dark);
  F.B.block(3.0, 1.8, 0.1, 56.6, 0.6, 4.0, "#ffffff", { ry: -PI / 2 });
  plant(F, 41.2, 11.8, 1.2);
  plant(F, 56.8, -11.6, 1.2);
}

// ---------- TẦNG 4: KT-HCNS + phòng họp lớn (MKT & Chợ Tech dựng ở world3d) ----------
function buildFloor4(F) {
  const kt = ROOMS.find((r) => r.id === "kthcns");
  brandRoomShell(F, kt, { title: "Phòng KT-HCNS" });
  wallX(F, -34 + 0.21, -13, 13, { color: C.wall });
  // tủ hồ sơ + két sắt
  for (let i = 0; i < 4; i++) F.B.block(1.2, 2.0, 0.6, -32.6 + i * 1.3, 0, 0.0 - 0.3, i % 2 ? "#cbd5e1" : "#e2e8f0");
  solid(F, -33.3, -27.5, -0.7, 0.2);
  F.B.block(0.9, 1.1, 0.8, -19.2, 0, -2.0, "#475569");
  solid(F, -19.7, -18.7, -2.5, -1.5);
  plant(F, -33, 11.8, 1.2);
  // Phòng họp lớn
  const mb = ROOMS.find((r) => r.id === "meet_big");
  slab(F, mb.x1, mb.x2, mb.z1, mb.z2, "#e0e7ff");
  wallZ(F, -13 + 0.23, mb.x1, mb.x2, { color: "#eef2ff", trim: "#4338ca" });
  wallX(F, 34, -13, 13, { doors: [[3.2, 7.2]], color: "#fff4df", trim: "#f7941d" });
  // màn LED + camera hội nghị + loa
  F.B.box(16.4, 5.0, 0.2, 46, 2.9, -12.55, C.black);
  const led = new THREE.Mesh(new THREE.PlaneGeometry(15.8, 4.5), new THREE.MeshStandardMaterial({ map: videoWallTexture(), emissive: "#ffffff", emissiveIntensity: 0.35, roughness: 0.3 }));
  led.position.set(46, 2.9, -12.42);
  F.group.add(led);
  led.material.emissiveMap = led.material.map;
  F.B.box(0.7, 0.3, 0.35, 46, 5.6, -12.2, "#111827");
  F.B.sphere(0.11, 46, 5.6, -12.0, "#38bdf8");
  [37.2, 54.8].forEach((x) => { F.B.block(0.8, 2.4, 0.7, x, 0, -11.9, "#111827"); F.B.cyl(0.2, 0.2, 0.05, x, 1.6, -11.52, "#475569", { rx: PI / 2, seg: 12 }); solid(F, x - 0.5, x + 0.5, -12.4, -11.4); });
  // bục phát biểu
  F.B.block(1.2, 1.2, 0.8, 46, 0, -9.6 + -0.6, C.darkWood);
  F.B.cyl(0.02, 0.02, 0.4, 46, 1.4, -10.0, C.dark, { seg: 6 });
  solid(F, 45.3, 46.7, -10.7, -9.7);
  // 50 ghế + bàn dài theo dãy
  MEET_BIG.rowsZ.forEach((z) => {
    [MEET_BIG.leftX, MEET_BIG.rightX].forEach((xs) => {
      const x1 = xs[0] - 0.9;
      const x2 = xs[xs.length - 1] + 0.9;
      F.B.block(x2 - x1, 0.08, 0.6, (x1 + x2) / 2, 0.86, z - 1.0, C.white);
      F.B.block(x2 - x1 - 0.2, 0.86, 0.06, (x1 + x2) / 2, 0, z - 1.25, "#c7d2fe");
      for (let i = 0; i < xs.length; i++) F.B.cyl(0.05, 0.05, 0.02, xs[i], 0.91, z - 1.1, C.dark, { seg: 6 }); // micro bàn
      solid(F, x1, x2, z - 1.32, z - 0.7);
    });
  });
  SPOT_LISTS.meetBig.forEach((sp) => chair(F, sp.x, sp.z, sp.rotY, "#4338ca"));
  // micro trần
  for (let i = 0; i < 4; i++) F.B.cyl(0.25, 0.25, 0.08, 39 + i * 4.6, 5.3, -2, "#e5e7eb", { seg: 10 });
  plant(F, 35.2, 11.8, 1.2);
  plant(F, 56.8, 11.8, 1.2);
  F.updates.push((dt, t) => { led.material.emissiveIntensity = 0.3 + Math.sin(t * 1.3) * 0.05; });
}
function videoWallTexture() {
  return makeCanvasTex(1024, 300, (ctx, w, h) => {
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, w, h);
    const cols = 6;
    const rows = 2;
    const cw = (w - 40) / cols;
    const ch = (h - 70) / rows;
    const colors = ["#1a72b9", "#e11d2a", "#007a55", "#f5c218", "#7c3aed", "#0ea5e9"];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = 20 + c * cw;
      const y = 50 + r * ch;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(x + 4, y + 4, cw - 8, ch - 8);
      ctx.fillStyle = colors[(r * cols + c) % colors.length];
      ctx.beginPath();
      ctx.arc(x + cw / 2, y + ch / 2 - 6, 22, 0, PI * 2);
      ctx.fill();
      ctx.fillRect(x + cw / 2 - 30, y + ch / 2 + 18, 60, 26);
    }
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "800 30px 'Be Vietnam Pro', Arial, sans-serif";
    ctx.fillText("🔴 HỌP TRỰC TUYẾN • IPL GROUP • 12 điểm cầu", 24, 34);
  });
}

// ---------- TẦNG 5: Sports (Party dựng ở party3d) ----------
function buildFloor5(F) {
  const sp = ROOMS.find((r) => r.id === "sports");
  slab(F, sp.x1, sp.x2, sp.z1, sp.z2, "#d9f99d");
  wallZ(F, -13 + 0.23, sp.x1, sp.x2, { color: "#f0fdf4", trim: "#16a34a" });
  wallX(F, -34 + 0.21, -13, 13, { color: "#f0fdf4" });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), textMat("⚽ IPL SPORTS CLUB 🏸", "#14532d", "#bbf7d0", 900, 150, 80));
  sign.position.set(0, 4.4, -12.5);
  F.group.add(sign);
  // sân bóng
  const P = SPORTS.pitch;
  F.B.box(P.x2 - P.x1, 0.04, P.z2 - P.z1, (P.x1 + P.x2) / 2, 0.02, (P.z1 + P.z2) / 2, "#16a34a", { cast: false });
  const pcx = (P.x1 + P.x2) / 2;
  const pcz = (P.z1 + P.z2) / 2;
  [[P.x2 - P.x1, 0.12, 0, P.z1], [P.x2 - P.x1, 0.12, 0, P.z2]].forEach(([w, d, , z]) => F.B.box(w, 0.02, d, pcx, 0.05, z, "#ffffff", { cast: false }));
  F.B.box(0.12, 0.02, P.z2 - P.z1, pcx, 0.05, pcz, "#ffffff", { cast: false });
  F.B.cyl(2.0, 2.0, 0.02, pcx, 0.045, pcz, "#ffffff", { seg: 28, cast: false });
  F.B.cyl(1.88, 1.88, 0.025, pcx, 0.05, pcz, "#16a34a", { seg: 28, cast: false });
  [P.x1 + 0.4, P.x2 - 0.4].forEach((gx, i) => {
    F.B.box(0.12, 1.6, 0.12, gx, 0.8, pcz - 1.8, "#ffffff");
    F.B.box(0.12, 1.6, 0.12, gx, 0.8, pcz + 1.8, "#ffffff");
    F.B.box(0.12, 0.12, 3.7, gx, 1.6, pcz, "#ffffff");
    F.B.box(0.9, 1.5, 3.5, gx + (i ? 0.45 : -0.45), 0.8, pcz, "#e2e8f0", { glass: true });
    solid(F, gx - 0.5, gx + 0.5, pcz - 1.95, pcz + 1.95);
  });
  // lưới rào quanh sân (chừa lối vào phía trước)
  wallZ(F, P.z2 + 0.2, P.x1, P.x2, { glass: true, h: 2.6, t: 0.2, doors: [[pcx - 2, pcx + 2]] });
  wallX(F, P.x2 + 0.2, P.z1, P.z2, { glass: true, h: 2.6, t: 0.2 });
  // pickleball + cầu lông
  [["pickle", "#2563eb", "#93c5fd", 0.9], ["badminton", "#15803d", "#86efac", 1.55]].forEach(([key, base, line, netH]) => {
    const c = SPORTS[key];
    const cx = (c.x1 + c.x2) / 2;
    const cz = (c.z1 + c.z2) / 2;
    F.B.box(c.x2 - c.x1, 0.04, c.z2 - c.z1, cx, 0.02, cz, base, { cast: false });
    F.B.box(c.x2 - c.x1 - 1.0, 0.045, 0.08, cx, 0.03, c.z1 + 0.5, line, { cast: false });
    F.B.box(c.x2 - c.x1 - 1.0, 0.045, 0.08, cx, 0.03, c.z2 - 0.5, line, { cast: false });
    F.B.box(0.08, 0.045, c.z2 - c.z1 - 1.0, cx, 0.03, cz, line, { cast: false });
    F.B.box(c.x2 - c.x1 - 1.4, netH * 0.45, 0.04, cx, netH * 0.55, c.netZ, "#f8fafc", { glass: true });
    F.B.box(c.x2 - c.x1 - 1.4, 0.06, 0.06, cx, netH, c.netZ, "#ffffff");
    [c.x1 + 0.6, c.x2 - 0.6].forEach((x) => F.B.cyl(0.05, 0.05, netH, x, netH / 2, c.netZ, C.dark, { seg: 6 }));
    solid(F, c.x1 + 0.5, c.x2 - 0.5, c.netZ - 0.1, c.netZ + 0.1);
  });
  // góc cờ
  SPORTS.chess.forEach((t) => {
    F.B.block(1.1, 0.75, 1.1, t.x, 0, t.z, C.darkWood);
    F.B.box(0.9, 0.02, 0.9, t.x, 0.76, t.z, "#fef3c7", { cast: false });
    for (let i = 0; i < 6; i++) F.B.cyl(0.05, 0.05, 0.1, t.x - 0.3 + (i % 3) * 0.3, 0.82, t.z + (i < 3 ? -0.32 : 0.32), i < 3 ? "#b91c1c" : "#111827", { seg: 6 });
    solid(F, t.x - 0.6, t.x + 0.6, t.z - 0.6, t.z + 0.6);
    [-1.05, 1.05].forEach((dx) => F.B.block(0.5, 0.45, 0.5, t.x + dx, 0, t.z, "#a16207"));
  });
  // gym
  SPOT_LISTS.gymRun.forEach((s) => {
    F.B.block(0.9, 0.18, 1.9, s.x, 0, s.z + 0.3, "#1f2937");
    F.B.block(0.9, 1.3, 0.12, s.x, 0.18, s.z + 1.3, "#334155");
    F.B.box(0.7, 0.3, 0.1, s.x, 1.5, s.z + 1.3, "#0ea5e9", { cast: false });
  });
  solid(F, 20.8, 27.2, -8.9, -8.1);
  F.B.block(1.6, 0.5, 0.5, 32.4, 0, -5.2, "#111827");
  F.B.block(0.12, 1.6, 1.4, 32.9, 0, -5.2, C.steel);
  F.B.block(0.4, 1.6, 3.4, 33.2, 0, -1.2, "#334155");
  for (let i = 0; i < 6; i++) F.B.cyl(0.11, 0.11, 0.32, 32.9, 0.5 + (i % 3) * 0.42, -2.4 + Math.floor(i / 3) * 1.2 + (i % 3) * 0.3, "#111827", { rz: PI / 2, seg: 8 });
  solid(F, 31.6, 33.6, -5.7, 0.6);
  F.B.box(1.2, 0.03, 2.2, 23.5, 0.02, 4.6, "#a78bfa", { cast: false });
  F.B.box(1.2, 0.03, 2.2, 27.5, 0.02, 4.6, "#f472b6", { cast: false });
  [[-33, 11.8], [-2, 11.8], [33, 11.8], [18.6, -11.6]].forEach(([x, z]) => plant(F, x, z, 1.2));
  // Bóng & cầu bay qua lại giữa người chơi (do game cung cấp vị trí người đang chơi)
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4 }));
  ball.castShadow = true;
  ball.position.set(pcx, 0.22, pcz);
  const shuttle = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 8), new THREE.MeshStandardMaterial({ color: "#fefce8" }));
  const pball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: "#facc15" }));
  F.group.add(ball, shuttle, pball);
  shuttle.visible = false;
  pball.visible = false;
  const rally = { football: { obj: ball, from: null, to: null, t: 0, dur: 1, arc: 0.6 }, badminton: { obj: shuttle, from: null, to: null, t: 0, dur: 1.1, arc: 2.6 }, pickle: { obj: pball, from: null, to: null, t: 0, dur: 0.9, arc: 1.3 } };
  F.sportsRally = rally;
  F.updates.push((dt, t, ctx) => {
    if (!ctx?.players) return;
    Object.entries(rally).forEach(([key, R]) => {
      const pl = ctx.players(key);
      if (pl.length < 2) {
        R.obj.visible = key === "football";
        if (key === "football") { R.obj.position.y = 0.22; }
        R.from = null;
        return;
      }
      R.obj.visible = true;
      R.t += dt;
      if (!R.from || R.t >= R.dur || !pl.includes(R.to)) {
        R.from = R.to && pl.includes(R.to) ? R.to : pl[0];
        let next = pl[Math.floor(Math.random() * pl.length)];
        if (next === R.from) next = pl[(pl.indexOf(R.from) + 1) % pl.length];
        R.to = next;
        R.t = 0;
        R.dur = key === "football" ? 0.9 + Math.random() * 0.8 : R.dur;
      }
      const a = R.from.pos();
      const b = R.to.pos();
      const k = Math.min(1, R.t / R.dur);
      R.obj.position.set(a.x + (b.x - a.x) * k, (key === "football" ? 0.22 : 1.5) + Math.sin(k * PI) * R.arc, a.z + (b.z - a.z) * k);
      R.obj.rotation.x += dt * 8;
    });
  });
}

// ---------- TẦNG 6: Sân thượng ----------
function buildFloor6(F) {
  const rt = ROOMS.find((r) => r.id === "rooftop");
  slab(F, rt.x1, rt.x2, rt.z1, rt.z2, "#d6d3d1");
  // gạch lát kẻ ô
  for (let x = -32; x <= 56; x += 4) F.B.box(0.06, 0.01, 25.6, x, 0.005, 0, "#a8a29e", { cast: false });
  // lan can thấp
  wallZ(F, -13 + 0.15, rt.x1, rt.x2, { color: "#e7e5e4", h: 1.2, t: 0.3 });
  wallX(F, -34 + 0.15, -13, 13, { color: "#e7e5e4", h: 1.2, t: 0.3 });
  // bồn nước
  [[-30, -10], [-26.6, -10]].forEach(([x, z]) => {
    F.B.cyl(1.4, 1.4, 2.6, x, 1.6, z, "#e5e7eb", { seg: 16 });
    F.B.cyl(1.0, 1.0, 0.4, x, 0.2, z, "#94a3b8", { seg: 12 });
    solid(F, x - 1.5, x + 1.5, z - 1.5, z + 1.5);
  });
  // pin mặt trời
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
    const x = 36 + i * 3.3;
    const z = -10.6 + r * 3.2;
    F.B.box(3.0, 0.08, 2.2, x, 1.0, z, "#1e3a8a", { rx: -0.35 });
    F.B.box(0.1, 0.9, 0.1, x, 0.45, z + 0.6, C.steel);
  }
  solid(F, 34.2, 55.4, -12.2, -6.8);
  // chữ IPL khổng lồ
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.8), new THREE.MeshStandardMaterial({ map: texLoader.load("assets/brand/logo-ipl.png"), transparent: true, side: THREE.DoubleSide }));
  letters.material.map.colorSpace = THREE.SRGBColorSpace;
  letters.position.set(6, 3.4, -12.6);
  F.group.add(letters);
  F.B.box(12.4, 0.3, 0.6, 6, 0.9, -12.6, "#475569");
  // vườn + ghế đá + dù
  for (let i = 0; i < 6; i++) {
    const x = -18 + i * 8;
    F.B.block(4.6, 0.7, 1.4, x, 0, -6.6, "#92400e");
    F.B.box(4.4, 0.1, 1.2, x, 0.72, -6.6, "#4d7c0f", { cast: false });
    for (let k = 0; k < 4; k++) F.B.sphere(0.4, x - 1.6 + k * 1.05, 1.1, -6.6, k % 2 ? "#16a34a" : "#22c55e");
    solid(F, x - 2.4, x + 2.4, -7.4, -5.8);
  }
  SPOT_LISTS.rooftopBench.forEach((s, i) => { if (i % 2 === 0) { F.B.block(2.8, 0.45, 0.7, s.x + 0.7, 0, s.z, "#a8a29e"); } });
  [[-14, 4], [0, 4], [14, 4], [28, 4], [44, 4]].forEach(([x, z]) => {
    F.B.cyl(0.6, 0.6, 0.06, x, 0.9, z, C.white, { seg: 14 });
    F.B.cyl(0.06, 0.06, 0.9, x, 0.45, z, C.steel, { seg: 6 });
    F.B.cyl(0.04, 0.04, 2.6, x, 1.3, z, C.steel, { seg: 6 });
    F.B.cyl(0.05, 2.0, 0.6, x, 2.7, z, ["#f97316", "#0ea5e9", "#e11d48", "#16a34a", "#facc15"][Math.abs(x) % 5], { seg: 12 });
    [[-1, 0], [1, 0]].forEach(([dx]) => F.B.block(0.5, 0.5, 0.5, x + dx, 0, z, "#e7e5e4"));
    solid(F, x - 1.35, x + 1.35, z - 0.7, z + 0.7);
  });
  // cột đèn dây
  for (let x = -30; x <= 54; x += 12) F.B.cyl(0.07, 0.07, 3.2, x, 1.6, 12.2, "#334155", { seg: 6 });
  const bulbs = [];
  for (let x = -30; x < 54; x += 1.5) bulbs.push({ geo: new THREE.SphereGeometry(0.09, 6, 5), matrix: composeMatrix(x, 3.0 - Math.sin(((x + 30) % 12) / 12 * PI) * 0.4, 12.2) });
  const bulbMesh = new THREE.Mesh(mergeParts(bulbs, { withColor: false }), new THREE.MeshStandardMaterial({ color: "#fde68a", emissive: "#fbbf24", emissiveIntensity: 0.9 }));
  F.group.add(bulbMesh);
  plant(F, -32.5, 11.6, 1.4);
  plant(F, 56.5, 11.6, 1.4);
}

// Ghim POI 3D theo tầng
function addPins(F) {
  POIS_3D.filter((p) => p.floor === F.n).forEach((poi) => {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "poi-3d-pin" + (poi.id === "chotech" ? " poi-chotech" : "") + (poi.pantry ? " poi-pantry" : "") + (poi.id === "milktea" ? " poi-milktea" : "") + (poi.party ? " poi-party" : "");
    pin.dataset.poiId = poi.id;
    pin.innerHTML = `<span>${poi.icon}</span><span>${poi.label}</span>`;
    const obj = new CSS2DObject(pin);
    obj.position.set(poi.x, poi.pinY ?? (poi.id === "wiki" ? 5.15 : poi.id === "chotech" ? 4.35 : poi.id === "trophies" ? 3.55 : 2.65), poi.z);
    F.pins.add(obj);
    F.poiMarkers.push({ poi, element: pin, obj });
  });
}

// Nhãn tên tầng (chỉ hiện khi xem toàn tòa nhà)
function overviewTag(F) {
  const info = FLOORS[F.n - 1];
  const div = document.createElement("button");
  div.type = "button";
  div.className = "floor-tag";
  div.dataset.floor = String(F.n);
  div.innerHTML = `<b>${info.icon} ${info.name}</b><span>${info.title}</span>`;
  const obj = new CSS2DObject(div);
  obj.position.set(BUILD.minX - 3, 2.6, 6);
  obj.visible = false;
  F.group.add(obj);
  F.overviewTag = obj;
}

// =====================================================================
export function buildBuilding(scene, { buildWorld4, buildPantry, buildParty }) {
  const floors = {};
  for (let n = 1; n <= 6; n++) floors[n] = makeFloor(n);

  // tầng có sẵn: dựng lại vào đúng group của tầng
  const legacy = {};
  legacy.world = buildWorld4(floors[4].group);
  legacy.pantry = buildPantry(floors[2].group);
  legacy.party = buildParty(floors[5].group);
  Object.entries(LEGACY_OBSTACLES).forEach(([f, list]) => floors[f].obstacles.push(...list));

  for (let n = 1; n <= 6; n++) buildCommon(floors[n]);
  buildFloor1(floors[1]);
  buildFloor2(floors[2]);
  buildFloor3(floors[3]);
  buildFloor4(floors[4]);
  buildFloor5(floors[5]);
  buildFloor6(floors[6]);

  // Bàn ghế cho toàn bộ nhân sự mới (tầng 1–4)
  STAFF.forEach((m) => {
    const room = ROOMS.find((r) => r.id === m.dept);
    workstation(floors[m.floor], m, BRANDS[room.brand]);
  });

  // Rim mép sàn mỗi tầng (tạo cảm giác "lát cắt" tòa nhà khi xem tổng thể)
  for (let n = 1; n <= 6; n++) {
    const F = floors[n];
    F.B.box(BUILD.maxX - BUILD.minX + 0.4, 0.5, 0.3, (BUILD.minX + BUILD.maxX) / 2, -0.25, HALL.z2 + 0.1, "#475569", { cast: false });
    F.B.box(0.3, 0.5, HALL.z2 - BUILD.minZ, BUILD.minX - 0.1, -0.25, (BUILD.minZ + HALL.z2) / 2, "#475569", { cast: false });
    F.B.box(0.3, 0.5, HALL.z2 - BUILD.minZ, BUILD.maxX + 0.1, -0.25, (BUILD.minZ + HALL.z2) / 2, "#475569", { cast: false });
    F.B.build(F.group, `floor${n}`);
    if (F.screens.length) {
      const sm = new THREE.Mesh(mergeParts(F.screens, { withColor: false }), SCREEN_MAT);
      sm.matrixAutoUpdate = false;
      F.group.add(sm);
    }
    ROOMS.filter((r) => r.floor === n).forEach((r) => roomTag(F, r));
    addPins(F);
    overviewTag(F);
  }
  void getLightWoodTexture;
  return { floors, legacy };
}
