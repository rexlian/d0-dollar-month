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
  const params = new URLSearchParams(location.search);
  const introOn = !!intro && params.get("nointro") !== "1";
  if (intro && !introOn) intro.remove();

  let introDone = !introOn;
  function finishIntro() {
    if (introDone) return;
    introDone = true;
    intro.classList.add("is-out");
    const root = document.documentElement;
    root.classList.remove("v89-intro-active");
    root.classList.add("v89-intro-reveal");
    setTimeout(() => { intro.remove(); root.classList.remove("v89-intro-reveal"); }, 560);
  }
  if (introOn) {
    document.documentElement.classList.add("v89-intro-active");
    intro.addEventListener("click", finishIntro);
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") finishIntro(); });
    setTimeout(finishIntro, 1050); // ~1.6s total including the 0.55s cross-fade
  } else {
    document.documentElement.classList.add("v89-intro-reveal");
    setTimeout(() => document.documentElement.classList.remove("v89-intro-reveal"), 560);
  }

  function closingProgress() {
    const cta = document.getElementById("cta");
    if (!cta) return 0;
    const top = cta.getBoundingClientRect().top;
    const vh = window.innerHeight;
    const x = Math.max(0, Math.min(1, (vh * 0.85 - top) / (vh * 0.55)));
    return x * x * (3 - 2 * x);
  }
  let shown = -1;
  function frame() {
    const c = closingProgress();
    if (Math.abs(c - shown) > 0.002) { shown = c; document.body.style.setProperty("--v89-close", c.toFixed(3)); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
