/* v87h: strengthened chrome sweep (main + reverse), star diffraction, ring-tangent stardust.
   v87e: 1980s space-film title motion layer over retro-bg-orbit.
   Chrome specular sweep masked by the real chrome rings, dual four-point star
   diffraction breathing, two-depth drifting micro-stars, live 35mm grain.
   Registered to the background image with the same cover / position mapping. */
(function () {
  "use strict";
  var layer = document.querySelector(".retro-bg-layer");
  var imgEl = document.querySelector(".retro-bg-image");
  var canvas = document.getElementById("retroFx");
  if (!layer || !imgEl || !canvas) return;
  var ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var IW = 1280, IH = 720;
  var STARS = [[916 / IW, 348 / IH], [625 / IW, 565 / IH]];

  // Chrome mask from the background itself: bright, low-saturation pixels = liquid chrome.
  var mask = document.createElement("canvas");
  mask.width = IW; mask.height = IH;
  var mctx = mask.getContext("2d");
  var maskReady = false;
  var src = new Image();
  src.onload = function () {
    mctx.drawImage(src, 0, 0, IW, IH);
    var d;
    try { d = mctx.getImageData(0, 0, IW, IH); } catch (e) { return; }
    var p = d.data;
    for (var i = 0; i < p.length; i += 4) {
      var r = p[i], g = p[i + 1], b = p[i + 2];
      var lum = 0.3 * r + 0.55 * g + 0.15 * b;
      var sat = Math.max(r, g, b) - Math.min(r, g, b);
      var a = (lum - 110) / 110; a = a < 0 ? 0 : a > 1 ? 1 : a;
      var s = 1 - (sat - 40) / 70; s = s < 0 ? 0 : s > 1 ? 1 : s;
      p[i] = 255; p[i + 1] = 255; p[i + 2] = 255;
      p[i + 3] = Math.round(255 * a * s);
    }
    mctx.putImageData(d, 0, 0);
    maskReady = true;
  };
  src.src = "./assets/retro-bg-orbit.webp?v=89b";

  // Sweep light buffer (image space), masked by chrome.
  var sweep = document.createElement("canvas");
  sweep.width = IW; sweep.height = IH;
  var sctx = sweep.getContext("2d");

  // Grain tiles
  var grains = [];
  for (var gi = 0; gi < 6; gi++) {
    var gc = document.createElement("canvas"); gc.width = 192; gc.height = 192;
    var g = gc.getContext("2d");
    var gd = g.createImageData(192, 192);
    for (var k = 0; k < gd.data.length; k += 4) {
      var v = Math.random();
      var c = v > 0.5 ? 255 : 0;
      gd.data[k] = gd.data[k + 1] = gd.data[k + 2] = c;
      gd.data[k + 3] = Math.round(Math.abs(v - 0.5) * 2 * 255 * (Math.random() < 0.35 ? 1 : 0.45));
    }
    g.putImageData(gd, 0, 0);
    grains.push(gc);
  }

  // Micro stars: two depths
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  var R = rng(87);
  var starsFar = [], starsNear = [];
  for (var i = 0; i < 150; i++) starsFar.push({ x: R(), y: R(), r: 0.35 + R() * 0.45, ph: R() * 6.28, sp: 0.6 + R() * 1.2, a: 0.25 + R() * 0.4 });
  for (var j = 0; j < 46; j++) starsNear.push({ x: R(), y: R(), r: 0.8 + R() * 0.8, ph: R() * 6.28, sp: 0.4 + R() * 0.9, a: 0.35 + R() * 0.45 });

  var W = 0, H = 0, dpr = 1, mobile = false;
  var map = { ox: 0, oy: 0, sw: 1, sh: 1 };

  function pct(v, total) {
    v = (v || "").trim();
    if (v.slice(-1) === "%") return parseFloat(v) / 100;
    if (v.slice(-2) === "px") return total ? parseFloat(v) / total : 0;
    return 0.5;
  }

  function computeMap() {
    var bw = canvas.offsetWidth, bh = canvas.offsetHeight;
    if (!bw || !bh) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    if (canvas.width !== Math.round(bw * dpr) || canvas.height !== Math.round(bh * dpr)) {
      canvas.width = Math.round(bw * dpr); canvas.height = Math.round(bh * dpr);
    }
    W = bw; H = bh;
    mobile = window.innerWidth <= 860;
    var cs = getComputedStyle(imgEl);
    var size = cs.backgroundSize.split(" ");
    var sw, sh;
    var s0 = size[0], s1 = size[1] || "auto";
    if (s0 === "cover") {
      var sc = Math.max(bw / IW, bh / IH); sw = IW * sc; sh = IH * sc;
    } else if (s0 === "contain") {
      var sc2 = Math.min(bw / IW, bh / IH); sw = IW * sc2; sh = IH * sc2;
    } else {
      if (s0.slice(-1) === "%") sw = bw * parseFloat(s0) / 100; else if (s0 === "auto") sw = 0; else sw = parseFloat(s0);
      if (s1 === "auto") sh = sw * IH / IW; else if (s1.slice(-1) === "%") sh = bh * parseFloat(s1) / 100; else sh = parseFloat(s1);
      if (!sw) sw = sh * IW / IH;
    }
    var pos = cs.backgroundPosition.split(" ");
    var px = pct(pos[0], bw - sw), py = pct(pos[1] || "50%", bh - sh);
    map.ox = (bw - sw) * px; map.oy = (bh - sh) * py; map.sw = sw; map.sh = sh;
  }
  computeMap();
  window.addEventListener("resize", computeMap);
  if (window.ResizeObserver) new ResizeObserver(computeMap).observe(canvas);

  function ix(u) { return map.ox + u * map.sw; }
  function iy(v) { return map.oy + v * map.sh; }
  function scrollFade() {
    var s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--retro-scroll")) || 0;
    return Math.max(0, 1 - s * 0.95);
  }
  // keep left copy area clean: fade by viewport x
  function leftFade(x) {
    var f = mobile ? 0.55 : 0.0;
    var a = mobile ? 0.0 : W * 0.30, b = mobile ? W * 0.2 : W * 0.56;
    var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t;
    t = t * t * (3 - 2 * t);
    return f + (1 - f) * t;
  }

  // Sweep heads travel in IMAGE space along a diagonal path crossing the ring system.
  // v87h: main sweep (silver-white core + electric violet + champagne) travels faster and brighter;
  // a narrower reverse secondary sweep crosses it for metallic speed contrast.
  var heads = [
    { period: 8.0, phase: 0.00, width: 130, tint: [255, 255, 255], gain: 1.00, dir: 1 },
    { period: 8.0, phase: 0.075, width: 250, tint: [186, 160, 255], gain: 0.70, dir: 1 },
    { period: 8.0, phase: -0.075, width: 210, tint: [248, 214, 160], gain: 0.58, dir: 1 },
    { period: 12.5, phase: 0.35, width: 70, tint: [255, 255, 255], gain: 0.85, dir: -1 },
    { period: 12.5, phase: 0.40, width: 150, tint: [214, 190, 255], gain: 0.45, dir: -1 },
    { period: 15.0, phase: 0.80, width: 95, tint: [244, 150, 200], gain: 0.40, dir: 1 }
  ];

  function drawSweep(t) {
    if (!maskReady) return;
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalCompositeOperation = "source-over";
    sctx.clearRect(0, 0, IW, IH);
    // direction of travel: along the ring's long axis (lower-left -> upper-right), rotated band
    var ang = -32 * Math.PI / 180; // band is perpendicular to travel direction
    var dx = Math.cos(ang), dy = Math.sin(ang); // travel axis
    var L = 1500;
    for (var h = 0; h < heads.length; h++) {
      var hd = heads[h];
      var u = ((hd.dir * t / hd.period + hd.phase) % 1 + 1) % 1;
      // ease so the light lingers slightly while crossing the bright front ring
      var p = -0.25 + u * 1.5;
      var cx = 560 + p * 820, cy = 640 - p * 560;
      sctx.save();
      sctx.translate(cx, cy);
      sctx.rotate(ang + Math.PI / 2);
      var grd = sctx.createLinearGradient(-hd.width, 0, hd.width, 0);
      var c = hd.tint;
      var col = function (a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; };
      grd.addColorStop(0, col(0));
      grd.addColorStop(0.35, col(hd.gain * 0.22));
      grd.addColorStop(0.5, col(hd.gain));
      grd.addColorStop(0.65, col(hd.gain * 0.22));
      grd.addColorStop(1, col(0));
      sctx.fillStyle = grd;
      sctx.fillRect(-hd.width, -L / 2, hd.width * 2, L);
      sctx.restore();
    }
    // slow breathing of the whole chrome sheen
    sctx.globalCompositeOperation = "destination-in";
    sctx.drawImage(mask, 0, 0);
    sctx.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 1;
    ctx.drawImage(sweep, map.ox, map.oy, map.sw, map.sh);
    // second pass: lift the brightest chrome peaks into a hotter mirror highlight
    ctx.globalAlpha = 0.55;
    ctx.drawImage(sweep, map.ox, map.oy, map.sw, map.sh);
    ctx.restore();
  }

  function drawStarDiffraction(t, idx) {
    var sx = ix(STARS[idx][0]), sy = iy(STARS[idx][1]);
    if (sx < -120 || sx > W + 120 || sy < -120 || sy > H + 120) return;
    var scale = map.sw / IW;
    var ph = idx * 2.3;
    // v87h: deeper, crisper breathing + slow micro-angle halo shimmer + core pulse
    var breathe = 0.5 + 0.5 * Math.sin(t * 1.05 + ph);
    var tw = 0.5 + 0.5 * Math.sin(t * 2.9 + ph * 1.7) * Math.sin(t * 1.45 + ph);
    var shimmer = 0.5 + 0.5 * Math.sin(t * 0.55 + ph * 0.8);
    var pulse = Math.pow(0.5 + 0.5 * Math.sin(t * 1.7 + ph), 3);
    var len = (idx ? 62 : 80) * scale * (0.58 + 0.62 * breathe);
    var a = Math.min(1, 0.42 + 0.50 * breathe + 0.14 * tw);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(sx, sy);
    var hr = len * (1.15 + 0.25 * shimmer);
    var halo = ctx.createRadialGradient(0, 0, 0, 0, 0, hr);
    halo.addColorStop(0, "rgba(240,234,255," + (0.38 + 0.26 * breathe).toFixed(3) + ")");
    halo.addColorStop(0.22, "rgba(170,140,252," + (0.18 + 0.12 * breathe + 0.05 * shimmer).toFixed(3) + ")");
    halo.addColorStop(0.6, "rgba(244,140,190," + (0.06 + 0.05 * breathe).toFixed(3) + ")");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, hr, 0, 6.2832); ctx.fill();
    var rot = Math.sin(t * 0.25 + ph) * 0.05;
    for (var pass = 0; pass < 2; pass++) {
      ctx.save();
      ctx.rotate(rot + (pass ? Math.PI / 4 + shimmer * 0.03 : 0));
      var L2 = pass ? len * 0.40 : len;
      var al = pass ? a * 0.38 : a;
      for (var ax = 0; ax < 2; ax++) {
        ctx.save();
        ctx.rotate(ax * Math.PI / 2);
        var g1 = ctx.createLinearGradient(0, -L2, 0, L2);
        g1.addColorStop(0, "rgba(196,181,253,0)");
        g1.addColorStop(0.40, "rgba(226,216,255," + (al * 0.45).toFixed(3) + ")");
        g1.addColorStop(0.5, "rgba(255,255,255," + al.toFixed(3) + ")");
        g1.addColorStop(0.60, "rgba(248,228,200," + (al * 0.42).toFixed(3) + ")");
        g1.addColorStop(1, "rgba(246,210,158,0)");
        ctx.fillStyle = g1;
        var wdt = (pass ? 0.8 : 1.35) * Math.max(0.8, scale);
        ctx.beginPath();
        ctx.moveTo(0, -L2);
        ctx.lineTo(wdt / 2, 0);
        ctx.lineTo(0, L2);
        ctx.lineTo(-wdt / 2, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    var cr = (idx ? 5.5 : 7.5) * scale * (0.8 + 0.5 * pulse + 0.2 * breathe);
    var core = ctx.createRadialGradient(0, 0, 0, 0, 0, cr * 2.2);
    core.addColorStop(0, "rgba(255,255,255," + (0.75 + 0.25 * pulse).toFixed(3) + ")");
    core.addColorStop(0.35, "rgba(236,228,255," + (0.35 + 0.25 * pulse).toFixed(3) + ")");
    core.addColorStop(1, "rgba(200,180,255,0)");
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(0, 0, cr * 2.2, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  // v87h: fine stardust drifting along the ring tangents (image-space ellipses), few and restrained,
  // three depths for a sense of perspective.
  var DUST_ORBITS = [
    { cx: 905, cy: 330, rx: 560, ry: 205, rot: -24, n: 16, sp: 0.020, size: 1.0, a: 0.55 },
    { cx: 880, cy: 400, rx: 470, ry: 150, rot: -30, n: 12, sp: -0.014, size: 0.7, a: 0.40 },
    { cx: 940, cy: 300, rx: 640, ry: 250, rot: -20, n: 9, sp: 0.010, size: 1.5, a: 0.32 }
  ];
  var dust = [];
  (function () {
    var Rd = rng(8701);
    for (var o = 0; o < DUST_ORBITS.length; o++) {
      var ob = DUST_ORBITS[o];
      for (var k = 0; k < ob.n; k++) dust.push({ o: o, th: Rd() * 6.2832, off: (Rd() - 0.5) * 26, r: ob.size * (0.6 + Rd() * 0.8), ph: Rd() * 6.28, sp: 0.7 + Rd() * 1.4, a: ob.a * (0.6 + Rd() * 0.6), jit: 0.75 + Rd() * 0.5 });
    }
  })();
  function drawDust(t) {
    var scale = map.sw / IW;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < dust.length; i++) {
      var d = dust[i], ob = DUST_ORBITS[d.o];
      var th = d.th + t * ob.sp * d.jit;
      var ex = Math.cos(th) * ob.rx, ey = Math.sin(th) * ob.ry;
      var ra = ob.rot * Math.PI / 180, c = Math.cos(ra), sn = Math.sin(ra);
      var nx = Math.cos(th) / ob.rx, ny = Math.sin(th) / ob.ry;
      var nl = Math.sqrt(nx * nx + ny * ny) || 1; nx /= nl; ny /= nl;
      ex += nx * d.off; ey += ny * d.off;
      var ux = (ob.cx + ex * c - ey * sn) / IW, uy = (ob.cy + ex * sn + ey * c) / IH;
      var x = ix(ux), y = iy(uy);
      if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
      var lf = mobile ? 1 : leftFade(x);
      if (lf <= 0.02) continue;
      var tw = 0.45 + 0.55 * Math.sin(t * d.sp + d.ph);
      var depth = 0.75 + 0.25 * Math.sin(th);
      ctx.globalAlpha = Math.min(1, d.a * tw * lf * depth);
      var rr = d.r * 3.0 * Math.max(0.7, scale);
      ctx.drawImage(spriteNear, x - rr, y - rr, rr * 2, rr * 2);
    }
    ctx.restore();
  }

  function drawStars(t, list, depth, drift) {
    var spr = depth ? spriteNear : spriteFar;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var x = ((s.x + t * drift) % 1) * W;
      var y = ((s.y - t * drift * 0.35) % 1 + 1) % 1 * H;
      var lf = leftFade(x);
      if (lf <= 0.01) continue;
      var tw = 0.55 + 0.45 * Math.sin(t * s.sp + s.ph);
      ctx.globalAlpha = Math.min(1, s.a * tw * lf * 1.15);
      var rr = s.r * 3.2;
      ctx.drawImage(spr, x - rr, y - rr, rr * 2, rr * 2);
    }
    ctx.restore();
  }

  var grainTick = 0;
  function drawGrain(t) {
    grainTick++;
    var gc = grains[(grainTick >> 1) % grains.length];
    if (!grainPats) grainPats = grains.map(function (g) { return ctx.createPattern(g, "repeat"); });
    var pat = grainPats[(grainTick >> 1) % grains.length];
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.065;
    ctx.translate(-Math.random() * 192, -Math.random() * 192);
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, W + 192, H + 192);
    ctx.restore();
  }

  // Pre-rendered star sprites (avoid per-star gradients every frame)
  function makeStarSprite(depth) {
    var c = document.createElement("canvas"); c.width = c.height = 32;
    var g = c.getContext("2d");
    var rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    var tint = depth ? "236,228,255" : "214,204,255";
    rg.addColorStop(0, "rgba(255,255,255,1)");
    rg.addColorStop(0.35, "rgba(" + tint + ",0.45)");
    rg.addColorStop(1, "rgba(" + tint + ",0)");
    g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
    return c;
  }
  var spriteFar = makeStarSprite(0), spriteNear = makeStarSprite(1);
  var grainPats = null;
  var scrollFadeVal = 1, fadeTick = 0;

  var start = performance.now();
  var hiddenCheck = 0, isHidden = false;
  function frame(now) {
    if ((hiddenCheck++ % 60) === 0) isHidden = getComputedStyle(canvas).display === "none";
    if (isHidden) { if (!reduce) requestAnimationFrame(frame); return; }
    var t = reduce ? 4.0 : (now - start) / 1000;
    if ((fadeTick++ & 3) === 0) scrollFadeVal = scrollFade();
    var fade = scrollFadeVal;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (fade > 0.005 && W > 0) {
      ctx.save();
      ctx.globalAlpha = fade;
      drawStars(t, starsFar, 0, 0.0045);
      drawStars(t, starsNear, 1, 0.011);
      drawSweep(t);
      drawDust(t);
      drawStarDiffraction(t, 0);
      drawStarDiffraction(t, 1);
      if (!reduce) drawGrain(t);
      ctx.restore();
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
