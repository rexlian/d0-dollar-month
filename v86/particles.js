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
    "  float n1 = fbm(xz * vec2(0.32, 0.38) + flow);",
    "  float n2 = fbm(xz * vec2(0.66, 0.58) - flow * 0.60 + vec2(3.1, 1.4));",
    "  float r1 = sin(xz.x * 0.46 + xz.y * 0.62 + n1 * 3.2 + t * 0.14);",
    "  float r2 = cos(xz.x * 0.31 - xz.y * 0.88 + n2 * 2.5 - t * 0.10);",
    "  float crest1 = pow(clamp(r1 * 0.5 + 0.5, 0.0, 1.0), 2.0);",
    "  float crest2 = pow(clamp(r2 * 0.5 + 0.5, 0.0, 1.0), 2.3);",
    "  // Dramatic sweeping amphitheater hills on sides & deep foreground-to-horizon wave depth",
    "  float valley = 0.18 + 0.44 * smoothstep(0.6, 5.2, abs(xz.x + 0.35));",
    "  float farLift = smoothstep(1.5, -7.8, xz.y) * 0.52;",
    "  float h = (n1 * 1.08 + n2 * 0.38) * 1.18 + crest1 * 0.66 + crest2 * 0.42 + valley + farLift;",
    "  float chapterScale = mix(1.06, 0.90, smoothstep(0.0, 1.0, scroll));",
    "  return h * chapterScale - 1.32;",
    "}"
  ].join("\n");

  /* ========================================================================
     LAYER A: Continuous Silky Volumetric Wave Mesh + Contour Ribbons
     ======================================================================== */
  const TERRAIN_VS = [
    "precision highp float;",
    "attribute vec2 aGrid;",
    "uniform float uTime;",
    "uniform float uScroll;",
    "uniform vec2 uMouse;",
    "uniform float uAspect;",
    "uniform float uIsMobile;",
    "varying float vElev;",
    "varying float vRidge;",
    "varying vec3 vNormal;",
    "varying vec3 vWorldPos;",
    "varying vec2 vUv;",
    "varying float vDepthFade;",
    SHARED_HEIGHT_GLSL,
    "void main() {",
    "  vUv = aGrid;",
    "  float spanX = mix(13.6, 8.2, uIsMobile);",
    "  float x = (aGrid.x - 0.5) * spanX;",
    "  float z = mix(2.6, -8.6, aGrid.y);",
    "  vec2 xz = vec2(x, z);",
    "  float h = terrainHeight(xz, uTime, uScroll);",
    "  float eps = 0.07;",
    "  float hx = terrainHeight(xz + vec2(eps, 0.0), uTime, uScroll);",
    "  float hz = terrainHeight(xz + vec2(0.0, eps), uTime, uScroll);",
    "  vec3 N = normalize(vec3(h - hx, eps * 1.18, h - hz));",
    "  float elevNorm = clamp((h + 1.25) / 2.05, 0.0, 1.0);",
    "  float ridgeSharp = pow(clamp(1.0 - abs(N.y), 0.0, 1.0), 1.25) * smoothstep(0.22, 0.86, elevNorm);",
    "  vElev = elevNorm;",
    "  vRidge = ridgeSharp;",
    "  vNormal = N;",
    "  vec3 wp = vec3(x, h - mix(0.08, 0.24, uIsMobile), z);",
    "  vWorldPos = wp;",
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
    "  vDepthFade = smoothstep(-13.0, -3.2, p.z) * smoothstep(0.0, 0.16, aGrid.y) * smoothstep(1.0, 0.78, aGrid.y);",
    "  gl_Position = vec4(ndc, clamp((-p.z - 0.5) / 16.0, 0.0, 0.999), 1.0);",
    "}"
  ].join("\n");

  const TERRAIN_FS = [
    "precision highp float;",
    "uniform float uTime;",
    "uniform float uScroll;",
    "varying float vElev;",
    "varying float vRidge;",
    "varying vec3 vNormal;",
    "varying vec3 vWorldPos;",
    "varying vec2 vUv;",
    "varying float vDepthFade;",
    "void main() {",
    "  vec3 cObsidian = vec3(0.020, 0.008, 0.043);",
    "  vec3 cPlum     = vec3(0.082, 0.026, 0.165);",
    "  vec3 cIndigo   = vec3(0.357, 0.129, 0.714);",
    "  vec3 cViolet   = vec3(0.545, 0.361, 0.965);",
    "  vec3 cMagenta  = vec3(0.851, 0.275, 0.937);",
    "  vec3 cCoral    = vec3(0.957, 0.447, 0.714);",
    "  vec3 cAmber    = vec3(0.992, 0.729, 0.455);",
    "  vec3 viewDir = normalize(vec3(0.0, 0.86, 4.65) - vWorldPos);",
    "  float ndotv = clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);",
    "  float fresnel = pow(1.0 - max(0.20, ndotv), 2.75);",
    "  vec3 lightDir = normalize(vec3(0.42, 0.74, -0.52));",
    "  float rimLight = pow(clamp(dot(normalize(vNormal), lightDir), 0.0, 1.0), 1.9);",
    "  vec3 col = mix(cObsidian, cPlum, smoothstep(0.06, 0.36, vElev));",
    "  col = mix(col, cIndigo * 0.65, smoothstep(0.28, 0.58, vElev));",
    "  col = mix(col, cViolet * 0.78, smoothstep(0.48, 0.76, vElev));",
    "  col = mix(col, cMagenta * 0.82, smoothstep(0.64, 0.88, vElev));",
    "  // Luminous silk ridge crests (velvety Saffron glow in Donut palette)",
    "  float silkBand = smoothstep(0.35, 0.92, vElev) * (fresnel * 0.95 + vRidge * 0.60 + rimLight * 0.34);",
    "  vec3 silkTint = mix(cMagenta, cCoral, smoothstep(0.48, 0.82, vElev));",
    "  silkTint = mix(silkTint, cAmber, smoothstep(0.70, 0.96, vElev + fresnel * 0.22));",
    "  col += silkTint * silkBand * 0.88;",
    "  // Multi-depth glowing topographic contour ribbons (foreground, midground, horizon)",
    "  float cPhase = vElev * 20.0;",
    "  float dLine = abs(fract(cPhase - 0.5) - 0.5);",
    "  float lineMask = smoothstep(0.072, 0.010, dLine);",
    "  float lineVis = smoothstep(0.26, 0.82, vElev) * (0.24 + 0.64 * fresnel);",
    "  vec3 lineCol = mix(cViolet, cAmber, smoothstep(0.46, 0.90, vElev));",
    "  col += lineCol * lineMask * lineVis * 0.62;",
    "  float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);",
    "  float alpha = clamp(vDepthFade * sideFade * (0.36 + smoothstep(0.14, 0.86, vElev) * 0.62), 0.0, 0.96);",
    "  col = col / (1.0 + col * 0.42);\n  col = mix(cObsidian, col, alpha);",
    "  gl_FragColor = vec4(col, alpha);",
    "}"
  ].join("\n");

  /* ========================================================================
     LAYER B: 56,000 Structured Multi-Layer Terrain Particles
     Rides on the exact same heightfield: contour streams + ridge crests + embers
     ======================================================================== */
  const TERRAIN_PTS_VS = [
    "precision highp float;",
    "attribute vec4 aTData; // x: u[0..1], y: v[0..1], z: kind(0=stream,1=ridge,2=ember), w: seed",
    "attribute vec2 aTSize; // x: baseSize, y: hueBias",
    "uniform float uTime;",
    "uniform float uScroll;",
    "uniform vec2 uMouse;",
    "uniform float uAspect;",
    "uniform float uDpr;",
    "uniform float uIsMobile;",
    "varying float vKind;",
    "varying float vHue;",
    "varying float vAlpha;",
    "varying float vElev;",
    SHARED_HEIGHT_GLSL,
    "void main() {",
    "  float spanX = mix(13.6, 8.2, uIsMobile);",
    "  float u = aTData.x;",
    "  float v = aTData.y;",
    "  float kind = aTData.z;",
    "  float sd = aTData.w;",
    "  // Subtle longitudinal flow drift for valley streams and embers",
    "  float x = (u - 0.5) * spanX;",
    "  float z = mix(2.5, -8.4, v);",
    "  vec2 xz = vec2(x, z);",
    "  float h = terrainHeight(xz, uTime, uScroll);",
    "  float elevNorm = clamp((h + 1.25) / 2.05, 0.0, 1.0);",
    "  // Compute slope to concentrate brightness along ridge crests",
    "  float eps = 0.08;",
    "  float hx = terrainHeight(xz + vec2(eps, 0.0), uTime, uScroll);",
    "  float hz = terrainHeight(xz + vec2(0.0, eps), uTime, uScroll);",
    "  float slope = clamp(length(vec2(h - hx, h - hz)) / eps, 0.0, 1.4);",
    "  float yOffset = 0.015;",
    "  if (kind > 1.5) {",
    "    // Rising atmospheric embers floating softly above ridge crests",
    "    float rise = fract(sd + uTime * (0.045 + 0.03 * fract(sd * 7.13)));",
    "    yOffset = 0.04 + rise * (0.55 + 0.65 * elevNorm);",
    "    x += sin(uTime * 0.55 + sd * 18.0) * 0.10;",
    "  } else if (kind > 0.5) {",
    "    // Ridge crest sparkles hovering just above silk surface",
    "    yOffset = 0.022 + sin(uTime * 0.9 + sd * 12.0) * 0.012;",
    "  }",
    "  vec3 wp = vec3(x, h - mix(0.08, 0.24, uIsMobile) + yOffset, z);",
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
    "  float twinkle = 0.68 + 0.32 * sin(uTime * (1.2 + fract(sd * 5.3) * 1.6) + sd * 29.0);",
    "  // Keep left-bottom Hero headline zone softly dimmed so typography stays razor-crisp",
    "  float heroQuiet = mix(1.0, 0.68, (1.0 - smoothstep(0.0, 0.9, uScroll)) * smoothstep(0.05, -0.55, ndc.x) * smoothstep(0.15, -0.65, ndc.y));",
    "  float sideFade = smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.88, u);",
    "  float depthFade = smoothstep(13.2, 4.0, depth) * smoothstep(0.0, 0.12, v) * smoothstep(1.0, 0.82, v);",
    "  // Ridge particles shine brightly on peaks & slopes, fade softly in deep troughs",
    "  float kindAlpha = 1.0;",
    "  if (kind > 1.5) {",
    "    float rise = fract(sd + uTime * (0.045 + 0.03 * fract(sd * 7.13)));",
    "    kindAlpha = sin(rise * 3.14159) * smoothstep(0.28, 0.82, elevNorm) * 0.92;",
    "  } else if (kind > 0.5) {",
    "    kindAlpha = smoothstep(0.24, 0.78, elevNorm + slope * 0.25) * 0.82;",
    "  } else {",
    "    kindAlpha = (0.28 + 0.65 * smoothstep(0.18, 0.82, elevNorm)) * 0.62;",
    "  }",
    "  float ptSize = aTSize.x * persp * uDpr * mix(0.88, 1.15, elevNorm);",
    "  gl_PointSize = clamp(ptSize, 1.0 * uDpr, 10.5 * uDpr);",
    "  vKind = kind;",
    "  vHue = clamp(elevNorm * 0.78 + aTSize.y * 0.26, 0.0, 1.0);",
    "  vElev = elevNorm;",
    "  vAlpha = kindAlpha * sideFade * depthFade * twinkle * heroQuiet;",
    "}"
  ].join("\n");

  const TERRAIN_PTS_FS = [
    "precision highp float;",
    "varying float vKind;",
    "varying float vHue;",
    "varying float vAlpha;",
    "varying float vElev;",
    "void main() {",
    "  vec2 uv = gl_PointCoord * 2.0 - 1.0;",
    "  float r2 = dot(uv, uv);",
    "  if (r2 > 1.0) discard;",
    "  vec3 cIndigo  = vec3(0.420, 0.200, 0.850);",
    "  vec3 cViolet  = vec3(0.620, 0.420, 0.980);",
    "  vec3 cMagenta = vec3(0.880, 0.310, 0.940);",
    "  vec3 cCoral   = vec3(0.970, 0.480, 0.720);",
    "  vec3 cAmber   = vec3(0.996, 0.770, 0.490);",
    "  vec3 cIvory   = vec3(1.000, 0.972, 0.935);",
    "  vec3 col;",
    "  if (vHue < 0.30) col = mix(cIndigo, cViolet, vHue / 0.30);",
    "  else if (vHue < 0.58) col = mix(cViolet, cMagenta, (vHue - 0.30) / 0.28);",
    "  else if (vHue < 0.80) col = mix(cMagenta, cCoral, (vHue - 0.58) / 0.22);",
    "  else col = mix(cCoral, cAmber, (vHue - 0.80) / 0.20);",
    "  float core = exp(-r2 * (vKind > 1.5 ? 3.2 : 5.4));",
    "  float spec = exp(-r2 * 13.0) * (vKind > 0.5 ? 0.65 : 0.30);",
    "  col = mix(col, cIvory, clamp(spec * (0.4 + 0.6 * vElev), 0.0, 0.85));",
    "  float outA = clamp((core * 0.68 + spec * 0.36) * vAlpha * 0.72, 0.0, 0.88);",
    "  gl_FragColor = vec4(col * outA, outA);",
    "}"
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
    "    vec3 off1 = vec3(1.24, 0.62, -0.25);",
    "    vec3 off2 = vec3(1.08, 0.68, -0.15);",
    "    vec3 off3 = vec3(1.22, 0.62, -0.20);",
    "    vec3 off4 = vec3(-1.26, 0.60, -0.25);",
    "    vec3 off5 = vec3(0.0, 0.84, -0.18);",
    "    vec3 oA = i0 == 0 ? off0 : (i0 == 1 ? off1 : (i0 == 2 ? off2 : (i0 == 3 ? off3 : (i0 == 4 ? off4 : off5))));",
    "    vec3 oB = i1 == 0 ? off0 : (i1 == 1 ? off1 : (i1 == 2 ? off2 : (i1 == 3 ? off3 : (i1 == 4 ? off4 : off5))));",
    "    centerOffset = mix(oA, oB, tMorph);",
    "  } else {",
    "    centerOffset = vec3(0.0, 0.72, -0.45);",
    "    pos *= 0.70;",
    "  }",
    "  float isMandala = smoothstep(4.2, 4.9, s);\n  pos.xz = rot2(uTime * rotSpeed * (1.0 - isMandala)) * pos.xz;\n  pos.xy = rot2(uTime * 0.10 * isMandala) * pos.xy;\n  pos.yz = rot2(sin(uTime * 0.24) * 0.05) * pos.yz;",
    "  pos.y += sin(uTime * 0.85 + aMeta.z * 6.2831) * 0.022;",
    "  vec3 worldPos = pos + centerOffset;",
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
    "  float twinkle = 0.74 + 0.26 * sin(uTime * (1.35 + aMeta.z * 1.4) + aMeta.z * 19.3);",
    "  float heroDim = mix(1.0, 0.68, isHero);",
    "  float ptSize = aMeta.y * perspScale * uDpr * mix(0.92, 1.12, twinkle);",
    "  gl_PointSize = clamp(ptSize, 1.1 * uDpr, 15.0 * uDpr);",
    "  vTier = aMeta.x;",
    "  vHue = aMeta.w;",
    "  vDepthSoft = clamp(abs(depth - 4.7) * 0.35, 0.0, 1.0);",
    "  vAlpha = heroDim * smoothstep(10.0, 2.2, depth) * mix(0.60, 1.0, twinkle);",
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
    "  else baseCol = mix(cCoral, cAmber, (vHue - 0.72) / 0.28);",
    "  float intensity = 0.0;",
    "  vec3 finalCol = baseCol;",
    "  if (vTier < 0.5) {",
    "    float core = exp(-r2 * 5.2);",
    "    intensity = core * 0.80;",
    "    finalCol = mix(baseCol, cIvory, core * 0.58);",
    "  } else if (vTier < 1.5) {",
    "    float halo = exp(-r2 * 3.4) * 0.60;",
    "    float hotCore = exp(-r2 * 14.0) * 1.08;",
    "    intensity = halo + hotCore;",
    "    finalCol = mix(baseCol, cIvory, clamp(hotCore * 0.86, 0.0, 1.0));",
    "  } else {",
    "    float softDisk = smoothstep(1.0, 0.28 + vDepthSoft * 0.22, r);",
    "    float gauss = exp(-r2 * (2.2 - vDepthSoft * 0.5));",
    "    float rim = smoothstep(0.55, 0.82, r) * smoothstep(1.0, 0.82, r) * 0.24;",
    "    intensity = (softDisk * 0.40 + gauss * 0.44 + rim) * 0.78;",
    "    finalCol = mix(baseCol, cIvory, gauss * 0.44);",
    "  }",
    "  float outA = clamp(intensity * vAlpha * 0.42, 0.0, 0.85);",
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
    // 56,000 structured multi-layer terrain particles
    // - 20,000 structured longitudinal/latitudinal contour streams
    // - 28,000 dense luminous ridge-crest micro-particles
    // - 8,000 rising warm-bokeh embers drifting above the ridges
    const COUNT = 56000;
    const tData = new Float32Array(COUNT * 4);
    const tSize = new Float32Array(COUNT * 2);

    for (let i = 0; i < COUNT; i++) {
      const i4 = i * 4, i2 = i * 2;
      let u, v, kind, sz;
      if (i < 20000) {
        // Structured contour ribbon rows across foreground -> midground -> horizon
        const row = i % 96;
        const col = Math.floor(i / 96);
        u = (col + rand() * 0.85) / (20000 / 96);
        v = (row / 95) + (rand() - 0.5) * 0.0045;
        kind = 0.0;
        sz = 1.2 + rand() * 1.1;
      } else if (i < 48000) {
        // Dense luminous ridge-crest particle tapestry
        u = rand();
        v = Math.pow(rand(), 0.82); // slightly richer density toward foreground/midground
        kind = 1.0;
        sz = rand() < 0.82 ? (1.3 + rand() * 1.4) : (2.8 + rand() * 1.8);
      } else {
        // Rising warm bokeh embers
        u = rand();
        v = Math.pow(rand(), 0.9);
        kind = 2.0;
        sz = rand() < 0.65 ? (2.6 + rand() * 2.4) : (5.2 + rand() * 4.0);
      }
      tData[i4]     = Math.max(0.0, Math.min(1.0, u));
      tData[i4 + 1] = Math.max(0.0, Math.min(1.0, v));
      tData[i4 + 2] = kind;
      tData[i4 + 3] = rand();
      tSize[i2]     = sz;
      tSize[i2 + 1] = rand();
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
    const COUNT = 28000;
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
      let tier = 0.0, baseSize = 1.2 + rand() * 1.0;
      if (tierRoll > 0.95) { tier = 2.0; baseSize = 6.5 + rand() * 5.2; }
      else if (tierRoll > 0.75) { tier = 1.0; baseSize = 3.0 + rand() * 2.0; }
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

      // 01 HOW: Sweeping luminous ribbon connecting 3 orbital crystal nodes
      {
        if (u < 0.52) {
          const nIdx = Math.floor((u / 0.52) * 3) % 3;
          const [cx, cy, cz] = nodes1[nIdx];
          const rShell = rand() < 0.7 ? (0.24 + gaussian() * 0.03) : (rand() * 0.22);
          const theta = rand() * Math.PI * 2, phi = Math.acos(2 * rand() - 1);
          const sx = Math.sin(phi) * Math.cos(theta), sy = Math.cos(phi), sz = Math.sin(phi) * Math.sin(theta);
          const pinch = 1.0 / (0.65 + 0.35 * (Math.abs(sx) + Math.abs(sy) + Math.abs(sz)));
          pos1[i3] = cx + sx * rShell * pinch; pos1[i3 + 1] = cy + sy * rShell * pinch; pos1[i3 + 2] = cz + sz * rShell * pinch;
        } else if (u < 0.90) {
          const t = (u - 0.52) / 0.38;
          const x = -1.15 + t * 2.30, y = -0.58 + t * 1.18 + Math.sin(t * Math.PI * 2.0) * 0.16, z = Math.cos(t * Math.PI * 1.5) * 0.34;
          const spread = (0.04 + 0.06 * Math.sin(t * Math.PI)) * (rand() < 0.8 ? 1.0 : 2.2);
          const ang = rand() * Math.PI * 2;
          pos1[i3] = x + Math.cos(ang) * spread * 0.5; pos1[i3 + 1] = y + Math.sin(ang) * spread; pos1[i3 + 2] = z + gaussian() * 0.06;
        } else {
          const ang = rand() * Math.PI * 2, r = 1.05 + rand() * 0.95;
          pos1[i3] = Math.cos(ang) * r; pos1[i3 + 1] = (rand() - 0.5) * 1.3; pos1[i3 + 2] = Math.sin(ang) * r * 0.65;
        }
      }

      // 02 TRY: Tilted 3D Concentric Donut Torus Ring (Saffron-02)
      {
        const tiltX = 0.64, tiltZ = -0.10;
        let x = 0, y = 0, z = 0;
        if (u < 0.18) {
          const a = rand() * Math.PI * 2, r = 0.68 + gaussian() * 0.018;
          x = Math.cos(a) * r; z = Math.sin(a) * r; y = gaussian() * 0.024;
        } else if (u < 0.80) {
          const a = rand() * Math.PI * 2, b = rand() * Math.PI * 2;
          const R = 1.02 + gaussian() * 0.06, tube = 0.14 + Math.pow(rand(), 0.7) * 0.17;
          const rr = R + Math.cos(b) * tube;
          x = Math.cos(a) * rr; z = Math.sin(a) * rr; y = Math.sin(b) * tube * 0.52;
        } else if (u < 0.94) {
          const seg = Math.floor(rand() * 16), a = (seg / 16) * Math.PI * 2 + (rand() - 0.5) * 0.20;
          const r = 1.38 + gaussian() * 0.02;
          x = Math.cos(a) * r; z = Math.sin(a) * r; y = gaussian() * 0.022;
        } else {
          const a = rand() * Math.PI * 2, r = 0.4 + rand() * 1.9;
          x = Math.cos(a) * r; z = Math.sin(a) * r; y = (rand() - 0.5) * 1.1;
        }
        const y1 = y * Math.cos(tiltX) - z * Math.sin(tiltX);
        const z1 = y * Math.sin(tiltX) + z * Math.cos(tiltX);
        pos2[i3] = x * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
        pos2[i3 + 1] = x * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);
        pos2[i3 + 2] = z1;
      }

      // 03 RULES: Faceted 3D Diamond / Gem Crystal (Saffron-04)
      {
        const facets = 8, crownY = 0.72, girdleY = 0.34, culetY = -0.96, tableR = 0.62, girdleR = 1.06;
        let x = 0, y = 0, z = 0;
        const part = rand(), sector = Math.floor(rand() * facets);
        const a0 = (sector / facets) * Math.PI * 2, a1 = ((sector + 1) / facets) * Math.PI * 2;
        if (part < 0.28) {
          const edgeType = rand(), t = rand();
          if (edgeType < 0.25) { const a = mixAngle(a0, a1, t); x = Math.cos(a) * tableR; z = Math.sin(a) * tableR; y = crownY; }
          else if (edgeType < 0.52) { const a = mixAngle(a0, a1, t); x = Math.cos(a) * girdleR; z = Math.sin(a) * girdleR; y = girdleY; }
          else if (edgeType < 0.74) { const r = tableR + (girdleR - tableR) * t; x = Math.cos(a0) * r; z = Math.sin(a0) * r; y = crownY + (girdleY - crownY) * t; }
          else { const r = girdleR * (1.0 - t); x = Math.cos(a0) * r; z = Math.sin(a0) * r; y = girdleY + (culetY - girdleY) * t; }
          x += gaussian() * 0.018; y += gaussian() * 0.018; z += gaussian() * 0.018;
        } else if (part < 0.54) {
          const t = rand(), sMix = rand(), r = tableR + (girdleR - tableR) * t;
          x = Math.cos(a0) * r + (Math.cos(a1) - Math.cos(a0)) * r * sMix + gaussian() * 0.025;
          z = Math.sin(a0) * r + (Math.sin(a1) - Math.sin(a0)) * r * sMix + gaussian() * 0.025;
          y = crownY + (girdleY - crownY) * t + gaussian() * 0.02;
        } else if (part < 0.92) {
          const t = Math.pow(rand(), 0.72), sMix = rand(), r = girdleR * (1.0 - t);
          x = Math.cos(a0) * r + (Math.cos(a1) - Math.cos(a0)) * r * sMix + gaussian() * 0.028;
          z = Math.sin(a0) * r + (Math.sin(a1) - Math.sin(a0)) * r * sMix + gaussian() * 0.028;
          y = girdleY + (culetY - girdleY) * t + gaussian() * 0.02;
        } else {
          const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * tableR;
          x = Math.cos(a) * r; z = Math.sin(a) * r; y = crownY + gaussian() * 0.03;
        }
        pos3[i3] = x; pos3[i3 + 1] = y; pos3[i3 + 2] = z;
      }

      // 04 FAQ: Luminous Orbital Astrolabe / Constellation Sphere (Left)
      {
        const part = rand();
        let x = 0, y = 0, z = 0;
        if (part < 0.36) {
          const ringIdx = Math.floor(rand() * 3), a = rand() * Math.PI * 2, R = 1.06 + gaussian() * 0.022;
          const rx = Math.cos(a) * R, ry = Math.sin(a) * R, rz = gaussian() * 0.025;
          if (ringIdx === 0) { x = rx; y = ry; z = rz; }
          else if (ringIdx === 1) { x = rx * 0.5 - rz * 0.866; y = ry; z = rx * 0.866 + rz * 0.5; }
          else { x = rx; y = rz * 0.866 - ry * 0.42; z = ry * 0.90 + rz * 0.35; }
        } else if (part < 0.78) {
          const theta = rand() * Math.PI * 2, phi = Math.acos(2 * rand() - 1), R = 0.66 + gaussian() * 0.06;
          x = R * Math.sin(phi) * Math.cos(theta); y = R * Math.cos(phi); z = R * Math.sin(phi) * Math.sin(theta);
        } else {
          const theta = rand() * Math.PI * 2, phi = Math.acos(2 * rand() - 1);
          const R = rand() < 0.5 ? (rand() * 0.28) : (1.18 + rand() * 0.42);
          x = R * Math.sin(phi) * Math.cos(theta); y = R * Math.cos(phi); z = R * Math.sin(phi) * Math.sin(theta);
        }
        pos4[i3] = x; pos4[i3 + 1] = y; pos4[i3 + 2] = z;
      }

      // 05 CLOSING CTA: 6-Petal Luminous Radial Mandala Bloom + Outer Ring (Saffron-05)
      {
        const part = rand();
        let x = 0, y = 0, z = 0;
        if (part < 0.24) {
          const a = rand() * Math.PI * 2, r = 1.38 + gaussian() * 0.025;
          x = Math.cos(a) * r; y = Math.sin(a) * r; z = gaussian() * 0.06;
        } else if (part < 0.82) {
          const a = rand() * Math.PI * 2;
          const env = 0.42 + 0.66 * Math.pow(Math.max(0, Math.cos(3.0 * a)), 1.6);
          const r = Math.pow(rand(), 0.68) * env * 1.12;
          x = Math.cos(a) * r + gaussian() * 0.024; y = Math.sin(a) * r + gaussian() * 0.024;
          z = (0.28 - r * 0.24) * Math.cos(3.0 * a) + gaussian() * 0.08;
        } else {
          const a = rand() * Math.PI * 2, r = Math.pow(rand(), 1.6) * 0.46;
          x = Math.cos(a) * r; y = Math.sin(a) * r; z = gaussian() * 0.14;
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
      uIsMobile: gl.getUniformLocation(terrainProg, "uIsMobile")
    };
    const tpLoc = {
      aTData: gl.getAttribLocation(terrainPtsProg, "aTData"),
      aTSize: gl.getAttribLocation(terrainPtsProg, "aTSize"),
      uTime: gl.getUniformLocation(terrainPtsProg, "uTime"),
      uScroll: gl.getUniformLocation(terrainPtsProg, "uScroll"),
      uMouse: gl.getUniformLocation(terrainPtsProg, "uMouse"),
      uAspect: gl.getUniformLocation(terrainPtsProg, "uAspect"),
      uDpr: gl.getUniformLocation(terrainPtsProg, "uDpr"),
      uIsMobile: gl.getUniformLocation(terrainPtsProg, "uIsMobile")
    };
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
      uIsMobile: gl.getUniformLocation(particleProg, "uIsMobile")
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
    let lastTs = performance.now();

    function bindAttr(buf, loc, size) {
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }

    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (!reduceMotion) state.time += dt;
      state.currentScroll += (state.targetScroll - state.currentScroll) * Math.min(1, dt * 6.5);
      state.mouseX += (state.targetMouseX - state.mouseX) * Math.min(1, dt * 4.5);
      state.mouseY += (state.targetMouseY - state.mouseY) * Math.min(1, dt * 4.5);

      const aspect = Math.max(0.4, state.width / Math.max(1, state.height));
      const isMobile = state.width < 820 ? 1.0 : 0.0;

      gl.clearColor(0.020, 0.008, 0.043, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);

      // PASS 1: Continuous Silky Volumetric Wave Mesh + Contour Ribbons
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(terrainProg);
      gl.uniform1f(tLoc.uTime, state.time);
      gl.uniform1f(tLoc.uScroll, state.currentScroll);
      gl.uniform2f(tLoc.uMouse, state.mouseX, state.mouseY);
      gl.uniform1f(tLoc.uAspect, aspect);
      gl.uniform1f(tLoc.uIsMobile, isMobile);
      bindAttr(terrainGeo.vbo, tLoc.aGrid, 2);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, terrainGeo.ibo);
      gl.drawElements(gl.TRIANGLES, terrainGeo.indexCount, gl.UNSIGNED_SHORT, 0);

      // PASS 2: 56,000 Structured Terrain Particles (Additive Luminous Shimmer)
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(terrainPtsProg);
      gl.uniform1f(tpLoc.uTime, state.time);
      gl.uniform1f(tpLoc.uScroll, state.currentScroll);
      gl.uniform2f(tpLoc.uMouse, state.mouseX, state.mouseY);
      gl.uniform1f(tpLoc.uAspect, aspect);
      gl.uniform1f(tpLoc.uDpr, state.dpr);
      gl.uniform1f(tpLoc.uIsMobile, isMobile);
      bindAttr(terrainPtsGeo.bData, tpLoc.aTData, 4);
      bindAttr(terrainPtsGeo.bSize, tpLoc.aTSize, 2);
      gl.drawArrays(gl.POINTS, 0, terrainPtsGeo.count);

      // PASS 3: 28,000 True-Bokeh 3D Floating Sculptures
      gl.useProgram(particleProg);
      gl.uniform1f(pLoc.uTime, state.time);
      gl.uniform1f(pLoc.uScroll, state.currentScroll);
      gl.uniform2f(pLoc.uMouse, state.mouseX, state.mouseY);
      gl.uniform1f(pLoc.uAspect, aspect);
      gl.uniform1f(pLoc.uDpr, state.dpr);
      gl.uniform1f(pLoc.uIsMobile, isMobile);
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
