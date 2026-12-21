/* v89p: looping orbital liquid-chrome sphere video background, live-video intro, fade to pure #03020a in the final closing module. */
(() => {
  const canvas = document.getElementById("orbitBg");
  if (canvas) canvas.style.display = "none";

  const video = document.getElementById("v89BgVideo");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function slowVideo() { if (video && video.playbackRate !== 0.6) video.playbackRate = 0.6; }
  if (video) {
    slowVideo();
    video.addEventListener("loadedmetadata", slowVideo);
    video.addEventListener("playing", slowVideo);
    video.addEventListener("ratechange", slowVideo);
  }
  function playVideo() {
    if (!video || reduce) return;
    video.muted = true;
    slowVideo();
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
  }
  playVideo();
  if (video) {
    video.addEventListener("canplay", playVideo, { once: true });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) playVideo(); });
    window.addEventListener("pointerdown", playVideo, { once: true, passive: true });
  }

  const intro = document.getElementById("v89Intro");
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const introOn = !!intro && root.classList.contains("v89-intro-active");
  if (intro && !introOn) intro.remove();

  // aperture draws (0.3–1.2s), holds on the live footage, then irises out (1.3–2.3s); hero copy rises as it opens
  let introDone = !introOn;
  function reveal(ms) {
    root.classList.add("v89-intro-reveal");
    setTimeout(() => root.classList.remove("v89-intro-reveal"), ms);
  }
  function finishIntro(skipped) {
    if (introDone) return;
    introDone = true;
    try { localStorage.setItem("d0:introSeen", "1"); } catch (e) {}
    root.classList.remove("v89-intro-active");
    if (intro) intro.remove();
    if (skipped) root.classList.add("v89-intro-boot");
    reveal(2000);
    if (skipped) setTimeout(() => root.classList.remove("v89-intro-boot"), 2000);
  }
  if (introOn) {
    root.classList.add("v89-intro-active");
    if (video) {
      const cue = () => { try { video.currentTime = 1.0; } catch (e) {} };
      if (video.readyState >= 1) cue(); else video.addEventListener("loadedmetadata", cue, { once: true });
    }
    intro.addEventListener("click", () => finishIntro(true));
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") finishIntro(true); });
    setTimeout(() => finishIntro(false), 1750);
    setTimeout(() => root.classList.remove("v89-intro-iris-out"), 2400);
  } else if (!reduce) {
    reveal(1600);
  }

  function closingProgress() {
    const cta = document.getElementById("cta");
    if (!cta) return 0;
    const top = cta.getBoundingClientRect().top;
    const vh = window.innerHeight;
    const x = Math.max(0, Math.min(1, (vh * 0.85 - top) / (vh * 0.55)));
    return x * x * (3 - 2 * x);
  }
  let shown = -1, queued = false;
  function frame() {
    queued = false;
    const c = closingProgress();
    if (Math.abs(c - shown) > 0.002) { shown = c; document.body.style.setProperty("--v89-close", c.toFixed(3)); }
  }
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  schedule();
})();
