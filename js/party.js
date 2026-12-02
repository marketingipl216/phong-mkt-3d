// Party Room: 8 nhân vật khách (Ban lãnh đạo & các Lead chi nhánh) hoạt động độc lập,
// chỉ đi lại trong Party Room (không bao giờ sang phòng MKT / Chợ Tech).
// Tương tác: mời beer, 123 dô, đồng khởi, đánh bida, hát karaoke + các hoạt động tự chủ.
// Thiết kế nguyên bản cho văn phòng IPL.
import { PARTY, PARTY_BOUNDS } from "./data.js";
import { applyActionAnim } from "./lifesim.js";

// Party Room nằm ở tầng 5. Khách = nhân viên thật của tòa nhà lên chơi một lúc rồi về bàn
// (không còn nhân vật nhân bản riêng cho Party).
export const PARTY_FLOOR = 5;

const PI = Math.PI;
const sp = (x, z, rotY) => ({ x, z, rotY });
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

// ---------- Vị trí đứng / ngồi ----------
const T = PARTY.table;
const TABLE_SEATS = [];
[-3.2, -1.6, 0, 1.6, 3.2].forEach((ox) => {
  TABLE_SEATS.push(sp(T.x + ox, T.z - 2.1, 0));
  TABLE_SEATS.push(sp(T.x + ox, T.z + 2.1, PI));
});
TABLE_SEATS.push(sp(T.x - T.w / 2 - 0.9, T.z, PI / 2), sp(T.x + T.w / 2 + 0.9, T.z, -PI / 2));

const SOFA_ROT = 2.32;
const SPOTS = {
  table: TABLE_SEATS,
  bar: [45.6, 47.1, 48.6, 50.1].map((x) => sp(x, -8.45, PI)),
  fridge: [sp(42.5, -10.3, PI)],
  grill: [sp(39.4, -10.55, PI)],
  prep: [sp(36.6, -10.55, PI)],
  poolA: [sp(53.6, 0.85, 0)],
  poolB: [sp(53.6, 7.15, PI)],
  sing: [sp(55.7, -8.4, face(55.7, -8.4, 51.6, -4.3)), sp(55.7, -6.5, face(55.7, -6.5, 51.6, -4.3))],
  audience: [sp(51.19, -4.74, SOFA_ROT), sp(52.01, -3.86, SOFA_ROT)],
  smoke: [sp(53.7, 10.4, face(53.7, 10.4, 54.5, 11)), sp(55.3, 10.4, face(55.3, 10.4, 54.5, 11)), sp(54.5, 12.0, PI)],
  mingle: [sp(44, -5, 0), sp(47.5, -5.2, 0), sp(41, 6.6, 0), sp(46, 7.6, 0), sp(49.5, -2, 0), sp(38.6, 5.2, 0), sp(38.5, -3.5, 0), sp(43, 10, 0)]
};
const SIT_KEYS = new Set(["table", "audience"]);

const TABLE_TALK = [
  "Quý này doanh số chi nhánh tăng đẹp ghê!",
  "Món lẩu này ngon thiệt, ai nấu vậy?",
  "Tuần sau họp giao ban nhớ mang số liệu nha!",
  "Khách iCare dạo này đông dữ!",
  "Bên iMobile mới về lô hàng mới đó!",
  "iRecovery cứu dữ liệu ca khó vừa xong 😎",
  "Ăn đi, ăn đi, đừng khách sáo!",
  "Thịt nướng thơm quá trời!",
  "Năm nay mình đi team building ở đâu ta?",
  "Cuối năm thưởng to nha anh em! 🧧"
];
const BAR_TALK = ["Cho thêm đá nha! 🧊", "Ly này hơi bị đậm 🥃", "Beer tươi mát lạnh! 🍺", "Thêm 1 chai nữa nào!"];
const GRILL_TALK = ["🍖 Ba chỉ nướng chín rồi nè!", "🔥 Lửa than vừa đẹp!", "🦐 Tôm nướng muối ớt tới đây!", "🌽 Bắp nướng mỡ hành ai ăn không?"];
const SMOKE_TALK = ["🚬 Ra đây hít thở chút...", "😮‍💨 Chuyện công việc để mai tính!", "🚬 Mấy đứa nhỏ đừng bắt chước nha!"];
const POOL_TALK = ["🎱 Bi số 8 góc trái!", "🎱 Cú này ăn chắc!", "😅 Trượt mất rồi!", "🎱 Đẹp! Hai bi một lúc!"];
const KARAOKE_LINES = [
  "🎤 ♪ Đêm nay anh em mình chung vui ♪",
  "🎤 ♪ Nâng ly lên cho bao năm tháng ♪",
  "🎤 ♪ Văn phòng mình sáng đèn mỗi ngày ♪",
  "🎤 ♪ Cùng nhau đi qua những thăng trầm ♪",
  "🎤 ♪ Ngày mai lại cố gắng hết mình ♪",
  "🎤 ♪ IPL ơi mãi bên nhau ♪"
];
const CHEER_WORDS = ["DÔ!!! 🍻", "Dôôô! 🍺", "Zô zô zô! 🍻", "DÔ DÔ! 🥂", "Một trăm phần trăm! 💯"];
const AFTER_CHUG = ["Khàaa! 😆", "Đã quá! 🤩", "Sảng khoái! 😎", "Thêm chai nữa! 🍺", "Hết ly rồi nha! 💯"];

// ---------- Lưới A* trong phạm vi Party Room ----------
function gridPath(sx, sz, tx, tz, blocked) {
  const B = PARTY_BOUNDS;
  const seg = (x1, z1, x2, z2) => {
    const steps = Math.max(4, Math.ceil(Math.hypot(x2 - x1, z2 - z1) * 2.2));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (blocked(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 0.36)) return true;
    }
    return false;
  };
  if (!seg(sx, sz, tx, tz)) return [{ x: tx, z: tz }];
  const step = 0.8;
  const cols = Math.floor((B.maxX - B.minX) / step) + 1;
  const rows = Math.floor((B.maxZ - B.minZ) / step) + 1;
  const toG = (x, z) => ({ c: Math.max(0, Math.min(cols - 1, Math.round((x - B.minX) / step))), r: Math.max(0, Math.min(rows - 1, Math.round((z - B.minZ) / step))) });
  const toW = (c, r) => ({ x: B.minX + c * step, z: B.minZ + r * step });
  const s = toG(sx, sz);
  const g = toG(tx, tz);
  const key = (c, r) => c * 1000 + r;
  const sk = key(s.c, s.r);
  const gk = key(g.c, g.r);
  const open = new Map([[sk, { c: s.c, r: s.r, g: 0, f: 0 }]]);
  const closed = new Set();
  const from = new Map();
  const dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]];
  let found = false;
  let guard = 0;
  while (open.size && guard++ < 6000) {
    let bk = null;
    let bn = null;
    for (const [k, n] of open) if (!bn || n.f < bn.f) { bn = n; bk = k; }
    if (bk === gk) { found = true; break; }
    open.delete(bk);
    closed.add(bk);
    for (const [dc, dr, cost] of dirs) {
      const nc = bn.c + dc;
      const nr = bn.r + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nk = key(nc, nr);
      if (closed.has(nk)) continue;
      const w = toW(nc, nr);
      if (nk !== gk && blocked(w.x, w.z, 0.34)) continue;
      const ng = bn.g + cost;
      const ex = open.get(nk);
      if (!ex || ng < ex.g) {
        from.set(nk, bk);
        open.set(nk, { c: nc, r: nr, g: ng, f: ng + Math.hypot(g.c - nc, g.r - nr) });
      }
    }
  }
  if (!found) return [{ x: tx, z: tz }];
  const pts = [];
  let cur = gk;
  while (cur !== undefined && cur !== sk) {
    pts.push(toW(Math.floor(cur / 1000), cur % 1000));
    cur = from.get(cur);
  }
  pts.reverse();
  if (pts.length) pts[pts.length - 1] = { x: tx, z: tz };
  const out = [];
  let ax = sx;
  let az = sz;
  for (let i = 0; i < pts.length; i++) {
    const last = i === pts.length - 1;
    if (!last && !seg(ax, az, pts[i + 1].x, pts[i + 1].z)) continue;
    out.push(pts[i]);
    ax = pts[i].x;
    az = pts[i].z;
  }
  return out.length ? out : [{ x: tx, z: tz }];
}

function angleLerp(a, b, t) {
  let diff = ((b - a + PI) % (PI * 2)) - PI;
  if (diff < -PI) diff += PI * 2;
  return a + diff * t;
}

// =====================================================================
export function createParty(ctx) {
  const room = ctx.room;
  const agents = {}; // id -> { id, guest, member, actor, task, pause, held, heldMeshes }
  const guestIds = [];
  const reserved = {}; // "key:index" -> agentId
  let events = []; // nhóm sự kiện (123 dô / đồng khởi / mời beer)
  let toastTimer = 50;

  const insideParty = (x, z) => x >= PARTY_BOUNDS.minX && x <= PARTY_BOUNDS.maxX && z >= PARTY_BOUNDS.minZ && z <= PARTY_BOUNDS.maxZ;
  const guestBlocked = (x, z, pad = 0.28) => !insideParty(x, z) || ctx.collides(x, z, pad, PARTY_FLOOR);
  let clock = 0;

  // ----- Nhận / trả khách (nhân viên lên Party Room) -----
  function adopt(id, stay = 70 + Math.random() * 60) {
    const actor = ctx.actors[id];
    const member = ctx.getMember(id);
    if (!actor || !member || agents[id]) return false;
    agents[id] = { id, guest: true, member, actor, task: null, pause: 0.5 + Math.random() * 1.5, until: clock + stay };
    guestIds.push(id);
    actor.fig.labelDiv.classList.add("party-guest");
    return true;
  }
  function release(id, silent = false) {
    const a = agents[id];
    if (!a || !a.guest) return;
    endTask(a, true);
    a.inEvent = false;
    events = events.filter((ev) => !ev.parts.includes(id));
    setHeld(a, null);
    a.actor.anim = null;
    a.actor.seated = false;
    delete agents[id];
    const i = guestIds.indexOf(id);
    if (i >= 0) guestIds.splice(i, 1);
    a.actor.fig.labelDiv.classList.remove("party-guest");
    if (!silent) ctx.onGuestLeave?.(id);
  }

  function playerAgent() {
    const pid = ctx.controlledId();
    const actor = ctx.actors[pid];
    if (!actor) return null;
    if (agents[pid]?.guest) release(pid, true);
    if (!agents[pid] || agents[pid].actor !== actor) {
      // giữ task cũ nếu đổi nhân vật
      Object.keys(agents).forEach((k) => {
        if (!agents[k].guest) {
          endTask(agents[k], true);
          delete agents[k];
        }
      });
      agents[pid] = { id: pid, guest: false, member: ctx.getMember(pid), actor, task: null };
    }
    return agents[pid];
  }
  const nameOf = (id) => (agents[id]?.member || ctx.getMember(id) || {}).name || "";

  // ----- Held items (dùng chung hệ đồ cầm tay của life-sim) -----
  function setHeld(a, kind) {
    ctx.setHeld(a.id, kind || null);
  }
  const heldOf = (a) => ctx.getHeld?.(a.id) || null;

  // ----- Reservations -----
  function reserve(key, id, prefer = null) {
    const list = SPOTS[key];
    const order = list.map((_, i) => i);
    if (prefer === "random") order.sort(() => Math.random() - 0.5);
    for (const i of order) {
      const k = `${key}:${i}`;
      if (!reserved[k] || reserved[k] === id) {
        reserved[k] = id;
        return { key: k, spot: list[i] };
      }
    }
    return null;
  }
  function releaseAll(id) {
    Object.keys(reserved).forEach((k) => { if (reserved[k] === id) delete reserved[k]; });
  }
  function holderOf(k) {
    return reserved[k] || null;
  }

  // ----- Task engine (dùng chung cho khách & người chơi) -----
  // task: { label, spot, sit, phase: walk|wait|do, path, t, dur, anim, held, script:[[t,text]], sync, appliance, onStart, onEnd, tick }
  function setTask(a, task) {
    endTask(a, true);
    a.task = { phase: "walk", t: 0, said: 0, stuck: 0, ...task };
    if (!a.task.spot) startDo(a);
  }
  function endTask(a, interrupted) {
    const tk = a.task;
    if (!tk) return;
    if (tk.applianceOn && tk.appliance) room.setActive(tk.appliance, false);
    tk.applianceOn = false;
    a.task = null;
    a.actor.anim = null;
    if (tk.sit && a.actor.seated && tk.spot) {
      a.actor.seated = false;
      // lùi ra khỏi ghế
      const back = tk.spot.rotY;
      const nx = tk.spot.x - Math.sin(back) * 0.75;
      const nz = tk.spot.z - Math.cos(back) * 0.75;
      if (!(a.guest ? guestBlocked(nx, nz, 0.2) : ctx.collides(nx, nz, 0.2, a.actor.floor))) {
        a.actor.x = nx;
        a.actor.z = nz;
      }
    }
    releaseAll(a.id);
    tk.onEnd?.(a, interrupted);
    if (tk.sync) {
      // bạn chơi cùng cũng dừng
      tk.sync.members.forEach((oid) => {
        if (oid !== a.id && agents[oid]?.task?.sync === tk.sync) endTask(agents[oid], interrupted);
      });
    }
    if (!a.guest) ctx.publishPose?.(true);
  }
  function startDo(a) {
    const tk = a.task;
    tk.phase = "do";
    tk.t = 0;
    tk.said = 0;
    a.actor.moving = false;
    if (tk.spot) {
      a.actor.x = tk.spot.x;
      a.actor.z = tk.spot.z;
      a.actor.rotY = tk.spot.rotY;
    }
    a.actor.seated = Boolean(tk.sit);
    a.actor.anim = tk.anim || null;
    if (tk.held !== undefined) setHeld(a, tk.held);
    if (tk.appliance) {
      room.setActive(tk.appliance, true);
      tk.applianceOn = true;
    }
    tk.onStart?.(a);
    if (!a.guest) ctx.publishPose?.(true);
  }

  function moveAgent(a, tx, tz, speed, dt) {
    const actor = a.actor;
    const dx = tx - actor.x;
    const dz = tz - actor.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.001) return false;
    const sx = (dx / len) * speed * dt;
    const sz = (dz / len) * speed * dt;
    let mx = 0;
    let mz = 0;
    if (!guestBlocked(actor.x + sx, actor.z + sz)) { mx = sx; mz = sz; }
    else if (!guestBlocked(actor.x + sx, actor.z)) mx = sx;
    else if (!guestBlocked(actor.x, actor.z + sz)) mz = sz;
    else if (!guestBlocked(actor.x - sz, actor.z + sx)) { mx = -sz; mz = sx; }
    else if (!guestBlocked(actor.x + sz, actor.z - sx)) { mx = sz; mz = -sx; }
    if (!mx && !mz) return false;
    actor.x += mx;
    actor.z += mz;
    actor.moving = true;
    actor.seated = false;
    actor.rotY = angleLerp(actor.rotY, Math.atan2(mx, mz), Math.min(1, dt * 12));
    return true;
  }

  function updateTask(a, dt) {
    const tk = a.task;
    const actor = a.actor;
    if (!tk) return;
    if (tk.phase === "walk" && !a.guest) {
      // người chơi: có thể đang ở tầng khác → đi thang máy lên tầng 5
      if (!tk.path) tk.path = ctx.buildWalkPath(actor.x, actor.z, tk.spot.x, tk.spot.z, actor.floor, PARTY_FLOOR);
      actor.moving = false;
      tk.walkT = (tk.walkT || 0) + dt;
      const st = tk.path.length ? ctx.stepPath(actor, tk.path, 6.0, dt) : "arrived";
      if (st === "arrived" || tk.walkT > 80) {
        if (actor.floor !== PARTY_FLOOR) ctx.setFloor?.(a.id, PARTY_FLOOR);
        arrive(a);
      }
      ctx.publishPose?.(false);
      return;
    }
    if (tk.phase === "walk") {
      if (!tk.path) tk.path = gridPath(actor.x, actor.z, tk.spot.x, tk.spot.z, guestBlocked);
      const wp = tk.path[0];
      actor.moving = false;
      tk.walkT = (tk.walkT || 0) + dt;
      if (a.guest && tk.walkT > 20) {
        arrive(a); // kẹt quá lâu → vào chỗ luôn
        return;
      }
      if (!wp) {
        arrive(a);
        return;
      }
      const d = Math.hypot(wp.x - actor.x, wp.z - actor.z);
      if (d < 0.3) {
        tk.path.shift();
        if (!tk.path.length) arrive(a);
        return;
      }
      const ok = moveAgent(a, wp.x, wp.z, a.guest ? 3.0 : 6.0, dt);
      if (!ok) {
        tk.stuck += dt;
        tk.path.shift();
        if (!tk.path.length || tk.stuck > 1.5) arrive(a); // tới gần đủ thì "snap" vào chỗ
      }
      if (!a.guest) ctx.publishPose?.(false);
      return;
    }
    if (tk.phase === "wait") {
      actor.moving = false;
      actor.anim = tk.waitAnim || "wait";
      tk.waitT = (tk.waitT || 0) + dt;
      if (tk.waitT > 25) endTask(a, true); // bạn chơi không tới
      return;
    }
    // do
    if (a.inEvent) return; // đang cụng ly: tạm dừng tiến độ
    tk.t += dt;
    if (tk.script) {
      while (tk.said < tk.script.length && tk.t >= tk.script[tk.said][0]) {
        const [, text, who] = tk.script[tk.said];
        ctx.say(who || a.id, text, 3000);
        tk.said += 1;
      }
    }
    tk.tick?.(a, dt);
    if (tk.dur && tk.t >= tk.dur) {
      const next = tk.then;
      endTask(a, false);
      if (next) setTask(a, next(a));
    }
  }
  function arrive(a) {
    const tk = a.task;
    tk.path = [];
    if (tk.sync) {
      tk.sync.arrived.add(a.id);
      if (tk.sync.arrived.size < tk.sync.members.length) {
        tk.phase = "wait";
        a.actor.moving = false;
        a.actor.x = tk.spot.x;
        a.actor.z = tk.spot.z;
        a.actor.rotY = tk.spot.rotY;
        if (tk.held !== undefined) setHeld(a, tk.held);
        return;
      }
      tk.sync.members.forEach((oid) => {
        const o = agents[oid];
        if (o && o.task?.sync === tk.sync && o.id !== a.id) startDo(o);
      });
    }
    startDo(a);
  }

  // ----- Hoạt động tự chủ của khách -----
  const idleGuests = () => guestIds.filter((id) => !agents[id].task && !agents[id].inEvent);
  function guestTask(kind, a) {
    if (kind === "table") {
      const r = reserve("table", a.id, "random");
      if (!r) return null;
      const lines = [[rnd(1, 4), pick(TABLE_TALK)], [rnd(9, 13), pick(TABLE_TALK)]];
      return {
        label: "table", spot: r.spot, sit: true, dur: rnd(18, 28), anim: "eat", held: Math.random() < 0.6 ? "beer" : null, script: lines,
        tick: (ag) => {
          const ph = Math.floor(ag.task.t / 4) % 3;
          ag.actor.anim = ph === 0 ? "eat" : ph === 1 ? (heldOf(ag) ? "drink" : "talk") : "talk";
        }
      };
    }
    if (kind === "bar") {
      const r = reserve("bar", a.id, "random");
      if (!r) return null;
      return { label: "bar", spot: r.spot, dur: rnd(10, 16), anim: "drink", held: Math.random() < 0.5 ? "liquor" : "beer", script: [[1.5, pick(BAR_TALK)]] };
    }
    if (kind === "fridge") {
      const r = reserve("fridge", a.id);
      if (!r) return null;
      return {
        label: "fridge", spot: r.spot, dur: 3, anim: "reach", appliance: "beer_fridge", script: [[0.3, "🍺 Lấy chai beer mát lạnh!"]],
        onEnd: (ag, intr) => { if (!intr) setHeld(ag, "beer"); },
        then: (ag) => guestTask("table", ag) || guestTask("mingle", ag)
      };
    }
    if (kind === "grill") {
      const r = reserve("grill", a.id) || reserve("prep", a.id);
      if (!r) return null;
      return { label: "grill", spot: r.spot, dur: rnd(12, 18), anim: "cook", held: null, appliance: "party_kitchen", script: [[1, pick(GRILL_TALK)], [8, pick(GRILL_TALK)]] };
    }
    if (kind === "smoke") {
      const r = reserve("smoke", a.id, "random");
      if (!r) return null;
      return { label: "smoke", spot: r.spot, dur: rnd(10, 15), anim: "smoke", held: "cig", appliance: "smoking", script: [[1.2, pick(SMOKE_TALK)]], onEnd: (ag) => setHeld(ag, null) };
    }
    if (kind === "mingle") {
      const r = reserve("mingle", a.id, "random");
      if (!r) return null;
      return { label: "mingle", spot: r.spot, dur: rnd(8, 12), anim: heldOf(a) ? "drink" : "talk", script: [[1, pick(TABLE_TALK)]] };
    }
    if (kind === "audience") {
      const r = reserve("audience", a.id, "random");
      if (!r) return null;
      return { label: "audience", spot: r.spot, sit: true, dur: rnd(12, 18), anim: "watch", script: [[rnd(2, 6), pick(["Hay quá! 👏", "Hát nữa đi! 🎤", "Encore! 🙌"])]] };
    }
    return null;
  }

  // Cặp đánh bida (2 agent)
  function startPoolMatch(aId, bId, dur = 18) {
    const A = agents[aId];
    const Bg = agents[bId];
    [A, Bg].forEach((x) => endTask(x, true));
    // giải phóng bàn bida nếu đang có người khác
    ["poolA:0", "poolB:0"].forEach((k) => {
      const h = holderOf(k);
      if (h && h !== aId && h !== bId && agents[h]) endTask(agents[h], true);
    });
    const sync = { members: [aId, bId], arrived: new Set() };
    const rA = reserve("poolA", aId);
    const rB = reserve("poolB", bId);
    const script = [[0.5, `🎱 Chơi 1 ván nha ${nameOf(bId)}!`, aId], [2.2, "Chơi luôn! Thua là uống nha 🍺", bId], [6, pick(POOL_TALK), aId], [10, pick(POOL_TALK), bId], [14, pick(POOL_TALK), aId]];
    const mk = (spot, anim, isA) => ({
      label: "pool", spot, sync, dur: dur, anim, held: "cue", appliance: isA ? "pool" : null, script: isA ? script : null,
      tick: (ag) => {
        const turn = Math.floor(ag.task.t / 3) % 2 === (isA ? 0 : 1);
        ag.actor.anim = turn ? "cue" : "watch";
      },
      onEnd: (ag, intr) => {
        setHeld(ag, null);
        if (isA && !intr) {
          const win = Math.random() < 0.5 ? aId : bId;
          const lose = win === aId ? bId : aId;
          ctx.say(win, "🏆 Thắng rồi! Uống đi nha 😆", 3200);
          ctx.say(lose, "😅 Ván sau phục thù!", 3200);
          ctx.ticker(`🎱 ${nameOf(win)} thắng ${nameOf(lose)} một ván bida ở Party Room!`);
        }
      }
    });
    setTask(A, mk(rA.spot, "cue", true));
    setTask(Bg, mk(rB.spot, "watch", false));
  }

  // Song ca karaoke
  function startKaraoke(aId, bId, dur = 18) {
    const ids = bId ? [aId, bId] : [aId];
    ids.forEach((id) => endTask(agents[id], true));
    ["sing:0", "sing:1"].forEach((k) => {
      const h = holderOf(k);
      if (h && !ids.includes(h) && agents[h]) endTask(agents[h], true);
    });
    const sync = { members: ids, arrived: new Set() };
    const lines = [...KARAOKE_LINES].sort(() => Math.random() - 0.5);
    const script = [];
    for (let i = 0; i < 6; i++) script.push([1 + i * 2.8, lines[i % lines.length], ids[i % ids.length]]);
    ids.forEach((id, i) => {
      const r = reserve("sing", id);
      setTask(agents[id], {
        label: "karaoke", spot: r.spot, sync, dur, anim: "sing", held: "mic", appliance: i === 0 ? "karaoke" : null, script: i === 0 ? script : null,
        onEnd: (ag, intr) => {
          setHeld(ag, null);
          if (i === 0 && !intr) {
            ctx.ticker(`🎤 ${ids.map(nameOf).join(" & ")} vừa ${ids.length > 1 ? "song ca" : "hát"} cực sung ở Party Room — cả phòng vỗ tay! 👏`);
            guestIds.filter((g) => !ids.includes(g)).slice(0, 3).forEach((g, k) => setTimeout(() => ctx.say(g, pick(["👏👏 Hay quá!", "Ca sĩ thứ thiệt! 🎤", "Hát thêm bài nữa! 🙌"]), 2600), k * 500));
          }
        }
      });
    });
    // 1–2 khách rảnh ra ghế khán giả
    idleGuests().filter((g) => !ids.includes(g)).slice(0, 2).forEach((g) => {
      const t = guestTask("audience", agents[g]);
      if (t) setTask(agents[g], t);
    });
  }

  function guestAutonomy(a) {
    const r = Math.random();
    // bida theo cặp
    if (r < 0.12 && !holderOf("poolA:0") && !holderOf("poolB:0")) {
      const partner = idleGuests().find((id) => id !== a.id);
      if (partner) {
        startPoolMatch(a.id, partner);
        return true;
      }
    }
    if (r < 0.2 && !holderOf("sing:0")) {
      const partner = Math.random() < 0.5 ? idleGuests().find((id) => id !== a.id) : null;
      startKaraoke(a.id, partner || null, 16);
      return true;
    }
    const weights = [["table", 38], ["bar", 14], ["fridge", 10], ["grill", 9], ["smoke", 8], ["mingle", 10]];
    let total = weights.reduce((s, w) => s + w[1], 0);
    let x = Math.random() * total;
    for (const [k, w] of weights) {
      x -= w;
      if (x <= 0) {
        const t = guestTask(k, a) || guestTask("table", a) || guestTask("mingle", a);
        if (t) {
          setTask(a, t);
          return true;
        }
        return false;
      }
    }
    return false;
  }

  // ----- Sự kiện nhóm: 123 dô / đồng khởi / mời beer -----
  function startGroupToast(initiatorId, participantIds, chug) {
    const parts = [...new Set([initiatorId, ...participantIds])].filter((id) => agents[id] && !agents[id].inEvent);
    if (parts.length < 2) return false;
    parts.forEach((id) => {
      const a = agents[id];
      a.inEvent = true;
      if (!heldOf(a) || (heldOf(a) !== "beer" && heldOf(a) !== "liquor")) setHeld(a, "beer");
      a.actor.moving = false;
      if (!a.task && !a.actor.seated) {
        // quay mặt về người khởi xướng
        const ini = agents[initiatorId].actor;
        if (id !== initiatorId) a.actor.rotY = face(a.actor.x, a.actor.z, ini.x, ini.z);
      }
    });
    const ini = agents[initiatorId];
    if (!ini.actor.seated) {
      const others = parts.filter((p) => p !== initiatorId).map((p) => agents[p].actor);
      const cx = others.reduce((s, o) => s + o.x, 0) / others.length;
      const cz = others.reduce((s, o) => s + o.z, 0) / others.length;
      ini.actor.rotY = face(ini.actor.x, ini.actor.z, cx, cz);
    }
    events.push({ kind: chug ? "dongkhoi" : "toast", parts, initiatorId, t: 0, step: 0 });
    return true;
  }

  function updateEvents(dt) {
    events = events.filter((ev) => {
      ev.t += dt;
      const ini = ev.initiatorId;
      const others = ev.parts.filter((p) => p !== ini);
      const steps = ev.kind === "beer"
        ? [
            [0, () => { ctx.say(ini, `🍺 Mời ${nameOf(others[0])} một ly nha!`, 2600); setAnim(ev.parts, "cheer"); }],
            [1.6, () => ctx.say(others[0], pick(["Cảm ơn nha, dô! 🍻", "Ok luôn! Dô! 🍺", "Nể lắm mới uống đó nha 😆"]), 2600)],
            [2.6, () => setAnim(ev.parts, "drink")],
            [5.2, () => null]
          ]
        : [
            [0, () => { ctx.say(ini, ev.kind === "dongkhoi" ? "🍺 Đồng khởi nha anh em! Trăm phần trăm!" : "🍻 Nào nào, nâng ly lên anh em!", 2600); setAnim(ev.parts, "cheer"); }],
            [1.4, () => ctx.say(ini, "1️⃣ MỘT!", 900)],
            [2.2, () => ctx.say(ini, "2️⃣ HAI!", 900)],
            [3.0, () => ctx.say(ini, "3️⃣ BA!", 900)],
            [3.8, () => ev.parts.forEach((p, i) => ctx.say(p, i === 0 ? "DÔ!!! 🍻" : pick(CHEER_WORDS), 2200))],
            [4.8, () => setAnim(ev.parts, ev.kind === "dongkhoi" ? "chug" : "drink")],
            [ev.kind === "dongkhoi" ? 8.6 : 7.0, () => { if (ev.kind === "dongkhoi") ev.parts.forEach((p) => ctx.say(p, pick(AFTER_CHUG), 2400)); }],
            [ev.kind === "dongkhoi" ? 9.6 : 7.4, () => null]
          ];
      while (ev.step < steps.length && ev.t >= steps[ev.step][0]) {
        steps[ev.step][1]();
        ev.step += 1;
      }
      if (ev.step >= steps.length) {
        ev.parts.forEach((p) => {
          const a = agents[p];
          if (!a) return;
          a.inEvent = false;
          a.actor.anim = a.task && a.task.phase === "do" ? a.task.anim || null : null;
          if (!a.guest) ctx.boost?.(p, ev.kind === "dongkhoi" ? { fun: 18, social: 16, thirst: 12, energy: -4 } : { fun: 12, social: 14, thirst: 6 });
        });
        const names = ev.parts.map(nameOf);
        if (ev.kind === "beer") ctx.ticker(`🍺 ${names[0]} mời ${names[1]} một ly beer — dô! 🍻`);
        else if (ev.kind === "dongkhoi") ctx.ticker(`🍺💯 Đồng khởi! ${names.length} người cùng cạn ly: ${names.join(", ")}`);
        else ctx.ticker(`🍻 "1-2-3 DÔ!" — ${names.length} người cụng ly ở Party Room: ${names.join(", ")}`);
        if (ev.parts.includes(ctx.controlledId())) ctx.publishPose?.(true);
        return false;
      }
      return true;
    });
  }
  function setAnim(ids, anim) {
    ids.forEach((id) => { if (agents[id]) agents[id].actor.anim = anim; });
    if (ids.includes(ctx.controlledId())) ctx.publishPose?.(true);
  }

  // ----- Điểm đứng gần một khách (cho người chơi) -----
  function standNear(targetId) {
    const t = agents[targetId].actor;
    const p = playerAgent().actor;
    const base = Math.atan2(p.x - t.x, p.z - t.z);
    for (const dist of [1.25, 1.6, 2.0]) {
      for (const off of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.4, -2.4, PI]) {
        const ang = base + off;
        const x = t.x + Math.sin(ang) * dist;
        const z = t.z + Math.cos(ang) * dist;
        if (!guestBlocked(x, z, 0.3)) return sp(x, z, face(x, z, t.x, t.z));
      }
    }
    return sp(t.x - 1, t.z - 1, face(t.x - 1, t.z - 1, t.x, t.z));
  }
  const guestsNear = (x, z, r) => guestIds.filter((id) => Math.hypot(agents[id].actor.x - x, agents[id].actor.z - z) < r);

  // ----- API cho người chơi -----
  function playerInteract(kind, guestId) {
    const me = playerAgent();
    const g = agents[guestId];
    if (!me || !g) return;
    ctx.beforePlayerTask?.();
    if (kind === "all_table") return gatherAll(me.id, me.id, "all");
    if (kind === "toast" || kind === "dongkhoi") return gatherAll(me.id, me.id, kind);
    if (kind === "pool") {
      startPoolMatch(me.id, guestId, 20);
      ctx.say(guestId, "🎱 Ok, ra bàn bida liền!", 2400);
      return;
    }
    if (kind === "karaoke") {
      startKaraoke(me.id, guestId, 20);
      ctx.say(guestId, "🎤 Song ca bài tủ luôn!", 2400);
      return;
    }
    // Các tương tác cụng ly: đi lại gần → bắt đầu sự kiện
    const spot = standNear(guestId);
    // khách dừng bước nếu đang đi
    if (g.task && g.task.phase !== "do") endTask(g, true);
    setTask(me, {
      label: kind, spot, dur: 0.01,
      onEnd: (ag, intr) => {
        if (intr) return;
        ag.actor.rotY = face(ag.actor.x, ag.actor.z, g.actor.x, g.actor.z);
        if (kind === "beer") {
          setHeld(g, "beer");
          if (!heldOf(ag)) setHeld(ag, "beer");
          const ok = startGroupToast(ag.id, [guestId], false);
          if (ok) events[events.length - 1].kind = "beer";
        } else {
          const atTable = g.task?.label === "table" ? guestIds.filter((id) => agents[id].task?.label === "table") : [];
          const near = [...new Set([...guestsNear(g.actor.x, g.actor.z, 4.5), ...atTable])];
          startGroupToast(ag.id, [guestId, ...near], kind === "dongkhoi");
        }
      }
    });
  }

  // Hành động tại đồ vật trong Party Room
  const POI_MENU = {
    party_table: [["all_table", "🍻 Cả phòng vào bàn uống bia"], ["sit", "🍽️ Ngồi vào bàn nhậu cùng"], ["toast_table", "🍻 Hô \"1-2-3 DÔ\" cả bàn"], ["dongkhoi_table", "🍺 Đồng khởi cả bàn"]],
    beer_fridge: [["fridge", "🍺 Lấy chai beer mát lạnh"]],
    party_bar: [["bar_beer", "🍺 Rót beer tươi ở quầy"], ["bar_liquor", "🥃 Gọi ly rượu"]],
    party_kitchen: [["grill", "🍖 Nướng thịt cho cả bàn"]],
    pool: [["pool_any", "🎱 Rủ một người đánh bida"]],
    karaoke: [["sing_solo", "🎤 Hát solo 1 bài"], ["sing_duet", "🎤 Rủ một người song ca"]],
    smoking: [["smoke", "🚬 Ra khu hút thuốc"]]
  };
  // Kéo cả phòng về bàn tiệc rồi nâng ly.
  // mode: "all" (vào bàn uống bia: 1-2-3 dô rồi đồng khởi giữa buổi) | "toast" | "dongkhoi"
  function gatherAll(initiatorId, withPlayerId, mode = "all") {
    const ids = [...guestIds];
    if (withPlayerId && !ids.includes(withPlayerId)) ids.push(withPlayerId);
    if (ids.some((id) => agents[id].task?.gather && agents[id].task.phase !== "do" && !withPlayerId)) return false; // đang tụ tập rồi
    ids.forEach((id) => {
      const a = agents[id];
      a.inEvent = false;
      endTask(a, true);
    });
    events = events.filter((ev) => !ev.parts.some((p) => ids.includes(p)));
    Object.keys(reserved).forEach((k) => { if (k.startsWith("table:")) delete reserved[k]; });
    const sync = { members: ids, arrived: new Set() };
    const lead = initiatorId;
    let toasted = 0;
    const call = mode === "dongkhoi" ? "🍺 Về bàn hết đi anh em, đồng khởi nào!" : mode === "toast" ? "🍻 Về bàn nâng ly 1-2-3 dô nào!" : "🍻 Cả nhà ơi, vào bàn làm vài ly nào!";
    ctx.say(lead, call, 3200);
    ctx.ticker(`🍻 ${nameOf(lead)} gọi cả Party Room về bàn ${mode === "dongkhoi" ? "đồng khởi" : mode === "toast" ? "hô 1-2-3 dô" : "uống bia"}!`);
    const dur = mode === "all" ? 45 : 22;
    ids.forEach((id, i) => {
      const r = reserve("table", id);
      setTask(agents[id], {
        label: "table", gather: true, spot: r.spot, sit: true, sync, dur, anim: "drink", held: "beer", waitAnim: "wait",
        script: agents[id].guest ? [[rnd(9, 14), pick(TABLE_TALK)]] : null,
        tick: (ag) => {
          if (!ag.inEvent) {
            const ph = Math.floor((ag.task.t + i) / 4) % 3;
            ag.actor.anim = ph === 0 ? "eat" : ph === 1 ? "drink" : "talk";
          }
          if (id !== lead) return;
          if (toasted === 0 && ag.task.t > 1.2) {
            toasted = 1;
            startGroupToast(lead, ids, mode === "dongkhoi");
          } else if (mode === "all" && toasted === 1 && ag.task.t > 24) {
            toasted = 2;
            startGroupToast(pick(guestIds), ids, true);
          }
        },
        onEnd: (ag, intr) => {
          if (!ag.guest && !intr) ctx.boost?.(ag.id, { hunger: 30, social: 30, fun: 20, thirst: 15 });
        }
      });
    });
    return true;
  }

  function playerPoi(action) {
    const me = playerAgent();
    if (!me) return;
    ctx.beforePlayerTask?.();
    const anyGuest = () => {
      const free = idleGuests();
      const list = free.length ? free : guestIds.filter((id) => !agents[id].inEvent);
      return pick(list);
    };
    if (action === "pool_any") return playerInteract("pool", anyGuest());
    if (action === "sing_duet") return playerInteract("karaoke", anyGuest());
    if (action === "sing_solo") return startKaraoke(me.id, null, 16);
    if (action === "all_table") return gatherAll(me.id, me.id, "all");
    if (action === "toast_table" || action === "dongkhoi_table") return gatherAll(me.id, me.id, action === "toast_table" ? "toast" : "dongkhoi");
    const map = {
      sit: () => {
        const r = reserve("table", me.id, "random");
        if (!r) { ctx.say(me.id, "😕 Bàn tiệc kín chỗ rồi!", 2200); return null; }
        return { label: "table", spot: r.spot, sit: true, dur: 16, anim: "eat", held: "beer", script: [[0.5, "🍽️ Cho em ngồi chung với nha!"]], tick: (ag) => { ag.actor.anim = Math.floor(ag.task.t / 4) % 2 ? "drink" : "eat"; }, onEnd: () => ctx.boost?.(me.id, { hunger: 40, social: 20, fun: 10 }) };
      },
      fridge: () => ({ label: "fridge", spot: SPOTS.fridge[0], dur: 3, anim: "reach", appliance: "beer_fridge", script: [[0.3, "🍺 Lấy chai beer thôi!"]], onEnd: (ag, i) => { if (!i) { setHeld(ag, "beer"); ctx.boost?.(me.id, { thirst: 10 }); } } }),
      bar_beer: () => { const r = reserve("bar", me.id, "random"); return r && { label: "bar", spot: r.spot, dur: 6, anim: "make", held: null, script: [[0.3, "🍺 Rót ly beer tươi!"]], onEnd: (ag, i) => { if (!i) setHeld(ag, "beer"); } }; },
      bar_liquor: () => { const r = reserve("bar", me.id, "random"); return r && { label: "bar", spot: r.spot, dur: 6, anim: "make", held: null, script: [[0.3, "🥃 Cho 1 ly rượu nha!"]], onEnd: (ag, i) => { if (!i) setHeld(ag, "liquor"); } }; },
      grill: () => { const r = reserve("grill", me.id) || reserve("prep", me.id); return r && { label: "grill", spot: r.spot, dur: 10, anim: "cook", appliance: "party_kitchen", script: [[0.5, "🍖 Để em nướng cho cả nhà!"], [6, pick(GRILL_TALK)]], onEnd: (ag, i) => { if (!i) { ctx.ticker(`🍖 ${nameOf(me.id)} vừa nướng xong một mẻ thịt ở Party Room!`); ctx.boost?.(me.id, { fun: 10, hunger: 15 }); } } }; },
      smoke: () => { const r = reserve("smoke", me.id, "random"); return r && { label: "smoke", spot: r.spot, dur: 8, anim: "smoke", held: "cig", appliance: "smoking", onEnd: (ag) => setHeld(ag, null) }; }
    };
    const t = map[action]?.();
    if (t) setTask(me, t);
    else if (map[action]) ctx.say(me.id, "😕 Chỗ đó đang có người rồi!", 2200);
  }

  // ----- Hoạt ảnh nhân vật khách -----
  function animateGuest(a, dt, elapsed) {
    const actor = a.actor;
    const f = actor.fig;
    f.root.position.set(actor.x, 0, actor.z);
    f.root.rotation.y = actor.rotY;
    if (actor.moving) {
      actor.walkPhase += dt * 11;
      const sw = Math.sin(actor.walkPhase) * 0.65;
      f.leftLegPivot.rotation.x = sw;
      f.rightLegPivot.rotation.x = -sw;
      f.leftArmPivot.rotation.x = -sw * 0.85;
      f.rightArmPivot.rotation.x = actor.holdingCoffee ? -1.15 : sw * 0.85;
      f.rightArmPivot.rotation.z = 0;
      f.body.position.y = Math.abs(Math.sin(actor.walkPhase)) * 0.08;
    } else if (actor.seated) {
      f.body.position.y = 0.12;
      f.leftLegPivot.rotation.x = -1.35;
      f.rightLegPivot.rotation.x = -1.35;
      f.leftArmPivot.rotation.x = -0.9;
      f.rightArmPivot.rotation.x = actor.holdingCoffee ? -1.15 : -0.9;
    } else {
      f.body.position.y = Math.sin(elapsed * 2 + actor.walkPhase) * 0.02;
      f.leftLegPivot.rotation.x *= 0.85;
      f.rightLegPivot.rotation.x *= 0.85;
      f.leftArmPivot.rotation.x *= 0.85;
      f.rightArmPivot.rotation.x = actor.holdingCoffee ? -1.15 : f.rightArmPivot.rotation.x * 0.85;
      f.rightArmPivot.rotation.z = 0;
    }
    applyActionAnim(actor, elapsed);
  }

  // ----- Vòng lặp -----
  function update(dt, elapsed) {
    clock += dt;
    // người chơi
    const me = agents[ctx.controlledId()];
    if (me && me.task) updateTask(me, dt);

    // khách hết giờ chơi → về bàn làm việc (không cắt ngang lúc đang cụng ly / tụ tập)
    [...guestIds].forEach((id) => {
      const a = agents[id];
      if (!a) return;
      if (ctx.isRemote?.(id) || id === ctx.controlledId()) { release(id, true); return; }
      if (clock > a.until && !a.inEvent && !(a.task && (a.task.sync || a.task.gather))) release(id);
    });

    guestIds.forEach((id) => {
      const a = agents[id];
      if (a.inEvent) {
        a.actor.moving = false;
      } else if (a.task) {
        updateTask(a, dt);
      } else {
        a.actor.moving = false;
        a.actor.anim = heldOf(a) ? "drink" : null;
        a.pause -= dt;
        if (a.pause <= 0) {
          if (!guestAutonomy(a)) a.pause = 2;
          else a.pause = rnd(1.5, 4);
        }
      }
      animateGuest(a, dt, elapsed);
    });

    // Cả bàn tự hô "123 dô" định kỳ
    toastTimer -= dt;
    if (toastTimer <= 0) {
      toastTimer = rnd(45, 75);
      // Một sếp hô → cả phòng (khách) về bàn nâng ly; không kéo người chơi đang bận việc khác
      const busy = guestIds.some((id) => agents[id].task?.gather) || guestIds.some((id) => agents[id].task?.sync && !agents[id].task.gather && agents[id].task.label !== "table" && agents[id].task.sync.members.some((m) => !agents[m]?.guest));
      if (!busy && guestIds.length >= 2) gatherAll(pick(guestIds), null, Math.random() < 0.35 ? "dongkhoi" : "toast");
    }
    updateEvents(dt);
  }

  return {
    update,
    adopt,
    release,
    guestIds,
    isGuest: (id) => Boolean(agents[id]?.guest),
    guestInfo: (id) => {
      const a = agents[id];
      if (!a?.guest) return null;
      const tk = a.task;
      const doing = a.inEvent ? "🍻 Đang cụng ly" : !tk ? "😌 Đang rảnh" : {
        table: "🍽️ Đang nhậu ở bàn tiệc", bar: "🥃 Đang ở quầy bar", fridge: "🍺 Đang lấy beer", grill: "🍖 Đang nướng thịt", smoke: "🚬 Đang ở khu hút thuốc",
        mingle: "🗨️ Đang trò chuyện", audience: "👏 Đang xem karaoke", pool: "🎱 Đang đánh bida", karaoke: "🎤 Đang hát karaoke"
      }[tk.label] || "🎉 Đang quẩy";
      return { name: a.member.name, role: a.member.role, doing, x: a.actor.x, z: a.actor.z };
    },
    guestPos: (id) => agents[id]?.actor,
    playerInteract,
    playerPoi,
    poiMenu: (poiId) => POI_MENU[poiId] || null,
    playerBusy: () => Boolean(agents[ctx.controlledId()]?.task) || Boolean(agents[ctx.controlledId()]?.inEvent),
    cancelPlayer: () => {
      const me = agents[ctx.controlledId()];
      if (me?.task) endTask(me, true);
    },
    // Debug / test hook
    debugToast: (chug) => {
      const ids = guestIds.slice(0, 5);
      return startGroupToast(ids[0], ids, chug);
    },
    gatherAll: (initiatorId) => (guestIds.length ? gatherAll(initiatorId || pick(guestIds), null, "all") : false)
  };
}
