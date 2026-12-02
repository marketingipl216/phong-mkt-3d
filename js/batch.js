// Gộp hình tĩnh: cả trăm khối hộp/trụ đồ nội thất của 1 tầng → 2–3 lưới (draw call)
// dùng màu theo đỉnh (vertex color) + 1 vật liệu dùng chung.
import * as THREE from "three";

export const VC_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.03 });
export const VC_GLASS = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.08,
  metalness: 0.1,
  transparent: true,
  opacity: 0.32,
  depthWrite: false
});

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const _c = new THREE.Color();
const _n3 = new THREE.Matrix3();
const _v = new THREE.Vector3();

export function composeMatrix(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  _p.set(x, y, z);
  _s.set(sx, sy, sz);
  return new THREE.Matrix4().compose(_p, _q, _s);
}

// Gộp nhiều phần { geo, matrix, color, uv? } thành 1 BufferGeometry (position, normal, color, uv)
export function mergeParts(parts, { withColor = true, uvOverride = null } = {}) {
  let vCount = 0;
  let iCount = 0;
  parts.forEach((p) => {
    vCount += p.geo.attributes.position.count;
    iCount += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count;
  });
  const pos = new Float32Array(vCount * 3);
  const nor = new Float32Array(vCount * 3);
  const col = withColor ? new Float32Array(vCount * 3) : null;
  const uv = new Float32Array(vCount * 2);
  const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
  let vo = 0;
  let io = 0;
  parts.forEach((p) => {
    const g = p.geo;
    const P = g.attributes.position;
    const N = g.attributes.normal;
    const U = g.attributes.uv;
    _n3.getNormalMatrix(p.matrix);
    if (withColor) _c.set(p.color || "#ffffff");
    const fixedUv = p.uv || uvOverride;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(p.matrix);
      pos[(vo + i) * 3] = _v.x;
      pos[(vo + i) * 3 + 1] = _v.y;
      pos[(vo + i) * 3 + 2] = _v.z;
      if (N) {
        _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize();
        nor[(vo + i) * 3] = _v.x;
        nor[(vo + i) * 3 + 1] = _v.y;
        nor[(vo + i) * 3 + 2] = _v.z;
      }
      if (withColor) {
        col[(vo + i) * 3] = _c.r;
        col[(vo + i) * 3 + 1] = _c.g;
        col[(vo + i) * 3 + 2] = _c.b;
      }
      if (fixedUv) {
        uv[(vo + i) * 2] = fixedUv[0];
        uv[(vo + i) * 2 + 1] = fixedUv[1];
      } else if (p.uvFn) {
        const r = p.uvFn(i, U);
        uv[(vo + i) * 2] = r[0];
        uv[(vo + i) * 2 + 1] = r[1];
      } else if (U) {
        uv[(vo + i) * 2] = U.getX(i);
        uv[(vo + i) * 2 + 1] = U.getY(i);
      }
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo;
      io += g.index.count;
    } else {
      for (let i = 0; i < P.count; i++) idx[io + i] = vo + i;
      io += P.count;
    }
    vo += P.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  if (withColor) out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

// Hình học cơ bản dùng chung (chỉ dùng lúc dựng, sau khi gộp thì không cần nữa)
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = {};
function cylGeo(rt, rb, seg) {
  const k = `${rt.toFixed(3)}|${rb.toFixed(3)}|${seg}`;
  if (!CYL[k]) CYL[k] = new THREE.CylinderGeometry(rt, rb, 1, seg);
  return CYL[k];
}
const SPH = {};
function sphGeo(seg) {
  if (!SPH[seg]) SPH[seg] = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7)));
  return SPH[seg];
}

export class StaticBatch {
  constructor() {
    this.cast = [];
    this.flat = [];
    this.glass = [];
  }
  _bucket(opt) {
    if (opt.glass) return this.glass;
    return opt.cast === false ? this.flat : this.cast;
  }
  // Hộp chữ nhật tâm (x, y, z)
  box(w, h, d, x, y, z, color, opt = {}) {
    this._bucket(opt).push({ geo: BOX, matrix: composeMatrix(x, y, z, opt.rx || 0, opt.ry || 0, opt.rz || 0, w, h, d), color });
    return this;
  }
  // Hộp đặt từ mặt sàn lên (y = đáy)
  block(w, h, d, x, y0, z, color, opt = {}) {
    return this.box(w, h, d, x, y0 + h / 2, z, color, opt);
  }
  cyl(rt, rb, h, x, y, z, color, opt = {}) {
    const seg = opt.seg || 12;
    this._bucket(opt).push({ geo: cylGeo(rt, rb, seg), matrix: composeMatrix(x, y, z, opt.rx || 0, opt.ry || 0, opt.rz || 0, 1, h, 1), color });
    return this;
  }
  sphere(r, x, y, z, color, opt = {}) {
    const g = sphGeo(opt.seg || 10);
    this._bucket(opt).push({ geo: g, matrix: composeMatrix(x, y, z, 0, 0, 0, r * (opt.sx || 1), r * (opt.sy || 1), r * (opt.sz || 1)), color });
    return this;
  }
  geo(geometry, matrix, color, opt = {}) {
    this._bucket(opt).push({ geo: geometry, matrix, color });
    return this;
  }
  // Tạo lưới gộp, gắn vào parent
  build(parent, name = "batch") {
    const out = [];
    if (this.cast.length) {
      const m = new THREE.Mesh(mergeParts(this.cast), VC_MAT);
      m.castShadow = true;
      m.receiveShadow = true;
      m.name = `${name}-cast`;
      m.matrixAutoUpdate = false;
      parent.add(m);
      out.push(m);
    }
    if (this.flat.length) {
      const m = new THREE.Mesh(mergeParts(this.flat), VC_MAT);
      m.receiveShadow = true;
      m.name = `${name}-flat`;
      m.matrixAutoUpdate = false;
      parent.add(m);
      out.push(m);
    }
    if (this.glass.length) {
      const m = new THREE.Mesh(mergeParts(this.glass), VC_GLASS);
      m.name = `${name}-glass`;
      m.renderOrder = 2;
      m.matrixAutoUpdate = false;
      parent.add(m);
      out.push(m);
    }
    this.cast = [];
    this.flat = [];
    this.glass = [];
    return out;
  }
}
