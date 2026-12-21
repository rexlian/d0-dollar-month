/* fx-motion: WebGL wireframe → noise-dissolve opening, locale-switch veil, headline / label / card motion. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOut = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const span = (a, b, t) => clamp((t - a) / (b - a), 0, 1);

  if (reduce) { root.classList.add("fxm-reduce"); return; }
  root.classList.add("fxm-on");

  /* ------------------------------------------------------------------ */
  /* Shader veil                                                          */
  /* ------------------------------------------------------------------ */
  const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform vec2 uC;
uniform float uTime, uP, uLine, uDraw, uDpr, uGrid;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1., 0.)), u.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) { v += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; }
  return v;
}
float hair(float d){ return 1. - smoothstep(.45 * uDpr, 1.15 * uDpr, abs(d)); }
float ellipse(vec2 q, float R, float k, float ang, float prog){
  float c = cos(ang), s = sin(ang);
  vec2 r = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  vec2 sc = vec2(1., 1. / k);
  vec2 e = r * sc;
  float L = length(e);
  vec2 g = e * sc / max(L, 1e-4);
  float d = (L - R) / max(length(g), 1e-4);
  float a = atan(r.x, r.y) / 6.2831853 + .5;
  return hair(d) * step(a, prog);
}
void main(){
  vec2 fc = gl_FragCoord.xy;
  float M = min(uRes.x, uRes.y);
  vec2 q = fc - uC;

  /* dissolve field: radial from the focal point, broken up by fbm */
  vec2 far = max(uC, uRes - uC);
  float rn = length(q) / length(far);
  float nz = fbm(q / M * 2.6 + vec2(uTime * .12, -uTime * .08));
  float f = rn * .8 + (nz - .5) * .62;
  float th = mix(-.3, 1.16, uP);
  float d = f - th;
  float cover = smoothstep(0., .014, d);

  float w = .032;
  float edgeOn = smoothstep(0., .04, uP) * smoothstep(1., .96, uP);
  float band = smoothstep(w, 0., d) * smoothstep(-.003, .003, d) * edgeOn;
  float t = clamp(d / w, 0., 1.);
  vec3 violet = vec3(.451, .380, 1.);
  vec3 pink = vec3(.965, .702, .827);
  vec3 gold = vec3(.953, .851, .643);
  vec3 gc = mix(gold, pink, smoothstep(.0, .42, t));
  gc = mix(gc, violet, smoothstep(.38, 1., t));
  float rim = exp(-max(d, 0.) * 1100.) * edgeOn * step(0., d);
  float halo = smoothstep(.16, 0., d) * step(0., d) * edgeOn;
  vec3 glow = gc * pow(band, 1.4) * .95 + vec3(1., .95, .88) * rim * .6 + violet * halo * halo * .16;

  vec3 bg = vec3(.012, .008, .039) + violet * .05 * smoothstep(.9, 0., length(q) / M);

  /* hairline wireframe: sparse columns, three rows, orbits around the focal point */
  float lines = 0.;
  float cols = uGrid;
  for (int i = 1; i < 8; i++) {
    float fi = float(i);
    if (fi >= cols) break;
    float x = uRes.x * fi / cols;
    float dl = uDraw * 1.25 - abs(fi / cols - .5) * .5;
    float reach = clamp(dl, 0., 1.) * uRes.y * .56;
    lines += hair(fc.x - x) * step(abs(fc.y - uRes.y * .5), reach) * .55;
  }
  for (int j = 1; j < 4; j++) {
    float fj = float(j);
    float y = uRes.y * fj / 4.;
    float dl = uDraw * 1.25 - abs(fj / 4. - .5) * .6 - .08;
    float reach = clamp(dl, 0., 1.) * uRes.x * .56;
    lines += hair(fc.y - y) * step(abs(fc.x - uRes.x * .5), reach) * .55;
  }
  lines += ellipse(q, M * .19, 1., 0., uDraw * 1.15 - .05) * .9;
  lines += ellipse(q, M * .34, .34, -.21, uDraw * 1.2 - .18) * .8;
  lines += ellipse(q, M * .52, .3, -.21, uDraw * 1.3 - .3) * .6;
  float cross = hair(q.x) * step(abs(q.y), 7. * uDpr) + hair(q.y) * step(abs(q.x), 7. * uDpr);
  lines += cross * smoothstep(.0, .2, uDraw) * .9;
  lines = clamp(lines, 0., 1.);
  float la = lines * uLine * mix(.18, .42, cover);
  vec3 lc = vec3(.86, .84, 1.);

  float a = clamp(cover + band * .45 + rim * .4, 0., 1.);
  vec3 rgb = bg * cover + glow;
  rgb = rgb * (1. - la) + lc * la;
  a = max(a, la);
  gl_FragColor = vec4(min(rgb, vec3(a + .35)), a);
}`;

  function makeVeil() {
    const canvas = document.createElement("canvas");
    canvas.className = "fxm-veil-canvas";
    canvas.setAttribute("aria-hidden", "true");
    let gl = null;
    try {
      gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false, powerPreference: "high-performance" });
    } catch (e) { gl = null; }
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ["uRes", "uC", "uTime", "uP", "uLine", "uDraw", "uDpr", "uGrid"].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
    gl.clearColor(0, 0, 0, 0);
    let dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(window.innerWidth * dpr));
      const h = Math.max(1, Math.round(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }
    resize();
    window.addEventListener("resize", resize);
    document.body.appendChild(canvas);
    return {
      canvas,
      draw(s) {
        const W = canvas.width, H = canvas.height;
        gl.uniform2f(U.uRes, W, H);
        gl.uniform2f(U.uC, W * 0.5, H * (1 - (s.cy == null ? 0.5 : s.cy)));
        gl.uniform1f(U.uTime, s.time);
        gl.uniform1f(U.uP, s.p);
        gl.uniform1f(U.uLine, s.line);
        gl.uniform1f(U.uDraw, s.draw);
        gl.uniform1f(U.uDpr, dpr);
        gl.uniform1f(U.uGrid, W > H ? 6 : 4);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      destroy() {
        window.removeEventListener("resize", resize);
        try {
          gl.deleteBuffer(buf); gl.deleteProgram(prog); gl.deleteShader(vs); gl.deleteShader(fs);
          const ext = gl.getExtension("WEBGL_lose_context");
          if (ext) ext.loseContext();
        } catch (e) {}
        canvas.remove();
      },
    };
  }

  function cssVeil(cls) {
    const el = document.createElement("div");
    el.className = "fxm-veil-css " + cls;
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
    return el;
  }

  /* ------------------------------------------------------------------ */
  /* Opening                                                              */
  /* ------------------------------------------------------------------ */
  const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
  const rndGlyph = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

  function makeHud() {
    const hud = document.createElement("div");
    hud.className = "fxm-hud";
    hud.setAttribute("aria-hidden", "true");
    hud.innerHTML = '<span class="fxm-hud-mark">D0</span><span class="fxm-hud-rule"><i></i></span><span class="fxm-hud-num">000</span>';
    document.body.appendChild(hud);
    return { el: hud, mark: hud.querySelector(".fxm-hud-mark"), num: hud.querySelector(".fxm-hud-num"), rule: hud.querySelector(".fxm-hud-rule i") };
  }

  let introRunning = false;
  function runIntro() {
    if (!root.classList.contains("v89-intro-active")) return;
    introRunning = true;
    root.classList.add("fxm-intro");
    const veil = makeVeil();
    const hud = makeHud();
    let fallback = null;
    if (!veil) { fallback = cssVeil("fxm-veil-intro"); root.classList.add("fxm-nogl"); }

    const t0 = performance.now();
    /* timeline (ms) aligned with orbit.js finishIntro @1750 */
    let D0 = 60, D1 = 720, P0 = 640, P1 = 1640, END = 1710;
    let skipped = false;
    const mo = new MutationObserver(() => {
      if (skipped || root.classList.contains("v89-intro-active")) return;
      const now = performance.now() - t0;
      if (now < P1 - 60) {
        skipped = true;
        const pNow = easeInOut(span(P0, P1, now));
        const rem = 380;
        P0 = now - pNow * rem; P1 = P0 + rem; END = P1 + 40;
        D1 = Math.min(D1, now);
      }
    });
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });

    let hudHidden = false;
    function frame() {
      const now = performance.now() - t0;
      const draw = easeOut(span(D0, D1, now));
      const p = easeInOut(span(P0, P1, now));
      const line = 1 - span(P0 + 120, P1 - 80, now);
      if (veil) veil.draw({ time: now / 1000, p, line, draw, cy: 0.5 });
      else if (fallback) fallback.style.opacity = String(1 - p);

      const cnt = easeOut(span(100, 900, now));
      hud.num.textContent = String(Math.round(cnt * 100)).padStart(3, "0");
      hud.rule.style.transform = `scaleX(${cnt.toFixed(3)})`;
      const lock = span(120, 640, now);
      const target = "D0";
      let s = "";
      for (let i = 0; i < target.length; i++) s += lock * target.length > i + 0.4 ? target[i] : rndGlyph();
      if (hud.mark.textContent !== s) hud.mark.textContent = s;
      if (!hudHidden && now > P0 + 60) { hudHidden = true; hud.el.classList.add("is-out"); }

      if (now < END) { requestAnimationFrame(frame); return; }
      mo.disconnect();
      if (veil) veil.destroy();
      if (fallback) fallback.remove();
      hud.el.remove();
      root.classList.remove("fxm-intro", "fxm-nogl");
      introRunning = false;
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ */
  /* Locale switch: cover → swap → dissolve                               */
  /* ------------------------------------------------------------------ */
  let langBusy = false;
  let langBypass = false;
  function currentLang() {
    const a = document.querySelector(".lang-opt.is-active");
    return a ? a.dataset.lang : root.lang;
  }
  function playLangSwitch(opt) {
    langBusy = true;
    const menu = document.getElementById("langMenu");
    const veil = makeVeil();
    const fallback = veil ? null : cssVeil("fxm-veil-lang");
    const COVER = 320, HOLD = 70, REVEAL = 520;
    const t0 = performance.now();
    let swapped = false;
    function swap() {
      swapped = true;
      langBypass = true;
      try { opt.click(); } finally { langBypass = false; }
      if (menu && !menu.hidden) {
        menu.hidden = true;
        document.getElementById("langToggle")?.setAttribute("aria-expanded", "false");
      }
    }
    function frame() {
      const now = performance.now() - t0;
      let p, line;
      if (now < COVER) { p = 1 - easeInOut(now / COVER); line = span(0, COVER, now) * 0.7; }
      else if (now < COVER + HOLD) { p = 0; line = 0.7; }
      else { p = easeInOut((now - COVER - HOLD) / REVEAL); line = 0.7 * (1 - span(COVER + HOLD, COVER + HOLD + REVEAL * 0.7, now)); }
      if (!swapped && now >= COVER) swap();
      if (veil) veil.draw({ time: now / 1000 + 3.1, p, line, draw: 1, cy: 0.5 });
      else if (fallback) fallback.style.opacity = String(1 - p);
      if (now < COVER + HOLD + REVEAL) { requestAnimationFrame(frame); return; }
      if (veil) veil.destroy();
      if (fallback) fallback.remove();
      langBusy = false;
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener("click", (e) => {
    if (langBypass) return;
    const opt = e.target && e.target.closest ? e.target.closest(".lang-opt") : null;
    if (!opt || !opt.dataset.lang) return;
    if (langBusy) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (introRunning || opt.dataset.lang === currentLang()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    playLangSwitch(opt);
  }, true);

  /* ------------------------------------------------------------------ */
  /* Headline split                                                       */
  /* ------------------------------------------------------------------ */
  const CJK = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u303F]/;

  function splitText(host) {
    const chars = [];
    const units = [];
    function walk(node) {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 1) {
          if (n.classList.contains("hd-accent")) { n.classList.add("fxm-unit"); units.push(n); return; }
          if (!n.classList.contains("fxm-ch")) walk(n);
          return;
        }
        if (n.nodeType !== 3 || !n.data.trim()) return;
        const frag = document.createDocumentFragment();
        let word = null;
        const flush = () => { if (word) { frag.appendChild(word); word = null; } };
        for (const ch of n.data) {
          if (/\s/.test(ch)) { flush(); frag.appendChild(document.createTextNode(ch)); continue; }
          const c = document.createElement("span");
          c.className = "fxm-ch";
          c.textContent = ch;
          chars.push(c);
          if (CJK.test(ch)) { flush(); frag.appendChild(c); }
          else {
            if (!word) { word = document.createElement("span"); word.className = "fxm-w"; }
            word.appendChild(c);
          }
        }
        flush();
        n.replaceWith(frag);
      });
    }
    walk(host);
    chars.forEach((c, i) => c.style.setProperty("--i", String(i)));
    units.forEach((u) => u.style.setProperty("--i", String(chars.length + 3)));
    return chars.length;
  }

  function needsSplit(host) {
    const w = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim()) continue;
      const p = n.parentElement;
      if (!p || !p.closest(".fxm-ch, .fxm-unit")) return true;
    }
    return !!host.querySelector(".hd-accent:not(.fxm-unit)");
  }

  const headObs = new Map();
  const headIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.__fxmSeen = true;
      maybePlayHead(en.target);
    });
  }, { threshold: 0.2, rootMargin: "0px 0px -6% 0px" });

  const GLYPH_MS = 900, ACCENT_MS = 1250, SPREAD_MS = 520;
  function maybePlayHead(host) {
    if (!host.__fxmSeen || host.classList.contains("fxm-play")) return;
    if (root.classList.contains("v89-intro-active")) return;
    const base = host.id === "heroDisplay" && root.classList.contains("v89-intro-reveal") ? 180 : 0;
    const n = Number(host.style.getPropertyValue("--fxm-n")) || 1;
    const st = Math.min(30, SPREAD_MS / n);
    host.style.setProperty("--fxm-base", base + "ms");
    host.style.setProperty("--fxm-st", st.toFixed(1) + "ms");
    host.classList.remove("fxm-settled");
    void host.offsetWidth;
    host.classList.add("fxm-play");
    const token = (host.__fxmToken = (host.__fxmToken || 0) + 1);
    const total = base + (n + 3) * st + Math.max(GLYPH_MS, ACCENT_MS);
    setTimeout(() => { if (host.__fxmToken === token) host.classList.add("fxm-settled"); }, total + 450);
  }

  function prepHead(host) {
    const mo = headObs.get(host);
    const label = host.textContent.replace(/\s+/g, " ").trim();
    if (!label) return;
    if (!host.hasAttribute("aria-label") || host.dataset.fxmLabel === "1") {
      host.setAttribute("aria-label", label);
      host.dataset.fxmLabel = "1";
    }
    host.classList.remove("fxm-play", "fxm-settled");
    host.__fxmToken = (host.__fxmToken || 0) + 1;
    const n = splitText(host);
    host.style.setProperty("--fxm-n", String(n));
    Array.from(host.childNodes).forEach((c) => {
      if (c.nodeType === 1) c.setAttribute("aria-hidden", "true");
    });
    host.classList.add("fxm-head");
    if (mo) mo.takeRecords();
    maybePlayHead(host);
  }

  function registerHead(host) {
    if (!host || headObs.has(host)) return;
    const mo = new MutationObserver(() => {
      if (needsSplit(host)) prepHead(host);
    });
    headObs.set(host, mo);
    prepHead(host);
    mo.observe(host, { childList: true, subtree: true, characterData: true });
    headIO.observe(host);
  }

  /* ------------------------------------------------------------------ */
  /* Scramble labels                                                      */
  /* ------------------------------------------------------------------ */
  const CJK_FILL = "数据链钱包账户会员开通转入确认资格时间规则智能监控简报";
  const CJK_PUNCT = /[\u3000-\u303F\uFF00-\uFF0F\uFF1A-\uFF20]/;
  function scrambleChar(ch) {
    if (/\s/.test(ch)) return ch;
    if (/[0-9]/.test(ch)) return String((Math.random() * 10) | 0);
    if (/[A-Za-z]/.test(ch)) { const g = "ABCDEFGHJKLMNPQRSTUVWXYZ"[(Math.random() * 24) | 0]; return ch === ch.toLowerCase() ? g.toLowerCase() : g; }
    if (CJK.test(ch) && !CJK_PUNCT.test(ch)) return CJK_FILL[(Math.random() * CJK_FILL.length) | 0];
    return ch;
  }
  function writeText(el, s) {
    el.__fxmSelf = s;
    if (el.childNodes.length === 1 && el.firstChild.nodeType === 3) el.firstChild.data = s;
    else el.textContent = s;
  }
  const scrRaf = new WeakMap();
  function runScramble(el) {
    if (el.childElementCount) return;
    cancelAnimationFrame(scrRaf.get(el) || 0);
    const final = el.textContent;
    if (!final.trim()) return;
    const chars = Array.from(final);
    const last = Math.max(1, chars.length - 1);
    const DUR = 820;
    const t0 = performance.now();
    let lastSwap = -1e9, buf = chars.map(scrambleChar);
    el.__fxmSelf = final;
    el.classList.add("fxm-scr-run");
    function stop() { el.classList.remove("fxm-scr-run"); scrRaf.delete(el); }
    function step(now) {
      if (el.textContent !== el.__fxmSelf) { stop(); return; }
      const t = (now - t0) / DUR;
      if (t >= 1) { writeText(el, final); stop(); return; }
      if (now - lastSwap > 60) { lastSwap = now; buf = chars.map(scrambleChar); }
      const s = chars.map((ch, i) => (t >= 0.14 + (i / last) * 0.66 ? ch : buf[i])).join("");
      if (s !== el.textContent) writeText(el, s);
      scrRaf.set(el, requestAnimationFrame(step));
    }
    writeText(el, buf.join(""));
    scrRaf.set(el, requestAnimationFrame(step));
  }

  const scrIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const el = en.target;
      if (!en.isIntersecting || el.__fxmScrDone) return;
      if (root.classList.contains("v89-intro-active")) { el.__fxmScrWait = true; return; }
      el.__fxmScrDone = true;
      runScramble(el);
    });
  }, { threshold: 0.6 });
  const scrMO = new MutationObserver((recs) => {
    const hit = new Set();
    recs.forEach((r) => {
      const el = r.target.nodeType === 3 ? r.target.parentElement : r.target;
      if (el && el.__fxmScr) hit.add(el);
    });
    hit.forEach((el) => {
      if (el.textContent === el.__fxmSelf) return;
      cancelAnimationFrame(scrRaf.get(el) || 0);
      el.classList.remove("fxm-scr-run");
      scrRaf.delete(el);
      el.__fxmSelf = el.textContent;
      if (langBusy) {
        el.__fxmScrDone = false;
        scrIO.unobserve(el);
        scrIO.observe(el);
      }
    });
  });
  function registerScramble(el) {
    if (!el || el.__fxmScr) return;
    el.__fxmScr = true;
    el.__fxmSelf = el.textContent;
    scrIO.observe(el);
    scrMO.observe(el, { childList: true, characterData: true, subtree: true });
  }

  /* ------------------------------------------------------------------ */
  /* Cards: masked wipe in, scroll-linked exit                            */
  /* ------------------------------------------------------------------ */
  const visible = new Set();
  const pending = new Set();
  function revealCard(el, order) {
    if (!pending.has(el)) return;
    pending.delete(el);
    const r = el.getBoundingClientRect();
    if (r.top < 0) { el.classList.remove("fxm-pre"); el.classList.add("fxm-done"); return; }
    el.style.setProperty("--fxm-d", Math.min(order, 4) * 110 + "ms");
    void el.offsetWidth;
    el.classList.add("fxm-in");
    el.classList.remove("fxm-pre");
    setTimeout(() => { el.classList.add("fxm-done"); el.classList.remove("fxm-in"); el.style.removeProperty("--fxm-d"); }, 1250 + Math.min(order, 4) * 110 + 150);
  }
  const inView = (r, vh) => r.top < vh * 0.97 && r.bottom > 0 && r.height > 0;

  const cardIO = new IntersectionObserver((entries) => {
    let batch = 0;
    entries.forEach((en) => {
      const el = en.target;
      if (en.isIntersecting) visible.add(el); else visible.delete(el);
      if (en.isIntersecting && pending.has(el) && !root.classList.contains("v89-intro-active")) revealCard(el, batch++);
    });
    schedule();
  }, { threshold: [0, 0.1, 0.3] });

  function registerCard(el) {
    if (!el || el.__fxmCard) return;
    el.__fxmCard = true;
    el.classList.add("fxm-card");
    const r = el.getBoundingClientRect();
    if (inView(r, window.innerHeight) && !root.classList.contains("v89-intro-active")) el.classList.add("fxm-done");
    else { el.classList.add("fxm-pre"); pending.add(el); }
    cardIO.observe(el);
  }

  /* safety sweep: programmatic jumps / anchor links / throttled observers still end fully visible */
  function sweep() {
    if (root.classList.contains("v89-intro-active")) return;
    const vh = window.innerHeight;
    let order = 0;
    pending.forEach((el) => {
      if (!el.isConnected) { pending.delete(el); return; }
      if (inView(el.getBoundingClientRect(), vh)) revealCard(el, order++);
    });
    headObs.forEach((_, host) => {
      if (host.classList.contains("fxm-play") || !host.isConnected) return;
      const r = host.getBoundingClientRect();
      if (inView(r, vh)) { host.__fxmSeen = true; maybePlayHead(host); }
    });
  }
  setInterval(() => { if (!document.hidden) sweep(); }, 600);
  window.addEventListener("scrollend", sweep);
  window.addEventListener("hashchange", () => setTimeout(sweep, 60));
  window.addEventListener("load", sweep);

  let queued = false;
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(tick); } }
  function tick() {
    queued = false;
    const vh = window.innerHeight;
    const edge = vh * 0.2;
    visible.forEach((el) => {
      if (!el.isConnected) { visible.delete(el); return; }
      const b = el.getBoundingClientRect().bottom;
      const out = el.classList.contains("fxm-done") ? clamp((edge - b) / edge, 0, 1) : 0;
      const o = out * out * (3 - 2 * out);
      const prev = el.__fxmOut || 0;
      if (Math.abs(o - prev) < 0.003 && !(o === 0 && prev !== 0)) return;
      el.__fxmOut = o;
      if (o > 0) { el.classList.add("fxm-exit"); el.style.setProperty("--fxm-out", o.toFixed(3)); }
      else { el.classList.remove("fxm-exit"); el.style.removeProperty("--fxm-out"); }
    });
    if (pending.size) sweepSoon();
  }
  let sweepT = 0;
  function sweepSoon() { clearTimeout(sweepT); sweepT = setTimeout(sweep, 120); }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);

  /* ------------------------------------------------------------------ */
  /* Wire up                                                              */
  /* ------------------------------------------------------------------ */
  const HEADS = "#heroDisplay, #ctaDisplay, .v89-section-title";
  const LABELS = "#v89HeroWindow, .v89-metric-tag, .v89-step-status, .v89-cd-kicker";
  const CARDS = ".v89-card, .v89-step-card, .faq-item";

  function scan() {
    document.querySelectorAll(HEADS).forEach(registerHead);
    document.querySelectorAll(LABELS).forEach(registerScramble);
    document.querySelectorAll(CARDS).forEach(registerCard);
  }
  scan();

  const faqList = document.getElementById("faqList");
  if (faqList) new MutationObserver(() => faqList.querySelectorAll(".faq-item").forEach(registerCard)).observe(faqList, { childList: true });

  const introWasOn = root.classList.contains("v89-intro-active");
  if (introWasOn) {
    const rootMO = new MutationObserver(() => {
      if (root.classList.contains("v89-intro-active")) return;
      rootMO.disconnect();
      headObs.forEach((_, host) => maybePlayHead(host));
      sweep();
      document.querySelectorAll(LABELS).forEach((el) => {
        if (el.__fxmScrWait) { el.__fxmScrWait = false; scrIO.unobserve(el); scrIO.observe(el); }
      });
    });
    rootMO.observe(root, { attributes: true, attributeFilter: ["class"] });
    runIntro();
  }
})();
