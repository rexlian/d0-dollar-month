/* v92f: aperture intro lifecycle, sticky topbar scrolled state, and unified single-curve
   closing transition syncing orbital background dissolve (--v89-close) with Donut emergence. */
(() => {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const intro = document.getElementById("v89Intro");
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

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0 || 1e-6)));
    return t * t * (3 - 2 * t);
  };

  const topbar = document.querySelector(".v89-topbar");
  const cta = document.getElementById("cta");

  function rawProgress() {
    if (!cta) return 0;
    const vh = window.innerHeight || 1;
    const top = cta.getBoundingClientRect().top;
    // Begin only after #cta enters the viewport bottom (zero ghosting behind FAQ)
    return Math.max(0, Math.min(1, (vh * 1.00 - top) / (vh * 0.88)));
  }

  let current = rawProgress();
  let target = current;
  let lastMs = performance.now();
  let rafId = 0;

  function applyProgress(p) {
    // Stage 1 (0.00 -> 0.62): orbital rings recede smoothly into deep royal-purple obsidian
    const bgFade = smoothstep(0.00, 0.62, p);
    // Stage 2 (0.24 -> 0.96): closing Donut blossoms seamlessly into exact viewport center
    const donutIn = smoothstep(0.24, 0.96, p);
    document.body.style.setProperty("--v89-close", bgFade.toFixed(4));
    window.__v89CloseProgress = p;
    window.__v89DonutProgress = donutIn;
  }

  function updateTopbar() {
    if (!topbar) return;
    const scrolled = window.scrollY > 24;
    topbar.classList.toggle("is-scrolled", scrolled);
    document.body.classList.toggle("is-scrolled", scrolled);
  }

  function step(now) {
    rafId = 0;
    const dt = Math.min(0.06, Math.max(0.001, (now - lastMs) / 1000));
    lastMs = now;
    target = rawProgress();
    if (reduce) {
      current = target;
    } else {
      const k = 1 - Math.exp(-dt / 0.12);
      current += (target - current) * k;
    }
    if (Math.abs(target - current) < 0.0008) {
      current = target;
    } else {
      rafId = requestAnimationFrame(step);
    }
    applyProgress(current);
  }

  function kick() {
    updateTopbar();
    target = rawProgress();
    if (!rafId) {
      lastMs = performance.now();
      rafId = requestAnimationFrame(step);
    }
  }

  updateTopbar();
  applyProgress(current);
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", kick, { passive: true });
})();
