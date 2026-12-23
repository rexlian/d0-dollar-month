// fx-card.js: member pass (ray-traced black plate that turns with its own light) and the coin burst
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- pass ----------
     assets/pass/NN.webp is the front lit for a turn of -NN degrees, 02 to 20. The card swings between those two angles
     and the canvas shows the matching frame, blending neighbours, so highlights travel the way they do on real metal. */
  const NEAR = 2, FAR = 20, MID = (NEAR + FAR) / 2, SWING = (FAR - NEAR) / 2, PERIOD = 15000;
  // phones hold every other frame in memory; the blend hides the difference
  const STEP = window.matchMedia("(max-width: 768px)").matches ? 2 : 1;
  const card = document.getElementById("passCard");
  const faces = new Set();
  let frames = null, raf = 0, clock = 0, last = 0, held = null;

  function load() {
    if (load.started || reduce) return;
    load.started = true;
    const list = [];
    for (let n = NEAR; n <= FAR; n += STEP) {
      const im = new Image();
      im.src = `./assets/pass/${String(n).padStart(2, "0")}.webp?v=106a`;
      list.push(im.decode().then(() => im));
    }
    // a failed frame leaves the still picture from fx-card.css in place
    Promise.all(list).then((all) => { frames = all; wake(); }, () => {});
  }

  function paint(face, at) {
    const i = Math.min(frames.length - 1, Math.floor(at)), mix = at - i;
    const x = face.ctx;
    x.imageSmoothingQuality = "high";
    x.globalAlpha = 1;
    x.globalCompositeOperation = "copy";
    x.drawImage(frames[i], 0, 0, face.el.width, face.el.height);
    if (mix > 0.004 && frames[i + 1]) {
      // a cross-fade that keeps the plate opaque: only colour changes, the edge does not thin out
      x.globalCompositeOperation = "source-atop";
      x.globalAlpha = mix;
      x.drawImage(frames[i + 1], 0, 0, face.el.width, face.el.height);
    }
  }

  function tick(now) {
    raf = 0;
    clock += Math.min(50, now - last);
    last = now;
    const deg = held ?? MID + SWING * Math.sin((clock / PERIOD) * Math.PI * 2);
    let busy = false;
    for (const face of faces) {
      if (!face.el.isConnected) { face.io?.disconnect(); faces.delete(face); continue; }
      // behind a dialog the hero pass is a blur: leave the frames to the one in front
      if (!face.seen || (document.documentElement.classList.contains("dlg-lock") && !face.card.closest(".dlg")) || face.card.classList.contains("is-flipped")) continue;
      busy = true;
      face.card.style.setProperty("--yaw", (-deg).toFixed(3) + "deg");
      paint(face, (deg - NEAR) / STEP);
      face.el.parentElement.classList.add("is-live");
    }
    if (busy) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (raf || !frames) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function mount(root) {
    const front = root.querySelector(".pass-front");
    if (!front) return;
    front.querySelector(".fxc-face")?.remove();
    const el = document.createElement("canvas");
    el.className = "fxc-face";
    el.width = 1120; el.height = 722;
    el.setAttribute("aria-hidden", "true");
    front.prepend(el);
    const face = { el, card: root, ctx: el.getContext("2d"), seen: true };
    faces.add(face);
    if ("IntersectionObserver" in window) {
      face.io = new IntersectionObserver((entries) => {
        face.seen = entries[entries.length - 1].isIntersecting;
        if (face.seen) { load(); wake(); }
      }, { rootMargin: "600px 0px" });
      face.io.observe(root);
    } else load();
    new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ["class"] });
    wake();
  }
  new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  // hold(deg) freezes the turn for screenshots, hold(null) lets it go
  // fit(root, px): how wide the plate is on screen, so it is scaled down once, properly, and stays crisp
  function fit(root, px) {
    for (const face of faces) {
      if (face.card !== root) continue;
      const w = Math.min(1120, Math.round(px * 1.4 * Math.min(2, window.devicePixelRatio || 1)));
      if (face.el.width === w) return;
      face.el.width = w;
      face.el.height = Math.round((w * 722) / 1120);
      if (frames) paint(face, ((held ?? MID + SWING * Math.sin((clock / PERIOD) * Math.PI * 2)) - NEAR) / STEP);
    }
  }
  window.__fxPass = { mount, fit, hold: (deg) => { held = deg; }, get ready() { return !!frames; } };

  if (card) {
    const rim = document.createElement("span");
    rim.className = "fxc-rim";
    rim.setAttribute("aria-hidden", "true");
    card.querySelector(".pass-back").append(rim);
    mount(card);
  }

  /* ---------- coin & celebration burst ---------- */
  const MAX_ALIVE = 72;
  let alive = 0;

  function burst(x, y, opts) {
    const big = opts && opts.celebrate;
    if (alive >= MAX_ALIVE) return;
    const host = document.createElement("div");
    host.className = "fxc-burst";
    host.setAttribute("aria-hidden", "true");
    document.body.appendChild(host);

    const coinN = reduce ? 2 : (big ? 14 : 8);
    const sparkN = reduce ? 2 : (big ? 18 : 6);
    const parts = [];
    const sparkColors = ["#fff7ed", "#f6d29e", "#8b5cf6", "#e86fb4", "#c4b5fd", "#ffffff"];

    for (let i = 0; i < coinN + sparkN; i++) {
      const isCoin = i < coinN;
      const el = document.createElement("span");
      el.className = "fxc-p " + (isCoin ? "fxc-coin" : "fxc-spark");
      const size = isCoin ? (big ? 18 + Math.random() * 8 : 17 + Math.random() * 7) : (big ? 4 + Math.random() * 6 : 3 + Math.random() * 4);
      el.style.setProperty("--s", size.toFixed(1) + "px");
      if (isCoin) el.textContent = "$";
      else el.style.setProperty("--c", sparkColors[i % sparkColors.length]);
      host.appendChild(el);

      const ang = big
        ? -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.55
        : -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      const speed = reduce ? 0 : (big ? (isCoin ? 460 : 540) : (isCoin ? 420 : 480)) + Math.random() * (big ? 380 : 300);
      parts.push({
        el, isCoin,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - (isCoin ? 70 : 20),
        rot: Math.random() * 360,
        vr: (Math.random() - 0.5) * 540,
        spin: Math.random() * Math.PI * 2,
        vs: (isCoin ? 9 : 0) + Math.random() * 7,
        life: (reduce ? 0.6 : (big ? 0.95 : 0.75)) + Math.random() * 0.3,
        edge: false,
      });
    }
    alive += parts.length;

    const G = reduce ? 0 : (big ? 1150 : 1250);
    const start = performance.now();
    let last = start;

    function frame(now) {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const t = (now - start) / 1000;
      let live = 0;
      for (const p of parts) {
        if (t >= p.life) {
          if (p.el.isConnected) p.el.remove();
          continue;
        }
        live++;
        p.vy += G * dt;
        p.vx *= 0.985;
        p.rot += p.vr * dt;
        p.spin += p.vs * dt;
        const k = t / p.life;
        const px = p.vx * t * (reduce ? 0 : 1);
        const py = (p.vy - G * t / 2) * t;
        const fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        const pop = k < 0.12 ? 0.4 + (k / 0.12) * 0.6 : 1;
        let sx = 1;
        if (p.isCoin) {
          sx = Math.cos(p.spin);
          const edge = Math.abs(sx) < 0.22;
          if (edge !== p.edge) { p.edge = edge; p.el.classList.toggle("is-edge", edge); }
          sx = Math.max(Math.abs(sx), 0.16) * Math.sign(sx || 1);
        }
        p.el.style.transform =
          `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${p.rot.toFixed(1)}deg) scale(${(sx * pop).toFixed(3)}, ${pop.toFixed(3)})`;
        p.el.style.opacity = fade.toFixed(3);
      }
      if (live) requestAnimationFrame(frame);
      else {
        alive -= parts.length;
        host.remove();
      }
    }
    host.style.transform = `translate(${x}px, ${y}px)`;
    requestAnimationFrame(frame);
  }

  window.__fxCelebrate = (anchorEl) => {
    const r = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
    const cx = r && r.width ? r.left + r.width / 2 : window.innerWidth / 2;
    const cy = r && r.height ? r.top + r.height * 0.48 : window.innerHeight * 0.45;
    burst(cx, cy, { celebrate: true });
    if (!reduce) {
      setTimeout(() => burst(cx - 56, cy + 12, { celebrate: false }), 160);
      setTimeout(() => burst(cx + 56, cy + 12, { celebrate: false }), 280);
    }
  };

  function pointFor(e, el) {
    if (e.detail > 0 && (e.clientX || e.clientY)) return [e.clientX, e.clientY];
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }

  const CTA_SEL = "#passCard, [data-open-join], .v89-btn-primary, .btn-primary";
  document.addEventListener("click", (e) => {
    const el = e.target instanceof Element ? e.target.closest(CTA_SEL) : null;
    if (!el || el.disabled || el.closest("[hidden]")) return;
    const [x, y] = pointFor(e, el);
    burst(x, y);
  }, { capture: true, passive: true });
})();
