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

  /* ---- Complete PRD 21-State Structural Definitions ---- */
  const STATE_GROUPS_FALLBACK = [
    { id: "lifecycle", states: ["intro", "not-started", "ended", "sold-out", "lookup", "no-order", "login-incomplete"] },
    { id: "eligibility", states: ["ineligible"] },
    { id: "deposit", states: ["deposit", "wallet-preparing", "deposit-not-found", "deposit-confirming", "deposit-invalid"] },
    { id: "payment", states: ["ready-to-pay", "pending-payment", "confirming-payment", "payment-still-confirming", "activating", "activated"] },
    { id: "errors", states: ["order-issue", "service-unavailable"] }
  ];

  const ALL_STATES = new Set(STATE_GROUPS_FALLBACK.flatMap((g) => g.states));

  const STATUS_META = {
    "not-started": {
      tone: "neutral",
      schedule: "start",
      actions: [
        { primary: true, action: "open-rules" },
        { primary: false, action: "reminder" }
      ]
    },
    ended: {
      tone: "neutral",
      schedule: "end",
      actions: [
        { primary: true, action: "goto:lookup" },
        { primary: false, action: "open-rules" }
      ]
    },
    "sold-out": {
      tone: "warn",
      schedule: "sold-out",
      actions: [
        { primary: true, action: "goto:lookup" },
        { primary: false, action: "open-rules" }
      ]
    },
    lookup: {
      tone: "accent",
      actions: [
        { primary: true, action: "lookup-signin" },
        { primary: false, action: "goto:intro" }
      ]
    },
    "no-order": {
      tone: "neutral",
      actions: [
        { primary: true, action: "goto:intro" },
        { primary: false, action: "goto:lookup" }
      ]
    },
    "login-incomplete": {
      tone: "warn",
      actions: [
        { primary: true, action: "open-join" },
        { primary: false, action: "goto:intro" }
      ]
    },
    ineligible: {
      tone: "neutral",
      reasonKind: "ineligible",
      actions: [{ primary: true, action: "open-rules" }]
    },
    deposit: {
      tone: "accent",
      countdown: "72h",
      allowLowStock: true,
      allowSignupClosed: true,
      actions: [
        { primary: true, action: "open-join" },
        { primary: false, action: "goto:deposit-confirming" }
      ]
    },
    "wallet-preparing": {
      tone: "neutral",
      actions: [{ primary: true }]
    },
    "deposit-not-found": {
      tone: "warn",
      countdown: "72h",
      allowLowStock: true,
      allowSignupClosed: true,
      actions: [
        { primary: true },
        { primary: false, action: "open-join" }
      ]
    },
    "deposit-confirming": {
      tone: "warm",
      countdown: "72h",
      allowLowStock: true,
      allowSignupClosed: true,
      actions: [{ primary: true, action: "goto:ready-to-pay" }]
    },
    "deposit-invalid": {
      tone: "warn",
      countdown: "72h",
      reasonKind: "deposit-invalid",
      actions: [{ primary: true, action: "open-join" }]
    },
    "ready-to-pay": {
      tone: "accent",
      countdown: "72h",
      allowLowStock: true,
      allowSignupClosed: true,
      actions: [{ primary: true, action: "open-join-pay" }]
    },
    "pending-payment": {
      tone: "warm",
      countdown: "30m",
      orderNo: "D0-20270112-8941",
      actions: [{ primary: true, action: "open-join-pay" }]
    },
    "confirming-payment": {
      tone: "warm",
      orderNo: "D0-20270112-8941",
      actions: [{ primary: true, action: "goto:activating" }]
    },
    "payment-still-confirming": {
      tone: "warn",
      orderNo: "D0-20270112-8941",
      actions: [{ primary: true }]
    },
    activating: {
      tone: "accent",
      orderNo: "D0-20270112-8941",
      actions: [{ primary: true, action: "goto:activated" }]
    },
    activated: {
      tone: "ok",
      orderNo: "D0-20270112-8941",
      actions: [{ primary: true }]
    },
    "order-issue": {
      tone: "danger",
      orderNo: "D0-20270112-8941",
      reasonKind: "order-issue",
      actions: [{ primary: true, action: "support-order" }]
    },
    "service-unavailable": {
      tone: "warn",
      actions: [{ primary: true }]
    }
  };

  const reasonSelection = {
    ineligible: "registered-early",
    "deposit-invalid": "under-amount",
    "order-issue": "underpaid"
  };

  let currentState = "intro";
  let lowStockOn = false;
  let sub24hOn = true;
  let signupClosedOn = false;
  let cd72Sec = 17 * 3600 + 42 * 60 + 18;
  let cd30Sec = 24 * 60 + 51;
  let openFaqIdx = 0;

  function resolveStateAlias(rawState, rawReason) {
    const s = String(rawState || "").trim().toLowerCase();
    const r = String(rawReason || "").trim().toLowerCase();
    if (!s || s === "intro") return { state: "intro", reason: null };
    if (s === "before") return { state: "not-started", reason: null };
    if (s === "expired" || s === "expired-72h") return { state: "ineligible", reason: "expired-72h" };
    if (s === "pay") return { state: "ready-to-pay", reason: null };
    if (s === "confirming") return { state: "confirming-payment", reason: null };
    if (s === "unavailable") return { state: "ended", reason: null };
    if (ALL_STATES.has(s)) {
      let normR = r || null;
      if (s === "deposit-invalid" && normR === "under") normR = "under-amount";
      if (s === "deposit-invalid" && normR === "internal") normR = "internal-transfer";
      if (s === "ineligible" && normR === "expired") normR = "expired-72h";
      return { state: s, reason: normR };
    }
    return { state: "intro", reason: null };
  }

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
  // v86ar: state preview switcher is visible by default; pass ?preview=0 to hide for production embed
  try {
    const previewParam = new URLSearchParams(window.location.search).get("preview");
    const sw = document.getElementById("stateSwitcher");
    if (sw) sw.hidden = previewParam === "0";
  } catch {}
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
    fullRulesEl.innerHTML = t.fullRules.map(([k, v], i) => `
      <div class="rule-block">
        <span class="rule-idx" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
        <div class="rule-text">
        <h4>${k}</h4>
        <p>${v}</p>
        </div>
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
      statePillLabel.textContent = (t.statePillLabels && t.statePillLabels[currentState]) || currentState;
    }
    syncCampaignChrome();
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
  const ORDER_PROGRESS_STATES = new Set([
    "deposit", "wallet-preparing", "deposit-not-found", "deposit-confirming", "deposit-invalid",
    "ready-to-pay", "pending-payment", "confirming-payment", "payment-still-confirming",
    "activating", "activated", "order-issue"
  ]);
  let lastOrderState = null;
  let pendingExternalReturn = null;
  let joinBusy = false;

  function hasUserProgress() {
    return joinState.loggedIn || !!lastOrderState || ORDER_PROGRESS_STATES.has(currentState);
  }

  function markExternalReturn(source) {
    pendingExternalReturn = source;
    try { sessionStorage.setItem("d0:pendingReturn", source); } catch {}
  }

  function consumeExternalReturn() {
    let src = pendingExternalReturn;
    pendingExternalReturn = null;
    try {
      if (!src) src = sessionStorage.getItem("d0:pendingReturn");
      sessionStorage.removeItem("d0:pendingReturn");
    } catch {}
    return src;
  }

  function syncDepositSheetText() {
    const t = T();
    const tk = joinState.token;
    if (depBoxTitle) depBoxTitle.textContent = tk + " (" + joinState.network + ")";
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

  // Success: the member pass itself lands in the dialog, cloned from the hero card
  function mountSuccessPass() {
    const slot = document.getElementById("mpSuccessPass");
    const src = document.getElementById("passCard");
    if (!slot || !src) return;
    const card = src.cloneNode(true);
    card.removeAttribute("id");
    card.removeAttribute("role");
    card.removeAttribute("tabindex");
    card.removeAttribute("aria-pressed");
    card.classList.remove("is-flipped");
    card.querySelectorAll("[id]").forEach((el) => {
      if (el.closest("svg")) return;
      el.removeAttribute("id");
    });
    card.querySelectorAll("video").forEach((v) => { v.removeAttribute("autoplay"); v.pause(); });
    slot.replaceChildren(card);
    slot.classList.remove("is-in");
    void slot.offsetWidth;
    slot.classList.add("is-in");
    setTimeout(() => {
      if (typeof window.__fxCelebrate === "function" && !slot.closest("[hidden]")) {
        window.__fxCelebrate(slot);
      }
    }, 320);
  }
  function setJoinStep(step) {
    const prevStep = joinState.step;
    joinState.step = step;
    joinBusy = false;
    if (typeof resetInfiniPayStage === "function") resetInfiniPayStage();
    [mpGoogleBtn, mpPayBtn, depSimulate].forEach((b) => b && b.classList.remove("is-loading"));
    depositSheet?.classList.remove("is-confirming");
    mpPanes.forEach((pane, i) => {
      if (!pane) return;
      pane.hidden = i !== step;
      pane.classList.toggle("is-active", i === step);
    });
    if (mpStatusOut) mpStatusOut.hidden = step !== 0;
    if (mpStatusDays) mpStatusDays.hidden = step === 0;
    if (joinDialog) {
      joinDialog.dataset.step = String(step);
      if (prevStep !== step) {
        joinDialog.classList.remove("is-step-flash");
        void joinDialog.offsetWidth;
        joinDialog.classList.add("is-step-flash");
      }
    }
    if (step === 3) mountSuccessPass();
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

  // Topbar right button: "登录" (or "我的进度" once signed in / has order)
  document.getElementById("topCta")?.addEventListener("click", () => {
    if (currentState === "ended" || currentState === "sold-out") {
      openCheckOrder();
      return;
    }
    if (lastOrderState && currentState === "intro" && !joinState.loggedIn) {
      applyState(lastOrderState);
      return;
    }
    if (currentState !== "intro") {
      applyState("intro");
    }
    openJoinModal(joinState.loggedIn ? undefined : 0);
  });

  document.querySelectorAll("[data-open-join]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (currentState === "not-started") {
        if (btn.id === "finaleCta") {
          showToast(T().toastReminderSet);
        } else {
          openRulesModal();
        }
        return;
      }
      if (currentState === "ended" || currentState === "sold-out") {
        openCheckOrder();
        return;
      }
      if (lastOrderState && currentState === "intro" && !joinState.loggedIn) {
        applyState(lastOrderState);
        return;
      }
      if (currentState !== "intro") {
        applyState("intro");
      }
      openJoinModal();
    });
  });

  closeJoinModalBtn?.addEventListener("click", closeJoinModal);
  document.querySelectorAll("[data-close-flow]").forEach((b) => b.addEventListener("click", closeJoinModal));
  depositOverlay?.addEventListener("click", (e) => { if (e.target === depositOverlay) closeDepositSheet(); });
  joinDoneBtn?.addEventListener("click", closeJoinModal);
  document.getElementById("mpBackToPage")?.addEventListener("click", closeJoinModal);


  // Step 0 → sign-in (demo) → Step 1
  mpGoogleBtn?.addEventListener("click", () => {
    if (joinBusy) return;
    joinBusy = true;
    mpGoogleBtn.classList.add("is-loading");
    setTimeout(() => {
      joinState.loggedIn = true;
      setJoinStep(1);
      syncCampaignChrome();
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

  document.getElementById("mpGoDeposit")?.addEventListener("click", () => {
    markExternalReturn("wallet");
    openDepositSheet();
  });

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
  const depAddrCopy = document.getElementById("depAddrCopy");
  depAddrCopy?.addEventListener("click", () => {
    const addr = depAddrCopy.getAttribute("data-addr") || "7xK9vN2rQ8pL5mT3wF6yH1cB4mPq";
    try { navigator.clipboard?.writeText(addr); } catch {}
    showToast(currentLocale === "en" ? "Wallet address copied" : currentLocale === "zh-TW" ? "已複製錢包地址" : "已复制钱包地址");
  });

  depSimulate?.addEventListener("click", () => {
    if (joinBusy) return;
    joinBusy = true;
    depSimulate.classList.add("is-loading");
    depositSheet?.classList.add("is-confirming");
    setTimeout(() => {
      depositSheet?.classList.remove("is-confirming");
      joinState.deposited = true;
      joinState.notFound = false;
      closeDepositSheet();
      setJoinStep(2);
    }, 680);
  });

  // Step 2: Infini checkout handoff → returning "正在确认付款" → "开通中" → Step 3
  const mpPayMain = document.getElementById("mpPayMain");
  const mpPayStage = document.getElementById("mpPayStage");
  const mpInfiniCheckout = document.getElementById("mpInfiniCheckout");
  const mpInfiniProgress = document.getElementById("mpInfiniProgress");
  const mpInfiniDone = document.getElementById("mpInfiniDone");
  const mpInfiniBack = document.getElementById("mpInfiniBack");
  const mpInfiniProgTitle = document.getElementById("mpInfiniProgTitle");
  const mpInfiniProgSub = document.getElementById("mpInfiniProgSub");
  const mpProgStep1 = document.getElementById("mpProgStep1");
  const mpProgStep2 = document.getElementById("mpProgStep2");
  let payTimers = [];

  function resetInfiniPayStage() {
    payTimers.forEach((id) => clearTimeout(id));
    payTimers = [];
    if (mpPayMain) mpPayMain.hidden = false;
    if (mpPayStage) mpPayStage.hidden = true;
    if (mpInfiniCheckout) mpInfiniCheckout.hidden = false;
    if (mpInfiniProgress) mpInfiniProgress.hidden = true;
    if (mpProgStep1) { mpProgStep1.classList.add("is-active"); mpProgStep1.classList.remove("is-done"); }
    if (mpProgStep2) { mpProgStep2.classList.remove("is-active", "is-done"); }
  }

  mpPayBtn?.addEventListener("click", () => {
    if (joinBusy) return;
    joinBusy = true;
    markExternalReturn("infini");
    mpPayBtn.classList.add("is-loading");
    payTimers.push(setTimeout(() => {
      joinBusy = false;
      mpPayBtn.classList.remove("is-loading");
      if (mpPayMain) mpPayMain.hidden = true;
      if (mpPayStage) mpPayStage.hidden = false;
      if (mpInfiniCheckout) mpInfiniCheckout.hidden = false;
      if (mpInfiniProgress) mpInfiniProgress.hidden = true;
    }, 360));
  });

  mpInfiniBack?.addEventListener("click", () => {
    if (joinBusy) return;
    resetInfiniPayStage();
  });

  function startInfiniConfirmFlow() {
    if (joinBusy) return;
    joinBusy = true;
    const t = T();
    if (mpPayMain) mpPayMain.hidden = true;
    if (mpPayStage) mpPayStage.hidden = false;
    if (mpInfiniCheckout) mpInfiniCheckout.hidden = true;
    if (mpInfiniProgress) mpInfiniProgress.hidden = false;
    if (mpInfiniProgTitle) mpInfiniProgTitle.textContent = t.mpProgConfirmTitle || "正在确认付款";
    if (mpInfiniProgSub) mpInfiniProgSub.textContent = t.mpProgConfirmSub || "已收到你的付款，正在确认中，通常 1–3 分钟完成。请勿重复付款。";
    if (mpProgStep1) { mpProgStep1.classList.add("is-active"); mpProgStep1.classList.remove("is-done"); }
    if (mpProgStep2) { mpProgStep2.classList.remove("is-active", "is-done"); }

    payTimers.push(setTimeout(() => {
      const t2 = T();
      if (mpInfiniProgTitle) mpInfiniProgTitle.textContent = t2.mpProgActivateTitle || "正在开通 30 天 D0";
      if (mpInfiniProgSub) mpInfiniProgSub.textContent = t2.mpProgActivateSub || "付款已确认，正在为你开通 30 天 D0，预计几秒内完成。";
      if (mpProgStep1) { mpProgStep1.classList.remove("is-active"); mpProgStep1.classList.add("is-done"); }
      if (mpProgStep2) { mpProgStep2.classList.add("is-active"); }
    }, 1050));

    payTimers.push(setTimeout(() => {
      resetInfiniPayStage();
      setJoinStep(3);
      syncCampaignChrome();
    }, 2050));
  }

  mpInfiniDone?.addEventListener("click", startInfiniConfirmFlow);

  /* ---- Auto-open order & countdown modal when returning from Wallet or Infini ---- */
  function handleExternalReturn(forcedSource) {
    const src = forcedSource || consumeExternalReturn();
    if (!src) return;
    if (currentState === "not-started" || currentState === "ended" || currentState === "sold-out") return;
    joinState.loggedIn = true;
    if (src === "infini") {
      joinState.deposited = true;
      openJoinModal(2);
      startInfiniConfirmFlow();
    } else {
      openJoinModal(joinState.deposited ? 2 : 1);
    }
    syncCampaignChrome();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && pendingExternalReturn) {
      if (joinModal && joinModal.hidden) handleExternalReturn();
    }
  });
  window.addEventListener("focus", () => {
    if (pendingExternalReturn && joinModal && joinModal.hidden) {
      handleExternalReturn();
    }
  });

  /* ---- Hero Member Pass: Frosted Smoked Obsidian Glass Plate + Spring 3D Hover FX + 180° Flip ---- */
  (() => {
    const card = document.getElementById("passCard");
    if (!card) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let ptrX = 0, ptrY = 0, targetPtrX = 0, targetPtrY = 0;
    let hoverAmt = 0, targetHover = 0;

    function toggleFlip(e) {
      if (e) e.stopPropagation();
      const flipped = card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", flipped ? "true" : "false");
    }
    const hoverFlip = window.matchMedia("(hover: hover) and (pointer: fine)");
    const floatEl = document.getElementById("passFloat") || card;
    card.addEventListener("click", (e) => {
      // desktop hover devices flip on hover; ignore mouse clicks so they don't fight the hover state
      if (hoverFlip.matches && e.detail > 0) return;
      toggleFlip(e);
    });
    floatEl.addEventListener("pointerenter", (e) => {
      if (!hoverFlip.matches || e.pointerType === "touch") return;
      card.classList.add("is-flipped");
      card.setAttribute("aria-pressed", "true");
    });
    floatEl.addEventListener("pointerleave", (e) => {
      if (!hoverFlip.matches || e.pointerType === "touch") return;
      card.classList.remove("is-flipped");
      card.setAttribute("aria-pressed", "false");
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFlip(e);
      }
    });

    function tick() {
      ptrX += (targetPtrX - ptrX) * 0.16;
      ptrY += (targetPtrY - ptrY) * 0.16;
      hoverAmt += (targetHover - hoverAmt) * 0.14;

      const tiltX = (-ptrY * (targetHover > 0.5 ? 3.0 : 2.0)).toFixed(3) + "deg";
      const tiltY = (ptrX * (targetHover > 0.5 ? 4.0 : 2.5)).toFixed(3) + "deg";
      const key = tiltX + tiltY + ptrX.toFixed(3) + ptrY.toFixed(3) + hoverAmt.toFixed(3);
      if (key === tick.lastKey) { if (!reduce) requestAnimationFrame(tick); return; }
      tick.lastKey = key;
      card.style.setProperty("--tilt-x", tiltX);
      card.style.setProperty("--tilt-y", tiltY);
      card.style.setProperty("--px", (ptrX * hoverAmt * 10.0).toFixed(2) + "px");
      card.style.setProperty("--py", (ptrY * hoverAmt * 7.5).toFixed(2) + "px");
      card.style.setProperty("--mx", (50 + ptrX * 52).toFixed(1) + "%");
      card.style.setProperty("--my", (50 + ptrY * 52).toFixed(1) + "%");
      card.style.setProperty("--foil-ang", (118 + ptrX * 55 - ptrY * 30).toFixed(1) + "deg");
      card.style.setProperty("--disp-shift", (ptrX * 55 - ptrY * 32).toFixed(1) + "deg");
      card.style.setProperty("--hover-amt", hoverAmt.toFixed(3));

      if (!reduce) requestAnimationFrame(tick);
    }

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

    if (!reduce) requestAnimationFrame(tick);
  })();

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

  /* ---- Check Order (PRD Lookup Flow) ---- */
  function openCheckOrder() {
    applyState("lookup");
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(T().toastCheckOrder);
  }
  document.getElementById("heroCheckOrder")?.addEventListener("click", openCheckOrder);
  document.getElementById("finaleCheckOrder")?.addEventListener("click", () => {
    if (currentState === "not-started" || currentState === "ended" || currentState === "sold-out") {
      openRulesModal();
      return;
    }
    openCheckOrder();
  });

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

  /* ---- Complete PRD 21-State Renderer & Preview Switcher ---- */
  function fmtSec(sec) {
    const s = Math.max(0, Math.floor(sec));
    const hh = String(Math.floor(s / 3600)).padStart(2, "0");
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }

  function syncCampaignChrome() {
    const t = T();
    const ov = (t.campaignOverrides && t.campaignOverrides[currentState]) || null;
    const topCta = document.getElementById("topCta");
    const heroJoinSpan = document.querySelector("#heroJoinBtn span");
    const finaleCta = document.getElementById("finaleCta");
    const finaleCtaSpan = finaleCta?.querySelector("span");
    const finaleCheck = document.getElementById("finaleCheckOrder");
    const ctaLead = document.querySelector(".cta-lead");
    const ctaMicro = document.querySelector(".cta-micro");
    const goRulesBtn = document.getElementById("goRules");

    const isCampaignClosed = currentState === "not-started" || currentState === "ended" || currentState === "sold-out";
    const userHasOrder = hasUserProgress() && !isCampaignClosed;
    document.body.dataset.campaignState = currentState;

    if (topCta) {
      const topSpan = topCta.querySelector("span") || topCta;
      topSpan.textContent = userHasOrder
        ? (t.topMyProgress || "我的进度")
        : (t.topSignIn || "登录");
      topCta.classList.toggle("is-muted", false);
    }
    if (heroJoinSpan && !isCampaignClosed) {
      heroJoinSpan.textContent = userHasOrder ? (t.checkMyProgress || "查看我的进度") : (t.joinNow || "立即参加");
    }
    if (finaleCtaSpan) {
      finaleCtaSpan.textContent = ov
        ? ov.ctaPrimary
        : (userHasOrder ? (t.checkMyProgress || "查看我的进度") : t.joinNow);
    }
    if (finaleCta) {
      finaleCta.classList.toggle("is-scheduled", currentState === "not-started");
    }
    if (finaleCheck) {
      finaleCheck.hidden = !isCampaignClosed;
      finaleCheck.textContent = ov ? ov.ctaSecondary : (t.viewFullRules || "查看完整规则");
    }
    if (ctaLead) {
      ctaLead.textContent = ov ? ov.ctaLead : t.ctaLead;
    }
    if (ctaMicro) {
      ctaMicro.textContent = ov ? ov.ctaMicro : t.ctaMicro;
    }
    if (goRulesBtn) {
      goRulesBtn.hidden = isCampaignClosed;
    }

    // Keep footer & step CTAs 100% consistent with lifecycle state
    const footerJoinBtn = document.getElementById("footerJoinBtn");
    const footerJoinSep = document.getElementById("footerJoinSep");
    if (footerJoinBtn) {
      const hideFooterJoin = currentState === "not-started";
      footerJoinBtn.hidden = hideFooterJoin;
      if (footerJoinSep) footerJoinSep.hidden = hideFooterJoin;
      footerJoinBtn.textContent = (currentState === "ended" || currentState === "sold-out")
        ? (t.checkOrder || "登录查看订单")
        : (userHasOrder ? (t.checkMyProgress || "查看我的进度") : (t.joinNow || "立即参加"));
    }
    const step2Action = document.querySelector('[data-step-action="2"]');
    if (step2Action) {
      step2Action.hidden = currentState === "not-started";
      step2Action.textContent = (currentState === "ended" || currentState === "sold-out")
        ? (t.checkOrder || "登录查看订单")
        : (userHasOrder ? (t.checkMyProgress || "查看我的进度") : ((t.steps && t.steps[2] && t.steps[2].action) || "去开通"));
    }

    // Reflect lifecycle, low-stock & signup-closed states cleanly inside the Hero eyebrow
    const heroBarEl = document.querySelector('[data-i18n="heroBarText"]');
    if (heroBarEl) {
      if (currentState === "ended" || currentState === "sold-out" || currentState === "not-started") {
        const sd = t.statusDefs && t.statusDefs[currentState];
        heroBarEl.textContent = (sd && sd.badge) || t.heroBarText;
      } else {
        const base = signupClosedOn ? (t.signupClosedHeroBar || t.heroBarText) : t.heroBarText;
        if (lowStockOn) {
          heroBarEl.innerHTML = `${base}<span class="v89-lowstock-dot" aria-hidden="true"></span><span>${t.lowStockInline || "名额即将领完"}</span>`;
        } else {
          heroBarEl.textContent = base;
        }
      }
    }
  }

  function syncUrlState() {
    try {
      const url = new URL(window.location.href);
      if (currentState === "intro") {
        url.searchParams.delete("state");
        url.searchParams.delete("reason");
      } else {
        url.searchParams.set("state", currentState);
        const meta = STATUS_META[currentState];
        if (meta && meta.reasonKind && reasonSelection[meta.reasonKind]) {
          url.searchParams.set("reason", reasonSelection[meta.reasonKind]);
        } else {
          url.searchParams.delete("reason");
        }
      }
      window.history.replaceState(null, "", url.toString());
    } catch {}
  }

  function renderStatusCard() {
    if (!statusCard || currentState === "intro") return;
    const t = T();
    const meta = STATUS_META[currentState] || {};
    const copy = t.statusDefs && t.statusDefs[currentState];
    if (!copy) return;

    let title = copy.title;
    let desc = copy.desc;
    let activeReason = null;
    let reasonChipsHtml = "";

    if (meta.reasonKind && Array.isArray(copy.reasons) && copy.reasons.length) {
      const curId = reasonSelection[meta.reasonKind];
      activeReason = copy.reasons.find((r) => r.id === curId) || copy.reasons[0];
      reasonSelection[meta.reasonKind] = activeReason.id;
      title = activeReason.title || title;
      desc = activeReason.desc || desc;
      reasonChipsHtml = `
        <div class="status-reasons" role="tablist" aria-label="${copy.badge}">
          ${copy.reasons.map((r) => `
            <button type="button" role="tab" aria-selected="${r.id === activeReason.id ? "true" : "false"}" class="status-reason-chip${r.id === activeReason.id ? " is-active" : ""}" data-reason-id="${r.id}">${r.label}</button>
          `).join("")}
        </div>
      `;
    }

    // Contextual banners (signup closed still eligible / low stock)
    const banners = [];
    if (meta.allowSignupClosed && signupClosedOn && t.signupClosedBanner) {
      banners.push(`<div class="status-banner status-banner-accent">${t.signupClosedBanner}</div>`);
    }
    if (meta.allowLowStock && lowStockOn && t.lowStockBanner) {
      banners.push(`<div class="status-banner status-banner-warm">${t.lowStockBanner}</div>`);
    }
    const bannersHtml = banners.join("");

    // Meta rows (schedule, countdown, reason detail, orderNo)
    const metaRows = [];
    if (meta.schedule === "start") {
      metaRows.push(`<div class="status-meta-row"><span>${t.scheduleStartLabel}</span><strong class="status-val-warm">${t.scheduleStartVal}</strong></div>`);
    } else if (meta.schedule === "end") {
      metaRows.push(`<div class="status-meta-row"><span>${t.scheduleEndLabel}</span><strong>${t.scheduleEndVal}</strong></div>`);
    } else if (meta.schedule === "sold-out") {
      metaRows.push(`<div class="status-meta-row"><span>${t.quotaStatusLabel}</span><strong>${t.quotaStatusVal}</strong></div>`);
    }

    const hideCountdown = currentState === "deposit-invalid" && activeReason && activeReason.id === "late-deposit";
    if (!hideCountdown && meta.countdown === "72h") {
      const val = sub24hOn ? fmtSec(cd72Sec) : t.countdown72Long;
      metaRows.push(`<div class="status-meta-row"><span>${t.countdown72Label}</span><strong class="status-val-warm" data-cd-value="72h">${val}</strong></div>`);
    } else if (meta.countdown === "30m") {
      metaRows.push(`<div class="status-meta-row"><span>${t.countdown30Label}</span><strong class="status-val-warm" data-cd-value="30m">${fmtSec(cd30Sec)}</strong></div>`);
    }

    if (activeReason && activeReason.detail) {
      metaRows.push(`<div class="status-meta-row"><span>${t.issueDetailLabel}</span><strong>${activeReason.detail}</strong></div>`);
    }

    if (meta.orderNo) {
      metaRows.push(`
        <div class="status-meta-row">
          <span>${t.orderNoLabel}</span>
          <div class="status-order-wrap">
            <strong class="status-order-no">${meta.orderNo}</strong>
            <button type="button" class="status-mini-copy" data-copy-order="${meta.orderNo}">${t.orderCopyBtn}</button>
          </div>
        </div>
      `);
    }

    const metaHtml = metaRows.length ? `<div class="status-meta">${metaRows.join("")}</div>` : "";

    // Actions (reason-specific primary action override supported)
    const actionsList = (meta.actions || []).map((aMeta, i) => {
      const aCopy = (copy.actions && copy.actions[i]) || { label: "" };
      if (i === 0 && activeReason && activeReason.primaryAction) {
        return {
          primary: aMeta.primary,
          action: activeReason.primaryAction.action || aMeta.action || "",
          label: activeReason.primaryAction.label || aCopy.label,
          feedback: activeReason.primaryAction.feedback || aCopy.feedback || ""
        };
      }
      return {
        primary: aMeta.primary,
        action: aMeta.action || "",
        label: aCopy.label,
        feedback: aCopy.feedback || ""
      };
    });

    const actionsHtml = actionsList.map((a) => `
      <button type="button" class="${a.primary ? "btn-primary" : "btn-secondary"}" data-st-action="${a.action}" data-st-fb="${a.feedback}">
        <span>${a.label}</span>
      </button>
    `).join("");

    statusCard.innerHTML = `
      <div class="status-top">
        <div class="status-eyebrow status-tone-${meta.tone || "neutral"}">
          <span class="status-eyebrow-dot" aria-hidden="true"></span>
          <span>${copy.badge}</span>
          ${meta.allowLowStock && lowStockOn ? `<span class="status-eyebrow-tag">· ${t.lowStockBadge}</span>` : ""}
        </div>
        <button type="button" class="mp-close status-close" id="statusBackBtn" aria-label="${t.backToIntroBtn}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      </div>
      ${reasonChipsHtml}
      <h2 class="status-title">${title}</h2>
      <p class="status-desc">${desc}</p>
      ${bannersHtml}
      ${metaHtml}
      <div class="status-actions">${actionsHtml}</div>
    `;

    statusCard.querySelector("#statusBackBtn")?.addEventListener("click", () => {
      applyState("intro");
      showToast(T().toastBackIntro);
    });

    statusCard.querySelectorAll("[data-reason-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (meta.reasonKind) {
          reasonSelection[meta.reasonKind] = btn.dataset.reasonId;
          syncUrlState();
          renderStatusCard();
        }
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
        if (act === "open-join") {
          applyState("intro");
          openJoinModal(1);
        } else if (act === "open-join-pay") {
          applyState("intro");
          openJoinModal(2);
        } else if (act === "open-rules") {
          openRulesModal();
        } else if (act === "reminder") {
          showToast(fb || T().toastReminderSet);
        } else if (act === "lookup-signin") {
          applyState("ready-to-pay");
          showToast(T().toastLookupSignedIn);
        } else if (act === "support-order") {
          const no = meta.orderNo || "D0-20270112-8941";
          if (navigator.clipboard?.writeText) navigator.clipboard.writeText(no).catch(() => {});
          showToast(fb || T().toastSupportCopied);
        } else if (act === "support") {
          showToast(fb || T().toastSupportCopied);
        } else if (act && act.startsWith("goto:")) {
          applyState(act.slice(5));
        } else if (fb) {
          showToast(fb);
        }
      });
    });
  }

  function renderStateGroups() {
    if (!stateGroups) return;
    const t = T();
    const groups = t.stateDrawerGroups || STATE_GROUPS_FALLBACK;
    const labels = t.stateLabels || {};
    stateGroups.innerHTML = groups.map((g) => `
      <div class="state-group">
        <div class="state-group-title">${g.title || g.id}</div>
        <div class="state-group-grid">
          ${g.states.map((sid) => `
            <button type="button" class="state-chip${sid === currentState ? " is-active" : ""}" data-state-id="${sid}">
              ${labels[sid] || sid}
            </button>
          `).join("")}
        </div>
      </div>
    `).join("");

    stateGroups.querySelectorAll("[data-state-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyState(btn.dataset.stateId);
        toggleStateDrawer(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function applyState(stateId, opts = {}) {
    const resolved = resolveStateAlias(stateId, opts.reason);
    const prevState = currentState;
    currentState = resolved.state;
    if (ORDER_PROGRESS_STATES.has(currentState)) {
      lastOrderState = currentState;
    } else if (currentState === "intro" && !opts.preserveOrder) {
      // Returning to intro from a non-order preview state resets preview order state unless user signed in via join flow
      if (!ORDER_PROGRESS_STATES.has(prevState)) lastOrderState = null;
    } else if (currentState === "not-started" || currentState === "ended" || currentState === "sold-out") {
      lastOrderState = null;
    }
    const meta = STATUS_META[currentState];
    if (resolved.reason && meta && meta.reasonKind) {
      reasonSelection[meta.reasonKind] = resolved.reason;
    }

    const isIntro = currentState === "intro";
    // Status cards live in the hero right slot (same as the pass card / join flow card);
    // the hero left column (eyebrow, title, copy) always stays visible.
    if (heroIntroView) heroIntroView.hidden = false;
    if (!isIntro && joinModal && !joinModal.hidden) closeJoinModal();
    if (heroStatusView) heroStatusView.hidden = isIntro;
    heroSection?.classList.toggle("is-status", !isIntro);
    heroVisualEl?.classList.toggle("is-status", !isIntro);
    if (howSection) howSection.hidden = !isIntro;

    const t = T();
    if (statePillLabel) {
      statePillLabel.textContent = (t.statePillLabels && t.statePillLabels[currentState]) || currentState;
    }

    syncCampaignChrome();
    renderStateGroups();
    if (!isIntro) renderStatusCard();
    if (opts.syncUrl !== false) syncUrlState();
    updateScroll();
  }

  function toggleStateDrawer(force) {
    if (!stateDrawer || !statePill) return;
    const next = typeof force === "boolean" ? force : stateDrawer.hidden;
    stateDrawer.hidden = !next;
    statePill.setAttribute("aria-expanded", next ? "true" : "false");
  }

  statePill?.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleStateDrawer();
  });
  document.getElementById("stateDrawerClose")?.addEventListener("click", () => toggleStateDrawer(false));
  document.addEventListener("click", (e) => {
    const sw = document.getElementById("stateSwitcher");
    if (stateDrawer && !stateDrawer.hidden && sw && !sw.contains(e.target)) {
      toggleStateDrawer(false);
    }
  });
  document.getElementById("toggleLowStock")?.addEventListener("change", (e) => {
    lowStockOn = e.target.checked;
    syncCampaignChrome();
    renderStatusCard();
  });
  document.getElementById("toggleSub24h")?.addEventListener("change", (e) => {
    sub24hOn = e.target.checked;
    renderStatusCard();
  });
  document.getElementById("toggleSignupClosed")?.addEventListener("change", (e) => {
    signupClosedOn = e.target.checked;
    syncCampaignChrome();
    renderStatusCard();
  });

  // Update countdown text in place every second without clobbering card DOM/focus
  setInterval(() => {
    if (cd72Sec > 0) cd72Sec--;
    if (cd30Sec > 0) cd30Sec--;
    if (currentState === "intro" || !statusCard) return;
    const el72 = statusCard.querySelector('[data-cd-value="72h"]');
    if (el72) el72.textContent = sub24hOn ? fmtSec(cd72Sec) : T().countdown72Long;
    const el30 = statusCard.querySelector('[data-cd-value="30m"]');
    if (el30) el30.textContent = fmtSec(cd30Sec);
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

  // Initialize locale, URL deep-linked state & external return auto-open
  applyLocale(currentLocale, false);
  try {
    const params = new URLSearchParams(window.location.search);
    const urlState = params.get("state");
    const urlReason = params.get("reason");
    const urlReturn = params.get("return");
    if (urlState) {
      applyState(urlState, { reason: urlReason, syncUrl: false });
    } else if (urlReturn === "wallet" || urlReturn === "infini") {
      handleExternalReturn(urlReturn);
    } else {
      const savedRet = consumeExternalReturn();
      if (savedRet === "wallet" || savedRet === "infini") {
        handleExternalReturn(savedRet);
      }
    }
  } catch {}
  updateScroll();


  /* ---- Card back: official D0 motion videos (idle loop; expression once on flip, then back to idle) ---- */
  (() => {
    const card = document.getElementById("passCard");
    const idle = document.getElementById("passPetIdle");
    const expr = document.getElementById("passPetExpr");
    if (!card || !idle || !expr) return;
    const wrap = idle.parentElement;
    const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    const expressions = ["admiring", "mischievous", "opportunity"];
    let exprIdx = 0;
    let playingExpr = false;
    let wasFlipped = card.classList.contains("is-flipped");

    const safePlay = (v) => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    const showIdle = () => {
      playingExpr = false;
      expr.classList.remove("is-active");
      idle.classList.add("is-active");
      expr.pause();
      if (!reduceMQ.matches) safePlay(idle);
    };
    idle.querySelector("source")?.addEventListener("error", () => wrap.classList.add("pet-video-failed"));
    idle.addEventListener("error", () => wrap.classList.add("pet-video-failed"));

    let token = 0;
    function playExpression() {
      if (reduceMQ.matches || playingExpr) return;
      const id = expressions[exprIdx % expressions.length];
      exprIdx += 1;
      playingExpr = true;
      const my = ++token;
      expr.dataset.clip = id;
      const reveal = () => {
        if (!playingExpr || my !== token) return;
        expr.classList.add("is-active");
        idle.classList.remove("is-active");
      };
      const start = () => {
        if (my !== token) return;
        const pr = expr.play();
        // reveal as soon as playback starts (first frame is already decoded at loadeddata);
        // requestVideoFrameCallback can be delayed for an opacity:0 video, so only use it as a fallback
        const after = () => { reveal(); };
        if (pr && pr.then) pr.then(after).catch(() => { if (my === token) showIdle(); });
        else after();
      };
      expr.addEventListener("loadeddata", start, { once: true });
      expr.src = "./assets/pet/" + id + ".webm";
      expr.load();
    }
    expr.addEventListener("ended", showIdle);
    expr.addEventListener("error", showIdle);

    if (reduceMQ.matches) { idle.pause(); idle.removeAttribute("autoplay"); }
    else safePlay(idle);

    const mo = new MutationObserver(() => {
      const flipped = card.classList.contains("is-flipped");
      if (flipped && !wasFlipped) setTimeout(playExpression, 260);
      wasFlipped = flipped;
    });
    mo.observe(card, { attributes: true, attributeFilter: ["class"] });

    // tap on the already-visible back (touch) plays the next expression
    card.addEventListener("click", () => {
      if (card.classList.contains("is-flipped") && wasFlipped && !playingExpr) playExpression();
    });

    reduceMQ.addEventListener?.("change", () => {
      if (reduceMQ.matches) { idle.pause(); expr.pause(); }
      else safePlay(idle);
    });
    window.__v86Pet = { idle, expr, expressions };
  })();

})();


/* ==========================================================================
   v89 Modal-Stage Backdrop + Step Card Interaction
   ========================================================================== */
(function () {
  var jm = document.getElementById("joinModal");
  if (jm) {
    jm.addEventListener("click", function (e) {
      if (e.target === jm) {
        var backBtn = jm.querySelector("[data-close-flow], #mpBackToPage, #closeJoinModal");
        if (backBtn) backBtn.click();
      }
    });
  }
  var hsv = document.getElementById("heroStatusView");
  if (hsv) {
    hsv.addEventListener("click", function (e) {
      if (e.target === hsv) {
        var sb = document.getElementById("statusBackBtn");
        if (sb) sb.click();
      }
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && hsv && !hsv.hidden) {
      var sb = document.getElementById("statusBackBtn");
      if (sb) sb.click();
    }
  });
})();
