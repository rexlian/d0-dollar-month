/* v87e: 1980s space-film title motion layer over retro-bg-orbit.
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
  src.src = "./assets/retro-bg-orbit.webp?v=87e";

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
  var heads = [
    { period: 11.0, phase: 0.00, width: 150, tint: [255, 255, 255], gain: 0.95 },
    { period: 11.0, phase: 0.10, width: 230, tint: [196, 181, 253], gain: 0.55 },
    { period: 11.0, phase: -0.09, width: 200, tint: [246, 210, 158], gain: 0.42 },
    { period: 17.0, phase: 0.55, width: 120, tint: [244, 114, 182], gain: 0.40 }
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
      var u = ((t / hd.period + hd.phase) % 1 + 1) % 1;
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
    ctx.globalAlpha = 0.85;
    ctx.drawImage(sweep, map.ox, map.oy, map.sw, map.sh);
    ctx.restore();
  }

  function drawStarDiffraction(t, idx) {
    var sx = ix(STARS[idx][0]), sy = iy(STARS[idx][1]);
    if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) return;
    var scale = map.sw / IW;
    var ph = idx * 2.3;
    var breathe = 0.5 + 0.5 * Math.sin(t * 0.9 + ph);
    var tw = 0.5 + 0.5 * Math.sin(t * 2.7 + ph * 1.7) * Math.sin(t * 1.3 + ph);
    var len = (idx ? 46 : 58) * scale * (0.82 + 0.28 * breathe);
    var a = 0.34 + 0.30 * breathe + 0.10 * tw;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(sx, sy);
    // halation
    var halo = ctx.createRadialGradient(0, 0, 0, 0, 0, len * 1.25);
    halo.addColorStop(0, "rgba(236,228,255," + (0.30 + 0.18 * breathe).toFixed(3) + ")");
    halo.addColorStop(0.25, "rgba(167,139,250," + (0.14 + 0.08 * breathe).toFixed(3) + ")");
    halo.addColorStop(0.6, "rgba(244,114,182," + (0.05 + 0.03 * breathe).toFixed(3) + ")");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, len * 1.25, 0, 6.2832); ctx.fill();
    // cross spikes (vertical/horizontal) with a faint diagonal secondary pair
    var rot = Math.sin(t * 0.25 + ph) * 0.035;
    for (var pass = 0; pass < 2; pass++) {
      ctx.save();
      ctx.rotate(rot + (pass ? Math.PI / 4 : 0));
      var L2 = pass ? len * 0.38 : len;
      var al = pass ? a * 0.35 : a;
      for (var ax = 0; ax < 2; ax++) {
        ctx.save();
        ctx.rotate(ax * Math.PI / 2);
        var g1 = ctx.createLinearGradient(0, -L2, 0, L2);
        g1.addColorStop(0, "rgba(196,181,253,0)");
        g1.addColorStop(0.42, "rgba(224,214,255," + (al * 0.55).toFixed(3) + ")");
        g1.addColorStop(0.5, "rgba(255,255,255," + al.toFixed(3) + ")");
        g1.addColorStop(0.58, "rgba(246,226,200," + (al * 0.5).toFixed(3) + ")");
        g1.addColorStop(1, "rgba(246,210,158,0)");
        ctx.fillStyle = g1;
        var wdt = (pass ? 0.7 : 1.1) * Math.max(0.8, scale);
        ctx.fillRect(-wdt / 2, -L2, wdt, L2 * 2);
        ctx.restore();
      }
      ctx.restore();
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
    ctx.globalAlpha = 0.055;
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
  function frame(now) {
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
      drawStarDiffraction(t, 0);
      drawStarDiffraction(t, 1);
      if (!reduce) drawGrain(t);
      ctx.restore();
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
