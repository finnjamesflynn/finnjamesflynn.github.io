// =========================================================
// src/wheel.js — Top-Down Roulette Wheel, Pebble Physics,
//                Stickers, Flames, Particles & Effects
// =========================================================
window.RG = window.RG || {};

RG.wheel = (function () {
  const INK = "#231932";
  const N = RG.DATA.POCKETS.length; // 16 pockets
  const ARC = (Math.PI * 2) / N;

  function createWheel() {
    return {
      // Geometry updated every frame based on viewport
      cx: 0,
      cy: 0,
      R: 220, // Outer wood rim radius
      rotorAngle: 0,
      rotorVel: 0.22, // Idle demo spin speed
      hoveredPocket: -1,

      // Pebble the Spherical Penguin Ball state (polar coordinates relative to wheel center)
      ball: {
        active: false, // false = resting nicely in turret cradle or landed pocket
        spinning: false,
        angle: -Math.PI * 0.5,
        radiusFrac: 0.90, // 0.90 = outer wooden groove, ~0.60 = inside pockets
        vAngle: 0,
        vRadius: 0,
        rollAngle: 0,
        lift: 0,
        vLift: 0,
        flapAnim: 0,
        squashX: 1,
        squashY: 1,
        lastFretIdx: -1,
        lastDiamondIdx: -1,
        landedPocket: -1,
        trail: [],
        happy: false,
        hurt: false,
        flapCharges: 1,
        flappedThisSpin: false,
      },

      // Effects
      particles: [],
      floats: [],
      flameBeams: [], // animated flame stream from Ignis to target pocket
      starShots: [],  // animated penguin star projectiles hitting Ignis!
      shake: 0,
      flashPocket: -1,
      flashTimer: 0,
    };
  }

  function layout(w, cx, cy, R) {
    w.cx = cx;
    w.cy = cy;
    w.R = R;
  }

  function pocketWorldPos(w, pocketIdx, radiusFrac) {
    const mid = w.rotorAngle + (pocketIdx + 0.5) * ARC;
    const rad = w.R * (radiusFrac !== undefined ? radiusFrac : 0.62);
    return {
      x: w.cx + Math.cos(mid) * rad,
      y: w.cy + Math.sin(mid) * rad,
      angle: mid,
    };
  }

  function ballWorldPos(w) {
    const rad = w.R * w.ball.radiusFrac;
    return {
      x: w.cx + Math.cos(w.ball.angle) * rad,
      y: w.cy + Math.sin(w.ball.angle) * rad,
    };
  }

  function hitTestPocket(w, mx, my) {
    const dx = mx - w.cx;
    const dy = my - w.cy;
    const d = Math.hypot(dx, dy);
    if (d < w.R * 0.34 || d > w.R * 0.83) return -1;
    let a = Math.atan2(dy, dx) - w.rotorAngle;
    a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(a / ARC) % N;
  }

  function addBurst(w, x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (speed || 120) * (0.4 + Math.random() * 0.85);
      w.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 20,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: 3 + Math.random() * 5,
        color,
        star: Math.random() < 0.35,
      });
    }
  }

  function addFloat(w, x, y, text, color, scale) {
    w.floats.push({
      x,
      y,
      vy: -54,
      text,
      color: color || "#fff6cc",
      scale: scale || 1,
      life: 1.25,
      maxLife: 1.25,
    });
  }

  function addFlameBeam(w, fromX, fromY, pocketIdx) {
    const target = pocketWorldPos(w, pocketIdx, 0.62);
    w.flameBeams.push({
      fx: fromX,
      fy: fromY,
      tx: target.x,
      ty: target.y,
      pocketIdx,
      life: 0.55,
      maxLife: 0.55,
    });
    addBurst(w, target.x, target.y, "#ff9d38", 16, 150);
    addBurst(w, target.x, target.y, "#fff176", 10, 90);
  }

  function addStarShot(w, fromX, fromY, toX, toY) {
    w.starShots.push({
      fx: fromX,
      fy: fromY,
      tx: toX,
      ty: toY,
      progress: 0,
      dur: 0.42,
    });
  }

  // Launch Pebble around the outer wooden rim!
  function launch(w, power01, seedAngle) {
    const p = Math.max(0.25, Math.min(1, power01 || 0.7));
    const b = w.ball;
    b.active = true;
    b.spinning = true;
    b.happy = false;
    b.hurt = false;
    b.landedPocket = -1;
    b.radiusFrac = 0.895;
    // Slight varied starting angle near the top-left launcher brass lip
    b.angle = typeof seedAngle === "number" ? seedAngle : (-Math.PI * 0.78 + (Math.random() - 0.5) * 0.14);
    // Counter-spin the wheel and Pebble for authentic roulette excitement!
    b.vAngle = -(8.2 + p * 6.8 + (Math.random() - 0.5) * 1.1);
    b.vRadius = 0;
    b.lift = 6;
    b.vLift = 110;
    b.flapAnim = 0.6;
    b.squashX = 0.82;
    b.squashY = 1.18;
    b.lastFretIdx = -1;
    b.lastDiamondIdx = -1;
    b.trail = [];
    b.flapCharges = 1;
    b.flappedThisSpin = false;
    w.rotorVel = 2.0 + p * 1.4;
    const pos = ballWorldPos(w);
    addBurst(w, pos.x, pos.y, "#fff8d6", 14, 140);
    RG.audio.chirp(true);
  }

  // Cute FLAP! nudge while Pebble is orbiting/dropping
  function flap(w, extraPower) {
    const b = w.ball;
    if (!b.spinning || b.flapCharges <= 0) return false;
    b.flapCharges--;
    b.flappedThisSpin = true;
    const mult = extraPower ? 1.55 : 1.0;
    b.vLift = 175 * (extraPower ? 1.15 : 1);
    b.flapAnim = 1.0;
    // Give Pebble a juicy joyful forward hop & slight drop/skip!
    b.vAngle -= 2.2 * mult;
    if (b.radiusFrac > 0.76) {
      b.vRadius -= 0.16 * mult;
    } else {
      b.vRadius += 0.24 * mult;
    }
    b.squashX = 1.25;
    b.squashY = 0.78;
    const pos = ballWorldPos(w);
    addBurst(w, pos.x, pos.y, "#80e5ff", 14, 145);
    addFloat(w, pos.x, pos.y - 16, extraPower ? "SUPER FLAP!!" : "FLAP!", "#8ef0ff", 1.15);
    RG.audio.flap();
    return true;
  }

  // Advance physics every frame; returns pocketIdx when ball finishes settling!
  function update(w, dt, onLand) {
    // Update rotor spin
    w.rotorAngle += w.rotorVel * dt;
    if (w.ball.spinning) {
      w.rotorVel *= Math.pow(0.84, dt);
      if (w.rotorVel < 0.35) w.rotorVel = 0.35;
    } else {
      // Gentle nostalgic idle rotation
      w.rotorVel += (0.18 - w.rotorVel) * Math.min(1, dt * 1.4);
    }

    if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 28);
    if (w.flashTimer > 0) w.flashTimer = Math.max(0, w.flashTimer - dt);

    // Update particles
    for (let i = w.particles.length - 1; i >= 0; i--) {
      const p = w.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        w.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
      p.vx *= Math.pow(0.4, dt);
    }

    // Update floating text
    for (let i = w.floats.length - 1; i >= 0; i--) {
      const f = w.floats[i];
      f.life -= dt;
      if (f.life <= 0) {
        w.floats.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
      f.vy *= Math.pow(0.25, dt);
    }

    // Update flame beams
    for (let i = w.flameBeams.length - 1; i >= 0; i--) {
      w.flameBeams[i].life -= dt;
      if (w.flameBeams[i].life <= 0) w.flameBeams.splice(i, 1);
    }

    // Update star projectiles hitting the dragon
    for (let i = w.starShots.length - 1; i >= 0; i--) {
      const s = w.starShots[i];
      s.progress += dt / s.dur;
      if (s.progress >= 1) {
        addBurst(w, s.tx, s.ty, "#ffe96b", 18, 170);
        addBurst(w, s.tx, s.ty, "#ff8ad6", 12, 130);
        w.starShots.splice(i, 1);
      }
    }

    const b = w.ball;
    // Squash/stretch spring recovery
    b.squashX += (1 - b.squashX) * Math.min(1, dt * 11);
    b.squashY += (1 - b.squashY) * Math.min(1, dt * 11);
    b.flapAnim = Math.max(0, b.flapAnim - dt * 2.8);
    if (b.lift > 0 || b.vLift > 0) {
      b.lift += b.vLift * dt;
      b.vLift -= 760 * dt;
      if (b.lift <= 0) {
        b.lift = 0;
        b.vLift = 0;
        b.squashX = 1.18;
        b.squashY = 0.84;
      }
    }

    // If landed, gently ride around with the wheel inside its pocket!
    if (!b.spinning) {
      if (b.active && b.landedPocket >= 0) {
        const targetAngle = w.rotorAngle + (b.landedPocket + 0.5) * ARC;
        b.angle = targetAngle;
        b.radiusFrac += (0.62 - b.radiusFrac) * Math.min(1, dt * 10);
      }
      return;
    }

    // Rolling deceleration in the wooden bowl
    const absV = Math.abs(b.vAngle);
    const drag = b.radiusFrac > 0.81 ? 0.56 : 0.30;
    b.vAngle *= Math.pow(drag, dt);
    b.angle += b.vAngle * dt;
    b.rollAngle += b.vAngle * 2.1 * dt;

    // Gentle inward spiral gravity once angular velocity slows below groove exit speed
    if (absV < 6.4) {
      b.vRadius -= (6.4 - absV) * 0.14 * dt;
    }
    if (b.radiusFrac <= 0.74) {
      b.vRadius *= Math.pow(0.14, dt);
    }
    b.radiusFrac += b.vRadius * dt;

    // Clamp to outer wooden rim wall
    if (b.radiusFrac > 0.90) {
      b.radiusFrac = 0.90;
      if (b.vRadius > 0) {
        b.vRadius = -b.vRadius * 0.4;
      }
    }

    // 4 brass diamond deflectors sitting around r=0.81!
    if (b.radiusFrac < 0.84 && b.radiusFrac > 0.76 && b.lift < 12) {
      const normA = ((b.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const dIdx = Math.floor((normA + Math.PI * 0.25) / (Math.PI * 0.5)) % 4;
      const dAng = dIdx * (Math.PI * 0.5);
      const diff = Math.abs(Math.atan2(Math.sin(normA - dAng), Math.cos(normA - dAng)));
      if (diff < 0.11 && dIdx !== b.lastDiamondIdx) {
        b.lastDiamondIdx = dIdx;
        b.vRadius = -Math.abs(b.vRadius) - (0.28 + Math.random() * 0.22);
        b.vAngle *= 0.82;
        b.vAngle += (Math.random() - 0.5) * 1.4;
        b.squashX = 1.28;
        b.squashY = 0.76;
        w.shake = Math.max(w.shake, 3.5);
        const pos = ballWorldPos(w);
        addBurst(w, pos.x, pos.y, "#ffe875", 7, 110);
        RG.audio.clack(Math.min(1, absV / 10));
      }
    } else if (b.radiusFrac > 0.86 || b.radiusFrac < 0.72) {
      b.lastDiamondIdx = -1;
    }

    // Pocket zone fret clacking!
    if (b.radiusFrac <= 0.75) {
      let rel = b.angle - w.rotorAngle;
      rel = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const pIdx = Math.floor(rel / ARC) % N;
      if (pIdx !== b.lastFretIdx) {
        b.lastFretIdx = pIdx;
        const speedFrac = Math.min(1, Math.abs(b.vAngle - w.rotorVel) / 8);
        if (speedFrac > 0.08) {
          RG.audio.clack(speedFrac * 0.9);
          b.vLift = Math.max(b.vLift, 45 * speedFrac);
          b.squashX = 1 + 0.14 * speedFrac;
          b.squashY = 1 - 0.1 * speedFrac;
          // Drag Pebble closer to rotor speed as it bounces across brass frets
          b.vAngle += (w.rotorVel - b.vAngle) * 0.22;
        }
      }
    }

    // Inner turret rim bounce
    if (b.radiusFrac < 0.45) {
      b.radiusFrac = 0.45;
      b.vRadius = Math.abs(b.vRadius) * 0.55 + 0.08;
      RG.audio.clack(0.45);
    }

    // Save soft motion trail!
    const pos = ballWorldPos(w);
    b.trail.push({ x: pos.x, y: pos.y - b.lift });
    if (b.trail.length > 14) b.trail.shift();

    // Check settle condition: inside pockets and slow relative to rotor!
    const relSpeed = Math.abs(b.vAngle - w.rotorVel);
    if (b.radiusFrac <= 0.72 && relSpeed < 0.85 && Math.abs(b.vRadius) < 0.5) {
      let rel = b.angle - w.rotorAngle;
      rel = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const landed = Math.floor(rel / ARC) % N;
      b.spinning = false;
      b.landedPocket = landed;
      b.radiusFrac = 0.62;
      b.vAngle = w.rotorVel;
      b.vRadius = 0;
      b.trail = [];
      b.squashX = 1.24;
      b.squashY = 0.78;
      w.flashPocket = landed;
      w.flashTimer = 1.3;
      w.shake = 5.5;
      const pPos = pocketWorldPos(w, landed, 0.62);
      const pocket = RG.DATA.POCKETS[landed];
      addBurst(w, pPos.x, pPos.y, pocket.color === "star" ? "#ffe96b" : "#fff6de", 18, 150);
      RG.audio.pocketLand(pocket.color === "star");
      if (onLand) onLand(landed);
    }
  }

  // Apply authoritative host wheel snapshot on guest clients (smooth interpolation!)
  function applySnapshot(w, snap) {
    if (!snap) return;
    w.rotorAngle = snap.rotorAngle;
    w.rotorVel = snap.rotorVel;
    const b = w.ball;
    b.active = !!snap.active;
    b.spinning = !!snap.spinning;
    b.angle = snap.angle;
    b.radiusFrac = snap.radiusFrac;
    b.vAngle = snap.vAngle;
    b.vRadius = snap.vRadius;
    b.rollAngle = snap.rollAngle;
    b.lift = snap.lift;
    b.flapAnim = Math.max(b.flapAnim, snap.flapAnim || 0);
    b.flappedThisSpin = !!snap.flappedThisSpin;
    if (b.spinning) {
      const pos = ballWorldPos(w);
      b.trail.push({ x: pos.x, y: pos.y - b.lift });
      if (b.trail.length > 14) b.trail.shift();
    } else if (!snap.spinning && snap.landedPocket >= 0) {
      b.landedPocket = snap.landedPocket;
      b.trail = [];
    }
  }

  function getSnapshot(w) {
    const b = w.ball;
    return {
      rotorAngle: w.rotorAngle,
      rotorVel: w.rotorVel,
      active: b.active,
      spinning: b.spinning,
      angle: b.angle,
      radiusFrac: b.radiusFrac,
      vAngle: b.vAngle,
      vRadius: b.vRadius,
      rollAngle: b.rollAngle,
      lift: b.lift,
      flapAnim: b.flapAnim,
      flappedThisSpin: b.flappedThisSpin,
      landedPocket: b.landedPocket,
    };
  }

  // -------------------------------------------------------
  // Draw the Gorgeous Top-Down Roulette Wheel & Effects!
  // -------------------------------------------------------
  function draw(ctx, w, time, opts) {
    const o = opts || {};
    const pocketStickers = o.pocketStickers || {}; // { pocketIdx: stickerId }
    const flames = o.flamedPockets || new Set();
    const directBets = o.directBets || {}; // { pocketIdx: tokenCount }
    const friendDirectBets = o.friendDirectBets || {}; // { pocketIdx: [{ color, count }] }
    const ballSkin = o.ballSkin || "navy";
    const showHover = !!o.showHover;
    const isBoss = !!o.isBoss;

    const sx = w.shake > 0 ? (Math.random() - 0.5) * w.shake * 1.4 : 0;
    const sy = w.shake > 0 ? (Math.random() - 0.5) * w.shake * 1.4 : 0;
    const cx = w.cx + sx;
    const cy = w.cy + sy;
    const R = w.R;

    ctx.save();

    // Soft cast shadow under the entire walnut roulette table bowl
    ctx.fillStyle = "rgba(18, 12, 24, 0.45)";
    ctx.beginPath();
    ctx.arc(cx, cy + R * 0.045, R * 1.07, 0, Math.PI * 2);
    ctx.fill();

    // Ornate walnut wood outer bowl rim
    const woodGrad = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.28, R * 0.72, cx, cy, R * 1.06);
    woodGrad.addColorStop(0, "#9e623d");
    woodGrad.addColorStop(0.65, "#6b3b22");
    woodGrad.addColorStop(1, "#3b1f12");
    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(3, R * 0.022);
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gleaming outer brass bezel trim ring
    ctx.strokeStyle = "#f2c14e";
    ctx.lineWidth = Math.max(3, R * 0.018);
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.005, 0, Math.PI * 2);
    ctx.stroke();

    // 16 subtle brass rivets around the outer wooden bevel
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.fillStyle = "#ffe27d";
      ctx.strokeStyle = "#5c330c";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * R * 1.005, cy + Math.sin(a) * R * 1.005, Math.max(2.5, R * 0.013), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Recessed mahogany ball track groove (where spherical Pebble rolls!)
    const trackGrad = ctx.createRadialGradient(cx, cy, R * 0.74, cx, cy, R * 0.96);
    trackGrad.addColorStop(0, "#2f180e");
    trackGrad.addColorStop(0.38, "#6e3e26");
    trackGrad.addColorStop(0.75, "#8a5233");
    trackGrad.addColorStop(1, "#2d150b");
    ctx.fillStyle = trackGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle track highlight groove line
    ctx.strokeStyle = "rgba(255, 224, 150, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.90, 0, Math.PI * 2);
    ctx.stroke();

    // 4 Brass Diamond Deflectors on the track rim!
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI * 0.5);
      ctx.save();
      ctx.translate(cx + Math.cos(a) * R * 0.815, cy + Math.sin(a) * R * 0.815);
      ctx.rotate(a + Math.PI * 0.25);
      const s = R * 0.042;
      ctx.fillStyle = "#ffe275";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-s, -s, s * 2, s * 2, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Rotating Inner Rotor Bowl!
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(w.rotorAngle);

    // Inner brass apron ring
    ctx.fillStyle = "#d99d29";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.81, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw the 16 vividly colored Roulette Pockets!
    for (let i = 0; i < N; i++) {
      const p = RG.DATA.POCKETS[i];
      const a0 = i * ARC;
      const a1 = a0 + ARC;
      const mid = a0 + ARC * 0.5;
      const isFlamed = flames.has(i);
      const isHovered = showHover && w.hoveredPocket === i;
      const isFlashed = w.flashTimer > 0 && w.flashPocket === i;

      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * R * 0.42, Math.sin(a0) * R * 0.42);
      ctx.arc(0, 0, R * 0.785, a0, a1);
      ctx.lineTo(Math.cos(a1) * R * 0.42, Math.sin(a1) * R * 0.42);
      ctx.closePath();

      if (p.color === "red") {
        ctx.fillStyle = isFlamed ? "#ff5226" : "#e54444";
      } else if (p.color === "plum") {
        ctx.fillStyle = isFlamed ? "#8f2c24" : "#2f254f";
      } else {
        ctx.fillStyle = "#1fb07a";
      }
      ctx.fill();

      // Subtle nostalgic inner rim brightness on each pocket wedge
      const wedgeHi = ctx.createRadialGradient(0, 0, R * 0.44, 0, 0, R * 0.78);
      wedgeHi.addColorStop(0, "rgba(0,0,0,0.22)");
      wedgeHi.addColorStop(0.65, "rgba(255,255,255,0.08)");
      wedgeHi.addColorStop(1, "rgba(255,255,255,0.18)");
      ctx.fillStyle = wedgeHi;
      ctx.fill();

      if (isHovered) {
        ctx.fillStyle = "rgba(255, 240, 125, 0.34)";
        ctx.fill();
      }
      if (isFlashed) {
        const pulse = (Math.sin(time * 22) + 1) * 0.35;
        ctx.fillStyle = `rgba(255, 248, 160, ${pulse})`;
        ctx.fill();
      }

      // Gold pocket divider fret
      ctx.strokeStyle = "#f2c14e";
      ctx.lineWidth = Math.max(2, R * 0.012);
      ctx.stroke();

      // Crisp pocket number / star icon
      ctx.save();
      ctx.rotate(mid);
      ctx.translate(R * 0.695, 0);
      ctx.rotate(Math.PI * 0.5);
      ctx.fillStyle = p.color === "star" ? "#fff49e" : "#fff8eb";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.font = `900 ${Math.max(11, Math.round(R * 0.095))}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeText(p.label, 0, 0);
      ctx.fillText(p.label, 0, 0);
      ctx.restore();

      // Attached Pocket Sticker badge!
      const stId = pocketStickers[i];
      if (stId && RG.DATA.STICKER_BY_ID[stId]) {
        const st = RG.DATA.STICKER_BY_ID[stId];
        ctx.save();
        ctx.rotate(mid);
        ctx.translate(R * 0.515, 0);
        ctx.rotate(-w.rotorAngle - mid);
        ctx.fillStyle = st.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(8, R * 0.048), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = `${Math.max(10, Math.round(R * 0.055))}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = INK;
        ctx.fillText(st.icon, 0, 0.5);
        ctx.restore();
      }

      // Dragon Flame hazard glow!
      if (isFlamed) {
        ctx.save();
        ctx.rotate(mid);
        const fR = R * 0.54;
        const flick = Math.sin(time * 16 + i * 2.1) * 4;
        ctx.translate(fR, 0);
        ctx.rotate(-w.rotorAngle - mid);
        ctx.fillStyle = "#ff5b24";
        ctx.strokeStyle = "#fff176";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -11 - flick * 0.4);
        ctx.quadraticCurveTo(10, -2, 7, 7);
        ctx.quadraticCurveTo(0, 11, -7, 7);
        ctx.quadraticCurveTo(-10, -2, 0, -11 - flick * 0.4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff280";
        ctx.beginPath();
        ctx.arc(0, 2, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Direct Pocket Bet Chips placed on this wedge!
      const betCount = directBets[i] || 0;
      if (betCount > 0) {
        ctx.save();
        ctx.rotate(mid);
        ctx.translate(R * 0.58, 0);
        ctx.rotate(-w.rotorAngle - mid);
        ctx.fillStyle = "#ffe169";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(10, R * 0.056), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = `900 ${Math.max(10, Math.round(R * 0.05))}px Trebuchet MS, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(betCount > 1 ? `×${betCount}` : "●", 0, 0.5);
        ctx.restore();
      }

      // Friends' colored direct pocket bet chips on this wedge!
      const fChips = friendDirectBets[i];
      if (fChips && fChips.length) {
        fChips.forEach((fc, ci) => {
          ctx.save();
          ctx.rotate(mid);
          ctx.translate(R * (0.58 + ci * 0.045), (ci - (fChips.length - 1) * 0.5) * 16);
          ctx.rotate(-w.rotorAngle - mid);
          ctx.fillStyle = fc.color;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(8, R * 0.044), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fff";
          ctx.font = `900 ${Math.max(8, Math.round(R * 0.038))}px Trebuchet MS, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(fc.count > 1 ? fc.count : fc.initial || "●", 0, 0.5);
          ctx.restore();
        });
      }
    }

    // Inner decorative wooden cone + brass compass turret dome!
    const coneGrad = ctx.createRadialGradient(-R * 0.08, -R * 0.1, R * 0.04, 0, 0, R * 0.43);
    coneGrad.addColorStop(0, isBoss ? "#962432" : "#249c74");
    coneGrad.addColorStop(0.7, isBoss ? "#5c1422" : "#15634b");
    coneGrad.addColorStop(1, "#0f3d30");
    ctx.fillStyle = coneGrad;
    ctx.strokeStyle = "#f2c14e";
    ctx.lineWidth = Math.max(3, R * 0.02);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.425, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass spokes radiating on turret cone
    ctx.strokeStyle = "#ffe178";
    ctx.lineWidth = Math.max(2.5, R * 0.015);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * R * 0.13, Math.sin(a) * R * 0.13);
      ctx.lineTo(Math.cos(a) * R * 0.36, Math.sin(a) * R * 0.36);
      ctx.stroke();
    }

    // Center brass medallion crest
    const capGrad = ctx.createRadialGradient(-R * 0.05, -R * 0.05, 2, 0, 0, R * 0.17);
    capGrad.addColorStop(0, "#fff8cf");
    capGrad.addColorStop(0.55, "#f2b838");
    capGrad.addColorStop(1, "#9c6210");
    ctx.fillStyle = capGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.155, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Little decorative UK/Crown star in the center hub
    RG.gnomeArt.drawStar(ctx, 0, 0, R * 0.09, "#fff9dc", INK);

    ctx.restore(); // end rotating rotor

    // Draw Flame Breath Streams from Ignis Dragon to pocket!
    w.flameBeams.forEach((fb) => {
      const k = fb.life / fb.maxLife;
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = `rgba(255, 72, 26, ${k * 0.85})`;
      ctx.lineWidth = 18 * k + 6;
      ctx.beginPath();
      ctx.moveTo(fb.fx, fb.fy);
      ctx.lineTo(fb.tx, fb.ty);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 238, 120, ${k})`;
      ctx.lineWidth = 8 * k + 2;
      ctx.stroke();
      ctx.restore();
    });

    // Motion trail behind Pebble the spherical penguin ball
    if (w.ball.trail.length > 1) {
      for (let i = 1; i < w.ball.trail.length; i++) {
        const a = (i / w.ball.trail.length) * 0.48;
        ctx.fillStyle = w.ball.flappedThisSpin
          ? `rgba(128, 229, 255, ${a})`
          : `rgba(255, 246, 212, ${a})`;
        const r = Math.max(2, R * 0.05 * (i / w.ball.trail.length));
        ctx.beginPath();
        ctx.arc(w.ball.trail[i].x, w.ball.trail[i].y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw Pebble the Spherical Penguin Ball!
    const ballR = Math.max(13, R * 0.072);
    if (w.ball.active) {
      const bp = ballWorldPos(w);
      const vx = -Math.sin(w.ball.angle) * w.ball.vAngle;
      const vy = Math.cos(w.ball.angle) * w.ball.vAngle;
      const sp = Math.hypot(vx, vy);
      RG.entities.drawPenguinBall(ctx, bp.x + sx, bp.y + sy, ballR, {
        time,
        skin: ballSkin,
        rollAngle: w.ball.rollAngle,
        speed: sp / 12,
        dirX: sp > 0.1 ? vx / sp : 0,
        dirY: sp > 0.1 ? vy / sp : 0.4,
        lift: w.ball.lift,
        flapAnim: w.ball.flapAnim,
        squashX: w.ball.squashX,
        squashY: w.ball.squashY,
        happy: w.ball.happy,
        hurt: w.ball.hurt,
      });
    } else {
      // Resting Pebble sits happily right in the center waiting to be launched!
      RG.entities.drawPenguinBall(
        ctx,
        cx,
        cy - R * 0.03 + Math.sin(time * 4) * 3,
        ballR * 1.18,
        { time, skin: ballSkin, happy: true }
      );
    }

    // Star projectiles flying into Ignis on wins!
    w.starShots.forEach((s) => {
      const p = s.progress;
      const arcLift = Math.sin(p * Math.PI) * 58;
      const sxp = s.fx + (s.tx - s.fx) * p;
      const syp = s.fy + (s.ty - s.fy) * p - arcLift;
      RG.gnomeArt.drawStar(ctx, sxp, syp, 13, "#fff176", INK);
    });

    // Particles
    w.particles.forEach((p) => {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.star) {
        RG.gnomeArt.drawStar(ctx, p.x, p.y, p.size * 1.4, p.color, INK);
      } else {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    });

    // Floating crisp arcade popups!
    w.floats.forEach((f) => {
      const a = Math.min(1, (f.life / f.maxLife) * 1.8);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${Math.round(20 * f.scale)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    });

    ctx.restore();
  }

  return {
    createWheel,
    layout,
    pocketWorldPos,
    ballWorldPos,
    hitTestPocket,
    addBurst,
    addFloat,
    addFlameBeam,
    addStarShot,
    launch,
    flap,
    update,
    draw,
    applySnapshot,
    getSnapshot,
  };
})();
