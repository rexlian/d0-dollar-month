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

  /* ---------------- Stripe-style fluid mesh gradient (WebGL) ---------------- */
  var aurora = document.getElementById("heroAurora");
  var A = { gl: null, ctx: null, w: 0, h: 0, heroH: 0, u: {}, start: performance.now() };

  var VS = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
  var FS = [
    "precision highp float;",
    "uniform vec2 u_res;",
    "uniform float u_time;",
    "uniform float u_hero;",
    "uniform float u_mobile;",
    "vec3 mod289(vec3 x){return x - floor(x * (1.0/289.0)) * 289.0;}",
    "vec2 mod289v2(vec2 x){return x - floor(x * (1.0/289.0)) * 289.0;}",
    "vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}",
    "float snoise(vec2 v){",
    "  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);",
    "  vec2 i = floor(v + dot(v, C.yy));",
    "  vec2 x0 = v - i + dot(i, C.xx);",
    "  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);",
    "  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1;",
    "  i = mod289v2(i);",
    "  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));",
    "  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);",
    "  m = m*m; m = m*m;",
    "  vec3 x = 2.0 * fract(p * C.www) - 1.0;",
    "  vec3 h = abs(x) - 0.5;",
    "  vec3 ox = floor(x + 0.5);",
    "  vec3 a0 = x - ox;",
    "  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);",
    "  vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw;",
    "  return 130.0 * dot(m, g);",
    "}",
    "float fbm(vec2 p){",
    "  float v = 0.0; float a = 0.5;",
    "  for(int i=0;i<4;i++){ v += a * snoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }",
    "  return v;",
    "}",
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
    "void main(){",
"  vec2 uv = gl_FragCoord.xy / u_res;",
"  uv.y = 1.0 - uv.y;",
"  float aspect = u_res.x / u_res.y;",
"  float t = u_time;",
"  vec2 p = vec2(uv.x * aspect, uv.y);",
"  vec3 base   = vec3(0.031, 0.016, 0.078);",
"  vec3 indigo = vec3(0.263, 0.098, 0.545);",
"  vec3 violet = vec3(0.486, 0.227, 0.929);",
"  vec3 orchid = vec3(0.753, 0.149, 0.827);",
"  vec3 coral  = vec3(0.984, 0.443, 0.522);",
"  vec3 peach  = vec3(0.992, 0.729, 0.455);",
"  float wave = 0.15 * sin(uv.y * 3.0 + t * 0.42) + 0.07 * sin(uv.y * 5.6 - t * 0.27 + 1.7);",
"  wave += 0.07 * snoise(vec2(uv.y * 1.3 - t * 0.06, t * 0.05));",
"  float s = (uv.x * 0.78 + uv.y * 0.42 + wave - 0.44) * 1.55;",
"  if (u_mobile > 0.5) { s = (uv.y * 0.95 + 0.18 * uv.x + wave * 0.8 - 0.22) * 1.25; }",
"  float w1 = exp(-pow((s - 0.10) / 0.20, 2.0));",
"  float w2 = exp(-pow((s - 0.30) / 0.18, 2.0));",
"  float w3 = exp(-pow((s - 0.48) / 0.17, 2.0));",
"  float w4 = exp(-pow((s - 0.64) / 0.15, 2.0));",
"  float w5 = exp(-pow((s - 0.80) / 0.16, 2.0));",
"  float tail = smoothstep(0.80, 1.15, s);",
"  float wsum = w1 + w2 + w3 + w4 + w5 + tail + 0.0001;",
"  vec3 col = (indigo * w1 + violet * w2 + orchid * w3 + coral * w4 + peach * w5 + mix(coral, peach, 0.45) * tail) / wsum;",
"  float cover = smoothstep(-0.06, 0.22, s);",
"  float glow = 0.5 + 0.5 * sin(uv.y * 4.0 - uv.x * 2.0 + t * 0.5);",
"  col = mix(col, mix(col, vec3(1.0, 0.92, 0.98), 0.22), glow * smoothstep(0.35, 0.8, s));",
"  float heroFrac = u_hero / u_res.y;",
"  float vfade = 1.0 - smoothstep(heroFrac * 0.70, heroFrac * 1.0, uv.y);",
"  cover *= vfade;",
"  vec3 outc = mix(base, col, clamp(cover, 0.0, 1.0));",
"  vec3 pageBg = vec3(0.035, 0.020, 0.078);",
"  outc = mix(outc, pageBg, smoothstep(heroFrac * 0.84, 1.0, uv.y));",
"  float g = hash(gl_FragCoord.xy + fract(u_time) * 17.0) - 0.5;",
"  outc += g * (1.5 / 255.0) * 2.0;",
    "  gl_FragColor = vec4(outc, 1.0);",
    "}"
  ].join("\n");

  function compile(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn("aurora shader", gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  function initGL() {
    if (!aurora) return false;
    var gl = null;
    try { gl = aurora.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false }) || aurora.getContext("experimental-webgl"); } catch (e) { gl = null; }
    if (!gl) return false;
    var vs = compile(gl, gl.VERTEX_SHADER, VS), fs = compile(gl, gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    A.gl = gl;
    ["u_res", "u_time", "u_hero", "u_mobile"].forEach(function (n) { A.u[n] = gl.getUniformLocation(prog, n); });
    return true;
  }

  function sizeAurora() {
    if (!aurora) return;
    var hero = document.getElementById("hero");
    var w = document.documentElement.clientWidth;
    var heroH = hero ? hero.offsetHeight + 64 : window.innerHeight;
    var h = Math.min(Math.max(heroH + 160, window.innerHeight), 1500);
    A.w = w; A.h = h; A.heroH = heroH;
    aurora.style.width = w + "px";
    aurora.style.height = h + "px";
    var dpr = Math.min(window.devicePixelRatio || 1, A.gl ? 1.5 : 1);
    aurora.width = Math.round(w * dpr);
    aurora.height = Math.round(h * dpr);
    if (A.gl) A.gl.viewport(0, 0, aurora.width, aurora.height);
    else if (A.ctx) A.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawAurora(time) {
    if (!aurora) return;
    var t = reduce ? 0 : (time - A.start) / 1000;
    if (A.gl) {
      var gl = A.gl;
      gl.uniform2f(A.u.u_res, aurora.width, aurora.height);
      gl.uniform1f(A.u.u_time, t);
      gl.uniform1f(A.u.u_hero, A.heroH * (aurora.height / A.h));
      gl.uniform1f(A.u.u_mobile, A.w < 760 ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }
    var ctx = A.ctx; if (!ctx) return;
    var w = A.w, h = A.h, hh = A.heroH;
    ctx.fillStyle = "#080414"; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    var blobs = [
      [0.80 + 0.03 * Math.sin(t * 0.3), 0.55 + 0.04 * Math.cos(t * 0.25), 0.55, "124, 58, 237", 0.55],
      [0.92 + 0.02 * Math.cos(t * 0.22), 0.80 + 0.03 * Math.sin(t * 0.3), 0.42, "192, 38, 211", 0.45],
      [0.70 + 0.04 * Math.sin(t * 0.18), 0.95, 0.40, "251, 113, 133", 0.30],
      [0.98, 0.30 + 0.05 * Math.sin(t * 0.2), 0.35, "253, 186, 116", 0.22]
    ];
    blobs.forEach(function (b) {
      var g = ctx.createRadialGradient(b[0] * w, b[1] * hh, 0, b[0] * w, b[1] * hh, b[2] * Math.max(w, hh));
      g.addColorStop(0, "rgba(" + b[3] + "," + b[4] + ")");
      g.addColorStop(1, "rgba(" + b[3] + ",0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    ctx.restore();
    var fade = ctx.createLinearGradient(0, hh * 0.8, 0, h);
    fade.addColorStop(0, "rgba(9,5,20,0)"); fade.addColorStop(1, "rgba(9,5,20,1)");
    ctx.fillStyle = fade; ctx.fillRect(0, hh * 0.8, w, h - hh * 0.8);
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

    var tickR = s * 0.470;            // outer tick ring
    var orbitR = s * 0.440;           // comet orbit
    var torOut = s * 0.408, torIn = s * 0.272;
    var coreR = s * 0.262;
    var cometA = reduce ? -Math.PI * 0.28 : -Math.PI / 2 + ((t / 5200) % 1) * TAU;

    // ---- Layer 1: minimal 30-day precision ring (hairlines only) ----
    ring(ctx, c, tickR + s * 0.012, "rgba(200, 182, 255, 0.10)", 1);
    for (var d = 0; d < 30; d++) {
      var ang = -Math.PI / 2 + (d / 30) * TAU;
      var major = d % 5 === 0;
      var len = major ? s * 0.026 : s * 0.015;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(ang) * (tickR + s * 0.006), c + Math.sin(ang) * (tickR + s * 0.006));
      ctx.lineTo(c + Math.cos(ang) * (tickR + s * 0.006 - len), c + Math.sin(ang) * (tickR + s * 0.006 - len));
      ctx.strokeStyle = major ? "rgba(236, 224, 255, 0.70)" : "rgba(206, 190, 255, 0.34)";
      ctx.lineWidth = major ? 1.4 : 1;
      ctx.stroke();
    }
    // faint orbit track
    ring(ctx, c, orbitR, "rgba(190, 170, 255, 0.16)", Math.max(1, s * 0.003));

    // ---- Layer 2: sculptural liquid-glass torus ----
    var Rm = (torOut + torIn) / 2;
    var thick = torOut - torIn;
    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, torOut, 0, TAU); ctx.arc(c, c, torIn, 0, TAU, true);
    ctx.clip("evenodd");
    // base glass body
    var body = ctx.createRadialGradient(c, c, torIn, c, c, torOut);
    body.addColorStop(0, "rgba(46, 24, 92, 0.72)");
    body.addColorStop(0.35, "rgba(104, 62, 196, 0.50)");
    body.addColorStop(0.62, "rgba(150, 86, 226, 0.46)");
    body.addColorStop(0.85, "rgba(92, 48, 176, 0.52)");
    body.addColorStop(1, "rgba(34, 16, 70, 0.78)");
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, s, s);
    // iridescent conic sheen rotating slowly with the comet
    if (ctx.createConicGradient) {
      var cg = ctx.createConicGradient(cometA, c, c);
      cg.addColorStop(0.00, "rgba(255, 214, 176, 0.55)");
      cg.addColorStop(0.10, "rgba(255, 140, 170, 0.30)");
      cg.addColorStop(0.24, "rgba(216, 108, 255, 0.22)");
      cg.addColorStop(0.46, "rgba(123, 60, 255, 0.10)");
      cg.addColorStop(0.62, "rgba(150, 120, 255, 0.20)");
      cg.addColorStop(0.80, "rgba(110, 70, 230, 0.08)");
      cg.addColorStop(0.93, "rgba(255, 170, 140, 0.28)");
      cg.addColorStop(1.00, "rgba(255, 214, 176, 0.55)");
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, s, s);
    }
    // top-left light source sheen
    var sheen = ctx.createRadialGradient(c - torOut * 0.55, c - torOut * 0.62, 0, c - torOut * 0.55, c - torOut * 0.62, torOut * 1.1);
    sheen.addColorStop(0, "rgba(255, 255, 255, 0.26)");
    sheen.addColorStop(0.5, "rgba(220, 200, 255, 0.06)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, s, s);
    // bottom-right warm refraction
    var warm = ctx.createRadialGradient(c + torOut * 0.6, c + torOut * 0.62, 0, c + torOut * 0.6, c + torOut * 0.62, torOut * 0.9);
    warm.addColorStop(0, "rgba(255, 160, 130, 0.30)");
    warm.addColorStop(1, "rgba(255, 160, 130, 0)");
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, s, s);
    // inner edge shading (depth)
    var innerShade = ctx.createRadialGradient(c, c, torIn, c, c, torIn + thick * 0.28);
    innerShade.addColorStop(0, "rgba(8, 4, 20, 0.55)");
    innerShade.addColorStop(1, "rgba(8, 4, 20, 0)");
    ctx.fillStyle = innerShade;
    ctx.fillRect(0, 0, s, s);
    // rotating glass light sweep on the torus (soft bright band)
    var sweepA = cometA + Math.PI;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var hx = c + Math.cos(sweepA) * Rm, hy = c + Math.sin(sweepA) * Rm;
    var hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, thick * 1.3);
    hg.addColorStop(0, "rgba(255, 236, 220, 0.42)");
    hg.addColorStop(1, "rgba(255, 236, 220, 0)");
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, s, s);
    ctx.restore();
    ctx.restore();

    // specular rim highlights of the glass torus
    ctx.save();
    var rimO = ctx.createLinearGradient(c - torOut, c - torOut, c + torOut, c + torOut);
    rimO.addColorStop(0, "rgba(255,255,255,0.78)");
    rimO.addColorStop(0.35, "rgba(196,170,255,0.42)");
    rimO.addColorStop(0.7, "rgba(224,120,255,0.40)");
    rimO.addColorStop(1, "rgba(255,186,146,0.80)");
    ring(ctx, c, torOut, rimO, 1.4);
    var rimI = ctx.createLinearGradient(c + torIn, c + torIn, c - torIn, c - torIn);
    rimI.addColorStop(0, "rgba(255,214,186,0.55)");
    rimI.addColorStop(0.5, "rgba(190,170,255,0.30)");
    rimI.addColorStop(1, "rgba(255,255,255,0.55)");
    ring(ctx, c, torIn, rimI, 1.2);
    // thin inner highlight line just inside outer rim (glass edge)
    ring(ctx, c, torOut - thick * 0.16, "rgba(255,255,255,0.10)", 1);
    ctx.restore();

    // ---- Layer 3: obsidian-crystal center lens ----
    var coreG = ctx.createRadialGradient(c - coreR * 0.35, c - coreR * 0.45, coreR * 0.05, c, c, coreR);
    coreG.addColorStop(0, "rgba(50, 28, 96, 0.86)");
    coreG.addColorStop(0.55, "rgba(22, 11, 46, 0.92)");
    coreG.addColorStop(1, "rgba(9, 4, 22, 0.96)");
    ctx.beginPath(); ctx.arc(c, c, coreR, 0, TAU); ctx.fillStyle = coreG; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, coreR, 0, TAU); ctx.clip();
    var conc = ctx.createRadialGradient(c, c, coreR * 0.62, c, c, coreR);
    conc.addColorStop(0, "rgba(0,0,0,0)");
    conc.addColorStop(1, "rgba(0,0,0,0.50)");
    ctx.fillStyle = conc; ctx.fillRect(c - coreR, c - coreR, coreR * 2, coreR * 2);
    // periodic diagonal shimmer across the lens
    var period = 6000;
    var ph = reduce ? 0.5 : ((t % period) / period);
    if (ph < 0.45) {
      var k = ph / 0.45;
      var sx0 = c - coreR * 1.6 + k * coreR * 3.2;
      ctx.save();
      ctx.translate(sx0, c);
      ctx.rotate(-Math.PI / 5);
      var sg = ctx.createLinearGradient(-coreR * 0.22, 0, coreR * 0.22, 0);
      sg.addColorStop(0, "rgba(255,255,255,0)");
      sg.addColorStop(0.5, "rgba(255, 236, 226, 0.16)");
      sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sg;
      ctx.fillRect(-coreR * 0.22, -coreR * 1.4, coreR * 0.44, coreR * 2.8);
      ctx.restore();
    }
    ctx.restore();

    // ---- Comet light-arc orbiting the perimeter ----
    var tail = Math.PI * 0.62;
    var segs = 70;
    ctx.save();
    ctx.lineCap = "round";
    for (var i = 0; i < segs; i++) {
      var f0 = i / segs, f1 = (i + 1.15) / segs;
      var a0 = cometA - tail * (1 - f0), a1 = cometA - tail * (1 - f1);
      var alpha = Math.pow(f0, 1.6);
      var rC, gC, bC;
      if (f0 > 0.72) { var q = (f0 - 0.72) / 0.28; rC = 216 + 39 * q; gC = 108 + 116 * q; bC = 255 - 74 * q; }
      else { var q2 = f0 / 0.72; rC = 123 + 93 * q2; gC = 60 + 48 * q2; bC = 255; }
      ctx.beginPath();
      ctx.arc(c, c, orbitR, a0, a1);
      ctx.strokeStyle = "rgba(" + Math.round(rC) + "," + Math.round(gC) + "," + Math.round(bC) + "," + (alpha * 0.95).toFixed(3) + ")";
      ctx.lineWidth = Math.max(1.6, s * 0.0075) * (0.55 + 0.45 * f0);
      if (f0 > 0.6) { ctx.shadowColor = "rgba(230, 130, 255, 0.55)"; ctx.shadowBlur = s * 0.03; } else { ctx.shadowBlur = 0; }
      ctx.stroke();
    }
    ctx.restore();
    // comet head
    var hx2 = c + Math.cos(cometA) * orbitR, hy2 = c + Math.sin(cometA) * orbitR;
    var head = ctx.createRadialGradient(hx2, hy2, 0, hx2, hy2, s * 0.05);
    head.addColorStop(0, "rgba(255, 248, 236, 1)");
    head.addColorStop(0.2, "rgba(255, 224, 181, 0.85)");
    head.addColorStop(1, "rgba(255, 170, 130, 0)");
    ctx.fillStyle = head; ctx.beginPath(); ctx.arc(hx2, hy2, s * 0.05, 0, TAU); ctx.fill();
  }

  function frame(t) {
    drawAurora(t);
    drawDial(t);
    if (!reduce) requestAnimationFrame(frame);
  }
  if (aurora && !initGL()) { A.ctx = aurora.getContext("2d"); }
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
  var pod = document.getElementById("dialCompanion");
  if (dial && stage && window.matchMedia("(pointer: fine)").matches && !reduce) {
    var tx = 0, ty = 0, cxr = 0, cyr = 0, raf = 0;
    function spring() {
      cxr += (tx - cxr) * 0.08; cyr += (ty - cyr) * 0.08;
      dial.style.transform = "rotateX(" + (-cyr * 12).toFixed(2) + "deg) rotateY(" + (cxr * 14).toFixed(2) + "deg)";
      if (pod) pod.style.transform = "translate(calc(-50% + " + (cxr * 14).toFixed(1) + "px), calc(-50% + " + (cyr * 14).toFixed(1) + "px))";
      if (Math.abs(tx - cxr) > 0.001 || Math.abs(ty - cyr) > 0.001) raf = requestAnimationFrame(spring); else raf = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(spring); }
    stage.addEventListener("pointermove", function (e) {
      var rect = dial.getBoundingClientRect();
      tx = (e.clientX - rect.left) / rect.width - 0.5;
      ty = (e.clientY - rect.top) / rect.height - 0.5;
      kick();
    });
    stage.addEventListener("pointerleave", function () { tx = 0; ty = 0; kick(); });
  }
})();
