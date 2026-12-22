/* Chrome orb riding the ring track in retro-bg-orbit-2k.
   A mirror ball only looks real when its reflections stay fixed to the room while the ball travels, so the
   reflections are ray-traced per pixel (studio lights, the track, the artwork itself) instead of a spun sprite.
   Speed comes from energy conservation along the track: slow over the crest, fast through the low bend. */
(() => {
  "use strict";
  const canvas = document.getElementById("orbCanvas");
  if (!canvas) return;
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) { canvas.remove(); return; }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  const IW = 1280, IH = 720;
  // [x, y, half track width, ball radius] in 1280x720 artwork units, measured on the track centreline.
  const RAW = [
    [640, 832, 34, 31], [712, 776, 33, 31], [779, 714, 32, 31], [839, 674, 32, 31], [923, 625, 32, 31],
    [972, 591, 32, 31], [1015, 561, 32, 31], [1095, 493, 32, 31], [1152, 428, 31, 30], [1202, 362, 31, 30],
    [1237, 301, 31, 29], [1261, 239, 30, 28], [1262, 188, 27, 27], [1246, 151, 23, 26], [1211, 132, 19, 25],
    [1178, 130, 17, 25], [1118, 140, 15, 25], [1045, 162, 12, 26], [969, 196, 12, 28], [896, 236, 13, 30],
    [824, 283, 14, 33], [757, 337, 17, 37], [694, 399, 24, 41], [681, 455, 28, 45], [687, 492, 32, 47],
    [716, 526, 36, 49], [767, 558, 35, 50], [832, 578, 31, 51], [907, 591, 31, 52], [998, 597, 31, 53],
    [1096, 595, 31, 54], [1191, 587, 32, 55], [1277, 571, 33, 56], [1364, 551, 34, 57], [1463, 521, 35, 58],
  ];
  const FRONT_FROM = 23; // from here the track lies over the rising strip, so it hides the ball on its way up
  const CREST_AT = 14;

  function catmull(k, a, b, c, d) {
    return 0.5 * ((2 * b) + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
  }
  const path = [];
  for (let i = 0; i < RAW.length - 1; i++) {
    const p0 = RAW[Math.max(0, i - 1)], p1 = RAW[i], p2 = RAW[i + 1], p3 = RAW[Math.min(RAW.length - 1, i + 2)];
    for (let s = 0; s < 24; s++) {
      const k = s / 24;
      path.push({ x: catmull(k, p0[0], p1[0], p2[0], p3[0]), y: catmull(k, p0[1], p1[1], p2[1], p3[1]),
        w: catmull(k, p0[2], p1[2], p2[2], p3[2]), r: catmull(k, p0[3], p1[3], p2[3], p3[3]), over: i >= FRONT_FROM, front: i >= CREST_AT ? 1 : 0 });
    }
  }
  const CREST_Y = 130, CREST_SPEED = 118, GRAVITY = 11;
  let clock = 0;
  path.forEach((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    p.tx = (b.x - a.x) / len; p.ty = (b.y - a.y) / len;
    p.v = CREST_SPEED * Math.sqrt(1 + GRAVITY * Math.max(0, p.y - CREST_Y) / 600) * (0.55 + p.r / 62);
    if (i) clock += Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y) / ((p.v + path[i - 1].v) / 2);
    p.t = clock;
  });
  const RIDE = clock, LAP = RIDE + 2.1;

  function at(t) {
    let lo = 0, hi = path.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path[m].t <= t) lo = m; else hi = m; }
    const a = path[lo], b = path[hi], k = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1)));
    const mix = (q) => a[q] + (b[q] - a[q]) * k;
    return { x: mix("x"), y: mix("y"), w: mix("w"), r: mix("r"), tx: mix("tx"), ty: mix("ty"), front: a.front };
  }

  /* R: the front run of the track (hides what passes under it). G: the whole track (where shadow and reflection land). */
  function buildMask() {
    const c = document.createElement("canvas");
    c.width = IW; c.height = IH;
    const g = c.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, IW, IH);
    g.globalCompositeOperation = "lighter";
    const band = (pts, color) => {
      g.fillStyle = color; g.beginPath();
      pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p.x - p.ty * p.w, p.y + p.tx * p.w));
      for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i].x + pts[i].ty * pts[i].w, pts[i].y - pts[i].tx * pts[i].w);
      g.closePath(); g.fill();
    };
    band(path.filter((p) => p.over), "#f00");
    band(path, "#0f0");
    return c;
  }

  const VS_QUAD = `#version 300 es
  in vec2 q; uniform vec2 uView, uC; uniform float uR; out vec2 p; out vec2 px;
  void main(){ p = q * 3.4; px = uC + vec2(p.x, -p.y) * uR; vec2 n = px / uView * 2. - 1.; gl_Position = vec4(n.x, -n.y, 0., 1.); }`;

  const FS_BALL = `#version 300 es
  precision highp float;
  in vec2 p; in vec2 px; out vec4 o;
  uniform sampler2D uArt, uMask; uniform vec4 uMap; uniform vec2 uTan, uPos; uniform float uR, uW, uBack, uDpr;
  const vec3 U = vec3(0., .8, .6);
  vec2 artUv(vec2 s){ return (s - uMap.xy) / uMap.zw; }
  vec3 art(vec2 s, float lod){ vec3 c = textureLod(uArt, clamp(artUv(s), .003, .997), lod).rgb; return pow(c, vec3(2.2)) * 1.25; }
  float box(vec3 d, vec3 l, vec3 right, vec2 size, float soft){
    float f = dot(d, l); if (f <= 0.) return 0.;
    vec3 up = cross(l, right); vec2 h = abs(vec2(dot(d, right), dot(d, up)) / f) - size;
    return (1. - smoothstep(-soft, soft, h.x)) * (1. - smoothstep(-soft, soft, h.y));
  }
  vec3 studio(vec3 d){
    float e = dot(d, U);
    vec3 c = mix(vec3(.0015,.001,.004), vec3(.016,.012,.034), smoothstep(.15, 1., e));
    // the lights stand still in the room: their direction from the ball changes as it travels
    vec3 key = normalize(vec3(-.55, 1.45, .72) - vec3(uPos * vec2(.95, .55), 0.));
    vec3 kr = normalize(cross(vec3(.18, .1, 1.), key));
    float kb = box(d, key, kr, vec2(1.02, .60), .13);
    float fall = smoothstep(-.75, .62, dot(d, kr) * .55 + .75 * d.y);
    c += kb * mix(vec3(.20,.20,.30), vec3(1.75,1.70,1.80), fall * fall);
    vec3 strip = normalize(vec3(-1.35, .18, .62) - vec3(uPos * vec2(.8, .35), 0.));
    c += box(d, strip, normalize(cross(vec3(.1, 1., .1), strip)), vec2(.10, .95), .05) * vec3(.62, .16, 1.35);
    vec3 fill = normalize(vec3(1.5, .55, .30) - vec3(uPos * .6, 0.));
    c += box(d, fill, normalize(cross(vec3(0., 1., 0.), fill)), vec2(.13, .62), .10) * vec3(.72, .60, 1.0);
    c += pow(max(0., dot(d, normalize(vec3(.62, .60, .50)))), 260.) * vec3(2.2);
    return c;
  }
  vec3 metal(float a, float b, float d){
    float fine = smoothstep(.25, 1.4, d);
    float g = .5 + .5 * sin(b * 6.5 + 1.1 * sin(b * 3.) + .8); float h = .5 + .5 * sin(b * 21.);
    vec3 c = mix(vec3(.018,.018,.034), vec3(.62,.62,.76), pow(g, 2.6) * .9 + h * .07 * fine);
    c *= .55 + .45 * sin(a * .55 + 1.4);
    return c * (1. - .94 * exp(-d * 1.05));
  }
  void main(){
    float r2 = dot(p, p), aa = 1.2 / (uR * uDpr), r = sqrt(r2);
    vec3 T = normalize(vec3(uTan.x, -uTan.y, uTan.y * .8 / .6)); vec3 B = normalize(cross(U, T));
    vec2 m = texture(uMask, clamp(artUv(px), 0., 1.)).rg;
    vec2 uvp = artUv(px); float inside = step(0., uvp.x) * step(uvp.x, 1.) * step(0., uvp.y) * step(uvp.y, 1.);
    vec3 col = vec3(0.); float al = 0.;

    // the track around the ball: contact shadow, then the ball mirrored in the polished metal
    vec3 X = vec3(p, (-1. - U.y * p.y) / U.z); vec3 C = -U; float d = length(X - C);
    float on = m.g * inside * (uBack > .5 ? 1. - m.r : 1.);
    // only the band it rolls on: another strip crossing underneath is far below and gets neither
    float half_ = uW / uR / max(.35, abs(dot(B.xy, vec2(uTan.y, uTan.x))));
    on *= 1. - smoothstep(half_ * 1.05, half_ * 1.45, abs(dot(X - C, B)));
    float occ = .98 * exp(-d * d * .42) + .34 * exp(-d * .7);
    al = clamp(occ, 0., .95) * on;
    vec3 rd = reflect(vec3(0., 0., -1.), U); float bq = dot(X, rd), cq = dot(X, X) - 1., disc = bq * bq - cq;
    if (disc > 0.) {
      vec3 h = X + rd * (-bq - sqrt(disc)); vec3 rr = reflect(rd, h);
      float k = smoothstep(0., .35, disc) * exp(-max(0., d - .7) * .75) * on;
      vec3 rc = studio(rr) * .62 + vec3(.010, .007, .02);
      col = mix(col, rc, k * .9); al = mix(al, .92, k * .9);
      col *= mix(1., al, 1.);
    }
    // light the ball throws back onto the track
    col += vec3(.55, .48, .85) * .16 * exp(-pow(d - 1.75, 2.) * 3.) * on;

    float cover = 1. - smoothstep(1. - aa, 1. + aa, r);
    if (cover > 0.) {
      vec3 N = vec3(p, sqrt(max(0., 1. - min(r2, 1.)))); N = normalize(N);
      vec3 R = 2. * N.z * N - vec3(0., 0., 1.); float e = dot(R, U); vec3 c;
      vec3 sky = studio(R);
      // grazing rays carry on into the scene behind the ball
      vec3 behind = art(px + vec2(R.x, -R.y) * uR * 3.2, 3.) * 1.15;
      sky = mix(sky, behind + sky * .35, smoothstep(.05, -.75, R.z));
      vec3 ground = sky;
      if (e < -.001) {
        float t = (-1. - dot(N, U)) / e; vec3 H = N + R * t; vec3 L = H - C; float a = dot(L, T), b = dot(L, B), dd = length(L);
        vec2 sn = vec2(uTan.y, uTan.x);
        float w = uW / uR / max(.35, abs(dot(B.xy, sn))), edge = .03 + .035 * dd;
        float onT = 1. - smoothstep(w - edge, w + edge, abs(b));
        vec3 far = art(uvp.x * 0. + px + vec2(L.x, -L.y) * uR * .9, 2.5 + min(3., dd * .35));
        vec3 track = metal(a, b / w * 1.6, dd) + smoothstep(.10, .0, abs(abs(b) - w * .97)) * vec3(.75,.72,.95) * smoothstep(.6, 2.2, dd) * .7;
        ground = mix(far * (1. - .55 * exp(-dd * .5)), track, onT * exp(-max(0., dd - 3.) * .10));
      }
      c = mix(ground, sky, smoothstep(-.02, .02, e));
      float fr = pow(1. - N.z, 4.);
      c = c * mix(vec3(.86,.85,.92), vec3(1.), fr) + fr * vec3(.30,.24,.50) * .22;
      c *= 1. - .55 * smoothstep(.25, -1., dot(N, U)) * (1. - fr);
      c += smoothstep(.955, .99, r) * (.04 + .55 * pow(max(0., dot(normalize(p), normalize(vec2(-.45, .9)))), 3.) + .20 * pow(max(0., dot(normalize(p), normalize(vec2(.8, -.6)))), 4.)) * vec3(.88,.82,1.);
      float hide = uBack > .5 ? 1. - m.r * inside : 1.;
      cover *= hide;
      col = mix(col, c, cover); al = mix(al, 1., cover);
    }
    // soft bloom where the key light burns out, additive
    float hide2 = uBack > .5 ? 1. - m.r * inside : 1.;
    col += vec3(.80,.72,1.) * (.012 * exp(-max(0., r - .9) * 2.2) + .035 * exp(-dot(p - vec2(-.2,.5), p - vec2(-.2,.5)) * 3.5)) * hide2;
    col = col * (1. + col * .10) / (1. + col * .72) * 1.32;
    col = pow(max(col, 0.), vec3(1. / 2.2));
    float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
    float edgeFade = 1. - smoothstep(2.7, 3.35, max(abs(p.x), abs(p.y)));
    float lum = max(col.r, max(col.g, col.b));
    // pixels with no body of their own (glow) stay additive: colour without alpha
    vec3 pre = mix(col, col * 1., al) + n * .012 * al;
    pre *= al > .001 ? 1. : smoothstep(.0, .5, lum);
    o = vec4(pre, al) * edgeFade;
  }`;

  const VS_DUST = `#version 300 es
  in vec4 aPos; in vec4 aRnd; in vec2 aMeta; uniform vec4 uMap; uniform vec2 uView; uniform float uT, uDpr, uScale; out float vA; out float vG; out float vBack; out vec2 vPx; out float vH;
  void main(){
    float age = uT - aMeta.x, life = .9 + aRnd.x * 2.3, k = age / life; vA = 0.;
    vec2 s = aPos.xy; float ease = 1. - exp(-max(age, 0.) * 2.1);
    s += aPos.zw * ease * (10. + aRnd.y * 34.);                             // carried on a little by the ball
    s += vec2(-aPos.w, aPos.z) * (aRnd.z - .5) * ease * 9.; s.y -= ease * aRnd.y * 7. - max(age, 0.) * 1.6;
    vPx = uMap.xy + s / vec2(1280., 720.) * uMap.zw;
    float tw = .55 + .45 * sin(age * (5. + aRnd.z * 9.) + aRnd.w * 40.);
    if (k > 0. && k < 1.) vA = smoothstep(0., .05, k) * pow(1. - k, 1.7) * tw;
    vG = aRnd.w; vBack = aMeta.y; vH = aRnd.x;
    vec2 n = vPx / uView * 2. - 1.; gl_Position = vA > .004 ? vec4(n.x, -n.y, 0., 1.) : vec4(2., 2., 0., 1.);
    gl_PointSize = (vG > .965 ? 11. : 2.1 + aRnd.y * 2.2) * uScale * uDpr;
  }`;
  const FS_DUST = `#version 300 es
  precision highp float; in float vA, vG, vBack, vH; in vec2 vPx; uniform sampler2D uMask; uniform vec4 uMap; out vec4 o;
  void main(){
    vec2 c = gl_PointCoord * 2. - 1.; float a;
    if (vG > .965) { a = exp(-dot(c, c) * 26.) + .55 * exp(-abs(c.x) * 26.) * (1. - abs(c.y)) * (1. - abs(c.y)) + .55 * exp(-abs(c.y) * 26.) * (1. - abs(c.x)) * (1. - abs(c.x)); }
    else a = smoothstep(1., .1, length(c));
    if (vBack > .5) a *= 1. - texture(uMask, (vPx - uMap.xy) / uMap.zw).r;
    vec3 t = mix(vec3(1., .985, 1.), vec3(.80, .68, 1.), step(.62, vH));
    o = vec4(t * a * vA, 0.);
  }`;

  function program(vs, fs) {
    const pr = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("orb shader: " + gl.getShaderInfoLog(s));
      gl.attachShader(pr, s);
    });
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("orb link: " + gl.getProgramInfoLog(pr));
    const u = {}, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(pr, i).name; u[name] = gl.getUniformLocation(pr, name); }
    return { pr, u };
  }

  let ball, dust, quadVao, dustVao, artTex, maskTex, dustCount = 0, artReady = false;
  function setup() {
    ball = program(VS_QUAD, FS_BALL); dust = program(VS_DUST, FS_DUST);
    const attr = (pr, name, size, stride, off) => {
      const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, off);
    };
    quadVao = gl.createVertexArray(); gl.bindVertexArray(quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    attr(ball.pr, "q", 2, 0, 0);

    let seed = 20261222;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const data = [];
    for (let i = 0; i < 2600; i++) {
      const p = at(rnd() * RIDE), side = (rnd() + rnd() - 1) * p.w * 0.92;
      data.push(p.x - p.ty * side, p.y + p.tx * side, p.tx, p.ty, rnd(), rnd(), rnd(), rnd(), 0, p.front ? 0 : 1);
      const n = data.length; let best = 0, bd = 1e9;
      for (let j = 0; j < path.length; j += 3) { const q = Math.hypot(path[j].x - p.x, path[j].y - p.y); if (q < bd && path[j].front === p.front) { bd = q; best = j; } }
      data[n - 2] = path[best].t + 0.05;
    }
    dustCount = data.length / 10;
    dustVao = gl.createVertexArray(); gl.bindVertexArray(dustVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    attr(dust.pr, "aPos", 4, 40, 0); attr(dust.pr, "aRnd", 4, 40, 16); attr(dust.pr, "aMeta", 2, 40, 32);

    const tex = (src, mips) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (mips) gl.generateMipmap(gl.TEXTURE_2D);
      return t;
    };
    maskTex = tex(buildMask(), false);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = 1024; c.height = 576;
      c.getContext("2d").drawImage(img, 0, 0, 1024, 576);
      artTex = tex(c, true); artReady = true; draw();
    };
    img.src = "./assets/retro-bg-orbit-2k.webp?v=92f";
  }

  let W = 1, H = 1, dpr = 1, map = [0, 0, 1, 1];
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2, 2880 / Math.max(W, H));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    // mirrors background-size: cover and background-position: 86% 52% on .retro-bg-image
    const s = Math.max(W / IW, H / IH);
    map = [(W - IW * s) * 0.86, (H - IH * s) * 0.52, IW * s, IH * s];
    if (artReady) draw();
  }

  let time = 0.2;
  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!artReady) return;
    const s = map[2] / IW, t = time % LAP;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, artTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, maskTex);

    gl.useProgram(dust.pr); gl.bindVertexArray(dustVao);
    gl.uniform1i(dust.u.uMask, 1); gl.uniform4fv(dust.u.uMap, map); gl.uniform2f(dust.u.uView, W, H);
    gl.uniform1f(dust.u.uT, t); gl.uniform1f(dust.u.uDpr, dpr); gl.uniform1f(dust.u.uScale, Math.max(0.8, Math.min(1.5, s)));
    gl.drawArrays(gl.POINTS, 0, dustCount);

    if (t > RIDE) return;
    const p = at(t), R = p.r * s, cx = map[0] + p.x * s, cy = map[1] + p.y * s - R * 0.8;
    if (cx < -R * 3.4 || cx > W + R * 3.4 || cy > H + R * 3.4) return;
    gl.useProgram(ball.pr); gl.bindVertexArray(quadVao);
    gl.uniform1i(ball.u.uArt, 0); gl.uniform1i(ball.u.uMask, 1); gl.uniform4fv(ball.u.uMap, map);
    gl.uniform2f(ball.u.uView, W, H); gl.uniform2f(ball.u.uC, cx, cy); gl.uniform1f(ball.u.uR, R); gl.uniform1f(ball.u.uDpr, dpr);
    gl.uniform1f(ball.u.uW, p.w * s); gl.uniform2f(ball.u.uTan, p.tx, p.ty); gl.uniform1f(ball.u.uBack, p.front ? 0 : 1);
    gl.uniform2f(ball.u.uPos, (p.x - 960) / 420, (360 - p.y) / 300);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // A dialog covers the page with a blurred scrim; holding the orb there keeps the blur from being recomputed every frame.
  const covered = () => !!document.querySelector(".dlg-scrim:not([hidden])");
  let last = 0, held = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (held || document.hidden || reduce.matches || (window.__v89CloseProgress || 0) > 0.7) return;
    if (document.documentElement.classList.contains("v89-intro-active") || covered()) return;
    time += dt; draw();
  }

  window.__orb = { lap: LAP, ride: RIDE, seek(t) { held = t !== null; if (held) { time = t; draw(); } } };
  try { setup(); } catch (err) { console.warn(err.message); canvas.remove(); return; }
  canvas.addEventListener("webglcontextlost", () => { held = true; });
  resize();
  window.addEventListener("resize", resize);
  if (reduce.matches) time = path[Math.round(22.4 * 24)].t;
  requestAnimationFrame(frame);
})();
