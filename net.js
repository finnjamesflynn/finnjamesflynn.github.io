// =========================================================
// src/net.js — Online PeerJS (WebRTC) + Local Tabs Transport
// =========================================================
window.RG = window.RG || {};

RG.net = (function () {
  const ROOM_PREFIX = "prg-brit-";
  const CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // No ambiguous 0/O/1/I/L
  const CDN_URLS = [
    "https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js",
    "https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js",
  ];
  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ];

  let active = false;
  let isHostFlag = false;
  let transport = "online"; // "online" | "local"
  let roomCode = "";
  let myId = "";
  let hostPeerId = "";

  // PeerJS runtime
  let peer = null;
  let hostConn = null;        // guest -> host DataConnection
  const guestConns = {};      // host: peerId -> DataConnection

  // BroadcastChannel fallback / local tab testing
  let bc = null;
  let bcHeartbeat = null;
  const bcPeers = new Set();

  // Simple event bus
  const listeners = {};
  function emit(ev, data) {
    (listeners[ev] || []).forEach((fn) => {
      try { fn(data); } catch (err) { console.error("RG.net listener error:", ev, err); }
    });
  }

  function genCode(len) {
    let out = "";
    for (let i = 0; i < (len || 5); i++) {
      out += CHARS[Math.floor(Math.random() * CHARS.length)];
    }
    return out;
  }

  function cleanCode(raw) {
    return String(raw || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 8);
  }

  function randId() {
    return "p_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  // Lazy-load PeerJS from CDN only when user chooses Online Multiplayer
  function loadPeerJS() {
    if (window.Peer) return Promise.resolve(window.Peer);
    return new Promise((resolve, reject) => {
      let idx = 0;
      const tryNext = () => {
        if (idx >= CDN_URLS.length) {
          reject(new Error("Could not load PeerJS online library. Check your internet connection or try 'Same-Browser Tabs' mode."));
          return;
        }
        const s = document.createElement("script");
        s.src = CDN_URLS[idx++];
        s.async = true;
        s.onload = () => {
          if (window.Peer) resolve(window.Peer);
          else tryNext();
        };
        s.onerror = () => tryNext();
        document.head.appendChild(s);
      };
      tryNext();
    });
  }

  function teardown() {
    if (bcHeartbeat) {
      clearInterval(bcHeartbeat);
      bcHeartbeat = null;
    }
    if (bc) {
      try {
        if (active) bc.postMessage({ _sys: "bye", from: myId, room: roomCode });
        bc.close();
      } catch (_) {}
      bc = null;
    }
    bcPeers.clear();
    Object.keys(guestConns).forEach((k) => {
      try { guestConns[k].close(); } catch (_) {}
      delete guestConns[k];
    });
    if (hostConn) {
      try { hostConn.close(); } catch (_) {}
      hostConn = null;
    }
    if (peer) {
      try { peer.destroy(); } catch (_) {}
      peer = null;
    }
    active = false;
    isHostFlag = false;
    roomCode = "";
    hostPeerId = "";
  }

  function friendlyPeerError(err) {
    const t = err && err.type ? err.type : "";
    if (t === "unavailable-id") return "That room code is already in use. Click Host again for a fresh code.";
    if (t === "peer-unavailable") return "Room code not found! Double-check the code with the host and make sure they are still in the lobby.";
    if (t === "network" || t === "server-error") return "Lost connection to the online signaling server. Check your internet connection.";
    if (t === "browser-incompatible") return "This browser does not support WebRTC online multiplayer.";
    return (err && err.message) ? err.message : "Online connection failed.";
  }

  // -------------------- HOST ROOM --------------------
  async function host(codeOpt, profile, mode) {
    teardown();
    transport = mode === "local" ? "local" : "online";
    roomCode = cleanCode(codeOpt) || genCode(5);
    isHostFlag = true;

    if (transport === "local") {
      if (typeof BroadcastChannel === "undefined") {
        emit("error", "BroadcastChannel is not supported in this browser.");
        return false;
      }
      myId = ROOM_PREFIX + roomCode + "-host";
      hostPeerId = myId;
      bc = new BroadcastChannel("penguin_roulette_mp_v1");
      active = true;
      bc.onmessage = (e) => {
        const pkt = e.data;
        if (!pkt || pkt.room !== roomCode || pkt.from === myId) return;
        if (pkt.to && pkt.to !== myId) return;
        if (pkt._sys === "hello") {
          bcPeers.add(pkt.from);
          emit("peer_join", { id: pkt.from, profile: pkt.profile });
        } else if (pkt._sys === "bye") {
          if (bcPeers.delete(pkt.from)) emit("peer_leave", { id: pkt.from });
        } else if (pkt._sys === "msg") {
          emit("message", { from: pkt.from, data: pkt.data });
        }
      };
      emit("status", { state: "open", roomCode, transport, isHost: true, myId });
      return true;
    }

    // Online PeerJS WebRTC Host
    emit("status", { state: "connecting", text: "Creating online room..." });
    let PeerCtor;
    try {
      PeerCtor = await loadPeerJS();
    } catch (err) {
      emit("error", err.message);
      return false;
    }

    return new Promise((resolve) => {
      const targetId = ROOM_PREFIX + roomCode;
      let settled = false;
      try {
        peer = new PeerCtor(targetId, {
          config: { iceServers: ICE_SERVERS },
          debug: 0,
        });
      } catch (err) {
        emit("error", friendlyPeerError(err));
        resolve(false);
        return;
      }

      peer.on("open", (id) => {
        if (settled) return;
        settled = true;
        myId = id;
        hostPeerId = id;
        active = true;
        emit("status", { state: "open", roomCode, transport: "online", isHost: true, myId });
        resolve(true);
      });

      peer.on("connection", (conn) => {
        if (Object.keys(guestConns).length >= 3) {
          conn.on("open", () => {
            conn.send({ t: "ROOM_FULL" });
            setTimeout(() => conn.close(), 150);
          });
          return;
        }
        conn.on("open", () => {
          guestConns[conn.peer] = conn;
        });
        conn.on("data", (data) => {
          if (!data || typeof data !== "object") return;
          if (data.t === "JOIN_HELLO") {
            emit("peer_join", { id: conn.peer, profile: data.profile || {} });
          } else {
            emit("message", { from: conn.peer, data });
          }
        });
        const onDrop = () => {
          if (guestConns[conn.peer]) {
            delete guestConns[conn.peer];
            emit("peer_leave", { id: conn.peer });
          }
        };
        conn.on("close", onDrop);
        conn.on("error", onDrop);
      });

      peer.on("error", (err) => {
        if (!settled) {
          settled = true;
          teardown();
          emit("error", friendlyPeerError(err));
          resolve(false);
        } else {
          emit("error", friendlyPeerError(err));
        }
      });

      peer.on("disconnected", () => {
        if (peer && !peer.destroyed) {
          try { peer.reconnect(); } catch (_) {}
        }
      });
    });
  }

  // -------------------- JOIN ROOM --------------------
  async function join(codeInput, profile, mode) {
    teardown();
    const code = cleanCode(codeInput);
    if (code.length < 3) {
      emit("error", "Please enter the room code shared by your friend!");
      return false;
    }
    transport = mode === "local" ? "local" : "online";
    roomCode = code;
    isHostFlag = false;
    hostPeerId = ROOM_PREFIX + roomCode;

    if (transport === "local") {
      if (typeof BroadcastChannel === "undefined") {
        emit("error", "BroadcastChannel is not supported in this browser.");
        return false;
      }
      myId = randId();
      bc = new BroadcastChannel("penguin_roulette_mp_v1");
      active = true;
      bc.onmessage = (e) => {
        const pkt = e.data;
        if (!pkt || pkt.room !== roomCode || pkt.from === myId) return;
        if (pkt.to && pkt.to !== myId) return;
        if (pkt._sys === "bye" && pkt.from === hostPeerId) {
          emit("peer_leave", { id: hostPeerId, isHost: true });
        } else if (pkt._sys === "msg") {
          emit("message", { from: pkt.from, data: pkt.data });
        }
      };
      bc.postMessage({ _sys: "hello", room: roomCode, from: myId, to: hostPeerId, profile });
      emit("status", { state: "connected", roomCode, transport: "local", isHost: false, myId });
      return true;
    }

    // Online PeerJS WebRTC Guest
    emit("status", { state: "connecting", text: `Joining room ${roomCode}...` });
    let PeerCtor;
    try {
      PeerCtor = await loadPeerJS();
    } catch (err) {
      emit("error", err.message);
      return false;
    }

    return new Promise((resolve) => {
      let settled = false;
      try {
        peer = new PeerCtor({
          config: { iceServers: ICE_SERVERS },
          debug: 0,
        });
      } catch (err) {
        emit("error", friendlyPeerError(err));
        resolve(false);
        return;
      }

      const failTimer = setTimeout(() => {
        if (!settled) {
          settled = true;
          teardown();
          emit("error", "Timed out connecting to host. Check the room code and firewall/network.");
          resolve(false);
        }
      }, 14000);

      peer.on("open", (id) => {
        myId = id;
        const conn = peer.connect(hostPeerId, { reliable: true, serialization: "json" });
        hostConn = conn;

        conn.on("open", () => {
          if (settled) return;
          settled = true;
          clearTimeout(failTimer);
          active = true;
          conn.send({ t: "JOIN_HELLO", profile: profile || {} });
          emit("status", { state: "connected", roomCode, transport: "online", isHost: false, myId });
          resolve(true);
        });

        conn.on("data", (data) => {
          if (!data || typeof data !== "object") return;
          if (data.t === "ROOM_FULL") {
            clearTimeout(failTimer);
            teardown();
            emit("error", "That room is already full (max 4 players)!");
            resolve(false);
            return;
          }
          emit("message", { from: hostPeerId, data });
        });

        const onDrop = () => {
          if (active) {
            emit("peer_leave", { id: hostPeerId, isHost: true });
          }
        };
        conn.on("close", onDrop);
        conn.on("error", () => {
          if (!settled) {
            settled = true;
            clearTimeout(failTimer);
            teardown();
            emit("error", "Could not reach the host. Double-check the room code.");
            resolve(false);
          }
        });
      });

      peer.on("error", (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(failTimer);
          teardown();
          emit("error", friendlyPeerError(err));
          resolve(false);
        }
      });
    });
  }

  function sendTo(peerId, data) {
    if (!active) return;
    if (transport === "local") {
      if (bc) bc.postMessage({ _sys: "msg", room: roomCode, from: myId, to: peerId, data });
    } else if (isHostFlag) {
      const c = guestConns[peerId];
      if (c && c.open) {
        try { c.send(data); } catch (_) {}
      }
    } else if (hostConn && hostConn.open && peerId === hostPeerId) {
      try { hostConn.send(data); } catch (_) {}
    }
  }

  function sendToHost(data) {
    if (!active || isHostFlag) return;
    sendTo(hostPeerId, data);
  }

  function broadcast(data) {
    if (!active || !isHostFlag) return;
    if (transport === "local") {
      if (bc) bc.postMessage({ _sys: "msg", room: roomCode, from: myId, data });
    } else {
      Object.values(guestConns).forEach((c) => {
        if (c && c.open) {
          try { c.send(data); } catch (_) {}
        }
      });
    }
  }

  function getInviteUrl() {
    if (!roomCode) return "";
    try {
      const u = new URL(window.location.href);
      u.searchParams.set("room", roomCode);
      return u.toString();
    } catch (_) {
      return `?room=${roomCode}`;
    }
  }

  function getUrlRoomCode() {
    try {
      const u = new URL(window.location.href);
      return cleanCode(u.searchParams.get("room") || "");
    } catch (_) {
      return "";
    }
  }

  return {
    host,
    join,
    leave: teardown,
    sendTo,
    sendToHost,
    broadcast,
    genCode,
    cleanCode,
    getInviteUrl,
    getUrlRoomCode,
    on(ev, fn) {
      if (!listeners[ev]) listeners[ev] = [];
      listeners[ev].push(fn);
    },
    isActive: () => active,
    isHost: () => active && isHostFlag,
    getRoomCode: () => roomCode,
    getMyId: () => myId,
    getTransport: () => transport,
  };
})();
