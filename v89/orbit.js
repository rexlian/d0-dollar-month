/* v89k: lustrous metallic sphere gliding along the REAL thin orbital arc painted in
   assets/retro-bg-orbit.webp. No synthetic ring is drawn.
   The canvas lives inside .retro-bg-drift, so it inherits the background's parallax,
   scroll drift and breathing transforms; arc points (image px, 1280x720) are mapped
   through the same background-size / background-position as .retro-bg-image. */
(() => {
  const TAU = Math.PI * 2;
  const IW = 1280, IH = 720;
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Traced from the thin orbit line in retro-bg-orbit.webp (image px).
  const UP = [[1270,116],[1240,111],[1210,112],[1180,115],[1150,120],[1120,127],[1090,136],[1060,146],[1030,157],[1000,170],[970,183],[940,201],[910,216],[880,233],[850,270],[820,271],[800,284],[780,299],[770,307],[740,332],[720,351],[691,363],[671,371],[651,380],[631,390],[611,401],[591,412],[571,425],[551,440],[531,457],[511,478],[491,505],[479,535],[478,547]];
  const LO = [[479,560],[491,587],[511,607],[531,620],[551,630],[571,638],[591,646],[611,650],[631,654],[651,658],[671,662],[691,666],[700,667],[720,670],[760,679],[780,682],[800,677],[820,678],[850,679],[880,679],[900,672],[950,674],[1000,675],[1050,669],[1100,661],[1150,645],[1200,631],[1250,616],[1270,608]];
  const CTRL = UP.concat(LO).map(([x, y]) => [x / IW, y / IH]);

  // centripetal Catmull-Rom through control points, arc-length resampled
  function buildPath(ctrl) {
    const pts = [ctrl[0]].concat(ctrl, [ctrl[ctrl.length - 1]]);
    const out = [];
    for (let i = 1; i < pts.length - 2; i++) {
      const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2];
      const tj = (ti, a, b) => ti + Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.5);
      const t0 = 0, t1 = tj(t0, p0, p1), t2 = tj(t1, p1, p2), t3 = tj(t2, p2, p3);
      const N = 24;
      for (let s = 0; s < N; s++) {
        const t = t1 + (t2 - t1) * (s / N);
        const lp = (a, b, ta, tb) => { const w = (tb - t) / (tb - ta || 1e-9); return [a[0] * w + b[0] * (1 - w), a[1] * w + b[1] * (1 - w)]; };
        const a1 = lp(p0, p1, t0, t1), a2 = lp(p1, p2, t1, t2), a3 = lp(p2, p3, t2, t3);
        const b1 = lp(a1, a2, t0, t2), b2 = lp(a2, a3, t1, t3);
        out.push(lp(b1, b2, t1, t2));
      }
    }
    out.push(ctrl[ctrl.length - 1]);
    const cum = [0];
    for (let i = 1; i < out.length; i++) cum.push(cum[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    return { pts: out, cum, len: cum[cum.length - 1] };
  }
  const PATH = buildPath(CTRL);
  function at(u) { // u in [0,1] along arc length
    const target = Math.max(0, Math.min(1, u)) * PATH.len;
    let lo = 0, hi = PATH.cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (PATH.cum[m] < target) lo = m + 1; else hi = m; }
    const i = Math.max(1, lo);
    const a = PATH.pts[i - 1], b = PATH.pts[i];
    const seg = PATH.cum[i] - PATH.cum[i - 1] || 1;
    const f = (target - PATH.cum[i - 1]) / seg;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }

  const canvas = document.getElementById("orbitBg");
  const drift = document.querySelector(".retro-bg-drift");
  const imgEl = document.querySelector(".retro-bg-image");
  if (!canvas || !drift || !imgEl) return;
  drift.appendChild(canvas); // lock to the background's transforms
  const ctx = canvas.getContext("2d");

  const pct = (v, total) => { v = (v || "").trim(); if (v.endsWith("%")) return parseFloat(v) / 100; if (v.endsWith("px")) return total ? parseFloat(v) / total : 0; return 0.5; };
  let W = 0, H = 0, dpr = 1;
  const map = { ox: 0, oy: 0, sw: 1, sh: 1 };
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = canvas.clientWidth || imgEl.clientWidth, bh = canvas.clientHeight || imgEl.clientHeight;
    W = bw; H = bh;
    canvas.width = Math.round(bw * dpr); canvas.height = Math.round(bh * dpr);
    const cs = getComputedStyle(imgEl);
    const size = cs.backgroundSize.split(" ");
    const s0 = size[0], s1 = size[1] || "auto";
    let sw, sh;
    if (s0 === "cover") { const sc = Math.max(bw / IW, bh / IH); sw = IW * sc; sh = IH * sc; }
    else if (s0 === "contain") { const sc = Math.min(bw / IW, bh / IH); sw = IW * sc; sh = IH * sc; }
    else {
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

  function drawSphere(x, y, r, alpha) {
    if (alpha <= 0.002) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const halo = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 2.8);
    halo.addColorStop(0, "rgba(196, 181, 253, 0.30)");
    halo.addColorStop(1, "rgba(124, 58, 237, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, y, r * 2.8, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
    const body = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.04, x + r * 0.05, y + r * 0.1, r * 1.2);
    body.addColorStop(0, "#ffffff");
    body.addColorStop(0.10, "#d9d8e4");
    body.addColorStop(0.30, "#7d7b90");
    body.addColorStop(0.52, "#26243a");
    body.addColorStop(0.74, "#3a3456");
    body.addColorStop(0.90, "#5b4a86");
    body.addColorStop(1, "#120e22");
    ctx.fillStyle = body; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    // reflected horizon band of the background (violet -> warm)
    const hz = ctx.createLinearGradient(x, y - r * 0.05, x, y + r * 0.7);
    hz.addColorStop(0, "rgba(167,139,250,0)");
    hz.addColorStop(0.5, "rgba(196, 170, 240, 0.26)");
    hz.addColorStop(1, "rgba(243, 200, 170, 0.10)");
    ctx.fillStyle = hz; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    const sp = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, 0, x - r * 0.4, y - r * 0.45, r * 0.30);
    sp.addColorStop(0, "rgba(255,255,255,1)");
    sp.addColorStop(0.4, "rgba(255,255,255,0.45)");
    sp.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sp; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    const rim = ctx.createRadialGradient(x + r * 0.6, y + r * 0.62, r * 0.55, x + r * 0.6, y + r * 0.62, r * 1.05);
    rim.addColorStop(0, "rgba(139, 92, 246, 0)");
    rim.addColorStop(0.8, "rgba(167, 139, 250, 0.55)");
    rim.addColorStop(1, "rgba(226, 220, 255, 0.9)");
    ctx.fillStyle = rim; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
  }

  function drawTrail(u, dir, R, alpha) {
    const N = 40;
    for (let i = N; i >= 1; i--) {
      const uu = u - dir * i * 0.0045;
      if (uu < 0 || uu > 1) continue;
      const [pu, pv] = at(uu);
      const k = 1 - i / N;
      ctx.globalAlpha = alpha * k * k * 0.7;
      ctx.fillStyle = i % 6 === 0 ? "#f3ddb4" : (i % 2 ? "#e4ddff" : "#ffffff");
      ctx.beginPath(); ctx.arc(sx(pu), sy(pv), Math.max(0.4, R * 0.11 * k + 0.3), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // motion: ping-pong along the arc with eased ends
  const ease = (x) => x * x * (3 - 2 * x);
  function pingpong(t, period) {
    const p = ((t / period) % 2 + 2) % 2;
    return p < 1 ? { u: ease(p), dir: 1 } : { u: ease(2 - p), dir: -1 };
  }

  const intro = document.getElementById("v89Intro");
  const params = new URLSearchParams(location.search);
  const introOn = !!intro && params.get("nointro") !== "1";
  if (intro && !introOn) intro.remove();

  let bottomVis = 0;
  function bottomProgress() {
    const cta = document.getElementById("cta");
    if (!cta) return 0;
    const top = cta.getBoundingClientRect().top;
    const vh = window.innerHeight;
    return Math.max(0, Math.min(1, (vh * 0.95 - top) / (vh * 0.6)));
  }

  const start = performance.now();
  const INTRO_SWEEP = 1700, INTRO_HOLD = 2000;
  let introDone = !introOn;
  let introFade = introOn ? 1 : 0;
  function finishIntro() {
    if (introDone) return;
    introDone = true;
    intro.classList.add("is-out");
    document.documentElement.classList.remove("v89-intro-active");
    setTimeout(() => intro.remove(), 650);
  }
  if (introOn) {
    document.documentElement.classList.add("v89-intro-active");
    intro.addEventListener("click", finishIntro);
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") finishIntro(); });
    setTimeout(finishIntro, 6000);
  }

  let last = performance.now();
  function frame(now) {
    const el = now - start;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const bp = bottomProgress();
    bottomVis += (bp - bottomVis) * Math.min(1, dt * 5);
    if (introDone && introFade > 0) introFade = Math.max(0, introFade - dt / 0.6);
    const alpha = Math.max(bottomVis, introDone ? 0 : 1, introFade * (introDone ? 1 : 0));
    canvas.style.opacity = alpha.toFixed(3);
    document.body.classList.toggle("v89-bottom-orbit", bp > 0.02 || bottomVis > 0.02);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (alpha > 0.003) {
      const mobile = window.innerWidth <= 860;
      const R = Math.max(7, (mobile ? 0.017 : 0.0165) * map.sw);
      let u, dir, a = 1;
      if (!introDone || introFade > 0) {
        // intro: sweep from the upper-right end of the arc, around the left tip, to the lower arc
        const s = ease(Math.min(1, el / INTRO_SWEEP));
        u = 0.06 + s * 0.62; dir = 1;
        a = Math.min(1, el / 350);
        if (el >= INTRO_HOLD) finishIntro();
        if (introDone) { // fading out: continue drifting slowly
          const m = pingpong((now - start) / 1000, 11);
          u = m.u; dir = m.dir;
        }
      } else {
        const m = reduce ? { u: 0.42, dir: 1 } : pingpong((now - start) / 1000, 11);
        u = m.u; dir = m.dir;
      }
      drawTrail(u, dir, R, a);
      const [pu, pv] = at(u);
      drawSphere(sx(pu), sy(pv), R, a);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
