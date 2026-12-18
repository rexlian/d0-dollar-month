/* ==========================================================================
   D0 "$1 用 D0 一个月" — v86d Three-Layer Awwwards/Saffron WebGL Engine
   - Layer A: Continuous 220x120 GL_TRIANGLES Silky Volumetric Wave Mesh
              + Glowing Multi-Depth Topographic Contour Ribbons
   - Layer B: 56,000 Structured Multi-Layer Terrain Particles riding the
              exact 3D heightfield (ridge crests, contour streams, rising embers)
   - Layer C: 28,000 True-Bokeh 3D Floating Sculpture Particles (00–05)
              3-tier size & luminosity hierarchy with Gaussian optical bokeh
   ========================================================================== */
(() => {
  "use strict";

  const canvas = document.getElementById("particleField");
  if (!canvas) return;

  const state = {
    targetScroll: 0,
    currentScroll: 0,
    mouseX: 0,
    mouseY: 0,
    targetMouseX: 0,
    targetMouseY: 0,
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    time: 0,
    intro: 0,
    mode: "none"
  };

  window.__v86Particles = {
    setScrollTarget(v) {
      state.targetScroll = Math.max(0, Math.min(5, v));
    },
    snapScroll(v) {
      const clamped = Math.max(0, Math.min(5, v));
      state.targetScroll = clamped;
      state.currentScroll = clamped;
    },
    getMode() {
      return state.mode;
    }
  };

  window.addEventListener("pointermove", (e) => {
    state.targetMouseX = (e.clientX / Math.max(1, state.width)) * 2 - 1;
    state.targetMouseY = -((e.clientY / Math.max(1, state.height)) * 2 - 1);
  }, { passive: true });

  window.addEventListener("pointerleave", () => {
    state.targetMouseX = 0;
    state.targetMouseY = 0;
  }, { passive: true });

  // Deterministic PRNG
  let seed = 8642027;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function gaussian() {
    let u = 0, v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }
  function mixAngle(a, b, t) { return a + (b - a) * t; }

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error("Shader compile error:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  // Shared GLSL heightfield math so Layer A (silk mesh) and Layer B (56k terrain particles) lock seamlessly
  const SHARED_HEIGHT_GLSL = [
    "float hash21(vec2 p) {",
    "  p = fract(p * vec2(123.34, 456.21));",
    "  p += dot(p, p + 45.32);",
    "  return fract(p.x * p.y);",
    "}",
    "float vnoise(vec2 p) {",
    "  vec2 i = floor(p);",
    "  vec2 f = fract(p);",
    "  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);",
    "  float a = hash21(i);",
    "  float b = hash21(i + vec2(1.0, 0.0));",
    "  float c = hash21(i + vec2(0.0, 1.0));",
    "  float d = hash21(i + vec2(1.0, 1.0));",
    "  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);",
    "}",
    "float fbm(vec2 p) {",
    "  float v = 0.0;",
    "  float amp = 0.52;",
    "  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);",
    "  for (int i = 0; i < 4; i++) {",
    "    v += amp * vnoise(p);",
    "    p = rot * p * 1.92 + vec2(1.7, 9.2);",
    "    amp *= 0.48;",
    "  }",
    "  return v;",
    "}",
    "float terrainHeight(vec2 xz, float t, float scroll) {",
    "  vec2 flow = vec2(t * 0.042 + scroll * 0.36, -t * 0.030 + scroll * 0.24);",
    "  float n1 = fbm(xz * vec2(0.24, 0.27) + flow);",
    "  float n2 = fbm(xz * vec2(0.46, 0.40) - flow * 0.60 + vec2(3.1, 1.4));",
    "  float n3 = fbm(xz * vec2(0.15, 0.19) + flow * 0.5 + vec2(7.7, 2.2));",
    "  // dunes: warped, rounded ridges with broad troughs (no straight parallel rows)",
    "  float w1 = sin(xz.y * 0.74 + xz.x * 0.17 + n1 * 3.0 + n3 * 1.4 + t * 0.14);",
    "  float w2 = sin(xz.y * 0.47 - xz.x * 0.23 + n2 * 2.4 - n3 * 1.1 - t * 0.10 + 1.7);",
    "  float d1 = pow(clamp(w1 * 0.5 + 0.5, 0.0, 1.0), 1.45);",
    "  float d2 = pow(clamp(w2 * 0.5 + 0.5, 0.0, 1.0), 1.7);",
    "  // broad rolling swells give each dune its own height",
    "  float swell = smoothstep(0.25, 0.80, n3);",
    "  float valley = 0.18 + 0.44 * smoothstep(0.6, 5.2, abs(xz.x + 0.35));",
    "  float farLift = smoothstep(1.5, -7.8, xz.y) * 0.52;",
    "  float h = (n1 * 0.62 + n2 * 0.20) * 1.00 + d1 * (0.85 + 0.75 * swell) + d2 * (0.55 + 0.45 * (1.0 - swell)) + valley * 0.85 + farLift;",
    "  float chapterScale = mix(1.10, 0.94, smoothstep(0.0, 1.0, scroll));",
    "  return h * chapterScale - 1.50;",
    "}",
].join("\n");

  /* ========================================================================
     LAYER A: 6-Layer Volumetric Luminous Silk Sheets (紫粉金)
     ======================================================================== */
  const TERRAIN_VS = [
    "precision highp float;",
    "attribute vec2 aGrid;",
    "uniform float uTime;",
    "uniform float uScroll;",
    "uniform vec2 uMouse;",
    "uniform float uAspect;",
    "uniform float uIsMobile;",
    "uniform float uLayer;",
    "uniform float uIntro;",
    "varying float vElev;",
    "varying float vRidge;",
    "varying float vLayer;",
    "varying vec3 vNormal;",
    "varying vec3 vWorldPos;",
    "varying vec2 vUv;",
    "varying float vDepthFade;",
    "varying float vSweep;",
    SHARED_HEIGHT_GLSL,
    "vec3 silkWorldPos(vec2 uv, float L, float t, float scroll, float isMob) {",
    "  float spanX = mix(16.0, 9.6, isMob);",
    "  float x = (uv.x - 0.5) * spanX;",
    "  float z = mix(2.9, -8.8, uv.y);",
    "  float hero = 1.0 - smoothstep(0.0, 0.92, scroll);",
    "  float hDesk = hero * (1.0 - isMob);",
    "  float hMob = hero * isMob;",
    "  // Distinct flowing silk ribbon waves per layer so sheets cross & interlace like real liquid silk",
    "  float ph = L * 1.32;",
    "  float lt = t * (0.32 + L * 0.032) + ph;",
    "  vec2 sxz = vec2(x, z) + vec2(L * 0.48, -L * 0.40);",
    "  float hBase = terrainHeight(sxz * vec2(0.80, 0.86), t * 0.70 + L * 0.45, scroll);",
    "  // Sweeping S-curve diagonal silk folds with deep grazing creases (creates bright caustic ribbons)",
    "  float diag = x * 0.42 - z * 0.30;",
    "  float fold1 = sin(diag * 1.48 + lt * 0.52 + sin(z * 0.52 + ph) * 0.95);",
    "  float fold2 = sin(x * 0.58 + z * 0.68 - lt * 0.38 + ph * 1.85);",
    "  float fold3 = cos(diag * 2.35 - z * 0.42 + lt * 0.28 + ph * 1.05);",
    "  float silkFolds = fold1 * 0.72 + fold2 * 0.40 + fold3 * 0.26;",
    "  float h = mix(hBase * 0.76 + silkFolds * 0.46, hBase * 0.40 + silkFolds * 0.92, hero);",
    "  // Desktop hero: keep top-left serene & dark; fill lower-right with lush sweeping folds curving up around right of Member Pass",
    "  float leftDrop = -1.10 * (1.0 - smoothstep(0.10, 0.54, uv.x)) * (1.0 - 0.25 * uv.y);",
    "  // Lower sheets (0,1,2) sweep broadly across lower-right; upper sheets (3,4,5) curve higher up the right edge to top-right",
    "  float rightRamp = pow(smoothstep(0.26, 1.0, uv.x), 1.50);",
    "  float rightCurl = pow(smoothstep(0.52, 1.0, uv.x), 1.75);",
    "  float yLift = rightRamp * (1.15 + L * 0.64) + rightCurl * (0.55 + L * 0.30) * (0.65 + 0.35 * sin(uv.y * 3.4 + ph));",
    "  // Far-right upper sheets curl gently inward toward top-right like B's luminous framing arcs",
    "  x -= hDesk * rightCurl * (0.22 + L * 0.18) * (0.45 + 0.55 * sin(uv.y * 3.14159 + ph * 0.6));",
    "  // Mobile hero: lush diagonal folds cleanly below CTA & 72h note, rising toward bottom-right",
    "  float mobRamp = pow(smoothstep(0.12, 1.0, uv.x), 1.30) * (0.85 + L * 0.14);",
    "  float mobDrop = mix(2.38, 1.88, hMob);",
    "  float secDrop = (1.0 - hero) * mix(0.45, 0.15, isMob);",
    "  // Spread layers vertically in lower-right so bottom-right is rich & multi-layered, never empty",
    "  float layerSpread = (L - 2.55) * mix(0.22, 0.38, hDesk);",
    "  float y = h + hDesk * (leftDrop + yLift) + hMob * mobRamp - mix(0.24, mobDrop, isMob) - secDrop + layerSpread;",
    "  float zOff = (L - 2.2) * 0.42;",
    "  return vec3(x, y, z - zOff);",
    "}",
    "void main() {",
    "  vUv = aGrid;",
    "  float L = uLayer;",
    "  vLayer = L;",
    "  vec3 wp = silkWorldPos(aGrid, L, uTime, uScroll, uIsMobile);",
    "  float silkIn = smoothstep(0.0, 0.78, uIntro);",
    "  float easeSilk = silkIn * silkIn * (3.0 - 2.0 * silkIn);",
    "  wp.y -= (1.0 - easeSilk) * (0.48 + L * 0.08);",
    "  wp.z -= (1.0 - easeSilk) * 0.35;",
    "  float du = 0.008;",
    "  vec3 wpU = silkWorldPos(aGrid + vec2(du, 0.0), L, uTime, uScroll, uIsMobile);",
    "  vec3 wpV = silkWorldPos(aGrid + vec2(0.0, du), L, uTime, uScroll, uIsMobile);",
    "  vec3 N = normalize(cross(wpV - wp, wpU - wp));",
    "  if (N.y < 0.0) N = -N;",
    "  float elevNorm = clamp((wp.y + 1.95) / 4.0, 0.0, 1.0);",
    "  float ridgeSharp = pow(clamp(1.0 - abs(N.y), 0.0, 1.0), 1.35);",
    "  vElev = elevNorm;",
    "  vRidge = ridgeSharp;",
    "  vNormal = N;",
    "  vWorldPos = wp;",
    "  vSweep = smoothstep(0.18, 0.94, aGrid.x);",
    "  float camY = 0.86 + uMouse.y * 0.14 - uScroll * 0.025;",
    "  float camX = uMouse.x * 0.30;",
    "  float camZ = 4.65;",
    "  vec3 rel = wp - vec3(camX, camY, camZ);",
    "  float pitch = -0.19;",
    "  float cp = cos(pitch), sp = sin(pitch);",
    "  vec3 p = vec3(rel.x, rel.y * cp - rel.z * sp, rel.y * sp + rel.z * cp);",
    "  float fov = mix(1.42, 1.18, uIsMobile);",
    "  float invZ = 1.0 / max(0.35, -p.z);",
    "  vec2 ndc = vec2(p.x * fov / uAspect, p.y * fov) * invZ;",
    "  float sideFade = smoothstep(0.0, 0.09, aGrid.x) * smoothstep(1.0, 0.94, aGrid.x);",
    "  vDepthFade = smoothstep(-14.5, -2.8, p.z) * smoothstep(0.0, 0.12, aGrid.y) * smoothstep(1.0, 0.80, aGrid.y) * sideFade;",
    "  gl_Position = vec4(ndc, clamp((-p.z - 0.5) / 16.0, 0.0, 0.999), 1.0);",
    "}"
  ].join("\n");

  const TERRAIN_FS = [
    "precision highp float;",
    "uniform float uTime;",
    "uniform float uScroll;",
    "uniform float uIsMobile;",
    "uniform float uIntro;",
    "varying float vElev;",
    "varying float vRidge;",
    "varying float vLayer;",
    "varying vec3 vNormal;",
    "varying vec3 vWorldPos;",
    "varying vec2 vUv;",
    "varying float vDepthFade;",
    "varying float vSweep;",
    "float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }",
    "float vnoise(vec2 p) {",
    "  vec2 i = floor(p), f = fract(p);",
    "  f = f * f * (3.0 - 2.0 * f);",
    "  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));",
    "  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);",
    "}",
    "void main() {",
    "  // Vivid, deeply chromatic 紫粉金 palette (low-blue warm gold so it stays true gold-orange even over purple layers)",
    "  vec3 cDeep    = vec3(0.110, 0.035, 0.380);",
    "  vec3 cViolet  = vec3(0.380, 0.160, 1.000);",
    "  vec3 cMagenta = vec3(0.960, 0.180, 0.720);",
    "  vec3 cCoral   = vec3(1.000, 0.340, 0.420);",
    "  vec3 cGold    = vec3(1.000, 0.540, 0.080);",
    "  vec3 cAmber   = vec3(1.000, 0.760, 0.180);",
    "  vec3 N = normalize(vNormal);",
    "  vec3 viewDir = normalize(vec3(0.0, 0.86, 4.65) - vWorldPos);",
    "  float ndv = abs(dot(N, viewDir));",
    "  float grazing = clamp(1.0 - ndv, 0.0, 1.0);",
    "  // Luminous liquid-silk Fresnel caustics: translucent dark interior + blazing fold ribbons + crisp filament edge",
    "  float bodyGlow = pow(grazing, 1.45) * 0.32 + 0.07 * smoothstep(0.15, 0.85, vElev);",
    "  float foldRim  = pow(grazing, 2.7) * 1.18;",
    "  float silkEdge = pow(grazing, 5.8) * 1.85;",
    "  // Fine anisotropic silk thread sheen",
    "  float flowN = vnoise(vec2(vUv.x * 3.8 + uTime * 0.028 + vLayer * 0.75, vUv.y * 2.6 - uTime * 0.02));",
    "  float threads = 0.84 + 0.16 * sin(vUv.y * 48.0 + vUv.x * 18.0 + flowN * 5.2);",
    "  float veil = 0.62 + 0.38 * smoothstep(0.18, 0.80, vnoise(vec2(vWorldPos.x * 0.30 + vLayer * 1.4, vWorldPos.z * 0.26 - uTime * 0.022)));",
    "  // Deliberate 紫 / 粉 / 金 sheet roles so all three hues shine unmistakably on BOTH desktop & mobile:",
    "  // L=0,1: Electric royal violet body + vivid violet/magenta rim (cool electric purple anchor)",
    "  // L=2,3: Luminous orchid-magenta / hot pink ribbons + coral-gold edge highlights",
    "  // L=4,5: Pure warm sunset gold-orange & luminous amber-gold sweeping caustic ribbons",
    "  vec3 baseCol;",
    "  vec3 rimCol;",
    "  vec3 edgeCol;",
    "  if (vLayer < 1.5) {",
    "    baseCol = mix(cDeep, cViolet, smoothstep(0.08, 0.78, grazing * 0.65 + vElev * 0.45));",
    "    rimCol  = mix(cViolet, cMagenta, smoothstep(0.35, 0.85, flowN));",
    "    edgeCol = mix(vec3(0.580, 0.340, 1.000), cMagenta, 0.45);",
    "  } else if (vLayer < 3.5) {",
    "    baseCol = mix(cViolet * 0.75, cMagenta, 0.48 + 0.42 * grazing);",
    "    rimCol  = mix(cMagenta, cCoral, smoothstep(0.28, 0.78, vSweep * 0.55 + flowN * 0.45));",
    "    edgeCol = mix(cCoral, cGold, smoothstep(0.35, 0.85, grazing * 0.6 + vSweep * 0.4));",
    "  } else {",
    "    // Dedicated warm gold-orange silk sheets: keep blue minimal so gold reads as true luminous liquid gold!",
    "    float goldPresence = smoothstep(mix(0.16, 0.05, uIsMobile), mix(0.72, 0.52, uIsMobile), vSweep * 0.62 + flowN * 0.48 + uIsMobile * 0.16);",
    "    baseCol = mix(cMagenta * 0.55, cGold * 0.85, goldPresence);",
    "    rimCol  = mix(cCoral, cGold, 0.55 + 0.45 * goldPresence);",
    "    edgeCol = mix(cGold, cAmber, 0.45 + 0.55 * grazing);",
    "  }",
    "  vec3 col = (baseCol * bodyGlow + rimCol * foldRim + edgeCol * silkEdge) * threads * veil;",
    "  float layerW = (vLayer > 3.5) ? 0.34 : ((vLayer > 1.5) ? 0.28 : 0.32);",
    "  float heroBoost = mix(0.72, 1.24, 1.0 - smoothstep(0.0, 0.9, uScroll));",
    "  float silkFade = smoothstep(0.0, 0.72, uIntro - vLayer * 0.035);",
    "  heroBoost *= silkFade * silkFade;",
    "  float nearSink = mix(0.38, 1.0, smoothstep(3.0, -0.3, vWorldPos.z));",
    "  float fade = vDepthFade * nearSink * layerW * heroBoost;",
    "  col *= fade;",
    "  gl_FragColor = vec4(col, 0.0);",
    "}"
  ].join("\n");


  /* ========================================================================
     LAYER B: 56,000 Structured Multi-Layer Terrain Particles
     Rides on the exact same heightfield: contour streams + ridge crests + embers
     ======================================================================== */
  const TERRAIN_PTS_VS = [
    "precision highp float;",
    "attribute vec4 aTData; // x: u, y: v, z: kind (0 surface dust, 1 trough smoke, 2 rising mote), w: seed",
    "attribute vec2 aTSize; // x: baseSize, y: tier",
    "uniform float uTime;",
    "uniform float uScroll;",
    "uniform vec2 uMouse;",
    "uniform float uAspect;",
    "uniform float uDpr;",
    "uniform float uIsMobile;",
    "  uniform float uGlow;",
    "  uniform float uIntro;",
    "varying float vKind;",
    "varying float vHue;",
    "varying float vAlpha;",
    "varying float vElev;",
    "varying float vTier;",
    "varying float vDof;",
    "varying float vDeep;",
    "varying float vRim;",
    "varying float vSub;",
    "  varying float vFlow;",
    "  varying float vSide;",
    SHARED_HEIGHT_GLSL,
    "void main() {",
    "  float spanX = mix(14.4, 9.0, uIsMobile);",
    "  float kind = aTData.z;",
    "  float sd = aTData.w;",
    "  // Laminar flowing stardust: particles glide smoothly along the diagonal silk currents",
    "  float flowSpeed = mix(0.011, 0.022, fract(sd * 5.73)) * (kind > 1.5 ? 1.45 : 1.0);",
    "  float u = fract(aTData.x + uTime * flowSpeed);",
    "  float v = fract(aTData.y - uTime * flowSpeed * 0.28 + sin(u * 6.28318 + sd * 12.0) * 0.008);",
    "  float x = (u - 0.5) * spanX;",
    "  float z = mix(2.6, -8.6, pow(v, 0.92));",
    "  x += sin(uTime * 0.32 + u * 5.0 + sd * 19.0) * 0.045;",
    "  z += cos(uTime * 0.24 + v * 4.0 + sd * 13.0) * 0.035;",
    "  vec2 xz = vec2(x, z);",
    "  float h = terrainHeight(xz, uTime, uScroll);",
    "  float elevNorm = clamp((h + 1.42) / 2.75, 0.0, 1.0);",
    "  float eps = 0.10;",
    "  float hx1 = terrainHeight(xz + vec2(eps, 0.0), uTime, uScroll);",
    "  float hx0 = terrainHeight(xz - vec2(eps, 0.0), uTime, uScroll);",
    "  float hz1 = terrainHeight(xz + vec2(0.0, eps), uTime, uScroll);",
    "  float hz0 = terrainHeight(xz - vec2(0.0, eps), uTime, uScroll);",
    "  vec3 N = normalize(vec3(-(hx1 - hx0) / (2.0 * eps), 1.0, -(hz1 - hz0) / (2.0 * eps)));",
    "  // local crest: the grain sits above its neighbours (ridge top), independent of absolute height",
    "  float lap = (hx1 + hx0 + hz1 + hz0) * 0.25 - h;",
    "  // wider neighbourhood: curvature over a broader span gives a band, not a one-grain contour",
    "  float epsW = 0.52;",
    "  float lapW = (terrainHeight(xz + vec2(epsW, 0.0), uTime, uScroll) + terrainHeight(xz - vec2(epsW, 0.0), uTime, uScroll) + terrainHeight(xz + vec2(0.0, epsW), uTime, uScroll) + terrainHeight(xz - vec2(0.0, epsW), uTime, uScroll)) * 0.25 - h;",
    "  float crestLoc = smoothstep(0.003, 0.022, -lap);\n  // v86t: broad shoulder curvature, so the crest response covers a wide zone either side of the crest line\n  float epsB = 1.45;\n  float lapB = (terrainHeight(xz + vec2(epsB, 0.0), uTime, uScroll) + terrainHeight(xz - vec2(epsB, 0.0), uTime, uScroll) + terrainHeight(xz + vec2(0.0, epsB), uTime, uScroll) + terrainHeight(xz - vec2(0.0, epsB), uTime, uScroll)) * 0.25 - h;\n  float bandW = smoothstep(-0.012, 0.055, -lapB * 4.6) * (0.45 + 0.55 * smoothstep(0.15, 0.70, elevNorm));",
    "  // camera sits toward +z: the crest line is where the surface turns from facing the camera to facing away",
    "  float crestLine = crestLoc * smoothstep(-0.30, 0.02, N.z) * (1.0 - smoothstep(0.22, 0.46, N.z));",
    "  vec3 Ln = normalize(vec3(0.10, 0.62, -0.78));",
    "  float lit = 0.30 + 0.70 * clamp(dot(N, Ln), 0.0, 1.0);",
    "  float smoke = vnoise(vec2(x * 0.42 + uTime * 0.02, z * 0.36 - uTime * 0.015));",
    "  smoke = smoke * 0.65 + vnoise(vec2(x * 1.10 + 5.0, z * 0.90 + 2.0)) * 0.35;",
    "  float drape = vnoise(vec2(x * 2.6, z * 0.22 - uTime * 0.025));",
    "  drape = drape * 0.6 + vnoise(vec2(x * 5.6 + 9.0, z * 0.35)) * 0.4;",
    "  float grain = fract(sd * 17.31);",
    "  float yOffset = 0.004;",
    "  float deep = 0.0;",
    "  float trough = 1.0 - smoothstep(0.10, 0.52, elevNorm);",
    "  if (kind > 1.5) {",
    "    float rise = fract(sd + uTime * (0.035 + 0.025 * fract(sd * 7.13)));",
    "    yOffset = 0.03 + rise * 0.55;",
    "    x += sin(uTime * 0.5 + sd * 18.0) * 0.08;",
    "  } else if (kind > 0.5) {",
    "    // trough smoke: grains suspended in the air above low ground, pooling between ridges",
    "    deep = pow(fract(sd * 3.77), 1.25);",
    "    yOffset = 0.02 + deep * (0.20 + 0.42 * trough);",
    "    x += sin(sd * 50.0 + uTime * 0.08) * 0.05;",
    "  } else {",
    "    yOffset = 0.004 + (grain - 0.5) * 0.035;",
    "    // Keep dust gently hugging the silk folds with soft laminar layering (zero noisy static scatter)",
    "    float crestPre = max(smoothstep(0.004, 0.060, -lapW * 11.5), bandW * 0.72);",
    "    yOffset += crestPre * (fract(sd * 31.7) - 0.35) * 0.085;",
    "    z += crestPre * (fract(sd * 47.3) - 0.5) * 0.10;",
    "    x += crestPre * (fract(sd * 13.9) - 0.5) * 0.04;",
    "  }",
    "  // Match Layer A's sweeping hero silk composition so fine 3D dust rides right over the luminous silk folds",
    "  float heroW = 1.0 - smoothstep(0.0, 0.92, uScroll);",
    "  float hDesk = heroW * (1.0 - uIsMobile);",
    "  float hMob = heroW * uIsMobile;",
    "  float leftDrop = -0.85 * (1.0 - smoothstep(0.08, 0.52, u)) * (1.0 - 0.35 * v);",
    "  float rightRamp = pow(smoothstep(0.28, 1.0, u), 1.55);",
    "  float rightCurl = pow(smoothstep(0.54, 1.0, u), 1.85);",
    "  float yLift = rightRamp * 2.95 + rightCurl * 1.15;",
    "  float xSw = x - hDesk * rightCurl * 0.48 * (0.45 + 0.55 * sin(v * 3.14159));",
    "  float mobRamp = pow(smoothstep(0.15, 1.0, u), 1.35) * 0.85;",
    "  float mDrop = mix(2.38, 1.82, hMob);",
    "  float secDrop = (1.0 - heroW) * mix(0.42, 0.15, uIsMobile);",
    "  vec3 wp = vec3(xSw, h * mix(0.78, 0.55, heroW) + hDesk * (leftDrop + yLift) + hMob * mobRamp - mix(0.18, mDrop, uIsMobile) - secDrop + yOffset + 0.08, z);",
    "  float camY = 0.86 + uMouse.y * 0.14 - uScroll * 0.025;",
    "  float camX = uMouse.x * 0.30;",
    "  float camZ = 4.65;",
    "  vec3 rel = wp - vec3(camX, camY, camZ);",
    "  float pitch = -0.19;",
    "  float cp = cos(pitch), sp = sin(pitch);",
    "  vec3 p = vec3(rel.x, rel.y * cp - rel.z * sp, rel.y * sp + rel.z * cp);",
    "  float depth = max(0.55, -p.z);",
    "  float fov = mix(1.42, 1.18, uIsMobile);",
    "  vec2 ndc = vec2(p.x * fov / uAspect, p.y * fov) / depth;",
    "  gl_Position = vec4(ndc, clamp((depth - 0.5) / 16.0, 0.0, 0.999), 1.0);",
    "  float persp = clamp(4.8 / depth, 0.45, 1.85);",
    "  float twinkle = 0.88 + 0.12 * sin(uTime * (1.1 + fract(sd * 5.3) * 1.5) + sd * 29.0);",
    "  float heroQuiet = mix(1.0, 0.40, (1.0 - smoothstep(0.0, 0.9, uScroll)) * smoothstep(0.25, -0.40, ndc.x) * smoothstep(0.50, -0.30, ndc.y));",
    "  float sideFade = smoothstep(0.0, 0.14, u) * smoothstep(1.0, 0.86, u) * smoothstep(0.0, 0.10, v) * smoothstep(1.0, 0.90, v);",
    "  float ptsWave = smoothstep(0.16, 0.96, uIntro * 1.32 - (1.0 - u) * 0.30 - fract(sd * 9.13) * 0.18);",
    "  sideFade *= ptsWave * ptsWave;",
    "  float depthFade = smoothstep(13.2, 4.2, depth) * smoothstep(0.0, 0.10, v) * smoothstep(1.0, 0.84, v);",
    "  // troughs dark, slopes mid, dune tops brighter",
    "  float valley = smoothstep(0.00, 0.80, elevNorm);",
    "  valley = valley * valley * (3.0 - 2.0 * valley);",
    "  float body = 0.14 + 0.96 * valley * (0.70 + 0.30 * valley);",
    "  body *= 0.38 + 0.62 * lit;",
    "  // soft lilac luminous edge along ridge tops, broken by smoke so it never becomes a solid line",
    "  float rimBreak = 0.45 + 0.55 * smoothstep(0.30, 0.72, smoke);",
    "  float bandN = vnoise(vec2(x * 1.7 + sd * 3.1, z * 1.5 - sd * 2.3));",
    "  float rimCore = smoothstep(0.004, 0.060, -lapW * 11.5);\n  float rimBand = (rimCore * mix(0.38, 0.22, uIsMobile) + bandW * 1.05) * (0.70 + 0.30 * smoothstep(0.30, 0.70, bandN));\n  rimBand = min(rimBand, 1.0);",
    "  float rim = rimBand * rimBreak * (0.55 + 0.45 * smoothstep(0.25, 0.75, elevNorm));",
    "  rim *= 0.80 + 0.20 * smoothstep(0.20, 0.80, fract(sd * 23.7));",
    "  vec3 viewDir = normalize(vec3(camX, camY, camZ) - wp);",
    "  float face = abs(dot(N, viewDir));",
    "  body *= 0.40 + 0.60 * smoothstep(0.04, 0.42, face);",
    "  body *= 0.45 + 0.55 * smoothstep(0.22, 0.80, smoke);",
    "  body *= 0.82 + 0.18 * smoothstep(0.25, 0.75, drape);",
    "  float kindAlpha;",
    "  if (kind > 1.5) {",
    "    float rise = fract(sd + uTime * (0.035 + 0.025 * fract(sd * 7.13)));",
    "    kindAlpha = sin(rise * 3.14159) * (0.10 + 0.55 * crestLoc) * 0.55;",
    "    rim = 0.0;",
    "  } else if (kind > 0.5) {",
    "    // smoke is densest in the troughs and thins over the dune tops",
    "    float pool = 0.25 + 0.95 * trough;",
    "    kindAlpha = (0.10 + 0.30 * (1.0 - deep)) * pool * (0.45 + 0.55 * smoothstep(0.30, 0.75, smoke));",
    "    rim = 0.0;",
    "  } else {",
    "    kindAlpha = body * (0.92 + 0.16 * grain) + rim * mix(1.35, 0.65, uIsMobile) * (0.85 + 0.3 * grain) * (0.55 + 0.45 * smoothstep(0.25, 0.75, smoke));",
    "  }",
    "  float dof = clamp(abs(depth - 5.6) / 4.8, 0.0, 1.0);",
    "  dof = dof * dof * (3.0 - 2.0 * dof);",
    "  float tier = aTSize.y;",
    "  float ptSize = aTSize.x * persp * uDpr * mix(1.0, 0.70, uIsMobile) * 1.02;",
    "  ptSize = mix(ptSize, ptSize * 3.6 + 3.2 * uDpr, uGlow);",
    "  ptSize *= 1.0 + dof * 0.40;",
    "  gl_PointSize = clamp(ptSize, 0.8 * uDpr, mix(7.0, 26.0, uGlow) * uDpr);\n  // v86t: grains smaller than a pixel keep their coverage through alpha, so the field stays fine dust\n  float subPix = clamp(ptSize / (0.8 * uDpr), 0.30, 1.0);\n  subPix *= subPix;",
    "  vKind = kind;",
    "  vTier = tier;",
    "  vDof = dof;",
    "  vDeep = deep;",
    "  vRim = rim;\n  vSub = subPix;",
    "  vHue = fract(sd * 3.71);",
    "  vSide = u;",
    "  vFlow = vnoise(vec2(x * 0.20 + z * 0.11 + uTime * 0.012, z * 0.24 - x * 0.05)) * 0.65 + vnoise(vec2(x * 0.47 - z * 0.2 + 3.0, z * 0.5)) * 0.35;",
    "  vElev = elevNorm;",
    "  float nearFade = mix(0.80, 1.0, smoothstep(2.2, 5.0, depth));\n  vAlpha = kindAlpha * sideFade * depthFade * nearFade * twinkle * heroQuiet * (1.0 - dof * 0.35);",
    "  // desktop: calm the bright ridge grains only behind the 01 third step row and the 03 quota row",
    "  float desk = 1.0 - step(0.5, uIsMobile);",
    "  float ch01 = smoothstep(0.55, 0.9, uScroll) * (1.0 - smoothstep(1.1, 1.45, uScroll));",
    "  float ch03 = smoothstep(2.55, 2.9, uScroll) * (1.0 - smoothstep(3.1, 3.45, uScroll));",
    "  float box01 = smoothstep(-0.95, -0.88, ndc.x) * (1.0 - smoothstep(0.04, 0.12, ndc.x)) * smoothstep(-0.56, -0.48, ndc.y) * (1.0 - smoothstep(-0.26, -0.18, ndc.y));",
    "  float box03 = smoothstep(-0.95, -0.88, ndc.x) * (1.0 - smoothstep(-0.06, 0.02, ndc.x)) * smoothstep(-0.50, -0.42, ndc.y) * (1.0 - smoothstep(-0.22, -0.15, ndc.y));",
    "  float clearRow = desk * clamp(ch01 * box01 + ch03 * box03, 0.0, 1.0);",
    "  vAlpha *= 1.0 - 0.93 * clearRow;",
    "}",
].join("\n");

  const TERRAIN_PTS_FS = [
    "precision highp float;",
    "varying float vKind;",
    "varying float vHue;",
    "varying float vAlpha;",
    "varying float vElev;",
    "varying float vTier;",
    "varying float vDof;",
    "varying float vDeep;",
    "varying float vRim;",
    "varying float vSub;",
    "  varying float vFlow;",
    "  varying float vSide;",
    "  uniform float uGlow;",
    "void main() {",
    "  vec2 uv = gl_PointCoord * 2.0 - 1.0;",
    "  float r2 = dot(uv, uv);",
    "  if (r2 > 1.0) discard;",
    "  // v86t p4 紫粉金: deep violet ground, electric violet body, magenta/pink and warm gold as flowing light bands",
    "  float e = clamp(vElev, 0.0, 1.0);",
    "  vec3 col = mix(vec3(0.150, 0.050, 0.360), vec3(0.400, 0.190, 0.900), smoothstep(0.10, 0.62, e));",
    "  col = mix(col, vec3(0.520, 0.300, 1.000), smoothstep(0.50, 0.95, e) * 0.55);",
    "  float band = clamp(vRim * 1.15 + smoothstep(0.62, 0.95, e) * 0.35, 0.0, 1.0);",
    "  band *= 0.55 + 0.45 * (1.0 - step(0.5, vKind));",
    "  float fPink = 0.55 + 0.45 * smoothstep(0.30, 0.55, vFlow);",
    "  float fGold = (0.45 + 0.55 * smoothstep(0.35, 0.65, vFlow)) * smoothstep(0.48, 0.84, vSide);",
    "  vec3 lit = mix(vec3(0.560, 0.340, 1.000), vec3(1.000, 0.260, 0.780), fPink);",
    "  lit = mix(lit, vec3(1.000, 0.520, 0.200), smoothstep(0.15, 0.75, fGold));",
    "  col = mix(col, lit, clamp(band * 0.95 + 0.22 * smoothstep(0.35, 0.8, e), 0.0, 0.95));",
    "  col = mix(col, vec3(1.000, 0.680, 0.220), clamp(fGold * (0.45 + 0.55 * band), 0.0, 0.95));",
    "  col *= 1.0 - vDeep * 0.30;",
    "  if (vKind > 0.5 && vKind < 1.5) col = mix(col, vec3(0.420, 0.240, 0.820), 0.45);",
    "  float soft = vDof;",
    "  float intensity;",
    "  if (vTier < 0.5) {",
    "    // pinpoint dust grain",
    "    intensity = exp(-r2 * mix(5.2, 2.8, soft)) * 0.84 + exp(-r2 * 1.7) * 0.16;",
    "  } else if (vTier < 1.5) {",
    "    intensity = exp(-r2 * mix(6.0, 3.0, soft)) * 0.80 + exp(-r2 * 2.2) * 0.08;",
    "  } else {",
    "    // rare soft bokeh mote",
    "    intensity = exp(-r2 * 2.0) * 0.42;",
    "  }",
    "  float glowI = exp(-r2 * 2.4) * (1.0 - smoothstep(0.55, 1.0, r2));",
    "  intensity = mix(intensity, glowI, uGlow);",
    "  float outA = clamp(intensity * vAlpha * vSub * 1.95 * 0.86, 0.0, 0.92);",
    "  outA *= mix(0.56, 0.055, uGlow);",
    "  gl_FragColor = vec4(col * outA, outA);",
    "}",
].join("\n");

  /* ========================================================================
     LAYER C: 28,000 True-Bokeh 3D Floating Sculptures (00–05)
     ======================================================================== */
  const PARTICLE_VS = [
    "precision highp float;",
    "attribute vec3 aPos0;",
    "attribute vec3 aPos1;",
    "attribute vec3 aPos2;",
    "attribute vec3 aPos3;",
    "attribute vec3 aPos4;",
    "attribute vec3 aPos5;",
    "attribute vec4 aMeta;",
    "uniform float uTime;",
    "uniform float uScroll;",
    "uniform vec2 uMouse;",
    "uniform float uAspect;",
    "uniform float uDpr;",
    "uniform float uIsMobile;",
    "uniform float uIntro;",
    "varying float vTier;",
    "varying float vHue;",
    "varying float vAlpha;",
    "varying float vDepthSoft;",
    "vec3 getChapterPos(int idx) {",
    "  if (idx == 0) return aPos0;",
    "  if (idx == 1) return aPos1;",
    "  if (idx == 2) return aPos2;",
    "  if (idx == 3) return aPos3;",
    "  if (idx == 4) return aPos4;",
    "  return aPos5;",
    "}",
    "mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }",
    "void main() {",
    "  float s = clamp(uScroll, 0.0, 5.0);",
    "  int i0 = int(floor(s));",
    "  int i1 = i0 < 5 ? i0 + 1 : 5;",
    "  float f = fract(s);",
    "  float tMorph = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);",
    "  vec3 pos = mix(getChapterPos(i0), getChapterPos(i1), tMorph);",
    "  float transBell = sin(tMorph * 3.14159265);",
    "  pos.xz = rot2(transBell * (0.42 + aMeta.z * 0.25)) * pos.xz;",
    "  pos.y += transBell * sin(aMeta.z * 6.2831 + uTime * 0.5) * 0.14;",
    "  float isHero = 1.0 - smoothstep(0.0, 0.85, s);",
    "  float rotSpeed = mix(0.16, 0.04, isHero);",
    "  vec3 centerOffset = vec3(0.0);",
    "  if (uIsMobile < 0.5) {",
    "    vec3 off0 = vec3(0.0, 0.72, -0.4);",
    "    vec3 off1 = vec3(1.30, 1.30, -0.25);",
    "    vec3 off2 = vec3(1.08, 1.92, -0.15);",
    "    vec3 off3 = vec3(1.22, 0.86, -0.20);",
    "    vec3 off4 = vec3(-2.65, 0.36, -0.35);",
    "    vec3 off5 = vec3(0.0, 2.70, -0.18);",
    "    vec3 oA = i0 == 0 ? off0 : (i0 == 1 ? off1 : (i0 == 2 ? off2 : (i0 == 3 ? off3 : (i0 == 4 ? off4 : off5))));",
    "    vec3 oB = i1 == 0 ? off0 : (i1 == 1 ? off1 : (i1 == 2 ? off2 : (i1 == 3 ? off3 : (i1 == 4 ? off4 : off5))));",
    "    centerOffset = mix(oA, oB, tMorph);",
    "  } else {",
    "    // 01/02 on mobile: drop sculpture into the open band below the text so it never sits behind the rows",
    "    float mLow = smoothstep(0.35, 1.0, s) * (1.0 - smoothstep(2.0, 2.65, s));",
    "    float m01 = smoothstep(0.35, 1.0, s) * (1.0 - smoothstep(1.35, 1.8, s));",
    "    centerOffset = vec3(0.0, mix(0.72, -0.78, mLow) - 0.48 * m01, -0.45);",
    "    float mLate = smoothstep(2.6, 3.0, s) * (1.0 - smoothstep(4.6, 5.0, s));",
    "    float mFaq = smoothstep(3.35, 3.9, s) * (1.0 - smoothstep(4.15, 4.6, s));",
    "    centerOffset.y -= 1.40 * mLate + 0.55 * mFaq;",
    "    centerOffset.x += 0.10 * mLate;",
    "    pos *= mix(0.70, 0.58, mLow);",
    "  }",
    "  // desktop: shrink FAQ sculpture so it stays inside the left title column\n  float dFaq = smoothstep(3.3, 3.9, s) * (1.0 - smoothstep(4.1, 4.6, s));\n  pos *= mix(1.0, 0.66, dFaq * (1.0 - step(0.5, uIsMobile)));\n  float isMandala = smoothstep(4.2, 4.9, s);\n  float s02r = smoothstep(1.35, 1.8, s) * (1.0 - smoothstep(2.2, 2.65, s));\n  float s04r = smoothstep(3.3, 3.9, s) * (1.0 - smoothstep(4.1, 4.6, s));\n  float flatR = max(s02r, s04r);\n  pos.xz = rot2(uTime * rotSpeed * (1.0 - isMandala) * (1.0 - s04r) + uTime * 0.10 * s02r) * pos.xz;\n  pos.xy = rot2(uTime * 0.10 * isMandala + uTime * 0.22 * s04r) * pos.xy;\n  pos.yz = rot2(sin(uTime * 0.24) * 0.05 * (1.0 - flatR)) * pos.yz;",
    "  pos.y += sin(uTime * 0.85 + aMeta.z * 6.2831) * 0.022;",
    "  vec3 worldPos = pos + centerOffset;",
    "  worldPos.y -= (1.0 - smoothstep(0.18, 0.95, uIntro)) * 0.32 * isHero;",
    "  float camY = 0.86 + uMouse.y * 0.14 - uScroll * 0.025;",
    "  float camX = uMouse.x * 0.30;",
    "  float camZ = 4.65;",
    "  vec3 rel = worldPos - vec3(camX, camY, camZ);",
    "  float pitch = -0.19;",
    "  float cp = cos(pitch), sp = sin(pitch);",
    "  vec3 p = vec3(rel.x, rel.y * cp - rel.z * sp, rel.y * sp + rel.z * cp);",
    "  float depth = max(0.6, -p.z);",
    "  float fov = mix(1.42, 1.18, uIsMobile);",
    "  vec2 ndc = vec2(p.x * fov / uAspect, p.y * fov) / depth;",
    "  gl_Position = vec4(ndc, clamp((depth - 0.5) / 16.0, 0.0, 0.999), 1.0);",
    "  float perspScale = clamp(4.65 / depth, 0.55, 1.65);",
    "  float twinkle = 0.86 + 0.14 * sin(uTime * (1.35 + aMeta.z * 1.4) + aMeta.z * 19.3);",
    "  float cIntro = smoothstep(0.24, 1.0, uIntro - aMeta.z * 0.22);",
    "  float heroDim = mix(1.0, 0.44, isHero) * mix(1.0, cIntro * cIntro, isHero);",
    "  float mText = smoothstep(2.5, 3.0, s);",
    "  heroDim *= mix(1.0, 0.62, step(0.5, uIsMobile) * mText);",
    "  float ptSize = aMeta.y * perspScale * uDpr * mix(0.96, 1.04, twinkle);",
    "  gl_PointSize = clamp(ptSize, 1.1 * uDpr, 15.0 * uDpr);",
    "  vTier = aMeta.x;",
    "  vHue = aMeta.w;",
    "  float dofC = clamp(abs(depth - 4.9) / 3.6, 0.0, 1.0);",
    "  dofC = dofC * dofC * (3.0 - 2.0 * dofC);",
    "  vDepthSoft = dofC;",
    "  gl_PointSize = min(gl_PointSize * (1.0 + dofC * 0.45), 16.0 * uDpr);",
    "  float s01 = smoothstep(0.45, 0.9, s) * (1.0 - smoothstep(1.15, 1.6, s));",
    "  float s02a = smoothstep(1.35, 1.8, s) * (1.0 - smoothstep(2.2, 2.65, s));",
    "  float mob = step(0.5, uIsMobile);",
    "  float mDim = mob * (0.68 * s01 + 0.62 * s02a);",
    "  float s04a = smoothstep(3.3, 3.9, s) * (1.0 - smoothstep(4.1, 4.6, s));\n  vAlpha = heroDim * mix(1.0, 0.58, s01) * mix(1.0, 0.56, s02a) * mix(1.0, 0.34, s04a) * (1.0 - mDim) * smoothstep(10.0, 2.2, depth) * mix(0.60, 1.0, twinkle) * (1.0 - dofC * 0.38);",
    "}"
  ].join("\n");

  const PARTICLE_FS = [
    "precision highp float;",
    "varying float vTier;",
    "varying float vHue;",
    "varying float vAlpha;",
    "varying float vDepthSoft;",
    "void main() {",
    "  vec2 uv = gl_PointCoord * 2.0 - 1.0;",
    "  float r2 = dot(uv, uv);",
    "  if (r2 > 1.0) discard;",
    "  float r = sqrt(r2);",
    "  vec3 cIvory   = vec3(1.000, 0.969, 0.929);",
    "  vec3 cAmber   = vec3(0.992, 0.729, 0.455);",
    "  vec3 cCoral   = vec3(0.957, 0.447, 0.714);",
    "  vec3 cMagenta = vec3(0.851, 0.275, 0.937);",
    "  vec3 cLilac   = vec3(0.655, 0.545, 0.980);",
    "  vec3 baseCol;",
    "  if (vHue < 0.35) baseCol = mix(cLilac, cMagenta, vHue / 0.35);",
    "  else if (vHue < 0.72) baseCol = mix(cMagenta, cCoral, (vHue - 0.35) / 0.37);",
    "  else baseCol = mix(cCoral, cAmber, clamp((vHue - 0.72) / 0.20, 0.0, 1.0));",
    "  baseCol = mix(baseCol, vec3(1.000, 0.660, 0.360), smoothstep(0.90, 0.96, vHue) * 0.55);",
    "  float intensity = 0.0;",
    "  vec3 finalCol = baseCol;",
    "  if (vTier < 0.5) {",
    "    float core = exp(-r2 * mix(9.0, 3.8, vDepthSoft));",
    "    intensity = core * 0.78;",
    "    finalCol = mix(baseCol, cIvory, core * 0.10);",
    "  } else if (vTier < 1.5) {",
    "    float halo = exp(-r2 * mix(3.4, 2.2, vDepthSoft)) * 0.52;",
    "    float hotCore = exp(-r2 * mix(14.0, 6.0, vDepthSoft)) * 1.02;",
    "    intensity = halo + hotCore;",
    "    finalCol = mix(baseCol, cIvory, clamp(hotCore * 0.16, 0.0, 1.0));",
    "  } else {",
    "    float gauss = exp(-r2 * (2.0 - vDepthSoft * 0.4)) * 0.46;",
    "    float rim = smoothstep(0.52, 0.80, r) * (1.0 - smoothstep(0.82, 1.0, r)) * 0.20;",
    "    float core = exp(-r2 * 6.5) * 0.28;",
    "    intensity = (gauss + rim + core) * 0.80;",
    "    finalCol = mix(baseCol, cIvory, gauss * 0.08);",
    "  }",
    "  float outA = clamp(intensity * vAlpha * 1.05, 0.0, 0.92);",
    "  gl_FragColor = vec4(finalCol * outA, outA);",
    "}"
  ].join("\n");

  /* ========================================================================
     Geometry Builders
     ======================================================================== */
  function buildTerrainMesh(gl) {
    const segX = 219, segZ = 119;
    const cols = segX + 1, rows = segZ + 1;
    const verts = new Float32Array(cols * rows * 2);
    let ptr = 0;
    for (let z = 0; z < rows; z++) {
      const v = z / segZ;
      for (let x = 0; x < cols; x++) {
        verts[ptr++] = x / segX;
        verts[ptr++] = v;
      }
    }
    const indices = new Uint16Array(segX * segZ * 6);
    let ip = 0;
    for (let z = 0; z < segZ; z++) {
      for (let x = 0; x < segX; x++) {
        const i0 = z * cols + x, i1 = i0 + 1, i2 = i0 + cols, i3 = i2 + 1;
        indices[ip++] = i0; indices[ip++] = i2; indices[ip++] = i1;
        indices[ip++] = i1; indices[ip++] = i2; indices[ip++] = i3;
      }
    }
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    return { vbo, ibo, indexCount: indices.length };
  }

  function buildTerrainParticles(gl) {
    // Dust-field terrain: dense jittered grains.
    // Desktop 320,000 grains (≈84% surface dust, ≈13% sub-surface haze, ≈3% rising motes); mobile 170,000.
    const mobile = window.innerWidth < 820;
    const COUNT = mobile ? 140000 : 280000;
    const tData = new Float32Array(COUNT * 4);
    const tSize = new Float32Array(COUNT * 2);
    const nSurf = Math.floor(COUNT * 0.93);
    const nHaze = Math.floor(COUNT * 0.055);
    // Jittered grid for the surface dust: even coverage without rows or gaps
    const cols = Math.ceil(Math.sqrt(nSurf * 1.35));
    const rows = Math.ceil(nSurf / cols);
    for (let i = 0; i < COUNT; i++) {
      const i4 = i * 4, i2 = i * 2;
      let u, v, kind, sz, tierT;
      if (i < nSurf) {
        const gx = i % cols, gz = Math.floor(i / cols);
        u = (gx + rand()) / cols;
        v = (gz + rand()) / rows;
        kind = 0.0;
      } else if (i < nSurf + nHaze) {
        u = rand(); v = rand(); kind = 1.0;
      } else {
        u = rand(); v = rand(); kind = 2.0;
      }
      const tr = rand();
      if (kind > 1.5) {
        tierT = tr > 0.85 ? 2.0 : (tr > 0.45 ? 1.0 : 0.0);
        sz = tierT > 1.5 ? 3.2 + rand() * 2.2 : (tierT > 0.5 ? 1.6 + rand() * 0.7 : 1.0 + rand() * 0.4);
      } else {
        tierT = tr > 0.997 ? 2.0 : (tr > 0.965 ? 1.0 : 0.0);
        sz = tierT > 1.5 ? 2.2 + rand() * 0.9 : (tierT > 0.5 ? 1.35 + rand() * 0.4 : 0.95 + rand() * 0.3);
      }
      tData[i4]     = Math.max(0.0, Math.min(1.0, u));
      tData[i4 + 1] = Math.max(0.0, Math.min(1.0, v));
      tData[i4 + 2] = kind;
      tData[i4 + 3] = rand();
      tSize[i2]     = sz;
      tSize[i2 + 1] = tierT;
    }
    const bData = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bData);
    gl.bufferData(gl.ARRAY_BUFFER, tData, gl.STATIC_DRAW);
    const bSize = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bSize);
    gl.bufferData(gl.ARRAY_BUFFER, tSize, gl.STATIC_DRAW);
    return { count: COUNT, bData, bSize };
  }

  function buildSculptureParticles(gl) {
    const COUNT = 56000;
    const pos0 = new Float32Array(COUNT * 3);
    const pos1 = new Float32Array(COUNT * 3);
    const pos2 = new Float32Array(COUNT * 3);
    const pos3 = new Float32Array(COUNT * 3);
    const pos4 = new Float32Array(COUNT * 3);
    const pos5 = new Float32Array(COUNT * 3);
    const meta = new Float32Array(COUNT * 4);

    const nodes1 = [
      [-0.86, -0.44,  0.22],
      [ 0.04,  0.04, -0.05],
      [ 0.88,  0.54,  0.16]
    ];

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3, i4 = i * 4;
      const u = i / COUNT;
      const tierRoll = rand();
      let tier = 0.0, baseSize = 0.95 + rand() * 0.45;
      if (tierRoll > 0.985) { tier = 2.0; baseSize = 2.2 + rand() * 1.2; }
      else if (tierRoll > 0.88) { tier = 1.0; baseSize = 1.3 + rand() * 0.6; }
      meta[i4] = tier; meta[i4 + 1] = baseSize; meta[i4 + 2] = rand(); meta[i4 + 3] = Math.pow(rand(), 0.85);

      // 00 HERO: Airy starlit cosmos above the lush terrain
      {
        const ang = rand() * Math.PI * 2;
        const rad = Math.pow(rand(), 0.55) * 4.8;
        const x = Math.cos(ang) * rad * 1.35;
        const y = 0.05 + rand() * 2.55 + Math.sin(x * 0.6) * 0.16;
        const z = -4.0 + rand() * 4.2;
        pos0[i3] = x; pos0[i3 + 1] = y; pos0[i3 + 2] = z;
      }

      // 01 HOW: soft evenly grained tilted ring with airy haze (no dense cores), three faint knots mark the three steps
      {
        const part = rand();
        let x = 0, y = 0, z = 0;
        if (part < 0.70) {
          const a = rand() * Math.PI * 2;
          // gentle unevenness so the ring breathes rather than drawing a hard line
          const R = 0.98 + gaussian() * 0.075 + 0.03 * Math.sin(3.0 * a);
          x = Math.cos(a) * R * 1.12; y = Math.sin(a) * R * 0.92; z = gaussian() * 0.09;
        } else if (part < 0.80) {
          // three faint knots spaced around the ring, softly spread
          const k = Math.floor(rand() * 3), a = -Math.PI * 0.85 + k * Math.PI * 0.85;
          x = Math.cos(a) * 1.10 + gaussian() * 0.13; y = Math.sin(a) * 0.90 + gaussian() * 0.13; z = gaussian() * 0.10;
        } else if (part < 0.94) {
          const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.82;
          x = Math.cos(a) * r * 1.12; y = Math.sin(a) * r * 0.92; z = gaussian() * 0.16;
        } else {
          const a = rand() * Math.PI * 2, r = 1.15 + rand() * 0.55;
          x = Math.cos(a) * r * 1.12; y = Math.sin(a) * r * 0.92; z = gaussian() * 0.22;
        }
        const tx = 0.95, tz = -0.28;
        const y1 = y * Math.cos(tx) - z * Math.sin(tx);
        const z1 = y * Math.sin(tx) + z * Math.cos(tx);
        pos1[i3] = x * Math.cos(tz) - y1 * Math.sin(tz);
        pos1[i3 + 1] = x * Math.sin(tz) + y1 * Math.cos(tz);
        pos1[i3 + 2] = z1;
      }

      // 02 TRY: flat, tilted soft grain ellipse seen from above (Saffron Harvests): airy band, dark centre, faint drifting knots
      {
        const part = rand();
        let x = 0, y = 0, z = 0;
        if (part < 0.72) {
          const a = rand() * Math.PI * 2;
          const R = 1.02 + gaussian() * 0.24 + 0.04 * Math.sin(3.0 * a + 1.0);
          x = Math.cos(a) * R * 1.18; z = Math.sin(a) * R * 0.95; y = gaussian() * 0.14;
        } else if (part < 0.80) {
          // faint knots scattered along the band
          const k = Math.floor(rand() * 5), a = k * 1.2566 + 0.4;
          x = Math.cos(a) * 1.34 + gaussian() * 0.12; z = Math.sin(a) * 1.08 + gaussian() * 0.10; y = gaussian() * 0.05;
        } else if (part < 0.88) {
          // sparse inner haze, leaving the centre dark
          const a = rand() * Math.PI * 2, r = 0.62 + Math.sqrt(rand()) * 0.30;
          x = Math.cos(a) * r * 1.22; z = Math.sin(a) * r * 0.98; y = gaussian() * 0.05;
        } else {
          const a = rand() * Math.PI * 2, r = 1.28 + Math.pow(rand(), 1.5) * 0.55;
          x = Math.cos(a) * r * 1.22; z = Math.sin(a) * r * 0.98; y = gaussian() * 0.10;
        }
        // slight tilt so the ellipse leans, still seen from above
        const tiltZ = -0.10;
        const y1 = y * Math.cos(tiltZ) - x * Math.sin(tiltZ);
        const x1 = y * Math.sin(tiltZ) + x * Math.cos(tiltZ);
        pos2[i3] = x1; pos2[i3 + 1] = y1; pos2[i3 + 2] = z;
      }

      // 03 RULES: Faceted 3D Diamond / Gem Crystal, filled as a soft dense grain cloud (no hard outline)
      {
        const facets = 8, crownY = 0.70, girdleY = 0.12, culetY = -0.86, tableR = 0.84, girdleR = 1.14;
        const part = rand();
        let x = 0, y = 0, z = 0;
        if (part < 0.62) {
          // interior volume
          const t = rand();
          y = culetY + (crownY - culetY) * t;
          const R = t > (girdleY - culetY) / (crownY - culetY)
            ? tableR + (girdleR - tableR) * (crownY - y) / (crownY - girdleY)
            : girdleR * Math.pow(Math.max(0.0, 1.0 - Math.pow(1.0 - (y - culetY) / (girdleY - culetY), 2.2)), 0.5) * 0.92 + girdleR * 0.08 * Math.pow((y - culetY) / (girdleY - culetY), 0.6);
          const rr = Math.sqrt(rand()) * R * 0.98;
          const a = rand() * Math.PI * 2;
          const octRaw = Math.cos(Math.PI / facets) / Math.cos(((a % (Math.PI * 2 / facets)) + Math.PI * 2) % (Math.PI * 2 / facets) - Math.PI / facets);
          const oct = 1.0 + (octRaw - 1.0) * 0.45;
          x = Math.cos(a) * rr * oct; z = Math.sin(a) * rr * oct;
        } else if (part < 0.93) {
          // surface grains, scattered across faces with soft jitter so edges dissolve into the cloud
          const sector = rand() * facets;
          const a0 = Math.floor(sector) / facets * Math.PI * 2, a1 = (Math.floor(sector) + 1) / facets * Math.PI * 2;
          const sMix = rand();
          if (part < 0.84) {
            const t = Math.pow(rand(), 1.25), uu = 1.0 - t, r = girdleR * (0.92 * Math.sqrt(Math.max(0.0, 1.0 - Math.pow(1.0 - uu, 2.2))) + 0.08 * Math.pow(uu, 0.6));
            x = mixAngle(Math.cos(a0), Math.cos(a1), sMix) * r;
            z = mixAngle(Math.sin(a0), Math.sin(a1), sMix) * r;
            y = girdleY + (culetY - girdleY) * t;
          } else if (part < 0.905) {
            const t = rand(), r = tableR + (girdleR - tableR) * t;
            x = mixAngle(Math.cos(a0), Math.cos(a1), sMix) * r;
            z = mixAngle(Math.sin(a0), Math.sin(a1), sMix) * r;
            y = crownY + (girdleY - crownY) * t;
          } else {
            const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * tableR;
            x = Math.cos(a) * r; z = Math.sin(a) * r; y = crownY;
          }
        } else {
          // soft outer haze: grains drifting just outside the gem, rounding the silhouette into a cloud
          const t = rand();
          y = culetY + (crownY - culetY) * t;
          const R = t > (girdleY - culetY) / (crownY - culetY)
            ? tableR + (girdleR - tableR) * (crownY - y) / (crownY - girdleY)
            : girdleR * (0.92 * Math.sqrt(Math.max(0.0, 1.0 - Math.pow(1.0 - (y - culetY) / (girdleY - culetY), 2.2))) + 0.08 * Math.pow((y - culetY) / (girdleY - culetY), 0.6));
          const a = rand() * Math.PI * 2, rr = R * (0.92 + Math.pow(rand(), 1.6) * 0.30);
          x = Math.cos(a) * rr; z = Math.sin(a) * rr;
          y += gaussian() * 0.05;
        }
        const gj = part < 0.93 ? 0.09 : 0.12;
        x += gaussian() * gj; y += gaussian() * gj * 0.9; z += gaussian() * gj;
        pos3[i3] = x; pos3[i3 + 1] = y; pos3[i3 + 2] = z;
      }

      // 04 FAQ: soft airy spherical-nebula dust cluster tucked cleanly in lower-left below FAQ title (no vertical spray)
      {
        const part = rand();
        let x = 0, y = 0, z = 0;
        if (part < 0.35) {
          x = gaussian() * 0.24; y = gaussian() * 0.22; z = gaussian() * 0.22;
        } else if (part < 0.88) {
          const u1 = rand() * 2 - 1, a = rand() * Math.PI * 2;
          const r = 0.88 * Math.pow(rand(), 0.62);
          const rr = Math.sqrt(Math.max(0, 1 - u1 * u1));
          x = Math.cos(a) * rr * r * 1.15; y = u1 * r * 0.78; z = Math.sin(a) * rr * r * 0.85;
        } else {
          const a = rand() * Math.PI * 2, r = 0.90 + Math.pow(rand(), 1.5) * 0.38;
          x = Math.cos(a) * r * 1.15; y = gaussian() * 0.24; z = Math.sin(a) * r * 0.85;
        }
        pos4[i3] = x; pos4[i3 + 1] = y; pos4[i3 + 2] = z;
      }

      // 05 CLOSING CTA: soft spherical grain cloud with a brighter centre (Saffron sphere), no outlined ring
      {
        const part = rand();
        let x = 0, y = 0, z = 0;
        if (part < 0.30) {
          // brighter core
          x = gaussian() * 0.26; y = gaussian() * 0.26; z = gaussian() * 0.26;
        } else if (part < 0.90) {
          // volume of the sphere, density falling toward the soft edge
          const u1 = rand() * 2 - 1, a = rand() * Math.PI * 2, r = 1.25 * Math.pow(rand(), 0.55);
          const rr = Math.sqrt(1 - u1 * u1);
          x = Math.cos(a) * rr * r; y = u1 * r; z = Math.sin(a) * rr * r;
        } else {
          const u1 = rand() * 2 - 1, a = rand() * Math.PI * 2, r = 1.25 + Math.pow(rand(), 1.4) * 0.45;
          const rr = Math.sqrt(1 - u1 * u1);
          x = Math.cos(a) * rr * r; y = u1 * r; z = Math.sin(a) * rr * r;
        }
        pos5[i3] = x; pos5[i3 + 1] = y; pos5[i3 + 2] = z;
      }
    }

    function makeBuf(arr) {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      return buf;
    }
    return {
      count: COUNT,
      pos0: makeBuf(pos0), pos1: makeBuf(pos1), pos2: makeBuf(pos2),
      pos3: makeBuf(pos3), pos4: makeBuf(pos4), pos5: makeBuf(pos5),
      meta: makeBuf(meta)
    };
  }


  /* v86t p7: terrain is rendered to an offscreen buffer, then spread into soft light (bloom) so grains merge into continuous luminous surfaces */
  const POST_VS = "attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }";
  const BLUR_FS = [
    "precision highp float;",
    "uniform sampler2D uTex;",
    "uniform vec2 uStep;",
    "varying vec2 vUv;",
    "void main() {",
    "  vec3 c = texture2D(uTex, vUv).rgb * 0.2270270270;",
    "  c += (texture2D(uTex, vUv + uStep * 1.3846153846).rgb + texture2D(uTex, vUv - uStep * 1.3846153846).rgb) * 0.3162162162;",
    "  c += (texture2D(uTex, vUv + uStep * 3.2307692308).rgb + texture2D(uTex, vUv - uStep * 3.2307692308).rgb) * 0.0702702703;",
    "  gl_FragColor = vec4(c, 1.0);",
    "}"
  ].join("\n");
  const DOWN_FS = [
    "precision highp float;",
    "uniform sampler2D uTex;",
    "uniform vec2 uTexel;",
    "varying vec2 vUv;",
    "void main() {",
    "  vec3 c = texture2D(uTex, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(uTex, vUv + uTexel * vec2(1.0, -1.0)).rgb;",
    "  c += texture2D(uTex, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(uTex, vUv + uTexel * vec2(1.0, 1.0)).rgb;",
    "  gl_FragColor = vec4(c * 0.25, 1.0);",
    "}"
  ].join("\n");
  const COMP_FS = [
    "precision highp float;",
    "uniform sampler2D uSharp;",
    "uniform sampler2D uSoft;",
    "uniform sampler2D uWide;",
    "uniform float uScroll;",
    "uniform float uIsMobile;",
    "varying vec2 vUv;",
    "void main() {",
    "  vec3 sharp = texture2D(uSharp, vUv).rgb;",
    "  vec3 soft = texture2D(uSoft, vUv).rgb;",
    "  vec3 wide = texture2D(uWide, vUv).rgb;",
    "  vec3 bg = vec3(0.020, 0.008, 0.038);",
    "  // Combine crisp silk caustic edges & fine 3D particles with lush 2-scale optical bloom",
    "  vec3 hdr = sharp * 1.12 + soft * 0.58 + wide * 0.68;",
    "  // Hue-preserving soft-knee HDR tone mapping: luminous & electric, NEVER blows out to white",
    "  float mx = max(hdr.r, max(hdr.g, hdr.b));",
    "  float mapped = (1.0 - exp(-mx * 1.22)) * 0.95;",
    "  vec3 tone = hdr * (mapped / max(mx, 0.0001));",
    "  float luma = dot(tone, vec3(0.299, 0.587, 0.114));",
    "  tone = max(mix(vec3(luma), tone, 1.18), 0.0);",
    "  vec3 col = bg + tone;",
    "  // Hero readability: deep velvet dark behind desktop left text/CTA & mobile copy/CTA",
    "  vec2 ndc = vUv * 2.0 - 1.0;",
    "  float hero = 1.0 - smoothstep(0.0, 0.85, uScroll);",
    "  float deskQuiet = smoothstep(0.24, -0.08, ndc.x) * smoothstep(0.72, 0.40, ndc.y) * smoothstep(-0.92, -0.62, ndc.y);",
    "  float mobQuiet = smoothstep(0.32, 0.04, ndc.y) * smoothstep(-0.56, -0.34, ndc.y);",
    "  float quiet = hero * mix(deskQuiet, mobQuiet, uIsMobile);",
    "  // 04 FAQ: calm silk behind the question rows on desktop",
    "  float chFaq = smoothstep(3.3, 3.85, uScroll) * (1.0 - smoothstep(4.15, 4.65, uScroll));",
    "  float faqQuiet = chFaq * (1.0 - uIsMobile) * smoothstep(-0.22, -0.02, ndc.x) * smoothstep(-0.58, -0.15, ndc.y);",
    "  float totalQuiet = clamp(quiet * 0.86 + faqQuiet * 0.65, 0.0, 0.88);",
    "  col = mix(col, bg + (col - bg) * 0.20, totalQuiet);",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  /* ========================================================================
     WebGL Initialization & 3-Pass Render Loop
     ======================================================================== */
  function initWebGL() {
    const gl = canvas.getContext("webgl", {
      alpha: true, antialias: true, depth: false,
      powerPreference: "high-performance", premultipliedAlpha: true
    });
    if (!gl) return false;

    const terrainProg = createProgram(gl, TERRAIN_VS, TERRAIN_FS);
    const terrainPtsProg = createProgram(gl, TERRAIN_PTS_VS, TERRAIN_PTS_FS);
    const particleProg = createProgram(gl, PARTICLE_VS, PARTICLE_FS);
    if (!terrainProg || !terrainPtsProg || !particleProg) return false;

    const terrainGeo = buildTerrainMesh(gl);
    const terrainPtsGeo = buildTerrainParticles(gl);
    const particleGeo = buildSculptureParticles(gl);

    const tLoc = {
      aGrid: gl.getAttribLocation(terrainProg, "aGrid"),
      uTime: gl.getUniformLocation(terrainProg, "uTime"),
      uScroll: gl.getUniformLocation(terrainProg, "uScroll"),
      uMouse: gl.getUniformLocation(terrainProg, "uMouse"),
      uAspect: gl.getUniformLocation(terrainProg, "uAspect"),
      uIsMobile: gl.getUniformLocation(terrainProg, "uIsMobile"),
      uLayer: gl.getUniformLocation(terrainProg, "uLayer"),
      uIntro: gl.getUniformLocation(terrainProg, "uIntro")
    };
    const tpLoc = {
      aTData: gl.getAttribLocation(terrainPtsProg, "aTData"),
      aTSize: gl.getAttribLocation(terrainPtsProg, "aTSize"),
      uTime: gl.getUniformLocation(terrainPtsProg, "uTime"),
      uScroll: gl.getUniformLocation(terrainPtsProg, "uScroll"),
      uMouse: gl.getUniformLocation(terrainPtsProg, "uMouse"),
      uAspect: gl.getUniformLocation(terrainPtsProg, "uAspect"),
      uDpr: gl.getUniformLocation(terrainPtsProg, "uDpr"),
      uIsMobile: gl.getUniformLocation(terrainPtsProg, "uIsMobile"),
      uGlow: gl.getUniformLocation(terrainPtsProg, "uGlow"),
      uIntro: gl.getUniformLocation(terrainPtsProg, "uIntro")
    };

    const blurProg = createProgram(gl, POST_VS, BLUR_FS);
    const downProg = createProgram(gl, POST_VS, DOWN_FS);
    const compProg = createProgram(gl, POST_VS, COMP_FS);
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    function makeRT(w, h) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fb, w, h };
    }
    let rtScene = null, rtA = null, rtB = null, rtC = null, rtD = null;
    function ensureRT() {
      const w = canvas.width, h = canvas.height;
      if (rtScene && rtScene.w === w && rtScene.h === h) return;
      const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1), qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2);
      rtScene = makeRT(w, h);
      rtA = makeRT(hw, hh); rtB = makeRT(hw, hh);
      rtC = makeRT(qw, qh); rtD = makeRT(qw, qh);
    }
    function drawQuad(prog) {
      const loc = gl.getAttribLocation(prog, "aPos");
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function pass(prog, dst, src, uniforms) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
      gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
      if (uniforms) uniforms(prog);
      drawQuad(prog);
    }
    const pLoc = {
      aPos0: gl.getAttribLocation(particleProg, "aPos0"),
      aPos1: gl.getAttribLocation(particleProg, "aPos1"),
      aPos2: gl.getAttribLocation(particleProg, "aPos2"),
      aPos3: gl.getAttribLocation(particleProg, "aPos3"),
      aPos4: gl.getAttribLocation(particleProg, "aPos4"),
      aPos5: gl.getAttribLocation(particleProg, "aPos5"),
      aMeta: gl.getAttribLocation(particleProg, "aMeta"),
      uTime: gl.getUniformLocation(particleProg, "uTime"),
      uScroll: gl.getUniformLocation(particleProg, "uScroll"),
      uMouse: gl.getUniformLocation(particleProg, "uMouse"),
      uAspect: gl.getUniformLocation(particleProg, "uAspect"),
      uDpr: gl.getUniformLocation(particleProg, "uDpr"),
      uIsMobile: gl.getUniformLocation(particleProg, "uIsMobile"),
      uIntro: gl.getUniformLocation(particleProg, "uIntro")
    };

    function resize() {
      state.width = window.innerWidth;
      state.height = window.innerHeight;
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(state.width * state.dpr));
      canvas.height = Math.max(1, Math.floor(state.height * state.dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    state.mode = "webgl-silk-3layer";
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startTs = performance.now();
    let lastTs = startTs;

    function bindAttr(buf, loc, size) {
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }

    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (!reduceMotion) { state.time += dt; state.intro = Math.min(1, (now - startTs) / 1800); } else { state.intro = 1; }
      state.currentScroll += (state.targetScroll - state.currentScroll) * Math.min(1, dt * 6.5);
      state.mouseX += (state.targetMouseX - state.mouseX) * Math.min(1, dt * 4.5);
      state.mouseY += (state.targetMouseY - state.mouseY) * Math.min(1, dt * 4.5);

      const aspect = Math.max(0.4, state.width / Math.max(1, state.height));
      const isMobile = state.width < 820 ? 1.0 : 0.0;

      const usePost = !!(blurProg && downProg && compProg);
      if (usePost) ensureRT();
      gl.bindFramebuffer(gl.FRAMEBUFFER, usePost ? rtScene.fb : null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.0, 0.0, 0.0, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);

      // PASS 1: 6 overlapping translucent volumetric silk sheets (additive optical caustics underneath particles)
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(terrainProg);
      gl.uniform1f(tLoc.uTime, state.time);
      gl.uniform1f(tLoc.uScroll, state.currentScroll);
      gl.uniform2f(tLoc.uMouse, state.mouseX, state.mouseY);
      gl.uniform1f(tLoc.uAspect, aspect);
      gl.uniform1f(tLoc.uIsMobile, isMobile);
      gl.uniform1f(tLoc.uIntro, state.intro);
      bindAttr(terrainGeo.vbo, tLoc.aGrid, 2);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, terrainGeo.ibo);
      gl.depthMask(false);
      for (let L = 0; L < 6; L++) {
        gl.uniform1f(tLoc.uLayer, L);
        gl.drawElements(gl.TRIANGLES, terrainGeo.indexCount, gl.UNSIGNED_SHORT, 0);
      }

      // PASS 2: Fine 3D Volumetric Terrain Particles riding over the silk folds
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(terrainPtsProg);
      gl.uniform1f(tpLoc.uTime, state.time);
      gl.uniform1f(tpLoc.uScroll, state.currentScroll);
      gl.uniform2f(tpLoc.uMouse, state.mouseX, state.mouseY);
      gl.uniform1f(tpLoc.uAspect, aspect);
      gl.uniform1f(tpLoc.uDpr, state.dpr);
      gl.uniform1f(tpLoc.uIsMobile, isMobile);
      gl.uniform1f(tpLoc.uIntro, state.intro);
      bindAttr(terrainPtsGeo.bData, tpLoc.aTData, 4);
      bindAttr(terrainPtsGeo.bSize, tpLoc.aTSize, 2);
      gl.uniform1f(tpLoc.uGlow, 0.0);
      gl.drawArrays(gl.POINTS, 0, terrainPtsGeo.count);

      // PASS 2b: spread the terrain grains into soft light and composite
      if (usePost) {
        gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, rtA.fb);
        pass(downProg, rtA, rtScene, (pr) => gl.uniform2f(gl.getUniformLocation(pr, "uTexel"), 1.0 / rtScene.w, 1.0 / rtScene.h));
        const blur = (dst, src, dx, dy) => pass(blurProg, dst, src, (pr) => gl.uniform2f(gl.getUniformLocation(pr, "uStep"), dx / src.w, dy / src.h));
        blur(rtB, rtA, 1.6, 0.0);
        blur(rtA, rtB, 0.0, 1.6);
        blur(rtB, rtA, 3.2, 0.0);
        blur(rtA, rtB, 0.0, 3.2);
        pass(downProg, rtC, rtA, (pr) => gl.uniform2f(gl.getUniformLocation(pr, "uTexel"), 1.0 / rtA.w, 1.0 / rtA.h));
        blur(rtD, rtC, 2.5, 0.0);
        blur(rtC, rtD, 0.0, 2.5);
        blur(rtD, rtC, 5.0, 0.0);
        blur(rtC, rtD, 0.0, 5.0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(compProg);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtScene.tex); gl.uniform1i(gl.getUniformLocation(compProg, "uSharp"), 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rtA.tex); gl.uniform1i(gl.getUniformLocation(compProg, "uSoft"), 1);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rtC.tex); gl.uniform1i(gl.getUniformLocation(compProg, "uWide"), 2);
        gl.uniform1f(gl.getUniformLocation(compProg, "uScroll"), state.currentScroll);
        gl.uniform1f(gl.getUniformLocation(compProg, "uIsMobile"), isMobile);
        drawQuad(compProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.enable(gl.BLEND);
      }

      // PASS 3: 28,000 True-Bokeh 3D Floating Sculptures
      gl.useProgram(particleProg);
      gl.uniform1f(pLoc.uTime, state.time);
      gl.uniform1f(pLoc.uScroll, state.currentScroll);
      gl.uniform2f(pLoc.uMouse, state.mouseX, state.mouseY);
      gl.uniform1f(pLoc.uAspect, aspect);
      gl.uniform1f(pLoc.uDpr, state.dpr);
      gl.uniform1f(pLoc.uIsMobile, isMobile);
      gl.uniform1f(pLoc.uIntro, state.intro);
      bindAttr(particleGeo.pos0, pLoc.aPos0, 3);
      bindAttr(particleGeo.pos1, pLoc.aPos1, 3);
      bindAttr(particleGeo.pos2, pLoc.aPos2, 3);
      bindAttr(particleGeo.pos3, pLoc.aPos3, 3);
      bindAttr(particleGeo.pos4, pLoc.aPos4, 3);
      bindAttr(particleGeo.pos5, pLoc.aPos5, 3);
      bindAttr(particleGeo.meta, pLoc.aMeta, 4);
      gl.drawArrays(gl.POINTS, 0, particleGeo.count);

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
    return true;
  }

  function initFallback2D() {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    state.mode = "2d-fallback";
    function resize() {
      state.width = window.innerWidth; state.height = window.innerHeight;
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(state.width * state.dpr);
      canvas.height = Math.floor(state.height * state.dpr);
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });
    function draw() {
      const w = state.width, h = state.height;
      const g = ctx.createRadialGradient(w * 0.65, h * 0.72, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      g.addColorStop(0, "#2e1065"); g.addColorStop(0.45, "#130624"); g.addColorStop(1, "#05020b");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    draw();
    window.addEventListener("resize", draw, { passive: true });
  }

  if (!initWebGL()) initFallback2D();
})();
