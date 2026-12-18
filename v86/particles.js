/* ==========================================================================
   v86c Two-Layer 3D Multi-Chromatic Particle World (92,000 Fine Particles)
   Inspired by Saffron's rich panoramic topographic ridges + floating 3D
   sculptures, rendered in Donut's luminous aurora palette:
     Obsidian-Plum (#070310) -> Royal Indigo (#3b1278) -> Electric Violet (#7c3aed)
     -> Magenta-Orchid (#c026d3 / #e879f9) -> Coral-Rose (#fb7185)
     -> Luminous Amber-Peach Gold Crests (#fb923c / #fde68a)

   Layer A (70,000 particles): Vast Multi-Ridge Panoramic Topographic Terrain
     - Multiple overlapping undulating mountain ranges, deep valleys, ridged
       FBM folds, foreground radiating slope striations, and glowing horizon
       ridge-crest contour ribbons across the lower 55-65% of the viewport.
   Layer B (22,000 particles): Morphing Hero 3D Particle Sculpture per section
     00 Hero  — High-altitude aurora stardust & sweeping sky wisps
     01 How   — Rising swirling particle wave / blooming vortex (right)
     02 Try   — Floating 3D Concentric Particle Torus / Donut Ring (right)
     03 Rules — Floating 3D Winged Constellation Sculpture (right)
     04 FAQ   — Floating 3D Faceted Diamond / Gem Crystal (upper-left)
     05 CTA   — Floating 3D 6-Petal Mandala Orb + Crisp Outer Ring (center)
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
    mouseActive: 0,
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
    state.mouseActive = 1.0;
  }, { passive: true });

  window.addEventListener("pointerleave", () => {
    state.mouseActive = 0.0;
  }, { passive: true });

  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true
  }) || canvas.getContext("experimental-webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true
  });

  if (gl) {
    initWebGL(gl);
  } else {
    initCanvas2DFallback();
  }

  function initWebGL(gl) {
    state.mode = "webgl";

    const vertSrc = `
      precision highp float;

      attribute vec2 aUv;
      attribute vec4 aRand;
      attribute float aLayer; // 0.0 = terrain, 1.0 = ridge contour ribbons, 2.0 = floating sculpture

      uniform float uTime;
      uniform float uScroll;
      uniform vec2 uMouse;
      uniform float uMouseActive;
      uniform vec2 uResolution;
      uniform float uDpr;

      varying float vElev;
      varying float vCrest;
      varying float vDepth;
      varying float vWarmth;
      varying float vSparkle;
      varying float vLayer;
      varying float vMouseGlow;
      varying float vAlpha;

      const float PI = 3.14159265359;
      const float TAU = 6.28318530718;

      // Fast smooth 2D value noise for organic FBM mountain topography
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      // Ridged multifractal FBM: creates crisp mountain spines & layered valleys
      float ridgedFbm(vec2 p) {
        float val = 0.0;
        float amp = 0.52;
        float freq = 1.0;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          float n = noise2(p * freq);
          float r = 1.0 - abs(n * 2.0 - 1.0);
          r = r * r;
          val += r * amp;
          p = rot * p + vec2(1.7, 9.2);
          freq *= 2.05;
          amp *= 0.48;
        }
        return val;
      }

      // Evaluate panoramic multi-ridge mountain elevation at world (wx, wz)
      float terrainHeight(float wx, float wz, float t, float scroll) {
        // Gentle living drift across the landscape
        float driftX = t * 0.055 + scroll * 0.35;
        float driftZ = t * 0.032 - scroll * 0.18;

        // Broad sweeping panoramic mountain ranges (left, center, right peaks)
        float macro =
          sin(wx * 0.78 + wz * 0.55 + driftX * 0.7) * 0.24 +
          cos(wx * 0.42 - wz * 0.88 - driftZ * 0.6) * 0.20 +
          sin(wx * 1.45 - wz * 0.35 + 1.1) * 0.11;

        // Ridged FBM mountain folds & secondary peaks
        float r1 = ridgedFbm(vec2(wx * 0.52 + driftX * 0.35, wz * 0.62 + driftZ * 0.35));
        float r2 = ridgedFbm(vec2(wx * 1.15 - driftX * 0.25 + 4.3, wz * 1.05 + 2.1));

        // Terraced contour undulation along depth
        float ridgeWaves =
          pow(0.5 + 0.5 * sin(wz * 2.6 + sin(wx * 0.85 + driftX * 0.4) * 1.35 + t * 0.14), 2.2) * 0.24 +
          pow(0.5 + 0.5 * sin(wz * 5.2 - wx * 0.95 + t * 0.18), 3.0) * 0.08;

        // Foreground radiating slope striations (like Saffron's sweeping hill lines)
        float striations = sin(wx * 11.0 + sin(wz * 1.9) * 3.1 + t * 0.18) * 0.026 * (1.0 - smoothstep(-0.4, 2.3, wz));

        // Center valley dip on sections 02-05 so floating sculptures sit in an amphitheater
        float amphi = smoothstep(0.5, 2.0, scroll) * 0.14 * exp(-wx * wx * 0.32) * exp(-(wz - 1.0) * (wz - 1.0) * 0.38);

        return macro * 1.15 + r1 * 0.72 + r2 * 0.28 + ridgeWaves * 1.18 + striations - amphi;
      }

      // ---- Layer B Sculpture Target Generators (6 distinct states) ----

      // 00 Hero: High-altitude aurora stardust & sweeping sky wisps above the mountain range
      vec3 scHero(vec2 uv, vec4 r, float t) {
        float x = (r.x - 0.5) * 4.8;
        float z = r.z * 2.6 - 0.4;
        float wisp = sin(x * 1.1 + t * 0.18 + r.w * TAU) * 0.24 + cos(z * 1.4 - t * 0.12) * 0.15;
        float y = 0.25 + r.y * 1.55 + wisp * (0.4 + 0.6 * r.w);
        return vec3(x, y, z);
      }

      // 01 How: Rising swirling particle wave / blooming vortex cloud (right side on desktop)
      vec3 scHow(vec2 uv, vec4 r, float t, float isMobile) {
        float u = uv.x;
        float v = uv.y;
        float ang = u * TAU * 2.4 + t * 0.26 + v * 2.8;
        float rad = 0.18 + pow(v, 0.78) * 0.76 + sin(ang * 3.0 - t * 0.5) * 0.06;
        float x = cos(ang) * rad;
        float y = (v - 0.45) * 0.92 + sin(u * TAU * 2.0 + t * 0.35) * 0.12;
        float z = sin(ang) * rad * 0.72;
        // Organic dispersion
        x += (r.x - 0.5) * 0.12;
        y += (r.y - 0.5) * 0.12;
        z += (r.z - 0.5) * 0.12;
        float cx = isMobile > 0.5 ? 0.0 : 0.88;
        float cy = isMobile > 0.5 ? 0.58 : 0.28;
        return vec3(x + cx, y + cy, z + 0.15);
      }

      // 02 Try: Floating 3D Concentric Particle Torus / Donut Ring (Saffron-02)
      vec3 scTry(vec2 uv, vec4 r, float t, float isMobile) {
        float ringSelect = r.w;
        float theta = uv.x * TAU + t * 0.22;
        float phi = uv.y * TAU;
        float R;
        float tube;
        if (ringSelect < 0.28) {
          R = 0.44;
          tube = 0.022 + r.x * 0.018;
        } else if (ringSelect < 0.80) {
          R = 0.66 + (r.z - 0.5) * 0.16;
          tube = 0.044 + r.x * 0.032;
        } else {
          float seg = floor(uv.x * 16.0);
          float frac = fract(uv.x * 16.0) * 0.62;
          theta = ((seg + frac) / 16.0) * TAU + t * 0.18;
          R = 0.92;
          tube = 0.020 + r.x * 0.016;
        }

        float ct = cos(theta);
        float st = sin(theta);
        float cp = cos(phi);
        float sp = sin(phi);

        float px = (R + tube * cp) * ct;
        float py = tube * sp * 0.68;
        float pz = (R + tube * cp) * st;

        // Flatter 3D perspective (~23 deg pitch down) so concentric rings read unmistakably!
        float tilt = 0.40 + sin(t * 0.35) * 0.04;
        float roll = -0.06 + 0.05 * cos(t * 0.28);
        float y1 = py * cos(tilt) - pz * sin(tilt);
        float z1 = py * sin(tilt) + pz * cos(tilt);
        float x2 = px * cos(roll) - y1 * sin(roll);
        float y2 = px * sin(roll) + y1 * cos(roll);

        float scale = isMobile > 0.5 ? 0.84 : 1.04;
        float cx = isMobile > 0.5 ? 0.0 : 0.86;
        float cy = isMobile > 0.5 ? 0.58 : 0.30;
        return vec3(x2 * scale + cx, y2 * scale + cy, z1 * scale + 0.15);
      }

      // 03 Rules: Floating 3D Winged / Symmetric Constellation Sculpture (Saffron-03)
      vec3 scRules(vec2 uv, vec4 r, float t, float isMobile) {
        float side = r.x < 0.5 ? -1.0 : 1.0;
        float px, py, pz;
        if (r.w < 0.16) {
          float coreA = uv.x * TAU;
          float coreR = pow(uv.y, 0.7) * 0.085;
          px = cos(coreA) * coreR * 0.55;
          py = (r.z - 0.52) * 0.56;
          pz = sin(coreA) * coreR;
        } else if (r.w < 0.68) {
          float u = uv.x;
          float rad = mix(0.28, 1.0, pow(uv.y, 0.48));
          float ang = mix(0.18, 1.48, u);
          float lobe = sin(u * PI);
          float wx = (0.14 + sin(ang) * 0.68 * (0.55 + 0.45 * lobe)) * rad;
          float wy = (0.04 + cos(ang - 0.42) * 0.62 * (0.5 + 0.5 * lobe)) * rad;
          px = side * wx;
          py = wy;
          pz = wx * (0.28 + 0.18 * sin(t * 0.95));
        } else {
          float u = uv.x;
          float rad = mix(0.25, 1.0, pow(uv.y, 0.48));
          float lobe = sin(u * PI);
          float wx = (0.08 + u * 0.44 * (0.45 + 0.55 * lobe)) * rad;
          float wy = -(0.06 + (0.22 + (1.0 - u) * 0.46) * (0.5 + 0.5 * lobe)) * rad;
          px = side * wx;
          py = wy;
          pz = wx * (0.22 + 0.14 * sin(t * 0.95));
        }

        px += (r.y - 0.5) * 0.032;
        py += (r.z - 0.5) * 0.032;

        float yaw = sin(t * 0.30) * 0.22 - 0.14;
        float rx = px * cos(yaw) - pz * sin(yaw);
        float rz = px * sin(yaw) + pz * cos(yaw);

        float scale = isMobile > 0.5 ? 0.85 : 1.05;
        float cx = isMobile > 0.5 ? 0.0 : 0.92;
        float cy = isMobile > 0.5 ? 0.58 : 0.30;
        return vec3(rx * scale + cx, py * scale + cy, rz * scale + 0.15);
      }

      // 04 FAQ: Floating 3D Faceted Diamond / Gem Crystal (Saffron-04)
      vec3 scFaq(vec2 uv, vec4 r, float t, float isMobile) {
        // Brilliant-cut diamond: octagonal crown (top), girdle (widest), pointed culet (bottom)
        float h = uv.y; // 0 = bottom tip, 0.66 = girdle, 1.0 = flat crown table
        float facets = 8.0;
        float seg = floor(uv.x * facets);
        float frac = fract(uv.x * facets);

        // Strong snap toward facet ridges & horizontal girdle/table rims for unmistakable gem silhouette
        float edgeBias = mix(frac, step(0.5, frac), step(0.52, r.w) * 0.92);
        float a0 = (seg / facets) * TAU;
        float a1 = ((seg + 1.0) / facets) * TAU;

        float radius;
        float py;
        if (r.w > 0.86) {
          radius = 0.70;
          py = 0.18;
        } else if (r.w > 0.76) {
          radius = 0.44;
          py = 0.44;
        } else if (h < 0.68) {
          float k = h / 0.68;
          radius = k * 0.70;
          py = mix(-0.64, 0.18, k);
        } else {
          float k = (h - 0.68) / 0.32;
          radius = mix(0.70, 0.44, k);
          py = mix(0.18, 0.44, k);
        }

        float shell = r.w < 0.24 ? (0.45 + 0.55 * pow(r.z, 0.5)) : 1.0;
        vec2 p0 = vec2(cos(a0), sin(a0)) * radius * shell;
        vec2 p1 = vec2(cos(a1), sin(a1)) * radius * shell;
        vec2 xz = mix(p0, p1, edgeBias);

        float yaw = t * 0.22;
        float tilt = 0.14;
        float rx = xz.x * cos(yaw) - xz.y * sin(yaw);
        float rz = xz.x * sin(yaw) + xz.y * cos(yaw);
        float ry = py * cos(tilt) - rz * sin(tilt);
        float rz2 = py * sin(tilt) + rz * cos(tilt);

        rx += (r.x - 0.5) * 0.018;
        ry += (r.y - 0.5) * 0.018;

        float scale = isMobile > 0.5 ? 0.72 : 0.72;
        float cx = isMobile > 0.5 ? 0.0 : -0.96;
        float cy = isMobile > 0.5 ? 0.60 : 0.52;
        return vec3(rx * scale + cx, ry * scale + cy, rz2 * scale + 0.20);
      }

      // 05 CTA: Floating 3D 6-Petal Radial Bloom Mandala Orb + Crisp Outer Ring (Saffron-05)
      vec3 scCta(vec2 uv, vec4 r, float t, float isMobile) {
        float px, py, pz;
        if (r.w > 0.74) {
          // Crisp outer particle ring enclosing the mandala
          float ang = uv.x * TAU + t * 0.12;
          float rad = 0.88 + (r.x - 0.5) * 0.045;
          px = cos(ang) * rad;
          py = sin(ang) * rad;
          pz = (r.z - 0.5) * 0.10;
        } else {
          // 6-petal radial lotus/mandala bloom with luminous core
          float ang = uv.x * TAU - t * 0.14;
          float petal = 0.5 + 0.5 * cos(ang * 6.0);
          float maxR = 0.26 + pow(petal, 1.35) * 0.52;
          float rad = pow(uv.y, 0.55) * maxR;
          px = cos(ang) * rad;
          py = sin(ang) * rad;
          // 3D volumetric dome depth
          pz = cos(rad * 2.2) * 0.22 * (r.z - 0.5) * 2.0 + sin(ang * 6.0) * 0.05;
        }

        // Subtle 3D breathing tilt
        float yaw = sin(t * 0.22) * 0.22;
        float rx = px * cos(yaw) - pz * sin(yaw);
        float rz = px * sin(yaw) + pz * cos(yaw);

        float scale = isMobile > 0.5 ? 0.76 : 0.82;
        float cy = isMobile > 0.5 ? 0.48 : 0.34;
        return vec3(rx * scale, py * scale + cy, rz * scale + 0.10);
      }

      void main() {
        float aspect = uResolution.x / max(1.0, uResolution.y);
        float isMobile = step(aspect, 0.88);
        vLayer = aLayer;

        vec3 worldPos;
        float crestFactor = 0.0;
        float warmth = 0.0;
        float alphaMul = 1.0;

        if (aLayer < 1.5) {
          // ===== LAYER A: Vast Multi-Ridge Panoramic Terrain + Glowing Contour Ribbons =====
          float isRibbon = step(0.5, aLayer);

          // Wide edge-to-edge X span and deep receding Z horizon
          float xSpan = isMobile > 0.5 ? 3.4 : 5.4;
          float wx = (aUv.x - 0.5) * xSpan + (aRand.x - 0.5) * 0.025;
          float wz;
          if (isRibbon > 0.5) {
            // 4 crisp overlapping glowing ridge contour lines at distinct Z depths
            float ridgeIdx = floor(aUv.y * 4.0);
            float baseZ = 0.15 + ridgeIdx * 0.72;
            wz = baseZ + sin(wx * 0.65 + ridgeIdx * 1.9 + uTime * 0.12) * 0.22 + (aRand.y - 0.5) * 0.04;
          } else {
            // Deep continuous 3D topographic surface sweeping from foreground bottom to far horizon
            wz = mix(-0.92, 3.25, pow(aUv.y, 1.12)) + (aRand.y - 0.5) * 0.022;
          }

          float h = terrainHeight(wx, wz, uTime, uScroll);
          // Finite-difference slope for ridge-crest highlight detection
          float hx = terrainHeight(wx + 0.09, wz, uTime, uScroll);
          float hz = terrainHeight(wx, wz + 0.09, uTime, uScroll);
          float slope = length(vec2(hx - h, hz - h)) / 0.09;

          // Position terrain across the lower 55-65% of the viewport
          // Slight camera vertical shift on scroll for living parallax
          float baseFloor = mix(-0.84, -0.98, smoothstep(0.0, 2.0, uScroll));
          float wy = baseFloor + h * 0.78 + wz * 0.16;

          if (isRibbon > 0.5) {
            wy += 0.025 + (aRand.z - 0.5) * 0.015;
            crestFactor = 0.92;
          } else {
            // Brighten ridge crests & steeper grazing slopes
            crestFactor = clamp(smoothstep(0.32, 0.92, h) * 0.72 + smoothstep(0.25, 0.85, slope) * 0.45, 0.0, 1.0);
          }

          // Foreground sweeping brightness & far horizon atmospheric fade
          float nearFade = smoothstep(-0.98, -0.45, wz);
          float farFade = 1.0 - smoothstep(2.25, 3.25, wz);
          alphaMul = nearFade * farFade * (isRibbon > 0.5 ? 1.15 : 0.88);

          // Multi-chromatic warmth gradient:
          // Left/valleys = deep royal indigo-violet -> mid = electric violet & magenta-orchid
          // Crests & right-sweeping highlights = coral-rose & warm amber-peach gold
          warmth = clamp(
            crestFactor * 0.68 +
            0.22 * sin(wx * 0.55 - wz * 0.4 + uTime * 0.12) +
            0.16 * smoothstep(-1.4, 1.8, wx) +
            (isRibbon > 0.5 ? 0.25 : 0.0),
            0.0,
            1.0
          );

          worldPos = vec3(wx, wy, wz);
          vElev = clamp(h * 0.85, 0.0, 1.0);
        } else {
          // ===== LAYER B: Morphing Hero 3D Particle Sculpture =====
          float s = clamp(uScroll, 0.0, 5.0);
          float idx = floor(s);
          float f = smoothstep(0.0, 1.0, fract(s));

          vec3 p0 = scHero(aUv, aRand, uTime);
          vec3 p1 = scHow(aUv, aRand, uTime, isMobile);
          vec3 p2 = scTry(aUv, aRand, uTime, isMobile);
          vec3 p3 = scRules(aUv, aRand, uTime, isMobile);
          vec3 p4 = scFaq(aUv, aRand, uTime, isMobile);
          vec3 p5 = scCta(aUv, aRand, uTime, isMobile);

          vec3 posA = p0;
          vec3 posB = p1;
          if (idx < 0.5) {
            posA = p0; posB = p1;
          } else if (idx < 1.5) {
            posA = p1; posB = p2;
          } else if (idx < 2.5) {
            posA = p2; posB = p3;
          } else if (idx < 3.5) {
            posA = p3; posB = p4;
          } else if (idx < 4.5) {
            posA = p4; posB = p5;
          } else {
            posA = p5; posB = p5;
          }

          // Graceful spiral dispersion during scroll transitions
          float burst = sin(f * PI);
          float swirlA = burst * 1.15 * (aRand.w - 0.5);
          vec3 blended = mix(posA, posB, f);
          float ca = cos(swirlA);
          float sa = sin(swirlA);
          blended.xz = mat2(ca, -sa, sa, ca) * blended.xz;
          blended.y += burst * (aRand.y - 0.5) * 0.28;

          worldPos = blended;
          // Hero stardust is gentler & airy; sculptures 01-05 are crisp & luminous
          float heroMix = 1.0 - smoothstep(0.0, 0.85, s);
          alphaMul = mix(1.05, 0.58, heroMix);
          crestFactor = mix(0.62 + 0.38 * aRand.w, 0.45, heroMix);
          warmth = clamp(
            0.38 + 0.52 * aRand.w + 0.18 * sin(worldPos.x * 2.2 + worldPos.y * 1.8 - uTime * 0.4),
            0.0,
            1.0
          );
          vElev = clamp(0.55 + worldPos.y * 0.45, 0.0, 1.0);
        }

        // Subtle interactive mouse repulsion & luminous wake
        float camDist = 2.65;
        float perspZ = worldPos.z + camDist;
        float invZ = 1.85 / max(0.65, perspZ);
        vec2 proj = vec2(worldPos.x * invZ / max(0.55, aspect * 0.76), worldPos.y * invZ);

        float mouseGlow = 0.0;
        if (uMouseActive > 0.01) {
          vec2 diff = proj - uMouse;
          diff.x *= aspect;
          float d2 = dot(diff, diff);
          float influence = exp(-d2 * 6.5) * uMouseActive;
          vec2 pushDir = normalize(diff + vec2(0.0001));
          proj += pushDir * influence * (aLayer > 1.5 ? 0.055 : 0.028);
          mouseGlow = influence;
        }

        gl_Position = vec4(proj, 0.0, 1.0);

        vCrest = crestFactor;
        vDepth = clamp(invZ, 0.25, 1.35);
        vWarmth = warmth;
        vSparkle = 0.55 + 0.45 * sin(uTime * (1.4 + aRand.z * 2.6) + aRand.x * TAU);
        vMouseGlow = mouseGlow;
        vAlpha = alphaMul;

        // Silky fine micro-particles (1.0 - 2.9px base, scaled cleanly by DPR & depth)
        float baseSize;
        if (aLayer > 1.5) {
          // Sculpture: crisp star-like micro-dots with occasional luminous glints
          float glint = step(0.92, aRand.w) * 1.25;
          baseSize = (1.15 + aRand.z * 1.45 + glint) * (0.72 + 0.42 * vDepth);
        } else if (aLayer > 0.5) {
          // Glowing contour ribbons
          baseSize = (1.45 + aRand.z * 1.15) * (0.68 + 0.48 * vDepth);
        } else {
          // Dense topographic terrain micro-grain
          baseSize = (0.95 + aRand.z * 1.20 + crestFactor * 0.65) * (0.58 + 0.56 * vDepth);
        }
        gl_PointSize = clamp((baseSize + mouseGlow * 1.4) * uDpr, 1.0, 6.0);
      }
    `;

    const fragSrc = `
      precision highp float;

      varying float vElev;
      varying float vCrest;
      varying float vDepth;
      varying float vWarmth;
      varying float vSparkle;
      varying float vLayer;
      varying float vMouseGlow;
      varying float vAlpha;

      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r2 = dot(c, c);
        if (r2 > 0.25) discard;

        // Silky Gaussian soft glow (no hard polka-dot edges)
        float core = exp(-r2 * 19.0);
        float halo = exp(-r2 * 5.8) * 0.38;
        float mask = core + halo;

        // Rich Donut multi-chromatic aurora palette (from modalbg-00-f000.png)
        vec3 colDeep    = vec3(0.231, 0.071, 0.471); // #3b1278 royal indigo-violet
        vec3 colViolet  = vec3(0.486, 0.227, 0.929); // #7c3aed electric violet
        vec3 colMagenta = vec3(0.847, 0.275, 0.910); // #d846e8 magenta-orchid
        vec3 colCoral   = vec3(0.984, 0.443, 0.522); // #fb7185 coral-rose
        vec3 colAmber   = vec3(0.984, 0.573, 0.235); // #fb923c warm amber-peach
        vec3 colGold    = vec3(0.992, 0.902, 0.541); // #fde68a luminous gold crest

        float w = clamp(vWarmth + vMouseGlow * 0.24, 0.0, 1.0);
        vec3 col;
        if (w < 0.26) {
          col = mix(colDeep, colViolet, w / 0.26);
        } else if (w < 0.52) {
          col = mix(colViolet, colMagenta, (w - 0.26) / 0.26);
        } else if (w < 0.74) {
          col = mix(colMagenta, colCoral, (w - 0.52) / 0.22);
        } else if (w < 0.90) {
          col = mix(colCoral, colAmber, (w - 0.74) / 0.16);
        } else {
          col = mix(colAmber, colGold, (w - 0.90) / 0.10);
        }

        // Lift bright ridge crests and sculpture glints slightly toward warm champagne-white
        col = mix(col, vec3(1.0, 0.95, 0.88), clamp(vCrest * 0.22 + vMouseGlow * 0.25, 0.0, 0.42));

        float baseAlpha;
        if (vLayer > 1.5) {
          baseAlpha = (0.34 + 0.44 * vSparkle) * vAlpha;
        } else if (vLayer > 0.5) {
          baseAlpha = (0.30 + 0.34 * vSparkle) * vAlpha;
        } else {
          baseAlpha = (0.14 + 0.36 * vCrest) * (0.65 + 0.35 * vDepth) * vAlpha;
        }

        float alpha = clamp(mask * baseAlpha + vMouseGlow * 0.16 * mask, 0.0, 0.95);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error("Shader compile error:", gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      initCanvas2DFallback();
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(prog));
      initCanvas2DFallback();
      return;
    }
    gl.useProgram(prog);

    // Deterministic PRNG for silky uniform distribution
    let seed = 862027;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    // Build 92,000 particles across 3 layers:
    //  - 64,000 Terrain surface grid (320 x 200)
    //  -  6,000 Glowing ridge contour ribbons (4 x 1,500)
    //  - 22,000 Morphing 3D hero sculptures
    const TERRAIN_COLS = 320;
    const TERRAIN_ROWS = 200;
    const TERRAIN_COUNT = TERRAIN_COLS * TERRAIN_ROWS; // 64,000
    const RIBBON_COUNT = 6000;
    const SCULPTURE_COUNT = 22000;
    const TOTAL = TERRAIN_COUNT + RIBBON_COUNT + SCULPTURE_COUNT; // 92,000

    const uvArr = new Float32Array(TOTAL * 2);
    const randArr = new Float32Array(TOTAL * 4);
    const layerArr = new Float32Array(TOTAL);

    let idx = 0;

    // 1. Terrain surface
    for (let r = 0; r < TERRAIN_ROWS; r++) {
      const v = r / (TERRAIN_ROWS - 1);
      for (let c = 0; c < TERRAIN_COLS; c++) {
        const u = c / (TERRAIN_COLS - 1);
        uvArr[idx * 2] = u;
        uvArr[idx * 2 + 1] = v;
        randArr[idx * 4] = rand();
        randArr[idx * 4 + 1] = rand();
        randArr[idx * 4 + 2] = rand();
        randArr[idx * 4 + 3] = rand();
        layerArr[idx] = 0.0;
        idx++;
      }
    }

    // 2. Ridge contour ribbons
    for (let i = 0; i < RIBBON_COUNT; i++) {
      const ridge = Math.floor(i / 1500);
      const u = (i % 1500) / 1499;
      uvArr[idx * 2] = u;
      uvArr[idx * 2 + 1] = (ridge + 0.5) / 4.0;
      randArr[idx * 4] = rand();
      randArr[idx * 4 + 1] = rand();
      randArr[idx * 4 + 2] = rand();
      randArr[idx * 4 + 3] = rand();
      layerArr[idx] = 1.0;
      idx++;
    }

    // 3. Morphing 3D hero sculptures
    for (let i = 0; i < SCULPTURE_COUNT; i++) {
      uvArr[idx * 2] = rand();
      uvArr[idx * 2 + 1] = rand();
      randArr[idx * 4] = rand();
      randArr[idx * 4 + 1] = rand();
      randArr[idx * 4 + 2] = rand();
      randArr[idx * 4 + 3] = rand();
      layerArr[idx] = 2.0;
      idx++;
    }

    function bindAttr(name, data, size) {
      const loc = gl.getAttribLocation(prog, name);
      if (loc < 0) return;
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }

    bindAttr("aUv", uvArr, 2);
    bindAttr("aRand", randArr, 4);
    bindAttr("aLayer", layerArr, 1);

    const uTime = gl.getUniformLocation(prog, "uTime");
    const uScroll = gl.getUniformLocation(prog, "uScroll");
    const uMouse = gl.getUniformLocation(prog, "uMouse");
    const uMouseActive = gl.getUniformLocation(prog, "uMouseActive");
    const uResolution = gl.getUniformLocation(prog, "uResolution");
    const uDpr = gl.getUniformLocation(prog, "uDpr");

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    function resize() {
      state.width = window.innerWidth;
      state.height = window.innerHeight;
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(state.width * state.dpr);
      canvas.height = Math.round(state.height * state.dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastTs = performance.now();

    function frame(now) {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!reduceMotion) state.time += dt;

      const diff = state.targetScroll - state.currentScroll;
      if (Math.abs(diff) > 0.0005) {
        state.currentScroll += diff * Math.min(1, dt * 11.5);
      } else {
        state.currentScroll = state.targetScroll;
      }

      state.mouseX += (state.targetMouseX - state.mouseX) * Math.min(1, dt * 10);
      state.mouseY += (state.targetMouseY - state.mouseY) * Math.min(1, dt * 10);

      // Deep obsidian-plum night sky (#070310)
      gl.clearColor(0.027, 0.012, 0.063, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform1f(uTime, state.time);
      gl.uniform1f(uScroll, state.currentScroll);
      gl.uniform2f(uMouse, state.mouseX, state.mouseY);
      gl.uniform1f(uMouseActive, state.mouseActive);
      gl.uniform2f(uResolution, state.width, state.height);
      gl.uniform1f(uDpr, state.dpr);

      gl.drawArrays(gl.POINTS, 0, TOTAL);
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  function initCanvas2DFallback() {
    state.mode = "2d";
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function resize() {
      state.width = window.innerWidth;
      state.height = window.innerHeight;
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(state.width * state.dpr);
      canvas.height = Math.round(state.height * state.dpr);
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    function draw() {
      const w = state.width;
      const h = state.height;
      ctx.fillStyle = "#070310";
      ctx.fillRect(0, 0, w, h);
      const grad = ctx.createRadialGradient(w * 0.65, h * 0.62, 20, w * 0.55, h * 0.68, Math.max(w, h) * 0.72);
      grad.addColorStop(0, "rgba(251, 146, 60, 0.24)");
      grad.addColorStop(0.35, "rgba(192, 38, 211, 0.20)");
      grad.addColorStop(0.7, "rgba(91, 33, 182, 0.14)");
      grad.addColorStop(1, "rgba(7, 3, 16, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }
})();
