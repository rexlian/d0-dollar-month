(() => {
  "use strict";

  const FAQ = [
    ["最后一天注册，还有完整 72 小时吗？", "有。北京时间 1 月 21 日 23:30 注册，截止时间是 1 月 24 日 23:30。"],
    ["已经有 D0 会员，还能参加吗？", "可以。会员还剩 10 天时，从原到期时间起再加 30 天；已到期的，从开通时起算 30 天。持有 Pro 不能参加。"],
    ["付款后没有开通怎么办？", "请用同一账号回到活动页查看原订单。显示「订单需处理」时，凭订单号联系支持，不要重新付款。"],
    ["到期会自动扣费吗？", "不会。活动会员只收一次费用，每个账号限购一次。购买后不能再领取试用权益。"]
  ];

  const FULL_RULES = [
    ["参加资格", "仅限北京时间 2027/1/8 00:00 至 1/22 00:00 注册的新用户，每个账号限一次。持有 Pro、曾付费订阅或用过 7 天试用的账号不能参加。"],
    ["有效入金", "从外部钱包或交易所转入你的 Donut 钱包，单笔到账至少 5 USDC 或 5 USDT，多笔不合并。Donut 账号之间的转账不计入。转账可能产生网络费。"],
    ["名额", "数量有限，入金后也可能售罄；售罄时入金仍在你的钱包里，不扣会员费。"],
    ["下单截止", "注册后 72 小时内完成入金和下单，最晚北京时间 2027/1/25 00:00。"],
    ["付款与开通", "在 Infini 用加密货币另付 1 美元，付款确认后开通 30 天 D0 会员。"],
    ["已有会员与到期", "已有 D0 会员的，从原到期时间起再加 30 天；已到期的，从开通时起算。购买后不能再领取试用。到期不自动续费。"]
  ];

  const SCREEN_IDS = ["hero", "how", "try", "rules", "faq", "cta"];

  const PALETTES = [
    /* 0 hero — Deep D0 Violet */
    { bg: [0.030, 0.022, 0.090], core: [0.78, 0.62, 0.98], dust: [0.28, 0.16, 0.55], accent: [0.62, 0.42, 0.95] },
    /* 1 how — Indigo Dusk */
    { bg: [0.025, 0.030, 0.100], core: [0.62, 0.58, 0.98], dust: [0.18, 0.22, 0.58], accent: [0.48, 0.52, 0.98] },
    /* 2 try — Cool Nebula Teal-Blue */
    { bg: [0.018, 0.055, 0.100], core: [0.48, 0.82, 0.95], dust: [0.10, 0.36, 0.52], accent: [0.32, 0.72, 0.90] },
    /* 3 rules — Deep Obsidian-Plum */
    { bg: [0.040, 0.022, 0.070], core: [0.82, 0.55, 0.92], dust: [0.32, 0.14, 0.42], accent: [0.70, 0.38, 0.88] },
    /* 4 faq — Midnight Cobalt-Indigo */
    { bg: [0.020, 0.035, 0.110], core: [0.52, 0.58, 0.98], dust: [0.12, 0.26, 0.62], accent: [0.38, 0.52, 1.0] },
    /* 5 finale — Luminous D0 Amethyst */
    { bg: [0.055, 0.025, 0.110], core: [0.92, 0.72, 0.98], dust: [0.42, 0.20, 0.62], accent: [0.78, 0.48, 0.98] }
  ];

  const KEYFRAMES = [
    /* 0 Hero orb */      { x: 0.50, y: 0.52, scale: 1.00, sx: 1.00, sy: 1.00, rx: 0,  ry: 0,   rz: 0,   halo: "rgba(200,150,255,0.62)" },
    /* 1 Explorer */      { x: 0.76, y: 0.50, scale: 1.05, sx: 1.08, sy: 0.94, rx: 8,  ry: -24, rz: -9,  halo: "rgba(255,140,170,0.55)" },
    /* 2 Listening */     { x: 0.24, y: 0.50, scale: 1.05, sx: 0.93, sy: 1.09, rx: -7, ry: 24,  rz: 12,  halo: "rgba(120,230,240,0.55)" },
    /* 3 Sentinel */      { x: 0.76, y: 0.48, scale: 1.05, sx: 1.00, sy: 1.00, rx: 10, ry: -15, rz: 0,   halo: "rgba(255,220,160,0.52)" },
    /* 4 Thinker */       { x: 0.24, y: 0.52, scale: 1.02, sx: 1.06, sy: 0.95, rx: -8, ry: 20,  rz: -14, halo: "rgba(140,180,255,0.55)" },
    /* 5 Supernova */     { x: 0.50, y: 0.54, scale: 1.16, sx: 1.00, sy: 1.00, rx: 0,  ry: 0,   rz: 0,   halo: "rgba(255,180,220,0.70)" }
  ];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsapOk = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  if (gsapOk) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.ticker.lagSmoothing(0);
  }

  const nebulaCanvas = document.getElementById("nebula");
  const starsCanvas = document.getElementById("stars");
  const trailCanvas = document.getElementById("trail");
  const petActor = document.getElementById("petActor");
  const petRig = document.getElementById("petRig");
  const petClips = Array.prototype.slice.call(document.querySelectorAll(".pet-clip"));
  const petVideo = null;
  const petPoster = null;
  const petHalo = document.getElementById("petHalo");
  const petOrbit = document.getElementById("petOrbit");
  const faqList = document.getElementById("faqList");
  const fullRulesEl = document.getElementById("fullRules");
  const rulesModal = document.getElementById("rulesModal");
  const railFill = document.getElementById("railFill");
  const telDepth = document.getElementById("telDepth");

  let frozen = false;
  let freezeIdx = 0;
  let scrollProgress = 0;
  let scrollVel = 0;
  let lastScrollY = window.scrollY || 0;
  let pointer = { x: 0.5, y: 0.5 };
  let petPos = { x: 0.5, y: 0.5, scale: 1, sx: 1, sy: 1, rx: 0, ry: 0, rz: 0, form: 0 };
  let petPrev = { x: 0.5, y: 0.5 };
  let bounce = { active: false, t: 0, spin: 0 };
  let trailParts = [];
  let lastTs = performance.now();
  let stars = [];
  let breath = 0;


  /* ---- WebGL Retro Milky Way ---- */
  const VERT =
    "attribute vec2 a_pos;\n" +
    "void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }\n";
  const FRAG =
    "precision highp float;\n" +
    "uniform vec2 u_res;\n" +
    "uniform float u_time;\n" +
    "uniform float u_progress;\n" +
    "uniform vec3 u_bg;\n" +
    "uniform vec3 u_core;\n" +
    "uniform vec3 u_dust;\n" +
    "uniform vec3 u_accent;\n" +
    "uniform vec2 u_pan;\n" +
    "\n" +
    "float hash(vec2 p){\n" +
    "  p = fract(p * vec2(123.34, 456.21));\n" +
    "  p += dot(p, p + 45.32);\n" +
    "  return fract(p.x * p.y);\n" +
    "}\n" +
    "float noise(vec2 p){\n" +
    "  vec2 i = floor(p);\n" +
    "  vec2 f = fract(p);\n" +
    "  float a = hash(i);\n" +
    "  float b = hash(i + vec2(1.0, 0.0));\n" +
    "  float c = hash(i + vec2(0.0, 1.0));\n" +
    "  float d = hash(i + vec2(1.0, 1.0));\n" +
    "  vec2 u = f * f * (3.0 - 2.0 * f);\n" +
    "  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;\n" +
    "}\n" +
    "float fbm(vec2 p){\n" +
    "  float v = 0.0;\n" +
    "  float a = 0.5;\n" +
    "  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);\n" +
    "  for(int i = 0; i < 6; i++){\n" +
    "    v += a * noise(p);\n" +
    "    p = m * p;\n" +
    "    a *= 0.5;\n" +
    "  }\n" +
    "  return v;\n" +
    "}\n" +
    "\n" +
    "void main(){\n" +
    "  vec2 uv = gl_FragCoord.xy / u_res;\n" +
    "  float aspect = u_res.x / max(u_res.y, 1.0);\n" +
    "  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);\n" +
    "  p += u_pan * 0.08;\n" +
    "  p *= 1.15;\n" +
    "\n" +
    "  float t = u_time * 0.008;\n" +
    "  vec2 drift = vec2(sin(t * 0.35), cos(t * 0.28)) * 0.008;\n" +
    "\n" +
    "  vec2 q = p * 1.35 + drift;\n" +
    "  float n1 = fbm(q + vec2(0.0, t * 0.08));\n" +
    "  float n2 = fbm(q * 1.7 + vec2(n1 * 1.4 + t * 0.05, n1 * 0.8));\n" +
    "  float n3 = fbm(q * 2.4 + vec2(n2 * 1.8, -n2 * 1.2 + t * 0.04));\n" +
    "\n" +
    "  float band = abs(p.x * 0.55 + p.y * 0.85 + (n2 - 0.5) * 0.55);\n" +
    "  float milky = smoothstep(0.95, 0.05, band);\n" +
    "  milky *= 0.55 + 0.9 * n3;\n" +
    "\n" +
    "  float dustLane = smoothstep(0.15, 0.55, abs(band - 0.18 + n1 * 0.12));\n" +
    "  float lanes = (1.0 - dustLane) * milky * 0.85;\n" +
    "\n" +
    "  float knots = pow(max(0.0, n3 * milky), 3.2) * 1.8;\n" +
    "  float glow = pow(max(0.0, milky), 2.0) * 0.55;\n" +
    "\n" +
    "  float starField = 0.0;\n" +
    "  vec2 sp = floor(uv * u_res / 2.5);\n" +
    "  float sh = hash(sp);\n" +
    "  if(sh > 0.997){\n" +
    "    vec2 f = fract(uv * u_res / 2.5) - 0.5;\n" +
    "    float d = length(f);\n" +
    "    starField = smoothstep(0.08, 0.0, d) * (0.6 + 0.4 * hash(sp + 1.7));\n" +
    "  }\n" +
    "\n" +
    "  vec3 col = u_bg;\n" +
    "  col += u_dust * (milky * 0.95 + lanes * 0.45);\n" +
    "  col += u_core * (knots * 0.48 + glow * 0.32);\n" +
    "  col += u_accent * (glow * 0.32 + knots * 0.20);\n" +
    "  col = mix(col, col * vec3(0.55, 0.48, 0.62), lanes * 0.55);\n" +
    "  vec3 nebStars = vec3(0.98, 0.95, 0.88) * starField;\n" +
    "\n" +
    "  float bloom = pow(milky, 4.0) * 0.28;\n" +
    "  col += u_core * bloom * 0.5;\n" +
    "\n" +
    "  float vig = smoothstep(1.35, 0.25, length((uv - 0.5) * vec2(1.1, 1.0)));\n" +
    "  col *= 0.62 + 0.48 * vig;\n" +
    "  col = mix(col, col * vec3(1.08, 1.00, 0.92), 0.22);\n" +
    "  col *= 1.18;\n" +
    "\n" +
    "  float grain = (hash(uv * u_res + fract(u_time * 23.0)) - 0.5) * 0.125;\n" +
    "  col += grain;\n" +
    "  float dither = (hash(uv * u_res * 1.7 + 3.1) - 0.5) * 0.035;\n" +
    "  col += dither;\n" +
    "\n" +
    "  col = max(col, u_bg * 0.9);\n" +
    "  vec3 lum = vec3(0.2126, 0.7152, 0.0722);\n" +
    "  float L = dot(col, lum);\n" +
    "  float Lc = 0.60 * (1.0 - exp(-L / 0.38));\n" +
    "  col *= Lc / max(L, 0.0001);\n" +
    "  col += nebStars;\n" +
    "  gl_FragColor = vec4(col, 1.0);\n" +
    "}\n";


  function createGL() {
    if (!nebulaCanvas) return null;
    const gl = nebulaCanvas.getContext("webgl", {
      alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance"
    }) || nebulaCanvas.getContext("experimental-webgl", { alpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("shader", gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    }
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("link", gl.getProgramInfoLog(prog));
      return null;
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "a_pos");
    const uniforms = {};
    ["u_res","u_time","u_progress","u_bg","u_core","u_dust","u_accent","u_pan"].forEach(function(n) {
      uniforms[n] = gl.getUniformLocation(prog, n);
    });
    return { gl: gl, prog: prog, aPos: aPos, uniforms: uniforms, buf: buf };
  }

  let glState = createGL();

  function lerp3(a, b, t) {
    return [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t, a[2] + (b[2]-a[2])*t];
  }
  function paletteAt(p) {
    const i = Math.min(PALETTES.length - 1, Math.max(0, Math.floor(p)));
    const f = Math.min(1, Math.max(0, p - i));
    const a = PALETTES[i];
    const b = PALETTES[Math.min(PALETTES.length - 1, i + 1)];
    return {
      bg: lerp3(a.bg, b.bg, f),
      core: lerp3(a.core, b.core, f),
      dust: lerp3(a.dust, b.dust, f),
      accent: lerp3(a.accent, b.accent, f)
    };
  }

  function resizeNebula() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.floor(window.innerWidth * dpr);
    const h = Math.floor(window.innerHeight * dpr);
    if (nebulaCanvas.width !== w || nebulaCanvas.height !== h) {
      nebulaCanvas.width = w;
      nebulaCanvas.height = h;
      nebulaCanvas.style.width = "100%";
      nebulaCanvas.style.height = "100%";
      if (glState) glState.gl.viewport(0, 0, w, h);
    }
  }

  function drawNebulaGL(time) {
    if (!glState) return;
    const gl = glState.gl, prog = glState.prog, aPos = glState.aPos, uniforms = glState.uniforms, buf = glState.buf;
    resizeNebula();
    const pal = paletteAt(scrollProgress);
    const panX = Math.sin(scrollProgress * 0.9) * 1.2 + (pointer.x - 0.5) * 0.35;
    const panY = scrollProgress * -0.55 + Math.cos(time * 0.00015) * 0.2;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uniforms.u_res, nebulaCanvas.width, nebulaCanvas.height);
    gl.uniform1f(uniforms.u_time, time * 0.001);
    gl.uniform1f(uniforms.u_progress, scrollProgress);
    gl.uniform3fv(uniforms.u_bg, pal.bg);
    gl.uniform3fv(uniforms.u_core, pal.core.map(function(v){ return v * 0.82; }));
    gl.uniform3fv(uniforms.u_dust, pal.dust);
    gl.uniform3fv(uniforms.u_accent, pal.accent.map(function(v){ return v * 0.88; }));
    gl.uniform2f(uniforms.u_pan, panX, panY);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function drawNebulaFallback() {
    if (!nebulaCanvas) return;
    resizeNebula();
    const ctx = nebulaCanvas.getContext("2d");
    if (!ctx) return;
    const w = nebulaCanvas.width, h = nebulaCanvas.height;
    const pal = paletteAt(scrollProgress);
    function toCSS(c) { return "rgb(" + ((c[0]*255)|0) + "," + ((c[1]*255)|0) + "," + ((c[2]*255)|0) + ")"; }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = toCSS(pal.bg);
    ctx.fillRect(0, 0, w, h);
    const cx = w * (0.5 + Math.sin(scrollProgress * 0.9) * 0.08);
    const cy = h * (0.48 + scrollProgress * -0.04);
    const g1 = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75);
    g1.addColorStop(0, "rgba(" + ((pal.core[0]*255)|0) + "," + ((pal.core[1]*255)|0) + "," + ((pal.core[2]*255)|0) + ",0.58)");
    g1.addColorStop(0.32, "rgba(" + ((pal.dust[0]*255)|0) + "," + ((pal.dust[1]*255)|0) + "," + ((pal.dust[2]*255)|0) + ",0.38)");
    g1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = g1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.55 + scrollProgress * 0.08);
    ctx.scale(1.75, 0.52);
    ctx.translate(-cx, -cy);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    const g2 = ctx.createRadialGradient(cx + w*0.12, cy - h*0.1, 0, cx, cy, Math.max(w,h)*0.5);
    g2.addColorStop(0, "rgba(" + ((pal.accent[0]*255)|0) + "," + ((pal.accent[1]*255)|0) + "," + ((pal.accent[2]*255)|0) + ",0.3)");
    g2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const seed = i * 17.13 + scrollProgress * 0.3;
      const kx = w * (0.2 + (Math.sin(seed) * 0.5 + 0.5) * 0.6);
      const ky = h * (0.25 + (Math.cos(seed * 1.3) * 0.5 + 0.5) * 0.5);
      const kr = Math.max(w, h) * (0.04 + (i % 3) * 0.02);
      const gk = ctx.createRadialGradient(kx, ky, 0, kx, ky, kr);
      gk.addColorStop(0, "rgba(" + ((pal.core[0]*255)|0) + "," + ((pal.core[1]*255)|0) + "," + ((pal.core[2]*255)|0) + ",0.22)");
      gk.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gk;
      ctx.fillRect(kx - kr, ky - kr, kr * 2, kr * 2);
    }
    ctx.globalCompositeOperation = "source-over";
  }

  function drawNebula(time) {
    if (glState) drawNebulaGL(time);
    else drawNebulaFallback();
  }

  /* ---- 3D Starfield Warp ---- */
  const STAR_COUNT = 1800;
  const STAR_COLORS = [
    [255, 246, 230], [255, 228, 180], [210, 230, 255], [255, 255, 245], [200, 210, 255]
  ];

  function buildStars() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.floor(window.innerWidth * dpr);
    const h = Math.floor(window.innerHeight * dpr);
    starsCanvas.width = w;
    starsCanvas.height = h;
    starsCanvas.style.width = "100%";
    starsCanvas.style.height = "100%";
    trailCanvas.width = w;
    trailCanvas.height = h;
    trailCanvas.style.width = "100%";
    trailCanvas.style.height = "100%";
    stars = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      const c = STAR_COLORS[(Math.random() * STAR_COLORS.length) | 0];
      stars.push({
        x: Math.random() * 2 - 1,
        y: Math.random() * 2 - 1,
        z: Math.random() * 0.98 + 0.02,
        r: 0.4 + Math.random() * 1.6,
        tw: Math.random() * Math.PI * 2,
        c: c,
        bright: 0.35 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * 0.00035,
        vy: (Math.random() - 0.5) * 0.00028
      });
    }
  }

  function drawStars(time) {
    const ctx = starsCanvas.getContext("2d");
    if (!ctx) return;
    const w = starsCanvas.width, h = starsCanvas.height;
    const cx = w * 0.5, cy = h * 0.5;
    ctx.clearRect(0, 0, w, h);
    const warp = Math.min(1, Math.abs(scrollVel) * 0.012);
    const fov = Math.min(w, h) * 0.72;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.x += s.vx; s.y += s.vy;
      if (s.x > 1.15) s.x = -1.15;
      if (s.x < -1.15) s.x = 1.15;
      if (s.y > 1.15) s.y = -1.15;
      if (s.y < -1.15) s.y = 1.15;
      let x3 = s.x + Math.sin(time * 0.00012 + s.tw) * 0.004;
      let y3 = s.y + scrollProgress * -0.018 * (1.15 - s.z);
      const z = s.z;
      const px = cx + (x3 / z) * fov;
      const py = cy + (y3 / z) * fov;
      if (px < -40 || py < -40 || px > w + 40 || py > h + 40) continue;
      const size = (s.r / z) * (0.7 + warp * 0.5);
      const twinkle = 0.55 + 0.45 * Math.sin(time * 0.0035 + s.tw);
      const alpha = s.bright * (0.35 + 0.65 * (1 - z)) * twinkle;
      const col = s.c;
      if (warp > 0.05) {
        const streak = warp * (18 / z);
        const dx = (px - cx) / Math.max(1, Math.hypot(px - cx, py - cy));
        const dy = (py - cy) / Math.max(1, Math.hypot(px - cx, py - cy));
        const sx0 = px - dx * streak * Math.sign(scrollVel || 1);
        const sy0 = py - dy * streak * Math.sign(scrollVel || 1) - Math.sign(scrollVel || 1) * streak * 0.35;
        const g = ctx.createLinearGradient(sx0, sy0, px, py);
        g.addColorStop(0, "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0)");
        g.addColorStop(1, "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + Math.min(0.75, alpha * 0.85) + ")");
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.min(2.2, Math.max(0.55, size * 0.65));
        ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(px, py); ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + Math.min(0.95, alpha) + ")";
        ctx.beginPath(); ctx.arc(px, py, size, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  /* ---- Cosmic trail particles ---- */
  function emitTrail(px, py, speed) {
    const n = Math.min(10, 2 + Math.floor(speed * 18));
    for (let i = 0; i < n; i++) {
      trailParts.push({
        x: px + (Math.random() - 0.5) * 30,
        y: py + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 1.2,
        vy: (Math.random() - 0.5) * 1.2 + 0.4,
        life: 1,
        decay: 0.012 + Math.random() * 0.02,
        r: 1 + Math.random() * 2.5,
        hue: Math.random() > 0.5 ? "240,201,141" : "170,150,255"
      });
    }
    if (trailParts.length > 260) trailParts.splice(0, trailParts.length - 260);
  }

  function burstStardust(px, py) {
    for (let i = 0; i < 48; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 5;
      trailParts.push({
        x: px, y: py,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: 1,
        decay: 0.01 + Math.random() * 0.018,
        r: 1.2 + Math.random() * 3,
        hue: Math.random() > 0.45 ? "240,201,141" : "180,140,255"
      });
    }
  }

  function drawTrail(dt) {
    const ctx = trailCanvas.getContext("2d");
    if (!ctx) return;
    const w = trailCanvas.width, h = trailCanvas.height;
    ctx.clearRect(0, 0, w, h);
    for (let i = trailParts.length - 1; i >= 0; i--) {
      const p = trailParts[i];
      p.life -= p.decay * (dt * 60);
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.98;
      p.vy *= 0.98;
      if (p.life <= 0) { trailParts.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.fillStyle = "rgba(" + p.hue + "," + (p.life * 0.75) + ")";
      ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---- Progress / pose ---- */
  function getProgress() {
    const y = window.scrollY || 0;
    const last = SCREEN_IDS.length - 1;
    const tops = SCREEN_IDS.map(function(id) {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top + y : 0;
    });
    if (y <= tops[0]) return 0;
    if (y >= tops[last]) return last;
    for (let i = 0; i < last; i++) {
      if (y >= tops[i] && y < tops[i + 1]) {
        const span = Math.max(1, tops[i + 1] - tops[i]);
        return i + (y - tops[i]) / span;
      }
    }
    return last;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpPose(a, b, t) {
    const e = t * t * (3 - 2 * t);
    return {
      x: lerp(a.x, b.x, e),
      y: lerp(a.y, b.y, e),
      scale: lerp(a.scale, b.scale, e),
      sx: lerp(a.sx || 1, b.sx || 1, e),
      sy: lerp(a.sy || 1, b.sy || 1, e),
      rx: lerp(a.rx, b.rx, e),
      ry: lerp(a.ry, b.ry, e),
      rz: lerp(a.rz, b.rz, e),
      halo: t < 0.5 ? a.halo : b.halo,
      form: t < 0.5 ? (a.form|0) : (b.form|0)
    };
  }

  // Curved bezier + mid-flight squash/stretch morph
  function bezierPose(a, b, t) {
    const midY = (a.y + b.y) * 0.5 - 0.08;
    const bow = (b.x - a.x) * 0.18;
    const c1 = { x: a.x + bow, y: a.y - 0.06, scale: a.scale * 1.02, sx: (a.sx||1) * 1.06, sy: (a.sy||1) * 0.94, rx: a.rx, ry: a.ry * 1.15, rz: a.rz - 2, halo: a.halo };
    const c2 = { x: b.x - bow, y: midY, scale: (a.scale + b.scale) * 0.52, sx: ((a.sx||1)+(b.sx||1))*0.55, sy: ((a.sy||1)+(b.sy||1))*0.55, rx: (a.rx+b.rx)*0.5, ry: (a.ry+b.ry)*0.5, rz: (a.rz+b.rz)*0.5, halo: b.halo };
    function bez(p0, p1, p2, p3, u) {
      const m = 1 - u;
      return m*m*m*p0 + 3*m*m*u*p1 + 3*m*u*u*p2 + u*u*u*p3;
    }
    const u = t * t * t * (t * (t * 6 - 15) + 10);
    const midSquash = Math.sin(u * Math.PI) * 0.08;
    return {
      x: bez(a.x, c1.x, c2.x, b.x, u),
      y: bez(a.y, c1.y, c2.y, b.y, u),
      scale: bez(a.scale, c1.scale, c2.scale, b.scale, u),
      sx: bez(a.sx||1, c1.sx, c2.sx, b.sx||1, u) + midSquash,
      sy: bez(a.sy||1, c1.sy, c2.sy, b.sy||1, u) - midSquash,
      rx: bez(a.rx, c1.rx, c2.rx, b.rx, u),
      ry: bez(a.ry, c1.ry, c2.ry, b.ry, u),
      rz: bez(a.rz, c1.rz, c2.rz, b.rz, u),
      halo: u < 0.5 ? a.halo : b.halo,
      form: u < 0.5 ? (a.form|0) : (b.form|0)
    };
  }

  function slotAnchor(sel, fallback) {
    const el = document.querySelector(sel);
    if (!el) return { x: fallback.x, y: fallback.y };
    const r = el.getBoundingClientRect();
    return {
      x: (r.left + r.width / 2) / Math.max(1, window.innerWidth),
      y: (r.top + r.height / 2) / Math.max(1, window.innerHeight)
    };
  }

  function poseForScreen(idx) {
    const kf = KEYFRAMES[idx];
    const narrow = window.innerWidth <= 860;
    const base = Object.assign({}, kf, { form: idx, sx: kf.sx || 1, sy: kf.sy || 1 });
    if (idx === 0) {
      const a = slotAnchor("#heroSlot", kf);
      if (!narrow) return Object.assign({}, base, { x: 0.5, y: 0.556, scale: 0.84 });
      return Object.assign({}, base, { x: 0.5, y: Math.min(0.56, Math.max(0.48, a.y + 0.02)), scale: 0.88 });
    }
    if (idx === 5) {
      const a = slotAnchor("#ctaSlot", kf);
      return Object.assign({}, base, { x: 0.5, y: Math.min(0.60, Math.max(0.52, a.y + 0.02)), scale: narrow ? 0.92 : 1.10 });
    }
    if (narrow) {
      return Object.assign({}, base, {
        x: 0.5,
        y: 0.78,
        scale: Math.min(0.72, kf.scale * 0.62),
        ry: kf.ry * 0.4,
        rz: kf.rz * 0.5
      });
    }
    return base;
  }

  function targetFromProgress(p) {
    const i = Math.floor(p);
    const f = p - i;
    const a = poseForScreen(Math.min(i, KEYFRAMES.length - 1));
    const b = poseForScreen(Math.min(i + 1, KEYFRAMES.length - 1));
    return bezierPose(a, b, f);
  }

  /* ---- Pet render ---- */
  function renderPet() {
    if (!petActor || !petRig) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const narrow = w <= 860;
    const base = narrow ? Math.min(w * 0.54, 260) : Math.min(w * 0.34, 400);
    const breathY = Math.sin(breath * 1.15) * 7;
    const breathS = 1 + Math.sin(breath * 1.15) * 0.014;
    const gazeX = (pointer.x - 0.5) * 8;
    const gazeY = (pointer.y - 0.5) * -5;

    let sx = 1, sy = 1, extraSpin = 0, bounceScale = 1;
    if (bounce.active) {
      const t = bounce.t;
      bounceScale = 1 + Math.sin(Math.min(1, t) * Math.PI) * 0.18 * Math.exp(-t * 1.8);
      extraSpin = bounce.spin * Math.min(1, t) * (1 - Math.min(1, t * 0.55));
      sx = 1 + Math.sin(t * Math.PI * 2) * 0.06 * Math.exp(-t);
      sy = 1 - Math.sin(t * Math.PI * 2) * 0.06 * Math.exp(-t);
    }
    // scroll squash
    const squash = Math.max(-0.1, Math.min(0.1, scrollVel * 0.0014));
    sx *= 1 + squash;
    sy *= 1 - squash;

    const px = petPos.x * w;
    const py = petPos.y * h + breathY;
    const sc = petPos.scale * breathS * bounceScale;
    const size = base;

    petActor.style.width = size + "px";
    petActor.style.height = size + "px";
    petActor.style.transform = "translate3d(" + (px - size / 2) + "px," + (py - size / 2) + "px,0)";

    const morphX = (petPos.sx || 1);
    const morphY = (petPos.sy || 1);
    var morphScale = 1, morphYaw = 0, morphOp = 1;
    if (petRig.dataset.morphPhase === "in") { morphScale = 0.93; morphYaw = (Number(petRig.dataset.morphDir) || 1) * 6; morphOp = 0.85; }
    else if (petRig.dataset.morphPhase === "out") { morphScale = 1.03; morphOp = 1; }
    petRig.style.opacity = String(morphOp);
    petRig.style.transform =
      "perspective(1000px) rotateX(" + (petPos.rx + gazeY) + "deg) rotateY(" +
      (petPos.ry + gazeX + extraSpin + morphYaw) + "deg) rotateZ(" + petPos.rz + "deg) scale(" +
      (sc * sx * morphX * morphScale) + "," + (sc * sy * morphY * morphScale) + ")";

    if (petHalo) {
      petHalo.style.background = "radial-gradient(circle, " + (petPos.halo || KEYFRAMES[0].halo) + " 0%, transparent 68%)";
    }
    if (petActor) {
      const fi = (typeof petPos.form === "number") ? petPos.form : Math.round(scrollProgress);
      petActor.setAttribute("data-form", String(Math.max(0, Math.min(5, fi))));
      var screenIdx = frozen ? freezeIdx : Math.round(scrollProgress);
      setPetClip(Math.max(0, Math.min(5, screenIdx)));
      document.body.classList.toggle("is-hero", screenIdx === 0);
    }

    // trail emission based on movement speed
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const speed = Math.hypot(petPos.x - petPrev.x, petPos.y - petPrev.y) * 40;
    if (speed > 0.04 && !reduceMotion) {
      emitTrail(px * dpr, py * dpr, speed);
    }
    petPrev.x = petPos.x;
    petPrev.y = petPos.y;
    syncPetFace();
  }

  function triggerBounce() {
    bounce.active = true;
    bounce.t = 0;
    bounce.spin = 360;
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    burstStardust(petPos.x * w * dpr, petPos.y * h * dpr);
  }

  /* ---- FAQ / Rules / Copy ---- */
  function buildFaq() {
    if (!faqList) return;
    faqList.innerHTML = FAQ.map(function(pair, i) {
      return (
        '<div class="faq-item punk-row" data-faq="' + i + '">' +
          '<button type="button" class="faq-q" aria-expanded="false">' +
            "<span>" + pair[0] + '</span><span class="faq-icon" aria-hidden="true">+</span>' +
          "</button>" +
          '<div class="faq-a"><div class="faq-a-inner"><p>' + pair[1] + "</p></div></div>" +
        "</div>"
      );
    }).join("");
    faqList.addEventListener("click", function(e) {
      const btn = e.target.closest(".faq-q");
      if (!btn) return;
      const item = btn.closest(".faq-item");
      const open = item.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function buildRules() {
    if (!fullRulesEl) return;
    fullRulesEl.innerHTML = FULL_RULES.map(function(pair) {
      return '<div class="modal-rule"><h3>' + pair[0] + "</h3><p>" + pair[1] + "</p></div>";
    }).join("");
  }

  function openFaq(index) {
    const items = faqList ? faqList.querySelectorAll(".faq-item") : [];
    items.forEach(function(el, i) {
      const on = i === index;
      el.classList.toggle("is-open", on);
      const btn = el.querySelector(".faq-q");
      if (btn) btn.setAttribute("aria-expanded", on ? "true" : "false");
    });
  }

  function showToast(msg) { /* removed v62 — inline pill only */ }

  var modalLastFocus = null;
  var modalCloseTimer = 0;
  function openModal() {
    if (!rulesModal) return;
    clearTimeout(modalCloseTimer);
    modalLastFocus = document.activeElement;
    rulesModal.hidden = false;
    rulesModal.setAttribute("aria-hidden", "false");
    void rulesModal.offsetWidth;
    rulesModal.classList.add("is-open");
    var c = document.getElementById("closeRules");
    if (c) c.focus({ preventScroll: true });
  }
  function closeModal() {
    if (!rulesModal || rulesModal.hidden) return;
    rulesModal.classList.remove("is-open");
    rulesModal.setAttribute("aria-hidden", "true");
    clearTimeout(modalCloseTimer);
    modalCloseTimer = setTimeout(function() { rulesModal.hidden = true; }, 280);
    if (modalLastFocus && modalLastFocus.focus) modalLastFocus.focus({ preventScroll: true });
  }
  document.getElementById("openRules") && document.getElementById("openRules").addEventListener("click", openModal);
  document.getElementById("closeRules") && document.getElementById("closeRules").addEventListener("click", closeModal);
  rulesModal && rulesModal.addEventListener("click", function(e) {
    if (e.target === rulesModal) closeModal();
  });
  document.addEventListener("keydown", function(e) {
    if (e.key === "Escape") closeModal();
  });

  document.querySelectorAll(".prompt").forEach(function(btn) {
    btn.addEventListener("click", function() {
      const text = btn.getAttribute("data-copy") || "";
      const done = function() {
        btn.classList.add("is-copied");
        const a = btn.querySelector(".prompt-a");
        if (a) a.textContent = "已复制 ✓";
        setTimeout(function() {
          btn.classList.remove("is-copied");
          if (a) a.textContent = "复制";
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(done);
      } else done();
    });
  });

  petActor && petActor.addEventListener("click", function(e) {
    e.preventDefault();
    triggerBounce();
  });

  /* ---- HUD / reveals ---- */
  function updateHud(p) {
    const pct = (p / Math.max(1, SCREEN_IDS.length - 1)) * 100;
    if (railFill) railFill.style.height = pct + "%";
    if (telDepth) telDepth.textContent = "DEPTH " + pct.toFixed(1) + "%";
    const idx = Math.round(p);
    document.querySelectorAll(".rail a").forEach(function(a) {
      a.classList.toggle("is-active", Number(a.getAttribute("data-nav")) === idx);
    });
    document.querySelectorAll(".screen").forEach(function(sec, n) {
      const on = Math.abs(n - p) < 0.72;
      sec.classList.toggle("is-inview", on);
      if (on) {
        sec.querySelectorAll(".reveal").forEach(function(el) {
          el.classList.add("is-shown");
          if (typeof gsap !== "undefined") gsap.set(el, { autoAlpha: 1, y: 0 });
        });
      }
    });
  }

  function setupReveals() {
    if (gsapOk && !reduceMotion) {
      gsap.utils.toArray(".reveal").forEach(function(el) {
        gsap.fromTo(el,
          { autoAlpha: 0, y: 36 },
          {
            autoAlpha: 1, y: 0, duration: 1.05, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 82%", toggleActions: "play none none reverse" }
          }
        );
      });
      // kinetic numerals
      gsap.utils.toArray(".price, .finale-price, .ladder .num").forEach(function(el) {
        gsap.fromTo(el,
          { autoAlpha: 0, y: 48, scale: 0.92 },
          {
            autoAlpha: 1, y: 0, scale: 1, duration: 1.15, ease: "power4.out",
            scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" }
          }
        );
      });
    } else {
      document.querySelectorAll(".reveal").forEach(function(el) { el.classList.add("is-shown"); });
    }
  }



  /* ---- v62 official Animated WebP clip switcher ---- */
  var activeClip = -1;
  var morphBusy = false;
  function setPetClip(idx, opts) {
    idx = Math.max(0, Math.min(5, idx | 0));
    if (idx === activeClip) return;
    opts = opts || {};
    var next = petClips[idx];
    if (!next) return;
    if (!next.getAttribute("src")) next.setAttribute("src", next.getAttribute("data-src"));
    var token = ++clipToken;
    var doMorph = !opts.instant && !reduceMotion && activeClip >= 0 && petRig && !document.body.classList.contains("is-intro");

    function swap() {
      if (token !== clipToken) return;
      next.classList.add("is-active");
      for (var i = 0; i < petClips.length; i++) {
        if (i === idx) continue;
        petClips[i].classList.remove("is-active");
        if (petClips[i].getAttribute("src")) petClips[i].removeAttribute("src");
      }
      activeClip = idx;
      warmNeighbors(idx);
    }

    function show() {
      if (token !== clipToken) return;
      if (!doMorph) { swap(); return; }
      morphBusy = true;
      petRig.classList.add("is-morphing");
      petRig.dataset.morphPhase = "in";
      petRig.dataset.morphDir = String(idx > activeClip ? 1 : -1);
      setTimeout(function () {
        if (token !== clipToken) return;
        swap();
        petRig.dataset.morphPhase = "out";
        setTimeout(function () {
          delete petRig.dataset.morphPhase;
          delete petRig.dataset.morphDir;
          morphBusy = false;
          if (petRig) petRig.classList.remove("is-morphing");
        }, 130);
      }, 90);
    }

    if (next.complete && next.naturalWidth > 0) show();
    else if (next.decode) next.decode().then(show, show);
    else next.addEventListener("load", show, { once: true });
  }
  var clipToken = 0;
  var warmed = {};
  function warmNeighbors(idx) {
    [idx + 1, idx - 1].forEach(function (j) {
      if (j < 0 || j > 5 || warmed[j]) return;
      var el = petClips[j];
      var url = el && (el.getAttribute("data-src") || el.getAttribute("src"));
      if (!url) return;
      warmed[j] = true;
      // fetch into HTTP cache only; no <img> is mounted, so nothing animates/decodes
      try { fetch(url, { credentials: "same-origin" }).then(function (r) { return r.blob(); }).catch(function () {}); } catch (e) {}
    });
  }
  function syncPetFace() {
    setPetClip(frozen ? freezeIdx : Math.round(scrollProgress));
  }

  /* ---- Freeze API for screenshots ---- */
  function freezePet(idx) {
    if (typeof skipIntro === "function") skipIntro(true);
    frozen = true;
    freezeIdx = Math.max(0, Math.min(KEYFRAMES.length - 1, idx | 0));
    const pose = poseForScreen(freezeIdx);
    Object.assign(petPos, pose);
    scrollProgress = freezeIdx;
    scrollVel = 0;
    bounce.active = false;
    updateHud(freezeIdx);
    var sid = SCREEN_IDS[freezeIdx];
    var sec = document.getElementById(sid);
    if (sec) {
      sec.querySelectorAll(".reveal").forEach(function(el) {
        el.classList.add("is-shown");
        if (typeof gsap !== "undefined") gsap.set(el, { autoAlpha: 1, y: 0 });
      });
    }
    renderPet();
    drawNebula(performance.now());
    drawStars(performance.now());
    if (petRig) { petRig.style.mixBlendMode = "normal"; petRig.style.filter = "none"; petRig.style.opacity = "1"; }
    setPetClip(freezeIdx, { instant: true });
    document.body.classList.toggle("is-hero", freezeIdx === 0);
    syncPetFace();
  }

  function unfreezePet() {
    frozen = false;
  }

  /* ---- Main loop ---- */
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    breath += dt;

    const sy = window.scrollY || 0;
    scrollVel = scrollVel * 0.82 + (sy - lastScrollY) * 0.18;
    lastScrollY = sy;

    if (!frozen) {
      scrollProgress = getProgress();
      const target = targetFromProgress(scrollProgress);
      // soft follow (spring-ish)
      const k = reduceMotion ? 1 : 1 - Math.exp(-6.4 * dt);
      petPos.x += (target.x - petPos.x) * k;
      petPos.y += (target.y - petPos.y) * k;
      petPos.scale += (target.scale - petPos.scale) * k;
      petPos.sx = (petPos.sx || 1) + ((target.sx || 1) - (petPos.sx || 1)) * k;
      petPos.sy = (petPos.sy || 1) + ((target.sy || 1) - (petPos.sy || 1)) * k;
      petPos.rx += (target.rx - petPos.rx) * k;
      petPos.ry += (target.ry - petPos.ry) * k;
      petPos.rz += (target.rz - petPos.rz) * k;
      petPos.halo = target.halo;
      petPos.form = target.form;
      updateHud(scrollProgress);
    }

    if (bounce.active) {
      bounce.t += dt * 1.6;
      if (bounce.t > 2.2) bounce.active = false;
    }

    renderPet();
    if (!reduceMotion) {
      drawNebula(ts);
      drawStars(ts);
      drawTrail(dt);
    } else {
      drawNebula(ts);
    }
    requestAnimationFrame(frame);
  }

  function ensureVideo() {
    /* v62: Animated WebP <img> clips — no <video> autoplay */
    setPetClip(0);
  }

  window.addEventListener("pointermove", function(e) {
    pointer.x = e.clientX / Math.max(1, window.innerWidth);
    pointer.y = e.clientY / Math.max(1, window.innerHeight);
  }, { passive: true });

  window.addEventListener("resize", function() {
    buildStars();
    resizeNebula();
  });

  // Init
  buildFaq();
  buildRules();
  buildStars();
  resizeNebula();
  ensureVideo();
  setPetClip(0);
  setupReveals();
  document.getElementById("hero") && document.getElementById("hero").classList.add("is-inview");
  Object.assign(petPos, poseForScreen(0));
  petPrev.x = petPos.x; petPrev.y = petPos.y;
  updateHud(0);
  drawNebula(performance.now());
  renderPet();
  requestAnimationFrame(frame);

  // Show hero reveals immediately
  document.querySelectorAll(".screen-hero .reveal, .screen-cta .reveal").forEach(function(el) {
    el.classList.add("is-shown");
  });


  /* ---- v69 opening intro: 2.65s 3D mist video, pixel-locked handoff ---- */
  var introStage = document.getElementById("introStage");
  var introVideo = document.getElementById("introVideo");
  var introSkipBtn = document.getElementById("introSkip");
  var introDone = false;
  var introFallback = 0;
  var introRaf = 0;

  function finishIntro(immediate, instantReveal) {
    if (introDone) return;
    introDone = true;
    if (introFallback) clearTimeout(introFallback);
    if (introRaf) cancelAnimationFrame(introRaf);
    var b = document.body;
    if (instantReveal) b.classList.add("intro-instant");
    b.classList.remove("is-intro");
    b.classList.remove("is-intro-active");
    b.classList.remove("is-revealing");
    b.classList.add("is-hero-revealed");
    setPetClip(0, { instant: true });
    if (introStage) {
      if (immediate) {
        introStage.style.transition = "none";
        introStage.style.display = "none";
      }
      introStage.classList.add("is-done");
      introStage.setAttribute("aria-hidden", "true");
    }
    setTimeout(function () {
      if (introVideo) { try { introVideo.pause(); } catch (e) {} }
      if (introStage) {
        introStage.style.display = "none";
        if (introStage.parentNode) introStage.parentNode.removeChild(introStage);
      }
    }, immediate ? 0 : 550);
    setTimeout(function () {
      b.classList.add("hero-reveal-done");
      b.classList.remove("intro-instant");
    }, instantReveal ? 60 : 1300);
  }
  function skipIntro(immediate) { finishIntro(true, true); }

  function watchIntroTime() {
    if (introDone || !introVideo) return;
    var d = introVideo.duration;
    if (d && isFinite(d) && introVideo.currentTime >= d - 0.45) { finishIntro(false, false); return; }
    introRaf = requestAnimationFrame(watchIntroTime);
  }

  function runIntro() {
    if (!introStage || !introVideo || reduceMotion) { finishIntro(true, true); return; }
    document.body.classList.add("is-intro-active");
    introVideo.addEventListener("timeupdate", function () {
      if (introVideo.duration && introVideo.currentTime >= introVideo.duration - 0.45) finishIntro(false, false);
    });
    introVideo.addEventListener("ended", function () { finishIntro(false, false); });
    introVideo.addEventListener("error", function () { finishIntro(false, false); });
    var src = introVideo.querySelector("source");
    if (src) src.addEventListener("error", function () { finishIntro(false, false); });
    if (introSkipBtn) introSkipBtn.addEventListener("click", function (e) { e.stopPropagation(); finishIntro(true, true); });
    introStage.addEventListener("click", function () { finishIntro(true, true); });
    introStage.addEventListener("touchmove", function () { finishIntro(true, true); }, { passive: true });
    window.addEventListener("wheel", function () { if (!introDone) finishIntro(true, true); }, { passive: true });
    window.addEventListener("keydown", function (e) {
      if (!introDone && (e.key === "Escape" || e.key === " " || e.key === "Spacebar" || e.code === "Space")) finishIntro(true, true);
    });
    introFallback = setTimeout(function () { finishIntro(false, false); }, 3800);
    introRaf = requestAnimationFrame(watchIntroTime);
    try {
      var p = introVideo.play();
      if (p && p.catch) p.catch(function () { finishIntro(false, false); });
    } catch (e) {
      finishIntro(false, false);
    }
  }

  var noIntro = /(?:\?|&)(?:nointro|freeze)=/i.test(location.search) || reduceMotion;
  if (noIntro) finishIntro(true, true);
  else runIntro();

  /* ---- v69 background music ---- */
  (function () {
    var audio = document.getElementById("bgmAudio");
    var btn = document.getElementById("bgmToggle");
    if (!audio || !btn) return;
    var TARGET = 0.30;
    var KEY = "d0_bgm_muted";
    var fadeRaf = 0;
    var playing = false;
    var userMuted = false;
    try { userMuted = sessionStorage.getItem(KEY) === "1"; } catch (e) {}
    var unlockEvents = ["pointerdown", "click", "touchstart", "wheel", "keydown"];

    function setUI(on) {
      btn.classList.toggle("is-playing", !!on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    }
    function fadeTo(to, ms, done) {
      if (fadeRaf) cancelAnimationFrame(fadeRaf);
      var from = audio.volume;
      var t0 = performance.now();
      function step(now) {
        var k = Math.min(1, (now - t0) / ms);
        var e = 1 - Math.pow(1 - k, 2);
        audio.volume = Math.max(0, Math.min(1, from + (to - from) * e));
        if (k < 1) fadeRaf = requestAnimationFrame(step);
        else { fadeRaf = 0; if (done) done(); }
      }
      fadeRaf = requestAnimationFrame(step);
    }
    function removeUnlock() {
      unlockEvents.forEach(function (ev) { window.removeEventListener(ev, onGesture, true); });
    }
    function onGesture(e) {
      if (e && e.target && btn.contains(e.target)) return;
      removeUnlock();
      if (!userMuted && !playing) startPlay();
    }
    function armUnlock() {
      unlockEvents.forEach(function (ev) { window.addEventListener(ev, onGesture, { capture: true, passive: true }); });
    }
    function startPlay() {
      var p;
      try { audio.volume = 0; p = audio.play(); } catch (e) { armUnlock(); return; }
      if (p && p.then) {
        p.then(function () {
          playing = true;
          removeUnlock();
          setUI(true);
          fadeTo(TARGET, 1200);
        }).catch(function () {
          playing = false;
          setUI(false);
          if (!userMuted) armUnlock();
        });
      } else {
        playing = true; setUI(true); fadeTo(TARGET, 1200);
      }
    }
    function stopPlay() {
      playing = false;
      setUI(false);
      fadeTo(0, 280, function () { try { audio.pause(); } catch (e) {} });
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (playing) {
        userMuted = true;
        try { sessionStorage.setItem(KEY, "1"); } catch (err) {}
        removeUnlock();
        stopPlay();
      } else {
        userMuted = false;
        try { sessionStorage.setItem(KEY, "0"); } catch (err) {}
        removeUnlock();
        startPlay();
      }
    });
    setUI(false);
    if (!userMuted && !reduceMotion) startPlay();
  })();

  window.__v11 = {
    freezePet: freezePet,
    unfreezePet: unfreezePet,
    openFaq: openFaq,
    finishIntro: finishIntro,
    skipIntro: skipIntro,
    KEYFRAMES: KEYFRAMES,
    SCREEN_IDS: SCREEN_IDS,
    glOk: !!glState,
  };
})();
