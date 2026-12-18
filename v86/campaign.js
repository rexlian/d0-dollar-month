/* ==========================================================================
   D0 "$1 用 D0 一个月" — v86c Campaign Controller + Complete i18n + 3-Step Join Modal
   ========================================================================== */
(() => {
  "use strict";

  const I18N = window.V86_I18N || {};
  const SUPPORTED_LOCALES = ["zh-CN", "zh-TW", "en"];

  function normalizeLocale(raw) {
    if (!raw) return null;
    const s = String(raw).trim().toLowerCase();
    if (s === "en" || s.startsWith("en-")) return "en";
    if (s === "zh-tw" || s === "zh-hant" || s === "zh-hk" || s === "tw") return "zh-TW";
    if (s === "zh-cn" || s === "zh-hans" || s === "zh" || s === "cn") return "zh-CN";
    return null;
  }

  function detectInitialLocale() {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = normalizeLocale(params.get("lang"));
      if (fromUrl && I18N[fromUrl]) return fromUrl;
    } catch {}
    try {
      const saved = normalizeLocale(localStorage.getItem("d0:locale"));
      if (saved && I18N[saved]) return saved;
    } catch {}
    return "zh-CN";
  }

  let currentLocale = detectInitialLocale();
  function T() {
    return I18N[currentLocale] || I18N["zh-CN"];
  }

  /* ---- Structural definitions (text comes from I18N[currentLocale]) ---- */
  const PRIMARY_STATES = [
    { id: "intro", substates: null },
    {
      id: "deposit",
      substates: [
        { key: "deposit", defId: "deposit" },
        { key: "wallet-preparing", defId: "wallet-preparing" },
        { key: "deposit-not-found", defId: "deposit-not-found" },
        { key: "deposit-confirming", defId: "deposit-confirming" },
        { key: "deposit-invalid", defId: "deposit-invalid" }
      ]
    },
    {
      id: "pay",
      substates: [
        { key: "ready-to-pay", defId: "ready-to-pay" },
        { key: "pending-payment", defId: "pending-payment" }
      ]
    },
    {
      id: "confirming",
      substates: [
        { key: "confirming-payment", defId: "confirming-payment" },
        { key: "payment-still-confirming", defId: "payment-still-confirming" },
        { key: "activating", defId: "activating" }
      ]
    },
    {
      id: "activated",
      substates: [{ key: "activated", defId: "activated" }]
    },
    {
      id: "order-issue",
      substates: [{ key: "order-issue", defId: "order-issue" }]
    },
    {
      id: "unavailable",
      substates: [
        { key: "before", defId: "not-started" },
        { key: "ended", defId: "ended" },
        { key: "sold-out", defId: "sold-out" },
        { key: "ineligible", defId: "ineligible" },
        { key: "expired", defId: "expired" },
        { key: "service-unavailable", defId: "service-unavailable" }
      ]
    }
  ];

  const STATUS_META = {
    deposit: { tone: "accent", countdown: "72h", allowLowStock: true, actions: [{ primary: true, action: "open-join" }, { primary: false }] },
    "wallet-preparing": { tone: "neutral", actions: [{ primary: true }] },
    "deposit-not-found": { tone: "warn", countdown: "72h", allowLowStock: true, actions: [{ primary: true }, { primary: false, action: "open-join" }] },
    "deposit-confirming": { tone: "warm", countdown: "72h", allowLowStock: true, actions: [{ primary: true, action: "goto:ready-to-pay" }] },
    "deposit-invalid": { tone: "warn", countdown: "72h", hasReasons: true, actions: [{ primary: true, action: "open-join" }] },
    "ready-to-pay": { tone: "accent", countdown: "72h", allowLowStock: true, actions: [{ primary: true, action: "open-join-pay" }] },
    "pending-payment": { tone: "warm", countdown: "30m", orderNo: "D0-20270112-8941", actions: [{ primary: true, action: "open-join-pay" }] },
    "confirming-payment": { tone: "warm", orderNo: "D0-20270112-8941", actions: [{ primary: true, action: "goto:activating" }] },
    "payment-still-confirming": { tone: "warn", orderNo: "D0-20270112-8941", actions: [{ primary: true }] },
    activating: { tone: "accent", orderNo: "D0-20270112-8941", actions: [{ primary: true, action: "goto:activated" }] },
    activated: { tone: "ok", orderNo: "D0-20270112-8941", actions: [{ primary: true }] },
    "order-issue": { tone: "danger", orderNo: "D0-20270112-8941", actions: [{ primary: true }] },
    "not-started": { tone: "neutral", actions: [{ primary: true, action: "open-rules" }] },
    ended: { tone: "neutral", actions: [{ primary: true, action: "open-rules" }] },
    "sold-out": { tone: "neutral", actions: [{ primary: true }] },
    ineligible: { tone: "neutral", actions: [{ primary: true, action: "open-rules" }] },
    expired: { tone: "neutral", actions: [{ primary: true, action: "open-rules" }] },
    "service-unavailable": { tone: "warn", actions: [{ primary: true }] }
  };

  const currentSubMap = {
    deposit: "deposit",
    pay: "ready-to-pay",
    confirming: "confirming-payment",
    activated: "activated",
    "order-issue": "order-issue",
    unavailable: "sold-out"
  };
  let currentInvalidReason = "under";
  let currentState = "intro";
  let lowStockOn = false;
  let sub24hOn = true;
  let cd72Sec = 17 * 3600 + 42 * 60 + 18;
  let cd30Sec = 24 * 60 + 51;
  let openFaqIdx = 0;

  /* ---- DOM References ---- */
  const chapters = Array.from(document.querySelectorAll(".chapter"));
  const navItems = Array.from(document.querySelectorAll(".curved-index .c-item"));
  const faqList = document.getElementById("faqList");
  const fullRulesEl = document.getElementById("fullRules");
  const rulesModal = document.getElementById("rulesModal");
  const heroIntroView = document.getElementById("heroIntroView");
  const heroStatusView = document.getElementById("heroStatusView");
  const statusCard = document.getElementById("statusCard");
  const howSection = document.getElementById("how");
  const stateDrawer = document.getElementById("stateDrawer");
  const statePill = document.getElementById("statePill");
  const statePillLabel = document.getElementById("statePillLabel");
  const stateGroups = document.getElementById("stateGroups");
  const copyToast = document.getElementById("copyToast");

  const langSwitcher = document.getElementById("langSwitcher");
  const langToggle = document.getElementById("langToggle");
  const langMenu = document.getElementById("langMenu");
  const langCurrentLabel = document.getElementById("langCurrentLabel");
  const langOpts = Array.from(document.querySelectorAll(".lang-opt"));

  let toastTimer = null;
  function showToast(msg) {
    if (!copyToast) return;
    copyToast.textContent = msg;
    copyToast.hidden = false;
    copyToast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      copyToast.classList.remove("is-show");
      setTimeout(() => { copyToast.hidden = true; }, 220);
    }, 2200);
  }

  /* ---- Render FAQ & Full Rules (Locale-Aware) ---- */
  function renderFaq() {
    if (!faqList) return;
    const t = T();
    faqList.innerHTML = t.faq.map(([q, a], idx) => `
      <div class="faq-item${idx === openFaqIdx ? " is-open" : ""}" data-faq-idx="${idx}">
        <button type="button" class="faq-q" aria-expanded="${idx === openFaqIdx ? "true" : "false"}">
          <span>${q}</span>
          <span class="faq-icon" aria-hidden="true">+</span>
        </button>
        <div class="faq-a-wrap">
          <div class="faq-a-inner">
            <p class="faq-a">${a}</p>
          </div>
        </div>
      </div>
    `).join("");

    faqList.querySelectorAll(".faq-item").forEach((item) => {
      const btn = item.querySelector(".faq-q");
      btn.addEventListener("click", () => {
        const idx = Number(item.dataset.faqIdx);
        const wasOpen = item.classList.contains("is-open");
        faqList.querySelectorAll(".faq-item").forEach((el) => {
          el.classList.remove("is-open");
          el.querySelector(".faq-q")?.setAttribute("aria-expanded", "false");
        });
        if (!wasOpen) {
          openFaqIdx = idx;
          item.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
        } else {
          openFaqIdx = -1;
        }
      });
    });
  }

  function renderFullRules() {
    if (!fullRulesEl) return;
    const t = T();
    fullRulesEl.innerHTML = t.fullRules.map(([k, v]) => `
      <div class="rule-block">
        <h4>${k}</h4>
        <p>${v}</p>
      </div>
    `).join("");
  }

  /* ---- Apply Locale to 100% of Visible UI ---- */
  function applyLocale(loc, persist = true) {
    if (!I18N[loc]) return;
    currentLocale = loc;
    if (persist) {
      try { localStorage.setItem("d0:locale", loc); } catch {}
    }
    const t = T();

    document.documentElement.lang = t.htmlLang;
    document.title = t.title;
    const metaDesc = document.getElementById("metaDesc");
    if (metaDesc) metaDesc.setAttribute("content", t.metaDesc);

    const brandLink = document.getElementById("brandLink");
    if (brandLink) brandLink.setAttribute("aria-label", t.brandAria);

    const curvedIndex = document.getElementById("curvedIndex");
    if (curvedIndex) curvedIndex.setAttribute("aria-label", t.navAria);

    if (langToggle) langToggle.setAttribute("aria-label", t.langAria);
    if (langCurrentLabel) langCurrentLabel.textContent = t.shortLabel;
    langOpts.forEach((opt) => {
      const active = opt.dataset.lang === loc;
      opt.classList.toggle("is-active", active);
      opt.setAttribute("aria-selected", active ? "true" : "false");
    });

    // Generic data-i18n elements
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key && typeof t[key] === "string") {
        el.textContent = t[key];
      }
    });

    // Right curved index labels
    document.querySelectorAll("[data-nav-label]").forEach((el) => {
      const idx = Number(el.getAttribute("data-nav-label"));
      if (t.nav[idx]) el.textContent = t.nav[idx];
    });

    // Hero display lines with two-tone $1 focal anchor
    const heroDisplay = document.getElementById("heroDisplay");
    if (heroDisplay && Array.isArray(t.heroLines)) {
      heroDisplay.setAttribute("aria-label", t.heroAria);
      heroDisplay.innerHTML = t.heroLines
        .map((line) => `<span class="hd-line${line.indent ? " hd-line-indent" : ""}">${line.html || line.text}</span>`)
        .join("");
    }
    const heroLead = document.getElementById("heroLead");
    if (heroLead) heroLead.innerHTML = t.heroLeadHtml;

    // Closing CTA display lines
    const ctaDisplay = document.getElementById("ctaDisplay");
    if (ctaDisplay && Array.isArray(t.ctaLines)) {
      ctaDisplay.innerHTML = t.ctaLines
        .map((line) => `<span class="hd-line${line.indent ? " hd-line-indent" : ""}">${line.html || line.text}</span>`)
        .join("");
    }

    // 01 Steps
    t.steps.forEach((st, i) => {
      const ti = document.querySelector(`[data-step-title="${i}"]`);
      const de = document.querySelector(`[data-step-desc="${i}"]`);
      const ac = document.querySelector(`[data-step-action="${i}"]`);
      if (ti) ti.textContent = st.title;
      if (de) {
        if (st.descHtml) de.innerHTML = st.descHtml;
        else de.textContent = st.desc || "";
      }
      if (ac) ac.textContent = st.action;
    });

    // 02 Prompts
    t.prompts.forEach((q, i) => {
      const row = document.querySelector(`[data-prompt-idx="${i}"]`);
      const qEl = document.querySelector(`[data-prompt-q="${i}"]`);
      if (row) row.setAttribute("data-copy", q);
      if (qEl) qEl.textContent = q;
    });

    // 03 Rules
    t.rules.forEach((r, i) => {
      const kEl = document.querySelector(`[data-rule-k="${i}"]`);
      const vEl = document.querySelector(`[data-rule-v="${i}"]`);
      if (kEl) kEl.textContent = r.k;
      if (vEl) {
        if (r.vHtml) vEl.innerHTML = r.vHtml;
        else vEl.textContent = r.v || "";
      }
    });

    // Refresh Pet micro-captions, companion reply & sound toggle label
    updateHowPet(activeHowStep);
    updateTryPet(activeTryPrompt);
    syncSoundUi();

    // Aria labels on modal close & wallet copy
    document.getElementById("closeJoinModal")?.setAttribute("aria-label", t.close);
    document.getElementById("closeRules")?.setAttribute("aria-label", t.close);
    const copyW = document.getElementById("copyWalletBtn");
    if (copyW) {
      copyW.setAttribute("aria-label", t.joinCopyAddrAria);
      copyW.setAttribute("title", t.joinCopyAddrAria);
    }
    if (statusCard) statusCard.setAttribute("aria-label", t.statusRegionAria);

    // Update dynamic Join Modal header label if open
    updateJoinStepLabel();

    // Re-render FAQ, Full Rules, State Preview drawer & active status card
    renderFaq();
    renderFullRules();
    renderStateGroups();
    if (statePillLabel) {
      statePillLabel.textContent = t.primaryStates[currentState]?.pill || "";
    }
    if (currentState !== "intro") {
      renderStatusCard();
    }
  }

  /* ---- Language Switcher Interaction ---- */
  function toggleLangMenu(force) {
    if (!langMenu || !langToggle) return;
    const next = typeof force === "boolean" ? force : langMenu.hidden;
    langMenu.hidden = !next;
    langToggle.setAttribute("aria-expanded", next ? "true" : "false");
  }

  langToggle?.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleLangMenu();
  });

  langOpts.forEach((opt) => {
    opt.addEventListener("click", () => {
      const loc = opt.dataset.lang;
      if (loc && SUPPORTED_LOCALES.includes(loc)) {
        applyLocale(loc, true);
      }
      toggleLangMenu(false);
    });
  });

  document.addEventListener("click", (e) => {
    if (langMenu && !langMenu.hidden && langSwitcher && !langSwitcher.contains(e.target)) {
      toggleLangMenu(false);
    }
  });

  /* ---- Curated D0 Pet Interactions (01 How + 02 Try) ---- */
  let activeHowStep = 0;
  let activeTryPrompt = -1;

  const howPetImg = document.getElementById("howPetImg");
  const howPetTag = document.getElementById("howPetTag");
  const howPetText = document.getElementById("howPetText");
  const stepRows = Array.from(document.querySelectorAll(".step-row"));

  function updateHowPet(idx) {
    activeHowStep = Math.max(0, Math.min(2, idx));
    stepRows.forEach((r, i) => r.classList.toggle("is-active", i === activeHowStep));
    const cap = T().howPetCaptions?.[activeHowStep];
    if (!cap) return;
    if (howPetTag) howPetTag.textContent = cap.tag;
    if (howPetText) howPetText.textContent = cap.text;
    if (howPetImg && howPetImg.getAttribute("src") !== cap.img) {
      howPetImg.setAttribute("src", cap.img);
    }
  }

  stepRows.forEach((row) => {
    const idx = Number(row.getAttribute("data-step-idx") || 0);
    row.addEventListener("mouseenter", () => updateHowPet(idx));
    row.addEventListener("focusin", () => updateHowPet(idx));
  });

  const tryPetImg = document.getElementById("tryPetImg");
  const tryPetReply = document.getElementById("tryPetReply");
  const tryPetCompanion = document.getElementById("tryPetCompanion");

  function updateTryPet(idx) {
    activeTryPrompt = idx;
    const t = T();
    if (idx < 0 || !t.tryPetReplies?.[idx]) {
      if (tryPetReply) tryPetReply.textContent = t.tryPetDefault || "";
      if (tryPetImg && tryPetImg.getAttribute("src") !== "./assets/pet-responding.webp") {
        tryPetImg.setAttribute("src", "./assets/pet-responding.webp");
      }
      return;
    }
    const rep = t.tryPetReplies[idx];
    if (tryPetReply) tryPetReply.textContent = rep.text;
    if (tryPetImg && tryPetImg.getAttribute("src") !== rep.img) {
      tryPetImg.setAttribute("src", rep.img);
    }
    if (tryPetCompanion) {
      tryPetCompanion.classList.remove("is-reacting");
      void tryPetCompanion.offsetWidth;
      tryPetCompanion.classList.add("is-reacting");
    }
  }

  /* ---- 4-Step Interactive Join Modal ("立即参加"): Connect Wallet -> Deposit -> Pay $1 -> Success ---- */
  const joinModal = document.getElementById("joinModal");
  const joinHead = document.getElementById("joinHead");
  const joinHeadPet = document.getElementById("joinHeadPet");
  const joinStepKicker = document.getElementById("joinStepKicker");
  const joinStepLabel = document.getElementById("joinStepLabel");
  const joinPane1 = document.getElementById("joinPane1");
  const joinPane2 = document.getElementById("joinPane2");
  const joinPane3 = document.getElementById("joinPane3");
  const joinPane4 = document.getElementById("joinPane4");
  const joinStep2Btn = document.getElementById("joinStep2Btn");
  const joinStep3Btn = document.getElementById("joinStep3Btn");
  const joinDoneBtn = document.getElementById("joinDoneBtn");
  const closeJoinModalBtn = document.getElementById("closeJoinModal");
  const copyWalletBtn = document.getElementById("copyWalletBtn");
  const switchWalletBtn = document.getElementById("switchWalletBtn");
  const connectedWalletName = document.getElementById("connectedWalletName");
  const walletOptions = Array.from(document.querySelectorAll(".wallet-option"));

  let currentJoinStep = 1;
  let joinBusy = false;
  let selectedWallet = "Donut Wallet";

  function updateJoinStepLabel() {
    const t = T();
    const kickers = t.joinStepKickers || ["STEP 1 / 3", "STEP 2 / 3", "STEP 3 / 3"];
    if (joinStepKicker && currentJoinStep >= 1 && currentJoinStep <= 3) {
      joinStepKicker.textContent = kickers[currentJoinStep - 1];
    }
    if (joinStepLabel) {
      if (currentJoinStep === 1) joinStepLabel.textContent = t.joinStep1Title;
      else if (currentJoinStep === 2) joinStepLabel.textContent = t.joinStep2Title;
      else if (currentJoinStep === 3) joinStepLabel.textContent = t.joinStep3Title;
    }
    if (joinHeadPet) {
      const petSrc = currentJoinStep === 1
        ? "./assets/pet-intro.webp"
        : currentJoinStep === 2
        ? "./assets/pet-s0.webp"
        : "./assets/pet-responding.webp";
      if (joinHeadPet.getAttribute("src") !== petSrc) joinHeadPet.setAttribute("src", petSrc);
    }
  }

  function setJoinStep(step) {
    currentJoinStep = step;
    joinBusy = false;
    [joinStep2Btn, joinStep3Btn].forEach((b) => b && b.classList.remove("is-loading"));
    walletOptions.forEach((opt) => opt.classList.remove("is-loading"));

    const panes = [joinPane1, joinPane2, joinPane3, joinPane4];
    panes.forEach((pane, i) => {
      if (!pane) return;
      const active = i + 1 === step;
      pane.hidden = !active;
      pane.classList.toggle("is-active", active);
    });

    if (joinHead) {
      joinHead.classList.toggle("is-hidden-title", step === 4);
    }
    if (connectedWalletName) {
      connectedWalletName.textContent = selectedWallet;
    }
    updateJoinStepLabel();
  }

  function openJoinModal(startStep = 1) {
    if (!joinModal) return;
    setJoinStep(startStep);
    joinModal.hidden = false;
    joinModal.offsetHeight;
    joinModal.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function closeJoinModal() {
    if (!joinModal) return;
    joinModal.classList.remove("is-open");
    joinModal.hidden = true;
    document.body.style.overflow = "";
    joinBusy = false;
  }

  document.querySelectorAll("[data-open-join]").forEach((btn) => {
    btn.addEventListener("click", () => openJoinModal(1));
  });

  closeJoinModalBtn?.addEventListener("click", closeJoinModal);
  joinDoneBtn?.addEventListener("click", closeJoinModal);
  joinModal?.addEventListener("click", (e) => {
    if (e.target === joinModal) closeJoinModal();
  });

  // Step 1: Connect Wallet selection
  walletOptions.forEach((opt) => {
    opt.addEventListener("click", () => {
      if (joinBusy) return;
      joinBusy = true;
      selectedWallet = opt.getAttribute("data-wallet") || "Donut Wallet";
      opt.classList.add("is-loading");
      setTimeout(() => {
        showToast(T().toastConnectedWallet || "Wallet connected");
        setJoinStep(2);
      }, 420);
    });
  });

  switchWalletBtn?.addEventListener("click", () => {
    if (joinBusy) return;
    setJoinStep(1);
  });

  copyWalletBtn?.addEventListener("click", () => {
    const addr = "0x1234567890abcdef1234567890abcdef12345678";
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(addr).catch(() => {});
    }
    copyWalletBtn.classList.add("is-copied");
    showToast(T().toastCopiedAddr);
    setTimeout(() => copyWalletBtn.classList.remove("is-copied"), 1200);
  });

  // Step 2: Deposit confirmed -> Step 3 Pay $1
  joinStep2Btn?.addEventListener("click", () => {
    if (joinBusy) return;
    joinBusy = true;
    joinStep2Btn.classList.add("is-loading");
    setTimeout(() => {
      setJoinStep(3);
    }, 500);
  });

  // Step 3: Pay $1 confirmed -> Step 4 Celebration
  joinStep3Btn?.addEventListener("click", () => {
    if (joinBusy) return;
    joinBusy = true;
    joinStep3Btn.classList.add("is-loading");
    setTimeout(() => {
      setJoinStep(4);
    }, 580);
  });

  /* ---- Prompt Copy & Pet Reaction (02 TRY) ---- */
  document.querySelectorAll(".prompt-row").forEach((row) => {
    const idx = Number(row.getAttribute("data-prompt-idx") || 0);
    row.addEventListener("mouseenter", () => updateTryPet(idx));
    row.addEventListener("focusin", () => updateTryPet(idx));
    row.addEventListener("click", () => {
      const text = row.getAttribute("data-copy") || "";
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      updateTryPet(idx);
      row.classList.add("is-copied");
      showToast(T().toastCopiedPrompt);
      setTimeout(() => row.classList.remove("is-copied"), 1200);
    });
  });

  /* ---- Full Rules Modal ---- */
  function openRulesModal() {
    if (!rulesModal) return;
    rulesModal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeRulesModal() {
    if (!rulesModal) return;
    rulesModal.hidden = true;
    document.body.style.overflow = "";
  }

  document.getElementById("openRules")?.addEventListener("click", openRulesModal);
  document.querySelectorAll("[data-open-rules]").forEach((btn) => btn.addEventListener("click", openRulesModal));
  document.getElementById("closeRules")?.addEventListener("click", closeRulesModal);
  document.getElementById("okRules")?.addEventListener("click", closeRulesModal);
  document.getElementById("goRules")?.addEventListener("click", () => {
    closeRulesModal();
    openJoinModal(1);
  });
  rulesModal?.addEventListener("click", (e) => {
    if (e.target === rulesModal) closeRulesModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (langMenu && !langMenu.hidden) toggleLangMenu(false);
      if (joinModal && !joinModal.hidden) closeJoinModal();
      if (rulesModal && !rulesModal.hidden) closeRulesModal();
      if (stateDrawer && !stateDrawer.hidden) toggleStateDrawer(false);
    }
  });

  /* ---- Check Order (Login Preview) ---- */
  function openCheckOrder() {
    applyState("pay");
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(T().toastCheckOrder);
  }
  document.getElementById("heroCheckOrder")?.addEventListener("click", openCheckOrder);
  document.getElementById("finaleCheckOrder")?.addEventListener("click", openCheckOrder);

  /* ---- Scroll Tracking -> 3D Particle Morphs + Curved Right Index ---- */
  function getVisibleChapters() {
    return chapters.filter((c) => !c.hidden);
  }

  function updateScroll() {
    const vis = getVisibleChapters();
    if (!vis.length) return;
    const vh = window.innerHeight || 900;
    const mid = window.scrollY + vh * 0.48;

    let activeIdx = 0;
    let continuous = 0;

    const centers = vis.map((el) => el.offsetTop + Math.max(1, el.offsetHeight) * 0.5);
    const screens = vis.map((el, i) => Number(el.dataset.screen || i));

    for (let i = 0; i < vis.length; i++) {
      if (mid >= vis[i].offsetTop) activeIdx = i;
    }

    if (mid <= centers[0]) {
      continuous = screens[0];
    } else if (mid >= centers[centers.length - 1]) {
      continuous = screens[screens.length - 1];
    } else {
      for (let i = 0; i < vis.length - 1; i++) {
        if (mid >= centers[i] && mid <= centers[i + 1]) {
          const raw = (mid - centers[i]) / Math.max(1, centers[i + 1] - centers[i]);
          // Plateau around each chapter center so sculptures lock razor-sharp while reading
          const p = Math.max(0, Math.min(1, (raw - 0.18) / 0.64));
          const eased = p * p * (3 - 2 * p);
          continuous = screens[i] + (screens[i + 1] - screens[i]) * eased;
          break;
        }
      }
    }

    if (window.__v86Particles) {
      window.__v86Particles.setScrollTarget(continuous);
    }

    const activeChapter = vis[activeIdx];
    const activeId = activeChapter?.id || "hero";
    document.body.classList.toggle("is-hero", activeId === "hero" && window.scrollY < vh * 0.25);

    vis.forEach((ch, idx) => {
      const rect = ch.getBoundingClientRect();
      const inView = rect.top < vh * 0.72 && rect.bottom > vh * 0.22;
      ch.classList.toggle("is-in", inView || idx === activeIdx);
      ch.classList.toggle("is-past", rect.bottom <= vh * 0.22);
    });

    navItems.forEach((item) => {
      const navId = item.dataset.navId;
      const hiddenTarget = navId === "how" && howSection?.hidden;
      item.style.display = hiddenTarget ? "none" : "";
      item.classList.toggle("is-active", navId === activeId);
    });
  }

  let scrollRaf = null;
  window.addEventListener("scroll", () => {
    if (!scrollRaf) {
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = null;
        updateScroll();
      });
    }
  }, { passive: true });
  window.addEventListener("resize", updateScroll, { passive: true });

  /* ---- PRODUCT-6134 7-State Preview Drawer ---- */
  function fmtSec(sec) {
    const s = Math.max(0, Math.floor(sec));
    const hh = String(Math.floor(s / 3600)).padStart(2, "0");
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }

  function renderStatusCard() {
    if (!statusCard || currentState === "intro") return;
    const t = T();
    const stObj = PRIMARY_STATES.find((s) => s.id === currentState);
    if (!stObj || !stObj.substates) return;

    const subKey = currentSubMap[currentState] || stObj.substates[0].key;
    const subObj = stObj.substates.find((s) => s.key === subKey) || stObj.substates[0];
    const defId = subObj.defId;
    const meta = STATUS_META[defId] || {};
    const copy = t.statusDefs[defId];
    if (!copy) return;

    let title = copy.title;
    let desc = copy.desc;
    let reasonTabsHtml = "";
    if (meta.hasReasons && copy.reasons) {
      const rObj = copy.reasons.find((r) => r.id === currentInvalidReason) || copy.reasons[0];
      title = rObj.title;
      desc = rObj.desc;
      reasonTabsHtml = `
        <div class="status-subtabs">
          ${copy.reasons.map((r) => `
            <button type="button" class="status-subtab${r.id === rObj.id ? " is-active" : ""}" data-reason-id="${r.id}">${r.label}</button>
          `).join("")}
        </div>
      `;
    }

    let subTabsHtml = "";
    if (stObj.substates.length > 1) {
      subTabsHtml = `
        <div class="status-subtabs">
          ${stObj.substates.map((sb) => `
            <button type="button" class="status-subtab${sb.key === subObj.key ? " is-active" : ""}" data-sub-key="${sb.key}">${t.substateLabels[sb.key] || sb.key}</button>
          `).join("")}
        </div>
      `;
    }

    let cdHtml = "";
    if (meta.countdown === "72h") {
      const val = sub24hOn ? fmtSec(cd72Sec) : t.countdown72Long;
      cdHtml = `<div class="status-meta-row"><span>${t.countdown72Label}</span><strong>${val}</strong></div>`;
    } else if (meta.countdown === "30m") {
      cdHtml = `<div class="status-meta-row"><span>${t.countdown30Label}</span><strong>${fmtSec(cd30Sec)}</strong></div>`;
    }

    let orderHtml = "";
    if (meta.orderNo) {
      orderHtml = `
        <div class="status-meta-row">
          <span>${t.orderNoLabel}</span>
          <strong class="status-order-no">${meta.orderNo}</strong>
          <button type="button" class="status-mini-copy" data-copy-order="${meta.orderNo}">${t.orderCopyBtn}</button>
        </div>
      `;
    }

    const lowBadge = meta.allowLowStock && lowStockOn
      ? `<span class="status-badge status-badge-warm">${t.lowStockBadge}</span>`
      : "";

    const actionsHtml = (meta.actions || []).map((aMeta, i) => {
      const aCopy = (copy.actions && copy.actions[i]) || { label: "" };
      return `<button type="button" class="${aMeta.primary ? "btn-primary" : "btn-secondary"}" data-st-action="${aMeta.action || ""}" data-st-fb="${aCopy.feedback || ""}">${aCopy.label}</button>`;
    }).join("");

    statusCard.innerHTML = `
      <div class="status-top">
        <div class="status-badges">
          <span class="status-badge status-badge-${meta.tone || "neutral"}">${copy.badge}</span>
          ${lowBadge}
        </div>
        <button type="button" class="status-back" id="statusBackBtn">${t.backToIntroBtn}</button>
      </div>
      ${subTabsHtml}
      ${reasonTabsHtml}
      <h2 class="status-title">${title}</h2>
      <p class="status-desc">${desc}</p>
      ${cdHtml || orderHtml ? `<div class="status-meta">${cdHtml}${orderHtml}</div>` : ""}
      <div class="status-actions">${actionsHtml}</div>
    `;

    statusCard.querySelector("#statusBackBtn")?.addEventListener("click", () => {
      applyState("intro");
      showToast(T().toastBackIntro);
    });

    statusCard.querySelectorAll("[data-sub-key]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentSubMap[currentState] = btn.dataset.subKey;
        renderStatusCard();
      });
    });

    statusCard.querySelectorAll("[data-reason-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentInvalidReason = btn.dataset.reasonId;
        renderStatusCard();
      });
    });

    statusCard.querySelectorAll("[data-copy-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const no = btn.dataset.copyOrder;
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(no).catch(() => {});
        showToast(T().toastCopiedOrder + ": " + no);
      });
    });

    statusCard.querySelectorAll("[data-st-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.stAction;
        const fb = btn.dataset.stFb;
        if (act === "open-join") openJoinModal(1);
        else if (act === "open-join-pay") openJoinModal(3);
        else if (act === "open-rules") openRulesModal();
        else if (act === "goto:ready-to-pay") { currentSubMap.pay = "ready-to-pay"; applyState("pay"); }
        else if (act === "goto:activating") { currentSubMap.confirming = "activating"; applyState("confirming"); }
        else if (act === "goto:activated") applyState("activated");
        else if (fb) showToast(fb);
      });
    });
  }

  function renderStateGroups() {
    if (!stateGroups) return;
    const t = T();
    stateGroups.innerHTML = PRIMARY_STATES.map((st) => `
      <button type="button" class="state-chip${st.id === currentState ? " is-active" : ""}" data-state-id="${st.id}">
        ${t.primaryStates[st.id]?.label || st.id}
      </button>
    `).join("");

    stateGroups.querySelectorAll("[data-state-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyState(btn.dataset.stateId);
      });
    });
  }

  function applyState(stateId) {
    currentState = stateId;
    const isIntro = stateId === "intro";
    if (heroIntroView) heroIntroView.hidden = !isIntro;
    if (heroStatusView) heroStatusView.hidden = isIntro;
    if (howSection) howSection.hidden = !isIntro;

    if (statePillLabel) {
      statePillLabel.textContent = T().primaryStates[stateId]?.pill || "";
    }
    renderStateGroups();
    if (!isIntro) renderStatusCard();
    updateScroll();
  }

  function toggleStateDrawer(force) {
    if (!stateDrawer || !statePill) return;
    const next = typeof force === "boolean" ? force : stateDrawer.hidden;
    stateDrawer.hidden = !next;
    statePill.setAttribute("aria-expanded", next ? "true" : "false");
  }

  statePill?.addEventListener("click", () => toggleStateDrawer());
  document.getElementById("stateDrawerClose")?.addEventListener("click", () => toggleStateDrawer(false));
  document.getElementById("toggleLowStock")?.addEventListener("change", (e) => {
    lowStockOn = e.target.checked;
    renderStatusCard();
  });
  document.getElementById("toggleSub24h")?.addEventListener("change", (e) => {
    sub24hOn = e.target.checked;
    renderStatusCard();
  });

  setInterval(() => {
    if (cd72Sec > 0) cd72Sec--;
    if (cd30Sec > 0) cd30Sec--;
    if (currentState !== "intro") renderStatusCard();
  }, 1000);

  /* ---- Topbar Background Music Toggle (Web Audio API) ---- */
  const soundToggle = document.getElementById("soundToggle");
  const soundLabel = document.getElementById("soundLabel");

  function syncSoundUi() {
    if (!soundToggle || !soundLabel) return;
    const playing = !!(window.__v86Audio && window.__v86Audio.isPlaying());
    const t = T();
    soundToggle.classList.toggle("is-playing", playing);
    soundToggle.setAttribute("aria-pressed", playing ? "true" : "false");
    soundToggle.setAttribute("aria-label", t.soundAria || "Toggle sound");
    soundLabel.textContent = playing ? (t.soundOn || "Sound on") : (t.soundOff || "Sound off");
  }

  soundToggle?.addEventListener("click", () => {
    if (window.__v86Audio) {
      window.__v86Audio.toggle();
    }
    syncSoundUi();
  });

  // Initialize locale & scroll state
  applyLocale(currentLocale, false);
  updateScroll();

  /* ---- Custom Spring-Lag Cursor (Desktop pointer:fine only) ---- */
  if (window.matchMedia("(pointer: fine)").matches) {
    const dot = document.getElementById("cursorDot");
    const ring = document.getElementById("cursorRing");
    if (dot && ring) {
      document.body.classList.add("has-custom-cursor");
      let mx = -100, my = -100;
      let rx = -100, ry = -100;
      let visible = false;

      window.addEventListener("pointermove", (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (!visible) {
          rx = mx;
          ry = my;
          visible = true;
          document.body.classList.add("cursor-visible");
        }
        dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }, { passive: true });

      window.addEventListener("pointerleave", () => {
        visible = false;
        document.body.classList.remove("cursor-visible");
      });

      document.addEventListener("pointerover", (e) => {
        const hit = e.target.closest("a, button, label, .faq-item");
        document.body.classList.toggle("cursor-hover", Boolean(hit));
      });

      function tickCursor() {
        rx += (mx - rx) * 0.16;
        ry += (my - ry) * 0.16;
        ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
        requestAnimationFrame(tickCursor);
      }
      requestAnimationFrame(tickCursor);
    }
  }
})();
