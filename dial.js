/* v81 — hero silk-aurora backdrop + $1 · 30-Day Orbital Prism Dial (canvas, high-DPI) */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TAU = Math.PI * 2;

  function setupCanvas(c, cssW, cssH) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(cssW * dpr);
    c.height = Math.round(cssH * dpr);
    var ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  /* ---------------- Silk aurora backdrop ---------------- */
  var aurora = document.getElementById("heroAurora");
  var A = { ctx: null, w: 0, h: 0, heroH: 0, top: 0 };
  function sizeAurora() {
    if (!aurora) return;
    var hero = document.getElementById("hero");
    var w = document.documentElement.clientWidth;
    var heroH = hero ? hero.offsetHeight + 64 : window.innerHeight;
    var h = Math.min(Math.max(heroH + 160, window.innerHeight), 1500);
    A.w = w; A.h = h; A.heroH = heroH;
    aurora.style.width = w + "px";
    aurora.style.height = h + "px";
    A.ctx = setupCanvas(aurora, w, h);
    // dial center relative to page top
    var dial = document.getElementById("heroDial");
    if (dial) {
      var r = dial.getBoundingClientRect();
      A.dx = r.left + r.width / 2 + window.scrollX;
      A.dy = r.top + r.height / 2 + window.scrollY;
      A.dr = r.width / 2;
    } else { A.dx = w * 0.72; A.dy = heroH * 0.5; A.dr = 220; }
  }

  // centerline of the silk: enters bottom-left-of-right-half, sweeps right, curves up right edge
  function bez(p0, p1, p2, p3, t) {
    var m = 1 - t;
    return [
      m*m*m*p0[0] + 3*m*m*t*p1[0] + 3*m*t*t*p2[0] + t*t*t*p3[0],
      m*m*m*p0[1] + 3*m*m*t*p1[1] + 3*m*t*t*p2[1] + t*t*t*p3[1]
    ];
  }
  function bezD(p0, p1, p2, p3, t) {
    var m = 1 - t;
    return [
      3*m*m*(p1[0]-p0[0]) + 6*m*t*(p2[0]-p1[0]) + 3*t*t*(p3[0]-p2[0]),
      3*m*m*(p1[1]-p0[1]) + 6*m*t*(p2[1]-p1[1]) + 3*t*t*(p3[1]-p2[1])
    ];
  }

  function drawAurora(time) {
    var ctx = A.ctx; if (!ctx) return;
    var w = A.w, h = A.h, hh = A.heroH;
    var mobile = w < 760;
    var t = reduce ? 0 : time;
    ctx.clearRect(0, 0, w, h);
    var base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, "#0B0418");
    base.addColorStop(0.55, "#110626");
    base.addColorStop(1, "#180830");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    var P;
    if (mobile) {
      P = [[w * 0.05, hh + 60], [w * 0.55, hh * 0.98], [w * 1.08, hh * 0.80], [w * 0.92, hh * 0.50]];
    } else {
      P = [[w * 0.30, hh + 80], [w * 0.62, hh * 1.02], [w * 1.02, hh * 0.78], [w * 0.90, hh * -0.06]];
    }
    var S = mobile ? w / 390 : Math.min(w / 1440, hh / 860) * 1.0;
    S = Math.max(0.7, S);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // ambient bloom around the dial
    var bloom = ctx.createRadialGradient(A.dx, A.dy, 0, A.dx, A.dy, Math.max(w, hh) * 0.48);
    bloom.addColorStop(0, "rgba(124, 56, 245, 0.30)");
    bloom.addColorStop(0.45, "rgba(150, 50, 230, 0.12)");
    bloom.addColorStop(1, "rgba(110, 44, 245, 0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, w, h);

    // bands: offset (perp), width, color, alpha, phase, blur
    var bands = [
      { off: -150, wid: 260, col: [98, 36, 230],  a: 0.42, ph: 0.0, blur: 46 },
      { off: -60,  wid: 210, col: [126, 50, 250], a: 0.50, ph: 1.1, blur: 34 },
      { off: 20,   wid: 160, col: [176, 62, 255], a: 0.52, ph: 2.0, blur: 24 },
      { off: 80,   wid: 110, col: [214, 78, 240], a: 0.46, ph: 2.8, blur: 18 },
      { off: 125,  wid: 64,  col: [255, 122, 110], a: 0.40, ph: 3.5, blur: 14 },
      { off: 150,  wid: 30,  col: [255, 176, 130], a: 0.50, ph: 4.0, blur: 8 },
      { off: 164,  wid: 10,  col: [255, 222, 190], a: 0.70, ph: 4.3, blur: 3 }
    ];
    var steps = 120;
    for (var b = 0; b < bands.length; b++) {
      var bd = bands[b];
      var L = [], Rr = [];
      for (var i = 0; i <= steps; i++) {
        var u = i / steps;
        var p = bez(P[0], P[1], P[2], P[3], u);
        var d = bezD(P[0], P[1], P[2], P[3], u);
        var dl = Math.hypot(d[0], d[1]) || 1;
        var nx = -d[1] / dl, ny = d[0] / dl;
        var sway = Math.sin(u * Math.PI * 2.0 + bd.ph + t * 0.00028) * 22 * S + Math.sin(u * Math.PI * 4.3 - bd.ph + t * 0.00017) * 8 * S;
        var breathe = 1 + 0.08 * Math.sin(u * Math.PI * 3 + bd.ph * 1.3 + t * 0.0004);
        var taper = Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)), 0.6);
        var off = (bd.off * S + sway) ;
        var hw = bd.wid * S * breathe * (0.35 + 0.65 * taper) * 0.5;
        var cxx = p[0] + nx * off, cyy = p[1] + ny * off;
        L.push([cxx + nx * hw, cyy + ny * hw]);
        Rr.push([cxx - nx * hw, cyy - ny * hw]);
      }
      var poly = L.concat(Rr.reverse());
      var g = ctx.createLinearGradient(P[0][0], P[0][1], P[3][0], P[3][1]);
      var c = bd.col;
      g.addColorStop(0, "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",0)");
      g.addColorStop(0.22, "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (bd.a * 0.45).toFixed(3) + ")");
      g.addColorStop(0.55, "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + bd.a.toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (bd.a * 0.55).toFixed(3) + ")");
      ctx.save();
      ctx.filter = "blur(" + Math.round(bd.blur * S) + "px)";
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (var k = 1; k < poly.length; k++) ctx.lineTo(poly[k][0], poly[k][1]);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // silky caustic filaments
    ctx.lineCap = "round";
    for (var f = 0; f < 34; f++) {
      var fo = (-170 + (f / 33) * 350) * S;
      var pts = [];
      for (var j = 0; j <= 90; j++) {
        var u2 = j / 90;
        var p2 = bez(P[0], P[1], P[2], P[3], u2);
        var d2 = bezD(P[0], P[1], P[2], P[3], u2);
        var dl2 = Math.hypot(d2[0], d2[1]) || 1;
        var nx2 = -d2[1] / dl2, ny2 = d2[0] / dl2;
        var wv = Math.sin(u2 * Math.PI * 2.6 + f * 0.55 + t * 0.0003) * 16 * S + Math.sin(u2 * Math.PI * 6 + f) * 4 * S;
        var taper2 = 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, 0.1 + u2 * 0.9));
        pts.push([p2[0] + nx2 * (fo * taper2 + wv), p2[1] + ny2 * (fo * taper2 + wv)]);
      }
      var warm = f > 26;
      var lg = ctx.createLinearGradient(P[0][0], P[0][1], P[3][0], P[3][1]);
      lg.addColorStop(0, "rgba(180,140,255,0)");
      lg.addColorStop(0.3, warm ? "rgba(255,170,130,0.16)" : "rgba(200,150,255,0.16)");
      lg.addColorStop(0.7, warm ? "rgba(255,220,186,0.55)" : "rgba(232,186,255,0.40)");
      lg.addColorStop(1, warm ? "rgba(255,206,170,0.25)" : "rgba(214,160,255,0.20)");
      ctx.strokeStyle = lg;
      ctx.lineWidth = warm ? 1.2 : 0.8;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var q = 1; q < pts.length; q++) ctx.lineTo(pts[q][0], pts[q][1]);
      ctx.stroke();
    }
    ctx.restore();

    // left-side legibility veil
    var veil;
    if (mobile) {
      veil = ctx.createLinearGradient(0, 0, 0, hh * 0.66);
      veil.addColorStop(0, "rgba(11,4,24,0.70)");
      veil.addColorStop(0.75, "rgba(11,4,24,0.42)");
      veil.addColorStop(1, "rgba(11,4,24,0)");
    } else {
      veil = ctx.createLinearGradient(0, 0, w * 0.60, 0);
      veil.addColorStop(0, "rgba(11,4,24,0.92)");
      veil.addColorStop(0.6, "rgba(11,4,24,0.50)");
      veil.addColorStop(1, "rgba(11,4,24,0)");
    }
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, w, h);

    // fade into page background below hero
    var fade = ctx.createLinearGradient(0, hh * 0.80, 0, h);
    fade.addColorStop(0, "rgba(11,5,22,0)");
    fade.addColorStop(1, "rgba(11,5,22,1)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, hh * 0.80, w, h - hh * 0.80);
  }

  /* ---------------- Orbital prism dial ---------------- */
  var dialCanvas = document.getElementById("dialCanvas");
  var D = { ctx: null, s: 0 };
  function sizeDial() {
    if (!dialCanvas) return;
    var s = dialCanvas.parentElement.getBoundingClientRect().width;
    D.s = s;
    D.ctx = setupCanvas(dialCanvas, s, s);
  }

  function ring(ctx, c, r, style, lw) { ctx.beginPath(); ctx.arc(c, c, r, 0, TAU); ctx.strokeStyle = style; ctx.lineWidth = lw; ctx.stroke(); }

  function drawDial(time) {
    var ctx = D.ctx; if (!ctx) return;
    var t = reduce ? 0 : time;
    var s = D.s, c = s / 2;
    ctx.clearRect(0, 0, s, s);
    var bezOut = s * 0.470, bezIn = s * 0.392;
    var torOut = s * 0.384, torIn = s * 0.262;
    var coreR = s * 0.250;

    // bezel plate
    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, bezOut, 0, TAU); ctx.arc(c, c, bezIn, 0, TAU, true);
    var bez = ctx.createLinearGradient(c - bezOut, c - bezOut, c + bezOut, c + bezOut);
    bez.addColorStop(0, "rgba(62, 38, 112, 0.94)");
    bez.addColorStop(0.45, "rgba(24, 12, 50, 0.96)");
    bez.addColorStop(1, "rgba(14, 7, 32, 0.97)");
    ctx.fillStyle = bez; ctx.fill("evenodd");
    // subtle brushed radial texture on bezel
    for (var bt = 0; bt < 180; bt++) {
      var ba = (bt / 180) * TAU;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(ba) * bezIn, c + Math.sin(ba) * bezIn);
      ctx.lineTo(c + Math.cos(ba) * bezOut, c + Math.sin(ba) * bezOut);
      ctx.strokeStyle = "rgba(220, 200, 255," + (0.015 + 0.03 * Math.abs(Math.sin(ba * 3))).toFixed(3) + ")";
      ctx.lineWidth = 0.6; ctx.stroke();
    }
    ctx.restore();

    var rimG = ctx.createLinearGradient(c - bezOut, c - bezOut, c + bezOut, c + bezOut);
    rimG.addColorStop(0, "rgba(255,255,255,0.80)");
    rimG.addColorStop(0.3, "rgba(196,170,255,0.50)");
    rimG.addColorStop(0.65, "rgba(224,102,255,0.36)");
    rimG.addColorStop(1, "rgba(255,176,136,0.75)");
    ring(ctx, c, bezOut, rimG, 1.5);
    ring(ctx, c, bezIn, "rgba(214,196,255,0.40)", 1);
    ring(ctx, c, bezOut - s * 0.006, "rgba(255,255,255,0.10)", 1);

    // outer track + orbital progress arc
    var orbR = bezOut + s * 0.016;
    ring(ctx, c, orbR, "rgba(200,180,255,0.12)", 1);
    var start = -Math.PI / 2, end = start + TAU * 0.8;
    var arcG = ctx.createConicGradient ? ctx.createConicGradient(start, c, c) : null;
    ctx.save();
    ctx.shadowColor = "rgba(224,130,255,0.6)"; ctx.shadowBlur = s * 0.025;
    if (arcG) {
      arcG.addColorStop(0, "rgba(168,120,255,0.55)");
      arcG.addColorStop(0.4, "rgba(214,120,255,0.9)");
      arcG.addColorStop(0.8, "rgba(255,200,156,1)");
      arcG.addColorStop(1, "rgba(255,200,156,1)");
      ctx.strokeStyle = arcG;
    } else ctx.strokeStyle = "rgba(236,160,220,0.9)";
    ctx.beginPath(); ctx.arc(c, c, orbR, start, end);
    ctx.lineWidth = Math.max(1.8, s * 0.0065); ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    // satellite bead
    var satA = reduce ? end : start + ((t * 0.00016) % TAU);
    var sx = c + Math.cos(satA) * orbR, sy = c + Math.sin(satA) * orbR;
    var sglow = ctx.createRadialGradient(sx, sy, 0, sx, sy, s * 0.04);
    sglow.addColorStop(0, "rgba(255,244,230,1)");
    sglow.addColorStop(0.22, "rgba(255,190,150,0.8)");
    sglow.addColorStop(1, "rgba(255,150,120,0)");
    ctx.fillStyle = sglow; ctx.beginPath(); ctx.arc(sx, sy, s * 0.04, 0, TAU); ctx.fill();
    ctx.fillStyle = "#FFF6EC"; ctx.beginPath(); ctx.arc(sx, sy, Math.max(2, s * 0.007), 0, TAU); ctx.fill();

    // 30 day ticks (outer part of bezel)
    var tickOuter = bezOut - s * 0.012;
    for (var d = 0; d < 30; d++) {
      var ang = -Math.PI / 2 + (d / 30) * TAU;
      var day = d + 1;
      var accent = day === 1 || day === 10 || day === 20 || day === 30;
      var len = accent ? s * 0.030 : s * 0.018;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(ang) * tickOuter, c + Math.sin(ang) * tickOuter);
      ctx.lineTo(c + Math.cos(ang) * (tickOuter - len), c + Math.sin(ang) * (tickOuter - len));
      ctx.strokeStyle = accent ? "rgba(255, 216, 186, 0.98)" : "rgba(214, 200, 255, 0.62)";
      ctx.lineWidth = accent ? 1.8 : 1;
      ctx.stroke();
      var angH = ang + TAU / 60;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(angH) * tickOuter, c + Math.sin(angH) * tickOuter);
      ctx.lineTo(c + Math.cos(angH) * (tickOuter - s * 0.009), c + Math.sin(angH) * (tickOuter - s * 0.009));
      ctx.strokeStyle = "rgba(200, 184, 255, 0.30)"; ctx.lineWidth = 0.8; ctx.stroke();
      if (accent) {
      }
    }

    // engraved circular micro-type on inner part of bezel
    (function () {
      var label = "D0 OFFICIAL ACCESS   ·   30 DAYS   ·   ONE-TIME   ·   NO AUTO-RENEW   ·   ";
      var textR = bezIn + s * 0.0115;
      ctx.save();
      ctx.font = "500 " + Math.max(6.5, s * 0.0165) + "px Geist, sans-serif";
      ctx.fillStyle = "rgba(228, 216, 255, 0.66)";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var chars = Array.from(label);
      var widths = chars.map(function (ch) { return ctx.measureText(ch).width; });
      var total = widths.reduce(function (a, b) { return a + b; }, 0);
      var arcLen = TAU * textR;
      var gap = (arcLen - total) / chars.length; // distribute evenly around the circle
      var theta = Math.PI / 2 + 0.15; // start lower-left, clockwise
      for (var ci = 0; ci < chars.length; ci++) {
        var wch = widths[ci];
        var mid = theta + (wch / 2) / textR;
        ctx.save();
        ctx.translate(c + Math.cos(mid) * textR, c + Math.sin(mid) * textR);
        ctx.rotate(mid + Math.PI / 2);
        ctx.fillText(chars[ci], 0, 0);
        ctx.restore();
        theta += (wch + gap) / textR;
      }
      ctx.restore();
    })();

    /* Middle refractive prismatic torus — gently tilted 3D ring of filaments */
    var Rm = (torOut + torIn) / 2;
    var rt = (torOut - torIn) / 2 * 0.92;
    var tiltX = 0.42;          // small tilt: ring stays round, depth visible
    var rotZ = -0.35;
    var spin = reduce ? 0.3 : t * 0.00010;
    var N = 180;
    var cxT = Math.cos(tiltX), sxT = Math.sin(tiltX);
    var cz = Math.cos(rotZ), sz = Math.sin(rotZ);
    function proj(u, v) {
      var x = (Rm + rt * Math.cos(v)) * Math.cos(u);
      var y = (Rm + rt * Math.cos(v)) * Math.sin(u);
      var z = rt * Math.sin(v);
      var y1 = y * cxT - z * sxT;
      var z1 = y * sxT + z * cxT;
      var x2 = x * cz - y1 * sz;
      var y2 = x * sz + y1 * cz;
      return [c + x2, c + y2, z1];
    }
    // glass body of torus
    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, torOut, 0, TAU); ctx.arc(c, c, torIn, 0, TAU, true);
    var bodyG = ctx.createLinearGradient(c - torOut, c - torOut, c + torOut, c + torOut);
    bodyG.addColorStop(0, "rgba(128, 84, 220, 0.34)");
    bodyG.addColorStop(0.5, "rgba(70, 36, 136, 0.30)");
    bodyG.addColorStop(1, "rgba(120, 52, 120, 0.30)");
    ctx.fillStyle = bodyG; ctx.fill("evenodd");
    ctx.restore();

    var fils = [];
    for (var i = 0; i < N; i++) {
      var u = (i / N) * TAU + spin;
      fils.push(u);
    }
    // draw back halves first (v where depth negative), then front halves
    function drawHalf(u, front) {
      var M = 26;
      ctx.beginPath();
      var started = false, zsum = 0, cnt = 0;
      for (var m = 0; m <= M * 2; m++) {
        var v = (m / (M * 2)) * TAU;
        var p = proj(u, v);
        var isFront = p[2] >= 0;
        if (isFront !== front) { started = false; continue; }
        if (!started) { ctx.moveTo(p[0], p[1]); started = true; } else ctx.lineTo(p[0], p[1]);
        zsum += p[2]; cnt++;
      }
      return cnt ? zsum / cnt : 0;
    }
    for (var pass = 0; pass < 2; pass++) {
      var front = pass === 1;
      for (var fi = 0; fi < fils.length; fi++) {
        var uu = fils[fi];
        // highlight sweeps around ring
        var hl = Math.pow(Math.max(0, Math.cos(uu - (-Math.PI * 0.28))), 10);
        var hl2 = Math.pow(Math.max(0, Math.cos(uu - (Math.PI * 0.78))), 8);
        var peach = Math.pow(Math.max(0, Math.cos(uu - Math.PI * 0.18)), 3);
        var rC = Math.round(214 + 40 * peach), gC = Math.round(196 - 26 * peach), bC = Math.round(255 - 70 * peach);
        var alpha = front ? (0.42 + 0.45 * hl + 0.25 * hl2) : 0.14;
        if (hl > 0.5 || hl2 > 0.6) { rC = 255; gC = 240; bC = 236; }
        drawHalf(uu, front);
        ctx.strokeStyle = "rgba(" + rC + "," + gC + "," + bC + "," + Math.min(1, alpha).toFixed(3) + ")";
        ctx.lineWidth = front ? (0.75 + 0.6 * hl) : 0.6;
        ctx.stroke();
      }
    }
    // torus rims
    var tRim = ctx.createLinearGradient(c - torOut, c - torOut, c + torOut, c + torOut);
    tRim.addColorStop(0, "rgba(255,255,255,0.55)");
    tRim.addColorStop(0.35, "rgba(166,117,255,0.55)");
    tRim.addColorStop(0.7, "rgba(224,102,255,0.45)");
    tRim.addColorStop(1, "rgba(255,170,136,0.75)");
    ring(ctx, c, torOut - s * 0.002, tRim, 1.2);
    ring(ctx, c, torIn + s * 0.003, "rgba(255,226,210,0.40)", 1);

    // inner core glass disc
    var coreG = ctx.createRadialGradient(c - coreR * 0.4, c - coreR * 0.5, coreR * 0.1, c, c, coreR);
    coreG.addColorStop(0, "rgba(54, 31, 100, 0.80)");
    coreG.addColorStop(0.6, "rgba(22, 11, 46, 0.90)");
    coreG.addColorStop(1, "rgba(10, 5, 24, 0.95)");
    ctx.beginPath(); ctx.arc(c, c, coreR, 0, TAU); ctx.fillStyle = coreG; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, coreR, 0, TAU); ctx.clip();
    var conc = ctx.createRadialGradient(c, c, coreR * 0.7, c, c, coreR);
    conc.addColorStop(0, "rgba(0,0,0,0)");
    conc.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = conc; ctx.fillRect(c - coreR, c - coreR, coreR * 2, coreR * 2);
    ctx.beginPath(); ctx.arc(c, c, coreR * 0.86, Math.PI * 1.08, Math.PI * 1.62);
    ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = Math.max(1.2, s * 0.006); ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
    var coreRim = ctx.createLinearGradient(c - coreR, c - coreR, c + coreR, c + coreR);
    coreRim.addColorStop(0, "rgba(255,255,255,0.62)");
    coreRim.addColorStop(0.5, "rgba(184,158,255,0.35)");
    coreRim.addColorStop(1, "rgba(255,186,146,0.60)");
    ring(ctx, c, coreR, coreRim, 1.2);
  }

  function frame(t) {
    drawAurora(t);
    drawDial(t);
    if (!reduce) requestAnimationFrame(frame);
  }
  function resize() {
    sizeAurora(); sizeDial();
    drawAurora(performance.now()); drawDial(performance.now());
  }
  window.addEventListener("resize", resize);
  window.addEventListener("load", resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { resize(); });
  resize();
  if (!reduce) requestAnimationFrame(frame);

  var dial = document.getElementById("heroDial");
  var stage = document.getElementById("heroDialStage");
  if (dial && stage && window.matchMedia("(pointer: fine)").matches && !reduce) {
    stage.addEventListener("pointermove", function (e) {
      var rect = dial.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width - 0.5;
      var y = (e.clientY - rect.top) / rect.height - 0.5;
      dial.style.transform = "rotateX(" + (-y * 10).toFixed(2) + "deg) rotateY(" + (x * 12).toFixed(2) + "deg)";
    });
    stage.addEventListener("pointerleave", function () { dial.style.transform = ""; });
  }
})();
