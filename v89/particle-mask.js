/* v86af: keep text and controls clear of particles.
   v86af-3: instead of a CSS mask on the canvas (which also cut the silk and left dark rectangular plates),
   publish the text/control rects; particles.js fades only the particle points behind them. */
(() => {
  const canvas = document.getElementById("particleField");
  if (!canvas) return;
  const SEL = [
    ".topbar .brand", ".topbar .top-actions", ".topbar .top-scroll-hint",
    ".chapter h1", ".chapter h2", ".chapter h3", ".v89-metric-figure", ".v89-metric-tag", ".faq-q", ".v89-faq-q", ".chapter p", ".chapter li", ".chapter dt", ".chapter dd",
    ".chapter button", ".chapter a", ".chapter summary", ".chapter .hl-action",
    ".hero-status-wrap", ".bottombar .state-switcher", ".bottombar .bottom-right", ".curved-index"
  ].join(",");

  // clip a rect to every ancestor that clips overflow; returns null if (mostly) clipped away
  function clipToAncestors(rr, el) {
    let x0 = rr.left, y0 = rr.top, x1 = rr.right, y1 = rr.bottom;
    let a = el;
    while (a && a !== document.body) {
      const cs = getComputedStyle(a);
      if (cs.overflowX !== "visible" || cs.overflowY !== "visible" || cs.clipPath !== "none") {
        const b = a.getBoundingClientRect();
        x0 = Math.max(x0, b.left); y0 = Math.max(y0, b.top);
        x1 = Math.min(x1, b.right); y1 = Math.min(y1, b.bottom);
      }
      a = a.parentElement;
    }
    if (x1 - x0 < 2 || y1 - y0 < rr.height * 0.5) return null;
    return { left: x0, top: y0, right: x1, bottom: y1, width: x1 - x0, height: y1 - y0 };
  }
  const MAX = 64;
  function build() {
    const W = window.innerWidth, H = window.innerHeight;
    const mobile = W <= 860;
    const padX = mobile ? 28 : 36, padY = mobile ? 22 : 26;
    const out = [];
    document.querySelectorAll(SEL).forEach((el) => {
      if (el.closest("[hidden]") || el.closest(".pass-card") || el.closest(".v89-faq-list")) return;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      if (r.bottom < -40 || r.top > H + 40) return;
      let op = parseFloat(cs.opacity);
      let pEl = el.parentElement;
      while (pEl && op > 0.02) { op *= parseFloat(getComputedStyle(pEl).opacity); pEl = pEl.parentElement; }
      if (op < 0.05) return;
      const control = el.matches("button,a,.hl-action,.hero-status-wrap,.state-switcher,.bottom-right,.top-actions,.brand") && !el.matches(".hl-row,.prompt-row,.faq-q") && r.width < W * 0.45;
      if (control) {
        const mx = mobile ? 40 : 64, my = mobile ? 34 : 48;
        out.push([r.left - mx, r.top - my, r.right + mx, r.bottom + my]);
        return;
      }
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        if (!n.nodeValue.trim()) continue;
        const pe = n.parentElement;
        const host = pe && pe.closest("button,a");
        if (host && !(host.matches(".hl-row,.prompt-row,.faq-q") || host.getBoundingClientRect().width >= W * 0.45)) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const rr of range.getClientRects()) {
          if (rr.width < 2 || rr.height < 2) continue;
          const vis = clipToAncestors(rr, pe);
          if (!vis) continue;
          out.push([vis.left - padX, vis.top - padY, vis.right + padX, vis.bottom + padY]);
        }
      }
    });
    // v86af-4: merge overlapping padded rects (iteratively) so adjacent text lines become one clean region
    let merged = true;
    while (merged) {
      merged = false;
      outer: for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
        const a = out[i], b = out[j];
        if (a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]) {
          out[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
          out.splice(j, 1); merged = true; break outer;
        }
      }
    }
    // CSS px -> NDC (y up): x0, yBottom, x1, yTop
    // v89h: publish text rects again; particles.js only dims (does not erase) points behind lower-section copy.
    window.__v86Excl = out.slice(0, MAX).map(([x0, y0, x1, y1]) => [
      (x0 / W) * 2 - 1, 1 - (y1 / H) * 2, (x1 / W) * 2 - 1, 1 - (y0 / H) * 2
    ]);
  }
  // rects are only needed while the particle canvas is visible; refresh every frame while scrolling, otherwise ~4x/s
  let lastScroll = 0, lastBuild = 0;
  window.addEventListener("scroll", () => { lastScroll = performance.now(); }, { passive: true });
  function loop(now) {
    if (parseFloat(canvas.style.opacity || "0") > 0.01 && !document.documentElement.classList.contains("v89-intro-active")) {
      if (now - lastScroll < 200 || now - lastBuild > 250) { build(); lastBuild = now; }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
