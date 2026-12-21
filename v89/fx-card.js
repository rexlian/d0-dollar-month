/* fx-card.js — Smoked Obsidian Titanium & Liquid-Chrome Member Pass + Coin/Celebration Burst */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const card = document.getElementById("passCard");

  function noiseSVG() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 1.2 -0.15"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  function makeOrbitSVG() {
    const ns = "http://www.w3.org/2000/svg";
    const wrap = document.createElement("div");
    wrap.className = "fxc-layer fxc-orbit-art";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = `
      <svg viewBox="0 0 480 304" fill="none" preserveAspectRatio="xMidYMid slice" xmlns="${ns}">
        <defs>
          <linearGradient id="fxcRingMain" x1="120" y1="220" x2="465" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0"/>
            <stop offset="22%" stop-color="#b9adff" stop-opacity="0.58"/>
            <stop offset="48%" stop-color="#ffffff" stop-opacity="0.92"/>
            <stop offset="70%" stop-color="#e86fb4" stop-opacity="0.62"/>
            <stop offset="88%" stop-color="#f6d29e" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#f6d29e" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="fxcRingFine" x1="90" y1="240" x2="450" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#7361ff" stop-opacity="0"/>
            <stop offset="30%" stop-color="#dcd4ff" stop-opacity="0.34"/>
            <stop offset="62%" stop-color="#ffffff" stop-opacity="0.55"/>
            <stop offset="85%" stop-color="#f6d29e" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="#f6d29e" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="fxcHorizon" x1="34" y1="186" x2="446" y2="186" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
            <stop offset="16%" stop-color="#b9adff" stop-opacity="0.22"/>
            <stop offset="50%" stop-color="#ffffff" stop-opacity="0.32"/>
            <stop offset="84%" stop-color="#f6d29e" stop-opacity="0.26"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
          </linearGradient>
          <radialGradient id="fxcOrbGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="28%" stop-color="#dfd6ff"/>
            <stop offset="56%" stop-color="#3c2670"/>
            <stop offset="82%" stop-color="#e86fb4"/>
            <stop offset="100%" stop-color="#f6d29e"/>
          </radialGradient>
          <radialGradient id="fxcOrbGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>
            <stop offset="35%" stop-color="#c4b5fd" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#7361ff" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <!-- Precision sweeping chrome orbital rings (echoing hero planetary rings) -->
        <g transform="rotate(-21 316 128)">
          <ellipse cx="312" cy="132" rx="188" ry="56" stroke="url(#fxcRingFine)" stroke-width="0.7"/>
          <ellipse cx="316" cy="128" rx="154" ry="44" stroke="url(#fxcRingMain)" stroke-width="1.35"/>
          <ellipse cx="316" cy="128" rx="150" ry="41" stroke="url(#fxcRingFine)" stroke-width="0.55" stroke-opacity="0.7"/>
        </g>
        <!-- Miniature liquid-chrome orb + 4-point star glint seated strictly on the orbital ring -->
        <g transform="translate(288 92)">
          <circle cx="0" cy="0" r="18" fill="url(#fxcOrbGlow)"/>
          <circle cx="0" cy="0" r="5.6" fill="url(#fxcOrbGrad)" stroke="rgba(255,255,255,0.75)" stroke-width="0.5"/>
          <path d="M0 -13 C0.45 -2.2 2.2 -0.45 13 0 C2.2 0.45 0.45 2.2 0 13 C-0.45 2.2 -2.2 0.45 -13 0 C-2.2 -0.45 -0.45 -2.2 0 -13 Z" fill="#ffffff" fill-opacity="0.88"/>
        </g>
        <!-- Engraved architectural divider separating emblem field from bottom value ledger -->
        <line x1="34" y1="186" x2="446" y2="186" stroke="url(#fxcHorizon)" stroke-width="0.85"/>
      </svg>
    `;
    return wrap;
  }

  function makeBackOrbitSVG() {
    const ns = "http://www.w3.org/2000/svg";
    const wrap = document.createElement("div");
    wrap.className = "fxc-layer fxc-back-art";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = `
      <svg viewBox="0 0 480 304" fill="none" preserveAspectRatio="xMidYMid slice" xmlns="${ns}">
        <defs>
          <linearGradient id="fxcBackRing" x1="120" y1="40" x2="360" y2="264" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#b9adff" stop-opacity="0.42"/>
            <stop offset="50%" stop-color="#ffffff" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="#f6d29e" stop-opacity="0.34"/>
          </linearGradient>
        </defs>
        <circle cx="240" cy="152" r="92" stroke="url(#fxcBackRing)" stroke-width="0.8"/>
        <circle cx="240" cy="152" r="118" stroke="url(#fxcBackRing)" stroke-width="0.45" stroke-dasharray="3 6" stroke-opacity="0.55"/>
      </svg>
    `;
    return wrap;
  }

  if (card && !card.dataset.fxCard) {
    card.dataset.fxCard = "1";
    card.style.setProperty("--fxc-noise", noiseSVG());

    const span = (cls, text) => {
      const el = document.createElement("span");
      el.className = cls;
      el.setAttribute("aria-hidden", "true");
      if (text) el.textContent = text;
      return el;
    };

    const front = card.querySelector(".pass-front");
    const back = card.querySelector(".pass-back");
    if (front) {
      const anchor = front.querySelector(".pass-light");
      const layers = [
        span("fxc-layer fxc-brushed"),
        span("fxc-layer fxc-aurora"),
        makeOrbitSVG(),
        span("fxc-layer fxc-tilt-sheen"),
        span("fxc-layer fxc-grain"),
      ];
      if (!reduce) layers.push(span("fxc-sweep"));
      let ref = anchor;
      layers.forEach((el) => {
        if (ref) ref.after(el); else front.prepend(el);
        ref = el;
      });

      const topBar = front.querySelector(".pass-top");
      const lockup = front.querySelector(".pass-brand-lockup");
      if (lockup && !lockup.querySelector(".fxc-brand")) {
        const brand = document.createElement("span");
        brand.className = "fxc-brand";
        brand.setAttribute("aria-hidden", "true");
        brand.innerHTML = `<strong class="fxc-brand-name">DONUT</strong><span class="fxc-brand-sep">·</span><span class="fxc-brand-sub">D0 PASS</span>`;
        lockup.appendChild(brand);
      }
      if (topBar && !topBar.querySelector(".fxc-badge")) {
        const badge = span("fxc-badge");
        badge.innerHTML = `<span class="fxc-badge-tier">PRO</span><span class="fxc-badge-dot"></span><span class="fxc-badge-num">N° 0001</span>`;
        topBar.appendChild(badge);
      }

      const term = front.querySelector(".pass-term");
      if (term && !term.querySelector(".fxc-term-sub")) {
        term.appendChild(span("fxc-term-sub", "FULL ACCESS"));
      }
      front.appendChild(span("fxc-layer fxc-rim"));
    }

    if (back) {
      const anchor = back.querySelector(".pass-light");
      let ref = anchor;
      [
        span("fxc-layer fxc-brushed"),
        span("fxc-layer fxc-aurora-back"),
        makeBackOrbitSVG(),
        span("fxc-layer fxc-grain"),
        span("fxc-layer fxc-rim"),
      ].forEach((el) => {
        if (ref) ref.after(el); else back.prepend(el);
        ref = el;
      });
    }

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
