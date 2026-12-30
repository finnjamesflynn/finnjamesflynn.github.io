// =========================================================
// src/game.js — Main State Machine, Roulette Roguelike Loop,
//               Anime Gnome Triggers, UK Map & UI Wiring
// =========================================================
window.RG = window.RG || {};

(function () {
  const SAVE_KEY = "penguin_roulette_album_v1";
  const INK = "#231932";

  // DOM Elements
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const mapCanvas = document.getElementById("map-canvas");
  const mapCtx = mapCanvas.getContext("2d");
  const endCanvas = document.getElementById("end-canvas");

  const hud = document.getElementById("hud");
  const betDock = document.getElementById("bet-dock");
  const eventBanner = document.getElementById("event-banner");
  const gnomeTooltip = document.getElementById("gnome-tooltip");
  const mapNodeTooltip = document.getElementById("map-node-tooltip");

  const overlayTitle = document.getElementById("overlay-title");
  const overlayMap = document.getElementById("overlay-map");
  const overlayDraft = document.getElementById("overlay-draft");
  const overlayAlbum = document.getElementById("overlay-album");
  const overlayRules = document.getElementById("overlay-rules");
  const overlayEnd = document.getElementById("overlay-end");
  const overlayLobby = document.getElementById("overlay-lobby");

  const mpRoster = document.getElementById("mp-roster");
  const mpPlayersList = document.getElementById("mp-players-list");
  const btnRoomPill = document.getElementById("btn-room-pill");
  const lobbySetup = document.getElementById("lobby-setup");
  const lobbyRoom = document.getElementById("lobby-room");
  const lobbyStatus = document.getElementById("lobby-status");
  const draftMpStatus = document.getElementById("draft-mp-status");

  const btnSpin = document.getElementById("btn-spin");
  const btnSpinLabel = document.getElementById("btn-spin-label");
  const btnSpinSub = document.getElementById("btn-spin-sub");
  const spinMeter = document.getElementById("spin-meter");

  // Persistent Anime Gnome Album
  function loadAlbum() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return new Set(arr);
      }
    } catch (_) {}
    return new Set(["mochi"]);
  }

  function saveAlbum(set) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(Array.from(set)));
    } catch (_) {}
  }

  // Main Game State
  const state = {
    mode: "TITLE", // TITLE | PLAYING | SPINNING | RESOLVING | DRAFT | VICTORY | GAMEOVER
    mapOpen: false,
    time: 0,
    dpr: 1,
    cw: 1280,
    ch: 720,

    wheel: RG.wheel.createWheel(),

    // Progression
    album: loadAlbum(),
    currentStageId: "cornwall",
    clearedIds: new Set(),
    selectableIds: new Set(),
    stagesClearedCount: 0,
    quota: 0,
    targetQuota: 110,
    spinsLeft: 5,
    totalSpinsTaken: 0,
    bestSpin: 0,
    hearts: 3,
    maxHearts: 3,
    coins: 0,
    baseWager: 25,

    // Roguelike Build
    gnomes: ["mochi"], // Collected active gnome IDs in current run
    gnomeCheers: {},   // { gnomeId: 0..1 animation bounce }
    gnomePositions: [], // Computed screen positions for hover tooltip
    pocketStickers: {}, // { pocketIdx: stickerId }
    flamedPockets: new Set(),
    gwynShieldReady: false,

    // Bets for current spin
    bets: {
      red: 0, plum: 0, even: 0, odd: 0, low: 0, high: 0, star: 0,
    },
    directBets: {}, // { pocketIdx: count }

    // Input & Launch Charging
    charging: false,
    chargeVal: 0,
    chargeDir: 1,
    mouseX: 0,
    mouseY: 0,
    hoveredGnomeId: null,
    mapNodes: [],
    mapHoveredId: null,
    miniMapRect: { x: 16, y: 16, w: 146, h: 160 },
    dragonPos: { x: 0, y: 0, scale: 1 },
    dragonBreath: 0,
    dragonHurt: 0,

    // Draft Selection
    draftGnomeChoices: [],
    draftStickerChoices: [],
    selectedDraftGnome: null,
    selectedDraftSticker: null,

    // Banner Timer
    bannerTimer: 0,
    resolveTimers: [],

    // Multiplayer State (Online PeerJS WebRTC or Local Tabs)
    mp: {
      active: false,
      isHost: false,
      transport: "online", // "online" | "local"
      gameMode: "coop",    // "coop" | "versus"
      myName: "Pebble",
      mySkin: "navy",
      myReady: false,
      roomCode: "",
      players: [], // { id, name, skin, isHost, ready, score, coins, bets, directBets, gnomes, draftDone, draftGnome }
      activeSpinnerId: null,
      hostSyncAccum: 0,
      draftStickerVotes: {},
    },
  };

  const STARTER_GNOMES = ["mochi", "pip", "bramwell", "kirako"];
  const SKIN_ORDER = ["navy", "berry", "mint", "gold"];

  function isMP() {
    return state.mp.active && RG.net.isActive();
  }

  function isMPHost() {
    return isMP() && state.mp.isHost;
  }

  function isMPGuest() {
    return isMP() && !state.mp.isHost;
  }

  function myPlayer() {
    const myId = RG.net.getMyId();
    return state.mp.players.find((p) => p.id === myId) || null;
  }

  function activeSpinner() {
    return state.mp.players.find((p) => p.id === state.mp.activeSpinnerId) || null;
  }

  function isMyTurnToSpin() {
    if (!isMP()) return true;
    return state.mp.activeSpinnerId === RG.net.getMyId();
  }

  function activeBallSkin() {
    if (!isMP()) return state.mp.mySkin || "navy";
    const sp = activeSpinner();
    return sp ? sp.skin : "navy";
  }

  function emptyBetsObj() {
    return { red: 0, plum: 0, even: 0, odd: 0, low: 0, high: 0, star: 0 };
  }

  function currentStage() {
    return RG.DATA.STAGE_BY_ID[state.currentStageId];
  }

  function hasGnome(id) {
    return state.gnomes.includes(id);
  }

  function maxTokens() {
    return 3 + (hasGnome("crumble") ? 1 : 0);
  }

  function usedTokens() {
    let sum = 0;
    Object.values(state.bets).forEach((v) => (sum += v));
    Object.values(state.directBets).forEach((v) => (sum += v));
    return sum;
  }

  function clearBets() {
    Object.keys(state.bets).forEach((k) => (state.bets[k] = 0));
    state.directBets = {};
    syncMyBetsOut();
    syncBetUI();
  }

  function syncMyBetsOut() {
    if (!isMP()) return;
    const me = myPlayer();
    if (me) {
      me.bets = Object.assign({}, state.bets);
      me.directBets = Object.assign({}, state.directBets);
    }
    if (isMPHost()) {
      RG.net.broadcast({
        t: "BETS_SYNC",
        players: state.mp.players.map((p) => ({ id: p.id, bets: p.bets, directBets: p.directBets })),
      });
    } else {
      RG.net.sendToHost({
        t: "BET_UPDATE",
        bets: state.bets,
        directBets: state.directBets,
      });
    }
  }

  function showBanner(msg, kind, dur) {
    eventBanner.textContent = msg;
    eventBanner.className = "";
    if (kind === "danger") eventBanner.classList.add("banner-danger");
    if (kind === "magic") eventBanner.classList.add("banner-magic");
    if (kind === "win") eventBanner.classList.add("banner-win");
    eventBanner.classList.remove("hidden");
    state.bannerTimer = dur || 2.2;
  }

  function scheduleTask(ms, fn) {
    const id = setTimeout(fn, ms);
    state.resolveTimers.push(id);
  }

  function cancelResolveTimers() {
    state.resolveTimers.forEach((id) => clearTimeout(id));
    state.resolveTimers = [];
  }

  // ==================== RESIZE ====================
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    state.dpr = dpr;
    state.cw = Math.max(320, rect.width);
    state.ch = Math.max(320, rect.height);
    canvas.width = Math.floor(state.cw * dpr);
    canvas.height = Math.floor(state.ch * dpr);

    // Wheel layout cleanly centered above #bet-dock
    const dockReserve = state.mode === "TITLE" ? 28 : (state.cw < 900 ? 156 : 122);
    const availH = Math.max(240, state.ch - dockReserve);
    const R = Math.max(125, Math.min(state.cw * 0.285, availH * 0.435, 245));
    const cx = state.cw * 0.50;
    const cy = availH * 0.505;
    RG.wheel.layout(state.wheel, cx, cy, R);

    // Dragon perched dramatically on the top-right edge of the roulette wheel!
    const dScale = Math.max(0.68, Math.min(1.18, R / 210));
    state.dragonPos = {
      x: Math.min(state.cw - 88 * dScale, cx + R * 1.18),
      y: Math.max(76 * dScale, cy - R * 0.58),
      scale: dScale,
    };

    // Mini UK Map medallion on the top-left table corner!
    const mw = Math.max(114, Math.min(176, state.cw * 0.145));
    const mh = mw * 1.14;
    state.miniMapRect = { x: 18, y: 18, w: mw, h: mh };

    // Resize UK map overlay canvas when open
    if (state.mapOpen) {
      const mRect = mapCanvas.parentElement.getBoundingClientRect();
      mapCanvas.width = Math.floor(Math.max(200, mRect.width) * dpr);
      mapCanvas.height = Math.floor(Math.max(200, mRect.height) * dpr);
    }
  }

  window.addEventListener("resize", resizeCanvas);

  // ==================== NEW RUN / STAGE SETUP ====================
  function startNewRun() {
    if (isMP()) {
      if (isMPHost()) hostStartMPRun();
      else showBanner("Waiting for the Host to start the next expedition!", "", 2.0);
      return;
    }
    RG.audio.unlock();
    RG.audio.mapSelect();
    cancelResolveTimers();

    state.clearedIds = new Set();
    state.selectableIds = new Set();
    state.stagesClearedCount = 0;
    state.totalSpinsTaken = 0;
    state.bestSpin = 0;
    state.hearts = 3;
    state.maxHearts = 3;
    state.coins = 0;
    state.baseWager = 25;
    state.gnomes = ["mochi"];
    state.album.add("mochi");
    saveAlbum(state.album);
    state.gnomeCheers = { mochi: 1 };
    state.pocketStickers = { 0: "magnet", 8: "magnet" }; // Friendly golden sparkles on 0 & ★!
    state.flamedPockets = new Set();

    overlayTitle.classList.add("hidden");
    overlayEnd.classList.add("hidden");
    overlayDraft.classList.add("hidden");
    overlayMap.classList.add("hidden");
    mpRoster.classList.add("hidden");
    btnRoomPill.classList.add("hidden");
    state.mapOpen = false;
    hud.classList.remove("hidden");
    betDock.classList.remove("hidden");

    enterStage("cornwall");
  }

  function enterStage(stageId, mpOpts) {
    cancelResolveTimers();
    state.currentStageId = stageId;
    const st = currentStage();
    const nPlayers = isMP() ? state.mp.players.length : 1;
    state.quota = 0;
    if (mpOpts && typeof mpOpts.targetQuota === "number") {
      state.targetQuota = mpOpts.targetQuota;
      state.spinsLeft = mpOpts.spinsLeft;
    } else if (isMP() && state.mp.gameMode === "coop") {
      state.targetQuota = Math.round(st.quota * (1 + 0.5 * (nPlayers - 1)));
      state.spinsLeft = st.spins + (nPlayers >= 3 ? 1 : 0);
    } else {
      state.targetQuota = st.quota;
      state.spinsLeft = st.spins;
    }
    state.gwynShieldReady = hasGnome("gwyn");
    state.flamedPockets = new Set();
    state.mode = "PLAYING";
    state.charging = false;
    state.chargeVal = 0;
    state.wheel.ball.active = false;
    state.wheel.ball.spinning = false;
    state.wheel.ball.happy = true;
    state.wheel.ball.hurt = false;
    state.wheel.ball.trail = [];
    if (isMP()) {
      state.mp.players.forEach((p) => {
        p.bets = emptyBetsObj();
        p.directBets = {};
        p.draftDone = false;
        p.draftGnome = null;
      });
    }
    clearBets();
    resizeCanvas();
    syncHUD();
    syncBetUI();
    syncMPRosterUI();

    // Ignite initial dragon flames for this stop! (Guest waits for host FLAME_SET!)
    if (isMPGuest()) {
      showBanner(`${st.name}! Place your bets!`, "win", 2.4);
      return;
    }
    if (st.dragonFlames > 0) {
      scheduleTask(350, () => {
        if (state.mode === "PLAYING") igniteDragonFlames(st.dragonFlames);
      });
    } else {
      showBanner(`${st.name}! Place bets & hold SPIN!`, "win", 2.8);
    }
  }

  function igniteDragonFlames(count) {
    state.flamedPockets = new Set();
    if (count <= 0) return;

    // Pick random non-star, non-frost pockets for flame breath!
    const candidates = [];
    for (let i = 0; i < RG.DATA.POCKETS.length; i++) {
      const p = RG.DATA.POCKETS[i];
      if (p.color === "star") continue;
      if (state.pocketStickers[i] === "frost") continue;
      candidates.push(i);
    }
    // Shuffle
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    let picks = candidates.slice(0, Math.min(count, candidates.length));
    // Finn-kun douses 1 flame every spin!
    let finnSaved = false;
    if (hasGnome("finn") && picks.length > 0) {
      picks.pop();
      finnSaved = true;
      state.gnomeCheers.finn = 1.0;
    }

    state.dragonBreath = 1.0;
    if (picks.length > 0) {
      RG.audio.dragonRoar();
      picks.forEach((pIdx) => {
        state.flamedPockets.add(pIdx);
        RG.wheel.addFlameBeam(
          state.wheel,
          state.dragonPos.x - 36 * state.dragonPos.scale,
          state.dragonPos.y - 10 * state.dragonPos.scale,
          pIdx
        );
      });
      const msg = finnSaved
        ? `Ignis breathes flames! (Finn-kun doused 1!)`
        : `Ignis scorched ${picks.length} pocket${picks.length > 1 ? "s" : ""}! Dodge with FLAP!`;
      showBanner(msg, "danger", 2.4);
      if (isMPHost()) {
        RG.net.broadcast({ t: "FLAME_SET", pockets: picks, finnSaved, msg });
      }
    } else if (finnSaved) {
      RG.audio.gnomeTrigger(2);
      showBanner("Finn-kun doused Ignis's flame! Safe spin!", "magic", 2.2);
      if (isMPHost()) {
        RG.net.broadcast({ t: "FLAME_SET", pockets: [], finnSaved: true, msg: "Finn-kun doused Ignis's flame! Safe spin!" });
      }
    }
  }

  // ==================== BETTING ====================
  function addOutsideBet(key) {
    if (state.mode !== "PLAYING") return;
    RG.audio.unlock();
    if (usedTokens() < maxTokens()) {
      state.bets[key] = (state.bets[key] || 0) + 1;
      RG.audio.chipPlace();
    } else if ((state.bets[key] || 0) > 0) {
      state.bets[key] = 0;
      RG.audio.chipRemove();
    } else {
      showBanner("All bet tokens placed! Right-click or Clear to move.", "", 1.5);
    }
    syncMyBetsOut();
    syncBetUI();
  }

  function removeOutsideBet(key) {
    if (state.mode !== "PLAYING") return;
    if ((state.bets[key] || 0) > 0) {
      state.bets[key]--;
      RG.audio.chipRemove();
      syncMyBetsOut();
      syncBetUI();
    }
  }

  function addDirectPocketBet(pIdx) {
    if (state.mode !== "PLAYING") return;
    RG.audio.unlock();
    if (usedTokens() < maxTokens()) {
      state.directBets[pIdx] = (state.directBets[pIdx] || 0) + 1;
      const pos = RG.wheel.pocketWorldPos(state.wheel, pIdx, 0.62);
      RG.wheel.addBurst(state.wheel, pos.x, pos.y, "#ffe46e", 6, 75);
      RG.audio.chipPlace();
    } else if ((state.directBets[pIdx] || 0) > 0) {
      state.directBets[pIdx]--;
      RG.audio.chipRemove();
    }
    syncMyBetsOut();
    syncBetUI();
  }

  function autoFillBets() {
    if (state.mode !== "PLAYING") return;
    const pool = ["red", "plum", "even", "odd", "low", "high"];
    let placed = false;
    while (usedTokens() < maxTokens()) {
      const k = pool[Math.floor(Math.random() * pool.length)];
      state.bets[k] = (state.bets[k] || 0) + 1;
      placed = true;
    }
    if (placed) RG.audio.chipPlace();
    syncMyBetsOut();
    syncBetUI();
  }

  // ==================== SPIN / LAUNCH / FLAP ====================
  function beginCharge() {
    if (state.mode !== "PLAYING" || state.mapOpen || !overlayDraft.classList.contains("hidden") || !overlayAlbum.classList.contains("hidden") || !overlayRules.classList.contains("hidden") || !overlayLobby.classList.contains("hidden")) {
      return;
    }
    if (isMP() && !isMyTurnToSpin()) {
      const sp = activeSpinner();
      showBanner(`It's ${sp ? sp.name : "your friend"}'s turn to spin!`, "", 1.4);
      return;
    }
    RG.audio.unlock();
    if (state.spinsLeft <= 0) return;
    if (usedTokens() === 0) {
      autoFillBets();
      showBanner("Auto-bet placed! Release to launch Pebble!", "", 1.4);
    }
    state.charging = true;
    state.chargeVal = 0.28;
    state.chargeDir = 1;
    btnSpin.classList.add("charging");
  }

  function releaseCharge() {
    if (!state.charging) return;
    state.charging = false;
    btnSpin.classList.remove("charging");
    spinMeter.style.width = "0%";
    const launchPower = Math.max(0.50, state.chargeVal);
    state.chargeVal = 0;

    if (state.mode !== "PLAYING" || state.spinsLeft <= 0) return;
    if (isMPGuest()) {
      // Ask host to authoritatively launch!
      RG.net.sendToHost({ t: "SPIN_LAUNCH", power: launchPower });
      state.mode = "SPINNING";
      syncBetUI();
      return;
    }
    executeAuthoritativeLaunch(launchPower);
  }

  function executeAuthoritativeLaunch(launchPower) {
    const seedAngle = -Math.PI * 0.78 + (Math.random() - 0.5) * 0.14;
    state.spinsLeft--;
    state.totalSpinsTaken++;
    state.mode = "SPINNING";
    RG.wheel.launch(state.wheel, launchPower, seedAngle);
    if (isMPHost()) {
      RG.net.broadcast({
        t: "SPIN_STARTED",
        power: launchPower,
        seedAngle,
        spinsLeft: state.spinsLeft,
        spinnerId: state.mp.activeSpinnerId,
      });
    }
    syncHUD();
    syncBetUI();
  }

  function tryFlap() {
    if (state.mode !== "SPINNING") return false;
    if (isMP() && !isMyTurnToSpin()) return false;
    if (isMPGuest()) {
      if (state.wheel.ball.flapCharges > 0) {
        state.wheel.ball.flapCharges--;
        RG.net.sendToHost({ t: "SPIN_FLAP" });
        syncBetUI();
        return true;
      }
      return false;
    }
    const extra = hasGnome("aoimi");
    const did = RG.wheel.flap(state.wheel, extra);
    if (did && extra) state.gnomeCheers.aoimi = 1.0;
    if (did && isMPHost()) {
      RG.net.broadcast({ t: "FLAP_FX", extra });
    }
    syncBetUI();
    return did;
  }

  // ==================== RESOLUTION SEQUENCE ====================
  function evalPlayerBets(pBets, pDirect, pocket, wager) {
    let chips = 0;
    let wins = 0;
    const db = pDirect || {};
    const b = pBets || {};
    if ((db[pocket.index] || 0) > 0) {
      chips += db[pocket.index] * wager * 8;
      wins += db[pocket.index];
    }
    if (pocket.color === "red" && b.red > 0) { chips += b.red * wager * 2; wins += b.red; }
    if (pocket.color === "plum" && b.plum > 0) { chips += b.plum * wager * 2; wins += b.plum; }
    if (pocket.num >= 1 && pocket.num <= 14) {
      if (pocket.num % 2 === 0 && b.even > 0) { chips += b.even * wager * 2; wins += b.even; }
      if (pocket.num % 2 === 1 && b.odd > 0) { chips += b.odd * wager * 2; wins += b.odd; }
      if (pocket.num <= 7 && b.low > 0) { chips += b.low * wager * 2; wins += b.low; }
      if (pocket.num >= 8 && b.high > 0) { chips += b.high * wager * 2; wins += b.high; }
    }
    if (pocket.color === "star" && b.star > 0) { chips += b.star * wager * 6; wins += b.star; }
    return { chips, wins };
  }

  function advanceMPSpinner() {
    if (!isMP() || !state.mp.players.length) return;
    const idx = state.mp.players.findIndex((p) => p.id === state.mp.activeSpinnerId);
    const nextIdx = (idx + 1) % state.mp.players.length;
    state.mp.activeSpinnerId = state.mp.players[nextIdx].id;
  }

  function onBallLanded(landedIdx) {
    if (isMPGuest()) return; // Guests wait for host LAND_RESULT!
    state.mode = "RESOLVING";
    syncBetUI();

    const pocket = RG.DATA.POCKETS[landedIdx];
    const pPos = RG.wheel.pocketWorldPos(state.wheel, landedIdx, 0.62);
    const wager = state.baseWager;

    let rawChips = 0;
    let mult = 1;
    let winningBetCount = 0;
    const events = [];

    // 1. Evaluate host / solo bets (plus all friends' bets in MP!)
    let mpGains = [];
    if (isMPHost()) {
      state.mp.players.forEach((p) => {
        const res = evalPlayerBets(p.bets, p.directBets, pocket, wager);
        const personalGain = res.chips > 0 ? res.chips : 10;
        p.score += personalGain;
        p.coins += Math.max(2, Math.floor(personalGain / 12));
        mpGains.push({ id: p.id, name: p.name, skin: p.skin, gain: personalGain, wins: res.wins, score: p.score });
        if (p.id === RG.net.getMyId()) {
          winningBetCount += res.wins;
        }
        if (state.mp.gameMode === "coop") {
          rawChips += res.chips > 0 ? res.chips : 6;
        }
      });
      if (state.mp.gameMode === "versus") {
        const me = myPlayer();
        rawChips = me ? (evalPlayerBets(me.bets, me.directBets, pocket, wager).chips || 10) : 10;
      }
      const topHit = mpGains.slice().sort((a, b) => b.gain - a.gain)[0];
      if (topHit) {
        events.push({ text: `Pocket #${pocket.label} · ${topHit.name} +${topHit.gain}!`, color: "#ffe55c", burst: "#ffe55c" });
      }
    } else {
      const soloRes = evalPlayerBets(state.bets, state.directBets, pocket, wager);
      rawChips += soloRes.chips;
      winningBetCount += soloRes.wins;
      if ((state.directBets[landedIdx] || 0) > 0) {
        events.push({ text: `EXACT #${pocket.label}! +${state.directBets[landedIdx] * wager * 8}`, color: "#ffe55c", burst: "#ffe55c" });
      }
      if (pocket.color === "red" && state.bets.red > 0) {
        events.push({ text: `RED +${state.bets.red * wager * 2}`, color: "#ff8c7a" });
      }
      if (pocket.color === "plum" && state.bets.plum > 0) {
        events.push({ text: `PLUM +${state.bets.plum * wager * 2}`, color: "#c9b3ff" });
      }
      if (pocket.num >= 1 && pocket.num <= 14) {
        if (pocket.num % 2 === 0 && state.bets.even > 0) events.push({ text: `EVEN +${state.bets.even * wager * 2}`, color: "#fff4cc" });
        if (pocket.num % 2 === 1 && state.bets.odd > 0) events.push({ text: `ODD +${state.bets.odd * wager * 2}`, color: "#fff4cc" });
        if (pocket.num <= 7 && state.bets.low > 0) events.push({ text: `1–7 +${state.bets.low * wager * 2}`, color: "#9ee6ff" });
        if (pocket.num >= 8 && state.bets.high > 0) events.push({ text: `8–14 +${state.bets.high * wager * 2}`, color: "#9ee6ff" });
      }
      if (pocket.color === "star" && state.bets.star > 0) {
        events.push({ text: `STAR ${pocket.label}! +${state.bets.star * wager * 6}`, color: "#fff078", burst: "#54f5a8" });
      }
    }

    // Gentle consolation progress even on near miss so early turns stay fun!
    if (rawChips === 0) {
      rawChips += 10;
      events.push({ text: `Pocket ${pocket.label} (+10)`, color: "#e8dfc8" });
    }

    // 2. Pocket Sticker blessing!
    const stId = state.pocketStickers[landedIdx];
    if (stId) {
      if (stId === "crown") {
        rawChips += 25;
        events.push({ text: `Crown Stamp +25!`, color: "#ffe170" });
      } else if (stId === "clover") {
        mult *= 1.5;
        events.push({ text: `Lucky Clover ×1.5!`, color: "#7effa6" });
      } else if (stId === "tea") {
        state.spinsLeft += 1;
        events.push({ text: `Cream Tea +1 Spin!`, color: "#ffd9a8" });
      } else if (stId === "frost") {
        rawChips += 15;
        events.push({ text: `Sea Frost +15!`, color: "#9beeff" });
      } else if (stId === "gnome_bell") {
        rawChips += 30;
        state.gnomes.forEach((gid) => (state.gnomeCheers[gid] = 1));
        events.push({ text: `Gnome Bell +30!`, color: "#ffb8e0" });
      } else if (stId === "magnet") {
        rawChips += 30;
        events.push({ text: `Star Polish +30!`, color: "#fff38f" });
      }
    }

    // 3. Collect Anime Gnome Triggers! (Pom-pom doubles them!)
    const reps = hasGnome("pompom") ? 2 : 1;
    const gnomeEvents = [];

    if (hasGnome("mochi") && pocket.color === "red") {
      gnomeEvents.push({ id: "mochi", add: 14, msg: "Mochi-san +14!" });
    }
    if (hasGnome("pip") && pocket.color === "plum") {
      gnomeEvents.push({ id: "pip", add: 14, msg: "Pip-chan +14!" });
    }
    if (hasGnome("bramwell") && pocket.num >= 2 && pocket.num <= 14 && pocket.num % 2 === 0) {
      const bonusSpin = Math.random() < 0.25 ? 1 : 0;
      gnomeEvents.push({ id: "bramwell", add: 16, spin: bonusSpin, msg: bonusSpin ? "Bramwell +16 & +1 Spin!" : "Bramwell +16!" });
    }
    if (hasGnome("kirako") && pocket.num >= 1 && pocket.num <= 13 && pocket.num % 2 === 1) {
      gnomeEvents.push({ id: "kirako", add: 18, msg: "Kira-ko +18!" });
    }
    if (hasGnome("thistle") && pocket.color === "star") {
      gnomeEvents.push({ id: "thistle", add: 45, heal: 1, msg: "Thistle +45 & +1♥!" });
    }
    if (hasGnome("finn") && winningBetCount > 0) {
      gnomeEvents.push({ id: "finn", add: 22, msg: "Finn-kun +22 Frost!" });
    }
    if (hasGnome("crumble") && winningBetCount > 0) {
      const amt = winningBetCount * 8;
      gnomeEvents.push({ id: "crumble", add: amt, msg: `Crumble +${amt}!` });
    }
    if (hasGnome("aoimi") && state.wheel.ball.flappedThisSpin) {
      gnomeEvents.push({ id: "aoimi", add: 28, msg: "Aoi-mi +28 Flap!" });
    }
    if (hasGnome("puddle")) {
      const leftIdx = (landedIdx + 15) % RG.DATA.POCKETS.length;
      const rightIdx = (landedIdx + 1) % RG.DATA.POCKETS.length;
      gnomeEvents.push({
        id: "puddle",
        add: 25,
        neighbors: [leftIdx, rightIdx],
        msg: "Sir Puddle +25 Neighbors!",
      });
    }

    // Apply gnome events sequentially for awesome arcade cascade!
    let delay = 220;
    events.forEach((ev, idx) => {
      scheduleTask(delay, () => {
        RG.wheel.addFloat(state.wheel, pPos.x, pPos.y - 18 - idx * 14, ev.text, ev.color, 1.05);
        if (ev.burst) RG.wheel.addBurst(state.wheel, pPos.x, pPos.y, ev.burst, 16, 150);
      });
      delay += 210;
    });

    for (let r = 0; r < reps; r++) {
      gnomeEvents.forEach((ge, idx) => {
        rawChips += ge.add || 0;
        scheduleTask(delay, () => {
          state.gnomeCheers[ge.id] = 1.0;
          if (hasGnome("pompom") && r === 1) state.gnomeCheers.pompom = 1.0;
          if (ge.spin) state.spinsLeft += ge.spin;
          if (ge.heal) state.hearts = Math.min(state.maxHearts, state.hearts + ge.heal);
          RG.audio.gnomeTrigger(idx + r * 3);
          const gPos = state.gnomePositions.find((gp) => gp.id === ge.id);
          const fx = gPos ? gPos.x : pPos.x;
          const fy = gPos ? gPos.y - 24 : pPos.y - 24;
          RG.wheel.addFloat(state.wheel, fx, fy, r === 1 ? `${ge.msg} ×2!` : ge.msg, "#ffd6ef", 0.96);
          RG.wheel.addBurst(state.wheel, fx, fy, "#ff99d6", 8, 95);
          if (ge.neighbors) {
            ge.neighbors.forEach((ni) => {
              const nPos = RG.wheel.pocketWorldPos(state.wheel, ni, 0.62);
              RG.wheel.addBurst(state.wheel, nPos.x, nPos.y, "#ffe170", 7, 90);
            });
          }
          syncHUD();
        });
        delay += 220;
      });
    }

    // Nostalgia-Hime Golden Multiplier
    if (hasGnome("hime")) {
      const hm = state.gnomes.length >= 5 ? 2.0 : 1.5;
      mult *= hm;
      scheduleTask(delay, () => {
        state.gnomeCheers.hime = 1.0;
        RG.audio.gnomeTrigger(5);
        RG.wheel.addFloat(state.wheel, state.wheel.cx, state.wheel.cy - 48, `Nostalgia-Hime ×${hm}!`, "#ffe973", 1.25);
      });
      delay += 240;
    }

    // 4. Dragon Flame Hazard Check!
    const burned = state.flamedPockets.has(landedIdx);
    let tookDamage = false;
    let gwynSavedThisSpin = false;
    if (burned) {
      if (state.gwynShieldReady) {
        state.gwynShieldReady = false;
        gwynSavedThisSpin = true;
        mult *= 2;
        scheduleTask(delay, () => {
          state.gnomeCheers.gwyn = 1.0;
          RG.audio.gnomeTrigger(4);
          showBanner("Gwyn absorbed Dragon Flame → ×2 SCORE!", "magic", 2.4);
          RG.wheel.addFloat(state.wheel, pPos.x, pPos.y - 24, "BLOCKED! ×2", "#ffcf66", 1.25);
        });
        delay += 260;
      } else {
        tookDamage = true;
        scheduleTask(delay, () => {
          state.hearts = Math.max(0, state.hearts - 1);
          state.wheel.ball.hurt = true;
          state.wheel.shake = 12;
          RG.audio.burn();
          RG.wheel.addBurst(state.wheel, pPos.x, pPos.y, "#ff5b24", 24, 180);
          RG.wheel.addFloat(state.wheel, pPos.x, pPos.y - 22, "-1 ♥ BURN!", "#ff7861", 1.3);
          showBanner("Ouch! Pebble brushed Ignis's Dragon Flame!", "danger", 2.2);
          syncHUD();
        });
        delay += 340;
      }
    }

    const totalGain = Math.round(rawChips * mult);
    const coinsGain = Math.max(2, Math.floor(totalGain / 12));

    // 5. Commit Score, Hit Dragon with Star Shots & Advance!
    scheduleTask(delay, () => {
      state.quota += totalGain;
      state.coins += coinsGain;
      if (totalGain > state.bestSpin) state.bestSpin = totalGain;

      if (!tookDamage && (winningBetCount > 0 || totalGain >= 35)) {
        state.wheel.ball.happy = true;
        RG.audio.win(Math.min(4, gnomeEvents.length));
        RG.wheel.addFloat(
          state.wheel,
          state.wheel.cx,
          state.wheel.cy - 20,
          `+${totalGain} CHIPS!`,
          "#fff58a",
          1.45
        );
        // Fire joyful star shot into Ignis!
        if (totalGain >= 40) {
          RG.wheel.addStarShot(state.wheel, pPos.x, pPos.y, state.dragonPos.x - 10, state.dragonPos.y - 10);
          scheduleTask(380, () => {
            state.dragonHurt = 1.0;
            state.wheel.shake = 8;
          });
        }
      } else if (!tookDamage) {
        RG.wheel.addFloat(state.wheel, state.wheel.cx, state.wheel.cy - 20, `+${totalGain} Chips`, "#fff2c2", 1.18);
      }

      syncHUD();
    });

    scheduleTask(delay + 720, () => {
      const st = currentStage();
      // In Multiplayer Versus, stage completes when spins run out OR someone hits targetQuota!
      const versusWinner = isMPHost() && state.mp.gameMode === "versus"
        ? state.mp.players.slice().sort((a, b) => b.score - a.score)[0]
        : null;
      const quotaCleared = isMPHost() && state.mp.gameMode === "versus"
        ? (state.spinsLeft <= 0 || (versusWinner && versusWinner.score >= state.targetQuota))
        : (state.quota >= state.targetQuota);

      // Check defeat / victory / next spin!
      if (!isMPHost() || state.mp.gameMode === "coop") {
        if (state.hearts <= 0) {
          const msg = "Pebble ran out of hearts from Ignis's dragon flames — try flapping over the embers next time!";
          if (isMPHost()) RG.net.broadcast({ t: "END_RUN", won: false, desc: msg, players: state.mp.players, stagesClearedCount: state.stagesClearedCount, coins: state.coins });
          openEndScreen(false, msg);
          return;
        }
      }
      if (quotaCleared) {
        state.clearedIds.add(st.id);
        state.stagesClearedCount++;
        state.coins += st.coins;
        syncHUD();
        if (st.isBoss) {
          const msg = isMPHost() && state.mp.gameMode === "versus" && versusWinner
            ? `${versusWinner.name} leads the Britannia crown after taming Ignis the Red Dragon!`
            : "You tamed Y Ddraig Goch across the United Kingdom! Ignis now wears a tiny blue gnome hat and cheers for Pebble!";
          RG.audio.victory();
          if (isMPHost()) RG.net.broadcast({ t: "END_RUN", won: true, desc: msg, players: state.mp.players, stagesClearedCount: state.stagesClearedCount, coins: state.coins });
          openEndScreen(true, msg);
        } else {
          RG.audio.stageClear();
          openDraftModal(st);
          if (isMPHost()) {
            RG.net.broadcast({
              t: "DRAFT_OPEN",
              stageId: st.id,
              clearedCoins: st.coins,
              gnomeChoices: state.draftGnomeChoices.map((g) => g.id),
              stickerChoices: state.draftStickerChoices.map((s) => s.id),
              stagesClearedCount: state.stagesClearedCount,
            });
          }
        }
        return;
      }
      if (state.spinsLeft <= 0) {
        const msg = `Out of spins at ${st.name} (${state.quota}/${state.targetQuota} quota)! Try stacking Anime Gnomes & exact bets!`;
        if (isMPHost()) RG.net.broadcast({ t: "END_RUN", won: false, desc: msg, players: state.mp.players, stagesClearedCount: state.stagesClearedCount, coins: state.coins });
        openEndScreen(false, msg);
        return;
      }

      // Prepare next spin!
      advanceMPSpinner();
      clearBets();
      state.mode = "PLAYING";
      state.wheel.ball.hurt = false;
      state.wheel.ball.happy = false;
      if (isMPHost()) {
        RG.net.broadcast({
          t: "NEXT_SPIN",
          spinsLeft: state.spinsLeft,
          activeSpinnerId: state.mp.activeSpinnerId,
          quota: state.quota,
          hearts: state.hearts,
          maxHearts: state.maxHearts,
          coins: state.coins,
          players: state.mp.players.map((p) => ({ id: p.id, score: p.score, coins: p.coins })),
        });
      }
      syncBetUI();
      syncMPRosterUI();

      // Ignite flames for next spin!
      let flameCount = st.dragonFlames;
      // Gentle Cornwall curve: sleepy until spins <= 2!
      if (st.id === "cornwall" && state.spinsLeft <= 2) flameCount = 1;
      if (flameCount > 0) igniteDragonFlames(flameCount);
    });

    // Broadcast immediate landing visual feedback to guests!
    if (isMPHost()) {
      RG.net.broadcast({
        t: "LAND_RESULT",
        landedIdx,
        totalGain,
        coinsGain,
        tookDamage,
        newQuota: state.quota + totalGain,
        newSpins: state.spinsLeft,
        newHearts: state.hearts - (tookDamage ? 1 : 0),
        newMaxHearts: state.maxHearts,
        mpGains,
        gnomeEvents: gnomeEvents.map((g) => ({ id: g.id, msg: g.msg })),
        gwynSaved: gwynSavedThisSpin,
        bannerMsg: tookDamage ? "Ouch! Pebble brushed Ignis's Dragon Flame!" : `Pocket #${pocket.label}! +${totalGain} Chips!`,
        bannerKind: tookDamage ? "danger" : "win",
      });
    }
  }

  // ==================== DRAFT MODAL ====================
  function openDraftModal(stage) {
    state.mode = "DRAFT";
    syncBetUI();

    document.getElementById("draft-ribbon").textContent = `${stage.name.toUpperCase()} CLEARED! (+${stage.coins} COINS)`;
    document.getElementById("draft-title").textContent = "Recruit an Anime Gnome!";
    document.getElementById("draft-sub").textContent = "Great progress draws new gnomes to cheer around your roulette wheel. Pick 1 Gnome & 1 Wheel Upgrade:";

    // Pick 3 gnomes player doesn't have yet (preferring varied rarities!)
    const missing = RG.DATA.GNOMES.filter((g) => !hasGnome(g.id));
    for (let i = missing.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [missing[i], missing[j]] = [missing[j], missing[i]];
    }
    state.draftGnomeChoices = missing.slice(0, 3);
    state.selectedDraftGnome = null;

    // Pick 3 random sticker upgrades
    const stPool = RG.DATA.STICKERS.slice();
    for (let i = stPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [stPool[i], stPool[j]] = [stPool[j], stPool[i]];
    }
    state.draftStickerChoices = stPool.slice(0, 3);
    state.selectedDraftSticker = state.draftStickerChoices[0].id;

    renderDraftCards();
    overlayDraft.classList.remove("hidden");
  }

  function renderDraftCards() {
    const gWrap = document.getElementById("draft-gnome-cards");
    gWrap.innerHTML = "";
    state.draftGnomeChoices.forEach((g) => {
      const isNew = !state.album.has(g.id);
      const card = document.createElement("div");
      card.className = "gnome-card" + (state.selectedDraftGnome === g.id ? " selected" : "");
      card.innerHTML = `
        ${isNew ? '<span class="gc-new-badge">NEW!</span>' : ""}
        <canvas width="118" height="118"></canvas>
        <span class="gc-rarity rarity-${g.rarity}">${g.rarity}</span>
        <h3>${g.name}</h3>
        <div class="gc-origin">${g.origin}</div>
        <div class="gc-desc">${g.desc}</div>
      `;
      RG.gnomeArt.paintPortraitCanvas(card.querySelector("canvas"), g, false);
      card.addEventListener("click", () => {
        RG.audio.gnomeTrigger(1);
        state.selectedDraftGnome = g.id;
        renderDraftCards();
      });
      gWrap.appendChild(card);
    });

    const sWrap = document.getElementById("draft-sticker-cards");
    sWrap.innerHTML = "";
    state.draftStickerChoices.forEach((st) => {
      const el = document.createElement("div");
      el.className = "sticker-card" + (state.selectedDraftSticker === st.id ? " selected" : "");
      el.innerHTML = `
        <div class="sticker-icon" style="background:${st.color}">${st.icon}</div>
        <div>
          <strong>${st.name}</strong>
          <small>${st.desc}</small>
        </div>
      `;
      el.addEventListener("click", () => {
        RG.audio.chipPlace();
        state.selectedDraftSticker = st.id;
        renderDraftCards();
      });
      sWrap.appendChild(el);
    });

    const btnCont = document.getElementById("btn-draft-continue");
    btnCont.disabled = !state.selectedDraftGnome && state.draftGnomeChoices.length > 0;
  }

  function applyStickerUpgrade(stId) {
    if (!stId) return;
    const placeOnRandom = (id, count, skipStars) => {
      const idxs = [];
      for (let i = 0; i < RG.DATA.POCKETS.length; i++) {
        if (skipStars && RG.DATA.POCKETS[i].color === "star") continue;
        if (!state.pocketStickers[i]) idxs.push(i);
      }
      for (let i = idxs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [idxs[i], idxs[j]] = [idxs[j], idxs[i]];
      }
      idxs.slice(0, count).forEach((pi) => (state.pocketStickers[pi] = id));
    };

    if (stId === "crown") placeOnRandom("crown", 2, true);
    else if (stId === "clover") placeOnRandom("clover", 2, true);
    else if (stId === "tea") placeOnRandom("tea", 1, true);
    else if (stId === "frost") placeOnRandom("frost", 2, true);
    else if (stId === "gnome_bell") placeOnRandom("gnome_bell", 1, true);
    else if (stId === "heart_charm") {
      state.maxHearts = Math.min(5, state.maxHearts + 1);
      state.hearts = Math.min(state.maxHearts, state.hearts + 1);
    } else if (stId === "coin_stack") {
      state.baseWager += 10;
    } else if (stId === "magnet") {
      state.pocketStickers[0] = "magnet";
      state.pocketStickers[8] = "magnet";
    }
  }

  function confirmDraft() {
    if (state.selectedDraftGnome && !hasGnome(state.selectedDraftGnome)) {
      state.gnomes.push(state.selectedDraftGnome);
      state.album.add(state.selectedDraftGnome);
      saveAlbum(state.album);
      state.gnomeCheers[state.selectedDraftGnome] = 1.0;
    } else if (state.selectedDraftGnome) {
      state.album.add(state.selectedDraftGnome);
      saveAlbum(state.album);
    }

    if (isMPGuest()) {
      RG.net.sendToHost({
        t: "DRAFT_PICK",
        gnomeId: state.selectedDraftGnome,
        stickerId: state.selectedDraftSticker,
      });
      draftMpStatus.textContent = "Picked! Waiting for the Host to travel the UK map...";
      draftMpStatus.classList.remove("hidden");
      document.getElementById("btn-draft-continue").disabled = true;
      return;
    }

    applyStickerUpgrade(state.selectedDraftSticker);
    overlayDraft.classList.add("hidden");
    draftMpStatus.classList.add("hidden");

    const cur = currentStage();
    state.selectableIds = new Set(cur.next);
    if (isMPHost()) {
      // Merge any friend-picked gnomes into the table squad!
      state.mp.players.forEach((p) => {
        if (p.draftGnome && !hasGnome(p.draftGnome)) state.gnomes.push(p.draftGnome);
      });
      RG.net.broadcast({
        t: "MAP_OPEN",
        currentStageId: state.currentStageId,
        clearedIds: Array.from(state.clearedIds),
        selectableIds: Array.from(state.selectableIds),
        gnomes: state.gnomes,
        pocketStickers: state.pocketStickers,
        baseWager: state.baseWager,
        hearts: state.hearts,
        maxHearts: state.maxHearts,
      });
    }
    openUKMap(true);
  }

  // ==================== UK MAP ====================
  function openUKMap(isTravelChoice) {
    state.mapOpen = true;
    overlayMap.classList.remove("hidden");
    const closeBtn = document.getElementById("btn-close-map");
    closeBtn.classList.toggle("hidden", !!isTravelChoice);
    document.getElementById("map-progress-text").textContent =
      `Stop ${Math.min(6, state.stagesClearedCount + 1)} of 6 · ${state.gnomes.length}/12 Gnomes`;
    resizeCanvas();
  }

  function closeUKMap() {
    if (state.selectableIds.size > 0 && state.clearedIds.has(state.currentStageId)) {
      return; // Must pick next UK stop after clearing current one
    }
    state.mapOpen = false;
    overlayMap.classList.add("hidden");
    mapNodeTooltip.classList.add("hidden");
  }

  // ==================== ALBUM ====================
  function openAlbum() {
    const grid = document.getElementById("album-grid");
    grid.innerHTML = "";
    document.getElementById("album-count").textContent = `${state.album.size} / ${RG.DATA.GNOMES.length}`;
    RG.DATA.GNOMES.forEach((g) => {
      const unlocked = state.album.has(g.id);
      const slot = document.createElement("div");
      slot.className = "album-slot" + (unlocked ? "" : " locked");
      slot.innerHTML = `
        <canvas width="92" height="92"></canvas>
        <span class="gc-rarity rarity-${g.rarity}">${unlocked ? g.rarity : "???"}</span>
        <h4>${unlocked ? g.name : "Locked Gnome"}</h4>
        <small>${unlocked ? `${g.origin} — ${g.desc}` : `Keep spinning across the UK to meet this gnome!`}</small>
      `;
      RG.gnomeArt.paintPortraitCanvas(slot.querySelector("canvas"), g, !unlocked);
      grid.appendChild(slot);
    });
    overlayAlbum.classList.remove("hidden");
  }

  // ==================== END SCREEN ====================
  function openEndScreen(won, desc) {
    state.mode = won ? "VICTORY" : "GAMEOVER";
    syncBetUI();
    document.getElementById("end-ribbon").textContent = won ? "BRITANNIA CHAMPION!" : "EXPEDITION PAUSED";
    document.getElementById("end-title").textContent = won ? "Dragon Befriended!" : "Pebble Needs a Nap!";
    document.getElementById("end-desc").textContent = desc;
    document.getElementById("end-stats").innerHTML = `
      <div class="end-stat"><span>UK STOPS</span><strong>${state.stagesClearedCount} / 6</strong></div>
      <div class="end-stat"><span>GNOMES</span><strong>${state.gnomes.length} / 12</strong></div>
      <div class="end-stat"><span>ALBUM</span><strong>${state.album.size} / 12</strong></div>
      <div class="end-stat"><span>BEST SPIN</span><strong>${state.bestSpin}</strong></div>
      <div class="end-stat"><span>COINS</span><strong>${state.coins}</strong></div>
    `;

    // Paint celebratory victory scene on endCanvas: Tamed Dragon wearing Gnome Hat + Pebble + Gnomes!
    const ec = endCanvas;
    const ectx = ec.getContext("2d");
    ectx.clearRect(0, 0, ec.width, ec.height);
    const sky = ectx.createLinearGradient(0, 0, 0, ec.height);
    sky.addColorStop(0, won ? "#7be2ff" : "#5674a8");
    sky.addColorStop(1, won ? "#fff4c9" : "#d8c9e0");
    ectx.fillStyle = sky;
    ectx.fillRect(0, 0, ec.width, ec.height);
    // Emerald UK hill arc
    ectx.fillStyle = won ? "#40c47f" : "#4b7d65";
    ectx.strokeStyle = INK;
    ectx.lineWidth = 3;
    ectx.beginPath();
    ectx.ellipse(210, 215, 290, 90, 0, Math.PI, 0);
    ectx.fill();
    ectx.stroke();

    // Draw up to 3 recruited gnomes cheering!
    const showG = state.gnomes.slice(0, 3);
    showG.forEach((gid, i) => {
      RG.gnomeArt.drawGnome(ectx, RG.DATA.GNOME_BY_ID[gid], 78 + i * 54, 128, 30, { time: 0.4, cheer: won ? 0.6 : 0 });
    });
    // Draw Pebble the Spherical Penguin!
    RG.entities.drawPenguinBall(ectx, 224, 126, 26, { time: 0.4, happy: won, hurt: !won });
    // Draw Ignis (tamed smiling blushing dragon with blue gnome hat!)
    RG.entities.drawDragon(ectx, 336, 108, 0.88, 0.4, { mode: won ? "tamed" : "perched", lookX: 224, lookY: 126 });

    overlayEnd.classList.remove("hidden");
  }

  // ==================== UI SYNC ====================
  function syncHUD() {
    const st = currentStage();
    document.getElementById("hud-region").textContent = `STOP ${Math.min(6, state.stagesClearedCount + 1)}/6 · ${st.region}`;
    document.getElementById("hud-stage-name").textContent = st.name;
    document.getElementById("hud-quota-text").textContent = `${state.quota} / ${state.targetQuota}`;
    const pct = Math.min(100, Math.round((state.quota / Math.max(1, state.targetQuota)) * 100));
    document.getElementById("hud-quota-fill").style.width = pct + "%";
    const full = "♥".repeat(state.hearts);
    const empty = "♡".repeat(Math.max(0, state.maxHearts - state.hearts));
    document.getElementById("hud-hearts").textContent = full + empty;
    document.getElementById("hud-spins").textContent = state.spinsLeft;
    document.getElementById("hud-coins").textContent = state.coins;
    document.getElementById("hud-gnomes").textContent = `${state.gnomes.length}/12`;
  }

  function syncBetUI() {
    const maxT = maxTokens();
    const used = usedTokens();
    const pipsWrap = document.getElementById("token-pips");
    pipsWrap.innerHTML = "";
    for (let i = 0; i < maxT; i++) {
      const pip = document.createElement("span");
      pip.className = "token-pip" + (i < used ? " used" : "");
      pipsWrap.appendChild(pip);
    }

    document.querySelectorAll(".bet-btn").forEach((btn) => {
      const key = btn.dataset.bet;
      const count = state.bets[key] || 0;
      btn.classList.toggle("active", count > 0);
      const old = btn.querySelector(".bet-chip-badge");
      if (old) old.remove();
      if (count > 0) {
        const badge = document.createElement("span");
        badge.className = "bet-chip-badge";
        badge.textContent = count;
        btn.appendChild(badge);
      }
    });

    document.getElementById("hud-wager").textContent = state.baseWager;
    let multLabel = `${state.gnomes.length} active`;
    if (hasGnome("hime")) multLabel = state.gnomes.length >= 5 ? "×2.0!" : "×1.5!";
    document.getElementById("hud-gnome-mult").textContent = multLabel;

    // Spin button morphs into FLAP! button while Pebble orbits!
    const mySpin = isMyTurnToSpin();
    const sp = activeSpinner();
    btnSpin.classList.toggle("flap-mode", state.mode === "SPINNING" && mySpin && state.wheel.ball.flapCharges > 0);
    if (state.mode === "SPINNING") {
      if (mySpin && state.wheel.ball.flapCharges > 0) {
        btnSpin.disabled = false;
        btnSpinLabel.textContent = "FLAP! (1)";
        btnSpinSub.textContent = "tap SPACE / wheel";
      } else {
        btnSpin.disabled = true;
        btnSpinLabel.textContent = "ROLLING...";
        btnSpinSub.textContent = mySpin ? "go Pebble!" : `${sp ? sp.name : "friend"}'s spin!`;
      }
    } else if (state.mode === "RESOLVING") {
      btnSpin.disabled = true;
      btnSpinLabel.textContent = "SCORING...";
      btnSpinSub.textContent = "gnome combos!";
    } else if (state.mode === "PLAYING") {
      if (isMP() && !mySpin) {
        btnSpin.disabled = true;
        btnSpinLabel.textContent = sp ? `${sp.name.toUpperCase()}` : "WAITING";
        btnSpinSub.textContent = "is spinning next";
      } else {
        btnSpin.disabled = false;
        btnSpinLabel.textContent = "HOLD TO SPIN";
        btnSpinSub.textContent = "or tap SPACE";
      }
    } else {
      btnSpin.disabled = true;
    }
  }

  // ==================== INPUT LISTENERS ====================
  document.getElementById("btn-start-game").addEventListener("click", startNewRun);
  document.getElementById("btn-play-again").addEventListener("click", startNewRun);
  document.getElementById("btn-title-album").addEventListener("click", openAlbum);
  document.getElementById("btn-end-album").addEventListener("click", openAlbum);
  document.getElementById("btn-album").addEventListener("click", openAlbum);
  document.getElementById("btn-open-album-hud").addEventListener("click", openAlbum);
  document.getElementById("btn-close-album").addEventListener("click", () => overlayAlbum.classList.add("hidden"));
  document.getElementById("btn-rules").addEventListener("click", () => overlayRules.classList.remove("hidden"));
  document.getElementById("btn-close-rules").addEventListener("click", () => overlayRules.classList.add("hidden"));
  document.getElementById("btn-map").addEventListener("click", () => openUKMap(false));
  document.getElementById("btn-close-map").addEventListener("click", closeUKMap);
  document.getElementById("btn-clear-bets").addEventListener("click", clearBets);
  document.getElementById("btn-quick-bet").addEventListener("click", () => { clearBets(); autoFillBets(); });
  document.getElementById("btn-draft-continue").addEventListener("click", confirmDraft);

  document.getElementById("btn-mute").addEventListener("click", (e) => {
    const m = RG.audio.toggleMute();
    e.currentTarget.textContent = m ? "SFX: OFF" : "SFX: ON";
  });

  document.querySelectorAll(".bet-btn").forEach((btn) => {
    btn.addEventListener("click", () => addOutsideBet(btn.dataset.bet));
    btn.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      removeOutsideBet(btn.dataset.bet);
    });
  });

  btnSpin.addEventListener("pointerdown", () => {
    if (state.mode === "SPINNING") tryFlap();
    else beginCharge();
  });
  window.addEventListener("pointerup", () => {
    if (state.charging) releaseCharge();
  });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      if (e.repeat) return;
      if (state.mode === "TITLE") return;
      if (document.activeElement && document.activeElement.tagName === "BUTTON") {
        document.activeElement.blur();
      }
      if (state.mode === "SPINNING") tryFlap();
      else if (state.mode === "PLAYING") beginCharge();
    } else if (e.code === "KeyM" && state.mode !== "TITLE") {
      if (state.mapOpen) closeUKMap();
      else openUKMap(false);
    } else if (e.code === "Escape") {
      if (!overlayAlbum.classList.contains("hidden")) overlayAlbum.classList.add("hidden");
      else if (!overlayRules.classList.contains("hidden")) overlayRules.classList.add("hidden");
      else if (state.mapOpen) closeUKMap();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" && state.charging) {
      e.preventDefault();
      releaseCharge();
    }
  });

  // Main canvas pointer interactions (pocket betting, mini UK map click, gnome hover tooltips, FLAP!)
  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = e.clientX - rect.left;
    state.mouseY = e.clientY - rect.top;

    if (state.mode === "PLAYING") {
      state.wheel.hoveredPocket = RG.wheel.hitTestPocket(state.wheel, state.mouseX, state.mouseY);
    } else {
      state.wheel.hoveredPocket = -1;
    }

    // Hover anime gnomes around the wheel for tooltip!
    let foundGnome = null;
    for (const gp of state.gnomePositions) {
      if (Math.hypot(state.mouseX - gp.x, state.mouseY - gp.y) <= gp.r + 6) {
        foundGnome = gp;
        break;
      }
    }
    if (foundGnome && state.mode !== "TITLE") {
      const g = RG.DATA.GNOME_BY_ID[foundGnome.id];
      gnomeTooltip.innerHTML = `
        <span class="gt-rarity rarity-${g.rarity}" style="padding:1px 6px;border-radius:999px;border:1px solid #231932;">${g.rarity}</span>
        <strong>${g.name} · ${g.origin}</strong>
        <div>${g.desc}</div>
      `;
      gnomeTooltip.style.left = Math.min(state.cw - 245, foundGnome.x + 28) + "px";
      gnomeTooltip.style.top = Math.max(12, foundGnome.y - 48) + "px";
      gnomeTooltip.classList.remove("hidden");
    } else {
      gnomeTooltip.classList.add("hidden");
    }
  });

  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    if (state.mode === "TITLE") return;

    // Click mini UK Map scroll to open full UK Map!
    const mm = state.miniMapRect;
    if (mx >= mm.x && mx <= mm.x + mm.w && my >= mm.y && my <= mm.y + mm.h) {
      RG.audio.mapSelect();
      openUKMap(false);
      return;
    }

    if (state.mode === "SPINNING") {
      tryFlap();
      return;
    }

    if (state.mode === "PLAYING") {
      const pIdx = RG.wheel.hitTestPocket(state.wheel, mx, my);
      if (pIdx >= 0) {
        if (e.button === 2) {
          if ((state.directBets[pIdx] || 0) > 0) {
            state.directBets[pIdx]--;
            RG.audio.chipRemove();
            syncBetUI();
          }
        } else {
          addDirectPocketBet(pIdx);
        }
      }
    }
  });

  canvas.addEventListener("pointerleave", () => {
    state.wheel.hoveredPocket = -1;
    gnomeTooltip.classList.add("hidden");
  });

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  // Full UK Map Canvas pointer interactions
  mapCanvas.addEventListener("pointermove", (e) => {
    const rect = mapCanvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let found = null;
    for (const n of state.mapNodes) {
      if (Math.hypot(mx - n.x, my - n.y) <= n.r + 8) {
        found = n;
        break;
      }
    }
    state.mapHoveredId = found ? found.id : null;
    if (found) {
      const s = found.stage;
      const canTravel = state.selectableIds.has(s.id);
      const isDone = state.clearedIds.has(s.id);
      mapNodeTooltip.innerHTML = `
        <strong>${s.name} ${s.isBoss ? "🐉" : ""}</strong>
        <div style="font-size:10px;font-weight:800;color:#8a521f;margin-bottom:3px;">${s.region} · QUOTA ${s.quota} · ${s.spins} SPINS</div>
        <div>${s.flavor}</div>
        ${canTravel ? '<div style="margin-top:4px;font-weight:900;color:#14804a;">Click to travel here!</div>' : ""}
        ${isDone ? '<div style="margin-top:4px;font-weight:900;color:#14804a;">✓ Cleared</div>' : ""}
      `;
      mapNodeTooltip.style.left = Math.min(rect.width - 255, Math.max(8, found.x + 18)) + "px";
      mapNodeTooltip.style.top = Math.min(rect.height - 115, Math.max(8, found.y - 40)) + "px";
      mapNodeTooltip.classList.remove("hidden");
      mapCanvas.style.cursor = canTravel ? "pointer" : "default";
    } else {
      mapNodeTooltip.classList.add("hidden");
      mapCanvas.style.cursor = "default";
    }
  });

  mapCanvas.addEventListener("pointerdown", (e) => {
    const rect = mapCanvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    for (const n of state.mapNodes) {
      if (Math.hypot(mx - n.x, my - n.y) <= n.r + 10) {
        if (state.selectableIds.has(n.id)) {
          if (isMPGuest()) {
            showBanner("Only the Host steers the UK map!", "", 1.5);
            return;
          }
          RG.audio.mapSelect();
          state.selectableIds = new Set();
          state.mapOpen = false;
          overlayMap.classList.add("hidden");
          mapNodeTooltip.classList.add("hidden");
          if (isMPHost()) {
            const nextSt = RG.DATA.STAGE_BY_ID[n.id];
            const nP = state.mp.players.length;
            const scaledQuota = state.mp.gameMode === "coop"
              ? Math.round(nextSt.quota * (1 + 0.5 * (nP - 1)))
              : nextSt.quota;
            const scaledSpins = nextSt.spins + (state.mp.gameMode === "coop" && nP >= 3 ? 1 : 0);
            RG.net.broadcast({
              t: "STAGE_ENTER",
              stageId: n.id,
              targetQuota: scaledQuota,
              spinsLeft: scaledSpins,
              activeSpinnerId: state.mp.activeSpinnerId,
              gnomes: state.gnomes,
              pocketStickers: state.pocketStickers,
              baseWager: state.baseWager,
              hearts: state.hearts,
              maxHearts: state.maxHearts,
              coins: state.coins,
              stagesClearedCount: state.stagesClearedCount,
              clearedIds: Array.from(state.clearedIds),
            });
            enterStage(n.id, { targetQuota: scaledQuota, spinsLeft: scaledSpins });
          } else {
            enterStage(n.id);
          }
        }
        return;
      }
    }
  });

  // ==================== RENDER LOOP ====================
  function drawTableBackground(c, w, h, t) {
    // Rich sunlit nostalgic emerald casino baize felt!
    const bg = c.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bg.addColorStop(0, "#30bf8d");
    bg.addColorStop(0.55, "#198763");
    bg.addColorStop(1, "#0f4f3c");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Subtle nostalgic sunburst diamond felt pattern
    c.save();
    c.strokeStyle = "rgba(255, 240, 185, 0.065)";
    c.lineWidth = 1.5;
    const step = 54;
    for (let x = -step; x < w + step; x += step) {
      for (let y = -step; y < h + step; y += step) {
        c.beginPath();
        c.moveTo(x, y - 16);
        c.lineTo(x + 16, y);
        c.lineTo(x, y + 16);
        c.lineTo(x - 16, y);
        c.closePath();
        c.stroke();
      }
    }
    c.restore();

    // Decorative nostalgic gold corner filigree arc border
    c.save();
    c.strokeStyle = "rgba(242, 193, 78, 0.35)";
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(10, 10, w - 20, h - 20, 18);
    c.stroke();
    c.restore();
  }

  function drawCheeringGnomes(c, t) {
    const list = state.gnomes;
    const w = state.wheel;
    const positions = [];
    const maxPerRow = 6;
    const radiusG = Math.max(22, Math.min(34, w.R * 0.145));

    // Anchor nicely along the left & lower-left wooden table side so they frame the wheel!
    const colXBase = Math.max(48, w.cx - w.R - 72);
    list.forEach((gid, idx) => {
      const gnome = RG.DATA.GNOME_BY_ID[gid];
      if (!gnome) return;
      const col = Math.floor(idx / maxPerRow);
      const row = idx % maxPerRow;
      const rowsInCol = Math.min(maxPerRow, list.length - col * maxPerRow);

      let gx, gy;
      if (state.cw > 1060) {
        const candidateX = Math.max(42, colXBase - col * 68);
        const clearsMiniMap = candidateX - radiusG > state.miniMapRect.x + state.miniMapRect.w + 18;
        const startY = clearsMiniMap
          ? Math.max(82, w.cy - ((rowsInCol - 1) * 72) * 0.5)
          : state.miniMapRect.y + state.miniMapRect.h + 44;
        const availH = Math.max(120, state.ch - 140 - startY);
        const stepY = rowsInCol > 1 ? Math.min(72, availH / (rowsInCol - 0.3)) : 0;
        gx = candidateX;
        gy = startY + row * stepY + (col % 2) * 18;
      } else {
        // Compact side arc on smaller windows
        gx = 40 + (idx % 3) * 52;
        gy = state.miniMapRect.y + state.miniMapRect.h + 48 + Math.floor(idx / 3) * 62;
      }

      const cheer = state.gnomeCheers[gid] || 0;
      // Cute parchment cushion circle under each gnome mascot!
      c.save();
      c.fillStyle = "rgba(255, 246, 221, 0.86)";
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(gx, gy + 4, radiusG * 0.94, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();

      RG.gnomeArt.drawGnome(c, gnome, gx, gy + 6, radiusG, { time: t, cheer });
      positions.push({ id: gid, x: gx, y: gy, r: radiusG });
    });

    state.gnomePositions = positions;
  }

  function drawMiniUKMapWidget(c, t) {
    const mm = state.miniMapRect;
    c.save();
    // Wooden scroll shadow + brass border
    c.fillStyle = "rgba(18, 12, 24, 0.42)";
    c.beginPath();
    c.roundRect(mm.x + 3, mm.y + 5, mm.w, mm.h, 14);
    c.fill();

    c.beginPath();
    c.roundRect(mm.x, mm.y, mm.w, mm.h, 14);
    c.clip();
    c.translate(mm.x, mm.y);
    RG.entities.drawUKMap(c, mm.w, mm.h, {
      time: t,
      mini: true,
      currentStageId: state.currentStageId,
      clearedIds: state.clearedIds,
      selectableIds: state.selectableIds,
    });
    c.restore();

    c.save();
    c.strokeStyle = "#f2be42";
    c.lineWidth = 3.5;
    c.beginPath();
    c.roundRect(mm.x, mm.y, mm.w, mm.h, 14);
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.stroke();

    // Crisp "UK MAP" ribbon pill at bottom of mini map
    c.fillStyle = "#fff6dd";
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(mm.x + mm.w * 0.16, mm.y + mm.h - 22, mm.w * 0.68, 20, 999);
    c.fill();
    c.stroke();
    c.fillStyle = INK;
    c.font = "900 10px Trebuchet MS, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("UK MAP [M]", mm.x + mm.w * 0.5, mm.y + mm.h - 11.5);
    c.restore();
  }

  function drawDragonPerchBadge(c) {
    const st = currentStage();
    const dp = state.dragonPos;
    if (state.mode === "TITLE") return;
    c.save();
    const bx = dp.x;
    const by = dp.y + 58 * dp.scale;
    const w = 136;
    const h = st.isBoss ? 34 : 24;
    c.fillStyle = st.isBoss ? "rgba(110, 20, 28, 0.92)" : "rgba(255, 246, 221, 0.9)";
    c.strokeStyle = st.isBoss ? "#ffe066" : INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(bx - w / 2, by, w, h, 999);
    c.fill();
    c.stroke();
    c.fillStyle = st.isBoss ? "#fff6cc" : INK;
    c.font = "900 10px Trebuchet MS, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (st.isBoss) {
      c.fillText("BOSS: IGNIS (WALES)", bx, by + 11);
      const pct = Math.max(0, 1 - state.quota / Math.max(1, state.targetQuota));
      c.fillStyle = "#2b0c12";
      c.fillRect(bx - 52, by + 20, 104, 7);
      c.fillStyle = "#ff5b3b";
      c.fillRect(bx - 52, by + 20, 104 * pct, 7);
    } else {
      c.fillText(st.dragonFlames > 0 ? "IGNIS · WATCHING" : "IGNIS · SLEEPY", bx, by + 12.5);
    }
    c.restore();
  }

  let lastTs = 0;
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000 || 0.016));
    lastTs = ts;
    state.time += dt;

    // Fade banner
    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) eventBanner.classList.add("hidden");
    }

    // Decay gnome cheer & dragon anims
    Object.keys(state.gnomeCheers).forEach((k) => {
      state.gnomeCheers[k] = Math.max(0, state.gnomeCheers[k] - dt * 1.45);
    });
    state.dragonBreath = Math.max(0, state.dragonBreath - dt * 1.6);
    state.dragonHurt = Math.max(0, state.dragonHurt - dt * 1.5);

    // Charging launch meter oscillation!
    if (state.charging) {
      state.chargeVal += state.chargeDir * dt * 1.35;
      if (state.chargeVal >= 1) { state.chargeVal = 1; state.chargeDir = -1; }
      if (state.chargeVal <= 0.22) { state.chargeVal = 0.22; state.chargeDir = 1; }
      spinMeter.style.width = Math.round(state.chargeVal * 100) + "%";
    }

    // Update wheel & spherical penguin ball physics!
    if (state.mode === "TITLE") {
      state.wheel.ball.angle -= dt * 1.45;
      state.wheel.ball.vAngle = -1.45;
      state.wheel.ball.rollAngle -= dt * 3.1;
      state.wheel.ball.radiusFrac = 0.895;
    }
    RG.wheel.update(state.wheel, dt, (landedIdx) => {
      onBallLanded(landedIdx);
    });

    // Host broadcasts authoritative wheel physics snapshot (~18 Hz) while spinning!
    if (isMPHost() && state.mode === "SPINNING") {
      state.mp.hostSyncAccum += dt;
      if (state.mp.hostSyncAccum >= 0.055) {
        state.mp.hostSyncAccum = 0;
        RG.net.broadcast({ t: "WHEEL_SYNC", snap: RG.wheel.getSnapshot(state.wheel) });
      }
    }

    // Draw main arena canvas!
    ctx.save();
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    drawTableBackground(ctx, state.cw, state.ch, state.time);

    // Subtle table demo: let mini UK map peek even behind title overlay!
    drawMiniUKMapWidget(ctx, state.time);

    // Build friends' direct wedge chips map so everyone sees friends betting live!
    const friendDirectBets = {};
    if (isMP()) {
      const myId = RG.net.getMyId();
      state.mp.players.forEach((p) => {
        if (p.id === myId) return;
        const pal = RG.entities.PENGUIN_SKINS[p.skin] || RG.entities.PENGUIN_SKINS.navy;
        const db = p.directBets || {};
        Object.keys(db).forEach((k) => {
          const cnt = db[k];
          if (cnt > 0) {
            if (!friendDirectBets[k]) friendDirectBets[k] = [];
            friendDirectBets[k].push({ color: pal.badge, count: cnt, initial: (p.name || "?")[0].toUpperCase() });
          }
        });
      });
    }

    // Top-down Roulette Wheel (centerpiece!)
    RG.wheel.draw(ctx, state.wheel, state.time, {
      pocketStickers: state.pocketStickers,
      flamedPockets: state.flamedPockets,
      directBets: state.directBets,
      friendDirectBets,
      ballSkin: activeBallSkin(),
      showHover: state.mode === "PLAYING",
      isBoss: currentStage().isBoss,
    });

    // Collected Anime Gnomes cheering around the wheel!
    drawCheeringGnomes(ctx, state.time);

    // Ignis the Crimson Dragon perched on the top-right wheel edge, tracking Pebble!
    const bp = state.wheel.ball.active
      ? RG.wheel.ballWorldPos(state.wheel)
      : { x: state.wheel.cx, y: state.wheel.cy };
    RG.entities.drawDragon(ctx, state.dragonPos.x, state.dragonPos.y, state.dragonPos.scale, state.time, {
      mode: "perched",
      breath: state.dragonBreath,
      hurt: state.dragonHurt,
      lookX: bp.x,
      lookY: bp.y,
    });
    drawDragonPerchBadge(ctx);

    // Draw gentle charging ring around Pebble when charging launch!
    if (state.charging) {
      ctx.save();
      ctx.strokeStyle = "#fff066";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(state.wheel.cx, state.wheel.cy, state.wheel.R * 0.24, -Math.PI * 0.5, -Math.PI * 0.5 + state.chargeVal * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Draw Full UK Map overlay canvas when open!
    if (state.mapOpen) {
      mapCtx.save();
      mapCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      const mw = mapCanvas.width / state.dpr;
      const mh = mapCanvas.height / state.dpr;
      state.mapNodes = RG.entities.drawUKMap(mapCtx, mw, mh, {
        time: state.time,
        currentStageId: state.currentStageId,
        clearedIds: state.clearedIds,
        selectableIds: state.selectableIds,
        hoveredId: state.mapHoveredId,
      });
      mapCtx.restore();
    }

    requestAnimationFrame(frame);
  }

  // ==================== MULTIPLAYER LOBBY & SYNC ====================
  function setLobbyStatus(msg, isErr) {
    if (!msg) {
      lobbyStatus.classList.add("hidden");
      return;
    }
    lobbyStatus.textContent = msg;
    lobbyStatus.classList.toggle("error", !!isErr);
    lobbyStatus.classList.remove("hidden");
  }

  function renderSkinPicker() {
    const wrap = document.getElementById("mp-skin-picker");
    wrap.innerHTML = "";
    SKIN_ORDER.forEach((sk) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "skin-chip" + (state.mp.mySkin === sk ? " selected" : "");
      btn.title = RG.entities.PENGUIN_SKINS[sk].label;
      const cv = document.createElement("canvas");
      cv.width = 40;
      cv.height = 40;
      const c2 = cv.getContext("2d");
      RG.entities.drawPenguinBall(c2, 20, 22, 13, { skin: sk, time: 0.3, happy: true });
      btn.appendChild(cv);
      btn.addEventListener("click", () => {
        RG.audio.chipPlace();
        state.mp.mySkin = sk;
        renderSkinPicker();
      });
      wrap.appendChild(btn);
    });
  }

  function renderLobbyRoom() {
    document.getElementById("lobby-code-display").textContent = state.mp.roomCode || "-----";
    document.getElementById("lobby-conn-badge").textContent =
      state.mp.transport === "local" ? "SAME-BROWSER ROOM CODE" : "ONLINE ROOM CODE (SHARE WITH FRIENDS)";
    document.getElementById("lobby-mode-line").textContent =
      `${state.mp.gameMode === "coop" ? "Co-op UK Expedition" : "Versus High-Score Race"} · ${state.mp.players.length} / 4 Players`;

    const grid = document.getElementById("lobby-players-grid");
    grid.innerHTML = "";
    for (let i = 0; i < 4; i++) {
      const p = state.mp.players[i];
      const slot = document.createElement("div");
      if (!p) {
        slot.className = "lobby-player-slot empty";
        slot.textContent = "Waiting for friend...";
      } else {
        slot.className = "lobby-player-slot";
        const cv = document.createElement("canvas");
        cv.width = 44;
        cv.height = 44;
        RG.entities.drawPenguinBall(cv.getContext("2d"), 22, 24, 14, { skin: p.skin, time: 0.3, happy: true });
        const info = document.createElement("div");
        info.className = "lobby-player-info";
        const gnomeObj = RG.DATA.GNOME_BY_ID[STARTER_GNOMES[i % STARTER_GNOMES.length]];
        info.innerHTML = `<strong>${p.name}${p.id === RG.net.getMyId() ? " (You)" : ""}</strong><small>${p.isHost ? "HOST · " : ""}${gnomeObj ? gnomeObj.name : "Gnome"}</small>`;
        const badge = document.createElement("span");
        badge.className = "lp-badge" + (p.isHost || p.ready ? "" : " waiting");
        badge.textContent = p.isHost ? "HOST" : (p.ready ? "READY!" : "PICKING");
        slot.appendChild(cv);
        slot.appendChild(info);
        slot.appendChild(badge);
      }
      grid.appendChild(slot);
    }

    document.getElementById("btn-mp-start").classList.toggle("hidden", !state.mp.isHost);
    document.getElementById("btn-mp-ready").classList.toggle("hidden", state.mp.isHost);
    document.getElementById("btn-mp-ready").textContent = state.mp.myReady ? "UNREADY" : "READY UP!";
  }

  function syncMPRosterUI() {
    if (!isMP() || state.mode === "TITLE") {
      mpRoster.classList.add("hidden");
      btnRoomPill.classList.add("hidden");
      return;
    }
    mpRoster.classList.remove("hidden");
    btnRoomPill.classList.remove("hidden");
    btnRoomPill.textContent = `ROOM: ${state.mp.roomCode}`;
    document.getElementById("mp-mode-tag").textContent = state.mp.gameMode === "coop" ? "CO-OP" : "VERSUS";
    document.getElementById("mp-room-mini").textContent = state.mp.roomCode;

    mpPlayersList.innerHTML = "";
    state.mp.players.forEach((p) => {
      const pal = RG.entities.PENGUIN_SKINS[p.skin] || RG.entities.PENGUIN_SKINS.navy;
      const isSp = p.id === state.mp.activeSpinnerId;
      const row = document.createElement("div");
      row.className = "mp-row" + (isSp ? " spinner" : "");
      row.dataset.pid = p.id;
      const sub = state.mp.gameMode === "versus" ? `${p.score || 0} pts` : (p.readySpin ? "Ready!" : `${p.score || 0} contrib`);
      row.innerHTML = `
        <span class="mp-dot" style="background:${pal.badge}"></span>
        <div class="mp-row-text">
          <strong>${p.name}</strong>
          <small>${sub}</small>
        </div>
        ${isSp ? '<span class="mp-row-tag">SPIN</span>' : ""}
      `;
      mpPlayersList.appendChild(row);
    });
  }

  function showReactionPop(playerId, emoji) {
    const row = mpPlayersList.querySelector(`[data-pid="${playerId}"]`);
    if (row) {
      const pop = document.createElement("span");
      pop.className = "mp-react-pop";
      pop.textContent = emoji;
      row.appendChild(pop);
      setTimeout(() => pop.remove(), 1250);
    }
    RG.audio.gnomeTrigger(Math.floor(Math.random() * 6));
  }

  function broadcastRoomState() {
    if (!isMPHost()) return;
    RG.net.broadcast({
      t: "ROOM_STATE",
      roomCode: state.mp.roomCode,
      gameMode: state.mp.gameMode,
      players: state.mp.players,
      activeSpinnerId: state.mp.activeSpinnerId,
    });
  }

  function hostStartMPRun() {
    cancelResolveTimers();
    const nP = state.mp.players.length;
    state.clearedIds = new Set();
    state.selectableIds = new Set();
    state.stagesClearedCount = 0;
    state.totalSpinsTaken = 0;
    state.bestSpin = 0;
    state.maxHearts = 3 + (state.mp.gameMode === "coop" ? Math.min(2, nP - 1) : 0);
    state.hearts = state.maxHearts;
    state.coins = 0;
    state.baseWager = 25;
    state.pocketStickers = { 0: "magnet", 8: "magnet" };

    // Union of starter gnomes so every friend immediately contributes an Anime Gnome!
    const squad = [];
    state.mp.players.forEach((p, idx) => {
      p.score = 0;
      p.coins = 0;
      p.bets = emptyBetsObj();
      p.directBets = {};
      p.draftDone = false;
      p.draftGnome = null;
      const sg = STARTER_GNOMES[idx % STARTER_GNOMES.length];
      if (!squad.includes(sg)) squad.push(sg);
    });
    state.gnomes = squad;
    state.gnomes.forEach((gid) => {
      state.album.add(gid);
      state.gnomeCheers[gid] = 1;
    });
    saveAlbum(state.album);
    state.mp.activeSpinnerId = state.mp.players[0].id;

    const st = RG.DATA.STAGE_BY_ID.cornwall;
    const scaledQuota = state.mp.gameMode === "coop" ? Math.round(st.quota * (1 + 0.5 * (nP - 1))) : st.quota;
    const scaledSpins = st.spins + (state.mp.gameMode === "coop" && nP >= 3 ? 1 : 0);

    RG.net.broadcast({
      t: "START_RUN",
      stageId: "cornwall",
      targetQuota: scaledQuota,
      spinsLeft: scaledSpins,
      maxHearts: state.maxHearts,
      hearts: state.hearts,
      baseWager: state.baseWager,
      pocketStickers: state.pocketStickers,
      gnomes: state.gnomes,
      gameMode: state.mp.gameMode,
      activeSpinnerId: state.mp.activeSpinnerId,
      players: state.mp.players,
    });

    overlayLobby.classList.add("hidden");
    overlayTitle.classList.add("hidden");
    overlayEnd.classList.add("hidden");
    hud.classList.remove("hidden");
    betDock.classList.remove("hidden");
    enterStage("cornwall", { targetQuota: scaledQuota, spinsLeft: scaledSpins });
  }

  function applyEndScreenLeaderboard(players) {
    if (!players || !players.length) return;
    const sorted = players.slice().sort((a, b) => (b.score || 0) - (a.score || 0));
    const el = document.getElementById("end-stats");
    const extra = sorted.map((p, i) => `<div class="end-stat"><span>#${i + 1} ${p.name}</span><strong>${p.score || 0}</strong></div>`).join("");
    el.innerHTML = extra + el.innerHTML;
  }

  // Register RG.net event listeners!
  RG.net.on("peer_join", ({ id, profile }) => {
    if (!state.mp.isHost) return;
    const taken = new Set(state.mp.players.map((p) => p.skin));
    let skin = profile && RG.entities.PENGUIN_SKINS[profile.skin] ? profile.skin : "berry";
    if (taken.has(skin)) {
      skin = SKIN_ORDER.find((sk) => !taken.has(sk)) || skin;
    }
    const cleanName = String((profile && profile.name) || "Friend").slice(0, 12);
    state.mp.players.push({
      id,
      name: cleanName,
      skin,
      isHost: false,
      ready: false,
      score: 0,
      coins: 0,
      bets: emptyBetsObj(),
      directBets: {},
      draftDone: false,
      draftGnome: null,
    });
    RG.audio.gnomeTrigger(state.mp.players.length);
    setLobbyStatus(`${cleanName} joined the room!`, false);
    renderLobbyRoom();
    syncMPRosterUI();
    broadcastRoomState();
  });

  RG.net.on("peer_leave", ({ id, isHost }) => {
    if (isHost) {
      RG.net.leave();
      state.mp.active = false;
      state.mp.players = [];
      mpRoster.classList.add("hidden");
      btnRoomPill.classList.add("hidden");
      lobbyRoom.classList.add("hidden");
      lobbySetup.classList.remove("hidden");
      overlayLobby.classList.remove("hidden");
      setLobbyStatus("The host disconnected. You can host a new room or play solo!", true);
      return;
    }
    const leaving = state.mp.players.find((p) => p.id === id);
    state.mp.players = state.mp.players.filter((p) => p.id !== id);
    if (state.mp.activeSpinnerId === id && state.mp.players.length > 0) {
      state.mp.activeSpinnerId = state.mp.players[0].id;
    }
    if (leaving) showBanner(`${leaving.name} left the room.`, "", 2.0);
    renderLobbyRoom();
    syncMPRosterUI();
    syncBetUI();
    broadcastRoomState();
  });

  RG.net.on("error", (msg) => {
    setLobbyStatus(msg, true);
  });

  RG.net.on("message", ({ from, data }) => {
    if (!data || !data.t) return;
    const t = data.t;

    // --- HOST HANDLERS ---
    if (isMPHost()) {
      const sender = state.mp.players.find((p) => p.id === from);
      if (t === "READY_TOGGLE" && sender) {
        sender.ready = !!data.ready;
        renderLobbyRoom();
        broadcastRoomState();
      } else if (t === "BET_UPDATE" && sender) {
        sender.bets = data.bets || emptyBetsObj();
        sender.directBets = data.directBets || {};
        RG.net.broadcast({
          t: "BETS_SYNC",
          players: state.mp.players.map((p) => ({ id: p.id, bets: p.bets, directBets: p.directBets })),
        });
      } else if (t === "SPIN_LAUNCH" && from === state.mp.activeSpinnerId && state.mode === "PLAYING") {
        executeAuthoritativeLaunch(Math.max(0.5, Math.min(1, data.power || 0.7)));
      } else if (t === "SPIN_FLAP" && from === state.mp.activeSpinnerId && state.mode === "SPINNING") {
        const extra = hasGnome("aoimi");
        if (RG.wheel.flap(state.wheel, extra)) {
          if (extra) state.gnomeCheers.aoimi = 1.0;
          RG.net.broadcast({ t: "FLAP_FX", extra });
        }
      } else if (t === "DRAFT_PICK" && sender) {
        sender.draftDone = true;
        sender.draftGnome = data.gnomeId || null;
        if (data.stickerId) state.mp.draftStickerVotes[from] = data.stickerId;
        const doneCount = state.mp.players.filter((p) => p.isHost || p.draftDone).length;
        draftMpStatus.textContent = `${sender.name} picked! (${doneCount}/${state.mp.players.length} ready)`;
        draftMpStatus.classList.remove("hidden");
        RG.net.broadcast({ t: "DRAFT_STATUS", doneCount, total: state.mp.players.length, lastName: sender.name });
      } else if (t === "REACT") {
        showReactionPop(from, data.emoji);
        RG.net.broadcast({ t: "REACT", playerId: from, emoji: data.emoji });
      }
      return;
    }

    // --- GUEST HANDLERS ---
    if (t === "ROOM_STATE") {
      state.mp.roomCode = data.roomCode;
      state.mp.gameMode = data.gameMode;
      state.mp.players = data.players || [];
      state.mp.activeSpinnerId = data.activeSpinnerId;
      renderLobbyRoom();
      syncMPRosterUI();
    } else if (t === "BETS_SYNC") {
      (data.players || []).forEach((up) => {
        const p = state.mp.players.find((x) => x.id === up.id);
        if (p) {
          p.bets = up.bets || emptyBetsObj();
          p.directBets = up.directBets || {};
        }
      });
    } else if (t === "START_RUN") {
      state.clearedIds = new Set();
      state.selectableIds = new Set();
      state.stagesClearedCount = 0;
      state.maxHearts = data.maxHearts;
      state.hearts = data.hearts;
      state.baseWager = data.baseWager;
      state.pocketStickers = data.pocketStickers || {};
      state.gnomes = data.gnomes || ["mochi"];
      state.gnomes.forEach((gid) => state.album.add(gid));
      saveAlbum(state.album);
      state.mp.gameMode = data.gameMode;
      state.mp.activeSpinnerId = data.activeSpinnerId;
      state.mp.players = data.players || [];
      overlayLobby.classList.add("hidden");
      overlayTitle.classList.add("hidden");
      overlayEnd.classList.add("hidden");
      hud.classList.remove("hidden");
      betDock.classList.remove("hidden");
      enterStage(data.stageId, { targetQuota: data.targetQuota, spinsLeft: data.spinsLeft });
    } else if (t === "FLAME_SET") {
      state.flamedPockets = new Set(data.pockets || []);
      state.dragonBreath = 1.0;
      if ((data.pockets || []).length > 0) {
        RG.audio.dragonRoar();
        data.pockets.forEach((pi) => {
          RG.wheel.addFlameBeam(
            state.wheel,
            state.dragonPos.x - 36 * state.dragonPos.scale,
            state.dragonPos.y - 10 * state.dragonPos.scale,
            pi
          );
        });
      }
      if (data.finnSaved) state.gnomeCheers.finn = 1.0;
      if (data.msg) showBanner(data.msg, (data.pockets || []).length > 0 ? "danger" : "magic", 2.4);
    } else if (t === "SPIN_STARTED") {
      state.spinsLeft = data.spinsLeft;
      state.mp.activeSpinnerId = data.spinnerId;
      state.mode = "SPINNING";
      RG.wheel.launch(state.wheel, data.power, data.seedAngle);
      syncHUD();
      syncBetUI();
      syncMPRosterUI();
    } else if (t === "FLAP_FX") {
      state.wheel.ball.flapCharges = 1;
      RG.wheel.flap(state.wheel, !!data.extra);
      if (data.extra) state.gnomeCheers.aoimi = 1.0;
    } else if (t === "WHEEL_SYNC") {
      RG.wheel.applySnapshot(state.wheel, data.snap);
    } else if (t === "LAND_RESULT") {
      state.mode = "RESOLVING";
      state.wheel.ball.spinning = false;
      state.wheel.ball.landedPocket = data.landedIdx;
      state.wheel.ball.radiusFrac = 0.62;
      state.wheel.flashPocket = data.landedIdx;
      state.wheel.flashTimer = 1.3;
      const pPos = RG.wheel.pocketWorldPos(state.wheel, data.landedIdx, 0.62);
      RG.audio.pocketLand(RG.DATA.POCKETS[data.landedIdx].color === "star");
      if (data.tookDamage) {
        state.wheel.ball.hurt = true;
        state.wheel.shake = 12;
        RG.audio.burn();
        RG.wheel.addBurst(state.wheel, pPos.x, pPos.y, "#ff5b24", 24, 180);
      } else {
        state.wheel.ball.hurt = false;
        state.wheel.ball.happy = true;
        RG.audio.win(2);
        RG.wheel.addBurst(state.wheel, pPos.x, pPos.y, "#ffe55c", 18, 150);
        if (data.totalGain >= 40) {
          RG.wheel.addStarShot(state.wheel, pPos.x, pPos.y, state.dragonPos.x - 10, state.dragonPos.y - 10);
          scheduleTask(380, () => { state.dragonHurt = 1.0; state.wheel.shake = 8; });
        }
      }
      RG.wheel.addFloat(state.wheel, state.wheel.cx, state.wheel.cy - 20, data.tookDamage ? "-1 ♥ BURN!" : `+${data.totalGain} CHIPS!`, data.tookDamage ? "#ff7861" : "#fff58a", 1.35);
      (data.gnomeEvents || []).forEach((ge) => { state.gnomeCheers[ge.id] = 1.0; });
      (data.mpGains || []).forEach((mg) => {
        const p = state.mp.players.find((x) => x.id === mg.id);
        if (p) p.score = mg.score;
      });
      state.quota = data.newQuota;
      state.spinsLeft = data.newSpins;
      state.hearts = data.newHearts;
      state.maxHearts = data.newMaxHearts;
      if (data.bannerMsg) showBanner(data.bannerMsg, data.bannerKind, 2.2);
      syncHUD();
      syncBetUI();
      syncMPRosterUI();
    } else if (t === "NEXT_SPIN") {
      state.spinsLeft = data.spinsLeft;
      state.mp.activeSpinnerId = data.activeSpinnerId;
      state.quota = data.quota;
      state.hearts = data.hearts;
      state.maxHearts = data.maxHearts;
      state.coins = data.coins;
      (data.players || []).forEach((up) => {
        const p = state.mp.players.find((x) => x.id === up.id);
        if (p) { p.score = up.score; p.coins = up.coins; }
      });
      clearBets();
      state.mode = "PLAYING";
      state.wheel.ball.hurt = false;
      state.wheel.ball.happy = false;
      syncHUD();
      syncBetUI();
      syncMPRosterUI();
    } else if (t === "DRAFT_OPEN") {
      RG.audio.stageClear();
      state.stagesClearedCount = data.stagesClearedCount;
      state.mode = "DRAFT";
      state.draftGnomeChoices = (data.gnomeChoices || []).map((id) => RG.DATA.GNOME_BY_ID[id]).filter(Boolean);
      state.draftStickerChoices = (data.stickerChoices || []).map((id) => RG.DATA.STICKER_BY_ID[id]).filter(Boolean);
      state.selectedDraftGnome = null;
      state.selectedDraftSticker = state.draftStickerChoices[0] ? state.draftStickerChoices[0].id : null;
      document.getElementById("draft-ribbon").textContent = `${(RG.DATA.STAGE_BY_ID[data.stageId] || {}).name || "STAGE"} CLEARED!`;
      document.getElementById("btn-draft-continue").textContent = "Confirm Gnome Pick";
      draftMpStatus.textContent = "Pick your Anime Gnome! Host steers the UK map once ready.";
      draftMpStatus.classList.remove("hidden");
      renderDraftCards();
      overlayDraft.classList.remove("hidden");
    } else if (t === "DRAFT_STATUS") {
      draftMpStatus.textContent = `${data.lastName} picked! (${data.doneCount}/${data.total} ready)`;
      draftMpStatus.classList.remove("hidden");
    } else if (t === "MAP_OPEN") {
      overlayDraft.classList.add("hidden");
      draftMpStatus.classList.add("hidden");
      state.currentStageId = data.currentStageId;
      state.clearedIds = new Set(data.clearedIds || []);
      state.selectableIds = new Set(data.selectableIds || []);
      state.gnomes = data.gnomes || state.gnomes;
      state.pocketStickers = data.pocketStickers || state.pocketStickers;
      state.baseWager = data.baseWager || state.baseWager;
      state.hearts = data.hearts;
      state.maxHearts = data.maxHearts;
      openUKMap(true);
      showBanner("Host is choosing the next UK stop...", "", 2.4);
    } else if (t === "STAGE_ENTER") {
      overlayMap.classList.add("hidden");
      state.mapOpen = false;
      state.clearedIds = new Set(data.clearedIds || []);
      state.stagesClearedCount = data.stagesClearedCount || state.stagesClearedCount;
      state.gnomes = data.gnomes || state.gnomes;
      state.pocketStickers = data.pocketStickers || state.pocketStickers;
      state.baseWager = data.baseWager || state.baseWager;
      state.hearts = data.hearts;
      state.maxHearts = data.maxHearts;
      state.coins = data.coins;
      state.mp.activeSpinnerId = data.activeSpinnerId;
      enterStage(data.stageId, { targetQuota: data.targetQuota, spinsLeft: data.spinsLeft });
    } else if (t === "REACT") {
      showReactionPop(data.playerId, data.emoji);
    } else if (t === "END_RUN") {
      state.stagesClearedCount = data.stagesClearedCount || state.stagesClearedCount;
      state.coins = data.coins || state.coins;
      if (data.won) RG.audio.victory();
      else RG.audio.lose();
      openEndScreen(data.won, data.desc);
      applyEndScreenLeaderboard(data.players);
    }
  });

  // Wire Lobby UI buttons!
  function readProfile() {
    const nm = (document.getElementById("mp-name-input").value || "").trim().slice(0, 12) || "Pebble";
    state.mp.myName = nm;
    return { name: nm, skin: state.mp.mySkin };
  }

  document.getElementById("btn-open-lobby").addEventListener("click", () => {
    RG.audio.unlock();
    renderSkinPicker();
    overlayLobby.classList.remove("hidden");
    setLobbyStatus("", false);
  });
  document.getElementById("btn-close-lobby").addEventListener("click", () => {
    overlayLobby.classList.add("hidden");
  });

  document.querySelectorAll("[data-transport]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-transport]").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.mp.transport = b.dataset.transport;
    });
  });

  document.querySelectorAll("[data-gmode]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-gmode]").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.mp.gameMode = b.dataset.gmode;
    });
  });

  document.getElementById("btn-host-room").addEventListener("click", async () => {
    RG.audio.unlock();
    const prof = readProfile();
    const code = RG.net.genCode(5);
    setLobbyStatus(state.mp.transport === "online" ? "Connecting to PeerJS online server..." : "Opening local room...", false);
    const ok = await RG.net.host(code, prof, state.mp.transport);
    if (!ok) return;
    state.mp.active = true;
    state.mp.isHost = true;
    state.mp.roomCode = RG.net.getRoomCode();
    state.mp.players = [{
      id: RG.net.getMyId(),
      name: prof.name,
      skin: prof.skin,
      isHost: true,
      ready: true,
      score: 0,
      coins: 0,
      bets: emptyBetsObj(),
      directBets: {},
      draftDone: false,
      draftGnome: null,
    }];
    lobbySetup.classList.add("hidden");
    lobbyRoom.classList.remove("hidden");
    setLobbyStatus("Room open! Share the code or invite link with up to 3 friends.", false);
    renderLobbyRoom();
  });

  document.getElementById("btn-join-room").addEventListener("click", async () => {
    RG.audio.unlock();
    const prof = readProfile();
    const rawCode = document.getElementById("mp-code-input").value;
    setLobbyStatus(state.mp.transport === "online" ? "Connecting to your friend's room..." : "Joining local room...", false);
    const ok = await RG.net.join(rawCode, prof, state.mp.transport);
    if (!ok) return;
    state.mp.active = true;
    state.mp.isHost = false;
    state.mp.myReady = false;
    state.mp.roomCode = RG.net.getRoomCode();
    lobbySetup.classList.add("hidden");
    lobbyRoom.classList.remove("hidden");
    setLobbyStatus("Joined! Click READY UP when you're set.", false);
    renderLobbyRoom();
  });

  document.getElementById("btn-mp-ready").addEventListener("click", () => {
    state.mp.myReady = !state.mp.myReady;
    RG.audio.chipPlace();
    RG.net.sendToHost({ t: "READY_TOGGLE", ready: state.mp.myReady });
    renderLobbyRoom();
  });

  document.getElementById("btn-mp-start").addEventListener("click", hostStartMPRun);

  document.getElementById("btn-leave-room").addEventListener("click", () => {
    RG.net.leave();
    state.mp.active = false;
    state.mp.players = [];
    lobbyRoom.classList.add("hidden");
    lobbySetup.classList.remove("hidden");
    mpRoster.classList.add("hidden");
    btnRoomPill.classList.add("hidden");
    setLobbyStatus("Left the room.", false);
  });

  function copyText(txt, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        setLobbyStatus(`${label} copied! Send it to your friends.`, false);
        showBanner(`${label} copied!`, "win", 1.6);
      }).catch(() => setLobbyStatus(`${label}: ${txt}`, false));
    } else {
      setLobbyStatus(`${label}: ${txt}`, false);
    }
  }

  document.getElementById("btn-copy-code").addEventListener("click", () => copyText(state.mp.roomCode, "Room code"));
  document.getElementById("btn-copy-link").addEventListener("click", () => copyText(RG.net.getInviteUrl(), "Invite link"));
  btnRoomPill.addEventListener("click", () => copyText(state.mp.roomCode, "Room code"));

  document.querySelectorAll(".react-btn").forEach((b) => {
    b.addEventListener("click", () => {
      const emoji = b.dataset.react;
      const myId = RG.net.getMyId();
      showReactionPop(myId, emoji);
      if (isMPHost()) RG.net.broadcast({ t: "REACT", playerId: myId, emoji });
      else if (isMPGuest()) RG.net.sendToHost({ t: "REACT", emoji });
    });
  });

  // Boot! Showcase live spinning roulette wheel + cheering gnomes + dragon + mini UK map on Title screen!
  resizeCanvas();
  renderSkinPicker();
  state.wheel.ball.active = true;
  state.wheel.ball.radiusFrac = 0.895;
  state.wheel.ball.vAngle = 0;

  // Auto-open Lobby with pre-filled code if opened via ?room=XXXXX invite link!
  const urlCode = RG.net.getUrlRoomCode();
  if (urlCode) {
    document.getElementById("mp-code-input").value = urlCode;
    overlayLobby.classList.remove("hidden");
    setLobbyStatus(`Invite link loaded for room ${urlCode}! Pick your name & penguin skin, then click JOIN.`, false);
  }

  // Also preview 3 cute gnomes around the Title wheel so first impression sings!
  state.gnomes = ["mochi", "pip", "kirako"];
  syncHUD();
  requestAnimationFrame(frame);
})();
