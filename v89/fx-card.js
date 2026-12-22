/* fx-card.js: member pass (black metal plate with the Donut mark cast into it) and the coin burst */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const card = document.getElementById("passCard");

  if (card && !card.dataset.fxCard) {
    card.dataset.fxCard = "1";
    const span = (cls, text) => {
      const el = document.createElement("span");
      el.className = cls;
      el.setAttribute("aria-hidden", "true");
      if (text) el.textContent = text;
      return el;
    };
    const front = card.querySelector(".pass-front"), back = card.querySelector(".pass-back");

    // the same plate rendered under two studio lights; fading between them moves the light across the metal
    front.prepend(span("fxc-layer fxc-lit"), span("fxc-layer fxc-glide"));
    front.append(span("fxc-layer fxc-rim"));
    back.append(span("fxc-layer fxc-rim"));
    front.querySelector(".pass-brand-lockup").append(span("fxc-brand", "D0 Pass"));
    front.querySelector(".pass-zone-left").append(span("fxc-label", "ONE TIME"));

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => card.classList.toggle("fxc-offscreen", !en.isIntersecting));
      }).observe(card);
    }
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
