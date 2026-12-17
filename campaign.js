(() => {
  const FAQ = [
    [
      "报名最后一天注\u2060册，还有完整的 72 小时吗？",
      "有。北京时间 1 月 21 日 23:30 注册，截止时间是 1 月 24 日 23:30。"
    ],
    [
      "已经有 D0 会员，还能参加吗？",
      "可以。会员还剩 10 天时，从原到期时间起再加 30 天；已到期的，从开通时起算 30 天。持有 Pro 不能参加。"
    ],
    [
      "付款后没有开通怎么办？",
      "请用同一账号回到活动页查看原订单。显示「订单需处理」时，凭订单号联系支持，不要重新付款。"
    ],
    [
      "到期后会自动扣费吗？",
      "不会。活动会员只收一次费用，每个账号限购一次。购买后不能再领取试用权益。"
    ]
  ];

  const FULL_RULES = [
    [
      "参加资格",
      "仅限北京时间 2027/1/8 00:00 至 1/22 00:00 注册的新用户，每个账号限一次。持有 Pro、曾付费订阅或用过 7 天试用的账号不能参加。"
    ],
    [
      "有效入金",
      "从外部钱包或交易所转入你的 Donut 钱包，单笔到账至少 5 USDC 或 5 USDT，多笔不合并。Donut 账号之间的转账不计入。转账可能产生网络费。"
    ],
    [
      "名额",
      "数量有限，入金后也可能售罄；售罄时入金仍在你的钱包里，不扣会员费。"
    ],
    [
      "下单截止",
      "注册后 72 小时内完成入金和下单，最晚北京时间 2027/1/25 00:00。"
    ],
    [
      "付款与开通",
      "在 Infini 用加密货币另付 1 美元，付款确认后开通 30 天 D0 会员。"
    ],
    [
      "已有会员与到期",
      "已有 D0 会员的，从原到期时间起再加 30 天；已到期的，从开通时起算。购买后不能再领取试用。到期不自动续费。"
    ]
  ];

  const SCREEN_IDS = ["overview", "how", "try", "rules", "faq", "cta"];
  const NAV_IDS = ["overview", "how", "try", "rules", "faq"];

  /* x as fraction of viewport width (0.5 = center). Alternating choreography. */
  const KEYFRAMES = [
    { x: 0.50, y: 0.48, scale: 1.22, rx: 0,  ry: 0,   rz: 0,  halo: "rgba(170,150,255,0.38)" }, // Hero CENTER
    { x: 0.74, y: 0.50, scale: 1.02, rx: 5,  ry: -24, rz: -3, halo: "rgba(210,140,255,0.30)" }, // How RIGHT
    { x: 0.26, y: 0.50, scale: 1.10, rx: -4, ry: 24,  rz: 3,  halo: "rgba(120,210,220,0.28)" }, // Try LEFT
    { x: 0.74, y: 0.48, scale: 0.96, rx: 8,  ry: -18, rz: -2, halo: "rgba(230,140,170,0.28)" }, // Rules RIGHT
    { x: 0.26, y: 0.52, scale: 1.06, rx: -6, ry: 20,  rz: 4,  halo: "rgba(130,170,255,0.30)" }, // FAQ LEFT
    { x: 0.50, y: 0.58, scale: 0.92, rx: -4, ry: 0,   rz: 0,  halo: "rgba(190,150,255,0.34)" }  // CTA CENTER
  ];

  const BG_COLORS = [
    "#070916", // midnight indigo-obsidian
    "#1A0B2B", // vintage cosmic plum
    "#061E26", // retro astral teal
    "#220E19", // vintage burgundy-mars
    "#0A1530", // nocturnal cobalt-navy
    "#170B2D"  // twilight violet-indigo
  ];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- DOM ---- */
  const petActor = document.getElementById("petActor");
  const petRig = document.getElementById("petRig");
  const petHalo = document.getElementById("petHalo");
  const petVideo = document.getElementById("petVideo");
  const petPoster = document.getElementById("petPoster");
  const bgTint = document.getElementById("bgTint");
  const galaxy = document.getElementById("galaxy");
  const starsCanvas = document.getElementById("stars");
  const toast = document.getElementById("toast");
  const faqList = document.getElementById("faqList");
  const fullRules = document.getElementById("fullRules");
  const rulesModal = document.getElementById("rulesModal");

  /* ---- FAQ + rules ---- */
  function buildFaq() {
    if (!faqList) return;
    faqList.innerHTML = FAQ.map((pair, i) => {
      const q = pair[0];
      const a = pair[1];
      return (
        '<div class="faq-item" data-faq="' + i + '">' +
          '<button type="button" class="faq-q" aria-expanded="false">' +
            '<span>' + q + '</span><span class="faq-icon" aria-hidden="true">+</span>' +
          "</button>" +
          '<div class="faq-a">' + a + "</div>" +
        "</div>"
      );
    }).join("");

    faqList.addEventListener("click", (e) => {
      const btn = e.target.closest(".faq-q");
      if (!btn) return;
      const item = btn.closest(".faq-item");
      const open = item.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function buildRules() {
    if (!fullRules) return;
    fullRules.innerHTML = FULL_RULES.map((pair) => (
      '<div class="modal-rule"><h3>' + pair[0] + "</h3><p>" + pair[1] + "</p></div>"
    )).join("");
  }

  function openFaq(index) {
    const items = faqList ? faqList.querySelectorAll(".faq-item") : [];
    items.forEach((el, i) => {
      const on = i === index;
      el.classList.toggle("is-open", on);
      const btn = el.querySelector(".faq-q");
      if (btn) btn.setAttribute("aria-expanded", on ? "true" : "false");
    });
  }

  document.getElementById("openRules")?.addEventListener("click", () => {
    if (rulesModal) rulesModal.hidden = false;
  });
  document.getElementById("closeRules")?.addEventListener("click", () => {
    if (rulesModal) rulesModal.hidden = true;
  });
  rulesModal?.addEventListener("click", (e) => {
    if (e.target === rulesModal) rulesModal.hidden = true;
  });

  /* ---- Copy prompts ---- */
  let toastTimer = 0;
  document.querySelectorAll(".prompt").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy") || "";
      try {
        await navigator.clipboard.writeText(text);
      } catch (_) {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      if (toast) {
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.hidden = true; }, 1400);
      }
    });
  });

  /* ---- Starfield ---- */
  const ctx = starsCanvas ? starsCanvas.getContext("2d") : null;
  let stars = [];
  let dpr = 1;
  let starT = 0;

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildStars() {
    if (!starsCanvas || !ctx) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    starsCanvas.width = Math.floor(w * dpr);
    starsCanvas.height = Math.floor(h * dpr);
    starsCanvas.style.width = w + "px";
    starsCanvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rand = mulberry32(0xd010);
    const count = Math.floor((w * h) / 12000);
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rand() * w,
        y: rand() * h,
        r: 0.4 + rand() * 1.4,
        a: 0.2 + rand() * 0.55,
        tw: rand() * Math.PI * 2,
        sp: 0.6 + rand() * 1.8,
        warm: rand() > 0.7
      });
    }
  }

  function drawStars(t) {
    if (!ctx || !starsCanvas) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(t * 0.001 * s.sp + s.tw);
      const a = s.a * twinkle;
      ctx.beginPath();
      ctx.fillStyle = s.warm
        ? "rgba(255, 220, 180," + a + ")"
        : "rgba(230, 235, 255," + a + ")";
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---- Color helpers ---- */
  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpColor(c1, c2, t) {
    const A = hexToRgb(c1);
    const B = hexToRgb(c2);
    const r = Math.round(lerp(A[0], B[0], t));
    const g = Math.round(lerp(A[1], B[1], t));
    const b = Math.round(lerp(A[2], B[2], t));
    return "rgb(" + r + "," + g + "," + b + ")";
  }
  function lerpPose(a, b, t) {
    return {
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      scale: lerp(a.scale, b.scale, t),
      rx: lerp(a.rx, b.rx, t),
      ry: lerp(a.ry, b.ry, t),
      rz: lerp(a.rz, b.rz, t),
      halo: t < 0.5 ? a.halo : b.halo
    };
  }
  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  /* ---- Scroll progress across screens ---- */
  function getProgress() {
    const vh = window.innerHeight || 1;
    const centers = SCREEN_IDS.map((id) => {
      const el = document.getElementById(id);
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      return r.top + window.scrollY + r.height * 0.45;
    });
    const y = window.scrollY + vh * 0.45;
    if (y <= centers[0]) return 0;
    if (y >= centers[centers.length - 1]) return centers.length - 1;
    for (let i = 0; i < centers.length - 1; i++) {
      if (y >= centers[i] && y <= centers[i + 1]) {
        const t = (y - centers[i]) / Math.max(1, centers[i + 1] - centers[i]);
        return i + easeInOut(Math.min(1, Math.max(0, t)));
      }
    }
    return 0;
  }

  function activeIndex(progress) {
    return Math.min(SCREEN_IDS.length - 1, Math.max(0, Math.round(progress)));
  }

  /* ---- Spring state ---- */
  const spring = {
    x: KEYFRAMES[0].x,
    y: KEYFRAMES[0].y,
    scale: KEYFRAMES[0].scale,
    rx: 0, ry: 0, rz: 0,
    sx: 1, sy: 1,
    breath: 0,
    vx: 0, vy: 0, vs: 0,
    vrx: 0, vry: 0, vrz: 0
  };
  let target = { ...KEYFRAMES[0] };
  let lastScrollY = window.scrollY;
  let scrollVel = 0;
  let pointer = { x: 0.5, y: 0.5 };
  let frozen = false;
  let freezeIdx = 0;
  let lastTs = performance.now();

  function slotAnchor(selector, fallback) {
    const el = document.querySelector(selector);
    if (!el) return { x: fallback.x, y: fallback.y, slotH: 0 };
    const r = el.getBoundingClientRect();
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    return {
      x: (r.left + r.width / 2) / w,
      y: (r.top + r.height / 2) / h,
      slotH: r.height
    };
  }

  function poseForScreen(idx) {
    const kf = KEYFRAMES[idx];
    const narrow = window.innerWidth <= 860;
    if (idx === 0) {
      const a = slotAnchor("#heroPetSlot", kf);
      const base = narrow ? Math.min(window.innerWidth * 0.62, 300) : Math.min(window.innerWidth * 0.44, 500);
      const fit = a.slotH ? (a.slotH * 0.92) / base : (narrow ? 0.78 : 0.82);
      return { ...kf, x: a.x, y: a.y, scale: Math.min(narrow ? 0.95 : 0.86, Math.max(0.62, fit)) };
    }
    if (idx === 5) {
      const a = slotAnchor("#ctaPetSlot", kf);
      const base = narrow ? Math.min(window.innerWidth * 0.62, 300) : Math.min(window.innerWidth * 0.44, 500);
      const fit = a.slotH ? (a.slotH * 0.90) / base : (narrow ? 0.76 : 0.80);
      return { ...kf, x: 0.5, y: a.y, scale: Math.min(narrow ? 0.92 : 0.82, Math.max(0.58, fit)) };
    }
    return { ...kf };
  }

  function setTargetFromProgress(p) {
    const i = Math.floor(p);
    const f = p - i;
    const a = poseForScreen(Math.min(i, KEYFRAMES.length - 1));
    const b = poseForScreen(Math.min(i + 1, KEYFRAMES.length - 1));
    target = lerpPose(a, b, f);
  }

  function applyNarrowOverrides() {
    const narrow = window.innerWidth <= 860;
    document.body.classList.toggle("is-narrow", narrow);
    if (!narrow) return;
    // On mobile: keep pet more centered / slightly lower so content isn't crushed
    const idx = frozen ? freezeIdx : activeIndex(getProgress());
    if (idx === 0 || idx === 5) {
      const anchored = poseForScreen(idx);
      target.x = 0.5;
      target.y = anchored.y;
      target.scale = anchored.scale;
    } else {
      // still alternate but less extreme
      target.x = KEYFRAMES[idx].x > 0.5 ? 0.70 : 0.30;
      target.y = 0.78;
      target.scale = 0.52;
      target.ry *= 0.6;
    }
  }

  function springStep(dt) {
    const stiff = 14;
    const damp = 10;
    const fields = [
      ["x", "vx"], ["y", "vy"], ["scale", "vs"],
      ["rx", "vrx"], ["ry", "vry"], ["rz", "vrz"]
    ];
    for (const [k, vk] of fields) {
      const force = (target[k] - spring[k]) * stiff;
      spring[vk] = (spring[vk] + force * dt) * Math.exp(-damp * dt);
      spring[k] += spring[vk] * dt;
    }
    // squash from scroll velocity
    const squash = Math.max(-0.08, Math.min(0.08, scrollVel * 0.0012));
    spring.sx = 1 + squash;
    spring.sy = 1 - squash;
    spring.breath += dt;
  }

  function renderPet() {
    if (!petActor || !petRig) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const breathY = Math.sin(spring.breath * 1.2) * 6;
    const breathS = 1 + Math.sin(spring.breath * 1.2) * 0.012;
    const gazeX = (pointer.x - 0.5) * 6;
    const gazeY = (pointer.y - 0.5) * -4;

    const px = spring.x * w;
    const py = spring.y * h + breathY;
    const sc = spring.scale * breathS;
    const narrow = w <= 860;
    const base = narrow ? Math.min(w * 0.62, 300) : Math.min(w * 0.44, 500);
    const size = base;

    petActor.style.left = "0px";
    petActor.style.top = "0px";
    petActor.style.width = size + "px";
    petActor.style.height = size + "px";
    petActor.style.transform =
      "translate3d(" + (px - size / 2) + "px," + (py - size / 2) + "px,0)";

    petRig.style.transform =
      "perspective(900px) rotateX(" + (spring.rx + gazeY) + "deg) rotateY(" +
      (spring.ry + gazeX) + "deg) rotateZ(" + spring.rz + "deg) scale(" +
      (sc * spring.sx) + "," + (sc * spring.sy) + ")";

    if (petHalo) {
      petHalo.style.background =
        "radial-gradient(circle, " + (target.halo || KEYFRAMES[0].halo) + " 0%, transparent 68%)";
    }
  }

  function updateAtmosphere(progress) {
    const i = Math.floor(progress);
    const f = progress - i;
    const c1 = BG_COLORS[Math.min(i, BG_COLORS.length - 1)];
    const c2 = BG_COLORS[Math.min(i + 1, BG_COLORS.length - 1)];
    if (bgTint) bgTint.style.backgroundColor = lerpColor(c1, c2, f);

    if (galaxy) {
      const py = progress * -18;
      const px = Math.sin(progress * 0.9) * 12;
      galaxy.style.transform =
        "translate3d(" + px + "px," + py + "px,0) scale(1.08)";
      galaxy.style.opacity = String(0.42 + 0.1 * Math.sin(progress * 0.8));
    }

    // chapter nav + inview
    const idx = activeIndex(progress);
    document.querySelectorAll(".chapters a").forEach((a) => {
      const nav = a.getAttribute("data-nav");
      a.classList.toggle("is-active", nav === NAV_IDS[Math.min(idx, NAV_IDS.length - 1)]);
    });
    SCREEN_IDS.forEach((id, n) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle("is-inview", Math.abs(n - progress) < 0.72);
    });
  }

  /* ---- Freeze API for screenshots ---- */
  function freezePet(idx) {
    frozen = true;
    freezeIdx = Math.max(0, Math.min(KEYFRAMES.length - 1, idx | 0));
    target = poseForScreen(freezeIdx);
    Object.assign(spring, {
      x: target.x, y: target.y, scale: target.scale,
      rx: target.rx, ry: target.ry, rz: target.rz,
      vx: 0, vy: 0, vs: 0, vrx: 0, vry: 0, vrz: 0
    });
    applyNarrowOverrides();
    Object.assign(spring, {
      x: target.x, y: target.y, scale: target.scale,
      rx: target.rx, ry: target.ry, rz: target.rz
    });
    updateAtmosphere(freezeIdx);
    renderPet();
    // Ensure poster visible for headless capture
    if (petPoster) {
      petPoster.style.opacity = "1";
      petPoster.style.filter = "none";
    }
    if (petVideo) {
      try { petVideo.pause(); } catch (_) {}
      petVideo.style.opacity = "0";
    }
    if (petRig) {
      petRig.style.mixBlendMode = "screen";
      petRig.style.opacity = "1";
    }
  }

  function unfreezePet() {
    frozen = false;
    if (petVideo) {
      petVideo.style.opacity = "0.92";
      petVideo.play?.().catch(() => {});
    }
  }

  /* ---- RAF loop ---- */
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    starT = ts;

    const sy = window.scrollY;
    scrollVel = scrollVel * 0.85 + (sy - lastScrollY) * 0.15;
    lastScrollY = sy;

    if (!frozen) {
      const p = getProgress();
      setTargetFromProgress(p);
      applyNarrowOverrides();
      if (!reduceMotion) springStep(dt);
      else Object.assign(spring, {
        x: target.x, y: target.y, scale: target.scale,
        rx: target.rx, ry: target.ry, rz: target.rz
      });
      updateAtmosphere(p);
    } else {
      updateAtmosphere(freezeIdx);
    }

    renderPet();
    if (!reduceMotion) drawStars(starT);
    requestAnimationFrame(frame);
  }

  /* ---- Init ---- */
  function ensureVideo() {
    if (!petVideo) return;
    petVideo.muted = true;
    petVideo.playsInline = true;
    const play = () => petVideo.play().catch(() => {});
    play();
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) play();
    });
  }

  window.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX / Math.max(1, window.innerWidth);
    pointer.y = e.clientY / Math.max(1, window.innerHeight);
  }, { passive: true });

  window.addEventListener("resize", () => {
    buildStars();
    if (!reduceMotion) drawStars(starT);
  });

  buildFaq();
  buildRules();
  buildStars();
  ensureVideo();
  document.getElementById("overview")?.classList.add("is-inview");
  setTargetFromProgress(0);
  Object.assign(spring, {
    x: target.x, y: target.y, scale: target.scale,
    rx: target.rx, ry: target.ry, rz: target.rz
  });
  updateAtmosphere(0);
  renderPet();
  requestAnimationFrame(frame);

  window.__v10 = {
    freezePet,
    unfreezePet,
    openFaq,
    KEYFRAMES,
    SCREEN_IDS
  };
})();
