/* ==========================================================================
   v80 — THE $1 D0 PASS · Complete Interaction & State Machine
   Reconciled with offer.html + PRODUCT-6134 (2026-12-18)
   ========================================================================== */
(function () {
  "use strict";

  const PET_ASSETS = {
    responding: "./assets/pet-responding.webp?v=80",
    admiring: "./assets/pet-admiring.webp?v=80",
    mischievous: "./assets/pet-mischievous.webp?v=80"
  };

  // Full rules reconciled with PRODUCT-6134:
  // - NO "已有 D0 会员顺延 30 天"
  // - NO "同一转出地址只能为一个账号满足条件"
  // - NO remaining quota numbers (only static "即将售罄" at >=80%)
  const FULL_RULES = [
    ["参加资格", "仅限北京时间 2027/1/8 00:00 至 1/22 00:00 期间注册的新用户，每个账号限购一次。持有 Pro、曾付费订阅或用过 7 天试用的账号不能参加。"],
    ["有效入金", "须从外部钱包或交易所转入本人 Donut 钱包，单笔实际到账至少 5 USDC 或 5 USDT，多笔金额不合并。Donut 账号之间的站内互转不计入。转账可能产生网络费。"],
    ["资金归属", "转入的 ≥5 USDC / USDT 始终留在你自己的 Donut 钱包中，不会扣除，可随时转出。1 美元会员费需在 Infini 另行支付。"],
    ["名额与售罄", "活动名额有限，入金后仍可能因名额已满而售罄；售罄时转入资金仍在你的钱包里，不扣会员费。名额接近上限时仅提示「即将售罄」。"],
    ["72 小时下单窗口", "注册后 72 小时内完成入金并下单，最晚截止至北京时间 2027/1/25 00:00。报名截止不截断已注册用户的个人 72 小时窗口。"],
    ["付款、开通与到期", "在 Infini 用加密货币一次性另付 1 美元，付款确认后开通 30 天正式 D0 会员。到期不自动续费，购买后不能再领取 7 天试用。"]
  ];

  const INVALID_REASONS = {
    "under-amount": {
      label: "单笔金额不够",
      title: "单笔到账金额未达 5U",
      desc: "最近一笔实际到账 4.80 USDC，未达到单笔 ≥5 USDC 或 5 USDT 门槛（网络费另算）。原有资金仍在你的钱包内，可重新单笔转入达标金额。",
      ledger: [
        ["最近一笔实到", "4.80 USDC"],
        ["活动要求", "外部单笔实到 ≥5 USDC / USDT"],
        ["资金状态", "留在本人钱包 · 可随时转出", "is-mint"]
      ]
    },
    "split-transfer": {
      label: "多笔不合并",
      title: "还差一笔合格的入金",
      desc: "2 USDC 和 3 USDC 分别到账，多笔金额不合并计算。原有余额仍在你的钱包里，请单笔转入 ≥5 USDC 或 5 USDT。",
      ledger: [
        ["已到账记录", "2 USDC + 3 USDC（不合并）"],
        ["活动要求", "外部单笔实到 ≥5 USDC / USDT"],
        ["资金状态", "留在本人钱包 · 可随时转出", "is-mint"]
      ]
    },
    "internal-transfer": {
      label: "站内互转",
      title: "这笔转账不计入活动",
      desc: "Donut 账号之间的站内互转不作为新资金流入。请从外部钱包或交易所单笔转入至少 5 USDC 或 5 USDT。",
      ledger: [
        ["转账来源", "Donut 站内互转（不计入）"],
        ["有效来源", "外部钱包或交易所转入"],
        ["资金状态", "留在本人钱包 · 可随时转出", "is-mint"]
      ]
    },
    "late-deposit": {
      label: "截止后到账",
      title: "入金已到账，下单时间已过",
      desc: "这笔入金在北京时间 2027/1/25 00:03 到账，已超过你的下单截止时间。入金仍在你的钱包里，未扣会员费。",
      ledger: [
        ["到账时间", "2027/1/25 00:03 北京时间"],
        ["下单截止", "2027/1/25 00:00 北京时间"],
        ["资金状态", "留在本人钱包 · 未扣会员费", "is-mint"]
      ],
      ctaLabel: "查看钱包",
      ctaAct: "walletInfo",
      hideCheck: true
    }
  };

  const ISSUE_REASONS = {
    "underpaid": {
      label: "付款金额不足",
      title: "订单需处理 · 付款金额不足",
      desc: "该订单实际收款金额低于 $1.00，系统无法自动开通会员。请勿重新付款，直接凭下方订单编号联系支持处理。",
      detail: "实付 $0.85 / 应付 $1.00"
    },
    "paid-after-expiry": {
      label: "过期后才付款",
      title: "订单需处理 · 过期后到账",
      desc: "这笔付款在订单 30 分钟有效期结束后才链上确认，无法自动开通。请勿重新付款，凭订单编号联系支持核对。",
      detail: "订单过期后确认收款"
    },
    "activation-failed": {
      label: "已付清但开通失败",
      title: "订单需处理 · 权益发放异常",
      desc: "已收到你的 $1.00 付款，但自动开通 D0 会员时发生异常。请勿重新付款，凭订单编号联系支持为你补发或退款。",
      detail: "已收款 $1.00 · 待人工核对"
    },
    "became-pro": {
      label: "付款期间变 Pro",
      title: "订单需处理 · 账号已是 Pro",
      desc: "付款确认期间检测到当前账号已开通 Pro 会员，活动权益无法重复发放。请勿重新付款，凭订单编号联系支持处理。",
      detail: "已收款 $1.00 · 与 Pro 冲突"
    }
  };

  const INELIGIBLE_REASONS = {
    "registered-early": {
      label: "注册太早",
      title: "你的账号注册得太早",
      desc: "本活动仅限北京时间 2027 年 1 月 8 日 00:00 至 1 月 22 日 00:00 期间注册的新用户。无需为活动入金。",
      ctaLabel: "查看正价套餐",
      ctaAct: "plans"
    },
    "window-expired": {
      label: "超过 72 小时",
      title: "你的下单时间已过",
      desc: "注册后 72 小时内未完成入金并下单。活动仍在进行，但当前账号已超过个人下单期限，不能再参加。",
      ctaLabel: "查看正价套餐",
      ctaAct: "plans"
    },
    "has-pro": {
      label: "已有 Pro",
      title: "当前 Pro 不参加本次活动",
      desc: "你当前的 Pro 会员权益不受任何影响，无需为本次活动入金。",
      ctaLabel: "管理当前套餐",
      ctaAct: "plans"
    },
    "had-paid-or-trial": {
      label: "曾付费或试用",
      title: "你的账号已有付费或试用记录",
      desc: "曾付费订阅或使用过 7 天试用的账号不参加本次新用户活动。",
      ctaLabel: "查看正价套餐",
      ctaAct: "plans"
    },
    "in-trial": {
      label: "正在 7 天试用",
      title: "你的账号正在试用 D0",
      desc: "当前 7 天试用不能与新用户 $1 活动叠加，你的原试用期与后续安排不受影响。",
      ctaLabel: "查看当前套餐",
      ctaAct: "plans"
    },
    "already-bought": {
      label: "已买过本次活动",
      title: "你的账号已购买过活动会员",
      desc: "每个账号仅限购买一次本次活动。原订单与已开通权益仍可随时登录查询。",
      ctaLabel: "登录查单",
      ctaAct: "lookup"
    },
    "restricted": {
      label: "账号受限",
      title: "当前账号暂时无法参加",
      desc: "请联系支持团队核对账号状态，暂时无需为活动入金。",
      ctaLabel: "联系支持",
      ctaAct: "help"
    }
  };

  const DRAWER_GROUPS = [
    {
      title: "01 · 活动页与查单",
      items: [
        { id: "intro", label: "未登录首页" },
        { id: "signin", label: "登录确认资格" },
        { id: "lookup", label: "登录查单" },
        { id: "no-order", label: "暂无活动订单" },
        { id: "auth-error", label: "登录未完成" }
      ]
    },
    {
      title: "02 · 入金阶段",
      items: [
        { id: "deposit", label: "去入金" },
        { id: "deposit-boundary", label: "报名已截止仍可参加" },
        { id: "deposit-last24", label: "最后 24 小时" },
        { id: "deposit-nearing", label: "去入金 · 即将售罄" },
        { id: "wallet-preparing", label: "钱包准备中" },
        { id: "deposit-not-found", label: "还没查到入金" },
        { id: "deposit-confirming", label: "到账确认中" },
        { id: "deposit-invalid", label: "这笔不算（4 种原因）" }
      ]
    },
    {
      title: "03 · 下单与待付",
      items: [
        { id: "ready-to-pay", label: "可以下单" },
        { id: "ready-to-pay-nearing", label: "可以下单 · 即将售罄" },
        { id: "pending-payment", label: "待付款（30 分钟）" }
      ]
    },
    {
      title: "04 · 确认与开通",
      items: [
        { id: "confirming-payment", label: "正在确认付款" },
        { id: "payment-still-confirming", label: "付款还在确认（超时）" },
        { id: "activating", label: "开通中" },
        { id: "activated", label: "D0 已开通" }
      ]
    },
    {
      title: "05 · 异常与不可参加",
      items: [
        { id: "order-issue", label: "订单需处理（4 种原因）" },
        { id: "sold-out", label: "已售罄" },
        { id: "before", label: "活动未开始" },
        { id: "ended", label: "活动已结束" },
        { id: "ineligible", label: "不能参加（7 种原因）" }
      ]
    }
  ];

  const state = {
    view: "intro",
    lookupOrigin: "intro",
    invalidReason: "under-amount",
    issueReason: "underpaid",
    ineligibleReason: "registered-early",
    coin: "USDC",
    orderNo: "D0-EX-017",
    startedAt: Date.now(),
    autoTimer: null
  };

  const landingView = document.getElementById("landingView");
  const consoleView = document.getElementById("consoleView");
  const consoleCard = document.getElementById("consoleCard");
  const topNav = document.getElementById("topNav");
  const topLookupBtn = document.getElementById("topLookupBtn");
  const topJoinBtn = document.getElementById("topJoinBtn");
  const topBackBtn = document.getElementById("topBackBtn");
  const modalBackdrop = document.getElementById("modalBackdrop");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");
  const modalClose = document.getElementById("modalClose");
  const previewTrigger = document.getElementById("previewTrigger");
  const previewCurrentLabel = document.getElementById("previewCurrentLabel");
  const previewDrawer = document.getElementById("previewDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const drawerBody = document.getElementById("drawerBody");
  const drawerClose = document.getElementById("drawerClose");
  const drawerReset = document.getElementById("drawerReset");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("is-hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.add("is-hidden");
    }, 2200);
  }

  function copyText(text, btn) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    }
    if (btn) {
      const orig = btn.textContent;
      btn.textContent = "已复制";
      btn.classList.add("is-copied");
      setTimeout(function () {
        btn.textContent = orig;
        btn.classList.remove("is-copied");
      }, 1500);
    }
    showToast("已复制到剪贴板");
  }

  function formatCountdown(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const pad = function (n) { return String(n).padStart(2, "0"); };
    if (h > 0) return pad(h) + ":" + pad(m) + ":" + pad(sec);
    return pad(m) + ":" + pad(sec);
  }

  function getLabelForView(viewId) {
    for (let i = 0; i < DRAWER_GROUPS.length; i++) {
      const found = DRAWER_GROUPS[i].items.find(function (it) { return it.id === viewId; });
      if (found) return found.label;
    }
    return viewId;
  }

  function clearAutoTimer() {
    if (state.autoTimer) {
      clearTimeout(state.autoTimer);
      state.autoTimer = null;
    }
  }

  function setView(viewId, opts) {
    opts = opts || {};
    clearAutoTimer();
    if (opts.reason) {
      if (viewId === "deposit-invalid" && INVALID_REASONS[opts.reason]) state.invalidReason = opts.reason;
      if (viewId === "order-issue" && ISSUE_REASONS[opts.reason]) state.issueReason = opts.reason;
      if (viewId === "ineligible" && INELIGIBLE_REASONS[opts.reason]) state.ineligibleReason = opts.reason;
    }
    if (viewId === "lookup") {
      state.lookupOrigin = opts.from || state.view;
    }
    state.view = viewId;
    state.startedAt = Date.now();
    render();
    closeDrawer();
    window.scrollTo(0, 0);
  }

  function renderSteps(stepIndex, allDone) {
    const steps = ["01 钱包入金", "02 支付 $1", "03 开通会员"];
    return '<ol class="console-steps" aria-label="开通进度">' +
      steps.map(function (label, idx) {
        const cls = allDone || idx < stepIndex ? "is-done" : idx === stepIndex ? "is-now" : "";
        return '<li class="console-step ' + cls + '"><span class="console-step-bar"></span><span class="console-step-label">' + label + '</span></li>';
      }).join("") +
      '</ol>';
  }

  function renderLedger(rows) {
    if (!rows || !rows.length) return "";
    return '<div class="console-ledger">' +
      rows.map(function (row) {
        const k = row[0], v = row[1], cls = row[2] || "", copyVal = row[3] || "";
        return '<div class="ledger-row"><span class="ledger-k">' + k + '</span><span class="ledger-v ' + cls + '"><span>' + v + '</span>' +
          (copyVal ? '<button type="button" class="btn-copy" data-copy="' + copyVal + '">复制</button>' : '') +
          '</span></div>';
      }).join("") +
      '</div>';
  }

  function renderReasonChips(map, activeKey, type) {
    return '<div class="reason-bar" role="tablist" aria-label="切换具体原因">' +
      Object.keys(map).map(function (k) {
        const item = map[k];
        return '<button type="button" class="reason-chip ' + (k === activeKey ? "is-active" : "") + '" data-reason-type="' + type + '" data-reason-key="' + k + '">' + item.label + '</button>';
      }).join("") +
      '</div>';
  }

  function buildConsoleHtml() {
    const v = state.view;
    let tone = "default";
    let mood = "responding";
    let kicker = "THE $1 D0 PASS";
    let quotaPill = "";
    let statusPill = "";
    let stepsHtml = "";
    let title = "";
    let desc = "";
    let reasonBar = "";
    let ledgerHtml = "";
    let dueHtml = "";
    let primaryBtn = "";
    let secondaryHtml = "";
    let subFooterLeft = "";
    const subFooterRight = '<button type="button" class="btn-link" data-act="public">返回活动介绍</button>';

    const elapsed = Math.floor((Date.now() - state.startedAt) / 1000);

    if (v === "signin") {
      kicker = "STEP 00 · ACCOUNT CHECK";
      title = "登录后确认参加资格";
      desc = "仅限北京时间 2027/1/8 – 1/22 注册的新用户。请先登录确认资格与个人 72 小时下单截止时间，登录不会扣款。";
      primaryBtn = '<button type="button" class="btn-google" data-act="auth-signin-ok"><span>使用 Google 继续（模拟新用户登录）</span></button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="goto-auth-error">模拟登录未完成</button>';
      subFooterLeft = '<span>登录仅核验资格，不触发扣款</span>';
    } else if (v === "lookup") {
      kicker = "ORDER LOOKUP · 登录查单";
      title = "登录查看活动订单";
      desc = "请使用购买时的同一 Donut 账号登录，以恢复原订单状态、付款倒计时或已开通会员权益。";
      primaryBtn = '<button type="button" class="btn-google" data-act="auth-lookup-ok"><span>使用 Google 继续（恢复原订单）</span></button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="goto-no-order">模拟无订单账号</button>';
      subFooterLeft = '<span>其他账号无法查看该订单</span>';
    } else if (v === "no-order") {
      tone = "warn";
      mood = "mischievous";
      kicker = "ORDER LOOKUP · 查单结果";
      statusPill = '<span class="status-pill is-warn">暂无订单</span>';
      title = "当前账号暂无活动订单";
      desc = "请确认是否使用了购买时的账号。如果你符合新用户参加条件，也可以返回活动页立即参加。";
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="public">返回活动页</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="lookup">换个账号查单</button>';
    } else if (v === "auth-error") {
      tone = "warn";
      mood = "mischievous";
      kicker = "ACCOUNT CHECK · 登录异常";
      statusPill = '<span class="status-pill is-warn">未完成</span>';
      title = "登录未完成";
      desc = "未能确认你的账号身份，未创建任何订单。你可以重新登录，或返回活动页继续查看规则。";
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="signin">重新登录</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="public">返回活动页</button>';
    } else if (v === "deposit" || v === "deposit-boundary" || v === "deposit-last24" || v === "deposit-nearing") {
      tone = v === "deposit-last24" ? "warn" : "default";
      mood = v === "deposit-last24" ? "mischievous" : "responding";
      stepsHtml = renderSteps(0);
      if (v === "deposit-nearing") quotaPill = '<span class="quota-pill">即将售罄</span>';
      if (v === "deposit-boundary") {
        statusPill = '<span class="status-pill">72h 窗口保留</span>';
        title = "报名已截止，你仍可参加";
        desc = "你在北京时间 2027 年 1 月 21 日 23:30 注册，仍可在个人 72 小时截止时间前完成入金并下单。转入资金留在本人钱包，不会扣除。";
      } else if (v === "deposit-last24") {
        statusPill = '<span class="status-pill is-warn">最后 24 小时</span>';
        title = "最后 24 小时，请预留转账时间";
        desc = "链上到账需要确认时间，建议尽快从外部钱包或交易所单笔转入 ≥5 USDC 或 5 USDT。入金留在你的 Donut 钱包里，不会自动扣款。";
      } else {
        title = "向自己的钱包入金";
        desc = "从外部钱包或交易所单笔转入至少 5 USDC 或 5 USDT 到你自己的 Donut 钱包。资金不会扣除，可随时转出。";
      }
      ledgerHtml = renderLedger([
        ["外部转入，单笔实际到账", "≥ 5 USDC 或 5 USDT", "is-mint"],
        ["资金归属", "留在本人 Donut 钱包 · 随时转出"],
        ["达标后另付会员费", "$1.00（Infini 加密货币）", "is-gold"]
      ]);
      const baseSec = v === "deposit-last24" ? 21 * 3600 + 18 * 60 + 42 : 71 * 3600 + 42 * 60 + 15;
      const dueStr = v === "deposit-boundary" ? "2027/1/24 23:30 北京时间截止" : "2027/1/12 16:30 北京时间截止";
      dueHtml = '<div class="console-due ' + (v === "deposit-last24" ? "is-urgent" : "") + '"><span>下单还剩 <strong data-tick="' + baseSec + '">' + formatCountdown(baseSec - elapsed) + '</strong></span><span>' + dueStr + '</span></div>';
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="open-deposit">去 Donut 钱包入金 →</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="check-deposit">我已入金，立即查询</button>';
      subFooterLeft = '<button type="button" class="btn-link" data-act="transferTerms">哪些转账算入金？</button>';
    } else if (v === "wallet-preparing") {
      tone = "violet";
      stepsHtml = renderSteps(0);
      statusPill = '<span class="status-pill">准备中</span>';
      title = "钱包正在准备中";
      desc = "正在为你的新账号初始化 Donut 钱包地址。请等钱包准备好后再发起转账，无需提前购买订阅。";
      ledgerHtml = renderLedger([
        ["钱包状态", "正在创建专属入金地址"],
        ["后续步骤", "就绪后自动刷新名额与剩余时间"]
      ]);
      dueHtml = '<div class="console-due"><span>下单还剩 <strong data-tick="258900">' + formatCountdown(258900 - elapsed) + '</strong></span><span>2027/1/12 16:30 北京时间截止</span></div>';
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="progress">查看准备进度</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="goto-deposit">模拟钱包就绪 → 去入金</button>';
    } else if (v === "deposit-not-found") {
      tone = "warn";
      mood = "mischievous";
      stepsHtml = renderSteps(0);
      statusPill = '<span class="status-pill is-warn">暂未查到</span>';
      title = "还没查到入金";
      desc = "请确认转入的是你的 Donut 钱包地址、链网络一致，且单笔实际到账至少 5 USDC 或 5 USDT。到账后这里会自动更新。";
      ledgerHtml = renderLedger([
        ["外部转入，单笔实际到账", "≥ 5 USDC 或 5 USDT"],
        ["之后另付会员费", "$1.00"]
      ]);
      dueHtml = '<div class="console-due"><span>下单还剩 <strong data-tick="252120">' + formatCountdown(252120 - elapsed) + '</strong></span><span>2027/1/12 16:30 北京时间截止</span></div>';
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="open-deposit">去 Donut 钱包入金 →</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="progress">重新查询</button>';
      subFooterLeft = '<button type="button" class="btn-link" data-act="transferTerms">哪些转账算入金？</button>';
    } else if (v === "deposit-confirming") {
      tone = "violet";
      stepsHtml = renderSteps(0);
      statusPill = '<span class="status-pill">链上确认中</span>';
      title = "到账确认中";
      desc = "已查到你的外部转账，链上确认后将自动更新为「可以下单」，通常需要几分钟。请不要重复转账。";
      ledgerHtml = renderLedger([
        ["检测到转入", "5.00 " + state.coin + "（待确认）", "is-gold"],
        ["资金归属", "留在本人 Donut 钱包 · 不会扣除"]
      ]);
      dueHtml = '<div class="console-due"><span>下单还剩 <strong data-tick="251800">' + formatCountdown(251800 - elapsed) + '</strong></span><span>2027/1/12 16:30 北京时间截止</span></div>';
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="progress">重新查询</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="goto-ready">模拟确认完成 → 可以下单</button>';
    } else if (v === "deposit-invalid") {
      tone = "warn";
      mood = "mischievous";
      const r = INVALID_REASONS[state.invalidReason];
      stepsHtml = renderSteps(0);
      statusPill = '<span class="status-pill is-warn">这笔不算</span>';
      title = r.title;
      desc = r.desc;
      reasonBar = renderReasonChips(INVALID_REASONS, state.invalidReason, "invalid");
      ledgerHtml = renderLedger(r.ledger);
      if (state.invalidReason !== "late-deposit") {
        dueHtml = '<div class="console-due"><span>下单还剩 <strong data-tick="244200">' + formatCountdown(244200 - elapsed) + '</strong></span><span>2027/1/12 16:30 北京时间截止</span></div>';
      }
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="' + (r.ctaAct || "open-deposit") + '">' + (r.ctaLabel || "去 Donut 钱包入金 →") + '</button>';
      if (!r.hideCheck) {
        secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="check-deposit">我已重新入金</button>';
        subFooterLeft = '<button type="button" class="btn-link" data-act="transferTerms">哪些转账算入金？</button>';
      }
    } else if (v === "ready-to-pay" || v === "ready-to-pay-nearing") {
      tone = "good";
      mood = "admiring";
      stepsHtml = renderSteps(1);
      if (v === "ready-to-pay-nearing") quotaPill = '<span class="quota-pill">即将售罄</span>';
      statusPill = '<span class="status-pill">入金已达标</span>';
      title = "可以下单";
      desc = "你的钱包入金已达标，现在可以前往 Infini 支付 $1.00 一次性会员费，开通 30 天正式 D0。";
      ledgerHtml = renderLedger([
        ["已到账（留在钱包）", "5.00 " + state.coin, "is-mint"],
        ["会员时长", "开通后连续 30 天正式 D0"],
        ["本次一次性支付", "$1.00（Infini 加密货币）", "is-gold"]
      ]);
      dueHtml = '<div class="console-due"><span>下单还剩 <strong data-tick="249600">' + formatCountdown(249600 - elapsed) + '</strong></span><span>2027/1/12 16:30 北京时间截止</span></div>';
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="open-pay">支付 1 美元 →</button>';
      subFooterLeft = '<span>到期不自动续费 · 限购一次</span>';
    } else if (v === "pending-payment") {
      tone = "warn";
      mood = "responding";
      stepsHtml = renderSteps(1);
      statusPill = '<span class="status-pill is-warn">待付款</span>';
      title = "待付款";
      desc = "上次付款没有完成，名额暂为你保留，请在 30 分钟内继续支付同一笔订单。";
      ledgerHtml = renderLedger([
        ["活动通票", "D0 会员 · 30 天"],
        ["待付金额", "$1.00（Infini 加密货币）", "is-gold"]
      ]);
      dueHtml = '<div class="console-due is-urgent"><span>付款还剩 <strong data-tick="1685">' + formatCountdown(1685 - elapsed) + '</strong></span><span>超时后名额自动释放</span></div>';
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="open-pay">继续付款 →</button>';
      subFooterLeft = '<span>同一笔订单，请勿重复建单</span>';
    } else if (v === "confirming-payment") {
      tone = "violet";
      stepsHtml = renderSteps(1);
      statusPill = '<span class="status-pill">确认付款中</span>';
      title = "正在确认付款";
      desc = "已收到你的付款提交，链上确认到账后将自动为你开通 30 天 D0 会员，请勿重复付款。";
      ledgerHtml = renderLedger([
        ["活动通票", "D0 会员 · 30 天"],
        ["付款金额", "$1.00 · 等待链上确认", "is-gold"]
      ]);
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="recheck-pay">我已完成付款，刷新状态</button>';
    } else if (v === "payment-still-confirming") {
      tone = "warn";
      mood = "mischievous";
      stepsHtml = renderSteps(1);
      statusPill = '<span class="status-pill is-warn">确认较慢</span>';
      title = "付款还在确认";
      desc = "链上确认有时较慢，你可以先离开，稍后回来查看。若已付款但长时间未开通，请凭订单编号联系支持，不要重新付款。";
      ledgerHtml = renderLedger([
        ["活动通票", "D0 会员 · 30 天 · $1.00"],
        ["订单编号", state.orderNo, "is-gold", state.orderNo]
      ]);
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="recheck-pay">我已完成付款，刷新状态</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="help">凭订单号联系支持</button>';
    } else if (v === "activating") {
      tone = "violet";
      mood = "admiring";
      stepsHtml = renderSteps(2);
      statusPill = '<span class="status-pill">开通中</span>';
      title = "正在为你开通 D0";
      desc = "已确认收到 $1.00 付款，正在发放 30 天正式 D0 会员通票，通常几秒内完成。";
      ledgerHtml = renderLedger([
        ["付款状态", "已收款 $1.00", "is-mint"],
        ["通票权益", "30 天正式 D0 会员 · 不续费"]
      ]);
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="goto-activated">查看开通结果</button>';
    } else if (v === "activated") {
      tone = "good";
      mood = "admiring";
      stepsHtml = renderSteps(3, true);
      statusPill = '<span class="status-pill">已开通</span>';
      title = "D0 已开通";
      desc = "现在可以研究市场、查看资产动态，或设置价格提醒。本次活动会员只收一次费用，到期不自动续费，购买后不能再领取 7 天试用。";
      ledgerHtml = renderLedger([
        ["当前通票", "D0 正式会员 · 30 天", "is-mint"],
        ["会员到期", "2027/02/10 14:22 北京时间"],
        ["续费方式", "一次性付费 · 到期不自动续费"]
      ]);
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="open-d0">进入 D0 →</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="open-reminder">设置价格提醒</button>';
    } else if (v === "order-issue") {
      tone = "danger";
      mood = "mischievous";
      const r = ISSUE_REASONS[state.issueReason];
      stepsHtml = renderSteps(1);
      statusPill = '<span class="status-pill is-danger">订单需处理</span>';
      title = r.title;
      desc = r.desc;
      reasonBar = renderReasonChips(ISSUE_REASONS, state.issueReason, "issue");
      ledgerHtml = renderLedger([
        ["异常说明", r.detail],
        ["订单编号", state.orderNo, "is-gold", state.orderNo],
        ["处理建议", "请勿重新付款 · 凭订单号联系支持"]
      ]);
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="help">凭订单号联系支持</button>';
      subFooterLeft = '<span>不提供重新付款入口，避免重复扣费</span>';
    } else if (v === "sold-out") {
      tone = "warn";
      mood = "mischievous";
      statusPill = '<span class="status-pill is-warn">已售罄</span>';
      title = "本期名额已售罄";
      desc = "当前 $1 活动名额已满（含待付款订单），暂不接受新单。你转入的资金仍安全留在 Donut 钱包里，未扣会员费。";
      ledgerHtml = renderLedger([
        ["资金状态", "留在本人 Donut 钱包 · 可随时转出", "is-mint"],
        ["已有订单？", "已下单或已付用户仍可登录查询"]
      ]);
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="walletInfo">查看我的钱包</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="lookup">登录查单</button>';
    } else if (v === "before") {
      kicker = "UPCOMING · 未开始";
      statusPill = '<span class="status-pill">即将开启</span>';
      title = "活动尚未开始";
      desc = "报名时间为北京时间 2027 年 1 月 8 日 00:00 至 1 月 22 日 00:00，仅限活动期间注册的新账号参加，请勿提前注册或入金。";
      ledgerHtml = renderLedger([
        ["活动开始", "2027/01/08 00:00 北京时间"],
        ["报名截止", "2027/01/22 00:00 北京时间"],
        ["最后收单", "2027/01/25 00:00 北京时间"]
      ]);
      primaryBtn = '<button type="button" class="btn-outline btn-lg btn-block" data-act="public">返回活动介绍</button>';
    } else if (v === "ended") {
      kicker = "CLOSED · 已结束";
      statusPill = '<span class="status-pill is-warn">已结束</span>';
      title = "活动已结束";
      desc = "本次 $1 用 D0 一个月活动已停止接受新订单。已购买用户的订单记录与已开通会员权益仍可正常登录查看。";
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="lookup">登录查看订单</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="public">返回活动介绍</button>';
    } else if (v === "ineligible") {
      tone = "warn";
      mood = "mischievous";
      const r = INELIGIBLE_REASONS[state.ineligibleReason];
      statusPill = '<span class="status-pill is-warn">暂不可参加</span>';
      title = r.title;
      desc = r.desc;
      reasonBar = renderReasonChips(INELIGIBLE_REASONS, state.ineligibleReason, "ineligible");
      primaryBtn = '<button type="button" class="btn-ivory btn-lg btn-block" data-act="' + r.ctaAct + '">' + r.ctaLabel + '</button>';
      secondaryHtml = '<button type="button" class="btn-outline btn-lg btn-block" data-act="public">返回活动介绍</button>';
    }

    consoleCard.dataset.tone = tone;
    return '<div class="console-top">' +
        '<div class="console-meta">' +
          '<span class="console-kicker">' + kicker + '</span>' +
          quotaPill +
          statusPill +
        '</div>' +
        '<div class="console-companion" aria-hidden="true">' +
          '<img src="' + PET_ASSETS[mood] + '" width="46" height="46" alt="" />' +
        '</div>' +
      '</div>' +
      stepsHtml +
      '<h1 class="console-title">' + title + '</h1>' +
      '<p class="console-desc">' + desc + '</p>' +
      reasonBar +
      ledgerHtml +
      dueHtml +
      '<div class="console-actions">' + primaryBtn + secondaryHtml + '</div>' +
      '<div class="console-sub-actions"><div>' + subFooterLeft + '</div><div>' + subFooterRight + '</div></div>';
  }

  function renderDrawer() {
    drawerBody.innerHTML = DRAWER_GROUPS.map(function (g) {
      return '<div><h3 class="drawer-group-title">' + g.title + '</h3><div class="drawer-chips">' +
        g.items.map(function (it) {
          return '<button type="button" class="drawer-chip ' + (state.view === it.id ? "is-active" : "") + '" data-preview="' + it.id + '">' + it.label + '</button>';
        }).join("") +
        '</div></div>';
    }).join("");
  }

  function render() {
    const isIntro = state.view === "intro";
    document.body.classList.toggle("view-intro", isIntro);
    landingView.classList.toggle("is-hidden", !isIntro);
    consoleView.classList.toggle("is-hidden", isIntro);
    topNav.classList.toggle("is-hidden", !isIntro);
    topLookupBtn.classList.toggle("is-hidden", !isIntro);
    topJoinBtn.classList.toggle("is-hidden", !isIntro);
    topBackBtn.classList.toggle("is-hidden", isIntro);

    if (!isIntro) {
      consoleCard.innerHTML = buildConsoleHtml();
    }
    previewCurrentLabel.textContent = getLabelForView(state.view);
    renderDrawer();
  }

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.classList.remove("is-hidden");
  }

  function closeModal() {
    modalBackdrop.classList.add("is-hidden");
  }

  function openRulesModal(transferFirst) {
    const list = transferFirst
      ? [FULL_RULES[1], FULL_RULES[2], FULL_RULES[3], FULL_RULES[0]].concat(FULL_RULES.slice(4))
      : FULL_RULES;
    openModal(transferFirst ? "哪些转账算有效入金？" : "活动完整规则",
      '<p style="margin:0 0 14px;color:var(--gold);font-size:13px;">报名期：北京时间 2027/1/8 00:00 – 1/22 00:00 · 最后收单：1/25 00:00</p>' +
      '<dl class="modal-rules">' +
      list.map(function (item) { return '<div><dt>' + item[0] + '</dt><dd>' + item[1] + '</dd></div>'; }).join("") +
      '</dl>' +
      '<button type="button" class="btn-ivory btn-lg btn-block" data-close-modal>知道了</button>'
    );
  }

  function openDepositModal() {
    openModal("向自己的 Donut 钱包入金（模拟）",
      '<p style="margin:0 0 14px;">从外部钱包或交易所单笔转入 <strong>≥5 ' + state.coin + '</strong>。转入资金留在你自己的钱包内，不会扣除。</p>' +
      '<div class="coin-switch">' +
        '<button type="button" class="coin-btn ' + (state.coin === "USDC" ? "is-active" : "") + '" data-coin="USDC">USDC</button>' +
        '<button type="button" class="coin-btn ' + (state.coin === "USDT" ? "is-active" : "") + '" data-coin="USDT">USDT</button>' +
      '</div>' +
      '<div class="addr-box">0x7A4c...9F18 · Base / Arbitrum / Solana（演示地址）</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px;">' +
        '<button type="button" class="btn-ivory btn-lg btn-block" data-act="sim-deposit-send">模拟转入 5 ' + state.coin + '</button>' +
        '<button type="button" class="btn-outline btn-lg btn-block" data-close-modal>回活动页</button>' +
      '</div>'
    );
  }

  function openInfiniPayModal() {
    openModal("Infini 加密货币收银台（模拟）",
      '<p style="margin:0 0 14px;">支付界面由 Infini 提供。完成支付后将自动返回活动页并开通 30 天正式 D0 会员。</p>' +
      '<div class="console-ledger" style="margin-bottom:18px;">' +
        '<div class="ledger-row"><span class="ledger-k">商品</span><span class="ledger-v">THE $1 D0 PASS · 30 天</span></div>' +
        '<div class="ledger-row"><span class="ledger-k">应付金额</span><span class="ledger-v is-gold">$1.00（USDC / USDT）</span></div>' +
        '<div class="ledger-row"><span class="ledger-k">订单保留</span><span class="ledger-v">30 分钟内有效</span></div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px;">' +
        '<button type="button" class="btn-ivory btn-lg btn-block" data-act="sim-pay-complete">模拟支付 $1.00</button>' +
        '<button type="button" class="btn-outline btn-lg btn-block" data-act="sim-pay-cancel">未付完，返回活动页</button>' +
      '</div>'
    );
  }

  function openD0ChatModal(isReminder) {
    const preset = isReminder
      ? "BTC 一小时跌超 3% 就提醒我，并说明原因。"
      : "过去 24 小时，哪些消息影响了 BTC？";
    openModal(isReminder ? "设置价格提醒（D0 演示）" : "进入 D0 智能助手（演示）",
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">' +
        '<img src="' + PET_ASSETS.responding + '" width="48" height="48" alt="" style="border-radius:12px;background:rgba(139,92,246,0.12);" />' +
        '<div><strong style="color:var(--ink);display:block;">今天想关注什么？</strong><span style="font-size:12px;color:var(--ink-3);">演示对话，不会创建真实任务</span></div>' +
      '</div>' +
      '<div class="addr-box" style="font-family:var(--font-sans);font-size:14px;">' + preset + '</div>' +
      '<button type="button" class="btn-ivory btn-lg btn-block" data-close-modal>知道了</button>'
    );
  }

  function openDrawer() {
    previewDrawer.classList.remove("is-hidden");
    drawerBackdrop.classList.remove("is-hidden");
    previewTrigger.setAttribute("aria-expanded", "true");
  }

  function closeDrawer() {
    previewDrawer.classList.add("is-hidden");
    drawerBackdrop.classList.add("is-hidden");
    previewTrigger.setAttribute("aria-expanded", "false");
  }

  document.addEventListener("click", function (e) {
    const copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      copyText(copyBtn.getAttribute("data-copy"), copyBtn);
      return;
    }

    const closeBtn = e.target.closest("[data-close-modal]");
    if (closeBtn) {
      closeModal();
      return;
    }

    const coinBtn = e.target.closest("[data-coin]");
    if (coinBtn) {
      state.coin = coinBtn.getAttribute("data-coin");
      openDepositModal();
      return;
    }

    const reasonBtn = e.target.closest("[data-reason-type]");
    if (reasonBtn) {
      const t = reasonBtn.getAttribute("data-reason-type");
      const k = reasonBtn.getAttribute("data-reason-key");
      if (t === "invalid") state.invalidReason = k;
      if (t === "issue") state.issueReason = k;
      if (t === "ineligible") state.ineligibleReason = k;
      render();
      return;
    }

    const previewBtn = e.target.closest("[data-preview]");
    if (previewBtn) {
      setView(previewBtn.getAttribute("data-preview"));
      return;
    }

    const actBtn = e.target.closest("[data-act]");
    if (!actBtn) return;
    const act = actBtn.getAttribute("data-act");
    if (actBtn.tagName === "A") e.preventDefault();

    switch (act) {
      case "public": setView("intro"); break;
      case "signin": setView("signin"); break;
      case "lookup": setView("lookup", { from: state.view }); break;
      case "auth-signin-ok": setView("deposit"); break;
      case "auth-lookup-ok":
        if (["ended", "sold-out", "ineligible"].includes(state.lookupOrigin)) setView("activated");
        else setView("pending-payment");
        break;
      case "goto-no-order": setView("no-order"); break;
      case "goto-auth-error": setView("auth-error"); break;
      case "goto-deposit": setView("deposit"); break;
      case "goto-ready": setView("ready-to-pay"); break;
      case "goto-activated": setView("activated"); break;
      case "terms": openRulesModal(false); break;
      case "transferTerms": openRulesModal(true); break;
      case "open-deposit": openDepositModal(); break;
      case "sim-deposit-send":
        closeModal();
        setView("deposit-confirming");
        state.autoTimer = setTimeout(function () { setView("ready-to-pay"); }, 2000);
        break;
      case "check-deposit": setView("deposit-not-found"); break;
      case "open-pay": openInfiniPayModal(); break;
      case "sim-pay-complete":
        closeModal();
        setView("confirming-payment");
        state.autoTimer = setTimeout(function () {
          setView("activating");
          state.autoTimer = setTimeout(function () { setView("activated"); }, 1800);
        }, 1800);
        break;
      case "sim-pay-cancel":
        closeModal();
        setView("pending-payment");
        break;
      case "recheck-pay":
        setView("activating");
        state.autoTimer = setTimeout(function () { setView("activated"); }, 1600);
        break;
      case "open-d0": openD0ChatModal(false); break;
      case "open-reminder": openD0ChatModal(true); break;
      case "progress":
        openModal("当前进度", '<p style="margin:0 0 18px;">正在同步最新链上与账户状态，暂时没有新的结果，请稍后再查看。</p><button type="button" class="btn-ivory btn-lg btn-block" data-close-modal>知道了</button>');
        break;
      case "walletInfo":
        openModal("我的 Donut 钱包", '<p style="margin:0 0 18px;">你转入的资金始终保存在个人 Donut 钱包内，未扣除任何会员费，可随时转出或用于交易。</p><button type="button" class="btn-ivory btn-lg btn-block" data-close-modal>知道了</button>');
        break;
      case "plans":
        openModal("套餐与账单", '<p style="margin:0 0 18px;">当前原有订阅或试用安排不受影响。你也可以在正价套餐页查看其他 D0 方案，仅在另行确认订阅时才会收费。</p><button type="button" class="btn-ivory btn-lg btn-block" data-close-modal>知道了</button>');
        break;
      case "help":
        openModal("订单与支持",
          '<p style="margin:0 0 14px;">如需核对订单或账号状态，请将下方订单编号与付款记录提供给支持团队。<strong>请勿重新付款。</strong></p>' +
          '<div class="console-ledger" style="margin-bottom:18px;">' +
            '<div class="ledger-row"><span class="ledger-k">订单编号</span><span class="ledger-v is-gold"><span>' + state.orderNo + '</span><button type="button" class="btn-copy" data-copy="' + state.orderNo + '">复制</button></span></div>' +
          '</div>' +
          '<button type="button" class="btn-ivory btn-lg btn-block" data-close-modal>知道了</button>'
        );
        break;
    }
  });

  modalClose.addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", function (e) {
    if (e.target === modalBackdrop) closeModal();
  });

  previewTrigger.addEventListener("click", function () {
    if (previewDrawer.classList.contains("is-hidden")) openDrawer();
    else closeDrawer();
  });
  drawerClose.addEventListener("click", closeDrawer);
  drawerBackdrop.addEventListener("click", closeDrawer);
  drawerReset.addEventListener("click", function () { setView("intro"); });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (!modalBackdrop.classList.contains("is-hidden")) closeModal();
      else if (!previewDrawer.classList.contains("is-hidden")) closeDrawer();
    }
  });

  setInterval(function () {
    const els = consoleCard.querySelectorAll("[data-tick]");
    if (!els.length) return;
    const elapsed = Math.floor((Date.now() - state.startedAt) / 1000);
    els.forEach(function (el) {
      const base = parseInt(el.getAttribute("data-tick"), 10);
      if (!Number.isNaN(base)) el.textContent = formatCountdown(base - elapsed);
    });
  }, 1000);

  const passCard = document.getElementById("heroPassCard");
  if (passCard && window.matchMedia("(pointer: fine)").matches) {
    passCard.addEventListener("pointermove", function (e) {
      const rect = passCard.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - y) * 6;
      const ry = (x - 0.5) * 8;
      passCard.style.setProperty("--mx", Math.round(x * 100) + "%");
      passCard.style.setProperty("--my", Math.round(y * 100) + "%");
      passCard.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
    });
    passCard.addEventListener("pointerleave", function () {
      passCard.style.transform = "";
    });
  }

  window.__d0SetState = function (id, reason) { setView(id, { reason: reason }); };
  window.__d0OpenDrawer = openDrawer;

  const params = new URLSearchParams(window.location.search);
  const initialState = params.get("state");
  const initialReason = params.get("reason");
  if (initialState) {
    setView(initialState, { reason: initialReason || undefined });
  } else {
    render();
  }
})();
