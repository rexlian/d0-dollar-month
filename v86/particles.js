/* ==========================================================================
   v86 Real-Time 3D Luminous Purple Particle Terrain (WebGL + 2D Canvas Fallback)
   6 Scroll-Driven 3D Morphs:
     00 Hero  — Rolling purple particle dunes across lower half of dark sky
     01 How   — Sweeping curved wave surging upward on the right
     02 Try   — Sculptural glowing luminous purple peak/spire on right-middle
     03 Rules — Flattened horizontal left-to-right luminous nebula wind currents
     04 FAQ   — Subtle vertical purple silk ribbon waves (soft-faded ends)
     05 CTA   — Calm, wide infinite glowing purple horizon low across the screen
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
      attribute float aLayer;

      uniform float uTime;
      uniform float uScroll;
      uniform vec2 uMouse;
      uniform float uMouseActive;
      uniform vec2 uResolution;
      uniform float uDpr;

      varying float vElev;
      varying float vDepth;
      varying float vSparkle;
      varying float vLayer;
      varying float vMouseGlow;
      varying float vEdgeFade;

      float fbmWave(vec2 p, float t) {
        float h = 0.0;
        h += sin(p.x * 1.12 + t * 0.42) * cos(p.y * 0.92 - t * 0.28) * 0.52;
        h += sin(p.x * 2.05 - p.y * 1.38 + t * 0.55) * 0.26;
        h += cos(p.x * 0.62 + p.y * 1.80 + t * 0.30) * 0.32;
        h += sin(p.x * 3.30 + p.y * 2.60 - t * 0.72) * 0.11;
        return h;
      }

      // 00 Hero: Wide rolling purple particle dunes across lower half of dark sky
      vec4 shapeHero(vec2 uv, vec4 r, float t) {
        float x = (uv.x - 0.5) * 9.8 + (r.x - 0.5) * 0.14;
        float z = (uv.y - 0.5) * 6.0 + (r.y - 0.5) * 0.14;
        float w = fbmWave(vec2(x * 0.72, z * 0.82), t);
        float ridge = exp(-pow((z + 0.30 - sin(x * 0.52) * 0.72), 2.0) * 0.62) * 0.92;
        float rightLift = smoothstep(-0.9, 3.6, x) * 0.58;
        float y = -1.28 + w * 0.62 + ridge + rightLift * (0.55 + 0.45 * sin(z * 1.05 + t * 0.3));
        float fade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                   * smoothstep(0.0, 0.10, uv.y) * smoothstep(1.0, 0.90, uv.y);
        return vec4(x, y, z, fade);
      }

      // 01 How: Terrain surges upward on the right into a sweeping curved amethyst wave
      vec4 shapeHow(vec2 uv, vec4 r, float t) {
        float x = (uv.x - 0.5) * 8.6 + (r.x - 0.5) * 0.12;
        float z = (uv.y - 0.5) * 5.6 + (r.y - 0.5) * 0.12;
        float rightMask = smoothstep(-0.45, 3.1, x);
        float curl = sin(z * 1.12 - t * 0.62 + x * 0.52) * 0.68;
        float waveCrest = pow(rightMask, 1.48) * (2.25 + curl * 0.62);
        float leftCalm = (1.0 - rightMask) * (-1.82 + sin(x * 1.2 + z + t * 0.3) * 0.16);
        float y = leftCalm + waveCrest - 0.36 + fbmWave(vec2(x * 0.88, z * 1.05), t * 1.05) * 0.28;
        float cx = x - pow(rightMask, 2.2) * 0.48 * cos(z * 0.85 + t * 0.4);
        // Prevent additive white blowout at very dense top crest
        float crestDamp = mix(1.0, 0.58, smoothstep(1.2, 2.4, y));
        float fade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.90, uv.x) * crestDamp;
        return vec4(cx, y, z, fade);
      }

      // 02 Try: Sculptural glowing luminous purple peak/spire cleanly positioned on right-middle
      vec4 shapeTry(vec2 uv, vec4 r, float t) {
        float angle = uv.x * 6.2831853 * 3.0 + uv.y * 2.5 + t * 0.22;
        // Slightly spread out core radius so apex stays purple-lavender instead of blown-out white
        float rad = (0.12 + pow(uv.y, 0.86) * 3.15) + (r.x - 0.5) * 0.16;
        float cx = 1.88;
        float cz = -0.15;
        float x = cx + cos(angle) * rad * 1.06;
        float z = cz + sin(angle) * rad * 0.88;
        float spire = exp(-rad * rad * 0.56) * 3.25;
        float ribs = sin(angle * 3.0 - rad * 2.5 + t * 0.88) * 0.24 * exp(-rad * 0.36);
        float floorDrift = fbmWave(vec2(x * 0.78, z * 0.78), t) * 0.20;
        float y = -1.36 + spire + ribs + floorDrift;
        // Soften apex density so individual violet particles shimmer at the tip
        float apexDamp = mix(0.46, 1.0, smoothstep(0.06, 0.42, uv.y));
        float outerFade = smoothstep(1.0, 0.86, uv.y);
        return vec4(x, y, z, apexDamp * outerFade);
      }

      // 03 Rules: Flattens and streams horizontally left-to-right like luminous nebula wind currents
      vec4 shapeRules(vec2 uv, vec4 r, float t) {
        float flow = fract(uv.x + t * (0.042 + r.z * 0.022));
        float x = (flow - 0.5) * 10.4;
        float z = (uv.y - 0.5) * 5.6 + (r.y - 0.5) * 0.14;
        float lane = sin(z * 2.7 + r.w * 2.0) * 0.22;
        float streamWave = sin(x * 0.68 - t * 1.15 + z * 0.62) * 0.38
                         + cos(x * 1.40 - t * 1.60 - z * 0.90) * 0.16;
        float rightLift = smoothstep(-2.2, 3.4, x) * 0.46;
        float y = -0.96 + streamWave + lane + rightLift;
        float fade = smoothstep(0.0, 0.10, flow) * smoothstep(1.0, 0.90, flow);
        return vec4(x, y, z, fade);
      }

      // 04 FAQ: Delicate, ethereal vertical purple silk ribbon waves (softly faded top & bottom)
      vec4 shapeFaq(vec2 uv, vec4 r, float t) {
        float ribbonIdx = floor(uv.x * 7.0);
        float localU = fract(uv.x * 7.0) - 0.5;
        float baseX = (ribbonIdx - 3.0) * 1.45 + localU * 0.62;
        float y = (uv.y - 0.5) * 5.2 + (r.y - 0.5) * 0.16;
        float sway = sin(y * 0.95 + t * 0.48 + ribbonIdx * 1.35) * 0.46
                   + cos(y * 0.52 - t * 0.32 + ribbonIdx * 0.85) * 0.24;
        float z = -1.0 + cos(y * 0.85 + t * 0.38 + ribbonIdx * 1.65) * 1.25 + (r.x - 0.5) * 0.32;
        // Seamless vertical silk fade (no hard top/bottom cutoff!) + soft ribbon edge fade
        float vertFade = sin(uv.y * 3.14159265);
        vertFade = pow(max(0.0, vertFade), 1.45);
        float edgeFade = 1.0 - smoothstep(0.28, 0.50, abs(localU));
        return vec4(baseX + sway, y * 0.86 - 0.10, z, vertFade * edgeFade * 0.68);
      }

      // 05 CTA: Calm, wide infinite glowing purple horizon low across the screen
      vec4 shapeCta(vec2 uv, vec4 r, float t) {
        float x = (uv.x - 0.5) * 12.6 + (r.x - 0.5) * 0.16;
        float z = (uv.y - 0.5) * 6.4 + (r.y - 0.5) * 0.16;
        float calmWave = sin(x * 0.55 + t * 0.34) * cos(z * 0.68 - t * 0.24) * 0.22
                       + sin(x * 1.25 - z * 0.85 + t * 0.45) * 0.08;
        // Gentle luminous horizon arc stretching wide across center
        float horizonArc = exp(-pow((z + 0.9), 2.0) * 0.42) * (0.48 + 0.22 * exp(-x * x * 0.04));
        float y = -1.56 + calmWave + horizonArc;
        float fade = smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x)
                   * smoothstep(0.0, 0.12, uv.y) * smoothstep(1.0, 0.86, uv.y);
        return vec4(x, y, z, fade * 1.15);
      }

      vec4 getMorphPos(int idx, vec2 uv, vec4 r, float t) {
        if (idx == 0) return shapeHero(uv, r, t);
        if (idx == 1) return shapeHow(uv, r, t);
        if (idx == 2) return shapeTry(uv, r, t);
        if (idx == 3) return shapeRules(uv, r, t);
        if (idx == 4) return shapeFaq(uv, r, t);
        return shapeCta(uv, r, t);
      }

      void main() {
        vLayer = aLayer;
        float t = uTime;

        vec3 pos;
        float fade = 1.0;
        if (aLayer < 0.5) {
          float s = clamp(uScroll, 0.0, 5.0);
          int i0 = int(floor(s));
          int i1 = i0 + 1;
          if (i1 > 5) i1 = 5;
          float f = smoothstep(0.0, 1.0, fract(s));

          vec4 p0 = getMorphPos(i0, aUv, aRand, t);
          vec4 p1 = getMorphPos(i1, aUv, aRand, t);
          vec4 m = mix(p0, p1, f);
          pos = m.xyz;
          fade = m.w;
        } else {
          float x = (aUv.x - 0.5) * 9.4 + sin(t * 0.18 + aRand.w * 6.28) * 0.45;
          float y = (aUv.y - 0.5) * 5.0 + cos(t * 0.22 + aRand.z * 6.28) * 0.35 + 0.35;
          float z = (aRand.x - 0.5) * 5.4;
          pos = vec3(x, y, z);
          fade = 1.0;
        }

        vEdgeFade = fade;

        float camTilt = 0.25;
        float cosT = cos(camTilt);
        float sinT = sin(camTilt);
        vec3 viewPos = pos;
        viewPos.z -= 5.65;
        float ry = viewPos.y * cosT - (viewPos.z + 5.65) * sinT;
        float rz = viewPos.y * sinT + (viewPos.z + 5.65) * cosT - 5.65;
        viewPos.y = ry;
        viewPos.z = rz;

        float aspect = uResolution.x / max(1.0, uResolution.y);
        float fovScale = 1.68;
        float depth = max(1.2, -viewPos.z);
        vec2 ndc = vec2(
          (viewPos.x * fovScale) / (depth * aspect),
          (viewPos.y * fovScale) / depth
        );

        vec2 toMouse = ndc - uMouse;
        toMouse.x *= aspect;
        float mDist = length(toMouse);
        float mInf = uMouseActive * exp(-mDist * mDist * 7.5);
        vMouseGlow = mInf;
        if (mInf > 0.002) {
          vec2 dir = normalize(toMouse + vec2(0.0001));
          vec2 swirl = vec2(-dir.y, dir.x);
          ndc += (dir * 0.065 + swirl * 0.042) * mInf;
          ndc.y += 0.032 * mInf;
        }

        gl_Position = vec4(ndc, 0.0, 1.0);

        vElev = clamp((pos.y + 1.85) / 3.45, 0.0, 1.0);
        vDepth = clamp(1.0 - (depth - 2.4) / 7.2, 0.14, 1.0);
        vSparkle = 0.55 + 0.45 * sin(t * (1.2 + aRand.z * 1.8) + aRand.w * 25.0);

        float baseSize = aLayer < 0.5
          ? mix(2.1, 5.8, pow(vDepth, 1.15)) * (0.72 + aRand.z * 0.62) * (0.85 + vElev * 0.44)
          : mix(1.6, 4.2, aRand.z) * (0.65 + vDepth * 0.5);
        gl_PointSize = clamp((baseSize + mInf * 3.6) * uDpr, 1.5, 20.0);
      }
    `;

    const fragSrc = `
      precision highp float;

      varying float vElev;
      varying float vDepth;
      varying float vSparkle;
      varying float vLayer;
      varying float vMouseGlow;
      varying float vEdgeFade;

      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r2 = dot(c, c);
        if (r2 > 0.25) discard;

        float core = exp(-r2 * 19.0);
        float halo = exp(-r2 * 5.2) * 0.40;
        float shape = core + halo;

        // Luminous layered purple spectrum (richer amethyst-violet, avoids blown-out white)
        vec3 colValley = vec3(0.20, 0.06, 0.42);   // #330f6b deep indigo-plum
        vec3 colMid    = vec3(0.50, 0.20, 0.93);   // #8033ed electric violet
        vec3 colRidge  = vec3(0.68, 0.34, 0.98);   // #ad57fa bright amethyst
        vec3 colPeak   = vec3(0.86, 0.72, 1.00);   // #dbb8ff soft glowing lavender

        vec3 col = mix(colValley, colMid, smoothstep(0.0, 0.42, vElev));
        col = mix(col, colRidge, smoothstep(0.36, 0.76, vElev));
        col = mix(col, colPeak, smoothstep(0.72, 1.0, vElev) * 0.82);

        col = mix(col, vec3(0.95, 0.86, 1.0), vMouseGlow * 0.62);

        float alpha;
        if (vLayer < 0.5) {
          alpha = shape * vDepth * vEdgeFade * (0.26 + vElev * 0.40) * (0.84 + vSparkle * 0.24);
        } else {
          col = mix(colRidge, colPeak, vSparkle);
          alpha = shape * vDepth * 0.34 * vSparkle;
        }

        alpha = clamp(alpha + vMouseGlow * 0.26, 0.0, 0.82);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn("v86 shader compile error:", gl.getShaderInfoLog(sh));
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
      console.warn("v86 program link error:", gl.getProgramInfoLog(prog));
      initCanvas2DFallback();
      return;
    }

    gl.useProgram(prog);

    const cols = 200;
    const rows = 130;
    const terrainCount = cols * rows;
    const dustCount = 1400;
    const totalCount = terrainCount + dustCount;

    const uvs = new Float32Array(totalCount * 2);
    const rands = new Float32Array(totalCount * 4);
    const layers = new Float32Array(totalCount);

    let seed = 133742;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        uvs[idx * 2] = c / (cols - 1);
        uvs[idx * 2 + 1] = r / (rows - 1);
        rands[idx * 4] = rand();
        rands[idx * 4 + 1] = rand();
        rands[idx * 4 + 2] = rand();
        rands[idx * 4 + 3] = rand();
        layers[idx] = 0.0;
        idx++;
      }
    }
    for (let d = 0; d < dustCount; d++) {
      uvs[idx * 2] = rand();
      uvs[idx * 2 + 1] = rand();
      rands[idx * 4] = rand();
      rands[idx * 4 + 1] = rand();
      rands[idx * 4 + 2] = rand();
      rands[idx * 4 + 3] = rand();
      layers[idx] = 1.0;
      idx++;
    }

    function bindAttr(name, data, size) {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }

    bindAttr("aUv", uvs, 2);
    bindAttr("aRand", rands, 4);
    bindAttr("aLayer", layers, 1);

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
      canvas.width = Math.floor(state.width * state.dpr);
      canvas.height = Math.floor(state.height * state.dpr);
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

      gl.clearColor(0.024, 0.016, 0.039, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform1f(uTime, state.time);
      gl.uniform1f(uScroll, state.currentScroll);
      gl.uniform2f(uMouse, state.mouseX, state.mouseY);
      gl.uniform1f(uMouseActive, state.mouseActive);
      gl.uniform2f(uResolution, state.width, state.height);
      gl.uniform1f(uDpr, state.dpr);

      gl.drawArrays(gl.POINTS, 0, totalCount);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function initCanvas2DFallback() {
    state.mode = "2d";
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cols = 72;
    const rows = 44;
    const pts = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        pts.push({
          u: c / (cols - 1),
          v: r / (rows - 1),
          jx: (Math.random() - 0.5) * 0.12,
          jz: (Math.random() - 0.5) * 0.12,
          sz: 0.7 + Math.random() * 0.7
        });
      }
    }

    function resize() {
      state.width = window.innerWidth;
      state.height = window.innerHeight;
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(state.width * state.dpr);
      canvas.height = Math.floor(state.height * state.dpr);
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    let lastTs = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      state.time += dt;
      state.currentScroll += (state.targetScroll - state.currentScroll) * Math.min(1, dt * 11);

      ctx.fillStyle = "#06040a";
      ctx.fillRect(0, 0, state.width, state.height);
      ctx.globalCompositeOperation = "lighter";

      const t = state.time;
      const s = state.currentScroll;
      const aspect = state.width / Math.max(1, state.height);

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const x = (p.u - 0.5) * 7.8 + p.jx;
        const z = (p.v - 0.5) * 5.4 + p.jz;
        const w = Math.sin(x * 1.1 + t * 0.4) * Math.cos(z * 0.9 - t * 0.3) * 0.55;
        const rightSurge = Math.max(0, (x + 0.6) / 3.4);
        const y = -1.25 + w + (s < 1.5 ? rightSurge * s * 1.5 : Math.sin(x + s) * 0.45);

        const depth = Math.max(1.4, 5.6 - z);
        const sx = (0.5 + (x * 1.6) / (depth * aspect) * 0.5) * state.width;
        const sy = (0.5 - (y * 1.6) / depth * 0.5) * state.height;
        const elev = Math.max(0, Math.min(1, (y + 1.8) / 3.2));
        const rad = (1.5 + elev * 2.2) * p.sz;
        ctx.fillStyle = `rgba(${Math.round(110 + elev * 130)}, ${Math.round(45 + elev * 155)}, 252, ${(0.18 + elev * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
})();
