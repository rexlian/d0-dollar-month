/* fx-card.js — pass card print-finish layers + coin burst on card / primary CTA clicks */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- pass card finish ---------- */
  const card = document.getElementById("passCard");

  function guillocheSVG() {
    const W = 480, H = 304, paths = [];
    const f = (n) => n.toFixed(1);
    // rosette (hypotrochoid family), offset to the right like a banknote seal
    const cx = 352, cy = 128;
    for (let k = 0; k < 7; k++) {
      const R = 58 + k * 9, r = 11 + k * 1.4, d = 15 + k * 1.2;
      let s = "";
      for (let i = 0; i <= 720; i++) {
        const t = (i / 720) * Math.PI * 2 * 6;
        const x = cx + (R - r) * Math.cos(t / 6) + d * Math.cos(((R - r) / r) * (t / 6));
        const y = cy + (R - r) * Math.sin(t / 6) - d * Math.sin(((R - r) / r) * (t / 6));
        s += (i ? "L" : "M") + f(x) + " " + f(y);
      }
      paths.push(`<path d="${s}" stroke-opacity="${(0.5 - k * 0.04).toFixed(2)}"/>`);
    }
    // interlaced wave band across the lower third
    for (let k = 0; k < 14; k++) {
      let s = "";
      for (let x = -10; x <= W + 10; x += 6) {
        const y = 226 + k * 3.2 + Math.sin(x * 0.034 + k * 0.45) * 9 + Math.sin(x * 0.011 - k * 0.3) * 5;
        s += (x === -10 ? "M" : "L") + f(x) + " " + f(y);
      }
      paths.push(`<path d="${s}" stroke-opacity="0.38"/>`);
    }
    // second, smaller rosette behind the $1 — engraved seal
    const cx2 = 118, cy2 = 206;
    for (let k = 0; k < 5; k++) {
      const R = 30 + k * 6, r = 7 + k, d = 9 + k * 0.8;
      let s = "";
      for (let i = 0; i <= 600; i++) {
        const t = (i / 600) * Math.PI * 2 * 5;
        const x = cx2 + (R - r) * Math.cos(t / 5) + d * Math.cos(((R - r) / r) * (t / 5));
        const y = cy2 + (R - r) * Math.sin(t / 5) - d * Math.sin(((R - r) / r) * (t / 5));
        s += (i ? "L" : "M") + f(x) + " " + f(y);
      }
      paths.push(`<path d="${s}" stroke-opacity="${(0.42 - k * 0.05).toFixed(2)}"/>`);
    }
    // fine micro-wave borders along the top and bottom edges, like banknote lathe work
    for (const base of [16, H - 16]) {
      for (let k = 0; k < 4; k++) {
        let s = "";
        for (let x = 14; x <= W - 14; x += 3) {
          const y = base + (k - 1.5) * 1.6 + Math.sin(x * 0.16 + k * 0.9) * 1.3;
          s += (x === 14 ? "M" : "L") + f(x) + " " + f(y);
        }
        paths.push(`<path d="${s}" stroke-opacity="0.34"/>`);
      }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><g fill="none" stroke="#ece4ff" stroke-width="0.45">${paths.join("")}</g></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  function noiseSVG() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1.4 -0.2"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  if (card && !card.dataset.fxCard) {
    card.dataset.fxCard = "1";
    card.style.setProperty("--fxc-guilloche", guillocheSVG());
    card.style.setProperty("--fxc-noise", noiseSVG());

    const span = (cls, html) => {
      const el = document.createElement("span");
      el.className = cls;
      el.setAttribute("aria-hidden", "true");
      if (html) el.innerHTML = html;
      return el;
    };

    const front = card.querySelector(".pass-front");
    const back = card.querySelector(".pass-back");
    if (front) {
      const anchor = front.querySelector(".pass-light");
      const layers = [
        span("fxc-layer fxc-engrave"),
        span("fxc-layer fxc-pearl"),
        span("fxc-layer fxc-film"),
        span("fxc-layer fxc-uv"),
        span("fxc-layer fxc-foil"),
        span("fxc-layer fxc-grain"),
      ];
      if (!reduce) layers.push(span("fxc-sweep", '<span class="fxc-sweep-lines"></span>'));
      let ref = anchor;
      layers.forEach((el) => {
        if (ref) ref.after(el); else front.prepend(el);
        ref = el;
      });
      front.appendChild(span("fxc-serial", "N° 0001&#8202;·&#8202;2026&#8202;·&#8202;30D"));
      front.appendChild(span("fxc-micro", "D0 MEMBER PASS ".repeat(40)));
      front.appendChild(span("fxc-frame"));
      front.appendChild(span("fxc-holo", "<i></i>"));
    }
    if (back) {
      const anchor = back.querySelector(".pass-light");
      let ref = anchor;
      [span("fxc-layer fxc-film"), span("fxc-layer fxc-foil"), span("fxc-layer fxc-grain")].forEach((el) => {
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

  /* ---------- coin burst ---------- */
  const MAX_ALIVE = 48;
  let alive = 0;

  function burst(x, y) {
    if (alive >= MAX_ALIVE) return;
    const host = document.createElement("div");
    host.className = "fxc-burst";
    host.setAttribute("aria-hidden", "true");
    document.body.appendChild(host);

    const coinN = reduce ? 2 : 8;
    const sparkN = reduce ? 2 : 6;
    const parts = [];
    const sparkColors = ["#fff4dc", "#f3d9a4", "#7361ff", "#f3d9a4", "#a99cff"];

    for (let i = 0; i < coinN + sparkN; i++) {
      const isCoin = i < coinN;
      const el = document.createElement("span");
      el.className = "fxc-p " + (isCoin ? "fxc-coin" : "fxc-spark");
      const size = isCoin ? 17 + Math.random() * 7 : 3 + Math.random() * 4;
      el.style.setProperty("--s", size.toFixed(1) + "px");
      if (isCoin) el.textContent = "$";
      else el.style.setProperty("--c", sparkColors[i % sparkColors.length]);
      host.appendChild(el);

      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      const speed = reduce ? 0 : (isCoin ? 420 : 480) + Math.random() * 300;
      parts.push({
        el, isCoin,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - (isCoin ? 60 : 0),
        rot: Math.random() * 360,
        vr: (Math.random() - 0.5) * 540,
        spin: Math.random() * Math.PI * 2,
        vs: (isCoin ? 9 : 0) + Math.random() * 7,
        life: (reduce ? 0.6 : 0.75) + Math.random() * 0.25,
        edge: false,
      });
    }
    alive += parts.length;

    const G = reduce ? 0 : 1250;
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
