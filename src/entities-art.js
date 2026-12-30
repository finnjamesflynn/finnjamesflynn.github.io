// =========================================================
// src/entities-art.js — Pebble (Spherical Penguin Ball),
//                       Ignis (Crimson Dragon) & UK Map
// =========================================================
window.RG = window.RG || {};

RG.entities = (function () {
  const INK = "#231932";

  // Penguin color skins for multiplayer friends!
  const PENGUIN_SKINS = {
    navy: { hi: "#4c72ab", mid: "#273b63", dark: "#18233f", flipper: "#2b4269", badge: "#3a78d9", label: "Pebble Blue" },
    berry: { hi: "#f57eb0", mid: "#c4356d", dark: "#731b40", flipper: "#a82d5e", badge: "#e84a8e", label: "Berry Pip" },
    mint: { hi: "#52e3be", mid: "#1c917d", dark: "#0e4d47", flipper: "#1a7d6c", badge: "#22b89a", label: "Mint Finn" },
    gold: { hi: "#ffe070", mid: "#d98b16", dark: "#784106", flipper: "#c47910", badge: "#f2ab29", label: "Sunbeam" },
  };

  // -------------------------------------------------------
  // PEBBLE — A small penguin shaped nearly like a sphere!
  // -------------------------------------------------------
  function drawPenguinBall(ctx, x, y, r, opts) {
    const o = opts || {};
    const t = o.time || 0;
    const roll = o.rollAngle || 0;
    const speed = Math.min(1, o.speed || 0);
    const dirX = o.dirX || 0;
    const dirY = o.dirY || 1;
    const flapBoost = o.flapAnim || 0; // 0..1
    const happy = !!o.happy;
    const hurt = !!o.hurt;
    const pal = PENGUIN_SKINS[o.skin] || PENGUIN_SKINS.navy;

    ctx.save();
    ctx.translate(x, y);

    // Contact shadow slightly beneath ball
    ctx.save();
    ctx.fillStyle = "rgba(25, 16, 38, 0.34)";
    ctx.beginPath();
    ctx.ellipse(r * 0.16, r * 0.42 + (o.lift || 0) * 0.45, r * 0.96, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Vertical hop lift during flap!
    ctx.translate(0, -(o.lift || 0));

    // Gentle squash & stretch + sphere tumbling tilt
    const sx = (o.squashX || 1) * (1 + flapBoost * 0.18);
    const sy = (o.squashY || 1) * (1 - flapBoost * 0.1);
    ctx.scale(sx, sy);

    // Tiny tangerine webbed feet fluttering beneath the sphere
    const kick = Math.sin(t * (10 + speed * 26)) * r * 0.16;
    ctx.fillStyle = "#ff8b2e";
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.4, r * 0.12);
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.ellipse(side * r * 0.42, r * 0.86 + kick * side, r * 0.28, r * 0.16, side * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Chubby tiny flipper wings hugging the spherical silhouette
    const flapAngle = (0.35 + flapBoost * 1.1) + Math.sin(t * (8 + speed * 28)) * (0.25 + flapBoost * 0.5);
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.88, r * 0.04);
      ctx.rotate(side * flapAngle);
      ctx.fillStyle = pal.flipper;
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.4, r * 0.12);
      ctx.beginPath();
      ctx.ellipse(side * r * 0.14, 0, r * 0.26, r * 0.46, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Main spherical body (themed penguin plum/berry/mint/gold!)
    const bodyGrad = ctx.createRadialGradient(-r * 0.34, -r * 0.38, r * 0.1, 0, 0, r * 1.08);
    bodyGrad.addColorStop(0, pal.hi);
    bodyGrad.addColorStop(0.55, pal.mid);
    bodyGrad.addColorStop(1, pal.dark);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.8, r * 0.14);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle rolling glossy face-shift so Pebble genuinely looks like a rolling sphere!
    const lookX = Math.max(-0.32, Math.min(0.32, dirX * 0.32)) * r;
    const lookY = Math.max(-0.24, Math.min(0.24, dirY * 0.22)) * r;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.clip();

    // Rotate subtle feather-tuft highlight band as sphere rolls
    ctx.save();
    ctx.rotate(roll);
    ctx.fillStyle = "rgba(145, 200, 255, 0.18)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.4, r * 0.48, r * 0.22, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Heart-like plump cream penguin face & belly mask
    ctx.translate(lookX, lookY);
    const bellyGrad = ctx.createRadialGradient(0, r * 0.05, r * 0.1, 0, r * 0.15, r * 0.78);
    bellyGrad.addColorStop(0, "#ffffff");
    bellyGrad.addColorStop(0.75, "#fff8e8");
    bellyGrad.addColorStop(1, "#d9e6f5");
    ctx.fillStyle = bellyGrad;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16, r * 0.7, r * 0.64, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.14, r * 0.34, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.14, r * 0.34, 0, Math.PI * 2);
    ctx.fill();

    // Rosy nostalgic cheeks
    ctx.fillStyle = "rgba(255, 118, 148, 0.56)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.42, r * 0.06, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.42, r * 0.06, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sparkling expressive eyes
    [-r * 0.28, r * 0.28].forEach((ex) => {
      if (happy) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1.8, r * 0.13);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(ex, -r * 0.1, r * 0.14, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (hurt) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1.6, r * 0.12);
        ctx.beginPath();
        ctx.moveTo(ex - r * 0.1, -r * 0.22);
        ctx.lineTo(ex + r * 0.1, -r * 0.02);
        ctx.moveTo(ex + r * 0.1, -r * 0.22);
        ctx.lineTo(ex - r * 0.1, -r * 0.02);
        ctx.stroke();
      } else {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex, -r * 0.12, r * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex - r * 0.05, -r * 0.17, r * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Cute rounded orange triangular penguin beak!
    ctx.fillStyle = "#ff9d2e";
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.3, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, r * 0.02);
    ctx.quadraticCurveTo(0, -r * 0.08, r * 0.18, r * 0.02);
    ctx.quadraticCurveTo(0, r * 0.26, -r * 0.18, r * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Crisp marble/sphere specular glaze dot so it clearly reads as a roulette BALL too!
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.44, r * 0.26, r * 0.13, -0.58, 0, Math.PI * 2);
    ctx.fill();

    // Little spherical crown tuft on top
    ctx.fillStyle = pal.flipper;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.4, r * 0.11);
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, -r * 0.94);
    ctx.lineTo(0, -r * 1.18);
    ctx.lineTo(r * 0.14, -r * 0.94);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // -------------------------------------------------------
  // IGNIS — The Great Crimson Dragon (Y Ddraig Goch!)
  // -------------------------------------------------------
  function drawDragon(ctx, x, y, scale, time, state) {
    const st = state || {};
    const mode = st.mode || "perched"; // perched | flying | tamed
    const breath = st.breath || 0; // 0..1 flame charge/fire
    const hurt = st.hurt || 0; // 0..1 recoil when stunned
    const lookX = st.lookX !== undefined ? st.lookX : x - 120;
    const lookY = st.lookY !== undefined ? st.lookY : y + 80;
    const wingFlap = Math.sin(time * (mode === "flying" ? 5.6 : 2.1));

    ctx.save();
    ctx.translate(x, y + Math.sin(time * 1.8) * (mode === "flying" ? 6 : 3) - hurt * 10);
    ctx.scale(scale, scale);
    if (hurt > 0.05) {
      ctx.rotate(Math.sin(time * 28) * 0.08 * hurt);
    }
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (mode === "flying") {
      // Soft altitude shadow under flying dragon on the UK Map
      ctx.save();
      ctx.translate(-22, 34);
      ctx.scale(0.88, 0.72);
      ctx.fillStyle = "rgba(25, 22, 36, 0.25)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 56, 26, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Coiled tail with spade tip (nostalgic Welsh dragon flourish!)
    const tailWag = Math.sin(time * 2.4) * 8;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(26, 24);
    ctx.bezierCurveTo(68, 42, 76, -6 + tailWag, 48, -24 + tailWag);
    ctx.stroke();
    ctx.strokeStyle = "#d63038";
    ctx.lineWidth = 12;
    ctx.stroke();
    // Tail spade tip
    ctx.fillStyle = "#ffe066";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(48, -24 + tailWag);
    ctx.lineTo(36, -34 + tailWag);
    ctx.lineTo(48, -42 + tailWag);
    ctx.lineTo(56, -30 + tailWag);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sweeping scalloped bat-dragon wings!
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * 16, -2);
      const ang = side * (0.2 + wingFlap * (mode === "flying" ? 0.55 : 0.16));
      ctx.rotate(ang);
      ctx.fillStyle = side === -1 ? "#e63c42" : "#c72834";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * 56, -42);
      ctx.quadraticCurveTo(side * 72, -16, side * 52, 6);
      ctx.quadraticCurveTo(side * 34, -4, side * 24, 18);
      ctx.quadraticCurveTo(side * 12, 8, 0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden wing membrane glow
      ctx.fillStyle = "rgba(255, 198, 92, 0.55)";
      ctx.beginPath();
      ctx.moveTo(side * 6, 0);
      ctx.lineTo(side * 45, -30);
      ctx.quadraticCurveTo(side * 36, -4, side * 14, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // Plump vivid crimson body
    const bodyGrad = ctx.createRadialGradient(-8, -4, 6, 0, 6, 40);
    bodyGrad.addColorStop(0, "#ff6852");
    bodyGrad.addColorStop(0.6, "#de2f38");
    bodyGrad.addColorStop(1, "#961b26");
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(2, 12, 28, 25, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Warm cream-gold ridged belly plates
    ctx.fillStyle = "#ffe59e";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, 17, 15, 16, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-17, 12);
    ctx.lineTo(6, 12);
    ctx.moveTo(-18, 20);
    ctx.lineTo(5, 20);
    ctx.stroke();

    // Fierce-cute dragon head & snout
    ctx.save();
    ctx.translate(-12, -18);
    if (breath > 0.1) {
      ctx.rotate(-0.18 * breath);
    }

    // Back horns
    ctx.fillStyle = "#ffe073";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    [[-4, -14, -2, -40], [10, -14, 24, -38]].forEach(([hx1, hy1, hx2, hy2]) => {
      ctx.beginPath();
      ctx.moveTo(hx1 - 4, hy1);
      ctx.quadraticCurveTo((hx1 + hx2) * 0.5, hy2 - 4, hx2, hy2);
      ctx.quadraticCurveTo(hx1 + 8, hy1 - 8, hx1 + 5, hy1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Head base
    ctx.fillStyle = breath > 0.25 ? "#ff5c38" : "#e5363d";
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 18, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Expressive snout facing left toward the roulette wheel!
    ctx.fillStyle = "#ff5b47";
    ctx.beginPath();
    ctx.ellipse(-20, 4, 15, 10, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden nostrils puffing tiny warm embers/smoke
    ctx.fillStyle = breath > 0.2 ? "#fff48a" : INK;
    ctx.beginPath();
    ctx.arc(-26, 0, 2.3, 0, Math.PI * 2);
    ctx.arc(-20, 1, 2, 0, Math.PI * 2);
    ctx.fill();

    // Animated smile / roar jaw
    if (mode === "tamed") {
      ctx.fillStyle = "rgba(255, 128, 170, 0.58)";
      ctx.beginPath();
      ctx.ellipse(-10, 8, 6, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-18, 6, 7, 0.2, Math.PI - 0.35);
      ctx.stroke();
    } else if (breath > 0.25) {
      ctx.fillStyle = "#fff176";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-24, 12, 11, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-30, 8);
      ctx.quadraticCurveTo(-18, 13, -10, 7);
      ctx.stroke();
    }

    // Tracking amber dragon eyes (or happy cute arcs if tamed!)
    const angToBall = Math.atan2(lookY - (y - 18 * scale), lookX - (x - 12 * scale));
    const pxOff = Math.cos(angToBall) * 2.8;
    const pyOff = Math.sin(angToBall) * 2.2;
    [[-6, -4], [7, -5]].forEach(([ex, ey]) => {
      if (mode === "tamed") {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ex, ey, 5.2, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (hurt > 0.25) {
        ctx.strokeStyle = "#fff5a6";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(ex - 4, ey - 4);
        ctx.lineTo(ex + 4, ey + 4);
        ctx.moveTo(ex + 4, ey - 4);
        ctx.lineTo(ex - 4, ey + 4);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#ffe55c";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 6.2, 5.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex + pxOff, ey + pyOff, 2.6, 4.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(ex + pxOff - 1.2, ey + pyOff - 1.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Cute Gnome Hat awarded to Ignis when tamed!
    if (mode === "tamed") {
      ctx.fillStyle = "#3a9be0";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-16, -16);
      ctx.quadraticCurveTo(0, -48, 22, -32);
      ctx.quadraticCurveTo(10, -24, 16, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff8e8";
      ctx.beginPath();
      ctx.ellipse(0, -16, 17, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(23, -32, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    // Cute little smoke ring puffs when idle
    if (mode === "perched" && breath < 0.1) {
      const pPhase = (time * 0.7) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - pPhase) * 0.55;
      ctx.strokeStyle = "#fff6db";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-44 - pPhase * 24, -18 - pPhase * 26, 4 + pPhase * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Stun stars orbiting head on boss recoil
    if (hurt > 0.15) {
      for (let i = 0; i < 3; i++) {
        const sa = time * 8 + (i * Math.PI * 2) / 3;
        RG.gnomeArt.drawStar(ctx, -12 + Math.cos(sa) * 28, -42 + Math.sin(sa) * 8, 7, "#fff173", INK);
      }
    }

    ctx.restore();
  }

  // -------------------------------------------------------
  // TOP-DOWN ILLUSTRATED MAP OF THE UNITED KINGDOM
  // -------------------------------------------------------
  function tracePoly(ctx, pts, tx, ty, sc) {
    if (!pts || !pts.length) return;
    ctx.beginPath();
    ctx.moveTo(tx(pts[0][0]), ty(pts[0][1]));
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(tx(pts[i][0]), ty(pts[i][1]));
    }
    ctx.closePath();
  }

  function drawMiniHill(ctx, x, y, s) {
    ctx.fillStyle = "#5c9e52";
    ctx.strokeStyle = "#2b4d2a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - s, y + s * 0.45);
    ctx.quadraticCurveTo(x, y - s * 0.9, x + s, y + s * 0.45);
    ctx.fill();
    ctx.stroke();
  }

  function drawCompassRose(ctx, cx, cy, r, t) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = "rgba(255, 246, 221, 0.88)";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.rotate(Math.sin(t * 0.6) * 0.04);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = i === 0 ? "#e54444" : "#2f5f8f";
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.24, 0);
      ctx.lineTo(0, -r * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff6dd";
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(-r * 0.24, 0);
      ctx.lineTo(0, -r * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.font = `900 ${Math.round(r * 0.42)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", 0, -r * 1.38);
    ctx.restore();
  }

  function drawUKMap(ctx, w, h, state) {
    const st = state || {};
    const t = st.time || 0;
    const currentId = st.currentStageId || "cornwall";
    const cleared = st.clearedIds || new Set();
    const selectable = st.selectableIds || new Set();
    const hoveredId = st.hoveredId || null;
    const isMini = !!st.mini;

    // Fit 0..1000 UK space cleanly inside canvas
    const pad = 14;
    const sc = Math.min((w - pad * 2) / 960, (h - pad * 2) / 960);
    const ox = (w - 1000 * sc) * 0.5;
    const oy = (h - 1000 * sc) * 0.5;
    const tx = (px) => ox + px * sc;
    const ty = (py) => oy + py * sc;

    // Vivid nostalgic cerulean ocean gradient
    const seaGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    seaGrad.addColorStop(0, "#5ad1fa");
    seaGrad.addColorStop(0.55, "#2b9fd6");
    seaGrad.addColorStop(1, "#186b9e");
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, w, h);

    // Vintage nautical rhumb lines subtly radiating across ocean
    ctx.save();
    ctx.strokeStyle = "rgba(255, 246, 221, 0.14)";
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 8]);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(tx(150), ty(760));
      ctx.lineTo(tx(150) + Math.cos(ang) * 1400 * sc, ty(760) + Math.sin(ang) * 1400 * sc);
      ctx.stroke();
    }
    ctx.restore();

    // Animated vintage sea wave dashes
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let r = 0; r < 11; r++) {
      for (let c = 0; c < 12; c++) {
        const wx = ((c * 94 + (r % 2) * 44) % 980) + Math.sin(t * 1.4 + r + c) * 6;
        const wy = 40 + r * 86;
        ctx.beginPath();
        ctx.moveTo(tx(wx), ty(wy));
        ctx.quadraticCurveTo(tx(wx + 12), ty(wy - 6), tx(wx + 24), ty(wy));
        ctx.stroke();
      }
    }
    ctx.restore();

    // Coastal turquoise shallow halo around Great Britain & Northern Ireland
    const uk = RG.DATA.UK_MAP;
    ctx.save();
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(150, 244, 255, 0.52)";
    ctx.lineWidth = 24 * sc;
    tracePoly(ctx, uk.greatBritain, tx, ty, sc);
    ctx.stroke();
    tracePoly(ctx, uk.northernIreland, tx, ty, sc);
    ctx.stroke();
    ctx.restore();

    // Neighboring faded coastlines (Ireland & France corner) for instant geographical recognition
    ctx.save();
    ctx.fillStyle = "rgba(224, 232, 200, 0.45)";
    ctx.strokeStyle = "rgba(35, 25, 50, 0.38)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    tracePoly(ctx, uk.irelandMist, tx, ty, sc);
    ctx.fill();
    ctx.stroke();
    tracePoly(ctx, uk.franceMist, tx, ty, sc);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Drop shadow behind United Kingdom islands
    ctx.save();
    ctx.translate(4 * sc, 7 * sc);
    ctx.fillStyle = "rgba(18, 52, 82, 0.42)";
    tracePoly(ctx, uk.greatBritain, tx, ty, sc);
    ctx.fill();
    tracePoly(ctx, uk.northernIreland, tx, ty, sc);
    ctx.fill();
    uk.islands.forEach((isl) => {
      tracePoly(ctx, isl, tx, ty, sc);
      ctx.fill();
    });
    ctx.restore();

    // GREAT BRITAIN base vivid meadow green
    const gbGrad = ctx.createLinearGradient(tx(380), ty(140), tx(720), ty(880));
    gbGrad.addColorStop(0, "#75cc7c");
    gbGrad.addColorStop(0.45, "#a3e072");
    gbGrad.addColorStop(1, "#e8d67b");
    ctx.save();
    ctx.lineJoin = "round";
    tracePoly(ctx, uk.greatBritain, tx, ty, sc);
    ctx.fillStyle = gbGrad;
    ctx.fill();

    // Clip regional pastel tints inside GB (Scotland, Wales)
    ctx.save();
    ctx.clip();
    tracePoly(ctx, uk.scotlandTint, tx, ty, sc);
    ctx.fillStyle = "rgba(96, 178, 138, 0.48)";
    ctx.fill();
    tracePoly(ctx, uk.walesTint, tx, ty, sc);
    ctx.fillStyle = "rgba(244, 152, 128, 0.36)";
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, 3.8 * sc);
    ctx.stroke();

    // NORTHERN IRELAND (bright sunlit clover so it pops clearly as part of UK!)
    tracePoly(ctx, uk.northernIreland, tx, ty, sc);
    ctx.fillStyle = "#8de087";
    ctx.fill();
    ctx.stroke();

    // Smaller British Isles
    uk.islands.forEach((isl) => {
      tracePoly(ctx, isl, tx, ty, sc);
      ctx.fillStyle = "#91dc82";
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, 2.8 * sc);
      ctx.stroke();
    });
    ctx.restore();

    // Charming hand-drawn miniature hills/peaks (Highlands, Pennines, Snowdonia)
    [
      [475, 220, 14], [525, 268, 13], [462, 316, 14], // Scottish Highlands
      [548, 494, 12], [534, 534, 11],                 // Pennines / Lakes
      [438, 668, 12], [442, 608, 13],                 // Wales / Snowdonia
    ].forEach(([hx, hy, hs]) => drawMiniHill(ctx, tx(hx), ty(hy), hs * sc));

    // Tiny sea & country labels (hidden on mini map so silhouette pops!)
    if (!isMini) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(35, 25, 50, 0.56)";
      ctx.font = `800 ${Math.max(9, Math.round(18 * sc))}px Georgia, serif`;
      ctx.fillText("SCOTLAND", tx(506), ty(312));
      ctx.fillText("ENGLAND", tx(596), ty(672));
      ctx.fillText("WALES", tx(442), ty(692));
      ctx.font = `800 ${Math.max(8, Math.round(13 * sc))}px Georgia, serif`;
      ctx.fillText("N. IRELAND", tx(336), ty(474));
      ctx.fillStyle = "rgba(255, 246, 221, 0.72)";
      ctx.font = `italic 700 ${Math.max(9, Math.round(17 * sc))}px Georgia, serif`;
      ctx.fillText("North Sea", tx(760), ty(390));
      ctx.fillText("Irish Sea", tx(392), ty(564));
      ctx.fillText("Atlantic", tx(198), ty(310));
      ctx.fillText("English Channel", tx(565), ty(912));
      ctx.restore();
    }

    // Expedition Route Paths
    const nodes = [];
    RG.DATA.STAGES.forEach((stage) => {
      stage.next.forEach((nextId) => {
        const dest = RG.DATA.STAGE_BY_ID[nextId];
        if (!dest) return;
        const isActiveRoute = stage.id === currentId && selectable.has(nextId);
        const isTraveled = cleared.has(stage.id) && (cleared.has(nextId) || nextId === currentId);
        ctx.save();
        ctx.beginPath();
        const mx = (stage.x + dest.x) * 0.5 + (stage.id === "lochness" && nextId === "snowdonia" ? -70 : 12);
        const my = (stage.y + dest.y) * 0.5;
        ctx.moveTo(tx(stage.x), ty(stage.y));
        ctx.quadraticCurveTo(tx(mx), ty(my), tx(dest.x), ty(dest.y));
        ctx.lineCap = "round";
        if (isActiveRoute) {
          ctx.strokeStyle = "#fff5a6";
          ctx.lineWidth = Math.max(3, 6 * sc);
          ctx.setLineDash([10 * sc, 8 * sc]);
          ctx.lineDashOffset = -t * 28 * sc;
        } else if (isTraveled) {
          ctx.strokeStyle = "#26b36e";
          ctx.lineWidth = Math.max(2.5, 5 * sc);
        } else {
          ctx.strokeStyle = "rgba(35, 25, 50, 0.35)";
          ctx.lineWidth = Math.max(1.8, 3.5 * sc);
          ctx.setLineDash([6 * sc, 7 * sc]);
        }
        ctx.stroke();
        ctx.restore();
      });
    });

    // Stage Location Pins
    RG.DATA.STAGES.forEach((stage) => {
      const px = tx(stage.x);
      const py = ty(stage.y);
      const isCur = stage.id === currentId;
      const isDone = cleared.has(stage.id);
      const isSel = selectable.has(stage.id);
      const isHov = hoveredId === stage.id;
      const pinR = Math.max(10, (stage.isBoss ? 22 : 16) * sc) * (isHov ? 1.18 : 1);

      nodes.push({ id: stage.id, stage, x: px, y: py, r: pinR + 8 });

      // Pulsing ring for selectable stops!
      if (isSel) {
        const pulse = (Math.sin(t * 5) + 1) * 0.5;
        ctx.save();
        ctx.strokeStyle = "#ffe55c";
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = 0.85 - pulse * 0.45;
        ctx.beginPath();
        ctx.arc(px, py, pinR + (5 + pulse * 10) * sc, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Pin fill color
      ctx.save();
      ctx.fillStyle = stage.isBoss
        ? "#ff4747"
        : isCur
          ? "#3ab6ff"
          : isDone
            ? "#3dd489"
            : isSel
              ? "#ffe059"
              : "#efe0be";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, pinR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner glyph
      ctx.fillStyle = stage.isBoss || isCur ? "#fff8ea" : INK;
      ctx.font = `900 ${Math.max(10, Math.round(pinR * 0.92))}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (isDone) ctx.fillText("✓", px, py + 1);
      else if (stage.isBoss) {
        // Draw tiny golden dragon-crown emblem instead of OS emoji for consistent style!
        ctx.fillStyle = "#ffe55c";
        ctx.beginPath();
        ctx.moveTo(px - pinR * 0.48, py + pinR * 0.34);
        ctx.lineTo(px - pinR * 0.56, py - pinR * 0.24);
        ctx.lineTo(px - pinR * 0.18, py + pinR * 0.04);
        ctx.lineTo(px, py - pinR * 0.44);
        ctx.lineTo(px + pinR * 0.18, py + pinR * 0.04);
        ctx.lineTo(px + pinR * 0.56, py - pinR * 0.24);
        ctx.lineTo(px + pinR * 0.48, py + pinR * 0.34);
        ctx.closePath();
        ctx.fill();
      } else ctx.fillText(stage.tier + 1, px, py + 1);

      // Tiny pill city label (hidden on mini map)
      if (!isMini) {
        const labelY = py + pinR + 12 * sc;
        ctx.font = `800 ${Math.max(10, Math.round(16 * sc))}px Trebuchet MS, sans-serif`;
        const tw = ctx.measureText(stage.name).width;
        ctx.fillStyle = isHov || isSel || isCur ? "#fff7d9" : "rgba(255, 246, 221, 0.88)";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        const bw = tw + 10;
        const bh = Math.max(15, 20 * sc);
        ctx.beginPath();
        ctx.roundRect(px - bw / 2, labelY - bh / 2, bw, bh, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.fillText(stage.name, px, labelY + 0.5);
      }
      ctx.restore();
    });

    // Draw Pebble the Spherical Penguin hopping at the current location!
    const curStage = RG.DATA.STAGE_BY_ID[currentId];
    if (curStage) {
      drawPenguinBall(
        ctx,
        tx(curStage.x),
        ty(curStage.y) - 24 * sc - Math.abs(Math.sin(t * 4)) * 7 * sc,
        Math.max(9, 15 * sc),
        { time: t, happy: cleared.has(currentId) }
      );
    }

    // Animated Crimson Dragon circling gracefully above Wales / Snowdonia!
    const dAng = t * 0.55;
    const dx = tx(380 + Math.cos(dAng) * 145);
    const dy = ty(600 + Math.sin(dAng) * 78);
    drawDragon(ctx, dx, dy, Math.max(0.32, 0.52 * sc), t, {
      mode: "flying",
      lookX: tx(422),
      lookY: ty(626),
    });

    // Drifting nostalgic cream clouds
    ctx.save();
    ctx.fillStyle = "rgba(255, 250, 236, 0.62)";
    [
      [(t * 14) % 1060 - 60, 150, 32],
      [(t * 10 + 480) % 1060 - 60, 740, 28],
      [(t * 18 + 260) % 1060 - 60, 380, 22],
    ].forEach(([cx, cy, cr]) => {
      ctx.beginPath();
      ctx.arc(tx(cx), ty(cy), cr * sc, 0, Math.PI * 2);
      ctx.arc(tx(cx + cr * 0.8), ty(cy - cr * 0.2), cr * 0.8 * sc, 0, Math.PI * 2);
      ctx.arc(tx(cx + cr * 1.5), ty(cy + cr * 0.1), cr * 0.68 * sc, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Vintage Compass Rose
    if (!isMini) {
      drawCompassRose(ctx, tx(150), ty(760), Math.max(24, 52 * sc), t);
    }

    // Ornate corner cartouche badge
    if (!isMini) {
      ctx.save();
      ctx.fillStyle = "rgba(255, 246, 221, 0.94)";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      const cw = Math.max(128, 220 * sc);
      const ch = Math.max(38, 56 * sc);
      ctx.beginPath();
      ctx.roundRect(w - cw - 16, 14, cw, ch, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#9c282c";
      ctx.font = `900 ${Math.max(11, Math.round(18 * sc))}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillText("BRITANNIA ISLES", w - cw / 2 - 16, 14 + ch * 0.44);
      ctx.fillStyle = "#5c3b21";
      ctx.font = `700 ${Math.max(8, Math.round(12 * sc))}px Trebuchet MS, sans-serif`;
      ctx.fillText("Choose your next wheel stop", w - cw / 2 - 16, 14 + ch * 0.78);
      ctx.restore();
    }

    return nodes;
  }

  return { drawPenguinBall, drawDragon, drawUKMap, PENGUIN_SKINS };
})();
