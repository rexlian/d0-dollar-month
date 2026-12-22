/* v91r: photorealistic liquid-chrome orb gliding strictly along the real thin silver
   orbital wire in assets/retro-bg-orbit.webp (pixel-verified spline, zero off-track drift),
   plus aperture intro and closing scroll progress. */
(() => {
  const TAU = Math.PI * 2;
  const IW = 1280, IH = 720;
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Pixel-verified centerline of the main thick liquid-chrome orbital ring in retro-bg-orbit.webp (1280x720):
  // enters upper-right (1288, 128), glides down-left around the left apex (682, 476),
  // and sweeps across the near foreground bottom rail to (1288, 584).
  const RAW = [
    [1288, 128], [1236, 126], [1180, 130], [1118, 144], [1048, 168],
    [974, 200], [900, 240], [830, 288], [766, 344], [714, 404],
    [684, 456], [682, 496], [706, 530], [754, 558], [822, 580],
    [904, 594], [998, 602], [1096, 603], [1192, 598], [1288, 584],
  ];
  const CTRL = RAW.map(([x, y]) => [x / IW, y / IH]);

  // Centripetal Catmull-Rom resampled by arc length for silky constant-speed gliding
  function buildPath(ctrl) {
    const pts = [ctrl[0]].concat(ctrl, [ctrl[ctrl.length - 1]]);
    const out = [];
    for (let i = 1; i < pts.length - 2; i++) {
      const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2];
      const tj = (ti, a, b) => ti + Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.5);
      const t0 = 0, t1 = tj(t0, p0, p1), t2 = tj(t1, p1, p2), t3 = tj(t2, p2, p3);
      const N = 20;
      for (let s = 0; s < N; s++) {
        const t = t1 + (t2 - t1) * (s / N);
        const lp = (a, b, ta, tb) => {
          const w = (tb - t) / (tb - ta || 1e-9);
          return [a[0] * w + b[0] * (1 - w), a[1] * w + b[1] * (1 - w)];
        };
        const a1 = lp(p0, p1, t0, t1), a2 = lp(p1, p2, t1, t2), a3 = lp(p2, p3, t2, t3);
        const b1 = lp(a1, a2, t0, t2), b2 = lp(a2, a3, t1, t3);
        out.push(lp(b1, b2, t1, t2));
      }
    }
    out.push(ctrl[ctrl.length - 1]);
    const cum = [0];
    for (let i = 1; i < out.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    }
    return { pts: out, cum, len: cum[cum.length - 1] };
  }
  const PATH = buildPath(CTRL);

  function at(u) {
    const target = Math.max(0, Math.min(1, u)) * PATH.len;
    let lo = 0, hi = PATH.cum.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (PATH.cum[m] < target) lo = m + 1; else hi = m;
    }
    const i = Math.max(1, lo);
    const a = PATH.pts[i - 1], b = PATH.pts[i];
    const seg = PATH.cum[i] - PATH.cum[i - 1] || 1;
    const f = (target - PATH.cum[i - 1]) / seg;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }

  // Stop & hide the old video element so the sharp retro-bg-orbit.webp leads
  const video = document.getElementById("v89BgVideo");
  if (video) {
    try { video.pause(); } catch (e) {}
    video.style.display = "none";
  }

  // Intro aperture lifecycle (same smooth timing, independent of video)
  const intro = document.getElementById("v89Intro");
  const root = document.documentElement;
  const introOn = !!intro && root.classList.contains("v89-intro-active");
  if (intro && !introOn) intro.remove();

  let introDone = !introOn;
  function reveal(ms) {
    root.classList.add("v89-intro-reveal");
    setTimeout(() => root.classList.remove("v89-intro-reveal"), ms);
  }
  function finishIntro(skipped) {
    if (introDone) return;
    introDone = true;
    root.classList.remove("v89-intro-active");
    if (intro) intro.remove();
    if (skipped) root.classList.add("v89-intro-boot");
    reveal(2000);
    if (skipped) setTimeout(() => root.classList.remove("v89-intro-boot"), 2000);
  }
  if (introOn) {
    root.classList.add("v89-intro-active");
    intro.addEventListener("click", () => finishIntro(true));
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") finishIntro(true); });
    setTimeout(() => finishIntro(false), 1750);
    setTimeout(() => root.classList.remove("v89-intro-iris-out"), 2400);
  } else if (!reduce) {
    reveal(1600);
  }

  // Closing progress drives --v89-close + sticky topbar scrolled backdrop state
  const topbar = document.querySelector(".v89-topbar");
  function closingProgress() {
    const cta = document.getElementById("cta");
    if (!cta) return 0;
    const top = cta.getBoundingClientRect().top;
    const vh = window.innerHeight;
    const x = Math.max(0, Math.min(1, (vh * 0.92 - top) / (vh * 0.62)));
    return x * x * (3 - 2 * x);
  }
  let shownClose = -1, closeQueued = false;
  function updateClose() {
    closeQueued = false;
    if (topbar) {
      const scrolled = window.scrollY > 24;
      topbar.classList.toggle("is-scrolled", scrolled);
      document.body.classList.toggle("is-scrolled", scrolled);
    }
    const c = closingProgress();
    if (Math.abs(c - shownClose) > 0.002) {
      shownClose = c;
      document.body.style.setProperty("--v89-close", c.toFixed(3));
    }
  }
  const scheduleClose = () => { if (!closeQueued) { closeQueued = true; requestAnimationFrame(updateClose); } };
  window.addEventListener("scroll", scheduleClose, { passive: true });
  window.addEventListener("resize", scheduleClose);
  updateClose();

  // Exact canvas orbital sphere locked onto .retro-bg-image mapping
  const canvas = document.getElementById("orbitBg");
  const imgEl = document.querySelector(".retro-bg-image");
  if (!canvas || !imgEl) return;
  canvas.style.display = "block";
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const pct = (v, total) => {
    v = (v || "").trim();
    if (v.endsWith("%")) return parseFloat(v) / 100;
    if (v.endsWith("px")) return total ? parseFloat(v) / total : 0;
    return 0.5;
  };
  let W = 0, H = 0, dpr = 1;
  const map = { ox: 0, oy: 0, sw: 1, sh: 1 };

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = canvas.clientWidth || imgEl.clientWidth || window.innerWidth;
    const bh = canvas.clientHeight || imgEl.clientHeight || window.innerHeight;
    if (!bw || !bh) return;
    W = bw; H = bh;
    canvas.width = Math.round(bw * dpr);
    canvas.height = Math.round(bh * dpr);
    const cs = getComputedStyle(imgEl);
    const size = cs.backgroundSize.split(" ");
    const s0 = size[0], s1 = size[1] || "auto";
    let sw, sh;
    if (s0 === "cover") {
      const sc = Math.max(bw / IW, bh / IH);
      sw = IW * sc; sh = IH * sc;
    } else if (s0 === "contain") {
      const sc = Math.min(bw / IW, bh / IH);
      sw = IW * sc; sh = IH * sc;
    } else {
      sw = s0.endsWith("%") ? bw * parseFloat(s0) / 100 : (s0 === "auto" ? 0 : parseFloat(s0));
      sh = s1.endsWith("%") ? bh * parseFloat(s1) / 100 : (s1 === "auto" ? 0 : parseFloat(s1));
      if (!sw) sw = sh * IW / IH;
      if (!sh) sh = sw * IH / IW;
    }
    const pos = cs.backgroundPosition.split(" ");
    map.sw = sw; map.sh = sh;
    map.ox = (bw - sw) * pct(pos[0], bw - sw);
    map.oy = (bh - sh) * pct(pos[1] || "50%", bh - sh);
  }
  const sx = (u) => map.ox + u * map.sw;
  const sy = (v) => map.oy + v * map.sh;
  resize();
  window.addEventListener("resize", resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(imgEl);

  // Load the crisp HD mirror-chrome sphere sprite extracted from the original artwork
  const orbImg = new Image();
  let orbReady = false;
  orbImg.onload = () => { orbReady = true; };
  orbImg.src = "./assets/chrome-orb.webp?v=91t";

  // Pre-seeded fine silver stardust grains trailing behind the sphere strictly along the ring
  const trailGrains = Array.from({ length: 48 }, (_, i) => {
    const f = (i + 1) / 48;
    const spread = ((((i * 73) % 100) / 100) - 0.5) * 2;
    return { f, spread, r: 0.7 + (((i * 41) % 100) / 100) * 1.4, ph: i * 1.7 };
  });

  function drawWake(u, R, alpha, now) {
    if (alpha <= 0.01) return;
    ctx.save();
    // 1. Soft silver-violet comet glow hugging the ring groove behind the orb
    const STEPS = 28;
    ctx.lineCap = "round";
    for (let i = STEPS; i >= 1; i--) {
      const u1 = u - i * 0.0046;
      const u0 = u - (i - 1) * 0.0046;
      if (u1 < 0) continue;
      const [a0, b0] = at(u0);
      const [a1, b1] = at(u1);
      const k = 1 - i / STEPS;
      ctx.strokeStyle = `rgba(232, 224, 255, ${(alpha * k * k * 0.34).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, R * 0.34 * k * k);
      ctx.beginPath();
      ctx.moveTo(sx(a0), sy(b0));
      ctx.lineTo(sx(a1), sy(b1));
      ctx.stroke();
    }
    // 2. Fine sparkling silver stardust ribbon along the ring tangent (echoing original video)
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < trailGrains.length; i++) {
      const g = trailGrains[i];
      const ug = u - 0.014 - g.f * 0.14;
      if (ug < 0.005) continue;
      const [pu, pv] = at(ug);
      const [pu2, pv2] = at(Math.min(1, ug + 0.004));
      const x = sx(pu), y = sy(pv);
      const dx = sx(pu2) - x, dy = sy(pv2) - y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const width = R * (0.16 + 0.36 * g.f);
      const px = x + nx * g.spread * width;
      const py = y + ny * g.spread * width;
      const fade = (1 - g.f) * (1 - g.f);
      const tw = 0.55 + 0.45 * Math.sin(now * 0.006 + g.ph);
      ctx.fillStyle = `rgba(248, 244, 255, ${(alpha * fade * tw * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, g.r * (0.75 + 0.45 * (1 - g.f)), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawChromeSphere(x, y, r, alpha) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Subtle contact drop shadow seating the heavy steel marble onto the chrome track
    const sh = ctx.createRadialGradient(x + r * 0.08, y + r * 0.24, r * 0.25, x + r * 0.08, y + r * 0.24, r * 1.38);
    sh.addColorStop(0, "rgba(4, 2, 12, 0.62)");
    sh.addColorStop(0.65, "rgba(6, 3, 18, 0.22)");
    sh.addColorStop(1, "rgba(6, 3, 18, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(x + r * 0.08, y + r * 0.24, r * 1.38, 0, TAU);
    ctx.fill();

    // 2. Soft silver-violet atmospheric rim glow
    const halo = ctx.createRadialGradient(x, y, r * 0.72, x, y, r * 1.9);
    halo.addColorStop(0, "rgba(218, 198, 255, 0.28)");
    halo.addColorStop(0.55, "rgba(154, 96, 255, 0.10)");
    halo.addColorStop(1, "rgba(115, 97, 255, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.9, 0, TAU);
    ctx.fill();

    // 3. Draw the real HD 3D mirror-chrome sphere sprite (with crisp circular fallback before load)
    if (orbReady) {
      const sz = r * 2.22; // accounts for the 16px clean margin in the 256px sprite
      ctx.drawImage(orbImg, x - sz / 2, y - sz / 2, sz, sz);
    } else {
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.08, x, y, r);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.35, "#a8a2bc");
      g.addColorStop(0.7, "#1b102e");
      g.addColorStop(1, "#0a0616");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  // Deterministic orb-dissolve sparks that scatter gracefully from the chrome orb as closing begins
  const orbSparks = Array.from({ length: 34 }, (_, idx) => {
    const a = (idx / 34) * TAU + (idx % 5) * 0.19;
    return {
      a,
      rad: 0.3 + ((idx * 37) % 100) / 100 * 0.9,
      spread: 0.5 + ((idx * 53) % 100) / 100 * 1.1,
      sz: 1.4 + ((idx * 29) % 100) / 100 * 2.2,
      violet: idx % 3 !== 0,
    };
  });

  function drawOrbDissolve(x, y, r, dissolve, alpha) {
    if (dissolve <= 0.01 || alpha <= 0.01) return;
    const endFade = 1 - Math.max(0, Math.min(1, (dissolve - 0.72) / 0.28));
    if (endFade <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const tx = W * 0.50, ty = H * 0.43;
    for (let i = 0; i < orbSparks.length; i++) {
      const s = orbSparks[i];
      const e = dissolve * dissolve * (3 - 2 * dissolve);
      const px = x + Math.cos(s.a) * r * (s.rad + e * 4.2 * s.spread) + (tx - x) * e * 0.42;
      const py = y + Math.sin(s.a) * r * (s.rad + e * 4.2 * s.spread) + (ty - y) * e * 0.42;
      const al = Math.min(1, alpha * Math.sin(Math.min(1, dissolve) * Math.PI) * endFade * 0.9);
      const gr = ctx.createRadialGradient(px, py, 0, px, py, s.sz * 2.6);
      gr.addColorStop(0, "rgba(255,255,255," + al.toFixed(3) + ")");
      gr.addColorStop(0.45, (s.violet ? "rgba(182,148,255," : "rgba(246,210,158,") + (al * 0.55).toFixed(3) + ")");
      gr.addColorStop(1, "rgba(162,74,255,0)");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(px, py, s.sz * 2.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  let forcedU = null;
  window.__orbitSetU = (val) => { forcedU = typeof val === "number" ? val : null; };

  const PERIOD = 13.5; // seconds per smooth unidirectional pass
  const PAUSE = 0.08;  // gentle pause behind ring before re-emerging
  const t0 = performance.now();

  function frame(now) {
    if (document.hidden || shownClose > 0.995) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      requestAnimationFrame(frame);
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    let u, edgeAlpha = 1;
    if (forcedU !== null) {
      u = Math.max(0, Math.min(1, forcedU));
    } else if (reduce) {
      u = 0.36;
    } else {
      const cyc = (((now - t0) / 1000) / PERIOD) % (1 + PAUSE);
      if (cyc > 1) {
        requestAnimationFrame(frame);
        return;
      }
      u = cyc;
      const fadeIn = Math.min(1, u / 0.07);
      const fadeOut = Math.min(1, (1 - u) / 0.06);
      edgeAlpha = fadeIn * fadeIn * (3 - 2 * fadeIn) * fadeOut * fadeOut * (3 - 2 * fadeOut);
    }

    const mobile = window.innerWidth <= 860;
    // Perspective scaling along the tilted thick chrome ring: sleeker on upper back rail, fuller on near front rail
    const persp = 0.82 + 0.34 * u;
    const R = Math.max(18, (mobile ? 0.042 : 0.036) * map.sw * persp);

    const dissolve = Math.max(0, shownClose);
    const solidMul = Math.max(0, 1 - dissolve * 1.35);
    const [pu, pv] = at(u);
    const ox = sx(pu), oy = sy(pv);

    if (solidMul > 0.01) {
      drawWake(u, R, edgeAlpha * solidMul, now);
      drawChromeSphere(ox, oy, R, edgeAlpha * solidMul);
    }
    if (dissolve > 0.02) {
      drawOrbDissolve(ox, oy, R, dissolve, edgeAlpha);
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
