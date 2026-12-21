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
  const introOn = !!intro && !reduce && params.get("nointro") !== "1";
  if (intro && !introOn) intro.remove();

  // eclipse: arc draws (0.2–1.2s) → sphere rises (0.6–1.5s) → diamond flash (~1.5s) → push through (1.75s) → hero copy rises
  let introDone = !introOn;
  let pushed = false;
  function reveal(ms) {
    root.classList.add("v89-intro-reveal");
    setTimeout(() => root.classList.remove("v89-intro-reveal", "v89-intro-boot"), ms);
  }
  function push() {
    if (pushed || !intro) return;
    pushed = true;
    intro.classList.add("is-out");
    root.classList.add("v89-intro-boot");
    setTimeout(() => intro.remove(), 900);
  }
  function finishIntro() {
    if (introDone) return;
    introDone = true;
    push();
    root.classList.remove("v89-intro-active");
    reveal(2000);
  }
  function skip() { push(); finishIntro(); }
  if (introOn) {
    root.classList.add("v89-intro-active");
    intro.addEventListener("click", skip);
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") skip(); });
    setTimeout(push, 1750);
    setTimeout(finishIntro, 2050);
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
  let shown = -1;
  function frame() {
    const c = closingProgress();
    if (Math.abs(c - shown) > 0.002) { shown = c; document.body.style.setProperty("--v89-close", c.toFixed(3)); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
