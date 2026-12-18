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

  /* ---- Hero main visual: WebGL SDF-Raymarched PBR Metallic-Iridescent Fluted Torus + Tactile Hover FX + 180° Flip ---- */
  (() => {
    const canvas = document.getElementById("passTorus");
    const card = document.getElementById("passCard");
    if (!canvas || !card) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let ptrX = 0, ptrY = 0, targetPtrX = 0, targetPtrY = 0;
    let hoverAmt = 0, targetHover = 0;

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

    // Dedicated WebGL PBR SDF-Raymarched Fluted Metallic Torus
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true });
    let prog = null, uRes = null, uTime = null, uPtr = null, uHover = null;

    if (gl) {
      const VS = "attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }";
      const FS = [
        "precision highp float;",
        "varying vec2 vUv;",
        "uniform vec2 uRes;",
        "uniform float uTime;",
        "uniform vec2 uPtr;",
        "uniform float uHover;",
        "mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }",
        "float sdTorusFluted(vec3 p) {",
        "  // Rotate torus with gentle idle sway + responsive cursor turn on hover",
        "  p.yz = rot(0.66 + sin(uTime * 0.28) * 0.035 - uPtr.y * (0.14 + 0.16 * uHover)) * p.yz;",
        "  p.xz = rot(0.28 + cos(uTime * 0.22) * 0.030 + uPtr.x * (0.16 + 0.18 * uHover)) * p.xz;",
        "  p.xy = rot(-0.34) * p.xy;",
        "  float R = 0.86, r = 0.355;",
        "  float qx = length(p.xz) - R;",
        "  float d = length(vec2(qx, p.y)) - r;",
        "  // 68 precision CNC-milled helical metallic flutes (Swiss guilloche relief)",
        "  float angU = atan(p.z, p.x) + uTime * 0.09;",
        "  float angV = atan(p.y, qx);",
        "  float flutes = sin(angU * 68.0 + angV * 14.0) * 0.0085;",
        "  float micro = sin(angU * 204.0 + angV * 28.0) * 0.0014;",
        "  return d + flutes + micro;",
        "}",
        "vec3 calcNormal(vec3 p) {",
        "  const float e = 0.0018;",
        "  vec2 k = vec2(1.0, -1.0);",
        "  return normalize(",
        "    k.xyy * sdTorusFluted(p + k.xyy * e) +",
        "    k.yyx * sdTorusFluted(p + k.yyx * e) +",
        "    k.yxy * sdTorusFluted(p + k.yxy * e) +",
        "    k.xxx * sdTorusFluted(p + k.xxx * e)",
        "  );",
        "}",
        "// Cook-Torrance GGX specular term for realistic brushed dark-titanium & bullion reflection",
        "float ggxSpec(vec3 N, vec3 V, vec3 L, float rough) {",
        "  vec3 H = normalize(L + V);",
        "  float ndh = max(dot(N, H), 0.0);",
        "  float ndl = max(dot(N, L), 0.0);",
        "  float a = rough * rough;",
        "  float a2 = a * a;",
        "  float denom = ndh * ndh * (a2 - 1.0) + 1.0;",
        "  float D = a2 / (3.14159265 * denom * denom + 0.0001);",
        "  return D * ndl;",
        "}",
        "void main() {",
        "  vec2 aspect = vec2(uRes.x / max(1.0, uRes.y), 1.0);",
        "  // Position sculptural torus seamlessly on the right half of the card",
        "  vec2 uv = (vUv - vec2(0.755, 0.49)) * aspect * 2.15;",
        "  vec3 ro = vec3(0.0, 0.0, 3.05);",
        "  vec3 rd = normalize(vec3(uv, -1.85));",
        "  float t = 0.0;",
        "  float hit = 0.0;",
        "  float minD = 99.0;",
        "  for (int i = 0; i < 44; i++) {",
        "    vec3 p = ro + rd * t;",
        "    float d = sdTorusFluted(p);",
        "    minD = min(minD, d);",
        "    if (d < 0.0012) { hit = 1.0; break; }",
        "    if (t > 6.0) break;",
        "    t += d * 0.86;",
        "  }",
        "  // Soft concentric horology dial hairlines + subtle ambient cavity glow",
        "  float rad = length(uv);",
        "  float dialRing = smoothstep(0.008, 0.001, abs(rad - 0.89)) * 0.14;",
        "  float outerArc = smoothstep(0.006, 0.001, abs(rad - 0.99)) * smoothstep(-0.3, 0.6, uv.y) * 0.09;",
        "  float halo = exp(-rad * rad * 1.9) * (0.14 + 0.08 * uHover);",
        "  vec3 bgCol = vec3(0.46, 0.28, 0.88) * halo + vec3(0.92, 0.84, 1.0) * dialRing + vec3(1.0, 0.82, 0.62) * outerArc;",
        "  float bgA = clamp(halo + dialRing + outerArc, 0.0, 0.45);",
        "  if (hit < 0.5) {",
        "    gl_FragColor = vec4(bgCol, bgA);",
        "    return;",
        "  }",
        "  vec3 p = ro + rd * t;",
        "  vec3 N = calcNormal(p);",
        "  vec3 V = -rd;",
        "  float ndv = max(dot(N, V), 0.0);",
        "  float fres = pow(1.0 - ndv, 3.2);",
        "  // Inner cavity ambient occlusion (darkens inner tunnel realistically)",
        "  float ao = clamp(0.28 + 0.72 * smoothstep(-0.55, 0.55, p.z + 0.35), 0.0, 1.0);",
        "  // Pointer-tracking 3D key light (moves dramatically on hover across every metal flute!)",
        "  vec3 Lkey = normalize(vec3(0.45 + uPtr.x * (0.55 + 0.45 * uHover), 0.68 - uPtr.y * (0.50 + 0.40 * uHover), 0.85));",
        "  vec3 Lwarm = normalize(vec3(0.82 - uPtr.x * 0.35, -0.62 + uPtr.y * 0.28, 0.58));",
        "  vec3 Lrim = normalize(vec3(-0.85, 0.35, 0.45));",
        "  // Base brushed dark-titanium-amethyst metal albedo",
        "  vec3 baseMetal = vec3(0.11, 0.08, 0.19);",
        "  // Thin-film purple-pink-champagne iridescence on grazing angles",
        "  vec3 irid = 0.5 + 0.5 * cos(6.28318 * (fres * 0.65 + uPtr.x * 0.12 + vec3(0.02, 0.18, 0.36)));",
        "  irid = mix(vec3(0.55, 0.32, 0.96), irid, 0.65);",
        "  float diffKey = max(dot(N, Lkey), 0.0);",
        "  float diffWarm = max(dot(N, Lwarm), 0.0);",
        "  float specKey = ggxSpec(N, V, Lkey, mix(0.28, 0.20, uHover));",
        "  float specWarm = ggxSpec(N, V, Lwarm, 0.32);",
        "  float specRim = ggxSpec(N, V, Lrim, 0.36);",
        "  // Studio environment reflection approximation",
        "  vec3 R = reflect(-V, N);",
        "  float envBand = smoothstep(-0.2, 0.75, R.y) * (0.35 + 0.65 * smoothstep(0.1, 0.8, R.x + 0.3));",
        "  vec3 envCol = mix(vec3(0.14, 0.07, 0.28), vec3(0.92, 0.84, 1.0), envBand);",
        "  vec3 col = baseMetal * (0.45 + 1.15 * diffKey) * ao;",
        "  col += envCol * (0.28 + 0.55 * fres) * ao;",
        "  col += vec3(0.96, 0.92, 1.00) * specKey * (0.42 + 0.22 * uHover);",
        "  col += vec3(1.00, 0.74, 0.48) * (diffWarm * 0.24 + specWarm * 0.32) * ao;",
        "  col += vec3(0.88, 0.34, 0.88) * (specRim * 0.28 + fres * 0.38) * ao;",
        "  col += irid * fres * (0.32 + 0.24 * uHover);",
        "  // Hue-preserving soft-knee ACES-like tonemap so metal stays rich & never clips flat white",
        "  col = col / (col + vec3(0.68));",
        "  col = pow(max(col, 0.0), vec3(0.90));",
        "  // Smooth edge AA",
        "  float edgeAA = smoothstep(0.012, 0.0, max(0.0, minD));",
        "  vec3 finalCol = mix(bgCol, col, edgeAA);",
        "  float finalA = max(bgA, edgeAA);",
        "  gl_FragColor = vec4(finalCol * finalA, finalA);",
        "}"
      ].join("\n");

      const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
        return s;
      };
      const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
      if (vs && fs) {
        prog = gl.createProgram();
        gl.attachShader(prog, vs); gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
          const loc = gl.getAttribLocation(prog, "aPos");
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
          uRes = gl.getUniformLocation(prog, "uRes");
          uTime = gl.getUniformLocation(prog, "uTime");
          uPtr = gl.getUniformLocation(prog, "uPtr");
          uHover = gl.getUniformLocation(prog, "uHover");
        } else { prog = null; }
      }
    }

    let W = 0, H = 0, dpr = 1;
    function resize() {
      W = canvas.offsetWidth; H = canvas.offsetHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    }

    let lastDrawTs = -999;
    function render(ts) {
      ptrX += (targetPtrX - ptrX) * 0.11;
      ptrY += (targetPtrY - ptrY) * 0.11;
      hoverAmt += (targetHover - hoverAmt) * 0.10;

      // Update CSS tactile hover variables (tilt, parallax, border light-chase, foil sweep)
      const tiltX = (-ptrY * (targetHover > 0.5 ? 11.5 : 5.5)).toFixed(3) + "deg";
      const tiltY = (ptrX * (targetHover > 0.5 ? 14.5 : 7.0)).toFixed(3) + "deg";
      card.style.setProperty("--tilt-x", tiltX);
      card.style.setProperty("--tilt-y", tiltY);
      card.style.setProperty("--px", (ptrX * hoverAmt * 7.5).toFixed(2) + "px");
      card.style.setProperty("--py", (ptrY * hoverAmt * 5.5).toFixed(2) + "px");
      card.style.setProperty("--mx", (50 + ptrX * 48).toFixed(1) + "%");
      card.style.setProperty("--my", (50 + ptrY * 48).toFixed(1) + "%");
      card.style.setProperty("--foil-ang", (126 + ptrX * 42 - ptrY * 22).toFixed(1) + "deg");
      card.style.setProperty("--hover-amt", hoverAmt.toFixed(3));

      const minInterval = targetHover > 0.5 ? 16 : 66;
      if (gl && prog && W > 0 && H > 0 && (ts - lastDrawTs >= minInterval || lastDrawTs < 0)) {
        lastDrawTs = ts;
        gl.useProgram(prog);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, reduce ? 0 : ts * 0.001);
        gl.uniform2f(uPtr, ptrX, ptrY);
        gl.uniform1f(uHover, hoverAmt);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (!reduce) requestAnimationFrame(render);
    }

    // Card-local pointer tracking for rich tactile hover FX
    card.addEventListener("pointerenter", () => {
      targetHover = 1;
      card.classList.add("is-hovered");
    }, { passive: true });
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      targetPtrX = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      targetPtrY = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      targetHover = 1;
    }, { passive: true });
    card.addEventListener("pointerleave", () => {
      targetHover = 0;
      targetPtrX = 0;
      targetPtrY = 0;
      card.classList.remove("is-hovered");
    }, { passive: true });

    resize();
    render(0);
    if (document.fonts?.ready) document.fonts.ready.then(() => { resize(); render(performance.now()); });
    window.addEventListener("resize", () => { resize(); if (reduce) render(performance.now()); });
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
