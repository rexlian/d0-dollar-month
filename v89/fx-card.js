// fx-card.js: member pass (ray-traced black plate that turns with its own light) and the coin burst
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- pass ----------
     A folder of frames holds the front lit for a turn of -NN degrees. The card swings between the first and the last angle
     and the canvas shows the matching frame, blending neighbours, so highlights travel the way they do on real metal.
     page: the blasted black plate in the hero. dialog: brushed black titanium, lit to be read small on a dark card. */
  // phones hold every other frame in memory; the blend hides the difference
  const phone = window.matchMedia("(max-width: 768px)").matches;
  const SETS = {
    page: { path: "pass", v: "106a", near: 2, far: 20, step: phone ? 2 : 1, period: 15000 },
    dialog: { path: "pass-dialog", v: "117a", near: 4, far: 18, step: phone ? 2 : 1, period: 10000 }
  };
  const card = document.getElementById("passCard");
  const faces = new Set();
  let raf = 0, clock = 0, last = 0, held = null;

  function load(set) {
    if (set.started || reduce) return;
    set.started = true;
    const list = [];
    for (let n = set.near; n <= set.far; n += set.step) {
      const im = new Image();
      im.src = `./assets/${set.path}/${String(n).padStart(2, "0")}.webp?v=${set.v}`;
      list.push(im.decode().then(() => im));
    }
    // a failed frame leaves the still picture from the stylesheet in place
    Promise.all(list).then((all) => { set.frames = all; wake(); }, () => {});
  }

  const angle = ({ near, far, period }) => held ?? (near + far) / 2 + ((far - near) / 2) * Math.sin((clock / period) * Math.PI * 2);

  function paint(face, deg) {
    const { frames, near, step } = face.set;
    const at = Math.min(frames.length - 1, Math.max(0, (deg - near) / step)), i = Math.floor(at), mix = at - i;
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
    const covered = document.documentElement.classList.contains("dlg-lock");
    let busy = false;
    for (const face of faces) {
      if (!face.el.isConnected) { face.io?.disconnect(); faces.delete(face); continue; }
      // behind a dialog the hero pass is barely there: leave the frames to the one in front
      if (!face.set.frames || !face.seen || (covered && face.set === SETS.page) || face.card.classList.contains("is-flipped")) continue;
      busy = true;
      const deg = angle(face.set);
      face.card.style.setProperty("--yaw", (-deg).toFixed(3) + "deg");
      paint(face, deg);
      face.el.parentElement.classList.add("is-live");
    }
    if (busy) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function mount(root, name = "page") {
    const front = root.querySelector(".pass-front"), set = SETS[name];
    if (!front) return;
    front.querySelector(".fxc-face")?.remove();
    front.classList.remove("is-live");
    const el = document.createElement("canvas");
    el.className = "fxc-face";
    el.width = 1120; el.height = 722;
    el.setAttribute("aria-hidden", "true");
    front.prepend(el);
    const face = { el, card: root, set, ctx: el.getContext("2d"), seen: true };
    faces.add(face);
    if ("IntersectionObserver" in window) {
      face.io = new IntersectionObserver((entries) => {
        face.seen = entries[entries.length - 1].isIntersecting;
        if (face.seen) { load(set); wake(); }
      }, { rootMargin: "600px 0px" });
      face.io.observe(root);
    } else load(set);
    new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ["class"] });
    wake();
  }
  new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  // fit(root, px): how wide the plate is on screen, so it is scaled down once, properly, and stays crisp
  function fit(root, px) {
    for (const face of faces) {
      if (face.card !== root) continue;
      const w = Math.min(1120, Math.round(px * 1.4 * Math.min(2, window.devicePixelRatio || 1)));
      if (face.el.width === w) return;
      face.el.width = w;
      face.el.height = Math.round((w * 722) / 1120);
      if (face.set.frames) paint(face, angle(face.set));
    }
  }
  // preload(name) fetches a set before it is needed. hold(deg) freezes the turn for screenshots, hold(null) lets it go
  window.__fxPass = { mount, fit, preload: (name) => load(SETS[name]), hold: (deg) => { held = deg; }, get ready() { return !!SETS.page.frames; } };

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
