/* Dialog behaviour shared by every dialog on the page: eased open and close, one focus trap, one Escape stack,
   scroll lock, the pet that leans out from behind the card, and the height change between panes. */
(() => {
  "use strict";
  // only a fallback: the close normally ends with the fade itself, however slow the frames are
  const CLOSE_MAX_MS = 700;
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Safari plays VP9 without its alpha channel, which would show the pet on a black square
  const alphaVideo = !/^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
  const FOCUSABLE = 'button:not([disabled]),a[href],input:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const stack = [];

  const card = (scrim) => scrim.querySelector(".dlg");
  const visible = (el) => el.offsetParent !== null || el.getClientRects().length > 0;

  /* ---- pet ---- */
  function clip(name, loop) {
    const v = document.createElement("video");
    v.muted = true; v.loop = loop; v.playsInline = true; v.preload = "auto";
    v.src = `./assets/pet/${name}.webm?v=122`;
    return v;
  }
  function petOf(scrim) { return scrim.querySelector(".dlg-pet"); }
  function wakePet(scrim) {
    const el = petOf(scrim);
    if (!el || scrim.hasAttribute("data-sticker")) return;
    if (!el.firstChild) {
      if (alphaVideo && !reduceMQ.matches) el.append(clip("idle", true));
      else { const i = new Image(); i.src = "./assets/pet/idle-still.webp?v=122"; i.alt = ""; el.append(i); }
    }
    el.querySelector("video")?.play().catch(() => {});
  }
  function mood(scrim, name) {
    const el = petOf(scrim);
    const idle = el && el.querySelector("video");
    if (!idle || el.querySelector(".is-mood")) return;
    const v = clip(name, false);
    v.className = "is-mood";
    const done = () => { idle.style.visibility = ""; v.style.opacity = "0"; setTimeout(() => v.remove(), 240); };
    v.addEventListener("playing", () => { v.style.opacity = "1"; setTimeout(() => { if (v.isConnected && !v.ended) { idle.style.visibility = "hidden"; idle.currentTime = 0; } }, 260); }, { once: true });
    v.addEventListener("ended", done, { once: true });
    v.addEventListener("error", done, { once: true });
    el.append(v);
    v.play().catch(done);
  }

  /* ---- sticker: the pet sits on the card's top edge, pulls a face at the problem and says a word about it ---- */
  const MOOD_DIR = "./assets/pet/mood/";
  function sticker(scrim, name, quip) {
    const el = scrim.querySelector(".dlg-sticker");
    if (!el) return;
    scrim.toggleAttribute("data-sticker", !!name);
    if (!name) { el.replaceChildren(); el._name = el._quip = ""; return; }
    if (el._name === name && el._quip === quip) return;
    const swap = el._name && el._quip !== quip;
    if (el._name !== name) {
      // a still frame shows at once; the moving one covers it when it has loaded
      const face = document.createElement("span"), still = new Image();
      face.className = "dlg-face";
      still.src = MOOD_DIR + name + "-still.webp?v=121";
      still.alt = "";
      face.append(still);
      if (!reduceMQ.matches) {
        const live = alphaVideo ? document.createElement("video") : new Image();
        if (alphaVideo) { live.muted = live.loop = live.playsInline = true; live.src = MOOD_DIR + name + ".webm?v=121"; }
        else live.src = MOOD_DIR + name + ".webp?v=121";
        live.style.opacity = "0";
        live.addEventListener(alphaVideo ? "playing" : "load", () => { live.style.opacity = ""; still.remove(); }, { once: true });
        face.append(live);
        if (alphaVideo) live.play().catch(() => {});
      }
      el.replaceChildren(face);
    }
    el.querySelector(".dlg-quip")?.remove();
    const say = document.createElement("span");
    say.className = "dlg-quip";
    say.textContent = quip;
    el.append(say);
    if (swap && !reduceMQ.matches) el.firstChild.animate([{ transform: "scale(0.82)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,1.6,.5,1)" });
    el._name = name;
    el._quip = quip;
  }

  /* ---- scroll lock: keeps the page from jumping sideways when the scrollbar goes ---- */
  function lock(on) {
    const root = document.documentElement;
    if (on) {
      const gap = window.innerWidth - root.clientWidth;
      root.style.setProperty("--dlg-gap", gap + "px");
    }
    root.classList.toggle("dlg-lock", on);
  }

  function open(scrim, opts = {}) {
    if (!scrim) return;
    clearTimeout(scrim._t);
    scrim.removeAttribute("data-closing");
    const known = stack.find((s) => s.el === scrim);
    if (!known) stack.push({ el: scrim, back: document.activeElement, onEscape: opts.onEscape });
    else known.onEscape = opts.onEscape;
    scrim.style.zIndex = String(200 + stack.findIndex((s) => s.el === scrim) * 10);
    if (scrim.hidden) scrim.hidden = false;
    lock(true);
    wakePet(scrim);
    // the card takes focus, not the main button: a stray Enter must never start a payment
    requestAnimationFrame(() => card(scrim).focus({ preventScroll: true }));
  }

  function finishClose(scrim) {
    if (!scrim.hasAttribute("data-closing")) return;
    clearTimeout(scrim._t);
    scrim.hidden = true;
    scrim.removeAttribute("data-closing");
    petOf(scrim)?.querySelectorAll("video").forEach((v) => v.pause());
    sticker(scrim, "");
  }
  document.addEventListener("animationend", (e) => {
    if (e.animationName === "dlg-fade-out") finishClose(e.target);
  });

  function close(scrim) {
    if (!scrim || scrim.hidden || scrim.hasAttribute("data-closing")) return;
    const i = stack.findIndex((s) => s.el === scrim);
    const entry = i >= 0 ? stack.splice(i, 1)[0] : null;
    scrim.setAttribute("data-closing", "");
    if (!stack.length) lock(false);
    const back = entry && entry.back;
    if (back && back.isConnected && visible(back)) back.focus({ preventScroll: true });
    scrim._t = setTimeout(() => finishClose(scrim), reduceMQ.matches ? 0 : CLOSE_MAX_MS);
  }

  const isOpen = (scrim) => !!scrim && !scrim.hidden && !scrim.hasAttribute("data-closing");

  /* Runs `change` and eases the element from its old height to its new one. With `swap`, the old pane leaves while the
     new one comes in, so the dialog is never empty in between. */
  const EASE = "cubic-bezier(.22,.8,.2,1)";
  function morph(el, change, { swap = null, dir = 1 } = {}) {
    el?._leave?.();
    if (!el || reduceMQ.matches || !el.getClientRects().length) { change(); return; }
    const from = el.getBoundingClientRect().height, prev = swap && swap();
    change();
    el._h?.cancel();
    const to = el.getBoundingClientRect().height;
    if (Math.abs(to - from) > 1) {
      el.style.overflow = "hidden";
      const h = (el._h = el.animate([{ height: from + "px" }, { height: to + "px" }], { duration: 460, easing: EASE }));
      h.onfinish = h.oncancel = () => { if (el._h === h) el.style.overflow = ""; };
    }
    const next = swap && swap();
    if (!next || next === prev) return;
    next.animate([{ opacity: 0, transform: `translateX(${28 * dir}px)` }, { opacity: 1, transform: "none" }], { duration: 420, delay: 100, easing: EASE, fill: "backwards" });
    prev.hidden = false;
    prev.inert = true;
    prev.classList.add("is-leaving");
    const out = prev.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-28 * dir}px)` }], { duration: 140, easing: "ease-out", fill: "forwards" });
    el._leave = () => {
      el._leave = null;
      prev.classList.remove("is-leaving");
      prev.inert = false;
      prev.hidden = true;
      out.cancel();
    };
    out.onfinish = () => el._leave?.();
  }

  document.addEventListener("keydown", (e) => {
    const top = stack[stack.length - 1];
    if (!top) return;
    if (e.key === "Escape") {
      const menu = top.el.querySelector(".dlg-menu:not([hidden])");
      e.stopImmediatePropagation();
      if (menu) { menu.dispatchEvent(new CustomEvent("dlg:dismiss")); return; }
      (top.onEscape || (() => close(top.el)))();
      return;
    }
    if (e.key !== "Tab") return;
    const face = card(top.el), box = face.parentElement;
    const items = Array.from(box.querySelectorAll(FOCUSABLE)).filter((n) => visible(n) && !n.closest("[inert]"));
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0], last = items[items.length - 1], at = document.activeElement;
    if (!box.contains(at)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && (at === first || at === face)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  }, true);

  // a press that starts on the card and ends on the scrim (selecting an address, say) must not close the dialog
  document.addEventListener("pointerdown", (e) => { document._dlgDown = e.target; }, true);
  document.addEventListener("click", (e) => {
    const top = stack[stack.length - 1];
    if (!top || document._dlgDown !== e.target) return;
    if (e.target === top.el || e.target === top.el.querySelector(".dlg-stack")) (top.onEscape || (() => close(top.el)))();
  });

  window.D0Dialog = { open, close, isOpen, morph, mood, sticker };
})();
