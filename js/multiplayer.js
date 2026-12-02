import { CLOUD_CONFIG } from "./cloud-config.js";
import { CLOUD_URL_KEY } from "./data.js";

/**
 * Dual-Mode Realtime Sync Engine for IPL 3D Virtual Office
 * - Mode 1 (Cloud): Firebase Realtime Database via native SSE EventSource + REST PATCH
 *   (Chỉ cần 1 dòng URL databaseURL duy nhất — chạy mượt 100% trên Vercel Static Deploy!)
 * - Mode 2 (Local Multi-Tab): BroadcastChannel + localStorage (tự chạy ngay không cần cấu hình).
 */
export class MultiplayerEngine {
  constructor(callbacks) {
    this.cb = callbacks;
    this.clientId = `cli_${Math.random().toString(36).slice(2, 10)}`;
    this.myMemberId = null;
    this.roomId = this.resolveRoomId();
    this.dbUrl = this.resolveDbUrl();
    this.mode = this.dbUrl ? "cloud" : "local";
    this.connected = false;

    this.channel = null;
    this.eventSource = null;
    this.heartbeatTimer = null;
    this.lastPosPush = 0;

    // Remote presence map: memberId -> { clientId, x, z, rotY, seated, moving, ts }
    this.remotePresence = {};
    this.seenEvents = new Set();
  }

  resolveRoomId() {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get("room") || CLOUD_CONFIG.defaultRoom || "ipl-mkt-main").trim();
    return raw.replace(/[^a-zA-Z0-9_-]/g, "") || "ipl-mkt-main";
  }

  resolveDbUrl() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("db");
    if (fromQuery && fromQuery.startsWith("https://")) {
      localStorage.setItem(CLOUD_URL_KEY, fromQuery.replace(/\/+$/, ""));
      return fromQuery.replace(/\/+$/, "");
    }
    const fromStorage = localStorage.getItem(CLOUD_URL_KEY);
    if (fromStorage && fromStorage.startsWith("https://")) {
      return fromStorage.replace(/\/+$/, "");
    }
    if (CLOUD_CONFIG.databaseURL && CLOUD_CONFIG.databaseURL.startsWith("https://")) {
      return CLOUD_CONFIG.databaseURL.replace(/\/+$/, "");
    }
    return "";
  }

  getShareUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set("room", this.roomId);
    if (this.dbUrl && this.dbUrl !== CLOUD_CONFIG.databaseURL) {
      url.searchParams.set("db", this.dbUrl);
    }
    return url.toString();
  }

  start() {
    this.stop();
    if (this.dbUrl) {
      this.mode = "cloud";
      this.startCloudStream();
    } else {
      this.mode = "local";
      this.startLocalChannel();
    }

    // Heartbeat & stale presence cleanup
    this.heartbeatTimer = setInterval(() => {
      this.pruneStalePresence();
      if (this.myMemberId && this.cb.getMyPose) {
        const pose = this.cb.getMyPose();
        if (pose) this.publishPose(pose, true);
      }
    }, 3500);

    window.addEventListener("beforeunload", this.handleUnload);
  }

  stop() {
    window.removeEventListener("beforeunload", this.handleUnload);
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
  }

  setCloudUrl(newUrl) {
    const cleaned = (newUrl || "").trim().replace(/\/+$/, "");
    if (cleaned && !cleaned.startsWith("https://")) {
      throw new Error("URL Firebase phải bắt đầu bằng https://");
    }
    if (cleaned) {
      localStorage.setItem(CLOUD_URL_KEY, cleaned);
    } else {
      localStorage.removeItem(CLOUD_URL_KEY);
    }
    this.dbUrl = cleaned;
    this.remotePresence = {};
    this.start();
  }

  handleUnload = () => {
    if (!this.myMemberId) return;
    if (this.mode === "local" && this.channel) {
      this.channel.postMessage({
        type: "leave",
        clientId: this.clientId,
        memberId: this.myMemberId
      });
    } else if (this.mode === "cloud" && this.dbUrl) {
      const endpoint = `${this.dbUrl}/rooms/${this.roomId}/presence/${this.myMemberId}.json`;
      fetch(endpoint, { method: "DELETE", keepalive: true }).catch(() => {});
    }
  };

  setMyMember(memberId, initialPose) {
    if (this.myMemberId && this.myMemberId !== memberId) {
      this.releaseMember(this.myMemberId);
    }
    this.myMemberId = memberId;
    if (initialPose) {
      this.publishPose(initialPose, true);
    }
  }

  releaseMember(memberId) {
    if (this.mode === "local" && this.channel) {
      this.channel.postMessage({ type: "leave", clientId: this.clientId, memberId });
    } else if (this.mode === "cloud" && this.dbUrl) {
      fetch(`${this.dbUrl}/rooms/${this.roomId}/presence/${memberId}.json`, {
        method: "DELETE"
      }).catch(() => {});
    }
  }

  isRemoteControlled(memberId) {
    const entry = this.remotePresence[memberId];
    return Boolean(entry && entry.clientId !== this.clientId && Date.now() - entry.ts < 20000);
  }

  getOnlineCount() {
    let count = this.myMemberId ? 1 : 0;
    Object.values(this.remotePresence).forEach((p) => {
      if (p && p.clientId !== this.clientId && Date.now() - p.ts < 20000) {
        count += 1;
      }
    });
    return count;
  }

  pruneStalePresence() {
    const now = Date.now();
    let changed = false;
    Object.keys(this.remotePresence).forEach((memberId) => {
      if (now - this.remotePresence[memberId].ts > 20000) {
        delete this.remotePresence[memberId];
        changed = true;
      }
    });
    if (changed && this.cb.onPresenceUpdate) {
      this.cb.onPresenceUpdate(this.remotePresence);
    }
  }

  // --- LOCAL BROADCAST CHANNEL MODE ---
  startLocalChannel() {
    this.connected = true;
    this.cb.onConnectionChange?.({
      mode: "local",
      connected: true,
      label: "Local Sync (Mở 2 tab để test)"
    });

    if (typeof BroadcastChannel === "undefined") return;
    this.channel = new BroadcastChannel(`ipl_3d_room_${this.roomId}`);
    this.channel.onmessage = (e) => {
      const msg = e.data;
      if (!msg || msg.clientId === this.clientId) return;

      if (msg.type === "pose") {
        this.remotePresence[msg.memberId] = { ...msg.pose, clientId: msg.clientId, ts: Date.now() };
        this.cb.onPresenceUpdate?.(this.remotePresence);
      } else if (msg.type === "leave") {
        if (this.remotePresence[msg.memberId]?.clientId === msg.clientId) {
          delete this.remotePresence[msg.memberId];
          this.cb.onPresenceUpdate?.(this.remotePresence);
        }
      } else if (msg.type === "event") {
        this.cb.onRemoteEvent?.(msg.payload);
      } else if (msg.type === "memberData") {
        this.cb.onRemoteMemberData?.(msg.memberId, msg.data);
      }
    };
  }

  // --- CLOUD FIREBASE REALTIME DATABASE SSE MODE ---
  startCloudStream() {
    this.connected = false;
    this.cb.onConnectionChange?.({
      mode: "cloud",
      connected: false,
      label: "Đang kết nối Cloud..."
    });

    const streamUrl = `${this.dbUrl}/rooms/${this.roomId}.json`;
    try {
      const es = new EventSource(streamUrl);
      this.eventSource = es;

      es.addEventListener("open", () => {
        this.connected = true;
        this.cb.onConnectionChange?.({
          mode: "cloud",
          connected: true,
          label: `Cloud Live • ${this.roomId}`
        });
      });

      es.addEventListener("put", (evt) => {
        try {
          const { path, data } = JSON.parse(evt.data);
          this.applyCloudSnapshot(path, data);
        } catch {
          // Ignore malformed chunk
        }
      });

      es.addEventListener("patch", (evt) => {
        try {
          const { path, data } = JSON.parse(evt.data);
          this.applyCloudSnapshot(path, data, true);
        } catch {
          // Ignore malformed chunk
        }
      });

      es.onerror = () => {
        this.connected = false;
        this.cb.onConnectionChange?.({
          mode: "cloud",
          connected: false,
          label: "Cloud mất kết nối — kiểm tra URL/Rules"
        });
      };
    } catch {
      this.cb.onConnectionChange?.({
        mode: "cloud",
        connected: false,
        label: "Lỗi kết nối Cloud"
      });
    }
  }

  applyCloudSnapshot(path, data, isPatch = false) {
    if (path === "/") {
      if (!data) return;
      if (data.presence) {
        this.mergeCloudPresence(data.presence);
      }
      if (data.members) {
        Object.entries(data.members).forEach(([id, mData]) => {
          this.cb.onRemoteMemberData?.(id, mData);
        });
      }
      if (data.lastEvent && data.lastEvent.id) {
        this.seenEvents.add(data.lastEvent.id);
      }
      return;
    }

    if (path.startsWith("/presence")) {
      const parts = path.split("/").filter(Boolean);
      if (parts.length === 1 && data) {
        this.mergeCloudPresence(data);
      } else if (parts.length === 2) {
        const memberId = parts[1];
        if (!data) {
          delete this.remotePresence[memberId];
        } else if (data.clientId !== this.clientId) {
          this.remotePresence[memberId] = {
            ...(isPatch ? this.remotePresence[memberId] : {}),
            ...data,
            ts: Date.now()
          };
        }
        this.cb.onPresenceUpdate?.(this.remotePresence);
      }
      return;
    }

    if (path.startsWith("/members/")) {
      const memberId = path.split("/").filter(Boolean)[1];
      if (memberId && data) {
        this.cb.onRemoteMemberData?.(memberId, data);
      }
      return;
    }

    if (path === "/lastEvent" && data && data.id) {
      if (data.clientId === this.clientId || this.seenEvents.has(data.id)) return;
      this.seenEvents.add(data.id);
      this.cb.onRemoteEvent?.(data);
    }
  }

  mergeCloudPresence(presenceObj) {
    const now = Date.now();
    Object.entries(presenceObj).forEach(([memberId, p]) => {
      if (!p || p.clientId === this.clientId) return;
      if (p.updatedAt && now - p.updatedAt > 25000) return;
      this.remotePresence[memberId] = { ...p, ts: now };
    });
    this.cb.onPresenceUpdate?.(this.remotePresence);
  }

  // --- PUBLISHERS ---
  publishPose(pose, force = false) {
    if (!this.myMemberId) return;
    const now = Date.now();
    if (!force && now - this.lastPosPush < 110) return;
    this.lastPosPush = now;
    const extra = (this.cb.getMyExtras && this.cb.getMyExtras()) || {};

    const payload = {
      clientId: this.clientId,
      x: Number(pose.x.toFixed(2)),
      z: Number(pose.z.toFixed(2)),
      rotY: Number(pose.rotY.toFixed(2)),
      seated: Boolean(pose.seated),
      moving: Boolean(pose.moving),
      anim: String(extra.anim || ""),
      held: String(extra.held || ""),
      floor: Number(extra.floor) || 4,
      updatedAt: now
    };

    if (this.mode === "local" && this.channel) {
      this.channel.postMessage({
        type: "pose",
        clientId: this.clientId,
        memberId: this.myMemberId,
        pose: payload
      });
    } else if (this.mode === "cloud" && this.dbUrl) {
      fetch(`${this.dbUrl}/rooms/${this.roomId}/presence/${this.myMemberId}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(() => {});
    }
  }

  publishEvent(eventPayload) {
    const full = {
      ...eventPayload,
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      clientId: this.clientId,
      ts: Date.now()
    };
    this.seenEvents.add(full.id);

    if (this.mode === "local" && this.channel) {
      this.channel.postMessage({
        type: "event",
        clientId: this.clientId,
        payload: full
      });
    } else if (this.mode === "cloud" && this.dbUrl) {
      fetch(`${this.dbUrl}/rooms/${this.roomId}/lastEvent.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(full)
      }).catch(() => {});
    }
  }

  publishMemberData(memberId, data) {
    const payload = {
      status: data.status,
      statusMessage: data.statusMessage,
      tasks: data.tasks,
      updatedAt: Date.now()
    };

    if (this.mode === "local" && this.channel) {
      this.channel.postMessage({
        type: "memberData",
        clientId: this.clientId,
        memberId,
        data: payload
      });
    } else if (this.mode === "cloud" && this.dbUrl) {
      fetch(`${this.dbUrl}/rooms/${this.roomId}/members/${memberId}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(() => {});
    }
  }
}
