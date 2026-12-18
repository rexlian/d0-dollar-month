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

    // Refresh sound toggle label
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

  /* ---- Join Flow (reference GIF): 0 未登录 → 1 钱包入金 (+ nested D0 · 钱包入金 sheet) → 2 支付 $1 → 3 开通会员 ---- */
  const joinModal = document.getElementById("joinModal");
  const joinDialog = document.getElementById("joinDialog");
  const joinDoneBtn = document.getElementById("joinDoneBtn");
  const closeJoinModalBtn = document.getElementById("closeJoinModal");
  const mpPanes = [0, 1, 2, 3].map((n) => document.getElementById("mpPane" + n));
  const mpStatusOut = document.getElementById("mpStatusOut");
  const mpStatusDays = document.getElementById("mpStatusDays");
  const mpGoogleBtn = document.getElementById("mpGoogleBtn");
  const mpDepTitle = document.getElementById("mpDepTitle");
  const mpDepSub = document.getElementById("mpDepSub");
  const mpPaySub = document.getElementById("mpPaySub");
  const mpPayArrived = document.getElementById("mpPayArrived");
  const mpPayBtn = document.getElementById("mpPayBtn");
  const mpWhichBtn = document.getElementById("mpWhichBtn");
  const mpWhichHint = document.getElementById("mpWhichHint");
  const depositSheet = document.getElementById("depositSheet");
  const depositOverlay = document.getElementById("depositOverlay");
  const heroSection = document.getElementById("hero");
  const heroVisualEl = document.getElementById("heroVisual");
  const depNetBtn = document.getElementById("depNetBtn");
  const depNetMenu = document.getElementById("depNetMenu");
  const depNetLabel = document.getElementById("depNetLabel");
  const depNetDot = document.getElementById("depNetDot");
  const depBoxTitle = document.getElementById("depBoxTitle");
  const depHelper = document.getElementById("depHelper");
  const depSimulate = document.getElementById("depSimulate");
  const depSimulateLabel = document.getElementById("depSimulateLabel");
  const depTokens = Array.from(document.querySelectorAll(".dep-token"));

  const NET_COLORS = { Solana: "#14f195", Base: "#3b82f6", Arbitrum: "#5aa7e8", Ethereum: "#9aa3c7" };
  const joinState = { loggedIn: false, deposited: false, notFound: false, token: "USDC", network: "Solana", step: 0 };
  let joinBusy = false;

  function syncDepositSheetText() {
    const t = T();
    const tk = joinState.token;
    if (depBoxTitle) depBoxTitle.textContent = joinState.network + " · " + tk;
    if (depNetLabel) depNetLabel.textContent = joinState.network;
    if (depNetDot) depNetDot.style.setProperty("--net", NET_COLORS[joinState.network] || "#14f195");
    if (depHelper) depHelper.textContent = (t.depHelperTpl || "从外部钱包或交易所单笔转入至少 5 {token}。").replace("{token}", tk);
    if (depSimulateLabel) depSimulateLabel.textContent = (t.depSimulateTpl || "模拟转入 5 {token}").replace("{token}", tk);
    depTokens.forEach((b) => {
      const on = b.dataset.token === tk;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
    depNetMenu?.querySelectorAll("[data-net]").forEach((o) => o.setAttribute("aria-selected", o.dataset.net === joinState.network ? "true" : "false"));
  }

  function syncJoinDynamicText() {
    const t = T();
    if (mpDepTitle) mpDepTitle.textContent = joinState.notFound ? t.mpNotFoundTitle : t.mpDepTitle;
    if (mpDepSub) mpDepSub.textContent = joinState.notFound ? t.mpNotFoundSub : t.mpDepSub;
    if (mpPaySub) mpPaySub.textContent = (t.mpPaySubTpl || "").replace("{token}", joinState.token);
    if (mpPayArrived) mpPayArrived.textContent = "5.00 " + joinState.token;
    syncDepositSheetText();
  }

  function setJoinStep(step) {
    joinState.step = step;
    joinBusy = false;
    [mpGoogleBtn, mpPayBtn, depSimulate].forEach((b) => b && b.classList.remove("is-loading"));
    mpPanes.forEach((pane, i) => {
      if (!pane) return;
      pane.hidden = i !== step;
      pane.classList.toggle("is-active", i === step);
    });
    if (mpStatusOut) mpStatusOut.hidden = step !== 0;
    if (mpStatusDays) mpStatusDays.hidden = step === 0;
    if (joinDialog) joinDialog.dataset.step = String(step);
    syncJoinDynamicText();
  }
  const updateJoinStepLabel = syncJoinDynamicText;

  function setNetMenu(open) {
    if (!depNetMenu || !depNetBtn) return;
    depNetMenu.hidden = !open;
    depNetBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function openDepositSheet() {
    if (!depositSheet) return;
    syncDepositSheetText();
    if (depositOverlay) { depositOverlay.hidden = false; depositOverlay.offsetHeight; depositOverlay.classList.add("is-open"); }
    depositSheet.hidden = false;
    depositSheet.offsetHeight;
    depositSheet.classList.add("is-open");
    joinDialog?.classList.add("is-dimmed");
    document.body.style.overflow = "hidden";
    document.getElementById("depClose")?.focus({ preventScroll: true });
  }

  function closeDepositSheet() {
    if (!depositSheet || depositSheet.hidden) return;
    depositSheet.classList.remove("is-open");
    depositSheet.hidden = true;
    if (depositOverlay) { depositOverlay.classList.remove("is-open"); depositOverlay.hidden = true; }
    joinDialog?.classList.remove("is-dimmed");
    document.body.style.overflow = "";
    setNetMenu(false);
    depSimulate?.classList.remove("is-loading");
  }

  function openJoinModal(startStep) {
    if (!joinModal) return;
    let step;
    if (typeof startStep === "number" && startStep >= 1 && startStep <= 3) {
      if (startStep >= 2) { joinState.loggedIn = true; joinState.deposited = true; step = 2; }
      else if (joinState.deposited) step = 2;
      else if (joinState.loggedIn) step = 1;
      else step = 0;
    } else if (joinState.deposited) step = 2;
    else if (joinState.loggedIn) step = 1;
    else step = 0;
    if (step === 1 && joinState.deposited) step = 2;
    joinState.notFound = false;
    if (mpWhichHint) mpWhichHint.hidden = true;
    mpWhichBtn?.setAttribute("aria-expanded", "false");
    closeDepositSheet();
    setJoinStep(step);
    joinModal.hidden = false;
    joinModal.offsetHeight;
    joinModal.classList.add("is-open");
    heroVisualEl?.classList.add("is-flow");
    heroSection?.classList.add("is-flow");
    // If the user is below the hero, glide back to the top first.
    if (window.scrollY > 4) window.scrollTo({ top: 0, behavior: "smooth" });
    const focusTarget = step === 0 ? mpGoogleBtn : joinDialog;
    setTimeout(() => focusTarget?.focus({ preventScroll: true }), window.scrollY > 4 ? 520 : 60);
  }

  function closeJoinModal() {
    if (!joinModal) return;
    closeDepositSheet();
    joinModal.classList.remove("is-open");
    heroVisualEl?.classList.remove("is-flow");
    heroSection?.classList.remove("is-flow");
    joinBusy = false;
    const jm = joinModal;
    setTimeout(() => { if (!jm.classList.contains("is-open")) jm.hidden = true; }, 420);
  }

  document.querySelectorAll("[data-open-join]").forEach((btn) => {
    btn.addEventListener("click", () => openJoinModal());
  });

  closeJoinModalBtn?.addEventListener("click", closeJoinModal);
  document.querySelectorAll("[data-close-flow]").forEach((b) => b.addEventListener("click", closeJoinModal));
  depositOverlay?.addEventListener("click", (e) => { if (e.target === depositOverlay) closeDepositSheet(); });
  joinDoneBtn?.addEventListener("click", closeJoinModal);
  document.getElementById("mpBackToPage")?.addEventListener("click", closeJoinModal);


  // Step 0 → Google sign-in (demo) → Step 1
  mpGoogleBtn?.addEventListener("click", () => {
    if (joinBusy) return;
    joinBusy = true;
    mpGoogleBtn.classList.add("is-loading");
    setTimeout(() => {
      joinState.loggedIn = true;
      setJoinStep(1);
    }, 350);
  });

  // Step 1: "我已入金" before depositing → "还没查到入金"
  document.getElementById("mpAlreadyDeposited")?.addEventListener("click", () => {
    if (joinState.deposited) { setJoinStep(2); return; }
    joinState.notFound = true;
    syncJoinDynamicText();
    mpDepTitle?.classList.remove("is-swap");
    void mpDepTitle?.offsetWidth;
    mpDepTitle?.classList.add("is-swap");
  });

  document.getElementById("mpGoDeposit")?.addEventListener("click", openDepositSheet);

  mpWhichBtn?.addEventListener("click", () => {
    if (!mpWhichHint) return;
    const open = mpWhichHint.hidden;
    mpWhichHint.hidden = !open;
    mpWhichBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });

  // Nested deposit sheet
  document.getElementById("depClose")?.addEventListener("click", closeDepositSheet);
  document.getElementById("depBack")?.addEventListener("click", closeDepositSheet);
  depTokens.forEach((b) => b.addEventListener("click", () => {
    joinState.token = b.dataset.token || "USDC";
    syncJoinDynamicText();
  }));
  depNetBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    setNetMenu(depNetMenu ? depNetMenu.hidden : false);
  });
  depNetMenu?.querySelectorAll("[data-net]").forEach((o) => o.addEventListener("click", () => {
    joinState.network = o.dataset.net || "Solana";
    setNetMenu(false);
    syncDepositSheetText();
  }));
  document.addEventListener("click", (e) => {
    if (depNetMenu && !depNetMenu.hidden && !document.getElementById("depNet")?.contains(e.target)) setNetMenu(false);
  });
  depSimulate?.addEventListener("click", () => {
    if (joinBusy) return;
    joinBusy = true;
    depSimulate.classList.add("is-loading");
    setTimeout(() => {
      joinState.deposited = true;
      joinState.notFound = false;
      closeDepositSheet();
      setJoinStep(2);
    }, 400);
  });

  // Step 2: pay $1 → success
  mpPayBtn?.addEventListener("click", () => {
    if (joinBusy) return;
    joinBusy = true;
    mpPayBtn.classList.add("is-loading");
    setTimeout(() => setJoinStep(3), 560);
  });

  /* ---- Hero main visual: Creative 3D-Flippable Obsidian-Titanium Pass + Kinetic 3D Metallic Gyroscope ---- */
  (() => {
    const canvas = document.getElementById("passTorus");
    const card = document.getElementById("passCard");
    const visual = document.getElementById("heroVisual");
    if (!canvas || !card) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1;
    let ptrX = 0, ptrY = 0;

    // Click / tap / keyboard to flip 180° between Front & Back faces
    function toggleFlip(e) {
      if (e) e.stopPropagation();
      const flipped = card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", flipped ? "true" : "false");
    }
    card.addEventListener("click", toggleFlip);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFlip(e);
      }
    });

    function resize() {
      W = canvas.offsetWidth; H = canvas.offsetHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }

    function rot3(p, rx, ry, rz) {
      let [x, y, z] = p;
      let y1 = y * Math.cos(rx) - z * Math.sin(rx), z1 = y * Math.sin(rx) + z * Math.cos(rx);
      y = y1; z = z1;
      let x1 = x * Math.cos(ry) + z * Math.sin(ry); z1 = -x * Math.sin(ry) + z * Math.cos(ry);
      x = x1; z = z1;
      x1 = x * Math.cos(rz) - y * Math.sin(rz); y1 = x * Math.sin(rz) + y * Math.cos(rz);
      return [x1, y1, z];
    }

    const R = 1.0, r = 0.41;
    function draw(time) {
      if (!W || !H) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const t = reduce ? 0 : time * 0.001;
      const cx = W * 0.76, cy = H * 0.51;
      const scale = Math.min(W, H) * 0.465;
      const rx = 0.68 + Math.sin(t * 0.24) * 0.022 + ptrY * 0.14;
      const ry = 0.24 + Math.cos(t * 0.19) * 0.018 + ptrX * 0.16;
      const rz = -0.34;
      const spin = t * 0.065;

      // Subtle machined concentric horology dial hairlines + degree ticks etched into the titanium
      ctx.save();
      ctx.strokeStyle = "rgba(232, 218, 255, 0.08)";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 214, 168, 0.06)";
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.64, -Math.PI * 0.72, Math.PI * 0.58);
      ctx.stroke();
      for (let k = 0; k < 48; k++) {
        const ang = (k / 48) * Math.PI * 2;
        const rIn = scale * (k % 4 === 0 ? 1.44 : 1.47);
        const rOut = scale * 1.50;
        ctx.strokeStyle = k % 4 === 0 ? "rgba(255, 224, 188, 0.18)" : "rgba(220, 204, 255, 0.09)";
        ctx.lineWidth = k % 4 === 0 ? 1.0 : 0.6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
        ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
        ctx.stroke();
      }
      ctx.restore();

      // Soft ambient amethyst-obsidian cavity shadow behind & inside the relief
      const halo = ctx.createRadialGradient(cx, cy, scale * 0.14, cx, cy, scale * 1.72);
      halo.addColorStop(0, "rgba(6, 3, 14, 0.88)");
      halo.addColorStop(0.32, "rgba(104, 62, 198, 0.22)");
      halo.addColorStop(0.65, "rgba(176, 94, 232, 0.08)");
      halo.addColorStop(1, "rgba(10, 4, 22, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);

      // Dynamic pointer-responsive dual metallic lights (platinum-lilac key + warm champagne-rose rim)
      const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0]/l, v[1]/l, v[2]/l]; };
      const L1 = norm([0.48 + ptrX * 0.35, -0.58 + ptrY * 0.28, 0.66]);
      const H1 = norm([L1[0], L1[1], L1[2] + 1.0]);
      const L2 = norm([0.66 - ptrX * 0.25, 0.48 - ptrY * 0.22, 0.56]);
      const H2 = norm([L2[0], L2[1], L2[2] + 1.0]);

      const P = (u, v) => {
        const cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
        const p = [(R + r * cv) * cu, (R + r * cv) * su, r * sv];
        const n = rot3([cv * cu, cv * su, sv], rx, ry, rz);
        const q = rot3(p, rx, ry, rz);
        const persp = 4.1 / (4.1 - q[2]);
        const lam = Math.max(0, n[0] * L1[0] + n[1] * L1[1] + n[2] * L1[2]);
        const spec = Math.pow(Math.max(0, n[0] * H1[0] + n[1] * H1[1] + n[2] * H1[2]), 18);
        const warm = Math.max(0, n[0] * L2[0] + n[1] * L2[1] + n[2] * L2[2]);
        const wSpec = Math.pow(Math.max(0, n[0] * H2[0] + n[1] * H2[1] + n[2] * H2[2]), 12);
        const fres = Math.pow(1.0 - Math.max(0, n[2]), 2.6);
        const ao = 0.24 + 0.76 * (0.5 + 0.5 * cv);
        return { x: cx + q[0] * scale * persp, y: cy + q[1] * scale * persp, z: q[2], nz: n[2], lam, spec, warm, wSpec, fres, ao };
      };

      // Sculpted dark-titanium metallic core body (painter-sorted quads)
      const QU = 84, QV = 38;
      const quads = [];
      for (let i = 0; i < QU; i++) {
        const u0 = (i / QU) * Math.PI * 2, u1 = ((i + 1) / QU) * Math.PI * 2;
        for (let j = 0; j < QV; j++) {
          const v0 = (j / QV) * Math.PI * 2, v1 = ((j + 1) / QV) * Math.PI * 2;
          const a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1);
          const nz = (a.nz + b.nz + c.nz + d.nz) * 0.25;
          if (nz < -0.18) continue;
          quads.push({
            p: [a, b, c, d],
            z: (a.z + b.z + c.z + d.z) * 0.25,
            lam: (a.lam + b.lam + c.lam + d.lam) * 0.25,
            spec: (a.spec + b.spec + c.spec + d.spec) * 0.25,
            warm: (a.warm + b.warm + c.warm + d.warm) * 0.25,
            wSpec: (a.wSpec + b.wSpec + c.wSpec + d.wSpec) * 0.25,
            fres: (a.fres + b.fres + c.fres + d.fres) * 0.25,
            ao: (a.ao + b.ao + c.ao + d.ao) * 0.25
          });
        }
      }
      quads.sort((a, b) => a.z - b.z);
      for (const q of quads) {
        ctx.beginPath();
        q.p.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
        ctx.closePath();
        const k = q.lam * q.ao;
        const rr = Math.min(255, Math.round(14 + 58 * k + 170 * q.spec + 46 * q.warm * q.ao + 80 * q.wSpec + 28 * q.fres));
        const gg = Math.min(255, Math.round(10 + 44 * k + 160 * q.spec + 28 * q.warm * q.ao + 56 * q.wSpec + 22 * q.fres));
        const bb = Math.min(255, Math.round(28 + 94 * k + 190 * q.spec + 18 * q.warm * q.ao + 32 * q.wSpec + 56 * q.fres));
        const col = "rgb(" + rr + "," + gg + "," + bb + ")";
        ctx.fillStyle = col;
        ctx.strokeStyle = col;
        ctx.lineWidth = 0.8;
        ctx.fill();
        ctx.stroke();
      }

      // 240 Swiss guilloche helically-twisted brushed metallic flutes
      const RIBS = 240, SEG = 116;
      ctx.lineCap = "round";
      const lwBase = Math.min(1.32, Math.max(0.62, scale / 128));
      for (let i = 0; i < RIBS; i++) {
        const uBase = (i / RIBS) * Math.PI * 2 + spin;
        let prev = null;
        for (let j = 0; j <= SEG; j++) {
          const v = (j / SEG) * Math.PI * 2;
          // Helical turbine twist along v gives unmistakable Swiss horology guilloche depth
          const u = uBase + v * 0.28;
          const p = P(u, v);
          if (prev && p.nz > -0.02 && prev.nz > -0.02) {
            const lam = (p.lam + prev.lam) * 0.5;
            const spec = (p.spec + prev.spec) * 0.5;
            const warm = (p.warm + prev.warm) * 0.5;
            const wSpec = (p.wSpec + prev.wSpec) * 0.5;
            const fres = (p.fres + prev.fres) * 0.5;
            const ao = (p.ao + prev.ao) * 0.5;
            const depth = Math.min(1, Math.max(0, ((p.z + prev.z) * 0.5 + R + r) / (2 * (R + r))));
            const lum = Math.min(1.25, (0.12 + lam * 0.86 + fres * 0.36) * (0.42 + 0.58 * ao) * (0.56 + 0.44 * depth));
            const rr = Math.min(255, Math.round(134 + 92 * lum + 110 * spec + 74 * warm * ao + 65 * wSpec));
            const gg = Math.min(255, Math.round(112 + 96 * lum + 112 * spec + 36 * warm * ao + 42 * wSpec));
            const bb = Math.min(255, Math.round(218 + 38 * lum + 76 * spec - 36 * warm * ao - 18 * wSpec));
            const alpha = Math.min(0.95, (0.14 + 0.52 * lum + 0.58 * spec + 0.24 * wSpec) * (0.46 + 0.54 * depth));
            ctx.strokeStyle = "rgba(" + rr + "," + gg + "," + bb + "," + alpha.toFixed(3) + ")";
            ctx.lineWidth = (0.42 + 0.58 * Math.min(1, lum) + 0.52 * spec) * lwBase;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
          prev = p;
        }
      }

      // Crisp specular platinum bloom on upper-left crest + warm champagne-rose bullion kiss on lower-right
      ctx.globalCompositeOperation = "lighter";
      const sp = ctx.createRadialGradient(cx + scale * 0.36, cy - scale * 0.52, 0, cx + scale * 0.36, cy - scale * 0.52, scale * 0.82);
      sp.addColorStop(0, "rgba(248, 240, 255, 0.38)");
      sp.addColorStop(0.45, "rgba(196, 156, 255, 0.14)");
      sp.addColorStop(1, "rgba(180, 126, 255, 0)");
      ctx.fillStyle = sp;
      ctx.fillRect(0, 0, W, H);

      const cw = ctx.createRadialGradient(cx + scale * 0.54, cy + scale * 0.58, 0, cx + scale * 0.54, cy + scale * 0.58, scale * 0.78);
      cw.addColorStop(0, "rgba(255, 204, 152, 0.24)");
      cw.addColorStop(0.50, "rgba(232, 126, 198, 0.10)");
      cw.addColorStop(1, "rgba(232, 126, 198, 0)");
      ctx.fillStyle = cw;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    }

    let raf = 0, running = false;
    function loop(ts) {
      draw(ts);
      if (running && !reduce) raf = requestAnimationFrame(loop);
    }
    function start() { if (!running) { running = true; raf = requestAnimationFrame(loop); } }
    resize();
    draw(0);
    if (document.fonts?.ready) document.fonts.ready.then(() => { resize(); draw(performance.now()); });
    window.addEventListener("resize", () => { resize(); if (!running || reduce) draw(performance.now()); });
    start();

    if (visual && window.matchMedia("(pointer: fine)").matches && !reduce) {
      let tx = 0, ty = 0, gx = 0, gy = 0, ticking = false;
      const tick = () => {
        gx += (tx - gx) * 0.09; gy += (ty - gy) * 0.09;
        ptrX = gy / 12; ptrY = -gx / 9;
        card.style.setProperty("--tilt-x", gx.toFixed(3) + "deg");
        card.style.setProperty("--tilt-y", gy.toFixed(3) + "deg");
        card.style.setProperty("--mx", (50 + ptrX * 42).toFixed(1) + "%");
        card.style.setProperty("--my", (50 + ptrY * 42).toFixed(1) + "%");
        card.style.setProperty("--foil-ang", (126 + ptrX * 34 - ptrY * 18).toFixed(1) + "deg");
        if (Math.abs(tx - gx) > 0.01 || Math.abs(ty - gy) > 0.01) requestAnimationFrame(tick);
        else ticking = false;
      };
      const kick = () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } };
      window.addEventListener("pointermove", (e) => {
        tx = -((e.clientY / window.innerHeight) - 0.5) * 10;
        ty = ((e.clientX / window.innerWidth) - 0.5) * 14;
        kick();
      }, { passive: true });
      document.addEventListener("pointerleave", () => { tx = 0; ty = 0; kick(); });
    }
  })();

  /* ---- Prompt Copy (02 TRY) ---- */
  document.querySelectorAll(".prompt-row").forEach((row) => {
    row.addEventListener("click", () => {
      const text = row.getAttribute("data-copy") || "";
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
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
      if (joinModal && !joinModal.hidden) {
        const ds = document.getElementById("depositSheet");
        if (ds && !ds.hidden) { document.getElementById("depClose")?.click(); }
        else closeJoinModal();
      }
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
    if (!soundToggle) return;
    const playing = !!(window.__v86Audio && window.__v86Audio.isPlaying());
    const t = T();
    soundToggle.classList.toggle("is-playing", playing);
    soundToggle.setAttribute("aria-pressed", playing ? "true" : "false");
    const lbl = playing ? (t.soundAriaOn || t.soundAria || "Turn music off") : (t.soundAriaOff || t.soundAria || "Turn music on");
    soundToggle.setAttribute("aria-label", lbl);
    soundToggle.setAttribute("title", lbl);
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

})();
