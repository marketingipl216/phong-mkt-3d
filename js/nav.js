// Tìm đường cho cả tòa nhà: lưới chặn tính sẵn theo từng tầng, A* dùng heap
// (nhanh hơn bản cũ quét Map), đi xuyên tầng qua lõi thang máy gần nhất.
export function createNav({ bounds, obstaclesByFloor, cores, floors = 6, step = 0.5 }) {
  const B = bounds;
  const COLW = 4;
  const nCols = Math.ceil((B.maxX - B.minX) / COLW) + 1;
  const F = {};

  for (let f = 1; f <= floors; f++) {
    const boxes = obstaclesByFloor[f] || [];
    const buckets = Array.from({ length: nCols }, () => []);
    boxes.forEach((b) => {
      const c1 = Math.max(0, Math.floor((b.minX - 1 - B.minX) / COLW));
      const c2 = Math.min(nCols - 1, Math.floor((b.maxX + 1 - B.minX) / COLW));
      for (let c = c1; c <= c2; c++) buckets[c].push(b);
    });
    F[f] = { boxes, buckets, grid: null };
  }

  function collides(f, x, z, pad = 0.28) {
    if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ) return true;
    const fl = F[f];
    if (!fl) return true;
    const c = Math.floor((x - B.minX) / COLW);
    const list = fl.buckets[c];
    if (!list) return true;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) return true;
    }
    return false;
  }

  function segmentBlocked(f, x1, z1, x2, z2, pad = 0.28) {
    const steps = Math.max(4, Math.ceil(Math.hypot(x2 - x1, z2 - z1) * 2.4));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (collides(f, x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, pad)) return true;
    }
    return false;
  }

  const cols = Math.floor((B.maxX - B.minX) / step) + 1;
  const rows = Math.floor((B.maxZ - B.minZ) / step) + 1;
  const N = cols * rows;
  const gScore = new Float32Array(N);
  const fScore = new Float32Array(N);
  const came = new Int32Array(N);
  const stamp = new Uint32Array(N); // "đã khởi tạo trong lần chạy này"
  const closed = new Uint32Array(N);
  let run = 1;
  const heap = new Int32Array(N * 4);
  let hSize = 0;

  function gridOf(f) {
    const fl = F[f];
    if (!fl.grid) {
      const g = new Uint8Array(N);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (collides(f, B.minX + c * step, B.minZ + r * step, 0.34)) g[r * cols + c] = 1;
        }
      }
      fl.grid = g;
    }
    return fl.grid;
  }

  const toC = (x) => Math.max(0, Math.min(cols - 1, Math.round((x - B.minX) / step)));
  const toR = (z) => Math.max(0, Math.min(rows - 1, Math.round((z - B.minZ) / step)));

  function hPush(i) {
    let k = hSize++;
    heap[k] = i;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (fScore[heap[p]] <= fScore[heap[k]]) break;
      const t = heap[p];
      heap[p] = heap[k];
      heap[k] = t;
      k = p;
    }
  }
  function hPop() {
    const top = heap[0];
    hSize--;
    if (hSize > 0) {
      heap[0] = heap[hSize];
      let k = 0;
      for (;;) {
        const l = k * 2 + 1;
        const r = l + 1;
        let m = k;
        if (l < hSize && fScore[heap[l]] < fScore[heap[m]]) m = l;
        if (r < hSize && fScore[heap[r]] < fScore[heap[m]]) m = r;
        if (m === k) break;
        const t = heap[m];
        heap[m] = heap[k];
        heap[k] = t;
        k = m;
      }
    }
    return top;
  }

  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];

  function astar(f, sx, sz, tx, tz) {
    if (!segmentBlocked(f, sx, sz, tx, tz)) return [{ x: tx, z: tz }];
    const grid = gridOf(f);
    run++;
    hSize = 0;
    const sc = toC(sx), sr = toR(sz), gc = toC(tx), gr = toR(tz);
    const start = sr * cols + sc;
    const goal = gr * cols + gc;
    stamp[start] = run;
    gScore[start] = 0;
    fScore[start] = Math.hypot(gc - sc, gr - sr);
    came[start] = -1;
    hPush(start);
    let found = false;
    let guard = 0;
    while (hSize > 0 && guard++ < 40000) {
      const cur = hPop();
      if (closed[cur] === run) continue;
      if (cur === goal) { found = true; break; }
      closed[cur] = run;
      const cc = cur % cols;
      const cr = (cur - cc) / cols;
      for (let d = 0; d < 8; d++) {
        const nc = cc + DIRS[d][0];
        const nr = cr + DIRS[d][1];
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const ni = nr * cols + nc;
        if (closed[ni] === run) continue;
        if (ni !== goal && grid[ni]) continue;
        if (d >= 4 && (grid[cr * cols + nc] || grid[nr * cols + cc])) continue; // không cắt góc
        const ng = gScore[cur] + DIRS[d][2];
        if (stamp[ni] !== run || ng < gScore[ni]) {
          stamp[ni] = run;
          gScore[ni] = ng;
          fScore[ni] = ng + Math.hypot(gc - nc, gr - nr) * 1.02;
          came[ni] = cur;
          hPush(ni);
        }
      }
    }
    if (!found) return [{ x: tx, z: tz }];
    const raw = [];
    let cur = goal;
    while (cur !== -1 && cur !== start) {
      const c = cur % cols;
      raw.push({ x: B.minX + c * step, z: B.minZ + ((cur - c) / cols) * step });
      cur = came[cur];
    }
    raw.reverse();
    if (raw.length) raw[raw.length - 1] = { x: tx, z: tz };
    // làm mượt bằng tầm nhìn thẳng
    const out = [];
    let ax = sx;
    let az = sz;
    for (let i = 0; i < raw.length; i++) {
      const last = i === raw.length - 1;
      if (!last && !segmentBlocked(f, ax, az, raw[i + 1].x, raw[i + 1].z)) continue;
      out.push(raw[i]);
      ax = raw[i].x;
      az = raw[i].z;
    }
    return out.length ? out : [{ x: tx, z: tz }];
  }

  // Đường đi có thể đổi tầng: waypoint cuối chặng 1 mang { ride: tầng đích }
  function path(sx, sz, sf, tx, tz, tf = sf) {
    if (!tf || sf === tf) return astar(sf, sx, sz, tx, tz);
    let best = cores[0];
    let bestD = Infinity;
    cores.forEach((c) => {
      const d = Math.hypot(c.spot.x - sx, c.spot.z - sz) + Math.hypot(c.spot.x - tx, c.spot.z - tz);
      if (d < bestD) { bestD = d; best = c; }
    });
    const leg1 = astar(sf, sx, sz, best.spot.x, best.spot.z);
    const last = leg1[leg1.length - 1];
    last.ride = tf;
    last.core = best.id;
    const leg2 = astar(tf, best.spot.x, best.spot.z, tx, tz);
    return [...leg1, ...leg2];
  }

  function randomFree(f, x1, x2, z1, z2, tries = 24) {
    for (let i = 0; i < tries; i++) {
      const x = x1 + Math.random() * (x2 - x1);
      const z = z1 + Math.random() * (z2 - z1);
      if (!collides(f, x, z, 0.45)) return { x, z };
    }
    return null;
  }

  return { collides, segmentBlocked, path, astar, randomFree, warm: (f) => gridOf(f) };
}
