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

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Pet video / still ---- */
  const video = document.getElementById("petVideo");
  const still = document.getElementById("petStill");
  if (video) {
    const markReady = () => video.classList.add("is-ready");
    video.addEventListener("loadeddata", markReady);
    video.addEventListener("playing", markReady);
    video.play().catch(() => {
      /* autoplay blocked — keep poster/still visible */
      if (still) still.style.opacity = "1";
    });
  }

  /* ---- FAQ ---- */
  const faqList = document.getElementById("faqList");
  let openFaq = -1;
  const params = new URLSearchParams(location.search);
  if (params.get("faq") === "open") openFaq = 0;

  function renderFaq() {
    if (!faqList) return;
    faqList.innerHTML = "";
    FAQ.forEach((item, i) => {
      const row = document.createElement("div");
      row.className = "faq-item" + (openFaq === i ? " is-open" : "");
      row.dataset.focusLine = "";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "faq-q";
      btn.setAttribute("aria-expanded", openFaq === i ? "true" : "false");

      const text = document.createElement("span");
      text.className = "faq-q-text";
      text.textContent = item[0];

      const plus = document.createElement("span");
      plus.className = "faq-toggle";
      plus.setAttribute("aria-hidden", "true");
      plus.textContent = openFaq === i ? "−" : "+";

      btn.appendChild(text);
      btn.appendChild(plus);

      const ans = document.createElement("div");
      ans.className = "faq-a";
      ans.textContent = item[1];

      btn.addEventListener("click", () => {
        openFaq = openFaq === i ? -1 : i;
        renderFaq();
        requestFocusPass();
      });

      row.appendChild(btn);
      row.appendChild(ans);
      faqList.appendChild(row);
    });
  }
  renderFaq();

  /* ---- Full rules modal ---- */
  const fullRules = document.getElementById("fullRules");
  if (fullRules) {
    FULL_RULES.forEach((rule) => {
      const wrap = document.createElement("div");
      wrap.className = "full-rule";
      const h = document.createElement("h3");
      h.textContent = rule[0];
      const p = document.createElement("p");
      p.textContent = rule[1];
      wrap.appendChild(h);
      wrap.appendChild(p);
      fullRules.appendChild(wrap);
    });
  }

  const modal = document.getElementById("rulesModal");
  const openRulesBtn = document.getElementById("openRules");
  const closeRulesBtn = document.getElementById("closeRules");

  function openModal() {
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
  }
  openRulesBtn && openRulesBtn.addEventListener("click", openModal);
  closeRulesBtn && closeRulesBtn.addEventListener("click", closeModal);
  modal &&
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  /* ---- Prompt copy ---- */
  const toast = document.getElementById("toast");
  let toastTimer = 0;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 1400);
  }

  document.querySelectorAll(".prompt").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy") || "";
      try {
        await navigator.clipboard.writeText(text);
      } catch (_) {
        /* ignore */
      }
      const hint = btn.querySelector(".prompt-hint");
      if (hint) hint.textContent = "已复制";
      btn.classList.add("is-copied");
      showToast("已复制");
      setTimeout(() => {
        btn.classList.remove("is-copied");
        if (hint) hint.textContent = "点击复制";
      }, 1600);
    });
  });

  /* ---- Chapter bar + smooth scroll into focus band ---- */
  const chapters = ["overview", "how", "try", "rules", "faq"];
  const bar = document.getElementById("chapterBar");

  function focusBandY() {
    return window.innerHeight * (window.innerWidth < 960 ? 0.48 : 0.495);
  }

  function scrollChapterIntoFocus(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const target = el.querySelector("[data-focus-line]") || el;
    const rect = target.getBoundingClientRect();
    const y = window.scrollY + rect.top - focusBandY() + rect.height * 0.35;
    window.scrollTo({ top: Math.max(0, y), behavior: reduceMotion ? "auto" : "smooth" });
  }

  if (bar) {
    bar.querySelectorAll("button[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        scrollChapterIntoFocus(btn.getAttribute("data-goto"));
      });
    });
  }

  function updateActiveChapter() {
    if (!bar) return;
    const band = focusBandY();
    let best = chapters[0];
    let bestDist = Infinity;
    chapters.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const mid = r.top + Math.min(r.height, window.innerHeight) * 0.25;
      const d = Math.abs(mid - band);
      if (d < bestDist) {
        bestDist = d;
        best = id;
      }
    });
    bar.querySelectorAll("button[data-goto]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-goto") === best);
    });
  }

  /* ---- Focus-band depth-of-field engine ---- */
  let lines = [];
  let raf = 0;
  let needsPass = true;

  function collectLines() {
    lines = Array.from(document.querySelectorAll("[data-focus-line]"));
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function applyFocus() {
    const vh = window.innerHeight;
    const narrow = window.innerWidth < 960;
    const focal = vh * (narrow ? 0.48 : 0.495);
    const bandHalf = narrow ? 168 : 180;
    const maxBlur = narrow ? 3.8 : 6.5;
    const minOpacity = narrow ? 0.3 : 0.22;
    const falloff = narrow ? vh * 0.4 : vh * 0.38;

    if (reduceMotion) {
      lines.forEach((el) => {
        el.style.setProperty("--focus-blur", "0px");
        el.style.setProperty("--focus-opacity", "1");
      });
      return;
    }

    for (let i = 0; i < lines.length; i++) {
      const el = lines[i];
      const r = el.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) {
        el.style.setProperty("--focus-blur", maxBlur + "px");
        el.style.setProperty("--focus-opacity", String(minOpacity));
        continue;
      }
      // Distance from the focal line to the block's box (0 when the focal line crosses it)
      const mid = r.top + r.height * 0.5;
      const dy = narrow
        ? Math.abs(mid - focal)
        : focal < r.top ? r.top - focal : focal > r.bottom ? focal - r.bottom : 0;
      let t = 0;
      if (dy > bandHalf) {
        t = Math.min(1, (dy - bandHalf) / falloff);
        t = easeOutCubic(t);
      }
      const blur = maxBlur * t;
      const opacity = 1 - (1 - minOpacity) * t;
      el.style.setProperty("--focus-blur", blur.toFixed(2) + "px");
      el.style.setProperty("--focus-opacity", opacity.toFixed(3));
    }
  }

  function tick() {
    raf = 0;
    if (needsPass) {
      needsPass = false;
      applyFocus();
      updateActiveChapter();
    }
  }

  function requestFocusPass() {
    needsPass = true;
    if (!raf) raf = requestAnimationFrame(tick);
  }

  collectLines();
  requestFocusPass();

  window.addEventListener(
    "scroll",
    () => {
      requestFocusPass();
    },
    { passive: true }
  );
  window.addEventListener("resize", () => {
    collectLines();
    requestFocusPass();
  });

  // Recollect after fonts settle / FAQ re-render
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      collectLines();
      requestFocusPass();
    });
  }


  /* ---- Pet scroll-scrubbed 3D morph choreography ---- */
  const CHAPTER_IDS = ["overview", "how", "try", "rules", "faq", "cta"];
  const petLayers = [...document.querySelectorAll(".pet-layer")];
  const petRig = document.getElementById("petRig");
  const petWrap = document.getElementById("petWrap");

  // Per-chapter stage composition: scale + translate + base 3D tilt personality
  const POSES = [
    { scale: 1.0,  x: 0,   y: 0,   rx: 0,   ry: 0,   rz: 0 },      // hero idle
    { scale: 1.08, x: -18, y: -10, rx: 6,   ry: -18, rz: -4 },     // how guide
    { scale: 1.22, x: -8,  y: 6,   rx: -8,  ry: 10,  rz: 3 },      // try macro
    { scale: 0.94, x: 12,  y: -18, rx: 22,  ry: -8,  rz: 0 },      // rules high-angle
    { scale: 1.18, x: 36,  y: 14,  rx: -12, ry: 22,  rz: 18 },     // faq peek
    { scale: 1.14, x: -10, y: -6,  rx: -16, ry: -6,  rz: -2 }      // cta heroic
  ];

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function lerpPose(a, b, t) {
    return {
      scale: lerp(a.scale, b.scale, t),
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      rx: lerp(a.rx, b.rx, t),
      ry: lerp(a.ry, b.ry, t),
      rz: lerp(a.rz, b.rz, t)
    };
  }

  let mouseTX = 0;
  let mouseTY = 0;
  let mouseX = 0;
  let mouseY = 0;
  let breath = 0;
  let lastP = 0;

  function chapterProgress() {
    const narrow = window.matchMedia("(max-width: 959px)").matches;
    if (narrow) {
      // On narrow: pick nearest chapter by viewport center, no continuous morph scrub
      const mid = window.scrollY + window.innerHeight * 0.42;
      let best = 0;
      let bestDist = Infinity;
      CHAPTER_IDS.forEach((id, i) => {
        const el = document.getElementById(id);
        if (!el) return;
        const c = el.offsetTop + el.offsetHeight * 0.35;
        const d = Math.abs(c - mid);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      return best;
    }

    const chapters = CHAPTER_IDS.map((id) => document.getElementById(id)).filter(Boolean);
    if (!chapters.length) return 0;
    const focal = window.scrollY + window.innerHeight * 0.48;
    // progress across chapter centers
    const centers = chapters.map((el) => el.offsetTop + Math.min(el.offsetHeight, window.innerHeight) * 0.45);
    if (focal <= centers[0]) return 0;
    if (focal >= centers[centers.length - 1]) return centers.length - 1;
    for (let i = 0; i < centers.length - 1; i++) {
      if (focal >= centers[i] && focal <= centers[i + 1]) {
        const t = (focal - centers[i]) / Math.max(1, centers[i + 1] - centers[i]);
        return i + Math.min(1, Math.max(0, t));
      }
    }
    return 0;
  }

  function applyPetChoreography(p) {
    if (!petLayers.length || !petRig) return;
    const narrow = window.matchMedia("(max-width: 959px)").matches;
    lastP = p;

    const i = Math.floor(p);
    const j = Math.min(POSES.length - 1, i + 1);
    const local = Math.min(1, Math.max(0, p - i));
    const t = easeInOutCubic(local);

    // Cross-morph opacities with mid blur pulse
    petLayers.forEach((layer, idx) => {
      let opacity = 0;
      if (idx === i) opacity = 1 - t;
      if (idx === j && j !== i) opacity = t;
      if (idx === i && i === j) opacity = 1;

      // On narrow: snap to nearest, only show idle on hero; show angle stills on other chapters
      if (narrow) {
        const nearest = Math.round(p);
        opacity = idx === nearest ? 1 : 0;
        // Prefer real video only on hero
        if (nearest === 0 && idx === 0) opacity = 1;
      }

      layer.style.opacity = String(opacity);
      layer.classList.toggle("is-active", opacity > 0.55);

      // Mid-transition sculptural blur (desktop only)
      let blur = 0;
      if (!narrow && !reduceMotion && i !== j && (idx === i || idx === j)) {
        const pulse = Math.sin(t * Math.PI); // 0 -> 1 -> 0
        blur = pulse * 6;
      }
      layer.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "none";

      // Subtle opposing rotate during crossfade for morph feel
      if (!narrow && !reduceMotion && (idx === i || idx === j) && i !== j) {
        const dir = idx === i ? -1 : 1;
        const turn = (1 - Math.abs(0.5 - t) * 2) * 8 * dir;
        layer.style.transform = `rotateY(${turn.toFixed(2)}deg) scale(${(1 + pulseScale(t) * (idx === j ? 0.04 : -0.02)).toFixed(3)})`;
      } else {
        layer.style.transform = "none";
      }
    });

    function pulseScale(tt) {
      return Math.sin(tt * Math.PI);
    }

    const pose = i === j ? POSES[i] : lerpPose(POSES[i], POSES[j], t);

    // Ambient breath + mouse parallax (desktop)
    const b = reduceMotion ? 0 : Math.sin(breath) * 6;
    const bx = reduceMotion ? 0 : Math.cos(breath * 0.85) * 3;
    const parallaxX = narrow || reduceMotion ? 0 : mouseX * 10;
    const parallaxY = narrow || reduceMotion ? 0 : mouseY * 8;
    const tiltY = narrow || reduceMotion ? 0 : mouseX * 8;
    const tiltX = narrow || reduceMotion ? 0 : -mouseY * 6;

    const scale = narrow ? (Math.round(p) === 0 ? 1 : 0.92) : pose.scale;
    const tx = narrow ? 0 : pose.x + bx + parallaxX;
    const ty = narrow ? 0 : pose.y + b + parallaxY;
    const rx = narrow ? 0 : pose.rx + tiltX;
    const ry = narrow ? 0 : pose.ry + tiltY;
    const rz = narrow ? 0 : pose.rz;

    petRig.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
  }

  let petRaf = 0;
  let needsPet = true;
  function petTick(now) {
    petRaf = 0;
    breath = (now || performance.now()) / 900;
    mouseX += (mouseTX - mouseX) * 0.08;
    mouseY += (mouseTY - mouseY) * 0.08;
    if (needsPet) {
      needsPet = false;
      applyPetChoreography(chapterProgress());
    } else {
      // keep ambient breath updating
      applyPetChoreography(lastP);
    }
    petRaf = requestAnimationFrame(petTick);
  }

  function requestPetPass() {
    needsPet = true;
  }

  window.addEventListener(
    "scroll",
    () => {
      requestPetPass();
    },
    { passive: true }
  );
  window.addEventListener("resize", requestPetPass);
  window.addEventListener(
    "mousemove",
    (e) => {
      if (window.matchMedia("(max-width: 959px)").matches) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      mouseTX = Math.max(-1, Math.min(1, nx));
      mouseTY = Math.max(-1, Math.min(1, ny));
    },
    { passive: true }
  );

  requestPetPass();
  if (!petRaf) petRaf = requestAnimationFrame(petTick);

  // Expose for capture tooling
  window.__v8 = {
    collectLines,
    requestFocusPass,
    scrollChapterIntoFocus,
    requestPetPass,
    chapterProgress,
    applyPetChoreography,
    openFaq: (i) => {
      openFaq = i;
      renderFaq();
      collectLines();
      requestFocusPass();
      requestPetPass();
    }
  };
})();
