// =========================================================
// src/gnomes-art.js — Vivid 90s Cel-Shaded Anime Gnome Renderer
// =========================================================
window.RG = window.RG || {};

RG.gnomeArt = (function () {
  const INK = "#231932";

  function drawStar(ctx, x, y, r, color, stroke) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? r : r * 0.36;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(1, r * 0.16);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAccessory(ctx, acc, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (acc === "strawberry") {
      ctx.fillStyle = "#ff3f5f";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(9, -5, 7, 5);
      ctx.quadraticCurveTo(0, 12, -7, 5);
      ctx.quadraticCurveTo(-9, -5, 0, -6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#48c768";
      ctx.beginPath();
      ctx.ellipse(-3, -6, 4.2, 2.2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(3, -6, 4.2, 2.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff19e";
      [[-2.5, 0], [2.5, 1], [0, 4.5]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 1, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (acc === "bell") {
      ctx.rotate(Math.sin(t * 4) * 0.12);
      ctx.fillStyle = "#ffe054";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, Math.PI, 0);
      ctx.lineTo(8, 7);
      ctx.lineTo(-8, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ff9933";
      ctx.beginPath();
      ctx.arc(0, 8, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (acc === "teacup") {
      ctx.fillStyle = "#fff9ec";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, -3);
      ctx.lineTo(7, -3);
      ctx.quadraticCurveTo(6, 7, 0, 7);
      ctx.quadraticCurveTo(-6, 7, -7, -3);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(7.5, 1.5, 3, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = "#9be0b5";
      ctx.fillRect(-5.5, -1, 11, 2.2);
    } else if (acc === "stars") {
      drawStar(ctx, -4, 0, 7, "#fff173", INK);
      drawStar(ctx, 6, -4, 5, "#ff87d1", INK);
    } else if (acc === "thistle") {
      ctx.fillStyle = "#3ba86b";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e058b0";
      ctx.beginPath();
      ctx.moveTo(-6, 1);
      ctx.lineTo(-4, -8);
      ctx.lineTo(-1, -4);
      ctx.lineTo(1, -10);
      ctx.lineTo(3.5, -4);
      ctx.lineTo(6.5, -7);
      ctx.lineTo(5.5, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (acc === "shell") {
      ctx.fillStyle = "#a3f7f2";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 3, 8, Math.PI, 0);
      ctx.lineTo(3, 8);
      ctx.lineTo(-3, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(0, 7);
      ctx.moveTo(-4.5, -2.5);
      ctx.lineTo(-1.5, 7);
      ctx.moveTo(4.5, -2.5);
      ctx.lineTo(1.5, 7);
      ctx.stroke();
    } else if (acc === "berry") {
      ctx.fillStyle = "#fff4dc";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 1, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e83b5c";
      ctx.beginPath();
      ctx.arc(-2.5, 0, 2.8, 0, Math.PI * 2);
      ctx.arc(3, 2, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (acc === "pearl") {
      const g = ctx.createRadialGradient(-2, -2, 1, 0, 0, 7);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.55, "#c5efff");
      g.addColorStop(1, "#6ea2eb");
      ctx.fillStyle = g;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawStar(ctx, 5, -5, 4.5, "#fff8b8", null);
    } else if (acc === "horns") {
      ctx.fillStyle = "#ffd966";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * 6, 4);
        ctx.quadraticCurveTo(dir * 16, -2, dir * 13, -12);
        ctx.quadraticCurveTo(dir * 7, -6, dir * 2, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (acc === "halo") {
      ctx.translate(0, -18 + Math.sin(t * 3.2) * 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#fff18a";
      ctx.lineWidth = 2.6;
      ctx.stroke();
    } else if (acc === "anchor") {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(0, 7);
      ctx.moveTo(-5, -3);
      ctx.lineTo(5, -3);
      ctx.arc(0, 2, 6, 0.25, Math.PI - 0.25);
      ctx.stroke();
      ctx.strokeStyle = "#ffe066";
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (acc === "crown") {
      ctx.fillStyle = "#ffe04a";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(-11, -5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(0, -9);
      ctx.lineTo(4, 0);
      ctx.lineTo(11, -5);
      ctx.lineTo(10, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ff4d7d";
      ctx.beginPath();
      ctx.arc(0, 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawAnimeEye(ctx, x, y, r, color, blink, wink, side) {
    ctx.save();
    ctx.translate(x, y);
    if (blink || (wink && side > 0)) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 0.85, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
      return;
    }
    // White sclera
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.88, r * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rich vertical gradient iris
    const g = ctx.createLinearGradient(0, -r * 0.8, 0, r * 0.9);
    g.addColorStop(0, INK);
    g.addColorStop(0.32, color);
    g.addColorStop(1, "#ffeff8");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.08, r * 0.66, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.05, r * 0.34, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big glossy anime highlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.34, r * 0.28, r * 0.22, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.26, r * 0.36, r * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Bold upper eyelash arc
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.96, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.restore();
  }

  function drawGnome(ctx, gnome, x, y, radius, opts) {
    const o = opts || {};
    const t = o.time || 0;
    const cheer = o.cheer || 0; // 0..1 bounce on trigger!
    const locked = !!o.locked;
    const scale = radius / 44;
    const blinkCycle = (t * 0.85 + gnome.id.charCodeAt(0) * 0.37) % 4.6;
    const blinking = !locked && blinkCycle > 4.44;
    const bob = locked ? 0 : Math.sin(t * 2.6 + gnome.id.charCodeAt(1)) * 2.2 - cheer * 14;

    ctx.save();
    ctx.translate(x, y + bob * scale);
    ctx.scale(scale * (1 + cheer * 0.12), scale * (1 - cheer * 0.06));
    if (cheer > 0.1) {
      ctx.rotate(Math.sin(t * 24) * 0.11 * cheer);
    }
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (locked) {
      ctx.filter = "brightness(0) opacity(0.32)";
    }

    // Back hair layers
    if (gnome.hairStyle === "twintails") {
      [-1, 1].forEach((side) => {
        ctx.fillStyle = gnome.hairColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(side * 27, 9 + Math.sin(t * 3 + side) * 2, 11, 20, side * -0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (gnome.hairStyle === "braids") {
      [-1, 1].forEach((side) => {
        ctx.fillStyle = gnome.hairColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        [2, 12, 22].forEach((by, i) => {
          ctx.beginPath();
          ctx.arc(side * (23 + i * 2), by, 7.5 - i * 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      });
    } else if (gnome.hairStyle === "cloud") {
      ctx.fillStyle = gnome.hairColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      [[-24, 2, 13], [24, 2, 13], [-21, 16, 11], [21, 16, 11]].forEach(([hx, hy, hr]) => {
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    // Tiny cozy tunic shoulders
    ctx.fillStyle = gnome.tunic;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 32, 22, 15, 0, Math.PI, 0, true);
    ctx.lineTo(22, 36);
    ctx.quadraticCurveTo(0, 44, -22, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Scarf collar trim
    ctx.fillStyle = gnome.trimColor;
    ctx.beginPath();
    ctx.ellipse(0, 24, 17, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rounded cute chibi anime head
    ctx.fillStyle = gnome.skin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 5, 22.5, 20.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy nostalgic cheek blush + anime hatch marks
    [-12.5, 12.5].forEach((bx) => {
      ctx.save();
      ctx.fillStyle = "rgba(255, 102, 136, 0.48)";
      ctx.beginPath();
      ctx.ellipse(bx, 11.5, 5.2, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(232, 69, 105, 0.55)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bx - 2, 10.5);
      ctx.lineTo(bx - 3.2, 13);
      ctx.moveTo(bx + 1.5, 10.5);
      ctx.lineTo(bx + 0.3, 13);
      ctx.stroke();
      ctx.restore();
    });

    // Optional fluffy gnome beard for elder gnomes (keeps eyes totally visible!)
    if (gnome.beard) {
      ctx.fillStyle = "#fff8eb";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-15, 15);
      ctx.quadraticCurveTo(-18, 30, -8, 32);
      ctx.quadraticCurveTo(0, 39, 8, 32);
      ctx.quadraticCurveTo(18, 30, 15, 15);
      ctx.quadraticCurveTo(0, 22, -15, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cute mustache wings
      ctx.fillStyle = "#fffdf6";
      ctx.beginPath();
      ctx.ellipse(-6, 16.5, 6.2, 3.2, 0.16, 0, Math.PI * 2);
      ctx.ellipse(6, 16.5, 6.2, 3.2, -0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Big glossy anime eyes
    const wink = gnome.mouth === "wink" && !blinking;
    drawAnimeEye(ctx, -9.2, 5.2, 5.8, gnome.eyeColor, blinking, wink, -1);
    drawAnimeEye(ctx, 9.2, 5.2, 5.8, gnome.eyeColor, blinking, wink, 1);

    // Cute tiny button nose
    ctx.fillStyle = gnome.beard ? "#f5aa92" : "rgba(218, 124, 112, 0.55)";
    ctx.beginPath();
    ctx.arc(0, 10.2, gnome.beard ? 3.2 : 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Expressive anime mouth
    if (!gnome.beard) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      if (gnome.mouth === "cat") {
        ctx.beginPath();
        ctx.moveTo(-4.5, 15);
        ctx.quadraticCurveTo(-2.2, 18.2, 0, 15.6);
        ctx.quadraticCurveTo(2.2, 18.2, 4.5, 15);
        ctx.stroke();
      } else if (gnome.mouth === "open" || cheer > 0.35) {
        ctx.fillStyle = "#e85478";
        ctx.beginPath();
        ctx.arc(0, 14.8, 3.8, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 13.8, 4.2, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }

    // Hair bangs peeking cleanly under the gnome hat brim
    ctx.fillStyle = gnome.hairColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    if (gnome.hairStyle === "spiky") {
      ctx.beginPath();
      ctx.moveTo(-23, 0);
      ctx.lineTo(-17, -9);
      ctx.lineTo(-10, -2);
      ctx.lineTo(-3, -10);
      ctx.lineTo(4, -2);
      ctx.lineTo(12, -10);
      ctx.lineTo(19, -2);
      ctx.lineTo(24, 1);
      ctx.lineTo(21, -13);
      ctx.lineTo(-21, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-24, 4);
      ctx.quadraticCurveTo(-22, -12, -12, -11);
      ctx.quadraticCurveTo(-5, -1, 0, -6);
      ctx.quadraticCurveTo(7, -1, 13, -11);
      ctx.quadraticCurveTo(23, -12, 24, 4);
      ctx.quadraticCurveTo(23, -16, 0, -16);
      ctx.quadraticCurveTo(-23, -16, -24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Iconic tall drooping pointed Gnome Hat!
    const droop = Math.sin(t * 2 + gnome.id.length) * 3.5;
    const hatGrad = ctx.createLinearGradient(-22, -46, 24, -6);
    hatGrad.addColorStop(0, gnome.hatColor);
    hatGrad.addColorStop(0.68, gnome.hatColor);
    hatGrad.addColorStop(1, gnome.hatShade);
    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-25, -7);
    ctx.quadraticCurveTo(-18, -38, 2, -44);
    ctx.quadraticCurveTo(22, -48 + droop * 0.4, 28, -28 + droop);
    ctx.quadraticCurveTo(18, -24, 25, -7);
    ctx.quadraticCurveTo(0, -14, -25, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft glossy cel-highlight strip on hat
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    ctx.beginPath();
    ctx.ellipse(-7, -25, 4.5, 11, 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Fuzzy pom-pom tip on drooping hat
    ctx.fillStyle = gnome.trimColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(28, -27 + droop, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cozy stitched hat brim band
    ctx.fillStyle = gnome.trimColor;
    ctx.beginPath();
    ctx.ellipse(0, -8.5, 25.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Theme accessory pinned to the gnome hat!
    if (!locked) {
      drawAccessory(
        ctx,
        gnome.accessory,
        gnome.accessory === "halo" || gnome.accessory === "crown" ? 0 : -11,
        gnome.accessory === "crown" ? -26 : -21,
        gnome.accessory === "horns" ? 1.1 : 0.92,
        t
      );
    }

    // Sparkles on cheer trigger!
    if (cheer > 0.08 && !locked) {
      drawStar(ctx, -30, -24, 7 * cheer, "#fff275", INK);
      drawStar(ctx, 29, -4, 6 * cheer, "#ff87d1", INK);
    }

    ctx.restore();
  }

  // Convenience helper to stamp a crisp anime gnome portrait onto any DOM canvas
  function paintPortraitCanvas(canvas, gnome, locked) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.width;
    const h = canvas.height;
    // Keep visual CSS size consistent if not already scaled
    if (!canvas.dataset.dprReady) {
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.dataset.dprReady = "1";
    }
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Subtle nostalgic sunburst aura behind unlocked gnomes
    if (!locked) {
      const cx = w / 2;
      const cy = h * 0.56;
      const rays = 10;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = gnome.rarity === "legend"
        ? "rgba(255, 206, 70, 0.25)"
        : gnome.rarity === "rare"
          ? "rgba(240, 100, 178, 0.18)"
          : "rgba(94, 198, 255, 0.18)";
      for (let i = 0; i < rays; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const a0 = (i / rays) * Math.PI * 2;
        const a1 = a0 + Math.PI / rays;
        ctx.arc(0, 0, w * 0.9, a0, a1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawGnome(ctx, gnome, w / 2, h * 0.58, Math.min(w, h) * 0.44, {
      time: 0.4,
      locked: !!locked,
    });
    ctx.restore();
  }

  return { drawGnome, paintPortraitCanvas, drawStar };
})();
