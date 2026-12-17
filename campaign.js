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
    { bg: [0.020, 0.027, 0.071], core: [0.847, 0.608, 0.392], dust: [0.290, 0.153, 0.424], accent: [0.55, 0.42, 0.78] },
    { bg: [0.078, 0.024, 0.051], core: [0.831, 0.631, 0.416], dust: [0.549, 0.176, 0.259], accent: [0.72, 0.35, 0.42] },
    { bg: [0.016, 0.075, 0.094], core: [0.533, 0.773, 0.800], dust: [0.082, 0.329, 0.388], accent: [0.35, 0.65, 0.70] },
    { bg: [0.067, 0.047, 0.027], core: [0.910, 0.831, 0.706], dust: [0.420, 0.278, 0.149], accent: [0.78, 0.58, 0.35] },
    { bg: [0.024, 0.051, 0.129], core: [0.498, 0.427, 0.769], dust: [0.118, 0.247, 0.541], accent: [0.40, 0.48, 0.85] },
    { bg: [0.059, 0.024, 0.110], core: [0.941, 0.788, 0.553], dust: [0.357, 0.133, 0.471], accent: [0.65, 0.35, 0.78] }
  ];

  const KEYFRAMES = [
    { x: 0.50, y: 0.52, scale: 0.86, rx: 0,  ry: 0,   rz: 0,  halo: "rgba(170,150,255,0.40)" },
    { x: 0.76, y: 0.50, scale: 1.10, rx: 6,  ry: -28, rz: -4, halo: "rgba(210,140,160,0.32)" },
    { x: 0.24, y: 0.50, scale: 1.10, rx: -5, ry: 28,  rz: 4,  halo: "rgba(120,210,220,0.30)" },
    { x: 0.76, y: 0.48, scale: 1.04, rx: 8,  ry: -22, rz: -3, halo: "rgba(232,212,180,0.28)" },
    { x: 0.24, y: 0.52, scale: 1.08, rx: -6, ry: 24,  rz: 5,  halo: "rgba(130,170,255,0.32)" },
    { x: 0.50, y: 0.54, scale: 0.90, rx: -3, ry: 0,   rz: 0,  halo: "rgba(240,201,141,0.36)" }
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
  const petHalo = document.getElementById("petHalo");
  const petOrbit = document.getElementById("petOrbit");
  const petVideo = document.getElementById("petVideo");
  const petPoster = document.getElementById("petPoster");
  const toastEl = document.getElementById("toast");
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
  let petPos = { x: 0.5, y: 0.5, scale: 1, rx: 0, ry: 0, rz: 0 };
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
    "  float t = u_time * 0.018;\n" +
    "  vec2 drift = vec2(sin(t * 0.7), cos(t * 0.55)) * 0.15;\n" +
    "\n" +
    "  vec2 q = p * 1.35 + drift;\n" +
    "  float n1 = fbm(q + vec2(0.0, t * 0.4));\n" +
    "  float n2 = fbm(q * 1.7 + vec2(n1 * 1.4 + t * 0.2, n1 * 0.8));\n" +
    "  float n3 = fbm(q * 2.4 + vec2(n2 * 1.8, -n2 * 1.2 + t * 0.15));\n" +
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
    "  col += u_dust * (milky * 0.75 + lanes * 0.35);\n" +
    "  col += u_core * (knots * 0.55 + glow * 0.28);\n" +
    "  col += u_accent * (glow * 0.25 + knots * 0.15);\n" +
    "  col = mix(col, col * vec3(0.55, 0.48, 0.62), lanes * 0.7);\n" +
    "  vec3 nebStars = vec3(0.95, 0.92, 0.85) * starField;\n" +
    "\n" +
    "  float bloom = pow(milky, 4.0) * 0.35;\n" +
    "  col += u_core * bloom * 0.6;\n" +
    "\n" +
    "  float vig = smoothstep(1.35, 0.25, length((uv - 0.5) * vec2(1.1, 1.0)));\n" +
    "  col *= 0.55 + 0.45 * vig;\n" +
    "  col = mix(col, col * vec3(1.05, 0.98, 0.90), 0.18);\n" +
    "\n" +
    "  float grain = (hash(uv * u_res + fract(u_time * 17.0)) - 0.5) * 0.045;\n" +
    "  col += grain;\n" +
    "\n" +
    "  col = max(col, u_bg * 0.85);\n" +
    "  vec3 lum = vec3(0.2126, 0.7152, 0.0722);\n" +
    "  float L = dot(col, lum);\n" +
    "  float Lc = 0.62 * (1.0 - exp(-L / 0.34));\n" +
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
    gl.uniform3fv(uniforms.u_core, pal.core);
    gl.uniform3fv(uniforms.u_dust, pal.dust);
    gl.uniform3fv(uniforms.u_accent, pal.accent);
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
        bright: 0.35 + Math.random() * 0.65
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
      // slow drift + scroll pan
      let x3 = s.x + Math.sin(time * 0.00005 + s.tw) * 0.002;
      let y3 = s.y + scrollProgress * -0.01 * (1.1 - s.z);
      const z = s.z;
      const px = cx + (x3 / z) * fov;
      const py = cy + (y3 / z) * fov;
      if (px < -40 || py < -40 || px > w + 40 || py > h + 40) continue;

      const size = (s.r / z) * (0.7 + warp * 0.5);
      const alpha = s.bright * (0.35 + 0.65 * (1 - z)) * (0.55 + 0.45 * Math.sin(time * 0.002 + s.tw));
      const col = s.c;

      if (warp > 0.05) {
        // radial/vertical warp streak
        const streak = warp * (18 / z);
        const dx = (px - cx) / Math.max(1, Math.hypot(px - cx, py - cy));
        const dy = (py - cy) / Math.max(1, Math.hypot(px - cx, py - cy));
        const sx = px - dx * streak * Math.sign(scrollVel || 1);
        const sy = py - dy * streak * Math.sign(scrollVel || 1) - Math.sign(scrollVel || 1) * streak * 0.35;
        const g = ctx.createLinearGradient(sx, sy, px, py);
        g.addColorStop(0, "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0)");
        g.addColorStop(1, "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + Math.min(0.75, alpha * 0.85) + ")");
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.min(2.2, Math.max(0.6, size * 0.7));
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(px, py);
        ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + alpha + ")";
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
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
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const y = window.scrollY || 0;
    return Math.min(SCREEN_IDS.length - 1, Math.max(0, (y / max) * (SCREEN_IDS.length - 1)));
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpPose(a, b, t) {
    const e = t * t * (3 - 2 * t); // smoothstep
    return {
      x: lerp(a.x, b.x, e),
      y: lerp(a.y, b.y, e),
      scale: lerp(a.scale, b.scale, e),
      rx: lerp(a.rx, b.rx, e),
      ry: lerp(a.ry, b.ry, e),
      rz: lerp(a.rz, b.rz, e),
      halo: t < 0.5 ? a.halo : b.halo
    };
  }

  // Curved bezier between keyframes (control points bow outward)
  function bezierPose(a, b, t) {
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5 - 0.08; // arc upward
    const bow = (b.x - a.x) * 0.18;
    const c1 = { x: a.x + bow, y: a.y - 0.06, scale: a.scale, rx: a.rx, ry: a.ry * 1.15, rz: a.rz - 2, halo: a.halo };
    const c2 = { x: b.x - bow, y: midY, scale: (a.scale + b.scale) * 0.55, rx: (a.rx+b.rx)*0.5, ry: (a.ry+b.ry)*0.5, rz: (a.rz+b.rz)*0.5, halo: b.halo };
    // cubic bezier on each field
    function bez(p0, p1, p2, p3, u) {
      const m = 1 - u;
      return m*m*m*p0 + 3*m*m*u*p1 + 3*m*u*u*p2 + u*u*u*p3;
    }
    const u = t * t * (3 - 2 * t);
    return {
      x: bez(a.x, c1.x, c2.x, b.x, u),
      y: bez(a.y, c1.y, c2.y, b.y, u),
      scale: bez(a.scale, c1.scale, c2.scale, b.scale, u),
      rx: bez(a.rx, c1.rx, c2.rx, b.rx, u),
      ry: bez(a.ry, c1.ry, c2.ry, b.ry, u),
      rz: bez(a.rz, c1.rz, c2.rz, b.rz, u),
      halo: u < 0.5 ? a.halo : b.halo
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
    if (idx === 0) {
      const a = slotAnchor("#heroSlot", kf);
      return Object.assign({}, kf, { x: 0.5, y: Math.min(0.56, Math.max(0.48, a.y + 0.02)), scale: narrow ? 0.82 : 0.86 });
    }
    if (idx === 5) {
      const a = slotAnchor("#ctaSlot", kf);
      return Object.assign({}, kf, { x: 0.5, y: Math.min(0.60, Math.max(0.54, a.y + 0.04)), scale: narrow ? 0.78 : 0.82 });
    }
    if (narrow) {
      return Object.assign({}, kf, {
        x: kf.x > 0.5 ? 0.72 : 0.28,
        y: 0.72,
        scale: Math.min(0.78, kf.scale * 0.7),
        ry: kf.ry * 0.55
      });
    }
    return Object.assign({}, kf);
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

    petRig.style.transform =
      "perspective(1000px) rotateX(" + (petPos.rx + gazeY) + "deg) rotateY(" +
      (petPos.ry + gazeX + extraSpin) + "deg) rotateZ(" + petPos.rz + "deg) scale(" +
      (sc * sx) + "," + (sc * sy) + ")";

    if (petHalo) {
      petHalo.style.background = "radial-gradient(circle, " + (petPos.halo || KEYFRAMES[0].halo) + " 0%, transparent 68%)";
    }

    // trail emission based on movement speed
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const speed = Math.hypot(petPos.x - petPrev.x, petPos.y - petPrev.y) * 40;
    if (speed > 0.04 && !reduceMotion) {
      emitTrail(px * dpr, py * dpr, speed);
    }
    petPrev.x = petPos.x;
    petPrev.y = petPos.y;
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
        '<div class="faq-item" data-faq="' + i + '">' +
          '<button type="button" class="faq-q" aria-expanded="false">' +
            "<span>" + pair[0] + '</span><span class="faq-icon" aria-hidden="true">+</span>' +
          "</button>" +
          '<div class="faq-a">' + pair[1] + "</div>" +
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

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg || "已复制 ✓";
    toastEl.hidden = false;
    toastEl.classList.add("is-on");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function() {
      toastEl.classList.remove("is-on");
      setTimeout(function() { toastEl.hidden = true; }, 250);
    }, 1400);
  }

  document.getElementById("openRules") && document.getElementById("openRules").addEventListener("click", function() {
    if (rulesModal) rulesModal.hidden = false;
  });
  document.getElementById("closeRules") && document.getElementById("closeRules").addEventListener("click", function() {
    if (rulesModal) rulesModal.hidden = true;
  });
  rulesModal && rulesModal.addEventListener("click", function(e) {
    if (e.target === rulesModal) rulesModal.hidden = true;
  });

  document.querySelectorAll(".prompt").forEach(function(btn) {
    btn.addEventListener("click", function() {
      const text = btn.getAttribute("data-copy") || "";
      const done = function() {
        btn.classList.add("is-copied");
        const a = btn.querySelector(".prompt-a");
        if (a) a.textContent = "已复制 ✓";
        showToast("已复制 ✓");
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

  /* ---- Freeze API for screenshots ---- */
  function freezePet(idx) {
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
    if (petPoster) { petPoster.style.opacity = "1"; petPoster.style.filter = "none"; }
    if (petVideo) {
      try { petVideo.pause(); } catch (e) {}
      petVideo.style.opacity = "0";
    }
    if (petRig) { petRig.style.mixBlendMode = "screen"; petRig.style.opacity = "1"; }
  }

  function unfreezePet() {
    frozen = false;
    if (petVideo) {
      petVideo.style.opacity = "0.95";
      petVideo.play && petVideo.play().catch(function(){});
    }
    if (petPoster) petPoster.style.opacity = "0";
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
      const k = reduceMotion ? 1 : 1 - Math.exp(-10 * dt);
      petPos.x += (target.x - petPos.x) * k;
      petPos.y += (target.y - petPos.y) * k;
      petPos.scale += (target.scale - petPos.scale) * k;
      petPos.rx += (target.rx - petPos.rx) * k;
      petPos.ry += (target.ry - petPos.ry) * k;
      petPos.rz += (target.rz - petPos.rz) * k;
      petPos.halo = target.halo;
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
    if (!petVideo) return;
    petVideo.muted = true;
    petVideo.playsInline = true;
    const play = function() { petVideo.play().catch(function(){}); };
    play();
    document.addEventListener("visibilitychange", function() {
      if (!document.hidden) play();
    });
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

  window.__v11 = {
    freezePet: freezePet,
    unfreezePet: unfreezePet,
    openFaq: openFaq,
    KEYFRAMES: KEYFRAMES,
    SCREEN_IDS: SCREEN_IDS,
    glOk: !!glState
  };
})();
