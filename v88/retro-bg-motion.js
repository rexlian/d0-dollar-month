/* v88b: living 1980 planetary-horizon backdrop.
   Overlay canvas (mix-blend-mode: screen) locked to the painted retro-bg-horizon image:
   - solar limb corona shimmer travelling along the cobalt -> orange horizon arc
   - optical cross-diffraction breathing + halation on the signature 4-point star
   - two depth layers of sparse drifting micro-stars with gentle twinkle
   Shares the image's cinematic drift / pointer parallax (canvas is a child of .retro-bg-image),
   and inherits its scroll fade into #020308. No wavy silk. */
(() => {
  const host = document.querySelector(".retro-bg-image");
  if (!host) return;
  const canvas = document.createElement("canvas");
  canvas.className = "retro-bg-fx";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IMG_W = 1280, IMG_H = 720;
  const STAR = { x: 1033.2, y: 336.8 };
  const rimY = (x) => ((-1.3244962296501736e-7 * x + 0.0006121759750272166) * x - 0.9803437371563167) * x + 983.600707873346;

  let W = 0, H = 0, dpr = 1;
  let map = { bx: 0, by: 0, s: 1 };

  function computeMap() {
    const ew = host.clientWidth, eh = host.clientHeight;
    const mobile = window.innerWidth <= 860;
    let bw, bh, bx, by;
    if (mobile) {
      bw = 560; bh = bw * IMG_H / IMG_W;
      bx = (ew - bw) + 30;
      by = (eh - bh) - 30;
    } else {
      bh = eh * 1.18; bw = bh * IMG_W / IMG_H;
      bx = (ew - bw) + 218;        // background-position: calc(100% + 218px)
      by = (eh - bh) * 0.44;       // background-position: 44%
    }
    map = { bx, by, s: bw / IMG_W };
  }
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = host.clientWidth; H = host.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    computeMap();
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });

  let seed = 1980;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const mkStars = (n, rMin, rMax, aMin, aMax) => Array.from({ length: n }, () => ({
    x: rnd(), y: rnd(), r: rMin + rnd() * (rMax - rMin), a: aMin + rnd() * (aMax - aMin),
    ph: rnd() * Math.PI * 2, sp: 0.35 + rnd() * 0.9, warm: rnd() < 0.18,
  }));
  const farStars = mkStars(70, 0.45, 0.8, 0.18, 0.42);
  const nearStars = mkStars(34, 0.8, 1.35, 0.30, 0.62);

  let mx = 0, my = 0, tmx = 0, tmy = 0;
  window.addEventListener("pointermove", (e) => {
    tmx = (e.clientX / window.innerWidth) * 2 - 1;
    tmy = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  const IX = (x) => map.bx + x * map.s;
  const IY = (y) => map.by + y * map.s;

  function rimPath(x0, x1) {
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 10) { const px = IX(x), py = IY(rimY(x)); x === x0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
  }

  const rimSlope = (x) => (3 * -1.3244962296501736e-7 * x + 2 * 0.0006121759750272166) * x - 0.9803437371563167;

  function drawHorizon(t) {
    const s = map.s;
    const x0 = 300, x1 = 1300;
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.42);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    // slow atmospheric breathing of the cobalt dome just above the limb
    rimPath(x0, x1);
    ctx.lineWidth = 60 * s;
    ctx.strokeStyle = "rgba(70, 130, 255, " + (0.025 + 0.025 * pulse) + ")";
    ctx.lineCap = "round";
    ctx.stroke();

    // travelling solar limb flares: elongated warm-white -> amber streaks gliding along the rim
    const flares = [
      { p: (t * 0.040) % 1.35 - 0.18, len: 300, a: 0.62, w: 7 },
      { p: (t * 0.027 + 0.52) % 1.35 - 0.18, len: 190, a: 0.42, w: 5 },
    ];
    for (const f of flares) {
      const N = 48;
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const x = x0 + f.p * (x1 - x0) + (u - 0.5) * f.len;
        if (x < x0 - 20 || x > x1) continue;
        const px = IX(x), py = IY(rimY(x));
        const env = Math.sin(Math.PI * u) ** 1.6;
        const pp = (x - x0) / (x1 - x0);
        const edge = Math.min(1, Math.max(0, pp / 0.10)) * Math.min(1, Math.max(0, (1.02 - pp) / 0.10));
        const a = f.a * env * edge;
        if (a <= 0.004) continue;
        const ang = Math.atan2(rimSlope(x), 1);
        // wide soft halo
        ctx.save();
        ctx.translate(px, py); ctx.rotate(ang);
        const L1 = 34 * s, H1 = (10 + 8 * env) * s;
        ctx.scale(L1, H1);
        let g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, "rgba(255, 190, 120, " + (a * 0.30) + ")");
        g.addColorStop(1, "rgba(255, 120, 50, 0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // thin hot core hugging the limb
        ctx.save();
        ctx.translate(px, py); ctx.rotate(ang);
        const L2 = 26 * s, H2 = f.w * 0.55 * s;
        ctx.scale(L2, H2);
        g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, "rgba(255, 250, 238, " + (a * 0.55) + ")");
        g.addColorStop(0.5, "rgba(255, 214, 160, " + (a * 0.22) + ")");
        g.addColorStop(1, "rgba(255, 170, 90, 0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    // fine corona thread whose intensity ripples along the limb
    rimPath(x0, x1);
    ctx.lineWidth = 1.8 * s;
    ctx.strokeStyle = "rgba(255, 226, 184, " + (0.04 + 0.035 * pulse) + ")";
    ctx.stroke();
    ctx.restore();
  }

  function drawStar(t) {
    const s = map.s;
    const cx = IX(STAR.x), cy = IY(STAR.y);
    const breath = 0.5 + 0.5 * Math.sin(t * 0.9);
    const flick = 0.92 + 0.08 * Math.sin(t * 2.3 + 1.2) * Math.sin(t * 0.77);
    const k = (0.78 + 0.22 * breath) * flick;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const hr = (34 + 10 * breath) * s;
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, hr);
    halo.addColorStop(0, "rgba(214, 232, 255, " + (0.20 * k) + ")");
    halo.addColorStop(0.35, "rgba(150, 196, 255, " + (0.07 * k) + ")");
    halo.addColorStop(1, "rgba(120, 170, 255, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, hr, 0, Math.PI * 2); ctx.fill();
    const spike = (len, wid, ang) => {
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(ang);
      const g = ctx.createLinearGradient(-len, 0, len, 0);
      g.addColorStop(0, "rgba(200, 224, 255, 0)");
      g.addColorStop(0.5, "rgba(240, 248, 255, " + (0.55 * k) + ")");
      g.addColorStop(1, "rgba(200, 224, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-len, 0); ctx.lineTo(0, -wid); ctx.lineTo(len, 0); ctx.lineTo(0, wid);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    spike((46 + 16 * breath) * s, 1.1 * s, 0);
    spike((40 + 14 * breath) * s, 1.0 * s, Math.PI / 2);
    spike((12 + 4 * breath) * s, 0.7 * s, Math.PI / 4);
    spike((12 + 4 * breath) * s, 0.7 * s, -Math.PI / 4);
    const cr = (3.2 + 0.8 * breath) * s;
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
    core.addColorStop(0, "rgba(255, 255, 255, " + (0.85 * k) + ")");
    core.addColorStop(1, "rgba(220, 236, 255, 0)");
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawStars(t, mobile) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const layers = [
      { list: farStars, dx: t * 1.6, dy: t * 0.35, par: 3 },
      { list: nearStars, dx: t * 3.4, dy: t * 0.8, par: 8 },
    ];
    for (const L of layers) {
      for (const st of L.list) {
        let x = (st.x * (W + 40) + L.dx - L.par * mx) % (W + 40); if (x < 0) x += W + 40;
        x -= 20;
        const y = st.y * H + Math.sin(t * 0.2 + st.ph) * 1.5 + (L.dy % 6) - L.par * 0.6 * my;
        let quiet = 1;
        const nx = x / W, ny = y / H;
        if (!mobile) quiet = 0.25 + 0.75 * Math.min(1, Math.max(0, (nx - 0.30) / 0.25));
        else quiet = (ny > 0.36 && ny < 0.78) ? 0.3 : 0.9;
        const tw = 0.55 + 0.45 * Math.sin(t * st.sp + st.ph);
        const a = st.a * tw * quiet;
        if (a < 0.01) continue;
        ctx.fillStyle = st.warm ? "rgba(255, 226, 190, " + a + ")" : "rgba(214, 230, 255, " + a + ")";
        ctx.beginPath(); ctx.arc(x, y, st.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  const start = performance.now();
  let last = start;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = reduce ? 6.0 : (now - start) / 1000;
    mx += (tmx - mx) * Math.min(1, dt * 3.2);
    my += (tmy - my) * Math.min(1, dt * 3.2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const mobile = window.innerWidth <= 860;
    drawStars(t, mobile);
    drawHorizon(t);
    drawStar(t);
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (reduce) window.addEventListener("resize", () => requestAnimationFrame(frame), { passive: true });
})();
