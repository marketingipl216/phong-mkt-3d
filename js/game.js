import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import {
  DEFAULT_MEMBERS,
  OBSTACLES,
  POIS_3D,
  ROOM_BOUNDS,
  STATUSES,
  STORAGE_KEY
} from "./data.js";
import { buildIplOfficeWorld } from "./world3d.js";
import { createLegoMinifigure } from "./minifigure3d.js";
import { MultiplayerEngine } from "./multiplayer.js";
import { buildPantryRoom } from "./pantry3d.js";
import { createLifeSim, applyActionAnim, POI_ACTIONS, ACTIVITIES, SOCIALS, MILKTEA_FLAVORS } from "./lifesim.js";
import { buildPartyRoom } from "./party3d.js";
import { createParty } from "./party.js";

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getStatusMeta(id) {
  return STATUSES.find((s) => s.id === id) || STATUSES[0];
}

function angleLerp(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function collidesWithObstacle(x, z, pad = 0.28) {
  if (x < ROOM_BOUNDS.minX || x > ROOM_BOUNDS.maxX || z < ROOM_BOUNDS.minZ || z > ROOM_BOUNDS.maxZ) {
    return true;
  }
  for (const box of OBSTACLES) {
    if (x > box.minX - pad && x < box.maxX + pad && z > box.minZ - pad && z < box.maxZ + pad) {
      return true;
    }
  }
  return false;
}

function segmentBlocked(x1, z1, x2, z2) {
  const steps = Math.max(4, Math.ceil(Math.hypot(x2 - x1, z2 - z1) * 2.2));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (collidesWithObstacle(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 0.28)) {
      return true;
    }
  }
  return false;
}

// True Grid A* Pathfinding across the 36x26 office -> NEVER gets stuck behind any desk!
function buildWalkPath(sx, sz, tx, tz) {
  if (!segmentBlocked(sx, sz, tx, tz)) {
    return [{ x: tx, z: tz }];
  }

  const step = 1.0;
  const cols = Math.floor((ROOM_BOUNDS.maxX - ROOM_BOUNDS.minX) / step) + 1;
  const rows = Math.floor((ROOM_BOUNDS.maxZ - ROOM_BOUNDS.minZ) / step) + 1;
  const toGrid = (x, z) => ({
    c: Math.max(0, Math.min(cols - 1, Math.round((x - ROOM_BOUNDS.minX) / step))),
    r: Math.max(0, Math.min(rows - 1, Math.round((z - ROOM_BOUNDS.minZ) / step)))
  });
  const toWorld = (c, r) => ({
    x: ROOM_BOUNDS.minX + c * step,
    z: ROOM_BOUNDS.minZ + r * step
  });

  const start = toGrid(sx, sz);
  const goal = toGrid(tx, tz);
  const key = (c, r) => `${c},${r}`;
  const startKey = key(start.c, start.r);
  const goalKey = key(goal.c, goal.r);

  const open = new Map([[startKey, { c: start.c, r: start.r, g: 0, f: Math.hypot(goal.c - start.c, goal.r - start.r) }]]);
  const closed = new Set();
  const cameFrom = new Map();
  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]
  ];

  let found = false;
  let guard = 0;
  while (open.size > 0 && guard++ < 9000) {
    let bestK = null;
    let bestNode = null;
    for (const [k, node] of open) {
      if (!bestNode || node.f < bestNode.f) {
        bestNode = node;
        bestK = k;
      }
    }
    if (bestK === goalKey) {
      found = true;
      break;
    }
    open.delete(bestK);
    closed.add(bestK);

    for (const [dc, dr, cost] of dirs) {
      const nc = bestNode.c + dc;
      const nr = bestNode.r + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nk = key(nc, nr);
      if (closed.has(nk)) continue;

      const wp = toWorld(nc, nr);
      if (nk !== goalKey && collidesWithObstacle(wp.x, wp.z, 0.34)) continue;

      const ng = bestNode.g + cost;
      const existing = open.get(nk);
      if (!existing || ng < existing.g) {
        cameFrom.set(nk, bestK);
        open.set(nk, { c: nc, r: nr, g: ng, f: ng + Math.hypot(goal.c - nc, goal.r - nr) });
      }
    }
  }

  if (!found) {
    return [{ x: tx, z: tz }];
  }

  const rawPts = [];
  let cur = goalKey;
  while (cur && cur !== startKey) {
    const [c, r] = cur.split(",").map(Number);
    rawPts.push(toWorld(c, r));
    cur = cameFrom.get(cur);
  }
  rawPts.reverse();
  if (rawPts.length > 0) {
    rawPts[rawPts.length - 1] = { x: tx, z: tz };
  }

  // Smooth/simplify waypoints via line-of-sight pruning
  const smoothed = [];
  let anchorX = sx;
  let anchorZ = sz;
  for (let i = 0; i < rawPts.length; i++) {
    const isLast = i === rawPts.length - 1;
    if (!isLast && !segmentBlocked(anchorX, anchorZ, rawPts[i + 1].x, rawPts[i + 1].z)) {
      continue;
    }
    smoothed.push(rawPts[i]);
    anchorX = rawPts[i].x;
    anchorZ = rawPts[i].z;
  }
  return smoothed.length > 0 ? smoothed : [{ x: tx, z: tz }];
}

// --- Load & Persist Member Data ---
function loadMembers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return deepClone(DEFAULT_MEMBERS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return deepClone(DEFAULT_MEMBERS);
    return DEFAULT_MEMBERS.map((def) => {
      const m = parsed.find((x) => x.id === def.id);
      if (!m) return deepClone(def);
      return {
        ...deepClone(def),
        status: m.status || def.status,
        statusMessage: typeof m.statusMessage === "string" ? m.statusMessage : def.statusMessage,
        tasks: Array.isArray(m.tasks) ? m.tasks : deepClone(def.tasks)
      };
    });
  } catch {
    return deepClone(DEFAULT_MEMBERS);
  }
}

function saveMembers(members) {
  try {
    const slim = members.map((m) => ({
      id: m.id,
      status: m.status,
      statusMessage: m.statusMessage,
      tasks: m.tasks
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
  } catch {
    // Ignore quota errors
  }
}

// --- App State ---
const state = {
  members: loadMembers(),
  controlledId: "tri",
  inspectedId: null,
  activeFilter: "all",
  cameraMode: "orbit", // "orbit" | "follow" | "fpv"
  fpvYaw: Math.PI,
  fpvPitch: -0.06,
  fpvDragging: false,
  fpvLastMouse: { x: 0, y: 0 },
  aiEnabled: true,
  nightMode: false,
  standupActive: false,
  keys: new Set(),
  panKeys: new Set(),
  joy: { x: 0, z: 0, active: false },
  clickTarget: null,
  nearestTarget: null, // { type: "member"|"poi"|"seat", id, label }
  activeInteraction: null,
  toastTimers: {},
  actors: {} // memberId -> { fig, x, z, rotY, seated, moving, holdingCoffee, walkPhase, waveTimer, aiTarget, aiPause, remoteTarget }
};

// --- DOM References ---
const el = {
  workspaceMain: document.getElementById("workspaceMain"),
  canvasStage: document.getElementById("canvasStage"),
  loadingOverlay: document.getElementById("loadingOverlay"),
  teamFilters: document.getElementById("teamFilters"),
  hudAvatars: document.getElementById("hudAvatars"),
  btnCloud: document.getElementById("btnCloud"),
  cloudDot: document.getElementById("cloudDot"),
  cloudStatusLabel: document.getElementById("cloudStatusLabel"),
  onlineCountPill: document.getElementById("onlineCountPill"),
  btnStandup: document.getElementById("btnStandup"),
  btnAiToggle: document.getElementById("btnAiToggle"),
  btnThemeMode: document.getElementById("btnThemeMode"),
  btnOpenKpi: document.getElementById("btnOpenKpi"),
  btnCamOrbit: document.getElementById("btnCamOrbit"),
  btnCamFollow: document.getElementById("btnCamFollow"),
  btnCamFpv: document.getElementById("btnCamFpv"),
  btnCamReset: document.getElementById("btnCamReset"),
  btnCamStudio: document.getElementById("btnCamStudio"),
  btnReturnSeat: document.getElementById("btnReturnSeat"),
  btnZoomIn: document.getElementById("btnZoomIn"),
  btnZoomOut: document.getElementById("btnZoomOut"),
  fpvReticle: document.getElementById("fpvReticle"),
  fpvBanner: document.getElementById("fpvBanner"),
  btnExitFpv: document.getElementById("btnExitFpv"),
  heldItemPill: document.getElementById("heldItemPill"),
  btnSipCoffee: document.getElementById("btnSipCoffee"),
  btnDropCoffee: document.getElementById("btnDropCoffee"),
  interactionPanel: document.getElementById("interactionPanel"),
  interactionBadge: document.getElementById("interactionBadge"),
  interactionTargetName: document.getElementById("interactionTargetName"),
  interactionActions: document.getElementById("interactionActions"),
  btnCloseInteraction: document.getElementById("btnCloseInteraction"),
  quickAssignForm: document.getElementById("quickAssignForm"),
  quickAssignInput: document.getElementById("quickAssignInput"),
  proximityPrompt: document.getElementById("proximityPrompt"),
  proximityText: document.getElementById("proximityText"),
  chatForm: document.getElementById("chatForm"),
  chatSpeakerTag: document.getElementById("chatSpeakerTag"),
  chatInput: document.getElementById("chatInput"),
  tickerText: document.getElementById("tickerText"),

  // Drawer
  inspectorDrawer: document.getElementById("inspectorDrawer"),
  btnCloseDrawer: document.getElementById("btnCloseDrawer"),
  btnControlMember: document.getElementById("btnControlMember"),
  drawerAvatar: document.getElementById("drawerAvatar"),
  drawerName: document.getElementById("drawerName"),
  drawerRole: document.getElementById("drawerRole"),
  drawerTeam: document.getElementById("drawerTeam"),
  statusGrid: document.getElementById("statusGrid"),
  customStatusInput: document.getElementById("customStatusInput"),
  btnSaveStatus: document.getElementById("btnSaveStatus"),
  reactionBar: document.getElementById("reactionBar"),
  drawerBio: document.getElementById("drawerBio"),
  drawerSkills: document.getElementById("drawerSkills"),
  taskProgressText: document.getElementById("taskProgressText"),
  taskProgressFill: document.getElementById("taskProgressFill"),
  taskList: document.getElementById("taskList"),
  addTaskForm: document.getElementById("addTaskForm"),
  newTaskInput: document.getElementById("newTaskInput"),
  drawerMetrics: document.getElementById("drawerMetrics"),

  // Modal
  modalBackdrop: document.getElementById("modalBackdrop"),
  btnCloseModal: document.getElementById("btnCloseModal"),
  modalIcon: document.getElementById("modalIcon"),
  modalTitle: document.getElementById("modalTitle"),
  modalSubtitle: document.getElementById("modalSubtitle"),
  modalBody: document.getElementById("modalBody")
};

function getMember(id) {
  return state.members.find((m) => m.id === id) || null;
}

function updateTicker(text) {
  el.tickerText.textContent = text;
}

// --- Three.js Scene Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color("#cce5f8");

const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 320);
const DEFAULT_CAM_POS = new THREE.Vector3(9.0, 35.0, 45.0);
const DEFAULT_CAM_TARGET = new THREE.Vector3(-5.0, 0.8, 0.5);
const PANTRY_CAM_POS = new THREE.Vector3(-12.5, 14.5, 15.5);
const PANTRY_CAM_TARGET = new THREE.Vector3(-26.0, 1.2, -3.0);
const STUDIO_CAM_POS = new THREE.Vector3(31.5, 11.5, 11.5);
const STUDIO_CAM_TARGET = new THREE.Vector3(26.0, 1.5, -3.5);
const PARTY_CAM_POS = new THREE.Vector3(44.0, 21.0, 24.0);
const PARTY_CAM_TARGET = new THREE.Vector3(46.5, 0.8, -1.0);
const OVERVIEW_CAM_POS = new THREE.Vector3(12.0, 76.0, 64.0);
const OVERVIEW_CAM_TARGET = new THREE.Vector3(12.0, 0.5, 0.5);
const ROOM_VIEWS = {
  overview: { pos: OVERVIEW_CAM_POS, target: OVERVIEW_CAM_TARGET, ticker: "🗺️ Toàn bộ văn phòng: Pantry • Phòng MKT • Chợ Tech Studio • Party Room" },
  pantry: { pos: PANTRY_CAM_POS, target: PANTRY_CAM_TARGET, ticker: "🧋 Đang xem phòng Pantry — bếp, bàn ăn, sofa và quầy trà sữa IPL!" },
  main: { pos: DEFAULT_CAM_POS, target: DEFAULT_CAM_TARGET, ticker: "🏢 Đang xem Phòng MKT chính — bàn làm việc của cả team!" },
  chotech: { pos: STUDIO_CAM_POS, target: STUDIO_CAM_TARGET, ticker: "🎙️ Đang xem phòng Chợ Tech Studio Livestream (tone cam vàng)!" },
  party: { pos: PARTY_CAM_POS, target: PARTY_CAM_TARGET, ticker: "🍻 Đang xem Party Room — bàn tiệc, bếp nướng, quầy bia, bida, karaoke!" }
};
camera.position.copy(DEFAULT_CAM_POS);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
el.canvasStage.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.style.position = "absolute";
labelRenderer.domElement.style.top = "0";
labelRenderer.domElement.style.left = "0";
labelRenderer.domElement.style.pointerEvents = "none";
// Lớp nhãn 3D nằm DƯỚI các bảng HUD (không còn đè lên bảng nhu cầu / nút camera)
labelRenderer.domElement.style.zIndex = "1";
labelRenderer.domElement.style.isolation = "isolate";
el.canvasStage.appendChild(labelRenderer.domElement);

// Orbit Controls (Full 360° rotation + zoom)
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.copy(DEFAULT_CAM_TARGET);
controls.minDistance = 4;
controls.maxDistance = 140;
controls.maxPolarAngle = Math.PI / 2.08;
controls.minPolarAngle = 0.02;
// Kéo phòng (pan) trượt trên mặt sàn thay vì theo màn hình → lướt qua các phòng tự nhiên
controls.screenSpacePanning = false;
controls.panSpeed = 1.15;
controls.rotateSpeed = 0.85;
controls.zoomSpeed = 1.1;
// Lăn chuột zoom thẳng vào chỗ con trỏ đang chỉ (zoom tới phòng nào thì vào phòng đó)
controls.zoomToCursor = true;
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
renderer.domElement.addEventListener("contextmenu", (e) => e.preventDefault());

// Giới hạn vùng camera được lướt tới: phủ cả 4 phòng (Pantry → Party Room)
const CAM_BOUNDS = { minX: -40, maxX: 64, minZ: -22, maxZ: 24 };
const _camClampDelta = new THREE.Vector3();
function clampCameraTarget() {
  const t = controls.target;
  const cx = Math.max(CAM_BOUNDS.minX, Math.min(CAM_BOUNDS.maxX, t.x));
  const cz = Math.max(CAM_BOUNDS.minZ, Math.min(CAM_BOUNDS.maxZ, t.z));
  const cy = Math.max(0, Math.min(6, t.y));
  _camClampDelta.set(cx - t.x, cy - t.y, cz - t.z);
  if (_camClampDelta.lengthSq() > 0) {
    t.add(_camClampDelta);
    camera.position.add(_camClampDelta);
  }
  if (camera.position.y < 1.2) camera.position.y = 1.2;
}

// Bay camera mượt (thay vì nhảy cụt) — dùng cho nút phòng, toàn cảnh, bám theo
const camFly = { active: false, t: 0, dur: 0.9, fromPos: new THREE.Vector3(), fromTgt: new THREE.Vector3(), toPos: new THREE.Vector3(), toTgt: new THREE.Vector3() };
function flyCamera(pos, target, dur = 0.95) {
  camFly.fromPos.copy(camera.position);
  camFly.fromTgt.copy(controls.target);
  camFly.toPos.copy(pos);
  camFly.toTgt.copy(target);
  camFly.t = 0;
  camFly.dur = dur;
  camFly.active = true;
}
function stepCameraFly(dt) {
  if (!camFly.active) return;
  camFly.t = Math.min(1, camFly.t + dt / camFly.dur);
  const k = camFly.t < 0.5 ? 4 * camFly.t ** 3 : 1 - (-2 * camFly.t + 2) ** 3 / 2;
  camera.position.lerpVectors(camFly.fromPos, camFly.toPos, k);
  controls.target.lerpVectors(camFly.fromTgt, camFly.toTgt, k);
  if (camFly.t >= 1) camFly.active = false;
}
// Người dùng chạm/kéo → huỷ bay để không giành quyền điều khiển
controls.addEventListener("start", () => { camFly.active = false; });

// Lighting (Day + Overtime Night transition)
const hemiLight = new THREE.HemisphereLight("#ffffff", "#b8d6f0", 0.95);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight("#fff8eb", 1.35);
dirLight.position.set(22, 34, 24);
dirLight.target.position.set(12, 0, 0);
scene.add(dirLight.target);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 2;
dirLight.shadow.camera.far = 130;
const d = 58;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const fillLight = new THREE.DirectionalLight("#bae6fd", 0.45);
fillLight.position.set(-10, 10, -8);
scene.add(fillLight);

// Build 3D IPL Office World (+ phòng Pantry bên trái)
const worldParts = buildIplOfficeWorld(scene);
const pantryParts = buildPantryRoom(worldParts.world);
const partyParts = buildPartyRoom(worldParts.world);

// Spawn 8 Articulated 3D LEGO Minifigures
state.members.forEach((member, idx) => {
  const statusMeta = getStatusMeta(member.status);
  const fig = createLegoMinifigure(member, statusMeta.color);
  fig.root.position.set(member.seat.x, 0, member.seat.z);
  fig.root.rotation.y = member.seat.rotY;
  scene.add(fig.root);

  fig.labelDiv.addEventListener("click", (e) => {
    e.stopPropagation();
    openInspector(member.id);
  });

  state.actors[member.id] = {
    fig,
    x: member.seat.x,
    z: member.seat.z,
    rotY: member.seat.rotY,
    seated: true,
    moving: false,
    holdingCoffee: false,
    walkPhase: idx * 0.7,
    waveTimer: 0,
    aiTarget: null,
    aiPause: 4 + idx * 1.9,
    remoteTarget: null
  };
});

// --- Life-sim: nhu cầu, tâm trạng, hàng đợi hành động, quan hệ ---
const lifesim = createLifeSim({
  actors: state.actors,
  members: () => state.members,
  getMember: (id) => getMember(id),
  controlledId: () => state.controlledId,
  isRemote: (id) => mp.isRemoteControlled(id),
  buildWalkPath,
  moveActorToward: (actor, dx, dz, speed, dt) => moveActorToward(actor, dx, dz, speed, dt),
  collides: (x, z, pad) => collidesWithObstacle(x, z, pad),
  say: (id, text, dur) => showSpeech3D(id, text, dur),
  ticker: (text) => updateTicker(text),
  publishPose: (force) => {
    const a = state.actors[state.controlledId];
    if (a) mp.publishPose({ x: a.x, z: a.z, rotY: a.rotY, seated: a.seated, moving: a.moving }, force);
  },
  publishChat: (id, text) => mp.publishEvent({ type: "chat", memberId: id, text }),
  pantry: pantryParts,
  onHeldChange: (id) => {
    if (id === state.controlledId) updateHeldItemHud();
  },
  hudParent: document.getElementById("workspaceMain")
});

// --- Party Room: 8 nhân vật khách hoạt động độc lập (chỉ trong Party Room) ---
const party = createParty({
  scene,
  room: partyParts,
  actors: state.actors,
  controlledId: () => state.controlledId,
  getMember: (id) => getMember(id),
  collides: (x, z, pad) => collidesWithObstacle(x, z, pad),
  buildWalkPath,
  moveActorToward: (actor, dx, dz, speed, dt) => moveActorToward(actor, dx, dz, speed, dt),
  say: (id, text, dur) => showSpeech3D(id, text, dur),
  ticker: (text) => updateTicker(text),
  setHeld: (id, kind) => lifesim.setHeld(id, kind),
  getHeld: (id) => lifesim.getHeld(id),
  boost: (id, eff) => lifesim.boost(id, eff),
  publishPose: (force) => {
    const a = state.actors[state.controlledId];
    if (a) mp.publishPose({ x: a.x, z: a.z, rotY: a.rotY, seated: a.seated, moving: a.moving }, force);
  },
  beforePlayerTask: () => {
    if (lifesim.isBusy(state.controlledId)) lifesim.cancel(state.controlledId);
    state.clickTarget = null;
    worldParts.targetMarker.visible = false;
    closeInteractionPanel();
  },
  onGuestClick: (gid) => openInteractionPanel({ type: "guest", id: gid })
});
window.__party = party;
window.__ipl3d = { camera, controls, state };

// Wire POI pin clicks -> open Contextual Person-to-Object Interaction Panel!
worldParts.poiMarkers.forEach(({ poi, element }) => {
  element.addEventListener("click", (e) => {
    e.stopPropagation();
    openInteractionPanel({ type: "poi", id: poi.id });
  });
});

// --- Multiplayer Engine ---
const mp = new MultiplayerEngine({
  getMyPose: () => {
    const a = state.actors[state.controlledId];
    if (!a) return null;
    return { x: a.x, z: a.z, rotY: a.rotY, seated: a.seated, moving: a.moving };
  },
  getMyExtras: () => {
    const a = state.actors[state.controlledId];
    return a ? { anim: a.anim || "", held: a.heldItem || "" } : {};
  },
  onConnectionChange: (info) => {
    el.cloudStatusLabel.textContent = info.label;
    el.cloudDot.className = "cloud-dot " + (info.mode === "cloud" ? (info.connected ? "online" : "error") : "local");
    updateOnlineCount();
  },
  onPresenceUpdate: (presenceMap) => {
    Object.entries(presenceMap).forEach(([memberId, p]) => {
      const actor = state.actors[memberId];
      if (!actor || memberId === state.controlledId) return;
      actor.remoteTarget = { x: p.x, z: p.z, rotY: p.rotY, seated: p.seated, moving: p.moving, anim: p.anim || "", held: p.held || "" };
      actor.aiTarget = null;
    });
    refreshRemoteBadges();
    updateOnlineCount();
  },
  onRemoteMemberData: (memberId, data) => {
    const m = getMember(memberId);
    if (!m || !data) return;
    if (data.status) m.status = data.status;
    if (typeof data.statusMessage === "string") m.statusMessage = data.statusMessage;
    if (Array.isArray(data.tasks)) m.tasks = data.tasks;
    saveMembers(state.members);
    refreshMemberVisuals(memberId);
    renderHudAvatars();
    if (state.inspectedId === memberId) renderDrawer();
  },
  onRemoteEvent: (evt) => {
    if (!evt) return;
    if (evt.type === "chat") {
      showSpeech3D(evt.memberId, evt.text, 4400);
      const m = getMember(evt.memberId);
      if (m) updateTicker(`💬 ${m.name}: "${evt.text}"`);
    } else if (evt.type === "reaction") {
      triggerReaction3D(evt.memberId, evt.emoji, evt.label, false);
    } else if (evt.type === "standup") {
      triggerStandup(false);
    }
  }
});

function updateOnlineCount() {
  el.onlineCountPill.textContent = `${mp.getOnlineCount()} online`;
}

function refreshRemoteBadges() {
  state.members.forEach((m) => {
    const actor = state.actors[m.id];
    const isRemote = mp.isRemoteControlled(m.id);
    actor.fig.labelDiv.classList.toggle("remote-live", isRemote);
  });
}

// --- Speech Bubbles & Reactions ---
function showSpeech3D(memberId, text, duration = 3800, isStandup = false) {
  const bubbleEl = document.getElementById(`speech3d-${memberId}`);
  if (!bubbleEl) return;

  if (state.toastTimers[memberId]) clearTimeout(state.toastTimers[memberId]);
  bubbleEl.textContent = text;
  bubbleEl.classList.toggle("standup", isStandup);
  bubbleEl.classList.add("visible");

  state.toastTimers[memberId] = setTimeout(() => {
    bubbleEl.classList.remove("visible", "standup");
  }, duration);
}

function triggerReaction3D(memberId, emoji, label, broadcast = true) {
  const actor = state.actors[memberId];
  const member = getMember(memberId);
  if (!actor || !member) return;

  actor.waveTimer = 1.6;
  const replyMap = {
    "☕": "Cảm ơn ly cà phê nhé! ☕",
    "🔥": "Cháy hết mình vì IPL! 🔥",
    "👏": "High-five đồng đội! 👏",
    "💡": "Ý tưởng quá đỉnh! 💡",
    "📣": "Sẵn sàng ngay đây ạ! 📣"
  };
  showSpeech3D(memberId, replyMap[emoji] || `${emoji} Cảm ơn nhé!`, 3400);
  updateTicker(`${emoji} ${label} tới ${member.name}!`);

  if (broadcast) {
    mp.publishEvent({ type: "reaction", memberId, emoji, label });
  }
}

// --- Character Control & Selection ---
function setControlledCharacter(memberId) {
  state.controlledId = memberId;
  state.clickTarget = null;
  worldParts.targetMarker.visible = false;

  const member = getMember(memberId);
  el.chatSpeakerTag.textContent = member ? member.name : "Bạn";

  // Update visual selection rings & bubble highlight + FPV head visibility
  state.members.forEach((m) => {
    const actor = state.actors[m.id];
    const isMe = m.id === memberId;
    actor.fig.labelDiv.classList.toggle("is-player", isMe);
    actor.fig.selectionRing.material.opacity = isMe ? 0.92 : 0.0;
    actor.fig.headGroup.visible = !(state.cameraMode === "fpv" && isMe);
    actor.fig.labelObj.visible = !(state.cameraMode === "fpv" && isMe);
    if (isMe) {
      actor.aiTarget = null;
      actor.remoteTarget = null;
    }
  });

  renderHudAvatars();
  updateHeldItemHud();
  if (state.inspectedId) renderDrawer();

  const myActor = state.actors[memberId];
  if (myActor) {
    state.fpvYaw = myActor.rotY;
    mp.setMyMember(memberId, {
      x: myActor.x,
      z: myActor.z,
      rotY: myActor.rotY,
      seated: myActor.seated,
      moving: myActor.moving
    });
    updateOnlineCount();
    showSpeech3D(memberId, `🎮 Đang điều khiển ${member.name}!`, 2600);
    updateTicker(`Bạn đang đóng vai ${member.name} (${member.role}) — dùng WASD hoặc Click sàn để di chuyển!`);
  }
}

function setHoldingCoffee(memberId, holding) {
  lifesim.setHeld(memberId, holding ? "coffee" : null);
}

function updateHeldItemHud() {
  const player = state.actors[state.controlledId];
  const hasItem = Boolean(player && player.heldItem);
  el.heldItemPill.classList.toggle("visible", hasItem);
  el.heldItemPill.setAttribute("aria-hidden", String(!hasItem));
  const lbl = document.getElementById("heldItemLabel");
  if (lbl && hasItem) lbl.textContent = lifesim.heldLabel(state.controlledId);
  if (hasItem) el.btnSipCoffee.textContent = ["lunchbox", "noodle", "fruit", "snack"].includes(player.heldItem) ? "Ăn" : "Uống";
  el.btnSipCoffee.style.display = hasItem && ["mic", "cue", "cig"].includes(player.heldItem) ? "none" : "";
}

function setCameraMode(mode) {
  const prevMode = state.cameraMode;
  state.cameraMode = mode;
  el.btnCamOrbit.classList.toggle("active", mode === "orbit");
  el.btnCamFollow.classList.toggle("active", mode === "follow");
  el.btnCamFpv.classList.toggle("active", mode === "fpv");

  const isFpv = mode === "fpv";
  controls.enabled = !isFpv;
  el.fpvReticle.classList.toggle("visible", isFpv);
  el.fpvBanner.classList.toggle("visible", isFpv);
  el.fpvBanner.setAttribute("aria-hidden", String(!isFpv));

  const player = state.actors[state.controlledId];
  state.members.forEach((m) => {
    const a = state.actors[m.id];
    const hideSelf = isFpv && m.id === state.controlledId;
    a.fig.headGroup.visible = !hideSelf;
    a.fig.labelObj.visible = !hideSelf;
  });

  if (isFpv && player) {
    state.fpvYaw = player.rotY;
    state.fpvPitch = -0.05;
    state.clickTarget = null;
    worldParts.targetMarker.visible = false;
    updateTicker(`👁️ Đã bật Góc nhìn thứ nhất của ${getMember(state.controlledId).name} — kéo chuột xoay đầu, WASD đi lại, E tương tác!`);
  } else if (player && prevMode === "fpv") {
    // Thoát góc nhìn 1 → lùi camera ra sau lưng nhân vật thay vì nhảy về phòng chính
    const back = new THREE.Vector3(-Math.sin(player.rotY), 0, -Math.cos(player.rotY));
    camera.position.set(player.x + back.x * 11, 10.5, player.z + back.z * 11);
    controls.target.set(player.x, 1.0, player.z);
    flyCamera(new THREE.Vector3(player.x + back.x * 12, 11.5, player.z + back.z * 12), new THREE.Vector3(player.x, 1.0, player.z), 0.5);
  } else if (player && mode === "follow") {
    // Giữ hướng nhìn hiện tại, chỉ kéo camera về gần nhân vật
    const off = new THREE.Vector3().subVectors(camera.position, controls.target);
    const dist = Math.min(Math.max(off.length(), 10), 20);
    off.setLength(dist);
    if (off.y < 5) off.y = 5;
    const tgt = new THREE.Vector3(player.x, 1.0, player.z);
    flyCamera(tgt.clone().add(off), tgt, 0.7);
  }
}

function goToRoom(room) {
  const v = ROOM_VIEWS[room];
  if (!v) return;
  if (state.cameraMode !== "orbit") setCameraMode("orbit");
  flyCamera(v.pos, v.target);
  updateTicker(v.ticker);
  closeCamMenuOnMobile();
}

function currentRoomOf(x) {
  if (x < -18) return "pantry";
  if (x < 17.5) return "main";
  if (x < 34) return "chotech";
  return "party";
}

function closeCamMenuOnMobile() {
  if (!window.matchMedia("(max-width: 820px), (max-height: 500px) and (pointer: coarse)").matches) return;
  const hud = document.getElementById("camHud");
  if (hud) hud.classList.remove("open");
  const t = document.getElementById("btnCamMenu");
  if (t) t.setAttribute("aria-expanded", "false");
}

function closeInteractionPanel() {
  state.activeInteraction = null;
  el.interactionPanel.classList.remove("open");
  el.interactionPanel.setAttribute("aria-hidden", "true");
  el.quickAssignForm.style.display = "none";
}

function faceEachOther(idA, idB) {
  const a = state.actors[idA];
  const b = state.actors[idB];
  if (!a || !b) return;
  a.rotY = Math.atan2(b.x - a.x, b.z - a.z);
  if (!b.seated) {
    b.rotY = Math.atan2(a.x - b.x, a.z - b.z);
  }
}

function openInteractionPanel(target) {
  if (!target) return;
  state.activeInteraction = target;
  el.quickAssignForm.style.display = "none";
  el.interactionActions.innerHTML = "";

  const me = getMember(state.controlledId);
  const myActor = state.actors[state.controlledId];

  const addBtn = (label, onClick) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ix-btn";
    btn.textContent = label;
    btn.addEventListener("click", (ev) => {
      party.cancelPlayer();
      onClick(ev);
    });
    el.interactionActions.appendChild(btn);
  };

  if (target.type === "member") {
    const other = getMember(target.id);
    if (!other) return;
    el.interactionBadge.textContent = "🤝 Người ↔ Người";
    const rv = lifesim.getRel(me.id, other.id);
    const lv = lifesim.relLevel(rv);
    const om = lifesim.mood(other.id);
    el.interactionTargetName.textContent = `${other.name} (${other.role}) • ${om.emoji} ${om.label} • ${lv.icon} ${lv.label} ${Math.round(rv)}`;

    Object.entries(SOCIALS).forEach(([kind, def]) => {
      if (kind === "highfive") return;
      addBtn(def.label, () => {
        lifesim.cancel(me.id);
        lifesim.queueSocial(me.id, other.id, kind);
        closeInteractionPanel();
      });
    });

    addBtn("🧋 Rủ đi uống trà sữa", () => {
      lifesim.cancel(me.id);
      const f1 = MILKTEA_FLAVORS[Math.floor(Math.random() * MILKTEA_FLAVORS.length)];
      const f2 = MILKTEA_FLAVORS[Math.floor(Math.random() * MILKTEA_FLAVORS.length)];
      showSpeech3D(me.id, `🧋 ${other.name} ơi, đi trà sữa không?`, 3000);
      lifesim.queue(me.id, `milktea_${f1.id}`);
      if (!mp.isRemoteControlled(other.id)) {
        setTimeout(() => showSpeech3D(other.id, "Đi luôn! Mình bao lần sau 😆", 3000), 600);
        lifesim.cancel(other.id);
        lifesim.queue(other.id, `milktea_${f2.id}`);
        lifesim.queue(other.id, "work_desk");
      }
      updateTicker(`🧋 ${me.name} rủ ${other.name} qua Pantry uống trà sữa!`);
      closeInteractionPanel();
    });

    addBtn("🍱 Rủ ăn trưa cùng", () => {
      lifesim.cancel(me.id);
      showSpeech3D(me.id, `🍱 ${other.name} ơi, ăn trưa chung nha!`, 3000);
      lifesim.queue(me.id, "fridge_lunch");
      if (!mp.isRemoteControlled(other.id)) {
        setTimeout(() => showSpeech3D(other.id, "Ok, mình nấu mì rồi ra bàn nha 🍜", 3000), 600);
        lifesim.cancel(other.id);
        lifesim.queue(other.id, "hob_noodle");
        lifesim.queue(other.id, "work_desk");
      }
      updateTicker(`🍱 ${me.name} rủ ${other.name} ăn trưa ở Pantry`);
      closeInteractionPanel();
    });

    addBtn("👋 Chào hỏi", () => {
      faceEachOther(me.id, other.id);
      myActor.waveTimer = 1.2;
      state.actors[other.id].waveTimer = 1.3;
      showSpeech3D(me.id, `👋 Chào ${other.name} nha!`, 3000);
      setTimeout(() => showSpeech3D(other.id, `Chào ${me.name}! Hôm nay năng lượng lắm nhé! 😊`, 3400), 420);
      updateTicker(`👋 ${me.name} và ${other.name} vừa vẫy tay chào nhau!`);
      mp.publishEvent({ type: "chat", memberId: me.id, text: `👋 Chào ${other.name} nha!` });
      closeInteractionPanel();
    });

    addBtn("🙌 Đập tay cổ vũ", () => {
      lifesim.cancel(me.id);
      lifesim.queueSocial(me.id, other.id, "highfive");
      closeInteractionPanel();
    });

    addBtn("☕ Mời ly cà phê", () => {
      faceEachOther(me.id, other.id);
      setHoldingCoffee(other.id, true);
      if (myActor.holdingCoffee) setHoldingCoffee(me.id, false);
      showSpeech3D(me.id, `☕ Mời ${other.name} ly cà phê nhé!`, 3000);
      setTimeout(() => triggerReaction3D(other.id, "☕", `${me.name} mời cà phê`, true), 350);
      closeInteractionPanel();
    });

    addBtn("📌 Giao việc nhanh", () => {
      el.quickAssignForm.style.display = "flex";
      el.quickAssignInput.placeholder = `Nhập việc giao nhanh cho ${other.name}...`;
      el.quickAssignInput.focus();
    });

    addBtn("📋 Hồ sơ & Đầu việc", () => {
      closeInteractionPanel();
      openInspector(other.id);
    });
  } else if (target.type === "guest") {
    const info = party.guestInfo(target.id);
    if (!info) return;
    el.interactionBadge.textContent = "🍻 Party Room";
    el.interactionTargetName.textContent = `${info.name} (${info.role}) • ${info.doing}`;
    const G = [
      ["beer", "🍺 Mời beer"],
      ["toast", "🍻 Hô \"1-2-3 DÔ\""],
      ["dongkhoi", "🍺 Đồng khởi cùng uống bia"],
      ["pool", "🎱 Rủ đánh bida"],
      ["karaoke", "🎤 Rủ hát karaoke"],
      ["all_table", "🍻 Mời cả phòng vào bàn uống bia"]
    ];
    G.forEach(([kind, label]) => addBtn(label, () => {
      party.playerInteract(kind, target.id);
      closeInteractionPanel();
    }));
    addBtn("👋 Chào sếp", () => {
      myActor.waveTimer = 1.2;
      showSpeech3D(me.id, `👋 Em chào ${info.name}!`, 2800);
      setTimeout(() => showSpeech3D(target.id, `Chào ${me.name}! Vô làm vài ly nè 🍻`, 3000), 500);
      closeInteractionPanel();
    });
  } else if (target.type === "seat") {
    el.interactionBadge.textContent = "🪑 Người ↔ Vật dụng";
    el.interactionTargetName.textContent = target.label;

    addBtn("💻 Làm việc tập trung", () => {
      lifesim.cancel(me.id);
      lifesim.queue(me.id, "work_desk");
      closeInteractionPanel();
    });
    if (myActor.seated) {
      addBtn("🚶 Đứng dậy đi dạo", () => {
        myActor.seated = false;
        showSpeech3D(me.id, "🚶 Đứng dậy vươn vai chút nào!", 2400);
        closeInteractionPanel();
      });
    } else {
      addBtn("🪑 Ngồi vào ghế này", () => {
        myActor.x = target.x;
        myActor.z = target.z;
        myActor.rotY = target.rotY;
        myActor.seated = true;
        state.clickTarget = null;
        worldParts.targetMarker.visible = false;
        if (state.cameraMode === "fpv") state.fpvYaw = target.rotY;
        mp.publishPose({ x: myActor.x, z: myActor.z, rotY: myActor.rotY, seated: true, moving: false }, true);
        showSpeech3D(me.id, `🪑 Đã ngồi vào ${target.label}!`, 2600);
        closeInteractionPanel();
      });
    }
  } else if (target.type === "poi") {
    const poi = POIS_3D.find((p) => p.id === target.id);
    el.interactionBadge.textContent = "✨ Người ↔ Vật dụng";
    el.interactionTargetName.textContent = poi ? poi.label : target.label;

    // Hành động life-sim của đồ vật: nhân vật tự đi tới, làm, thanh nhu cầu tăng dần
    (POI_ACTIONS[target.id] || []).forEach((actId) => {
      const def = ACTIVITIES[actId];
      const fx = Object.entries(def.effects || {}).filter(([, v]) => v > 0).map(([k]) => ({ energy: "⚡", hunger: "🍜", thirst: "💧", social: "💬", fun: "🎈" }[k])).join("");
      addBtn(`${def.icon} ${def.label}${fx ? ` ${fx}` : ""}`, () => {
        lifesim.queue(me.id, actId);
        closeInteractionPanel();
      });
    });
    if (poi && poi.pantry && target.id === "milktea") {
      addBtn("🎉 Mời cả phòng trà sữa", () => {
        showSpeech3D(me.id, "🧋 Trà sữa cho cả team, qua Pantry nào!", 3600, true);
        state.members.forEach((m, i) => {
          if (mp.isRemoteControlled(m.id)) return;
          const f = MILKTEA_FLAVORS[i % MILKTEA_FLAVORS.length];
          if (m.id !== me.id) lifesim.cancel(m.id);
          lifesim.queue(m.id, `milktea_${f.id}`);
          if (m.id !== me.id) lifesim.queue(m.id, "work_desk");
        });
        updateTicker(`🧋 ${me.name} vừa bao trà sữa cả phòng MKT!`);
        closeInteractionPanel();
      });
    }

    const partyMenu = party.poiMenu(target.id);
    if (partyMenu) {
      el.interactionBadge.textContent = "🍻 Party Room";
      partyMenu.forEach(([act, label]) => addBtn(label, () => {
        party.playerPoi(act);
        closeInteractionPanel();
      }));
    } else if (poi && poi.pantry) {
      // đồ vật trong Pantry chỉ dùng các hành động life-sim ở trên
    } else if (target.id === "coffee") {
      addBtn("🎉 Pha mời cả phòng", () => {
        state.members.forEach((m, i) => {
          setTimeout(() => {
            setHoldingCoffee(m.id, true);
            state.actors[m.id].waveTimer = 1.0;
          }, i * 140);
        });
        showSpeech3D(me.id, "☕ Cà phê cho cả team IPL đây!!", 3600, true);
        updateTicker(`☕ ${me.name} vừa pha cà phê tiếp năng lượng cho cả 8 thành viên!`);
        closeInteractionPanel();
      });
    } else if (target.id === "chotech") {
      const ls = worldParts.livestream;
      addBtn("🪑 Ngồi ghế Host Live", () => {
        myActor.x = 24.8;
        myActor.z = -6.2;
        myActor.rotY = 0;
        myActor.seated = true;
        if (state.cameraMode === "fpv") state.fpvYaw = 0;
        showSpeech3D(me.id, "🎙️ Xin chào mọi người đến với Chợ Tech Live!", 3800, true);
        updateTicker(`🎙️ ${me.name} đã ngồi vào bàn Host Chợ Tech Studio!`);
        closeInteractionPanel();
      });
      addBtn(ls.isLive ? "⏹ Tắt đèn ON AIR" : "🔴 Bật đèn ON AIR", () => {
        ls.isLive = !ls.isLive;
        ls.onAirMat.map = ls.isLive ? ls.onAirOnTex : ls.onAirOffTex;
        ls.onAirMat.emissiveMap = ls.onAirMat.map;
        ls.onAirMat.emissiveIntensity = ls.isLive ? 0.8 : 0.05;
        ls.onAirMat.needsUpdate = true;
        ls.ringLightMat.emissiveIntensity = ls.isLive ? 1.4 : 0.1;
        ls.studioSpotLight.intensity = ls.isLive ? 2.2 : 0.2;
        showSpeech3D(me.id, ls.isLive ? "🔴 Bật sóng ON AIR!" : "⚫ Tắt sóng OFF AIR", 2800);
        openInteractionPanel(target);
      });
      addBtn("📺 Bảng điều khiển Studio", () => {
        closeInteractionPanel();
        openPoiModal("chotech");
      });
    } else if (target.id === "studio") {
      const sc = worldParts.studioCam;
      addBtn(sc.isRecording ? "⏹ Dừng quay (REC)" : "🔴 Bấm REC quay phim", () => {
        sc.isRecording = !sc.isRecording;
        showSpeech3D(me.id, sc.isRecording ? "🎬 Action! Đang bấm máy quay!" : "⏹ Cut! Đã dừng máy quay!", 3000);
        updateTicker(sc.isRecording ? `🔴 ${me.name} vừa bật đèn REC quay phim tại góc Studio!` : `⏹ ${me.name} đã dừng quay máy Studio.`);
        openInteractionPanel(target);
      });
      addBtn("🎬 Xem hàng đợi Media", () => {
        closeInteractionPanel();
        openPoiModal("studio");
      });
    } else {
      addBtn(`✨ Tương tác với ${poi.label}`, () => {
        myActor.waveTimer = 1.0;
        if (target.id === "robot") {
          showSpeech3D(me.id, "🤖 Hi IPL Bot! Tình hình team sao rồi?", 3000);
        } else if (target.id === "wiki") {
          showSpeech3D(me.id, "📋 Be Professional • Be Creative • Be Together!", 3200);
        } else if (target.id === "trophies") {
          showSpeech3D(me.id, "🏆 Tự hào thành tích team MKT IPL!", 3200);
        } else {
          showSpeech3D(me.id, "📈 Together We Grow — Tiến độ cực tốt!", 3000);
        }
        closeInteractionPanel();
        openPoiModal(target.id);
      });
    }
  }

  el.interactionPanel.classList.add("open");
  el.interactionPanel.setAttribute("aria-hidden", "false");
}

function renderHudAvatars() {
  el.hudAvatars.innerHTML = "";
  state.members.forEach((m) => {
    const st = getStatusMeta(m.status);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hud-avatar-btn" + (m.id === state.controlledId ? " active" : "");
    btn.innerHTML = `<span class="mini-dot" style="background:${st.color}"></span><span>${escapeHtml(m.name)}</span>`;
    btn.addEventListener("click", () => setControlledCharacter(m.id));
    el.hudAvatars.appendChild(btn);
  });
}

function refreshMemberVisuals(memberId) {
  const m = getMember(memberId);
  if (!m) return;
  const dot = document.getElementById(`dot3d-${memberId}`);
  if (dot) dot.style.background = getStatusMeta(m.status).color;
}

// --- Standup 3D Huddle ---
function triggerStandup(broadcast = true) {
  if (state.standupActive) return;
  state.standupActive = true;
  el.btnStandup.disabled = true;

  if (broadcast) {
    mp.publishEvent({ type: "standup" });
  }

  const tri = getMember("tri");
  showSpeech3D("tri", tri.standupReply, 5000, true);
  updateTicker("📢 Trí (Leader) đang gọi cả phòng đi ra giữa phòng họp nhanh!");

  // Move non-player AI characters into a 3D huddle around center!
  state.members.forEach((m, idx) => {
    const actor = state.actors[m.id];
    if (m.id !== state.controlledId && !mp.isRemoteControlled(m.id)) {
      lifesim.cancel(m.id);
      actor.seated = false;
      actor.aiTarget = { x: m.standupPos.x, z: m.standupPos.z, rotY: m.standupPos.rotY, isStandup: true };
    }
    if (m.id !== "tri") {
      setTimeout(() => {
        actor.waveTimer = 1.2;
        showSpeech3D(m.id, m.standupReply, 4200, false);
      }, 1500 + idx * 550);
    }
  });

  // Return to desks after standup finishes
  setTimeout(() => {
    state.members.forEach((m) => {
      const actor = state.actors[m.id];
      if (m.id !== state.controlledId && !mp.isRemoteControlled(m.id)) {
        actor.aiTarget = { x: m.seat.x, z: m.seat.z, rotY: m.seat.rotY, sitOnArrive: true };
      }
    });
    state.standupActive = false;
    el.btnStandup.disabled = false;
    updateTicker("✅ Buổi họp nhanh kết thúc — mọi người đang trở về bàn làm việc!");
  }, 8500);
}

// --- Movement & Smart Auto-Glide Collision Step ---
function moveActorToward(actor, dx, dz, speed, dt) {
  const len = Math.hypot(dx, dz);
  if (len < 0.001) return false;
  const nx = dx / len;
  const nz = dz / len;
  const stepX = nx * speed * dt;
  const stepZ = nz * speed * dt;

  let moved = false;
  let actualDx = stepX;
  let actualDz = stepZ;
  const nextX = actor.x + stepX;
  const nextZ = actor.z + stepZ;

  if (!collidesWithObstacle(nextX, nextZ)) {
    actor.x = nextX;
    actor.z = nextZ;
    moved = true;
  } else if (!collidesWithObstacle(nextX, actor.z)) {
    actor.x = nextX;
    actualDz = 0;
    moved = true;
  } else if (!collidesWithObstacle(actor.x, nextZ)) {
    actor.z = nextZ;
    actualDx = 0;
    moved = true;
  } else {
    // Auto-glide perpendicularly around desk edge so WASD NEVER feels stuck!
    const perpX = -nz * speed * dt;
    const perpZ = nx * speed * dt;
    if (!collidesWithObstacle(actor.x + perpX, actor.z + perpZ)) {
      actor.x += perpX;
      actor.z += perpZ;
      actualDx = perpX;
      actualDz = perpZ;
      moved = true;
    } else if (!collidesWithObstacle(actor.x - perpX, actor.z - perpZ)) {
      actor.x -= perpX;
      actor.z -= perpZ;
      actualDx = -perpX;
      actualDz = -perpZ;
      moved = true;
    }
  }

  if (moved) {
    actor.seated = false;
    actor.moving = true;
    const targetAngle = Math.atan2(actualDx, actualDz);
    actor.rotY = angleLerp(actor.rotY, targetAngle, Math.min(1, dt * 12));
  }
  return moved;
}

// --- Raycasting (Click Floor to Move OR Click 3D Member / POI) ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

renderer.domElement.addEventListener("pointerdown", (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  if (state.cameraMode === "fpv" && e.button === 0) {
    state.fpvDragging = true;
    state.fpvLastMouse = { x: e.clientX, y: e.clientY };
  }
});

window.addEventListener("pointermove", (e) => {
  if (!state.fpvDragging || state.cameraMode !== "fpv") return;
  const dx = e.clientX - state.fpvLastMouse.x;
  const dy = e.clientY - state.fpvLastMouse.y;
  state.fpvLastMouse = { x: e.clientX, y: e.clientY };
  state.fpvYaw -= dx * 0.0055;
  state.fpvPitch = Math.max(-0.55, Math.min(0.45, state.fpvPitch - dy * 0.0045));
});

window.addEventListener("pointerup", () => {
  state.fpvDragging = false;
});

renderer.domElement.addEventListener("pointerup", (e) => {
  // Ignore drag-to-orbit / drag-to-look gestures
  const dragDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dragDist > 6 || e.button !== 0) return;

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  // 1. Check click on any 3D minifigure
  const figRoots = state.members.map((m) => state.actors[m.id].fig.root).concat(party.figRoots());
  const hitFigs = raycaster.intersectObjects(figRoots, true);
  if (hitFigs.length > 0 && hitFigs[0].object.userData.memberId) {
    const targetId = hitFigs[0].object.userData.memberId;
    if (party.isGuest(targetId)) {
      openInteractionPanel({ type: "guest", id: targetId });
      return;
    }
    if (targetId !== state.controlledId) {
      openInteractionPanel({ type: "member", id: targetId });
    } else {
      openInspector(targetId);
    }
    return;
  }

  // 2. Check click on 3D POIs
  const hitWorld = raycaster.intersectObjects(worldParts.world.children, true);
  if (hitWorld.length > 0) {
    const poiId = hitWorld[0].object.userData.poiId;
    if (poiId) {
      openInteractionPanel({ type: "poi", id: poiId });
      return;
    }
  }

  // 3. In Orbit/Follow modes: click on floor -> Smart A* Click-to-Move!
  if (state.cameraMode !== "fpv") {
    const hitFloor = raycaster.intersectObject(worldParts.floorPlane, false);
    if (hitFloor.length > 0) {
      const pt = hitFloor[0].point;
      const tx = Math.max(ROOM_BOUNDS.minX, Math.min(ROOM_BOUNDS.maxX, pt.x));
      const tz = Math.max(ROOM_BOUNDS.minZ, Math.min(ROOM_BOUNDS.maxZ, pt.z));
      if (!collidesWithObstacle(tx, tz, 0.26)) {
        const player = state.actors[state.controlledId];
        if (lifesim.isBusy(state.controlledId)) lifesim.cancel(state.controlledId);
        party.cancelPlayer();
        state.clickTarget = buildWalkPath(player.x, player.z, tx, tz);
        worldParts.targetMarker.position.set(tx, 0, tz);
        worldParts.targetMarker.visible = true;
      }
    }
  }
});

// --- Keyboard Controls (WASD / Arrows / E / V / Escape) ---
window.addEventListener("keydown", (e) => {
  const tag = document.activeElement?.tagName;
  const isTyping = tag === "INPUT" || tag === "TEXTAREA";

  if (e.key === "Escape") {
    if (el.modalBackdrop.classList.contains("open")) closeModal();
    else if (state.activeInteraction) closeInteractionPanel();
    else if (state.inspectedId) closeInspector();
    else if (state.cameraMode === "fpv") setCameraMode("orbit");
    return;
  }

  if (isTyping) return;

  const k = e.key.toLowerCase();
  const roomKeys = { "0": "overview", "1": "pantry", "2": "main", "3": "chotech", "4": "party" };
  if (roomKeys[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    goToRoom(roomKeys[e.key]);
    return;
  }
  if (e.shiftKey && state.cameraMode === "orbit" && ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
    // Shift + WASD/mũi tên: lướt camera qua lại giữa các phòng (nhân vật đứng yên)
    e.preventDefault();
    state.panKeys.add(k);
    return;
  }
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
    state.keys.add(k);
    state.clickTarget = null;
    worldParts.targetMarker.visible = false;
    if (lifesim.isBusy(state.controlledId)) lifesim.cancel(state.controlledId);
    party.cancelPlayer();
  } else if (k === "v") {
    e.preventDefault();
    setCameraMode(state.cameraMode === "fpv" ? "orbit" : "fpv");
  } else if (k === "e" && state.nearestTarget) {
    e.preventDefault();
    openInteractionPanel(state.nearestTarget);
  }
});

window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  state.keys.delete(k);
  state.panKeys.delete(k);
  if (k === "shift") state.panKeys.clear();
});
window.addEventListener("blur", () => { state.keys.clear(); state.panKeys.clear(); });

// --- Joystick ảo cho điện thoại / máy tính bảng ---
const IS_TOUCH = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
const IS_SMALL = () => window.matchMedia("(max-width: 820px), (max-height: 500px) and (pointer: coarse)").matches;
if (IS_TOUCH) document.body.classList.add("touch-ui");
(function setupJoystick() {
  const pad = document.getElementById("touchJoystick");
  const knob = document.getElementById("joyKnob");
  if (!pad || !knob) return;
  let pid = null;
  let cx = 0;
  let cy = 0;
  const R = 42;
  const update = (x, y) => {
    let dx = x - cx;
    let dy = y - cy;
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = (dx / len) * R; dy = (dy / len) * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const dead = 0.18;
    const nx = dx / R;
    const nz = -dy / R;
    const mag = Math.hypot(nx, nz);
    state.joy.x = mag < dead ? 0 : nx;
    state.joy.z = mag < dead ? 0 : nz;
  };
  pad.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    pid = e.pointerId;
    pad.setPointerCapture(pid);
    const r = pad.getBoundingClientRect();
    cx = r.left + r.width / 2;
    cy = r.top + r.height / 2;
    state.joy.active = true;
    pad.classList.add("active");
    state.clickTarget = null;
    worldParts.targetMarker.visible = false;
    if (lifesim.isBusy(state.controlledId)) lifesim.cancel(state.controlledId);
    party.cancelPlayer();
    // Camera tự bám theo khi đi bằng joystick (vẫn xoay/zoom bằng 1–2 ngón được)
    if (state.cameraMode === "orbit") setCameraMode("follow");
    update(e.clientX, e.clientY);
  });
  pad.addEventListener("pointermove", (e) => { if (e.pointerId === pid) update(e.clientX, e.clientY); });
  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    state.joy.active = false;
    state.joy.x = 0;
    state.joy.z = 0;
    knob.style.transform = "translate(0, 0)";
    pad.classList.remove("active");
  };
  pad.addEventListener("pointerup", end);
  pad.addEventListener("pointercancel", end);
})();

// --- Inspector Drawer ---
function openInspector(memberId) {
  state.inspectedId = memberId;
  renderDrawer();
  el.inspectorDrawer.classList.add("open");
  el.inspectorDrawer.setAttribute("aria-hidden", "false");
  el.workspaceMain.classList.add("drawer-open");
}

function closeInspector() {
  state.inspectedId = null;
  el.inspectorDrawer.classList.remove("open");
  el.inspectorDrawer.setAttribute("aria-hidden", "true");
  el.workspaceMain.classList.remove("drawer-open");
}

function renderDrawer() {
  const member = getMember(state.inspectedId);
  if (!member) return;

  el.drawerAvatar.textContent = member.name.charAt(0).toUpperCase();
  el.drawerAvatar.style.background = member.avatarBg;
  el.drawerName.textContent = member.name;
  el.drawerRole.textContent = member.role;
  el.drawerRole.style.background = member.accent;
  el.drawerTeam.textContent = member.teamLabel;

  const isControlling = member.id === state.controlledId;
  el.btnControlMember.textContent = isControlling
    ? `✅ Bạn đang điều khiển ${member.name}`
    : `🎮 Chuyển sang điều khiển ${member.name}`;
  el.btnControlMember.classList.toggle("active", isControlling);

  // Status Grid
  el.statusGrid.innerHTML = "";
  STATUSES.forEach((st) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "status-option" + (member.status === st.id ? " active" : "");
    btn.innerHTML = `<span class="roster-status-mini" style="background:${st.color}"></span><span>${escapeHtml(st.label)}</span>`;
    btn.addEventListener("click", () => {
      member.status = st.id;
      saveMembers(state.members);
      refreshMemberVisuals(member.id);
      renderHudAvatars();
      renderDrawer();
      mp.publishMemberData(member.id, member);
      showSpeech3D(member.id, `Trạng thái: ${st.label}`, 2800);
    });
    el.statusGrid.appendChild(btn);
  });

  el.customStatusInput.value = member.statusMessage;
  el.drawerBio.textContent = member.bio;
  el.drawerSkills.innerHTML = member.skills.map((s) => `<span class="skill-tag">${escapeHtml(s)}</span>`).join("");

  // Tasks
  const total = member.tasks.length;
  const done = member.tasks.filter((t) => t.done).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  el.taskProgressText.textContent = `${done}/${total} (${pct}%)`;
  el.taskProgressFill.style.width = `${pct}%`;

  el.taskList.innerHTML = "";
  member.tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.done ? " done" : "");
    li.innerHTML = `
      <input type="checkbox" ${task.done ? "checked" : ""} />
      <span class="task-title">${escapeHtml(task.title)}</span>
      <button type="button" class="task-del-btn" title="Xóa">✕</button>
    `;
    li.querySelector("input").addEventListener("change", (e) => {
      task.done = e.target.checked;
      saveMembers(state.members);
      mp.publishMemberData(member.id, member);
      renderDrawer();
      if (task.done) triggerReaction3D(member.id, "✅", "Hoàn thành đầu việc");
    });
    li.querySelector(".task-del-btn").addEventListener("click", () => {
      member.tasks = member.tasks.filter((t) => t.id !== task.id);
      saveMembers(state.members);
      mp.publishMemberData(member.id, member);
      renderDrawer();
    });
    el.taskList.appendChild(li);
  });

  lifesim.renderDrawerCard(document.getElementById("drawerLifeCard"), member.id);

  el.drawerMetrics.innerHTML = member.metrics
    .map((mt) => `<div class="metric-box"><div class="metric-value">${escapeHtml(mt.value)}</div><div class="metric-label">${escapeHtml(mt.label)}</div></div>`)
    .join("");
}

// --- Modals (POIs + Cloud Setup) ---
function openModal(icon, title, subtitle) {
  el.modalIcon.textContent = icon;
  el.modalTitle.textContent = title;
  el.modalSubtitle.textContent = subtitle;
  el.modalBackdrop.classList.add("open");
  el.modalBackdrop.setAttribute("aria-hidden", "false");
}

function closeModal() {
  el.modalBackdrop.classList.remove("open");
  el.modalBackdrop.setAttribute("aria-hidden", "true");
}

function getTeamCompletion(teamKey) {
  const list = teamKey === "all" ? state.members : state.members.filter((m) => m.team === teamKey);
  let total = 0, done = 0;
  list.forEach((m) => {
    total += m.tasks.length;
    done += m.tasks.filter((t) => t.done).length;
  });
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}

function openPoiModal(poiId) {
  const poi = POIS_3D.find((p) => p.id === poiId);
  if (!poi) return;
  openModal(poi.icon, poi.title, poi.subtitle);

  if (poiId === "standee") {
    const cards = [
      { title: "Tổng tiến độ phòng MKT", stats: getTeamCompletion("all"), color: "#da2633" },
      { title: "SEO Team (Dương, Thảo, Mai)", stats: getTeamCompletion("seo"), color: "#2563eb" },
      { title: "Media Team (Nữ, Chinh)", stats: getTeamCompletion("media"), color: "#7c3aed" },
      { title: "CSKH Team (Việt, Hoàng)", stats: getTeamCompletion("cskh"), color: "#16a34a" }
    ];
    el.modalBody.innerHTML = `
      <div class="kpi-grid">
        ${cards.map((c) => `
          <div class="kpi-card">
            <div class="kpi-top"><span class="kpi-title">${c.title}</span><span class="kpi-num">${c.stats.pct}%</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${c.stats.pct}%;background:${c.color};"></div></div>
            <div style="font-size:11px;color:#51637e;">Hoàn thành ${c.stats.done}/${c.stats.total} đầu việc</div>
          </div>
        `).join("")}
      </div>
      <div class="list-stack">
        ${state.members.map((m) => {
          const st = getStatusMeta(m.status);
          const done = m.tasks.filter((t) => t.done).length;
          return `<div class="stack-item"><div><strong>${escapeHtml(m.name)}</strong> <span style="color:#51637e;">(${escapeHtml(m.role)}) — ${escapeHtml(m.statusMessage)}</span></div><span class="badge-soft"><span class="roster-status-mini" style="background:${st.color};"></span>${done}/${m.tasks.length} task</span></div>`;
        }).join("")}
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button type="button" class="btn-reset" id="btnResetAll">↺ Khôi phục dữ liệu mẫu</button>
      </div>
    `;
    el.modalBody.querySelector("#btnResetAll").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      state.members = deepClone(DEFAULT_MEMBERS);
      state.members.forEach((m) => refreshMemberVisuals(m.id));
      renderHudAvatars();
      if (state.inspectedId) renderDrawer();
      openPoiModal("standee");
    });
  } else if (poiId === "wiki") {
    el.modalBody.innerHTML = `
      <div class="wiki-values">
        <div class="wiki-card"><div style="font-size:22px;">🎯</div><strong>Be Professional</strong><p>Chuẩn chỉ quy trình, đúng deadline, đo lường bằng dữ liệu thực tế.</p></div>
        <div class="wiki-card"><div style="font-size:22px;">💡</div><strong>Be Creative</strong><p>Luôn đổi mới ý tưởng nội dung, hình ảnh & video đậm chất IPL.</p></div>
        <div class="wiki-card"><div style="font-size:22px;">🤝</div><strong>Be Together</strong><p>SEO • Media • CSKH phối hợp nhịp nhàng, cùng nhau tăng trưởng.</p></div>
      </div>
      <div class="list-stack">
        <div class="stack-item"><span>📘 <strong>Quy trình Audit & Content SEO</strong> (Dương • Thảo • Mai)</span><span class="badge-soft">SOP-01</span></div>
        <div class="stack-item"><span>🎨 <strong>Brand Guideline & POSM IPL</strong> (Nữ • Chinh)</span><span class="badge-soft">SOP-02</span></div>
        <div class="stack-item"><span>🎧 <strong>Quy chuẩn CSKH & Tech SLA &lt; 15p</strong> (Việt • Hoàng)</span><span class="badge-soft">SOP-03</span></div>
      </div>
    `;
  } else if (poiId === "robot") {
    const ov = getTeamCompletion("all");
    el.modalBody.innerHTML = `
      <div class="bot-chat-box" id="botOutput">🤖 Xin chào team IPL! Hiện có ${mp.getOnlineCount()} người đang điều khiển trực tiếp trong phòng 3D, tiến độ chung đạt ${ov.done}/${ov.total} đầu việc (${ov.pct}%).</div>
      <div class="bot-prompts">
        <button type="button" class="bot-prompt-btn" data-bot="summary">📊 Báo cáo nhanh cả phòng</button>
        <button type="button" class="bot-prompt-btn" data-bot="cheer">🎉 Bắn năng lượng 3D cả phòng</button>
        <button type="button" class="bot-prompt-btn" data-bot="tip">💡 Gợi ý ý tưởng MKT</button>
      </div>
    `;
    const out = el.modalBody.querySelector("#botOutput");
    el.modalBody.querySelectorAll(".bot-prompt-btn").forEach((b) => {
      b.addEventListener("click", () => {
        if (b.dataset.bot === "summary") {
          out.textContent = state.members.map((m) => `• ${m.name} (${m.role}): ${m.statusMessage}`).join("\n");
        } else if (b.dataset.bot === "cheer") {
          closeModal();
          state.members.forEach((m, i) => setTimeout(() => triggerReaction3D(m.id, "🔥", "IPL Bot cổ vũ", false), i * 160));
        } else {
          out.textContent = "💡 Gợi ý: Chinh quay clip 30s giới thiệu phòng MKT 3D này đăng TikTok tuyển dụng, Thảo & Mai viết bài blog văn hóa IPL!";
        }
      });
    });
  } else if (poiId === "trophies") {
    el.modalBody.innerHTML = `
      <div class="list-stack">
        <div class="stack-item"><span>🏆 <strong>Best Team Spirit — IPL</strong> • Tinh thần phối hợp xuất sắc</span><span class="badge-soft">Q3</span></div>
        <div class="stack-item"><span>🚀 <strong>Organic Traffic Milestone</strong> • Vượt mốc tăng trưởng SEO</span><span class="badge-soft">SEO</span></div>
        <div class="stack-item"><span>⭐ <strong>CSAT 4.9 / 5.0</strong> • Điểm hài lòng khách hàng kỷ lục</span><span class="badge-soft">CSKH</span></div>
        <div class="stack-item"><span>🎬 <strong>Viral Brand Campaign</strong> • Chuỗi video nhận diện IPL</span><span class="badge-soft">Media</span></div>
      </div>
    `;
  } else if (poiId === "studio") {
    const items = [...getMember("nu").tasks.map((t) => ({ o: "Nữ", ...t })), ...getMember("chinh").tasks.map((t) => ({ o: "Chinh", ...t }))];
    el.modalBody.innerHTML = `<div class="list-stack">${items.map((it) => `<div class="stack-item"><span>${it.done ? "✅" : "🎬"} <strong>${it.o}:</strong> ${escapeHtml(it.title)}</span><span class="badge-soft">${it.done ? "Xong" : "Đang làm"}</span></div>`).join("")}</div>`;
  } else if (poiId === "chotech") {
    const ls = worldParts.livestream;
    const me = getMember(state.controlledId);
    el.modalBody.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;background:#fff7ed;border:1.5px solid #fdba74;border-radius:14px;padding:12px;">
        <img src="./assets/logo-chotech.png" alt="Chợ Tech Logo" style="max-height:76px;object-fit:contain;" />
      </div>
      <div class="cloud-step-box" style="background:#fffbeb;border-color:#fde68a;">
        <strong>Trạng thái phòng Livestream:</strong> ${ls.isLive ? "🔴 <strong>ĐANG PHÁT SÓNG (ON AIR)</strong> — Đèn Ring Light & biển ON AIR đang bật sáng!" : "⚫ <strong>Tạm nghỉ (OFF AIR)</strong> — Sẵn sàng lên sóng."}
      </div>
      <div class="bot-prompts">
        <button type="button" class="bot-prompt-btn" id="btnToggleOnAir" style="background:${ls.isLive ? "#dc2626" : "#f7941d"};color:#fff;border:none;">
          ${ls.isLive ? "⏹ Tắt đèn ON AIR" : "🔴 Bật phát sóng ON AIR"}
        </button>
        <button type="button" class="bot-prompt-btn" id="btnWalkToLive">🎬 Đưa ${escapeHtml(me.name)} vào bàn Livestream</button>
        <button type="button" class="bot-prompt-btn" id="btnLiveCheer">🔥 Chốt đơn Flash Sale!</button>
      </div>
    `;

    el.modalBody.querySelector("#btnToggleOnAir").addEventListener("click", () => {
      ls.isLive = !ls.isLive;
      ls.onAirMat.map = ls.isLive ? ls.onAirOnTex : ls.onAirOffTex;
      ls.onAirMat.emissiveMap = ls.onAirMat.map;
      ls.onAirMat.emissiveIntensity = ls.isLive ? 0.8 : 0.05;
      ls.onAirMat.needsUpdate = true;
      ls.ringLightMat.emissiveIntensity = ls.isLive ? 1.4 : 0.1;
      ls.studioSpotLight.intensity = ls.isLive ? 2.2 : 0.2;
      openPoiModal("chotech");
      updateTicker(ls.isLive ? "🔴 Chợ Tech Studio đã BẬT SÓNG ON AIR!" : "⚫ Chợ Tech Studio tạm tắt sóng OFF AIR.");
    });

    el.modalBody.querySelector("#btnWalkToLive").addEventListener("click", () => {
      closeModal();
      const player = state.actors[state.controlledId];
      state.clickTarget = buildWalkPath(player.x, player.z, 25.0, -6.2);
      worldParts.targetMarker.position.set(25.0, 0, -6.2);
      worldParts.targetMarker.visible = true;
      if (state.cameraMode !== "orbit") setCameraMode("orbit");
      flyCamera(STUDIO_CAM_POS, STUDIO_CAM_TARGET);
      showSpeech3D(state.controlledId, "🎙️ Qua Chợ Tech Studio lên sóng ngay!", 3600);
      updateTicker(`🎬 ${me.name} đang đi qua cổng vào Chợ Tech Studio livestream!`);
    });

    el.modalBody.querySelector("#btnLiveCheer").addEventListener("click", () => {
      closeModal();
      showSpeech3D(state.controlledId, "🔥 Chợ Tech Flash Sale — Chốt đơn liền tay! 🎙️", 4200, true);
      state.actors[state.controlledId].waveTimer = 1.6;
      updateTicker(`🔥 ${me.name} đang livestream bùng nổ tại Chợ Tech Studio!`);
    });
  }
}

function openCloudModal() {
  openModal("☁️", "Cloud Multiplayer — GitHub & Vercel", "Đồng bộ vị trí 3D, chat & đầu việc thời gian thực cho cả 8 người");
  const currentUrl = mp.dbUrl || "";
  const shareUrl = mp.getShareUrl();

  el.modalBody.innerHTML = `
    <div class="cloud-step-box">
      <strong>Chế độ hiện tại:</strong> ${mp.mode === "cloud" ? "🟢 <strong>Cloud Realtime (Firebase)</strong> — đồng bộ xuyên thiết bị qua Internet" : "🔵 <strong>Local Multi-Tab Sync</strong> — mở 2 tab cùng trình duyệt để thấy 2 nhân vật di chuyển real-time ngay!"}
    </div>

    <div class="panel-card">
      <div class="card-label">Kết nối Firebase Realtime Database (Miễn phí, chỉ cần 1 dòng URL)</div>
      <div class="custom-status-row" style="margin-bottom:8px;">
        <input type="url" id="cloudUrlInput" class="text-input" value="${escapeHtml(currentUrl)}" placeholder="https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app" />
        <button type="button" class="mini-save-btn" id="btnSaveCloudUrl">Kết nối</button>
      </div>
      <div style="font-size:11.5px;color:#51637e;">Để trống rồi bấm Kết nối nếu muốn quay lại chế độ Local Sync. Bạn cũng có thể điền cố định vào file <code>js/cloud-config.js</code> trước khi đẩy lên GitHub → Vercel.</div>
    </div>

    <div class="panel-card">
      <div class="card-label">Link mời cả team vào chung phòng (Room: ${escapeHtml(mp.roomId)})</div>
      <div class="custom-status-row">
        <input type="text" id="shareLinkInput" class="text-input" value="${escapeHtml(shareUrl)}" readonly />
        <button type="button" class="mini-save-btn" id="btnCopyShare">Copy link</button>
      </div>
    </div>

    <div class="cloud-step-box">
      <strong>3 bước đưa lên Cloud cho team IPL dùng chung:</strong><br/>
      1️⃣ Đẩy thư mục này lên <strong>GitHub</strong> → Import vào <strong>Vercel</strong> (không cần cài build tool).<br/>
      2️⃣ Tạo 1 database miễn phí trên <strong>Firebase Realtime Database</strong> (Test mode) và dán URL vào ô trên hoặc <code>js/cloud-config.js</code>.<br/>
      3️⃣ Gửi link Vercel cho 8 bạn trong team — mỗi người chọn nhân vật của mình ở góc trái là đi lại & chat 3D chung phòng!
    </div>
  `;

  el.modalBody.querySelector("#btnSaveCloudUrl").addEventListener("click", () => {
    const val = el.modalBody.querySelector("#cloudUrlInput").value.trim();
    try {
      mp.setCloudUrl(val);
      openCloudModal();
      updateTicker(val ? "☁️ Đã lưu Cloud URL — đang kết nối phòng 3D trực tuyến!" : "🔵 Đã chuyển về chế độ Local Multi-Tab Sync.");
    } catch (err) {
      alert(err.message);
    }
  });

  el.modalBody.querySelector("#btnCopyShare").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      updateTicker("🔗 Đã copy link mời vào phòng MKT 3D!");
    } catch {
      el.modalBody.querySelector("#shareLinkInput").select();
      document.execCommand("copy");
    }
  });
}

// --- Team Filter Spotlight ---
function setTeamFilter(team) {
  state.activeFilter = team;
  el.teamFilters.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("active", p.dataset.team === team));
  state.members.forEach((m) => {
    const actor = state.actors[m.id];
    const dimmed = team !== "all" && m.team !== team;
    actor.fig.labelDiv.classList.toggle("dimmed", dimmed);
  });
}

// --- Bind UI Events ---
function bindUiEvents() {
  el.teamFilters.querySelectorAll(".filter-pill").forEach((p) => {
    p.addEventListener("click", () => setTeamFilter(p.dataset.team));
  });

  el.btnCloud.addEventListener("click", openCloudModal);
  el.btnStandup.addEventListener("click", () => triggerStandup(true));
  el.btnOpenKpi.addEventListener("click", () => openPoiModal("standee"));

  el.btnAiToggle.addEventListener("click", () => {
    state.aiEnabled = !state.aiEnabled;
    el.btnAiToggle.classList.toggle("active", state.aiEnabled);
    updateTicker(state.aiEnabled ? "🤖 Đã bật AI tự sinh hoạt cho các nhân vật chưa có người điều khiển." : "Đã tạm dừng AI tự di chuyển.");
  });

  el.btnThemeMode.addEventListener("click", () => {
    state.nightMode = !state.nightMode;
    document.body.classList.toggle("night-mode", state.nightMode);
    el.btnThemeMode.textContent = state.nightMode ? "☀️" : "🌙";
    scene.background = new THREE.Color(state.nightMode ? "#0b172c" : "#cce5f8");
    hemiLight.intensity = state.nightMode ? 0.35 : 0.95;
    dirLight.intensity = state.nightMode ? 0.45 : 1.35;
    fillLight.intensity = state.nightMode ? 0.25 : 0.45;
    worldParts.glassMat.emissiveIntensity = state.nightMode ? 0.05 : 0.25;
    worldParts.screenMats.forEach((mat) => { mat.emissiveIntensity = state.nightMode ? 0.85 : 0.18; });
    updateTicker(state.nightMode ? "🌙 Chế độ tăng ca tối — màn hình máy tính bật sáng!" : "☀️ Chế độ ánh sáng ban ngày!");
  });

  // Camera buttons
  el.btnCamOrbit.addEventListener("click", () => setCameraMode("orbit"));
  el.btnCamFollow.addEventListener("click", () => setCameraMode("follow"));
  el.btnCamFpv.addEventListener("click", () => setCameraMode(state.cameraMode === "fpv" ? "orbit" : "fpv"));
  el.btnExitFpv.addEventListener("click", () => setCameraMode("orbit"));

  document.querySelectorAll(".cam-room[data-room]").forEach((b) => {
    b.addEventListener("click", () => goToRoom(b.dataset.room));
  });
  [el.btnCamOrbit, el.btnCamFollow, el.btnCamFpv, el.btnReturnSeat].forEach((b) => b.addEventListener("click", closeCamMenuOnMobile));

  const btnCamMenu = document.getElementById("btnCamMenu");
  btnCamMenu.addEventListener("click", () => {
    const hud = document.getElementById("camHud");
    const open = hud.classList.toggle("open");
    btnCamMenu.setAttribute("aria-expanded", String(open));
  });

  // Held Coffee Actions
  el.btnSipCoffee.addEventListener("click", () => {
    const me = getMember(state.controlledId);
    const held = lifesim.getHeld(me.id);
    const lines = {
      coffee: "☕ Ngon tuyệt! Tỉnh táo làm việc tiếp!",
      milktea: "🧋 Trân châu dẻo quá trời!",
      water: "🥛 Mát ghê!",
      tea: "🫖 Trà thơm quá!",
      lunchbox: "🍱 Cơm nhà vẫn ngon nhất!",
      noodle: "🍜 Mì nóng hổi!",
      fruit: "🍎 Giòn ngọt!",
      snack: "🍪 Ăn vặt chút cho vui!",
      beer: "🍺 Beer mát lạnh, đã quá!",
      liquor: "🥃 Khà... rượu ngon!"
    };
    lifesim.queue(me.id, "sip");
    showSpeech3D(me.id, lines[held] || "😋 Ngon!", 2600);
  });

  el.btnDropCoffee.addEventListener("click", () => {
    lifesim.setHeld(state.controlledId, null);
    showSpeech3D(state.controlledId, "Đã đặt xuống!", 2000);
  });


  // Contextual Interaction Panel Events
  el.btnCloseInteraction.addEventListener("click", closeInteractionPanel);
  el.quickAssignForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.activeInteraction || state.activeInteraction.type !== "member") return;
    const targetMember = getMember(state.activeInteraction.id);
    const me = getMember(state.controlledId);
    const title = el.quickAssignInput.value.trim();
    if (!targetMember || !title) return;

    targetMember.tasks.push({ id: `tk_${Date.now()}`, title: `[Từ ${me.name}] ${title}`, done: false });
    saveMembers(state.members);
    mp.publishMemberData(targetMember.id, targetMember);
    el.quickAssignInput.value = "";
    faceEachOther(me.id, targetMember.id);
    state.actors[targetMember.id].waveTimer = 1.2;
    showSpeech3D(me.id, `📌 Nhờ ${targetMember.name}: ${title}`, 3400);
    setTimeout(() => showSpeech3D(targetMember.id, `✅ Đã nhận việc từ ${me.name}!`, 3600), 450);
    updateTicker(`📌 ${me.name} vừa giao việc cho ${targetMember.name}: "${title}"`);
    if (state.inspectedId === targetMember.id) renderDrawer();
    closeInteractionPanel();
  });

  el.btnReturnSeat.addEventListener("click", () => {
    const m = getMember(state.controlledId);
    const a = state.actors[state.controlledId];
    if (!m || !a) return;
    lifesim.cancel(m.id);
    a.x = m.seat.x;
    a.z = m.seat.z;
    a.rotY = m.seat.rotY;
    a.seated = true;
    a.moving = false;
    state.clickTarget = null;
    worldParts.targetMarker.visible = false;
    mp.publishPose({ x: a.x, z: a.z, rotY: a.rotY, seated: true, moving: false }, true);
    showSpeech3D(m.id, "🪑 Đã về ngồi tại bàn làm việc!", 2400);
  });

  const zoomBy = (factor) => {
    if (state.cameraMode === "fpv") return;
    const off = new THREE.Vector3().subVectors(camera.position, controls.target);
    const d = Math.max(controls.minDistance, Math.min(controls.maxDistance, off.length() * factor));
    off.setLength(d);
    flyCamera(controls.target.clone().add(off), controls.target.clone(), 0.35);
  };
  el.btnZoomIn.addEventListener("click", () => zoomBy(0.72));
  el.btnZoomOut.addEventListener("click", () => zoomBy(1.38));

  // Proximity prompt click -> opens Contextual Interaction Panel!
  el.proximityPrompt.addEventListener("click", () => {
    if (!state.nearestTarget) return;
    openInteractionPanel(state.nearestTarget);
  });

  // Chat submit
  el.chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const txt = el.chatInput.value.trim();
    if (!txt) return;
    el.chatInput.value = "";
    const m = getMember(state.controlledId);
    showSpeech3D(state.controlledId, txt, 4600);
    state.actors[state.controlledId].waveTimer = 0.8;
    updateTicker(`💬 ${m.name}: "${txt}"`);
    mp.publishEvent({ type: "chat", memberId: state.controlledId, text: txt });
  });

  // Drawer actions
  el.btnCloseDrawer.addEventListener("click", closeInspector);
  el.btnControlMember.addEventListener("click", () => {
    if (state.inspectedId) setControlledCharacter(state.inspectedId);
  });

  const saveCustomStatus = () => {
    const m = getMember(state.inspectedId);
    const val = el.customStatusInput.value.trim();
    if (!m || !val) return;
    m.statusMessage = val;
    saveMembers(state.members);
    mp.publishMemberData(m.id, m);
    showSpeech3D(m.id, `💬 ${val}`, 3200);
    updateTicker(`${m.name} cập nhật: "${val}"`);
  };
  el.btnSaveStatus.addEventListener("click", saveCustomStatus);

  el.reactionBar.querySelectorAll(".react-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!state.inspectedId) return;
      triggerReaction3D(state.inspectedId, btn.dataset.emoji, btn.dataset.label, true);
    });
  });

  el.addTaskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const m = getMember(state.inspectedId);
    const title = el.newTaskInput.value.trim();
    if (!m || !title) return;
    m.tasks.push({ id: `tk_${Date.now()}`, title, done: false });
    el.newTaskInput.value = "";
    saveMembers(state.members);
    mp.publishMemberData(m.id, m);
    renderDrawer();
    showSpeech3D(m.id, "📌 Đã nhận đầu việc mới!", 2600);
  });

  // Modal close
  el.btnCloseModal.addEventListener("click", closeModal);
  el.modalBackdrop.addEventListener("click", (e) => {
    if (e.target === el.modalBackdrop) closeModal();
  });
}

// --- Resize Handler ---
function handleResize() {
  const w = el.canvasStage.clientWidth || window.innerWidth;
  const h = el.canvasStage.clientHeight || window.innerHeight;
  camera.aspect = w / h;
  // Màn hình dọc (điện thoại): mở rộng góc nhìn để thấy đủ phòng theo chiều ngang
  camera.fov = camera.aspect < 0.75 ? 58 : camera.aspect < 1.1 ? 50 : 42;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
}
window.addEventListener("resize", handleResize);

// --- Main 60fps Game Loop ---
const clock = new THREE.Clock();
let drawerRefreshTimer = 0;
const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const _followTmp = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
let roomHighlightTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // 1. Animate Cute IPL Robot Waving & Studio Camera REC Blink
  worldParts.robot.waveArm.rotation.z = 0.55 + Math.sin(elapsed * 4.5) * 0.35;
  worldParts.robot.group.position.y = Math.sin(elapsed * 2.4) * 0.04;
  if (worldParts.studioCam) {
    worldParts.studioCam.recLightMat.emissiveIntensity = worldParts.studioCam.isRecording
      ? (Math.sin(elapsed * 8) > 0 ? 1.8 : 0.25)
      : 0.12;
  }

  // 2. Pulse Click-to-Move Marker
  if (worldParts.targetMarker.visible) {
    const s = 1 + Math.sin(elapsed * 6) * 0.14;
    worldParts.targetMarker.scale.set(s, 1, s);
  }

  // 3. Controlled Player Movement (Camera-Relative WASD or Click-to-Move)
  const player = state.actors[state.controlledId];
  if (player) {
    player.moving = false;
    let inX = 0;
    let inZ = 0;
    if (state.keys.has("w") || state.keys.has("arrowup")) inZ += 1;
    if (state.keys.has("s") || state.keys.has("arrowdown")) inZ -= 1;
    if (state.keys.has("d") || state.keys.has("arrowright")) inX += 1;
    if (state.keys.has("a") || state.keys.has("arrowleft")) inX -= 1;
    let joySpeed = 1;
    if (state.joy.active && (state.joy.x !== 0 || state.joy.z !== 0)) {
      inX = state.joy.x;
      inZ = state.joy.z;
      joySpeed = Math.min(1, Math.hypot(inX, inZ) * 1.15);
    }

    if (inX !== 0 || inZ !== 0) {
      let moveX = 0;
      let moveZ = 0;
      if (state.cameraMode === "fpv") {
        // In FPV: W/S walks straight where your eyes look, A/D strafes left/right!
        const fwdX = Math.sin(state.fpvYaw);
        const fwdZ = Math.cos(state.fpvYaw);
        const rightX = -Math.cos(state.fpvYaw);
        const rightZ = Math.sin(state.fpvYaw);
        moveX = fwdX * inZ + rightX * inX;
        moveZ = fwdZ * inZ + rightZ * inX;
      } else {
        camera.getWorldDirection(camForward);
        camForward.y = 0;
        camForward.normalize();
        camRight.crossVectors(camForward, _upVec).normalize();
        moveX = camForward.x * inZ + camRight.x * inX;
        moveZ = camForward.z * inZ + camRight.z * inX;
      }
      moveActorToward(player, moveX, moveZ, 6.6 * Math.max(0.35, joySpeed), dt);
      if (state.cameraMode === "fpv") player.rotY = state.fpvYaw;
      mp.publishPose({ x: player.x, z: player.z, rotY: player.rotY, seated: player.seated, moving: player.moving });
    } else if (Array.isArray(state.clickTarget) && state.clickTarget.length > 0) {
      const wp = state.clickTarget[0];
      const dx = wp.x - player.x;
      const dz = wp.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.32) {
        state.clickTarget.shift();
        if (state.clickTarget.length === 0) {
          state.clickTarget = null;
          worldParts.targetMarker.visible = false;
          mp.publishPose({ x: player.x, z: player.z, rotY: player.rotY, seated: false, moving: false }, true);
        }
      } else {
        const moved = moveActorToward(player, dx, dz, 6.6, dt);
        if (!moved) {
          state.clickTarget = null;
          worldParts.targetMarker.visible = false;
        } else {
          mp.publishPose({ x: player.x, z: player.z, rotY: player.rotY, seated: false, moving: true });
        }
      }
    }

    // Check Proximity to Teammates, 3D POIs, and Your Desk Seat!
    let best = null;
    let bestDist = Infinity;

    state.members.forEach((m) => {
      if (m.id === state.controlledId) return;
      const other = state.actors[m.id];
      const d = Math.hypot(other.x - player.x, other.z - player.z);
      if (d < 2.8 && d < bestDist) {
        bestDist = d;
        best = { type: "member", id: m.id, label: `Tương tác với ${m.name} (${m.role})` };
      }
    });

    party.guestIds.forEach((gid) => {
      const g = party.guestPos(gid);
      const d = Math.hypot(g.x - player.x, g.z - player.z);
      if (d < 2.6 && d < bestDist) {
        const info = party.guestInfo(gid);
        bestDist = d;
        best = { type: "guest", id: gid, label: `Tương tác với ${info.name} (${info.role})` };
      }
    });

    POIS_3D.forEach((poi) => {
      const d = Math.hypot(poi.x - player.x, poi.z - player.z);
      if (d < poi.radius && d < bestDist) {
        bestDist = d;
        best = { type: "poi", id: poi.id, label: `Tương tác: ${poi.label}` };
      }
    });

    const myMember = getMember(state.controlledId);
    if (!best && myMember) {
      const dSeat = Math.hypot(myMember.seat.x - player.x, myMember.seat.z - player.z);
      if (dSeat < 2.0) {
        best = {
          type: "seat",
          id: myMember.id,
          x: myMember.seat.x,
          z: myMember.seat.z,
          rotY: myMember.seat.rotY,
          label: `Bàn làm việc của ${myMember.name}`
        };
      }
    }

    state.nearestTarget = best;
    if (best && !state.activeInteraction) {
      el.proximityText.textContent = best.label;
      el.proximityPrompt.classList.add("visible");
      el.proximityPrompt.setAttribute("aria-hidden", "false");
    } else {
      el.proximityPrompt.classList.remove("visible");
      el.proximityPrompt.setAttribute("aria-hidden", "true");
    }
  }

  // 3b. Pantry appliance animations + Life-sim (nhu cầu, hàng đợi hành động, tự chủ)
  pantryParts.update(dt, elapsed);
  lifesim.update(dt, elapsed);
  partyParts.update(dt, elapsed);
  party.update(dt, elapsed);
  drawerRefreshTimer -= dt;
  if (state.inspectedId && drawerRefreshTimer <= 0) {
    drawerRefreshTimer = 1.0;
    lifesim.renderDrawerCard(document.getElementById("drawerLifeCard"), state.inspectedId);
  }

  // 4. Update All 8 Actors (Remote Sync Interpolation, AI Wandering, Articulated 3D Animation)
  state.members.forEach((m) => {
    const actor = state.actors[m.id];

    // Remote Multiplayer Interpolation
    if (m.id !== state.controlledId && mp.isRemoteControlled(m.id) && actor.remoteTarget) {
      const rt = actor.remoteTarget;
      actor.x += (rt.x - actor.x) * Math.min(1, dt * 10);
      actor.z += (rt.z - actor.z) * Math.min(1, dt * 10);
      actor.rotY = angleLerp(actor.rotY, rt.rotY, Math.min(1, dt * 10));
      actor.seated = rt.seated;
      actor.moving = rt.moving || Math.hypot(rt.x - actor.x, rt.z - actor.z) > 0.08;
      actor.anim = rt.anim || null;
      if ((rt.held || "") !== (actor.heldItem || "")) lifesim.setHeld(m.id, rt.held || null);
    } else if (m.id !== state.controlledId && lifesim.isBusy(m.id)) {
      // Life-sim đang điều khiển nhân vật này (đi tới đồ vật / đang làm / đang trò chuyện)
    } else if (m.id !== state.controlledId) {
      // Autonomous AI Behavior with smart corridor waypoints
      actor.moving = false;
      if (actor.aiTarget) {
        if (!actor.aiTarget.waypoints) {
          actor.aiTarget.waypoints = buildWalkPath(actor.x, actor.z, actor.aiTarget.x, actor.aiTarget.z);
        }
        const wp = actor.aiTarget.waypoints[0];
        if (!wp) {
          if (typeof actor.aiTarget.rotY === "number") {
            actor.rotY = angleLerp(actor.rotY, actor.aiTarget.rotY, Math.min(1, dt * 8));
          }
          if (actor.aiTarget.sitOnArrive) {
            actor.x = m.seat.x;
            actor.z = m.seat.z;
            actor.rotY = m.seat.rotY;
            actor.seated = true;
          }
          if (!actor.aiTarget.isStandup) {
            actor.aiTarget = null;
            actor.aiPause = 6 + Math.random() * 8;
          }
        } else {
          const dx = wp.x - actor.x;
          const dz = wp.z - actor.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.3) {
            actor.aiTarget.waypoints.shift();
          } else {
            const ok = moveActorToward(actor, dx, dz, 3.0, dt);
            if (!ok) {
              actor.aiTarget.waypoints.shift();
            }
          }
        }
      } else if (state.aiEnabled && !state.standupActive) {
        actor.aiPause -= dt;
        if (actor.aiPause <= 0) {
          // Ưu tiên nhu cầu life-sim (khát → cây nước/trà sữa, đói → tủ lạnh/lò vi sóng, buồn → rủ đồng nghiệp nói chuyện...)
          if (lifesim.autonomyPick(m.id)) {
            actor.aiPause = 5 + Math.random() * 6;
          } else if (Math.random() < 0.55) {
            const msg = m.liveBubbles[Math.floor(Math.random() * m.liveBubbles.length)];
            showSpeech3D(m.id, msg, 3600);
            actor.aiPause = 7 + Math.random() * 7;
          } else if (actor.seated) {
            const spots = [
              { x: 0.0, z: -2.6 },
              { x: -4.8, z: -2.6 },
              { x: 4.8, z: -2.6 },
              { x: 0.0, z: 2.0 },
              { x: 5.5, z: 10.2 },
              { x: -9.5, z: -2.6 },
              { x: 10.5, z: -2.6 }
            ];
            const pick = spots[Math.floor(Math.random() * spots.length)];
            actor.seated = false;
            actor.aiTarget = { x: pick.x, z: pick.z };
          } else {
            actor.aiTarget = { x: m.seat.x, z: m.seat.z, rotY: m.seat.rotY, sitOnArrive: true };
          }
        }
      }
    }

    // Apply Transform & LEGO Articulated Animations
    const { root, body, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot, selectionRing } = actor.fig;
    root.position.set(actor.x, 0, actor.z);
    root.rotation.y = actor.rotY;

    if (m.id === state.controlledId) {
      selectionRing.rotation.z = elapsed * 1.4;
      const rs = 1 + Math.sin(elapsed * 4) * 0.06;
      selectionRing.scale.set(rs, rs, 1);
    }

    if (actor.waveTimer > 0) {
      actor.waveTimer -= dt;
      body.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.16;
      rightArmPivot.rotation.x = -2.6;
      rightArmPivot.rotation.z = 0.25 + Math.sin(elapsed * 16) * 0.35;
      leftArmPivot.rotation.x = -0.3;
    } else if (actor.moving) {
      actor.walkPhase += dt * 11;
      const swing = Math.sin(actor.walkPhase) * 0.65;
      leftLegPivot.rotation.x = swing;
      rightLegPivot.rotation.x = -swing;
      leftArmPivot.rotation.x = -swing * 0.85;
      rightArmPivot.rotation.x = swing * 0.85;
      rightArmPivot.rotation.z = 0;
      body.position.y = Math.abs(Math.sin(actor.walkPhase)) * 0.08;
    } else if (actor.seated) {
      body.position.y = 0.12;
      leftLegPivot.rotation.x = -1.35;
      rightLegPivot.rotation.x = -1.35;
      // Subtle typing motion
      leftArmPivot.rotation.x = -1.05 + Math.sin(elapsed * 6 + actor.walkPhase) * 0.08;
      rightArmPivot.rotation.x = -1.05 + Math.cos(elapsed * 6.5 + actor.walkPhase) * 0.08;
      rightArmPivot.rotation.z = 0;
    } else {
      body.position.y = Math.sin(elapsed * 2 + actor.walkPhase) * 0.02;
      leftLegPivot.rotation.x *= 0.85;
      rightLegPivot.rotation.x *= 0.85;
      leftArmPivot.rotation.x *= 0.85;
      rightArmPivot.rotation.x *= 0.85;
      rightArmPivot.rotation.z = 0;
    }
    // Hold item steadily forward when holding coffee / trà sữa / hộp cơm...
    if (actor.holdingCoffee && actor.waveTimer <= 0 && !actor.anim) {
      rightArmPivot.rotation.x = -1.15;
    }
    // Hoạt ảnh hành động life-sim (uống, ăn, nấu, nghỉ, trò chuyện, nhảy...)
    applyActionAnim(actor, elapsed);
  });

  // 5. Camera Modes: Follow OR First-Person View (FPV) OR Orbit 360°
  if (state.cameraMode === "fpv" && player) {
    player.rotY = state.fpvYaw;
    const bob = player.moving ? Math.abs(Math.sin(player.walkPhase)) * 0.09 : 0;
    const eyeY = (player.seated ? 1.72 : 1.92) + bob;
    const lookX = Math.sin(state.fpvYaw) * Math.cos(state.fpvPitch);
    const lookY = Math.sin(state.fpvPitch);
    const lookZ = Math.cos(state.fpvYaw) * Math.cos(state.fpvPitch);

    camera.position.set(player.x + lookX * 0.25, eyeY, player.z + lookZ * 0.25);
    camera.lookAt(player.x + lookX * 6, eyeY + lookY * 6, player.z + lookZ * 6);
  } else if (state.cameraMode === "follow" && player) {
    // Bám theo nhưng GIỮ góc xoay/zoom người dùng chọn: dời cả camera lẫn tâm theo nhân vật
    if (camFly.active) {
      camFly.toTgt.set(player.x, 1.0, player.z);
      stepCameraFly(dt);
    } else {
      _followTmp.set(player.x, 1.0, player.z).sub(controls.target).multiplyScalar(Math.min(1, dt * 6));
      controls.target.add(_followTmp);
      camera.position.add(_followTmp);
    }
    controls.update();
  } else {
    stepCameraFly(dt);
    if (state.panKeys.size && !camFly.active) {
      // Shift + WASD: lướt camera trên mặt sàn theo hướng đang nhìn
      camera.getWorldDirection(camForward);
      camForward.y = 0;
      camForward.normalize();
      camRight.crossVectors(camForward, _upVec).normalize();
      let px = 0, pz = 0;
      if (state.panKeys.has("w") || state.panKeys.has("arrowup")) pz += 1;
      if (state.panKeys.has("s") || state.panKeys.has("arrowdown")) pz -= 1;
      if (state.panKeys.has("d") || state.panKeys.has("arrowright")) px += 1;
      if (state.panKeys.has("a") || state.panKeys.has("arrowleft")) px -= 1;
      const spd = Math.max(10, camera.position.distanceTo(controls.target) * 0.9) * dt;
      _followTmp.set(camForward.x * pz + camRight.x * px, 0, camForward.z * pz + camRight.z * px).multiplyScalar(spd);
      controls.target.add(_followTmp);
      camera.position.add(_followTmp);
    }
    controls.update();
  }
  if (state.cameraMode !== "fpv") clampCameraTarget();

  // Đánh dấu phòng camera đang xem trên các nút
  roomHighlightTimer -= dt;
  if (roomHighlightTimer <= 0) {
    roomHighlightTimer = 0.3;
    const room = currentRoomOf(controls.target.x);
    const overview = camera.position.distanceTo(controls.target) > 80;
    document.querySelectorAll(".cam-room[data-room]").forEach((b) => {
      b.classList.toggle("here", overview ? b.dataset.room === "overview" : b.dataset.room === room);
    });
  }

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

// --- Boot Application ---
handleResize();
bindUiEvents();
if (IS_SMALL()) {
  // Điện thoại: thu gọn bảng nhu cầu mặc định, camera nhìn gần phòng MKT hơn
  const np = document.getElementById("needsPanel");
  const nt = document.getElementById("needsToggle");
  if (np && nt && !np.classList.contains("collapsed")) nt.click();
  camera.position.set(4.0, 46.0, 50.0);
  controls.target.set(1.0, 0.8, 0.5);
}
renderHudAvatars();
setControlledCharacter("tri");
mp.start();
animate();

// Fade out loader once first frame renders
window.__IPL_3D_READY__ = true;
requestAnimationFrame(() => {
  el.loadingOverlay.classList.add("hidden");
  setTimeout(() => showSpeech3D("tri", "👋 Chào mừng đến Phòng MKT 3D IPL!", 3800), 650);
});
