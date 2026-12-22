/* The last step of the join dialog. Light gathers along the brand orbit, the pass turns out of it, 30 days load in,
   then one bead keeps circling the card. Every frame is a pure function of time, so slow machines skip frames
   but never slow down. Test hook: D0PassReveal.seek(ms). */
(() => {
  "use strict";
  const HIT = 640, SETTLED = 1720, TILT = -0.2, TAU = Math.PI * 2;
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TINTS = [[139, 123, 255], [196, 184, 255], [244, 114, 182], [255, 179, 122], [255, 255, 255]];
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const outCubic = (u) => 1 - Math.pow(1 - u, 3);

  // seeded, so the burst is composed once and never lands badly by chance
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const between = (a, b) => a + (b - a) * rnd();

  // mostly violet and white, with a little pink and amber: light, not confetti
  const tint = () => [0, 0, 0, 1, 1, 1, 4, 4, 2, 3][(rnd() * 10) | 0];

  const gather = Array.from({ length: 1300 }, () => ({
    a: rnd() * TAU, r: between(0.8, 1.12) + Math.pow(rnd(), 4) * 0.5, tube: between(-1, 1), late: rnd() * 220, spin: between(3.4, 5), s: 0.7 + Math.pow(rnd(), 3) * 2.8, c: tint()
  }));
  const sparks = Array.from({ length: 190 }, () => {
    const a = rnd() * TAU;
    return { x: Math.cos(a), y: Math.sin(a) * 0.72, v: between(240, 1150), life: between(0.6, 1.7), s: between(1.2, 4), c: tint(), tw: rnd() * TAU };
  });
  const dust = Array.from({ length: 54 }, () => ({ a: rnd() * TAU, r: between(0.93, 1.09), s: between(0.9, 2.2), c: tint(), tw: rnd() * TAU }));

  let glows = null;
  const glow = (c) => {
    if (!glows) {
      glows = TINTS.map(([r, g, b]) => {
        const k = document.createElement("canvas");
        k.width = k.height = 32;
        const x = k.getContext("2d"), f = x.createRadialGradient(16, 16, 0, 16, 16, 16);
        f.addColorStop(0, "rgba(255,255,255,1)");
        f.addColorStop(0.22, `rgba(${r},${g},${b},0.95)`);
        f.addColorStop(0.5, `rgba(${r},${g},${b},0.22)`);
        f.addColorStop(1, `rgba(${r},${g},${b},0)`);
        x.fillStyle = f; x.fillRect(0, 0, 32, 32);
        return k;
      });
    }
    return glows[c];
  };

  let run = null;

  function layer(host, cls, w, h) {
    const c = document.createElement("canvas"), d = Math.min(2, window.devicePixelRatio || 1);
    c.className = cls;
    c.setAttribute("aria-hidden", "true");
    c.width = w * d; c.height = h * d;
    c.style.width = w + "px"; c.style.height = h + "px";
    host.append(c);
    const x = c.getContext("2d");
    return { c, w, h, begin(cx, cy) { x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(d, 0, 0, d, cx * d, cy * d); x.globalCompositeOperation = "lighter"; }, x };
  }

  const dot = (x, px, py, size, c, alpha) => {
    if (alpha <= 0.01) return;
    const s = size * 3.4;
    x.globalAlpha = Math.min(1, alpha);
    x.drawImage(glow(c), px - s / 2, py - s / 2, s, s);
  };

  function draw(t) {
    const { back, front, rx, ry, cy, term } = run;
    const cos = Math.cos(TILT), sin = Math.sin(TILT);
    const at = (a, r, lift = 0) => { const x = Math.cos(a) * rx * r, y = Math.sin(a) * (ry * r + lift); return [x * cos - y * sin, x * sin + y * cos]; };
    back.begin(back.w / 2, cy);
    front.begin(front.w / 2, front.h / 2);
    const b = back.x, f = front.x;

    // the light the pass comes out of
    const swell = t < HIT ? Math.pow(clamp(t / HIT), 2.6) : Math.exp(-(t - HIT) / 420) * 0.86 + 0.14;
    const rad = t < HIT ? 30 + 90 * swell : rx * (0.62 + 0.38 * outCubic(clamp((t - HIT) / 500)));
    const g = b.createRadialGradient(0, 0, 0, 0, 0, rad);
    g.addColorStop(0, `rgba(196,184,255,${0.75 * swell})`);
    g.addColorStop(0.35, `rgba(115,97,255,${0.42 * swell})`);
    g.addColorStop(1, "rgba(115,97,255,0)");
    b.globalAlpha = 1; b.fillStyle = g; b.fillRect(-rad, -rad, rad * 2, rad * 2);

    if (t < HIT + 60) {
      for (const p of gather) {
        const u = clamp((t - p.late) / (HIT - p.late));
        const r = p.r * (1 - Math.pow(u, 2.8));
        const a = p.a + p.spin * (0.35 * u + 0.65 * u * u * u);
        const [x, y] = at(a, r, p.tube * 26 * (1 - u));
        dot(f, x, y, p.s * (1 - 0.3 * u), p.c, clamp(u * 5) * (t > HIT ? 1 - (t - HIT) / 60 : 1) * 0.85);
      }
    }

    const s = (t - HIT) / 1000;
    if (s > 0 && s < 0.9) {
      for (const [delay, reach, width] of [[0, 1.5, 2.2], [0.09, 1.16, 1.1]]) {
        const u = clamp((s - delay) / 0.72);
        if (u <= 0 || u >= 1) continue;
        const k = 0.2 + reach * outCubic(u);
        b.globalAlpha = Math.pow(1 - u, 1.6);
        b.strokeStyle = "#c4b8ff"; b.lineWidth = width;
        b.beginPath(); b.ellipse(0, 0, rx * k, ry * 1.7 * k, TILT, 0, TAU); b.stroke();
      }
    }
    if (s > 0 && s < 1.7) {
      f.lineCap = "round";
      for (const p of sparks) {
        if (s >= p.life) continue;
        const decay = Math.exp(-3.4 * s), d = 34 + (p.v / 3.4) * (1 - decay);
        const x = p.x * d, y = p.y * d + 120 * s * s;
        const fade = Math.pow(1 - s / p.life, 1.4) * (0.72 + 0.28 * Math.sin(p.tw + s * 22));
        const vx = p.x * p.v * decay, vy = p.y * p.v * decay + 240 * s, len = 0.026;
        if (Math.hypot(vx, vy) > 120) {
          f.globalAlpha = fade * 0.6;
          f.strokeStyle = `rgb(${TINTS[p.c]})`; f.lineWidth = p.s * 0.36;
          f.beginPath(); f.moveTo(x, y); f.lineTo(x - vx * len, y - vy * len); f.stroke();
        }
        dot(f, x, y, p.s, p.c, fade);
      }
    }

    // what stays: a thin orbit with one bead on it, passing behind the card and in front of it
    const stay = clamp((t - 1300) / 900);
    if (stay > 0) {
      const turn = (t - 1300) / 1000;
      b.globalAlpha = 0.2 * stay; b.strokeStyle = "#c4b8ff"; b.lineWidth = 1;
      b.beginPath(); b.ellipse(0, 0, rx, ry, TILT, Math.PI, TAU); b.stroke();
      f.globalAlpha = 0.26 * stay; f.strokeStyle = "#c4b8ff"; f.lineWidth = 1;
      f.beginPath(); f.ellipse(0, 0, rx, ry, TILT, 0, Math.PI); f.stroke();
      for (const p of dust) {
        const a = p.a + turn * 0.22;
        const [x, y] = at(a, p.r);
        dot(b, x, y, p.s, p.c, stay * 0.6 * (0.65 + 0.35 * Math.sin(p.tw + turn * 2.4)));
      }
      const head = Math.PI * 1.05 + turn * 1.05;
      for (let i = 26; i >= 0; i--) {
        const a = head - i * 0.028, [x, y] = at(a, 1);
        dot(Math.sin(a) > 0 ? f : b, x, y, i ? 3.6 * (1 - i / 27) : 6, i ? 1 : 4, stay * (i ? 0.5 * Math.pow(1 - i / 27, 1.6) : 1));
      }
    }

    if (term) {
      const n = String(Math.round(30 * outCubic(clamp((t - 1000) / 760))));
      if (term.textContent !== n) term.textContent = n;
    }
  }

  function frame(now) {
    if (!run) return;
    if (!run.slot.getClientRects().length) { stop(); return; }
    if (run.t0 === null) run.t0 = now;
    draw(now - run.t0);
    run.raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (!run) return;
    cancelAnimationFrame(run.raf);
    run.anims.forEach((a) => a.cancel());
    run.back.c.remove(); run.front.c.remove();
    run.rail?.classList.remove("is-lit");
    if (run.term) run.term.textContent = "30";
    run = null;
  }

  /* slot: holds .dlg-pass-fit with the pass in it. stack: the dialog's outer box, so sparks may leave the card. */
  function play({ slot, stack }) {
    stop();
    const fit = slot.querySelector(".dlg-pass-fit"), dlg = stack.querySelector(".dlg"), pane = slot.closest(".dlg-pane");
    if (!fit || reduceMQ.matches || !slot.animate) return;
    const box = slot.getBoundingClientRect(), outer = stack.getBoundingClientRect();
    const width = dlg.offsetWidth, cy = fit.offsetTop + fit.offsetHeight / 2;
    const inDlg = box.top - dlg.getBoundingClientRect().top + cy + 10;
    const back = layer(dlg, "dlg-light", width, dlg.offsetHeight);
    const front = layer(stack, "dlg-sparks", Math.min(900, window.innerWidth), 640);
    front.c.style.top = box.top - outer.top + cy + 10 - 320 + "px";
    dlg.prepend(back.c);

    const face = slot.querySelector(".pass-front");
    const glint = document.createElement("span");
    glint.className = "dlg-glint";
    face?.append(glint);

    const ease = "cubic-bezier(.2,.8,.2,1)", still = getComputedStyle(dlg).boxShadow;
    const add = (el, frames, delay, duration, easing = ease) => el && run.anims.push(el.animate(frames, { delay, duration, easing, fill: "backwards" }));
    run = { slot, back, front, cy: inDlg, rx: Math.min(206, width / 2 - 16), ry: 52, term: slot.querySelector(".pass-term-num"), rail: stack.querySelector(".dlg-rail"), anims: [], t0: null, raf: 0 };

    add(fit, [
      { opacity: 0, transform: "translateY(6px) scale(.12) rotateX(24deg) rotateY(-300deg)", easing: "cubic-bezier(.16,.7,.3,1)" },
      { opacity: 1, offset: 0.08 },
      { transform: "translateY(-7px) scale(1.07) rotateX(-5deg) rotateY(12deg)", offset: 0.68, easing: "cubic-bezier(.4,0,.3,1)" },
      { opacity: 1, transform: "none" }
    ], HIT - 50, 1130, "linear");
    add(glint, [{ transform: "translateX(-160%) skewX(-20deg)" }, { transform: "translateX(320%) skewX(-20deg)" }], 1240, 860, "cubic-bezier(.4,0,.2,1)");
    add(dlg, [
      { boxShadow: still, scale: "1" },
      { boxShadow: "0 24px 72px rgba(0,0,0,.52), 0 0 0 1px rgba(139,123,255,.75), 0 0 110px rgba(115,97,255,.6)", scale: "1.012", offset: 0.14 },
      { boxShadow: still, scale: "1" }
    ], HIT - 20, 1250);
    add(pane?.querySelector(".dlg-title"), [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], HIT + 60, 620);
    add(pane?.querySelector(".dlg-lead"), [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], HIT + 150, 620);
    add(stack.querySelector(".dlg-pet"), [
      { translate: "0 0", easing: "cubic-bezier(.2,.7,.4,1)" }, { translate: "0 -24px", offset: 0.3, easing: "cubic-bezier(.6,0,.8,.4)" },
      { translate: "0 0", offset: 0.58, easing: "cubic-bezier(.2,.7,.4,1)" }, { translate: "0 -9px", offset: 0.78, easing: "cubic-bezier(.6,0,.8,.4)" }, { translate: "0 0" }
    ], HIT + 90, 820, "linear");
    run.rail?.classList.add("is-lit");
    draw(0);
    run.raf = requestAnimationFrame(frame);
  }

  function seek(t) {
    if (!run) return;
    cancelAnimationFrame(run.raf);
    // finished animations drop out of getAnimations(), so the reveal's own ones come from the list
    const css = run.slot.closest(".dlg-stack").getAnimations({ subtree: true }).filter((a) => /^dlg-(pass-float|lit)$/.test(a.animationName || ""));
    [...run.anims, ...css].forEach((a) => { a.pause(); a.currentTime = t; });
    draw(t);
  }

  window.D0PassReveal = { play, stop, seek, SETTLED };
})();
