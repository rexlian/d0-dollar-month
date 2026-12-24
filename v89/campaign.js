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
  // Placeholder: swap for the real D0 chat address. The question travels in ?q=
  const ASK_URL = "https://example.com/";
  const chapters = Array.from(document.querySelectorAll(".chapter"));
  const navItems = Array.from(document.querySelectorAll(".curved-index .c-item"));
  const faqList = document.getElementById("faqList");
  const fullRulesEl = document.getElementById("fullRules");
  const rulesModal = document.getElementById("rulesModal");
  const heroIntroView = document.getElementById("heroIntroView");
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
    const R = T().dlg.rules;
    // the zone is the same for every stop, so it is said once, beside the label
    const zone = (R.dates[0][2].match(/\(([^)]+)\)/) || [])[1] || "";
    const mark = (id, text) => `<li class="is-${id}"><svg class="dlg-i" aria-hidden="true"><use href="#i-${id === "yes" ? "check" : "x"}"/></svg><span>${text}</span></li>`;
    const open = [...fullRulesEl.querySelectorAll("details[open]")].map((d) => d.dataset.rulesGroup);
    fullRulesEl.innerHTML = `
      <div class="rl-hero"><h3 class="rl-title">${R.title}</h3><p class="rl-sub">${R.sub.map((x) => `<span>${x}</span>`).join(" ")}</p><span class="rl-card" aria-hidden="true"><img src="./assets/pass-dialog/11.webp?v=117a" alt="" width="896" height="578" decoding="async" /></span></div>
      <dl class="rl-keys">${R.keys.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
      <section class="rl-when" data-rules-group="dates"><h4>${R.when[0]}<small>${R.when[1].replace("{zone}", zone)}</small></h4><ol class="rl-dates">${R.dates.map(([name, day, hour]) => `<li><strong>${day}<span>${hour.replace(/\s*\([^)]*\)/, "")}</span></strong><span>${name}</span></li>`).join("")}</ol></section>
      <div class="rl-pair">${R.lists.map((g) => `<section data-rules-group="${g.id}"><h4>${g.title}</h4><ul>${g.yes.map((x) => mark("yes", x)).join("")}${g.no.map((x) => mark("no", x)).join("")}</ul>${g.note ? `<p class="rl-note">${g.note}</p>` : ""}</section>`).join("")}</div>
      <div class="rl-asks">${R.asks.map((g) => `<details data-rules-group="${g.id}"${open.includes(g.id) ? " open" : ""}><summary>${g.q}<svg class="dlg-i" aria-hidden="true"><use href="#i-down"/></svg></summary><p>${g.a}</p></details>`).join("")}</div>`;
    syncRulesClock();
  }

  // sign-up opens, sign-up closes, last possible order
  const RULE_STOPS = [window.__d0Time.TIMES.start, window.__d0Time.TIMES.signupEnd, window.__d0Time.TIMES.lastOrder].map(Date.parse);
  function syncRulesClock() {
    const now = Date.now();
    fullRulesEl?.querySelectorAll(".rl-dates li").forEach((li, i) => li.classList.toggle("is-past", now >= RULE_STOPS[i]));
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
      const go = document.querySelector(`[data-prompt-go="${i}"]`);
      if (go) {
        go.href = ASK_URL + "?q=" + encodeURIComponent(q);
        go.setAttribute("aria-label", `${t.promptGo}: ${q}`);
      }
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

    syncJoin();

    // Re-render FAQ, Full Rules, State Preview drawer & active status card
    renderFaq();
    renderFullRules();
    renderStateGroups();
    if (statePillLabel) {
      statePillLabel.textContent = (t.statePillLabels && t.statePillLabels[currentState]) || currentState;
    }
    syncCampaignChrome();
    renderReasonPicker();
    renderStatusCard();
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

  /* ---- Join: login, deposit, pay, done. One dialog. The pass stays where it is and only what is under it changes.
     Infini is another site: a sheet over the pay screen stands in for the redirect. ---- */
  const DLG = window.D0Dialog;
  const $ = (id) => document.getElementById(id);
  const joinModal = $("joinModal");
  const joinDialog = $("joinDialog");
  const joinView = $("joinView");
  const statusModal = $("statusModal");
  const panes = new Map(Array.from(joinModal.querySelectorAll("[data-pane]")).map((p) => [p.dataset.pane, p]));
  const PANES = ["login", "wallet", "pay", "done"];
  const STEP_AT = { login: 0, wallet: 1, pay: 2, done: 3 };
  // demo addresses: the wrong length on purpose, so no wallet will accept them
  const ADDR = { sol: "7xK9vN2rQ8pL5mT3wF6yH1cB4mPq", evm: "0x71C7dE90aB4f2c86E3b5D1f04A9e67" };

  const joinState = { loggedIn: false, deposited: false, token: "USDC", network: "Solana", pane: "login", phase: "idle" };
  const ORDER_PROGRESS_STATES = new Set([
    "deposit", "wallet-preparing", "deposit-not-found", "deposit-confirming", "deposit-invalid",
    "ready-to-pay", "pending-payment", "confirming-payment", "payment-still-confirming",
    "activating", "activated", "order-issue"
  ]);
  let lastOrderState = null;
  let pendingExternalReturn = null;
  let timers = [];
  const later = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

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
  const clearReturn = () => { consumeExternalReturn(); };

  function syncCountdowns() {
    document.querySelectorAll("[data-cd]").forEach((el) => {
      el.textContent = el.dataset.cd === "30m" ? fmtSec(cd30Sec) : sub24hOn ? fmtSec(cd72Sec) : T().countdown72Long;
    });
  }

  function setLive(at) {
    const L = T().dlg;
    const live = $("walLive");
    live.dataset.at = at;
    live.querySelector(".dlg-live-mark").innerHTML =
      at === "busy" ? '<i class="dlg-spin"></i>' : at === "done" ? '<svg class="dlg-i"><use href="#i-check"/></svg>' : "";
    $("walLiveText").textContent = (at === "busy" ? L.liveBusy : at === "done" ? L.liveDone : L.liveWait).replace("{token}", joinState.token);
  }

  // idle, confirm, activate, active: where the $1 is. It outlives the dialog, so closing it never loses a payment.
  function setPhase(phase) {
    const L = T().dlg;
    joinState.phase = phase;
    const waiting = phase === "confirm" || phase === "activate";
    $("payIdle").hidden = waiting;
    $("payWait").hidden = !waiting;
    $("cfTitle").textContent = phase === "activate" ? L.acTitle : L.cfTitle;
    $("cfLead").textContent = phase === "activate" ? L.acLead : L.cfLead;
  }

  function syncJoin() {
    const L = T().dlg;
    const fill = (s) => s.replace("{token}", joinState.token).replace("{net}", joinState.network);
    document.querySelectorAll("[data-dlg]").forEach((el) => { el.textContent = fill(L[el.dataset.dlg] || ""); });
    document.querySelectorAll("[data-dlg-aria]").forEach((el) => el.setAttribute("aria-label", L[el.dataset.dlgAria] || ""));
    $("joinHelpItems").innerHTML = L.helpItems.map((s) => `<li>${fill(s)}</li>`).join("");
    const coin = "#c-" + joinState.token.toLowerCase();
    $("walQrIcon").setAttribute("href", coin);
    $("payInIcon").setAttribute("href", coin);
    $("walToken").dataset.at = joinState.token === "USDT" ? "1" : "0";
    $("walToken").querySelectorAll("[data-token]").forEach((b) => {
      const on = b.dataset.token === joinState.token;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    $("walNetLabel").textContent = joinState.network;
    $("walNetIcon").setAttribute("href", "#c-" + joinState.network.toLowerCase());
    $("walNet").setAttribute("aria-label", `${L.netAria}, ${joinState.network}`);
    $("walNetMenu").querySelectorAll("[data-net]").forEach((o) => o.setAttribute("aria-selected", o.dataset.net === joinState.network ? "true" : "false"));
    const a = joinState.network === "Solana" ? ADDR.sol : ADDR.evm;
    $("walAddr").innerHTML = `<b>${a.slice(0, 5)}</b>${a.slice(5, -4)}<b>${a.slice(-4)}</b>`;
    setLive($("walLive").dataset.at);
    setPhase(joinState.phase);
    syncStep();
    syncCountdowns();
  }

  function syncStep() {
    const L = T().dlg, at = joinState.pane;
    $("joinStep").textContent = L.step[STEP_AT[at]];
    joinDialog.setAttribute("aria-label", { login: L.loginTitle, wallet: L.walTitle, pay: L.payTitle, done: L.okTitle }[at].replace("{token}", joinState.token));
    $("joinDemoText").textContent = L.demoText[sheetOpen() ? "infini" : at];
    const act = at === "wallet" ? L.demoIn : at === "done" ? L.demoAgain : "";
    $("joinDemoBtn").hidden = !act;
    $("joinDemoBtn").textContent = act.replace("{token}", joinState.token);
  }

  // the member pass itself, cloned from the hero
  function mountPass() {
    const slot = $("joinPass");
    const src = $("passCard");
    if (!slot || !src || slot.firstChild) return;
    const card = src.cloneNode(true);
    ["id", "role", "tabindex", "aria-pressed"].forEach((a) => card.removeAttribute(a));
    card.classList.remove("is-flipped", "is-hovered");
    card.querySelectorAll("[id]").forEach((el) => { if (!el.closest("svg")) el.removeAttribute("id"); });
    card.querySelectorAll("video").forEach((v) => v.remove());
    const fit = document.createElement("div");
    fit.className = "dlg-pass-fit";
    fit.append(card);
    slot.append(fit);
    window.__fxPass?.mount(card, "dialog");
  }

  // the canvas gets as many pixels as the pass takes on screen: a bigger one shrunk by the browser turns the grain to noise
  function fitPass() {
    const card = $("joinPass").querySelector(".pass-card");
    if (card) window.__fxPass?.fit(card, 324 * parseFloat(getComputedStyle(joinDialog).getPropertyValue("--s")));
  }

  // the dialog has its own plate: fetch it once the page has settled, so it is there on the first open
  window.addEventListener("load", () => setTimeout(() => window.__fxPass?.preload("dialog"), 2500));

  const sheetOpen = () => $("joinSheet").classList.contains("is-open");
  function setSheet(open) {
    $("joinSheet").classList.toggle("is-open", open);
    $("joinSheet").inert = !open;
    joinView.inert = open;
    if (open) joinDialog.focus({ preventScroll: true });
    syncStep();
  }

  function showPane(name) {
    const shown = joinState.pane;
    stopTimers();
    [$("joinLogin"), $("joinPay")].forEach((b) => b.classList.remove("is-loading"));
    $("joinDemoBtn").disabled = false;
    setNetMenu(false);
    if (name === "wallet") setLive("wait");
    const dir = PANES.indexOf(name) >= PANES.indexOf(shown) ? 1 : -1;
    const had = joinView.contains(document.activeElement);
    const change = () => {
      panes.forEach((p, key) => { p.hidden = key !== name; });
      joinDialog.dataset.at = name;
      fitPass();
      syncStep();
      if (name === "done") {
        // one frame later, once the dialog has its new height
        requestAnimationFrame(() => { if (joinState.pane === "done") window.D0PassReveal?.play({ slot: $("joinStage"), stack: joinModal.querySelector(".dlg-stack"), pane: panes.get("done") }); });
      }
      if (had) joinDialog.focus({ preventScroll: true });
    };
    window.D0PassReveal?.stop();
    joinState.pane = name;
    setSheet(false);
    if (name === "wallet") expectArrival(5000);
    if (DLG.isOpen(joinModal) && shown !== name) {
      let first = true;
      DLG.morph(joinView, change, { dir, swap: () => { const p = panes.get(first ? shown : name); first = false; return p; } });
    } else change();
    if (name === "done") later(800, () => DLG.mood(joinModal, "opportunity"));
  }

  function setNetMenu(open, focusBack) {
    const menu = $("walNetMenu"), btn = $("walNet");
    if (menu.hidden === !open) return;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) menu.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
    else if (focusBack) btn.focus({ preventScroll: true });
  }

  function openJoinModal(at) {
    if (at) joinState.phase = "idle";
    if (at === "pay" || at === "wallet") { joinState.loggedIn = true; joinState.deposited = at === "pay"; }
    const { loggedIn, deposited, phase } = joinState;
    mountPass();
    setHelp(false);
    showPane(at === "login" || !loggedIn ? "login" : phase === "active" ? "done" : deposited ? "pay" : "wallet");
    syncJoin();
    if (joinState.pane === "pay" && phase !== "idle") runConfirm(phase);
    DLG.open(joinModal, { onEscape: () => (sheetOpen() ? leaveInfini() : closeJoinModal()) });
  }

  function closeJoinModal() {
    stopTimers();
    DLG.close(joinModal);
  }

  function setHelp(open) {
    $("joinHelp").setAttribute("aria-expanded", open ? "true" : "false");
    $("joinHelpList").classList.toggle("is-open", open);
  }

  // Topbar right button: "立即参加", "我的进度" once there is an order, "登录" while sign-up is closed
  $("topCta")?.addEventListener("click", () => {
    if (currentState === "ended" || currentState === "sold-out") { openCheckOrder(); return; }
    if (lastOrderState && currentState === "intro" && !joinState.loggedIn) { applyState(lastOrderState); return; }
    if (currentState !== "intro") applyState("intro");
    openJoinModal(joinState.loggedIn ? undefined : "login");
  });

  document.querySelectorAll("[data-open-join]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (currentState === "not-started") {
        if (btn.id === "finaleCta") showToast(T().toastReminderSet);
        else openRulesModal();
        return;
      }
      if (currentState === "ended" || currentState === "sold-out") { openCheckOrder(); return; }
      if (lastOrderState && currentState === "intro" && !joinState.loggedIn) { applyState(lastOrderState); return; }
      if (currentState !== "intro") applyState("intro");
      openJoinModal();
    });
  });

  joinModal.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", closeJoinModal));

  const busy = (btn, ms, done) => {
    if (btn.classList.contains("is-loading")) return;
    btn.classList.add("is-loading");
    later(ms, () => { btn.classList.remove("is-loading"); done(); });
  };

  $("joinLogin").addEventListener("click", (e) => busy(e.currentTarget, 450, () => {
    joinState.loggedIn = true;
    showPane(joinState.deposited ? "pay" : "wallet");
    syncCampaignChrome();
  }));

  // Wallet: token, network, address, arrival
  $("joinHelp").addEventListener("click", (e) => setHelp(e.currentTarget.getAttribute("aria-expanded") !== "true"));
  $("walToken").addEventListener("click", (e) => {
    const b = e.target.closest("[data-token]");
    if (!b || $("walLive").dataset.at !== "wait") return;
    joinState.token = b.dataset.token;
    syncJoin();
  });
  $("walToken").addEventListener("keydown", (e) => {
    if (!/^Arrow/.test(e.key)) return;
    e.preventDefault();
    const other = $("walToken").querySelector('[aria-checked="false"]');
    other.click();
    other.focus();
  });
  $("walNet").addEventListener("click", () => { if ($("walLive").dataset.at === "wait") setNetMenu($("walNetMenu").hidden); });
  $("walNetMenu").addEventListener("click", (e) => {
    const o = e.target.closest("[data-net]");
    if (!o) return;
    joinState.network = o.dataset.net;
    setNetMenu(false, true);
    syncJoin();
  });
  $("walNetMenu").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const list = Array.from(e.currentTarget.children);
    list[(list.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length].focus();
  });
  $("walNetMenu").addEventListener("dlg:dismiss", () => setNetMenu(false, true));
  document.addEventListener("click", (e) => { if (!e.target.closest?.(".dlg-net")) setNetMenu(false); });

  function flashCopied(btn, text) {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => {});
    const label = btn.querySelector("span"), use = btn.querySelector("use");
    const L = T().dlg;
    if (!btn._label) btn._label = label.textContent;
    clearTimeout(btn._t);
    label.textContent = L.copied;
    use?.setAttribute("href", "#i-check");
    btn.classList.add("is-ok");
    btn._t = setTimeout(() => {
      label.textContent = btn._label;
      btn._label = null;
      use?.setAttribute("href", "#i-copy");
      btn.classList.remove("is-ok");
    }, 1600);
  }
  $("walCopy").addEventListener("click", (e) => {
    flashCopied(e.currentTarget, joinState.network === "Solana" ? ADDR.sol : ADDR.evm);
    markExternalReturn("wallet");
  });

  // the live page hears this from the chain. Here the transfer plays by itself, soon after the address is copied
  // or once the person has had time to look around, so nobody waits for money that was never sent.
  let autoArrive = 0;
  function expectArrival(ms) {
    clearTimeout(autoArrive);
    if (joinState.pane === "wallet" && $("walLive").dataset.at === "wait") autoArrive = later(ms, arrive);
  }
  panes.get("wallet").addEventListener("click", (e) => expectArrival(e.target.closest("#walCopy") ? 2000 : 7000));
  function arrive() {
    if ($("walLive").dataset.at !== "wait") return;
    $("joinDemoBtn").disabled = true;
    setNetMenu(false);
    setLive("busy");
    later(1000, () => {
      joinState.deposited = true;
      clearReturn();
      setLive("done");
      DLG.mood(joinModal, "admiring");
      later(900, () => showPane("pay"));
    });
  }
  $("joinDemoBtn").addEventListener("click", () => {
    if (joinState.pane === "wallet") { arrive(); return; }
    Object.assign(joinState, { loggedIn: false, deposited: false });
    setPhase("idle");
    showPane("login");
    syncCampaignChrome();
  });

  // Infini: hand off, come back, confirm and activate on the same screen
  $("joinPay").addEventListener("click", (e) => busy(e.currentTarget, 450, () => { markExternalReturn("infini"); setSheet(true); }));
  function leaveInfini() { clearReturn(); setSheet(false); }
  $("infBack").addEventListener("click", leaveInfini);
  $("infPaid").addEventListener("click", () => startConfirm());

  function startConfirm() {
    clearReturn();
    setPhase("confirm");
    showPane("pay");
    runConfirm("confirm");
  }
  function runConfirm(from) {
    const activate = () => {
      DLG.morph(joinView, () => setPhase("activate"));
      later(1300, () => { setPhase("active"); showPane("done"); syncCampaignChrome(); });
    };
    if (from === "activate") activate(); else later(2000, activate);
  }

  $("joinStart").addEventListener("click", () => showToast(T().dlg.okToast));

  /* ---- Reopen the order when the person comes back from the wallet or Infini ---- */
  function handleExternalReturn(forcedSource) {
    const src = forcedSource || consumeExternalReturn();
    if (!src) return;
    if (currentState === "not-started" || currentState === "ended" || currentState === "sold-out") return;
    joinState.loggedIn = true;
    if (src === "infini") {
      joinState.deposited = true;
      openJoinModal("pay");
      startConfirm();
    } else openJoinModal();
    syncCampaignChrome();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && pendingExternalReturn && joinModal.hidden) handleExternalReturn();
  });
  window.addEventListener("focus", () => { if (pendingExternalReturn && joinModal.hidden) handleExternalReturn(); });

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

  /* ---- Full Rules ---- */
  // more to read below: the last lines fade out instead of being cut by the buttons
  const syncRulesEdge = () => fullRulesEl.classList.toggle("has-more", fullRulesEl.scrollHeight - fullRulesEl.scrollTop - fullRulesEl.clientHeight > 4);
  fullRulesEl.addEventListener("scroll", syncRulesEdge, { passive: true });
  window.addEventListener("resize", syncRulesEdge, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(syncRulesEdge).observe(fullRulesEl);
  // an answer opened at the bottom edge is brought into view
  fullRulesEl.addEventListener("toggle", (e) => {
    syncRulesEdge();
    if (!e.target.open || rulesModal.hidden) return;
    // the list can only scroll as far as the answer has grown, so this waits for it
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      const past = e.target.getBoundingClientRect().bottom + 24 - fullRulesEl.getBoundingClientRect().bottom;
      if (e.target.open && past > 0) fullRulesEl.scrollBy({ top: past, behavior: still ? "auto" : "smooth" });
      syncRulesEdge();
    }, still ? 0 : 270);
  }, true);

  // `group` is the part the person asked about: it is scrolled into view and lit once
  function openRulesModal(group) {
    syncRulesClock();
    fullRulesEl.querySelectorAll("details").forEach((d) => { d.open = d.dataset.rulesGroup === group; });
    DLG.open(rulesModal);
    fullRulesEl.scrollTop = 0;
    const target = group && fullRulesEl.querySelector(`[data-rules-group="${group}"]`);
    fullRulesEl.querySelectorAll(".is-lit").forEach((el) => el.classList.remove("is-lit"));
    if (target) {
      fullRulesEl.scrollTop = target.offsetTop - fullRulesEl.offsetTop - 20;
      target.classList.add("is-lit");
    }
    syncRulesEdge();
  }
  const closeRulesModal = () => DLG.close(rulesModal);

  document.querySelectorAll("[data-open-rules]").forEach((btn) => btn.addEventListener("click", () => openRulesModal(btn.dataset.openRules)));
  rulesModal.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", closeRulesModal));
  $("goRules").addEventListener("click", () => {
    closeRulesModal();
    if (currentState !== "intro") applyState("intro");
    openJoinModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (langMenu && !langMenu.hidden) toggleLangMenu(false);
    if (stateDrawer && !stateDrawer.hidden) toggleStateDrawer(false);
  });

  /* ---- Check Order (PRD Lookup Flow) ---- */
  function openCheckOrder() {
    applyState("lookup");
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
    const goRulesBtn = document.getElementById("goRules");

    const isCampaignClosed = currentState === "not-started" || currentState === "ended" || currentState === "sold-out";
    const userHasOrder = hasUserProgress() && !isCampaignClosed;
    document.body.dataset.campaignState = currentState;

    if (topCta) {
      const topSpan = topCta.querySelector("span") || topCta;
      topSpan.textContent = userHasOrder
        ? (t.topMyProgress || "我的进度")
        : isCampaignClosed ? (t.topSignIn || "登录") : (t.joinNow || "立即参加");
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

  function currentReason() {
    const meta = STATUS_META[currentState] || {};
    const reasons = T().dlg.status[currentState]?.reasons;
    if (!meta.reasonKind || !reasons) return null;
    const id = reasons[reasonSelection[meta.reasonKind]] ? reasonSelection[meta.reasonKind] : Object.keys(reasons)[0];
    reasonSelection[meta.reasonKind] = id;
    return { id, ...reasons[id] };
  }

  // States before the offer opens and after it ends live in the hero itself (v89b.js), not in a dialog
  const LIFECYCLE = new Set(["not-started", "ended", "sold-out"]);

  // The pet's face for each problem, by reason or by state. Anything not listed keeps the calm pet beside the card.
  const MOODS = {
    "login-incomplete": "canceled", "no-order": "dazed",
    "registered-early": "no-trade", "expired-72h": "dazed", "already-purchased": "admiring", "active-pro": "admiring",
    "active-trial": "admiring", "past-paid-or-trial": "no-trade", "account-restricted": "blocked",
    "deposit-not-found": "thinking",
    "under-amount": "startled", "internal-transfer": "no-trade", "wrong-token": "dazed", "late-deposit": "canceled",
    "payment-still-confirming": "waiting-external",
    underpaid: "startled", "paid-after-expiry": "error", "activation-failed": "error", "became-pro": "admiring",
    "service-unavailable": "reconnecting"
  };

  function renderStatusCard() {
    const copy = T().dlg.status[currentState];
    if (!copy || LIFECYCLE.has(currentState)) return;
    const L = T().dlg;
    const meta = STATUS_META[currentState] || {};
    const reason = currentReason();
    const title = reason?.title || copy.title;
    const row = (k, v) => `<div class="dlg-row"><dt>${k}</dt><dd>${v}</dd></div>`;
    const alert = (a, tone) => `<div class="dlg-alert" data-tone="${tone}"><svg class="dlg-i" aria-hidden="true"><use href="#i-info"/></svg><div><strong>${a[0]}</strong>${a[1]}</div></div>`;

    const alerts =
      (meta.allowSignupClosed && signupClosedOn ? alert(L.signupClosed, "accent") : "") +
      (meta.allowLowStock && lowStockOn ? alert(L.lowStock, "warm") : "");

    const rows = (reason?.rows || []).map(([k, v]) => row(k, v));
    if (meta.countdown === "72h" && reason?.id !== "late-deposit") rows.push(row(L.left, '<span data-cd="72h"></span>'));
    if (meta.countdown === "30m") rows.push(row(L.infLeft, '<span data-cd="30m"></span>'));
    if (meta.orderNo) rows.push(row(L.orderNo, `<span>${meta.orderNo}</span><button type="button" class="dlg-mini" data-copy-order="${meta.orderNo}"><span>${L.copy}</span></button>`));
    const head = meta.orderNo ? `<div class="dlg-box-head"><span>${L.product}</span><strong>$1.00</strong></div>` : "";
    const box = rows.length ? `<div class="dlg-box">${head}<dl class="dlg-rows">${rows.join("")}</dl></div>` : "";

    const acts = (meta.actions || []).map((a, i) => ({
      primary: a.primary,
      action: (i === 0 && reason && REASON_ACTION[reason.id]) || a.action || "",
      label: (i === 0 && reason?.act) || copy.act[i] || "",
      fb: (i === 0 && reason?.fb) || copy.fb || ""
    }));
    if (acts.length === 1) acts.push({ primary: false, action: "goto:intro", label: L.back, fb: "" });
    const foot = acts.sort((a, b) => a.primary - b.primary).map((a) =>
      `<button type="button" class="dlg-btn${a.primary ? " is-main" : ""}" data-st-action="${a.action}" data-st-fb="${a.fb}"><span>${a.label}</span><span class="dlg-busy" aria-hidden="true"><i class="dlg-spin"></i></span></button>`).join("");

    statusCard.setAttribute("aria-label", title);
    statusCard.innerHTML = `
      <header class="dlg-head">
        <span class="dlg-tags"><span class="dlg-tag" data-tone="${meta.tone || "neutral"}">${copy.tag}</span>${meta.allowLowStock && lowStockOn ? `<span class="dlg-tag" data-tone="warm">${L.low}</span>` : ""}</span>
        <button type="button" class="dlg-x" id="statusBackBtn" aria-label="${L.close}"><svg class="dlg-i" aria-hidden="true"><use href="#i-x"/></svg></button>
      </header>
      <div class="dlg-view"><div class="dlg-pane">
        <div class="dlg-body"><h2 class="dlg-title">${title}</h2><p class="dlg-lead">${reason?.desc || copy.desc}</p>${alerts}${box}</div>
        <footer class="dlg-foot">${foot}</footer>
      </div></div>`;
    syncCountdowns();
    const problem = MOODS[reason?.id] ? reason.id : currentState;
    DLG.sticker(statusModal, MOODS[problem], L.quips[problem]);

    $("statusBackBtn").addEventListener("click", () => applyState("intro"));
    statusCard.querySelectorAll("[data-copy-order]").forEach((b) => b.addEventListener("click", () => flashCopied(b, b.dataset.copyOrder)));
    statusCard.querySelectorAll("[data-st-action]").forEach((b) => b.addEventListener("click", () => runStatusAction(b, meta)));
  }

  const REASON_ACTION = {
    "already-purchased": "goto:activated",
    "account-restricted": "say",
    "late-deposit": "open-rules"
  };

  function runStatusAction(btn, meta) {
    const act = btn.dataset.stAction;
    const fb = btn.dataset.stFb;
    if (btn.classList.contains("is-loading")) return;
    const from = currentState;
    // these ask the server again, so they take a moment
    const wait = (done) => {
      btn.classList.add("is-loading");
      setTimeout(() => { btn.classList.remove("is-loading"); if (currentState === from) done(); }, 900);
    };
    if (act === "open-join") { applyState("intro"); openJoinModal("wallet"); }
    else if (act === "open-join-pay") { applyState("intro"); openJoinModal("pay"); }
    else if (act === "open-rules") openRulesModal(currentState === "ineligible" ? "who" : currentState === "deposit-invalid" ? "time" : "");
    else if (act === "goto:intro" || act === "goto:lookup" || act === "goto:activated" && !meta.orderNo) applyState(act.slice(5));
    else if (act === "lookup-signin") wait(() => applyState("ready-to-pay"));
    else if (act.startsWith("goto:")) wait(() => applyState(act.slice(5)));
    else if (act === "support-order") {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(meta.orderNo).catch(() => {});
      showToast(fb);
    } else if (act === "say" || currentState === "activated") showToast(fb);
    else wait(() => showToast(fb));
  }

  function renderReasonPicker() {
    const host = $("stateReasons");
    const meta = STATUS_META[currentState] || {};
    const reasons = meta.reasonKind && T().statusDefs[currentState]?.reasons;
    if (!host) return;
    host.hidden = !reasons;
    if (!reasons) return;
    const at = currentReason()?.id;
    host.innerHTML = `<div class="state-group-title">${T().dlg.variant}</div><div class="state-group-grid">${reasons.map((r) =>
      `<button type="button" class="state-chip${r.id === at ? " is-active" : ""}" data-reason-id="${r.id}">${r.label}</button>`).join("")}</div>`;
    host.querySelectorAll("[data-reason-id]").forEach((b) => b.addEventListener("click", () => {
      reasonSelection[meta.reasonKind] = b.dataset.reasonId;
      syncUrlState();
      renderReasonPicker();
      renderStatusCard();
    }));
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
    if (heroIntroView) heroIntroView.hidden = false;
    const inDialog = !isIntro && !LIFECYCLE.has(currentState);
    if (!isIntro && DLG.isOpen(joinModal)) closeJoinModal();
    if (howSection) howSection.hidden = LIFECYCLE.has(currentState);

    const t = T();
    if (statePillLabel) {
      statePillLabel.textContent = (t.statePillLabels && t.statePillLabels[currentState]) || currentState;
    }

    syncCampaignChrome();
    renderStateGroups();
    renderReasonPicker();
    if (inDialog) {
      const wasOpen = DLG.isOpen(statusModal);
      const paint = () => {
        renderStatusCard();
        DLG.open(statusModal, { onEscape: () => applyState("intro") });
      };
      if (wasOpen) DLG.morph(statusCard, paint);
      else paint();
      if (currentState === "activated") setTimeout(() => DLG.mood(statusModal, "opportunity"), 700);
    } else if (DLG.isOpen(statusModal)) DLG.close(statusModal);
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
    syncCountdowns();
  }, 1000);

  /* ---- Topbar Background Music Toggle (Web Audio API) ---- */
  const soundToggle = document.getElementById("soundToggle");

  function syncSoundUi() {
    if (!soundToggle) return;
    const playing = !!(window.__v86Audio && window.__v86Audio.isPlaying());
    const t = T();
    soundToggle.classList.toggle("is-playing", playing);
    soundToggle.setAttribute("aria-pressed", playing ? "true" : "false");
    const lbl = playing ? (t.soundAriaOn || t.soundAria || "Turn music off") : (t.soundAriaOff || t.soundAria || "Turn music on");
    soundToggle.setAttribute("aria-label", lbl);
    soundToggle.setAttribute("title", lbl);
    if (playing && !barsRaf) barsRaf = requestAnimationFrame(drawBars);
  }

  // the bars follow what is actually playing
  const bars = soundToggle ? Array.from(soundToggle.querySelectorAll(".music-bars i")) : [];
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let barsRaf = 0;
  function drawBars() {
    barsRaf = 0;
    const audio = window.__v86Audio;
    if (!audio || !audio.isPlaying()) return;
    const lv = still.matches ? [0.4, 0.8, 0.6, 0.45] : audio.levels();
    bars.forEach((b, i) => b.style.setProperty("--lv", (0.18 + 0.82 * lv[i] ** 1.6).toFixed(3)));
    if (!still.matches) barsRaf = requestAnimationFrame(drawBars);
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
    let rewind = 0;
    const showIdle = () => {
      playingExpr = false;
      clearTimeout(rewind);
      expr.classList.remove("is-active");
      idle.classList.add("is-active");
      expr.pause();
      if (!reduceMQ.matches) safePlay(idle);
    };
    idle.querySelector("source")?.addEventListener("error", () => wrap.classList.add("pet-video-failed"));
    idle.addEventListener("error", () => wrap.classList.add("pet-video-failed"));
    // Safari drops the alpha channel of VP9, so the pet would sit on a black square: use the still picture there
    if (/^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent)) wrap.classList.add("pet-video-failed");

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
        // every expression ends on the first idle frame, so have that frame ready under it
        rewind = setTimeout(() => { idle.pause(); idle.currentTime = 0; }, 400);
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
      expr.src = "./assets/pet/" + id + ".webm?v=122";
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
