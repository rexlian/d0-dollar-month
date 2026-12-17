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

  const STAGE_LABELS = [
    "STAGE 01 // IDLE",
    "STAGE 02 // GUIDE",
    "STAGE 03 // LISTEN",
    "STAGE 04 // AUDIT",
    "STAGE 05 // PEEK",
    "STAGE 06 // LAUNCH"
  ];

  const CHAPTER_IDS = ["overview", "how", "try", "rules", "faq", "cta"];
  const NAV_IDS = ["overview", "how", "try", "rules", "faq"];

  const POSES = [
    { scale: 1.0,  x: 0,   y: 0,   rx: 0,   ry: 0,   rz: 0 },
    { scale: 1.08, x: -18, y: -10, rx: 6,   ry: -18, rz: -4 },
    { scale: 1.22, x: -8,  y: 6,   rx: -8,  ry: 10,  rz: 3 },
    { scale: 0.94, x: 12,  y: -18, rx: 22,  ry: -8,  rz: 0 },
    { scale: 1.18, x: 36,  y: 14,  rx: -12, ry: 22,  rz: 18 },
    { scale: 1.14, x: -10, y: -6,  rx: -16, ry: -6,  rz: -2 }
  ];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Cosmic canvas: retro milky way + stars + dither ---- */
  const canvas = document.getElementById("cosmos");
  const ctx = canvas ? canvas.getContext("2d", { alpha: false }) : null;
  let stars = [];
  let dustSeed = 1;
  let scrollP = 0;
  let cosmosRaf = 0;
  let cosmosDirty = true;
  let dpr = 1;

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildStars(w, h) {
    const rand = mulberry32(0xd0c05);
    const count = Math.floor((w * h) / 14000);
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rand(),
        y: rand(),
        r: 0.55 + rand() * 1.25,
        a: 0.25 + rand() * 0.55,
        warm: rand() > 0.62,
        layer: rand() > 0.55 ? 1 : 0
      });
    }
  }

  function resizeCosmos() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars(w, h);
    dustSeed = (w * 13 + h * 7) % 9973;
    cosmosDirty = true;
  }

  function drawHalftoneBand(w, h, offsetY, rot) {
    if (!ctx) return;
    const rand = mulberry32(dustSeed + 17);
    ctx.save();
    ctx.translate(w * 0.68, h * 0.48 + offsetY);
    ctx.rotate((-18 + rot) * Math.PI / 180);
    const bw = w * 1.15;
    const bh = h * 0.42;

    // soft recessed dust cloud
    const g = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    g.addColorStop(0, "rgba(24, 17, 51, 0)");
    g.addColorStop(0.25, "rgba(24, 17, 51, 0.55)");
    g.addColorStop(0.5, "rgba(47, 27, 73, 0.62)");
    g.addColorStop(0.72, "rgba(24, 17, 51, 0.4)");
    g.addColorStop(1, "rgba(24, 17, 51, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, bw / 2, bh / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // sepia stardust mist
    const mist = ctx.createRadialGradient(0, 0, 10, 0, 0, bw * 0.35);
    mist.addColorStop(0, "rgba(232, 200, 150, 0.075)");
    mist.addColorStop(0.55, "rgba(183, 148, 255, 0.035)");
    mist.addColorStop(1, "rgba(232, 200, 150, 0)");
    ctx.fillStyle = mist;
    ctx.beginPath();
    ctx.ellipse(0, 0, bw * 0.38, bh * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // risograph / dithered dot screen
    ctx.globalAlpha = 0.14;
    const step = 5;
    for (let y = -bh / 2; y < bh / 2; y += step) {
      for (let x = -bw / 2; x < bw / 2; x += step) {
        const nx = x / (bw / 2);
        const ny = y / (bh / 2);
        const fall = Math.max(0, 1 - (nx * nx * 0.7 + ny * ny));
        if (fall < 0.12) continue;
        if (rand() > fall * 0.85) continue;
        const rr = 0.5 + rand() * 0.9 * fall;
        ctx.fillStyle = rand() > 0.7 ? "rgba(232,200,150,0.9)" : "rgba(180,160,220,0.75)";
        ctx.beginPath();
        ctx.arc(x + rand() * 1.5, y + rand() * 1.5, rr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function paintCosmos() {
    if (!canvas || !ctx) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.fillStyle = "#07060b";
    ctx.fillRect(0, 0, w, h);

    const parallax = scrollP * 40;
    const rot = scrollP * 8;

    // deep indigo wash on right (behind pet)
    const wash = ctx.createRadialGradient(w * 0.72, h * 0.45, 20, w * 0.72, h * 0.45, w * 0.42);
    wash.addColorStop(0, "rgba(40, 24, 70, 0.35)");
    wash.addColorStop(0.55, "rgba(24, 17, 51, 0.18)");
    wash.addColorStop(1, "rgba(7, 6, 11, 0)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);

    drawHalftoneBand(w, h, -parallax * 0.35, rot);

    // stars with layered parallax
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const py = (s.y * h + (s.layer ? -parallax * 0.55 : -parallax * 0.25) + h * 4) % h;
      const px = (s.x * w + (s.layer ? scrollP * 12 : scrollP * 5) + w * 4) % w;
      ctx.beginPath();
      ctx.fillStyle = s.warm
        ? `rgba(243, 232, 210, ${s.a})`
        : `rgba(190, 210, 245, ${s.a * 0.9})`;
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // faint celestial crosshair near pet stage (desktop)
    if (w >= 960) {
      const cx = w * 0.74;
      const cy = h * 0.48;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((scrollP * 60) * Math.PI / 180);
      ctx.strokeStyle = "rgba(232, 213, 176, 0.12)";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(-28, 0); ctx.lineTo(28, 0);
      ctx.moveTo(0, -28); ctx.lineTo(0, 28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    cosmosDirty = false;
  }

  function requestCosmos() {
    cosmosDirty = true;
    if (!cosmosRaf) {
      cosmosRaf = requestAnimationFrame(() => {
        cosmosRaf = 0;
        if (cosmosDirty) paintCosmos();
      });
    }
  }

  if (canvas && ctx) {
    resizeCosmos();
    paintCosmos();
    window.addEventListener("resize", () => {
      resizeCosmos();
      requestCosmos();
    });
  }

  /* ---- Pet video / still ---- */
  const video = document.getElementById("petVideo");
  const still = document.getElementById("petStill");
  if (video) {
    const markReady = () => video.classList.add("is-ready");
    video.addEventListener("loadeddata", markReady);
    video.addEventListener("playing", markReady);
    video.play().catch(() => {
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

      const idx = document.createElement("span");
      idx.className = "faq-idx";
      idx.textContent = String(i + 1).padStart(2, "0");

      const text = document.createElement("span");
      text.className = "faq-q-text";
      text.textContent = item[0];

      const plus = document.createElement("span");
      plus.className = "faq-toggle";
      plus.setAttribute("aria-hidden", "true");
      plus.textContent = "+";

      btn.appendChild(idx);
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
      const block = document.createElement("div");
      block.className = "modal-rule";
      const h = document.createElement("h3");
      h.textContent = rule[0];
      const p = document.createElement("p");
      p.textContent = rule[1];
      block.appendChild(h);
      block.appendChild(p);
      fullRules.appendChild(block);
    });
  }

  const rulesModal = document.getElementById("rulesModal");
  const openRules = document.getElementById("openRules");
  const closeRules = document.getElementById("closeRules");
  function setModal(open) {
    if (!rulesModal) return;
    rulesModal.hidden = !open;
  }
  if (openRules) openRules.addEventListener("click", () => setModal(true));
  if (closeRules) closeRules.addEventListener("click", () => setModal(false));
  if (rulesModal) {
    rulesModal.addEventListener("click", (e) => {
      if (e.target === rulesModal) setModal(false);
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setModal(false);
  });

  /* ---- Prompt / slip copy ---- */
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

  document.querySelectorAll(".slip").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy") || "";
      try {
        await navigator.clipboard.writeText(text);
      } catch (_) {}
      const hint = btn.querySelector(".slip-copy");
      if (hint) hint.textContent = "已复制";
      btn.classList.add("is-copied");
      showToast("已复制");
      setTimeout(() => {
        btn.classList.remove("is-copied");
        if (hint) hint.textContent = "复制 ↗";
      }, 1600);
    });
  });

  /* ---- Chapter bar ---- */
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
    let best = NAV_IDS[0];
    let bestDist = Infinity;
    NAV_IDS.forEach((id) => {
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

  /* ---- Focus-band DOF ---- */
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
    const maxBlur = narrow ? 3.6 : 6.2;
    const minOpacity = narrow ? 0.32 : 0.24;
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
      const mid = r.top + r.height * 0.5;
      const dy = narrow
        ? Math.abs(mid - focal)
        : focal < r.top ? r.top - focal : focal > r.bottom ? focal - r.bottom : 0;
      let t = 0;
      if (dy > bandHalf) {
        t = Math.min(1, (dy - bandHalf) / falloff);
        t = easeOutCubic(t);
      }
      el.style.setProperty("--focus-blur", (maxBlur * t).toFixed(2) + "px");
      el.style.setProperty("--focus-opacity", (1 - (1 - minOpacity) * t).toFixed(3));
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

  /* ---- Pet choreography ---- */
  const petLayers = [...document.querySelectorAll(".pet-layer")];
  const petRig = document.getElementById("petRig");
  const orbital = document.getElementById("orbital");
  const stageStamp = document.getElementById("stageStamp");
  const scrollDeg = document.getElementById("scrollDeg");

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
  let petRaf = 0;
  let petFrozen = false;

  function chapterProgress() {
    const narrow = window.matchMedia("(max-width: 959px)").matches;
    if (narrow) {
      if (window.scrollY < 48) return 0;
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
    const i0 = Math.floor(p);
    const i1 = Math.min(POSES.length - 1, i0 + 1);
    const local = easeInOutCubic(p - i0);
    const pose = lerpPose(POSES[i0], POSES[i1], local);

    // morph layers with blur pulse at mid-crossfade
    petLayers.forEach((layer) => {
      const idx = Number(layer.getAttribute("data-pet") || "-1");
      let opacity = 0;
      let blur = 8;
      let sc = 0.94;
      if (idx === i0 && idx === i1) {
        opacity = 1; blur = 0; sc = 1;
      } else if (idx === i0) {
        opacity = 1 - local;
        blur = local * 12;
        sc = 1 - local * 0.06;
      } else if (idx === i1) {
        opacity = local;
        blur = (1 - local) * 12;
        sc = 0.94 + local * 0.06;
      }
      const active = opacity > 0.45;
      layer.classList.toggle("is-active", active);
      layer.style.opacity = String(opacity);
      layer.style.filter = `blur(${blur.toFixed(2)}px)`;
      layer.style.transform = `scale(${sc.toFixed(3)})`;
    });

    const stageIdx = Math.round(p);
    if (stageStamp) stageStamp.textContent = STAGE_LABELS[stageIdx] || STAGE_LABELS[0];

    if (orbital) {
      const rot = p * 60;
      orbital.style.transform = `rotate(${rot.toFixed(2)}deg)`;
      if (stageStamp) stageStamp.style.transform = `translateX(-50%) rotate(${(-rot).toFixed(2)}deg)`;
    }

    if (scrollDeg) {
      const deg = Math.round((p / Math.max(1, POSES.length - 1)) * 360);
      scrollDeg.textContent = String(deg).padStart(2, "0") + "°";
    }

    // ambient float + mouse parallax
    breath += 0.016;
    mouseX += (mouseTX - mouseX) * 0.08;
    mouseY += (mouseTY - mouseY) * 0.08;
    const floatY = Math.sin(breath) * 6;
    const floatX = Math.cos(breath * 0.7) * 3;

    if (!narrow) {
      const mx = mouseX * 10;
      const my = mouseY * 8;
      petRig.style.transform =
        `translate3d(${(pose.x + floatX + mx).toFixed(2)}px, ${(pose.y + floatY + my).toFixed(2)}px, 0) ` +
        `rotateX(${(pose.rx - mouseY * 4).toFixed(2)}deg) ` +
        `rotateY(${(pose.ry + mouseX * 6).toFixed(2)}deg) ` +
        `rotateZ(${pose.rz.toFixed(2)}deg) ` +
        `scale(${pose.scale.toFixed(3)})`;
    } else {
      petRig.style.transform =
        `translate3d(${floatX.toFixed(2)}px, ${floatY.toFixed(2)}px, 0) scale(1)`;
    }

    lastP = p;
    scrollP = p / Math.max(1, POSES.length - 1);
    requestCosmos();
  }

  function petTick() {
    petRaf = 0;
    if (petFrozen) return;
    const p = chapterProgress();
    applyPetChoreography(p);
    petRaf = requestAnimationFrame(petTick);
  }

  if (!reduceMotion) {
    petRaf = requestAnimationFrame(petTick);
  } else {
    applyPetChoreography(0);
  }

  window.addEventListener(
    "mousemove",
    (e) => {
      const cx = window.innerWidth * 0.72;
      const cy = window.innerHeight * 0.5;
      mouseTX = (e.clientX - cx) / Math.max(220, window.innerWidth * 0.25);
      mouseTY = (e.clientY - cy) / Math.max(180, window.innerHeight * 0.35);
      mouseTX = Math.max(-1, Math.min(1, mouseTX));
      mouseTY = Math.max(-1, Math.min(1, mouseTY));
    },
    { passive: true }
  );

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

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      collectLines();
      requestFocusPass();
    });
  }

  // Smooth-scroll anchors for in-page CTAs
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href").slice(1);
      if (!id) return;
      const el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      scrollChapterIntoFocus(id);
    });
  });

  window.__v9 = {
    collectLines,
    requestFocusPass,
    applyPetChoreography,
    openFaq: (i) => {
      openFaq = i;
      renderFaq();
      requestFocusPass();
    },
    chapterProgress,
    freezePet(p) {
      petFrozen = true;
      if (petRaf) cancelAnimationFrame(petRaf);
      petRaf = 0;
      applyPetChoreography(typeof p === "number" ? p : 0);
    },
    unfreezePet() {
      petFrozen = false;
      if (!petRaf && !reduceMotion) petRaf = requestAnimationFrame(petTick);
    }
  };
})();
