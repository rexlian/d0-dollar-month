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
  // v89l: particles hidden for now — flip to true to re-enable (code kept intact)
  const PARTICLES_ENABLED = true; // v89m: donut only in the last module (gated below)
  if (!PARTICLES_ENABLED) { canvas.style.display = "none"; return; }
  canvas.style.opacity = "0"; canvas.style.transition = "none"; canvas.style.willChange = "opacity";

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
    "  float camY = 0.86 + uMouse.y * 0.14 - uScroll * 0.032 + sin(uScroll * 1.15) * 0.05;",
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
    "  // v87 80s Airbrush Chrome x Space-Age Horizon palette: deep cobalt, electric sky, restrained magenta bridge, blazing sunset orange-amber",
    "  vec3 cDeep    = vec3(0.022, 0.062, 0.240);",
    "  vec3 cViolet  = vec3(0.105, 0.370, 1.000);",
    "  vec3 cMagenta = vec3(0.740, 0.155, 0.520);",
    "  vec3 cCoral   = vec3(1.000, 0.310, 0.125);",
    "  vec3 cGold    = vec3(1.000, 0.560, 0.150);",
    "  vec3 cAmber   = vec3(1.000, 0.880, 0.660);",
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
    "    baseCol = mix(cDeep, cViolet, smoothstep(0.06, 0.76, grazing * 0.68 + vElev * 0.45));",
    "    rimCol  = mix(cViolet, vec3(0.380, 0.740, 1.000), smoothstep(0.28, 0.82, flowN));",
    "    edgeCol = mix(vec3(0.540, 0.840, 1.000), vec3(0.940, 0.970, 1.000), 0.44);",
    "  } else if (vLayer < 3.5) {",
    "    baseCol = mix(cViolet * 0.72, cMagenta * 0.74, 0.30 + 0.36 * grazing);",
    "    rimCol  = mix(cMagenta * 0.82, cCoral, smoothstep(0.22, 0.74, vSweep * 0.58 + flowN * 0.42));",
    "    edgeCol = mix(cCoral, cGold, smoothstep(0.28, 0.80, grazing * 0.6 + vSweep * 0.4));",
    "  } else {",
    "    float goldPresence = smoothstep(mix(0.14, 0.04, uIsMobile), mix(0.68, 0.48, uIsMobile), vSweep * 0.64 + flowN * 0.46 + uIsMobile * 0.16);",
    "    baseCol = mix(cCoral * 0.76, cGold * 0.92, goldPresence);",
    "    rimCol  = mix(cCoral, cGold, 0.52 + 0.48 * goldPresence);",
    "    edgeCol = mix(cGold, cAmber, 0.42 + 0.58 * grazing);",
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
    "  uniform vec4 uExcl[64];",
    "  uniform float uExclN;",
    "  uniform vec2 uExclSoft;",
    "  float exclFade(vec2 q) {",
    "    float f = 1.0;",
    "    for (int i = 0; i < 64; i++) {",
    "      if (float(i) >= uExclN) break;",
    "      vec4 r = uExcl[i];",
    "      vec2 d = max(vec2(r.x - q.x, q.x - r.z), vec2(r.y - q.y, q.y - r.w));",
    "      vec2 dn = d / uExclSoft;",
    "      float outside = length(max(dn, 0.0)) + min(max(dn.x, dn.y), 0.0);",
    "      f *= smoothstep(-0.45, 0.15, outside);",
    "    }",
    "    return f;",
    "  }",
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
    "  float camY = 0.86 + uMouse.y * 0.14 - uScroll * 0.032 + sin(uScroll * 1.15) * 0.05;",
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
    "  vAlpha *= exclFade(ndc);",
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
    "  // v87 80s Space-Age Horizon: deep cobalt ground, electric cobalt-sky body, fiery sunset orange & chrome-white crest bands",
    "  float e = clamp(vElev, 0.0, 1.0);",
    "  vec3 col = mix(vec3(0.030, 0.085, 0.320), vec3(0.120, 0.420, 1.000), smoothstep(0.10, 0.62, e));",
    "  col = mix(col, vec3(0.440, 0.780, 1.000), smoothstep(0.52, 0.96, e) * 0.58);",
    "  float band = clamp(vRim * 1.15 + smoothstep(0.62, 0.95, e) * 0.35, 0.0, 1.0);",
    "  band *= 0.55 + 0.45 * (1.0 - step(0.5, vKind));",
    "  float fPink = 0.48 + 0.52 * smoothstep(0.30, 0.58, vFlow);",
    "  float fGold = (0.48 + 0.52 * smoothstep(0.32, 0.62, vFlow)) * smoothstep(0.44, 0.82, vSide);",
    "  vec3 lit = mix(vec3(0.280, 0.620, 1.000), vec3(0.920, 0.260, 0.480), fPink * 0.62);",
    "  lit = mix(lit, vec3(1.000, 0.420, 0.140), smoothstep(0.12, 0.72, fGold));",
    "  col = mix(col, lit, clamp(band * 0.95 + 0.22 * smoothstep(0.35, 0.8, e), 0.0, 0.95));",
    "  col = mix(col, vec3(1.000, 0.640, 0.240), clamp(fGold * (0.48 + 0.52 * band), 0.0, 0.95));",
    "  col *= 1.0 - vDeep * 0.30;",
    "  if (vKind > 0.5 && vKind < 1.5) col = mix(col, vec3(0.160, 0.440, 0.950), 0.48);",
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
    "  uniform vec4 uExcl[64];",
    "  uniform float uExclN;",
    "  uniform vec2 uExclSoft;",
    "  float exclFade(vec2 q) {",
    "    float f = 1.0;",
    "    for (int i = 0; i < 64; i++) {",
    "      if (float(i) >= uExclN) break;",
    "      vec4 r = uExcl[i];",
    "      vec2 d = max(vec2(r.x - q.x, q.x - r.z), vec2(r.y - q.y, q.y - r.w));",
    "      vec2 dn = d / uExclSoft;",
    "      float outside = length(max(dn, 0.0)) + min(max(dn.x, dn.y), 0.0);",
    "      f *= smoothstep(-0.45, 0.15, outside);",
    "    }",
    "    return f;",
    "  }",
    "varying float vTier;",
    "varying float vHue;",
    "varying float vAlpha;",
    "varying float vDepthSoft;",
    "varying float vRim;",
    "varying float vMorph;",
    "vec3 getChapterPos(int idx) {",
    "  if (idx == 0) return aPos5; // v89j: hero shows the closing D0 donut",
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
    "  float fm = clamp((f - 0.14) / 0.72, 0.0, 1.0);",
    "  float tMorph = fm * fm * fm * (fm * (fm * 6.0 - 15.0) + 10.0);",
    "  vec3 pos = aPos5; // v89m: last-module donut sculpture only",
    "  // Theatrical 3D helical galaxy-ribbon vortex + multi-octave curl-noise surge during morphing",
    "  float transBell = pow(max(0.0, sin(tMorph * 3.14159265)), 0.82);",
    "  float ph = aMeta.z * 6.2831853;",
    "  vec3 curl1 = vec3(",
    "    sin(pos.y * 2.1 + ph + uTime * 0.75),",
    "    cos(pos.z * 2.1 - ph + uTime * 0.65),",
    "    sin(pos.x * 2.1 + ph * 0.7 - uTime * 0.70)",
    "  );",
    "  vec3 curl2 = vec3(",
    "    cos(pos.z * 4.4 - ph * 1.3 + uTime * 1.15),",
    "    sin(pos.x * 4.4 + ph * 1.1 - uTime * 1.05),",
    "    cos(pos.y * 4.4 - ph * 0.9 + uTime * 1.10)",
    "  );",
    "  float radialDist = length(pos) + 0.001;",
    "  vec3 radialDir = pos / radialDist;",
    "  float swirlAngle = transBell * (2.65 + aMeta.z * 1.75 - radialDist * 0.35);",
    "  pos.xz = rot2(swirlAngle) * pos.xz;",
    "  pos.xy = rot2(transBell * (0.65 - aMeta.z * 0.85)) * pos.xy;",
    "  pos += radialDir * transBell * (0.28 + 0.32 * aMeta.z);",
    "  pos += (curl1 * 0.38 + curl2 * 0.18) * transBell;",
    "  // Hide cleanly on 00 Hero so the frosted-glass Member Pass owns the hero",
    "  float showSculpt = 1.0;",
    "  // Monumental ~1.9x sculptural scale per section",
    "  float s01 = smoothstep(0.35, 0.9, s) * (1.0 - smoothstep(1.1, 1.65, s));",
    "  float s02 = smoothstep(1.35, 1.9, s) * (1.0 - smoothstep(2.1, 2.65, s));",
    "  float s03 = smoothstep(2.35, 2.9, s) * (1.0 - smoothstep(3.1, 3.65, s));",
    "  float s04 = smoothstep(3.35, 3.9, s) * (1.0 - smoothstep(4.1, 4.65, s));",
    "  float s05 = 1.0; // v89o: donut always uses its front-facing closing orientation",
    "  float secScale = 1.16 * mix(1.0, 1.08, s02) * mix(1.0, 1.10, s03) * mix(1.0, 0.98, s04) * mix(1.0, 1.18, s05);",
    "  float heroW9 = 1.0 - smoothstep(0.0, 0.9, s);",
    "  secScale *= mix(1.0, 0.60, heroW9);",
    "  pos *= mix(secScale, secScale * mix(0.64, 0.78, heroW9), uIsMobile);",
    "  // Graceful 3D orbital rotation + responsive desktop pointer tilt",
    "  // v86ai: closing donut no longer yaws around Y (that turned it edge-on: two dark tube-end cavities = the split)",
    "  pos.xz = rot2((uTime * (0.22 * (1.0 - s04) + 0.16 * s04) + uMouse.x * 0.32 * (1.0 - uIsMobile)) * (1.0 - s05) + uMouse.x * 0.12 * s05 * (1.0 - uIsMobile)) * pos.xz;",
    "  // v86ai: tip the closing torus so its axis faces the camera -> one continuous round hole",
    "  pos.yz = rot2((sin(uTime * 0.34) * 0.14 + 0.20 * s01 - uMouse.y * 0.22 * (1.0 - uIsMobile)) * (1.0 - s05) + (0.92 + sin(uTime * 0.30) * 0.03 - uMouse.y * 0.06 * (1.0 - uIsMobile)) * s05) * pos.yz;",
    "  pos.xy = rot2(sin(uTime * 0.24) * 0.10 + uTime * 0.08 * s02 + uTime * 0.09 * s05) * pos.xy;",
    "  pos.y += sin(uTime * 0.90 + ph) * 0.032;",
    "  // Monumental composition placement (commanding breathing space while keeping copy crisp)",
    "  vec3 centerOffset = vec3(0.0);",
    "  if (uIsMobile < 0.5) {",
    "    vec3 off0 = vec3(0.00, 2.92, 0.30);",
    "    vec3 off1 = vec3(3.25, 1.30, 0.32);",
    "    vec3 off2 = vec3(-3.25, 1.22, 0.36);",
    "    vec3 off3 = vec3(3.30, 1.55, 0.36);",
    "    vec3 off4 = vec3(-3.30, 1.30, 0.24);",
    "    vec3 off5 = vec3(0.00, 2.55, 0.45);",
    "    vec3 oA = i0 == 0 ? off0 : (i0 == 1 ? off1 : (i0 == 2 ? off2 : (i0 == 3 ? off3 : (i0 == 4 ? off4 : off5))));",
    "    vec3 oB = i1 == 0 ? off0 : (i1 == 1 ? off1 : (i1 == 2 ? off2 : (i1 == 3 ? off3 : (i1 == 4 ? off4 : off5))));",
    "    centerOffset = mix(oA, oB, tMorph);",
    "  } else {",
    "    vec3 m0 = vec3(0.0, 4.05, -0.20);",
    "    vec3 m1 = vec3(1.35, 1.95, 0.10);",
    "    vec3 m2 = vec3(-1.35, 1.90, 0.12);",
    "    vec3 m3 = vec3(1.35, 1.95, 0.12);",
    "    vec3 m4 = vec3(-1.35, 1.85, 0.08);",
    "    vec3 m5 = vec3(0.0, 2.45, 0.22);",
    "    vec3 oA = i0 == 0 ? m0 : (i0 == 1 ? m1 : (i0 == 2 ? m2 : (i0 == 3 ? m3 : (i0 == 4 ? m4 : m5))));",
    "    vec3 oB = i1 == 0 ? m0 : (i1 == 1 ? m1 : (i1 == 2 ? m2 : (i1 == 3 ? m3 : (i1 == 4 ? m4 : m5))));",
    "    centerOffset = mix(oA, oB, tMorph);",
    "  }",
    "  // v86af-4: mid-scroll the burst swells (transBell) and lands on the incoming section title.",
    "  // Lift the sculpture into the empty band above the incoming copy while morphing; parked states (transBell=0) unchanged.",
    "  float midIn = smoothstep(0.3, 1.0, s) * (1.0 - smoothstep(4.0, 4.7, s));",
    "  centerOffset.y += transBell * midIn * mix(1.35, 1.55, uIsMobile);",
    "  // v86af-5: desktop rules->FAQ: the straight path from the right sculpture down to the lower-left FAQ sculpture",
    "  // crosses the FAQ title and description late in the morph. Route it high, then let it descend only once it is left.",
    "  float faqSeg = (i0 == 3 && i1 == 4) ? 1.0 : 0.0;",
    "  float faqHold = faqSeg * (1.0 - uIsMobile) * smoothstep(0.04, 0.30, tMorph) * (1.0 - smoothstep(0.78, 0.995, tMorph));",
    "  centerOffset.y += faqHold * 1.75;",
    "  // v86af-6: mobile try->rules mid-scroll: the burst bottom landed on the incoming 03 kicker and title.",
    "  // Lift it further into the empty band above the incoming copy while morphing; parked states (transBell=0) unchanged.",
    "  float trSeg = (i0 == 2 && i1 == 3) ? 1.0 : 0.0;",
    "  centerOffset.y += trSeg * uIsMobile * transBell * 1.1;",
    "  // v89j: off-center framing in the side margins; fade sculptures out toward the bottom orbit scene.",
    "  float bottomFade = smoothstep(2.95, 3.70, s); // v89v: wider reveal band; the canvas opacity carries the time easing",
    "  centerOffset = uIsMobile < 0.5 ? vec3(0.00, 2.55, 0.45) : vec3(0.0, 2.05, 0.22); // v89v: desktop as v89p (front-facing ring), mobile lifted clear of the copy",
    "  vec3 worldPos = pos + centerOffset;",
    "  float camY = 0.86 + uMouse.y * 0.14 - uScroll * 0.032 + sin(uScroll * 1.15) * 0.05;",
    "  float camX = uMouse.x * 0.30;",
    "  float camZ = 4.55;",
    "  vec3 rel = worldPos - vec3(camX, camY, camZ);",
    "  float pitch = -0.18;",
    "  float cp = cos(pitch), sp = sin(pitch);",
    "  vec3 p = vec3(rel.x, rel.y * cp - rel.z * sp, rel.y * sp + rel.z * cp);",
    "  float depth = max(0.6, -p.z);",
    "  float fov = mix(1.46, 1.20, uIsMobile);",
    "  vec2 ndc = vec2(p.x * fov / uAspect, p.y * fov) / depth;",
    "  gl_Position = vec4(ndc, clamp((depth - 0.5) / 16.0, 0.0, 0.999), 1.0);",
    "  float perspScale = clamp(4.85 / depth, 0.65, 2.05);",
    "  float twinkle = 0.76 + 0.24 * sin(uTime * (2.0 + aMeta.z * 2.4) + ph * 3.1);",
    "  // Enhanced depth-of-field bokeh & luminous rim emphasis for 3D sculptural volume",
    "  float radOut = clamp(length(pos) / 1.95, 0.0, 1.0);",
    "  vRim = smoothstep(0.28, 0.92, radOut);",
    "  vMorph = transBell;",
    "  float frontBoost = smoothstep(-1.4, 1.35, pos.z);",
    "  float dofC = clamp(abs(depth - 4.35) / 2.8, 0.0, 1.0);",
    "  dofC = dofC * dofC * (3.0 - 2.0 * dofC);",
    "  vDepthSoft = dofC;",
    "  float morphBloom = 1.0 + transBell * (0.45 + 0.35 * aMeta.z);",
    "  float ptSize = aMeta.y * 1.22 * perspScale * uDpr * mix(0.90, 1.12, twinkle) * (1.0 + dofC * 0.48) * morphBloom;",
    "  gl_PointSize = clamp(ptSize, 1.25 * uDpr, 14.5 * uDpr);",
    "  vTier = aMeta.x;",
    "  vHue = aMeta.w;",
    "  float mobScale = mix(1.0, 0.78, uIsMobile);",
    "  vAlpha = bottomFade * showSculpt * mobScale * mix(0.58, 1.15, frontBoost) * smoothstep(10.5, 1.6, depth) * mix(0.74, 1.0, twinkle) * (1.0 - dofC * 0.24) * (1.0 + transBell * 0.28);",
    "  vAlpha *= mix(1.0, max(exclFade(ndc), 0.34), smoothstep(0.22, 0.82, s));",
    "}"
  ].join("\n");

  const PARTICLE_FS = [
    "precision highp float;",
    "varying float vTier;",
    "varying float vHue;",
    "varying float vAlpha;",
    "varying float vDepthSoft;",
    "varying float vRim;",
    "varying float vMorph;",
    "void main() {",
    "  if (vAlpha < 0.008) discard;",
    "  vec2 uv = gl_PointCoord * 2.0 - 1.0;",
    "  float r2 = dot(uv, uv);",
    "  if (r2 > 1.0) discard;",
    "  // v87 80s Space-Age Chrome sculpture palette: electric cobalt -> sky silver -> blazing sunset coral-orange -> champagne amber & chrome white",
    "  vec3 cViolet  = vec3(0.545, 0.361, 0.965);",
    "  vec3 cMagenta = vec3(0.769, 0.710, 0.992);",
    "  vec3 cRose    = vec3(0.957, 0.447, 0.714);",
    "  vec3 cGold    = vec3(0.965, 0.824, 0.620);",
    "  vec3 cChamp   = vec3(1.000, 0.969, 0.929);",
    "  float h = clamp(vHue * 0.74 + vRim * 0.28 + vMorph * 0.22, 0.0, 1.0);",
    "  vec3 baseCol;",
    "  if (h < 0.36) baseCol = mix(cViolet, cMagenta, h / 0.36);",
    "  else if (h < 0.70) baseCol = mix(cMagenta, cRose, (h - 0.36) / 0.34);",
    "  else baseCol = mix(cRose, cGold, (h - 0.70) / 0.30);",
    "  float intensity = 0.0;",
    "  vec3 finalCol = baseCol;",
    "  if (vTier < 0.5) {",
    "    // Razor-crisp structural light-sculpture micro-spark",
    "    float core = exp(-r2 * mix(9.5, 4.0, vDepthSoft));",
    "    intensity = core * 0.66;",
    "    finalCol = mix(baseCol, cChamp, core * (0.18 + vMorph * 0.22));",
    "  } else if (vTier < 1.5) {",
    "    // Radiant jewel-like node / architectural rim accent",
    "    float halo = exp(-r2 * mix(3.2, 1.9, vDepthSoft)) * 0.46;",
    "    float hotCore = exp(-r2 * mix(13.5, 5.8, vDepthSoft)) * 1.05;",
    "    intensity = halo + hotCore;",
    "    finalCol = mix(baseCol, cChamp, clamp(hotCore * 0.34 + vRim * 0.20, 0.0, 0.72));",
    "  } else {",
    "    // Hero bokeh star sparkle (~12% luminous depth highlights)",
    "    float gauss = exp(-r2 * 2.0) * 0.52;",
    "    float core = exp(-r2 * 9.0) * 0.68;",
    "    intensity = gauss + core;",
    "    finalCol = mix(baseCol, cChamp, 0.42 + vMorph * 0.25);",
    "  }",
    "  float outA = clamp(intensity * vAlpha * (1.28 + vMorph * 0.35), 0.0, 0.96);",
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
    const mobile = state.width < 820;
    const COUNT = mobile ? 28000 : 56000;
    const pos0 = new Float32Array(COUNT * 3);
    const pos1 = new Float32Array(COUNT * 3);
    const pos2 = new Float32Array(COUNT * 3);
    const pos3 = new Float32Array(COUNT * 3);
    const pos4 = new Float32Array(COUNT * 3);
    const pos5 = new Float32Array(COUNT * 3);
    const meta = new Float32Array(COUNT * 4);

    // Precompute regular icosahedron vertices & 30 edges for 03 RULES crystal lattice
    const phi = (1 + Math.sqrt(5)) / 2;
    const icoRaw = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ];
    const icoV = icoRaw.map(([x, y, z]) => {
      const l = Math.hypot(x, y, z);
      return [x / l * 1.12, y / l * 1.12, z / l * 1.12];
    });
    const icoE = [];
    for (let a = 0; a < icoV.length; a++) {
      for (let b = a + 1; b < icoV.length; b++) {
        const d = Math.hypot(icoV[a][0] - icoV[b][0], icoV[a][1] - icoV[b][1], icoV[a][2] - icoV[b][2]);
        if (d < 1.32) icoE.push([icoV[a], icoV[b]]);
      }
    }

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3, i4 = i * 4;
      const tierRoll = rand();
      let tier = 0.0, baseSize = 1.05 + rand() * 0.45;
      if (tierRoll > 0.965) { tier = 2.0; baseSize = 2.4 + rand() * 1.3; }
      else if (tierRoll > 0.80) { tier = 1.0; baseSize = 1.55 + rand() * 0.7; }
      const phase = rand();
      let hue = Math.pow(rand(), 0.82);

      // 00 HERO: Dissolved ring cloud (hidden on 00, smoothly morphs into 01 on scroll)
      {
        const a = rand() * Math.PI * 2;
        const rad = 0.6 + rand() * 1.4;
        pos0[i3] = Math.cos(a) * rad;
        pos0[i3 + 1] = gaussian() * 0.35;
        pos0[i3 + 2] = Math.sin(a) * rad;
      }

      // 01 HOW: Crisp 3D Sculptural Twisted Mobius Torus / Braided Ribbon Ring
      {
        const part = rand();
        const u = rand() * Math.PI * 2;
        let v = (rand() * 2 - 1) * 0.34;
        if (part > 0.72 && part < 0.93) {
          v = (rand() > 0.5 ? 1 : -1) * (0.31 + gaussian() * 0.018);
          hue = 0.72 + rand() * 0.28;
        }
        const twist = u * 1.5;
        const R = 0.96;
        const ct = Math.cos(twist), st = Math.sin(twist);
        const rad = R + v * ct;
        let x = Math.cos(u) * rad;
        let z = Math.sin(u) * rad;
        let y = v * st;
        if (part >= 0.93) {
          const hr = 1.15 + rand() * 0.35;
          x = Math.cos(u) * hr; z = Math.sin(u) * hr; y = gaussian() * 0.22;
        } else {
          const j = 0.014;
          x += gaussian() * j; y += gaussian() * j; z += gaussian() * j;
        }
        const tx = 0.62, tz = -0.30;
        const y1 = y * Math.cos(tx) - z * Math.sin(tx);
        const z1 = y * Math.sin(tx) + z * Math.cos(tx);
        pos1[i3] = x * Math.cos(tz) - y1 * Math.sin(tz);
        pos1[i3 + 1] = x * Math.sin(tz) + y1 * Math.cos(tz);
        pos1[i3 + 2] = z1;
      }

      // 02 TRY: Tilted Luminous Astrolabe (3 Concentric Precision Gyroscope Rings + Radiant Core)
      {
        const part = rand();
        let x = 0, y = 0, z = 0;
        if (part < 0.18) {
          const u1 = rand() * 2 - 1, a = rand() * Math.PI * 2;
          const r = 0.22 * Math.pow(rand(), 0.55);
          const rr = Math.sqrt(Math.max(0, 1 - u1 * u1));
          x = Math.cos(a) * rr * r; y = u1 * r; z = Math.sin(a) * rr * r;
          hue = 0.78 + rand() * 0.22;
        } else if (part < 0.48) {
          const a = rand() * Math.PI * 2;
          const R = 1.12 + gaussian() * 0.022;
          const rx = Math.cos(a) * R, ry = gaussian() * 0.024, rz = Math.sin(a) * R;
          const tx = 0.52, tz = -0.35;
          const y1 = ry * Math.cos(tx) - rz * Math.sin(tx);
          const z1 = ry * Math.sin(tx) + rz * Math.cos(tx);
          x = rx * Math.cos(tz) - y1 * Math.sin(tz); y = rx * Math.sin(tz) + y1 * Math.cos(tz); z = z1;
        } else if (part < 0.76) {
          const a = rand() * Math.PI * 2;
          const R = 0.82 + gaussian() * 0.020;
          const rx = Math.cos(a) * R, ry = Math.sin(a) * R, rz = gaussian() * 0.022;
          const ty = 0.78, tx = -0.45;
          const x1 = rx * Math.cos(ty) + rz * Math.sin(ty);
          const z1 = -rx * Math.sin(ty) + rz * Math.cos(ty);
          x = x1; y = ry * Math.cos(tx) - z1 * Math.sin(tx); z = ry * Math.sin(tx) + z1 * Math.cos(tx);
        } else {
          const a = rand() * Math.PI * 2;
          const R = 0.54 + gaussian() * 0.018;
          const rx = Math.cos(a) * R, ry = gaussian() * 0.018, rz = Math.sin(a) * R;
          const tx = -0.92, tz = 0.42;
          const y1 = ry * Math.cos(tx) - rz * Math.sin(tx);
          const z1 = ry * Math.sin(tx) + rz * Math.cos(tx);
          x = rx * Math.cos(tz) - y1 * Math.sin(tz); y = rx * Math.sin(tz) + y1 * Math.cos(tz); z = z1;
          hue = 0.68 + rand() * 0.32;
        }
        pos2[i3] = x; pos2[i3 + 1] = y; pos2[i3 + 2] = z;
      }

      // 03 RULES: Faceted Geometric Icosahedral Crystal Lattice
      {
        const part = rand();
        let x = 0, y = 0, z = 0;
        if (part < 0.58) {
          const e = icoE[Math.floor(rand() * icoE.length)];
          const t = rand();
          const j = 0.016;
          x = e[0][0] + (e[1][0] - e[0][0]) * t + gaussian() * j;
          y = e[0][1] + (e[1][1] - e[0][1]) * t + gaussian() * j;
          z = e[0][2] + (e[1][2] - e[0][2]) * t + gaussian() * j;
        } else if (part < 0.76) {
          const v = icoV[Math.floor(rand() * icoV.length)];
          const j = 0.055;
          x = v[0] + gaussian() * j; y = v[1] + gaussian() * j; z = v[2] + gaussian() * j;
          hue = 0.78 + rand() * 0.22;
        } else {
          const u1 = rand() * 2 - 1, a = rand() * Math.PI * 2;
          const r = 0.82 * Math.pow(rand(), 0.65);
          const rr = Math.sqrt(Math.max(0, 1 - u1 * u1));
          x = Math.cos(a) * rr * r; y = u1 * r; z = Math.sin(a) * rr * r;
        }
        pos3[i3] = x; pos3[i3 + 1] = y; pos3[i3 + 2] = z;
      }

      // 04 FAQ: Flowing 3D Double-Helix / Sine Ribbon Wave
      {
        const part = rand();
        const t = (rand() * 2 - 1);
        const ang = t * Math.PI * 2.2;
        const R = 0.46;
        let x = 0, y = 0, z = 0;
        if (part < 0.78) {
          const strand = rand() > 0.5 ? 0 : Math.PI;
          const spread = gaussian() * 0.042;
          x = t * 1.18 + gaussian() * 0.015;
          y = Math.cos(ang + strand) * (R + spread);
          z = Math.sin(ang + strand) * (R + spread);
          if (strand > 1.0) hue = 0.66 + rand() * 0.34;
        } else {
          const rungIdx = Math.floor(rand() * 14);
          const rt = -0.92 + (rungIdx / 13) * 1.84;
          const ra = rt * Math.PI * 2.2;
          const sMix = rand() * 2 - 1;
          x = rt * 1.18 + gaussian() * 0.012;
          y = Math.cos(ra) * R * sMix + gaussian() * 0.014;
          z = Math.sin(ra) * R * sMix + gaussian() * 0.014;
          hue = 0.76 + rand() * 0.24;
        }
        const tz = 0.22;
        pos4[i3] = x * Math.cos(tz) - y * Math.sin(tz);
        pos4[i3 + 1] = x * Math.sin(tz) + y * Math.cos(tz);
        pos4[i3 + 2] = z;
      }

      // 05 CLOSING CTA: Majestic Radiant 3D D0 Donut Torus Centerpiece
      {
        const part = rand();
        const R = 0.94, r = 0.27; // v89o: tighter tube
        let x = 0, y = 0, z = 0;
        if (part < 0.97) {
          const ribIdx = Math.floor(rand() * 72);
          const v = rand() * Math.PI * 2;
          const u = (ribIdx / 72) * Math.PI * 2 + v * 0.22 + gaussian() * 0.008;
          const rad = R + r * Math.cos(v);
          x = Math.cos(u) * rad + gaussian() * 0.005;
          z = Math.sin(u) * rad + gaussian() * 0.005;
          y = r * Math.sin(v) + gaussian() * 0.005;
          if (Math.cos(v) > 0.35) hue = 0.62 + rand() * 0.38;
        } else {
          const a = rand() * Math.PI * 2;
          const rad = 1.24 + rand() * 0.10;
          x = Math.cos(a) * rad; z = Math.sin(a) * rad; y = gaussian() * 0.06;
        }
        const tx = 0.0; // v89o: shader tilt handles orientation
        pos5[i3] = x;
        pos5[i3 + 1] = y * Math.cos(tx) - z * Math.sin(tx);
        pos5[i3 + 2] = y * Math.sin(tx) + z * Math.cos(tx);
      }

      meta[i4] = tier; meta[i4 + 1] = baseSize; meta[i4 + 2] = phase; meta[i4 + 3] = hue;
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
    "uniform float uTime;",
    "uniform vec2 uRes;",
    "varying vec2 vUv;",
    "float h21(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.5); return fract(p.x * p.y); }",
    "float starFlare(vec2 uv, vec2 pos, float aspect, float sz, float rot) {",
    "  vec2 d = uv - pos; d.x *= aspect;",
    "  float c = cos(rot), s = sin(rot); d = vec2(d.x * c - d.y * s, d.x * s + d.y * c);",
    "  float core = exp(-dot(d, d) / (sz * sz * 0.016));",
    "  float ax = exp(-abs(d.y) / (sz * 0.032)) * exp(-abs(d.x) / (sz * 0.95));",
    "  float ay = exp(-abs(d.x) / (sz * 0.032)) * exp(-abs(d.y) / (sz * 0.95));",
    "  float diag = exp(-abs(d.x + d.y) / (sz * 0.045)) * exp(-abs(d.x - d.y) / (sz * 0.32));",
    "  float diag2 = exp(-abs(d.x - d.y) / (sz * 0.045)) * exp(-abs(d.x + d.y) / (sz * 0.32));",
    "  return core * 0.85 + (ax + ay) * 0.55 + (diag + diag2) * 0.14;",
    "}",
    "void main() {",
    "  vec3 sharp = texture2D(uSharp, vUv).rgb;",
    "  vec3 soft = texture2D(uSoft, vUv).rgb;",
    "  vec3 wide = texture2D(uWide, vUv).rgb;",
    "  // Deep space midnight indigo-black (#03050C -> #050918)",
    "  vec3 bg = mix(vec3(0.012, 0.020, 0.048), vec3(0.020, 0.038, 0.095), smoothstep(0.0, 0.95, vUv.y) * 0.45);",
    "  float aspect = uRes.x / max(uRes.y, 1.0);",
    "  // 80s Space-Age Planetary Horizon Arc (gentle curve sweeping across lower sky)",
    "  float scrollShift = clamp(uScroll * 0.045, 0.0, 0.24);",
    "  vec2 hCenter = vec2(mix(0.62, 0.50, uIsMobile), mix(-1.42, -1.28, uIsMobile) - scrollShift);",
    "  vec2 hp = vUv - hCenter; hp.x *= aspect * 0.58;",
    "  float hR = mix(1.62, 1.48, uIsMobile);",
    "  float hDist = length(hp) - hR;",
    "  // Atmospheric cobalt dome above the rim + thin blazing orange-red horizon line",
    "  float atmoCobalt = exp(-max(hDist, 0.0) * 6.5) * smoothstep(-0.08, 0.02, hDist);",
    "  float rimOrange  = exp(-abs(hDist - 0.008) * 34.0);",
    "  float rimWhite   = exp(-abs(hDist - 0.002) * 95.0);",
    "  float horizonMask = smoothstep(0.0, 0.55, vUv.x + 0.25) * (0.68 + 0.32 * (1.0 - smoothstep(0.0, 1.2, uScroll)));",
    "  vec3 horizonCol = vec3(0.08, 0.30, 0.92) * atmoCobalt * 0.34",
    "                  + vec3(1.00, 0.34, 0.12) * rimOrange * 0.38",
    "                  + vec3(1.00, 0.88, 0.72) * rimWhite * 0.28;",
    "  // Organic jittered deep-space micro-starfield in upper sky (zero grid periodicity)",
    "  vec2 sUv = vUv * vec2(aspect * 42.0, 42.0);",
    "  vec2 sGrid = floor(sUv);",
    "  vec2 sFrac = fract(sUv);",
    "  float sRand = fract(sin(dot(sGrid, vec2(127.1, 311.7))) * 43758.5453);",
    "  vec2 sOff = vec2(fract(sin(dot(sGrid, vec2(269.5, 183.3))) * 43758.5453), fract(sin(dot(sGrid, vec2(419.2, 371.9))) * 43758.5453));",
    "  vec2 sDelta = sFrac - (0.15 + 0.70 * sOff);",
    "  float starOn = step(0.945, sRand);",
    "  float sTwinkle = 0.55 + 0.45 * sin(uTime * (0.8 + sRand * 2.4) + sRand * 62.8);",
    "  float microStar = starOn * exp(-dot(sDelta, sDelta) * 260.0) * sTwinkle * smoothstep(0.32, 0.88, vUv.y) * 0.55;",
    "  // 2 iconic razor-sharp 4-point cross star flares (Moodboard 2 horizon star)",
    "  float tw1 = 0.82 + 0.18 * sin(uTime * 1.15);",
    "  float tw2 = 0.78 + 0.22 * sin(uTime * 0.85 + 2.1);",
    "  float f1 = starFlare(vUv, vec2(mix(0.84, 0.82, uIsMobile), mix(0.80, 0.84, uIsMobile)), aspect, 0.055, 0.0) * tw1;",
    "  float f2 = starFlare(vUv, vec2(mix(0.46, 0.16, uIsMobile), mix(0.86, 0.78, uIsMobile)), aspect, 0.036, 0.0) * tw2;",
    "  vec3 starCol = vec3(0.82, 0.91, 1.00) * microStar",
    "               + mix(vec3(0.55, 0.82, 1.0), vec3(1.0, 0.96, 0.90), 0.55) * (f1 * 0.62 + f2 * 0.36);",
    "  // Combine crisp airbrush light ribbons & 3D particles with 2-scale optical bloom",
    "  vec3 hdr = sharp * 1.10 + soft * 0.56 + wide * 0.64;",
    "  float mx = max(hdr.r, max(hdr.g, hdr.b));",
    "  float mapped = (1.0 - exp(-mx * 1.20)) * 0.94;",
    "  vec3 tone = hdr * (mapped / max(mx, 0.0001));",
    "  float luma = dot(tone, vec3(0.299, 0.587, 0.114));",
    "  tone = max(mix(vec3(luma), tone, 1.18), 0.0);",
    "  vec3 col = bg + horizonCol * horizonMask + starCol + tone;",
    "  // Hero readability: deep midnight dark behind desktop left text/CTA & mobile copy/CTA",
    "  vec2 ndc = vUv * 2.0 - 1.0;",
    "  float hero = 1.0 - smoothstep(0.0, 0.85, uScroll);",
    "  float deskQuiet = smoothstep(0.24, -0.08, ndc.x) * smoothstep(0.72, 0.40, ndc.y) * smoothstep(-0.92, -0.62, ndc.y);",
    "  float mobQuiet = smoothstep(0.32, 0.04, ndc.y) * smoothstep(-0.56, -0.34, ndc.y);",
    "  float quiet = hero * mix(deskQuiet, mobQuiet, uIsMobile);",
    "  // 04 FAQ: calm dark behind question rows on desktop",
    "  float chFaq = smoothstep(3.3, 3.85, uScroll) * (1.0 - smoothstep(4.15, 4.65, uScroll));",
    "  float faqQuiet = chFaq * (1.0 - uIsMobile) * smoothstep(-0.22, -0.02, ndc.x) * smoothstep(-0.58, -0.15, ndc.y);",
    "  float totalQuiet = clamp(quiet * 0.86 + faqQuiet * 0.65, 0.0, 0.88);",
    "  col = mix(col, bg + (col - bg) * 0.22, totalQuiet);",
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

      // v87c: Drive subtle pointer micro-parallax & scroll dim/shift on the 80s retro-bg-orbit layer
      const rootEl = document.documentElement;
      const scrollNorm = Math.min(1, Math.max(0, state.currentScroll / 1.15));
      rootEl.style.setProperty("--retro-mx", (state.mouseX * 14).toFixed(2) + "px");
      rootEl.style.setProperty("--retro-my", (state.mouseY * 10).toFixed(2) + "px");
      rootEl.style.setProperty("--retro-scroll", scrollNorm.toFixed(4));

      // v87c: Wavy silk (TERRAIN_FS / TERRAIN_PTS_FS) completely removed.
      // Clear WebGL canvas to transparent so assets/retro-bg-orbit.webp + pure #020308 deep space stay razor sharp.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.0, 0.0, 0.0, 0.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);

      // Text/control exclusion rects (from particle-mask.js)
      const uploadExcl = (prog) => {
        if (!uploadExcl.cache) uploadExcl.cache = new WeakMap();
        let u = uploadExcl.cache.get(prog);
        if (!u) { u = { r: gl.getUniformLocation(prog, "uExcl[0]"), n: gl.getUniformLocation(prog, "uExclN"), s: gl.getUniformLocation(prog, "uExclSoft") }; uploadExcl.cache.set(prog, u); }
        const list = window.__v86Excl || [];
        const arr = uploadExcl.arr || (uploadExcl.arr = new Float32Array(64 * 4));
        const n = Math.min(64, list.length);
        for (let q = 0; q < n; q++) arr.set(list[q], q * 4);
        gl.uniform4fv(u.r, arr);
        gl.uniform1f(u.n, n);
        const mob = window.innerWidth <= 860;
        gl.uniform2f(u.s, (mob ? 12 : 16) * 2 / window.innerWidth, (mob ? 10 : 12) * 2 / window.innerHeight);
      };

      // Only draw crisp 3D sculptural particles on mid/lower chapters (uScroll > 0.25); keep Hero 100% pure Image 3

      // v89m: donut fades in only in the last module; skip the draw entirely while hidden
      const lastTarget = (() => { const x = Math.max(0, Math.min(1, (state.currentScroll - 3.05) / 0.85)); return x * x * (3 - 2 * x); })();
      const introHidden = document.documentElement.classList.contains("v89-intro-active");
      // v89v: ease the donut in over time as well as scroll, so a fast scroll still reveals it gently
      const nowMs = performance.now();
      const dtS = Math.min(0.1, (nowMs - (frame.lastMs || nowMs)) / 1000);
      frame.lastMs = nowMs;
      const goal = introHidden ? 0 : lastTarget;
      frame.pa = (frame.pa || 0) + (goal - (frame.pa || 0)) * (1 - Math.exp(-dtS / (goal > (frame.pa || 0) ? 0.55 : 0.25)));
      const pa = frame.pa < 0.004 ? 0 : frame.pa;
      canvas.style.opacity = (pa * pa * (3 - 2 * pa)).toFixed(3);
      if (pa < 0.01) { requestAnimationFrame(frame); return; }

      // PASS 3: Sculptural 01-05 3D 紫粉金 Particle Art with smooth curl-noise morphing
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(particleProg);
      gl.uniform1f(pLoc.uTime, state.time);
      gl.uniform1f(pLoc.uScroll, state.currentScroll);
      gl.uniform2f(pLoc.uMouse, state.mouseX, state.mouseY);
      gl.uniform1f(pLoc.uAspect, aspect);
      gl.uniform1f(pLoc.uDpr, state.dpr);
      gl.uniform1f(pLoc.uIsMobile, isMobile);
      gl.uniform1f(pLoc.uIntro, state.intro);
      uploadExcl(particleProg);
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
