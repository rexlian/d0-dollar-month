/* ==========================================================================
   D0 "$1 用 D0 一个月" — v86 Campaign Controller (PRODUCT-6134 Compliant)
   ========================================================================== */
(() => {
  "use strict";

  const FAQ = [
    ["最后一天注册，还有完整 72 小时吗？", "有。北京时间 1 月 21 日 23:30 注册，下单截止时间是 1 月 24 日 23:30。"],
    ["付款后没有开通怎么办？", "请用同一账号回到活动页查看原订单。显示「订单需处理」时，凭订单号联系支持，不要重新付款。"],
    ["到期会自动扣费吗？", "不会。活动会员只收一次费用，每个账号限购一次。购买后不能再领取 7 天试用。"]
  ];

  const FULL_RULES = [
    ["参加资格", "仅限北京时间 2027/1/8 00:00 至 1/22 00:00 注册的新用户，每个账号限一次。持有 Pro、曾付费订阅或用过 7 天试用的账号不能参加。"],
    ["有效入金", "从外部钱包或交易所转入你的 Donut 钱包，单笔到账至少 5 USDC 或 5 USDT，多笔不合并。Donut 账号之间的转账不计入。转入的 5U 不会扣除，可随时转出；转账可能产生网络费。"],
    ["名额", "数量有限，入金后也可能售罄；售罄时入金仍在你的钱包里，不扣会员费。"],
    ["下单截止", "注册后 72 小时内完成入金和下单（最后一天北京时间 1 月 21 日 23:30 注册也有完整 72 小时，截止 1 月 24 日 23:30），最晚北京时间 2027/1/25 00:00。"],
    ["付款与开通", "1 美元会员费需在 Infini 用加密货币另付，不会从入金中扣除；付款确认后开通 30 天 D0 会员。"],
    ["试用与到期", "购买后不能再领取 7 天试用。到期不自动续费，没有催款和宽限。"],
    ["付款后没有开通", "请用同一账号回到活动页查看原订单。显示「订单需处理」时，凭订单号联系支持，不要重新付款。"]
  ];

  const PRIMARY_STATES = [
    { id: "intro", label: "未登录", pillLabel: "未登录 · 活动介绍", substates: null },
    {
      id: "deposit", label: "第 1 步 · 去入金", pillLabel: "第 1 步 · 去入金",
      substates: [
        { key: "deposit", label: "去入金", defId: "deposit" },
        { key: "wallet-preparing", label: "钱包准备中", defId: "wallet-preparing" },
        { key: "deposit-not-found", label: "还没查到入金", defId: "deposit-not-found" },
        { key: "deposit-confirming", label: "到账确认中", defId: "deposit-confirming" },
        { key: "deposit-invalid", label: "这笔不算", defId: "deposit-invalid" }
      ]
    },
    {
      id: "pay", label: "第 2 步 · 去付 $1", pillLabel: "第 2 步 · 去付 $1",
      substates: [
        { key: "ready-to-pay", label: "可以下单", defId: "ready-to-pay" },
        { key: "pending-payment", label: "待付款", defId: "pending-payment" }
      ]
    },
    {
      id: "confirming", label: "确认与开通中", pillLabel: "确认与开通中",
      substates: [
        { key: "confirming-payment", label: "正在确认付款", defId: "confirming-payment" },
        { key: "payment-still-confirming", label: "付款还在确认", defId: "payment-still-confirming" },
        { key: "activating", label: "开通中", defId: "activating" }
      ]
    },
    {
      id: "activated", label: "已开通", pillLabel: "已开通",
      substates: [{ key: "activated", label: "已开通", defId: "activated" }]
    },
    {
      id: "order-issue", label: "订单需处理", pillLabel: "订单需处理",
      substates: [{ key: "order-issue", label: "订单需处理", defId: "order-issue" }]
    },
    {
      id: "unavailable", label: "不可参与 / 已结束", pillLabel: "不可参与 / 已结束",
      substates: [
        { key: "before", label: "未开始", defId: "not-started", reason: "before" },
        { key: "ended", label: "已结束", defId: "not-started", reason: "ended" },
        { key: "sold-out", label: "已售罄", defId: "sold-out" },
        { key: "ineligible", label: "不能参加", defId: "ineligible" }
      ]
    }
  ];

  const LEGACY_TO_PRIMARY = {
    "intro": { primary: "intro" },
    "deposit": { primary: "deposit", sub: "deposit" },
    "wallet-preparing": { primary: "deposit", sub: "wallet-preparing" },
    "deposit-not-found": { primary: "deposit", sub: "deposit-not-found" },
    "deposit-confirming": { primary: "deposit", sub: "deposit-confirming" },
    "deposit-invalid": { primary: "deposit", sub: "deposit-invalid" },
    "pay": { primary: "pay", sub: "ready-to-pay" },
    "ready-to-pay": { primary: "pay", sub: "ready-to-pay" },
    "pending-payment": { primary: "pay", sub: "pending-payment" },
    "confirming": { primary: "confirming", sub: "confirming-payment" },
    "confirming-payment": { primary: "confirming", sub: "confirming-payment" },
    "payment-still-confirming": { primary: "confirming", sub: "payment-still-confirming" },
    "activating": { primary: "confirming", sub: "activating" },
    "activated": { primary: "activated", sub: "activated" },
    "order-issue": { primary: "order-issue", sub: "order-issue" },
    "unavailable": { primary: "unavailable", sub: "ineligible" },
    "not-started": { primary: "unavailable", sub: "before" },
    "ended": { primary: "unavailable", sub: "ended" },
    "sold-out": { primary: "unavailable", sub: "sold-out" },
    "ineligible": { primary: "unavailable", sub: "ineligible" }
  };

  const STATUS_DEFS = {
    "not-started": {
      pillLabel: "未开始 / 已结束", badge: "活动边界", tone: "neutral",
      reasons: [
        {
          id: "before", label: "未开始", title: "活动尚未开始",
          desc: "本期「1 美元用 D0 一个月」将于北京时间 2027/1/8 00:00 开放报名，届时注册的新用户可按规则参加。",
          actions: [{ label: "看规则", primary: true, action: "rules" }]
        },
        {
          id: "ended", label: "已结束", title: "本期活动已结束",
          desc: "活动报名已于北京时间 2027/1/22 00:00 截止。如你此前已下单或付款，仍可登录查看原订单进度。",
          actions: [
            { label: "登录查单", primary: true, action: "goto:activating" },
            { label: "看规则", primary: false, action: "rules" }
          ]
        }
      ]
    },
    "ineligible": {
      pillLabel: "不能参加", badge: "暂不符合条件", tone: "neutral",
      reasons: [
        { id: "early", label: "注册太早", title: "当前账号不能参加", desc: "本活动仅限北京时间 2027/1/8 00:00 至 1/22 00:00 注册的新用户。如已转入资金，仍在你自己的钱包里，不会扣除，可随时转出。" },
        { id: "expired", label: "本人期限已过", title: "下单期限已过", desc: "你的 72 小时个人下单期限已结束，无法继续以 1 美元下单。如已转入资金，仍在你自己的钱包里，不会扣除，可随时转出。" },
        { id: "bought", label: "已买过", title: "该账号已参加过活动", desc: "每个账号限购一次，你已完成本次活动购买。如已转入资金，仍在你自己的钱包里，不会扣除。" },
        { id: "pro", label: "持有 Pro", title: "当前账号不能参加", desc: "持有 Pro 会员的账号不参与本次 1 美元活动。如已转入资金，仍在你自己的钱包里，不会扣除，可随时转出。" },
        { id: "trial-or-paid", label: "试用中或曾付费", title: "当前账号不能参加", desc: "正在试用、用过 7 天试用或曾付费订阅的账号不参与本次活动。如已转入资金，仍在你自己的钱包里，不会扣除，可随时转出。" },
        { id: "restricted", label: "账号受限", title: "当前账号暂无法参加", desc: "当前账号状态受限，无法参与本次活动。如有疑问请联系支持；已转入资金仍在你自己的钱包里，不会扣除。" }
      ],
      actions: [
        { label: "查看套餐", primary: true, feedback: "已打开常规会员套餐页（预览）" },
        { label: "联系支持", primary: false, feedback: "已打开支持入口（预览）" }
      ]
    },
    "deposit": {
      pillLabel: "去入金", badge: "有资格 · 待入金", tone: "warm",
      title: "转入 ≥5U 即可解锁 $1 下单",
      desc: "从外部钱包或交易所单笔转入至少 5 USDC 或 5 USDT 到你的 Donut 钱包。转入的 5U 不会扣除，可随时转出；1 美元会员费另付。",
      countdown: "72h", allowLowStock: true,
      actions: [
        { label: "去 Donut 钱包入金", primary: true, feedback: "正在跳转 Donut 钱包入金页（预览）" },
        { label: "我已入金", primary: false, action: "goto:deposit-confirming" }
      ]
    },
    "deposit-not-found": {
      pillLabel: "还没查到入金", badge: "待核对", tone: "warn",
      title: "还没查到有效入金",
      desc: "暂未查询到符合条件的入账记录。请核对收款地址、所选网络以及单笔到账金额是否 ≥5 USDC/USDT（多笔不合并，站内互转不计入）。",
      countdown: "72h", allowLowStock: true,
      actions: [
        { label: "再去入金", primary: true, feedback: "正在打开 Donut 钱包入金页（预览）" },
        { label: "我已入金", primary: false, feedback: "正在重新查询链上入账记录…" }
      ]
    },
    "wallet-preparing": {
      pillLabel: "钱包准备中", badge: "创建中", tone: "neutral",
      title: "Donut 钱包准备中",
      desc: "你的 Donut 钱包正在初始化，暂时无法生成收款地址。请稍后再回来查看，不会影响你的 72 小时资格计算。",
      actions: [{ label: "稍后再看", primary: true, feedback: "正在刷新钱包准备状态…" }]
    },
    "deposit-confirming": {
      pillLabel: "到账确认中", badge: "链上确认中", tone: "warm",
      title: "已查到转账，正在等待到账确认",
      desc: "我们已监测到一笔转入交易，正在等待区块确认，请勿重复转账。确认完成后即可支付 1 美元会员费。",
      countdown: "72h", allowLowStock: true,
      actions: [{ label: "重新查询", primary: true, action: "goto:ready-to-pay" }]
    },
    "deposit-invalid": {
      pillLabel: "这笔不算", badge: "未满足入金条件", tone: "warn",
      reasons: [
        { id: "under", label: "金额不够", title: "这笔入金金额不足 5U", desc: "单笔实际到账需至少 5 USDC 或 5 USDT（注意扣除提币网络费）。这笔资金仍在你自己的钱包里，不会扣除；截止前再转入一笔合格的即可。", countdown: "72h" },
        { id: "split", label: "多笔不合并", title: "多笔转账不能合并计算", desc: "活动仅认可单笔到账 ≥5 USDC 或 5 USDT 的记录，拆成多笔转入不计入。资金仍在你自己的钱包里，截止前可再转入一笔合格的。", countdown: "72h" },
        { id: "internal", label: "站内互转", title: "站内互转不计入活动", desc: "Donut 账号之间的内部转账不计入有效入金，需从外部钱包或交易所转入。资金仍在你自己的钱包里，截止前可再转入一笔合格的。", countdown: "72h" },
        { id: "late", label: "截止后到账", title: "这笔到账时间已过截止线", desc: "该笔转账在你的下单截止时间之后才到账，无法用于本次 1 美元活动。资金仍在你自己的钱包里，不会扣除，可随时转出。", countdown: null }
      ],
      actions: [
        { label: "再去入金", primary: true, feedback: "正在打开 Donut 钱包入金页（预览）" },
        { label: "查看钱包", primary: false, feedback: "正在打开我的 Donut 钱包（预览）" }
      ]
    },
    "ready-to-pay": {
      pillLabel: "可以下单", badge: "已达标 · 可下单", tone: "ok",
      title: "单笔 ≥5U 已到账，可以下单",
      desc: "转入的 5U 留在你自己的钱包里，不会扣除、可随时转出。点击下方按钮前往 Infini 另付 1 美元，付款确认后开通 30 天 D0 会员。",
      countdown: "72h", allowLowStock: true,
      actions: [{ label: "支付 1 美元", primary: true, action: "goto:pending-payment" }]
    },
    "sold-out": {
      pillLabel: "已售罄", badge: "名额已满", tone: "neutral",
      title: "本期活动名额已售罄",
      desc: "当前所有 1 美元活动名额已发放完毕。你转入的资金仍在你自己的钱包里，不会扣除，可随时转出。",
      actions: [
        { label: "稍后再看", primary: true, feedback: "若后续有释放名额，刷新页面即可查看" },
        { label: "查看钱包", primary: false, feedback: "正在打开我的 Donut 钱包（预览）" }
      ]
    },
    "pending-payment": {
      pillLabel: "待付款", badge: "待完成支付", tone: "warm",
      title: "请在 30 分钟内完成 1 美元付款",
      desc: "你的活动订单已创建，名额暂为你保留。请在倒计时结束前前往 Infini 用加密货币完成支付，付款确认后开通。",
      countdown: "30m",
      actions: [{ label: "继续付款", primary: true, action: "goto:confirming-payment" }]
    },
    "confirming-payment": {
      pillLabel: "正在确认付款", badge: "查询中", tone: "warm",
      title: "正在确认你的付款结果",
      desc: "系统正在自动查询 Infini 支付回执，通常需要几秒到数分钟。确认付清后会立即为你开通 30 天 D0 会员，请勿重复付款。",
      actions: [{ label: "我已完成付款", primary: true, action: "goto:activating" }]
    },
    "payment-still-confirming": {
      pillLabel: "付款还在确认", badge: "确认耗时较长", tone: "warn",
      title: "付款仍在确认中，请勿重新付款",
      desc: "跳回已约 10 分钟仍未收到最终确认结果。你的原订单仍在处理，请勿再次下单或重新付款；可稍后刷新，或凭订单号联系支持。",
      orderId: "ORD-20270110-88421",
      actions: [
        { label: "我已完成付款", primary: true, feedback: "正在重新核对订单 ORD-20270110-88421 的付款状态…" },
        { label: "联系支持", primary: false, feedback: "已携带订单号 ORD-20270110-88421 打开支持入口（预览）" }
      ]
    },
    "activating": {
      pillLabel: "开通中", badge: "已付清 · 落账中", tone: "ok",
      title: "已确认付清，正在开通 30 天 D0",
      desc: "Infini 已确认收到你的 1 美元付款，会员权益正在为你落账。你可以先离开页面，稍后回来查看开通结果。",
      actions: [{ label: "刷新进度", primary: true, action: "goto:activated" }]
    },
    "activated": {
      pillLabel: "已开通", badge: "已生效", tone: "ok",
      title: "30 天 D0 会员已开通",
      desc: "欢迎使用 D0。本次活动会员只收一次费用，到期不自动续费，购买后不能再领取 7 天试用。",
      expiry: "2027/02/09 14:20 (UTC+8)",
      actions: [{ label: "进入 D0", primary: true, feedback: "正在进入 D0 工作台（预览）" }]
    },
    "order-issue": {
      pillLabel: "订单需处理", badge: "需人工核对", tone: "err",
      orderId: "ORD-20270110-88421",
      reasons: [
        { id: "underpaid", label: "少付", title: "订单实付金额不足", desc: "系统收到一笔低于 1 美元应付金额的付款，订单无法自动开通。请凭下方订单号联系支持处理，不要重新付款。" },
        { id: "paid-late", label: "过期后才付", title: "订单超时后才收到付款", desc: "付款在 30 分钟订单过期后才到账，系统无法自动开通。请凭下方订单号联系支持核对处理，不要重新付款。" },
        { id: "activate-failed", label: "付清后开通失败", title: "已付清但权益落账失败", desc: "你的 1 美元付款已确认，但会员权益自动落账失败。请凭下方订单号联系支持补发，不要重新付款。" },
        { id: "became-pro", label: "付款期间账号变成 Pro", title: "付款期间账号已升级为 Pro", desc: "订单支付期间检测到账号已成为 Pro 会员，本次活动权益无法叠加落账。请凭下方订单号联系支持处理，不要重新付款。" }
      ],
      actions: [{ label: "联系支持", primary: true, feedback: "已携带订单号 ORD-20270110-88421 打开支持入口（预览）" }]
    }
  };

  let currentPrimary = "intro";
  let currentState = "intro";
  const currentSubMap = {
    "deposit": "deposit",
    "pay": "ready-to-pay",
    "confirming": "confirming-payment",
    "activated": "activated",
    "order-issue": "order-issue",
    "unavailable": "ineligible"
  };
  const currentReasonMap = {
    "not-started": "before",
    "ineligible": "early",
    "deposit-invalid": "under",
    "order-issue": "underpaid"
  };
  let lowStockOn = false;
  let sub24hOn = true;
  let cd72Sec = 8 * 3600 + 42 * 60 + 15;
  let cd30Sec = 29 * 60 + 48;

  /* ---- DOM Refs ---- */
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

  /* ---- Render FAQ (Saffron Section 04 Makers Split) ---- */
  if (faqList) {
    faqList.innerHTML = FAQ.map(([q, a], i) => `
      <article class="faq-item${i === 0 ? " is-open" : ""}">
        <button type="button" class="faq-q" aria-expanded="${i === 0 ? "true" : "false"}">
          <span>${q}</span>
          <span class="faq-icon" aria-hidden="true">+</span>
        </button>
        <div class="faq-a-wrap">
          <div class="faq-a-inner">
            <p class="faq-a">${a}</p>
          </div>
        </div>
      </article>
    `).join("");

    faqList.addEventListener("click", (e) => {
      const btn = e.target.closest(".faq-q");
      if (!btn) return;
      const item = btn.closest(".faq-item");
      const wasOpen = item.classList.contains("is-open");
      faqList.querySelectorAll(".faq-item").forEach((el) => {
        el.classList.remove("is-open");
        const b = el.querySelector(".faq-q");
        if (b) b.setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  }

  /* ---- Render Full Rules Modal ---- */
  if (fullRulesEl) {
    fullRulesEl.innerHTML = FULL_RULES.map(([k, v]) => `
      <div class="m-rule">
        <h3>${k}</h3>
        <p>${v}</p>
      </div>
    `).join("");
  }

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

  document.querySelectorAll("#openRules, [data-open-rules]").forEach((el) => {
    el.addEventListener("click", openRulesModal);
  });
  document.getElementById("closeRules")?.addEventListener("click", closeRulesModal);
  document.getElementById("okRules")?.addEventListener("click", closeRulesModal);
  document.getElementById("goRules")?.addEventListener("click", () => {
    closeRulesModal();
    document.getElementById("cta")?.scrollIntoView({ behavior: "smooth" });
  });
  rulesModal?.addEventListener("click", (e) => {
    if (e.target === rulesModal) closeRulesModal();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (rulesModal && !rulesModal.hidden) closeRulesModal();
      if (stateDrawer && !stateDrawer.hidden) toggleStateDrawer(false);
    }
  });

  /* ---- Copy Prompts ---- */
  let toastTimer = null;
  function showToast(msg) {
    if (!copyToast) return;
    copyToast.textContent = msg;
    copyToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { copyToast.hidden = true; }, 1900);
  }

  document.querySelectorAll(".prompt-row[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = btn.getAttribute("data-copy") || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      const badge = btn.querySelector(".prompt-copy");
      btn.classList.add("is-copied");
      if (badge) badge.textContent = "已复制 ✓";
      showToast("已复制提示词");
      setTimeout(() => {
        btn.classList.remove("is-copied");
        if (badge) badge.textContent = "复制";
      }, 1800);
    });
  });

  /* ---- Login / Check Order Buttons ---- */
  function openCheckOrder() {
    applyState("deposit");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.getElementById("heroCheckOrder")?.addEventListener("click", openCheckOrder);
  document.getElementById("finaleCheckOrder")?.addEventListener("click", openCheckOrder);

  /* ---- Scroll Tracking -> 3D Purple Particle Terrain + Curved Index + Reveal ---- */
  function getVisibleChapters() {
    return chapters.filter((c) => !c.hidden);
  }

  function updateScroll() {
    const vis = getVisibleChapters();
    const vh = window.innerHeight || 900;
    const scrollMid = window.scrollY + vh * 0.48;

    let activeChapter = vis[0];
    let continuousMorph = 0;

    for (let i = 0; i < vis.length; i++) {
      const el = vis[i];
      const top = el.offsetTop;
      const height = el.offsetHeight || vh;
      const screenNum = Number(el.dataset.screen || i);

      // Reveal states
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.78 && rect.bottom > vh * 0.16) {
        el.classList.add("is-in");
        el.classList.remove("is-past");
      } else if (rect.bottom <= vh * 0.16) {
        el.classList.add("is-past");
        el.classList.remove("is-in");
      } else {
        el.classList.remove("is-in", "is-past");
      }

      if (scrollMid >= top && scrollMid < top + height) {
        activeChapter = el;
        const nextEl = vis[i + 1];
        if (nextEl) {
          const nextNum = Number(nextEl.dataset.screen || i + 1);
          const localProg = Math.max(0, Math.min(1, (scrollMid - (top + height * 0.45)) / (height * 0.65)));
          continuousMorph = screenNum + (nextNum - screenNum) * localProg;
        } else {
          continuousMorph = screenNum;
        }
      }
    }

    if (window.scrollY + vh >= document.documentElement.scrollHeight - 40) {
      const last = vis[vis.length - 1];
      activeChapter = last;
      continuousMorph = Number(last.dataset.screen || 5);
    }

    const activeId = activeChapter ? activeChapter.id : "hero";
    document.body.classList.toggle("is-hero", activeId === "hero" && window.scrollY < vh * 0.25);

    navItems.forEach((item) => {
      const id = item.dataset.navId;
      item.classList.toggle("is-active", id === activeId);
    });

    if (window.__v86Particles) {
      window.__v86Particles.setScrollTarget(continuousMorph);
    }
  }

  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", updateScroll, { passive: true });
  updateScroll();

  /* ---- PRODUCT-6134 State Preview Switcher ---- */
  function fmtSec(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  }

  function renderStatusCard() {
    if (!statusCard) return;
    if (currentState === "intro") {
      if (heroIntroView) heroIntroView.hidden = false;
      if (heroStatusView) heroStatusView.hidden = true;
      if (howSection) howSection.hidden = false;
      navItems.forEach((n) => { if (n.dataset.navId === "how") n.hidden = false; });
      updateScroll();
      return;
    }

    if (heroIntroView) heroIntroView.hidden = true;
    if (heroStatusView) heroStatusView.hidden = false;
    if (howSection) howSection.hidden = true;
    navItems.forEach((n) => { if (n.dataset.navId === "how") n.hidden = true; });

    const def = STATUS_DEFS[currentState];
    if (!def) return;

    let activeReason = null;
    if (def.reasons && def.reasons.length) {
      const rid = currentReasonMap[currentState] || def.reasons[0].id;
      activeReason = def.reasons.find((r) => r.id === rid) || def.reasons[0];
    }

    const title = activeReason ? activeReason.title : def.title;
    const desc = activeReason ? activeReason.desc : def.desc;
    const actions = (activeReason && activeReason.actions) || def.actions || [];
    const cdType = activeReason && "countdown" in activeReason ? activeReason.countdown : def.countdown;

    let metaHtml = "";
    const metaParts = [];
    if (cdType === "72h") {
      metaParts.push(sub24hOn ? `下单截止倒计时：${fmtSec(cd72Sec)}` : "下单截止：北京时间 2027/1/13 14:20");
    } else if (cdType === "30m") {
      metaParts.push(`订单支付剩余：${fmtSec(cd30Sec)}`);
    }
    if (def.orderId) metaParts.push(`订单号：${def.orderId}`);
    if (def.expiry) metaParts.push(`会员有效期至：${def.expiry}`);
    if (metaParts.length) {
      metaHtml = `<div class="sc-meta">${metaParts.map((m) => `<span>${m}</span>`).join("")}</div>`;
    }

    const reasonsHtml = def.reasons && def.reasons.length > 1 ? `
      <div class="sc-reasons">
        ${def.reasons.map((r) => `
          <button type="button" class="sc-reason-btn${activeReason && r.id === activeReason.id ? " is-active" : ""}" data-reason="${r.id}">${r.label}</button>
        `).join("")}
      </div>
    ` : "";

    statusCard.innerHTML = `
      <div class="sc-top">
        <span class="sc-badge" data-tone="${def.tone || "neutral"}">${def.badge}</span>
        ${lowStockOn && def.allowLowStock ? '<span class="sc-lowstock">即将售罄</span>' : ""}
      </div>
      ${reasonsHtml}
      <h2 class="sc-title">${title}</h2>
      <p class="sc-desc">${desc}</p>
      ${metaHtml}
      <div class="sc-actions">
        ${actions.map((a, i) => `
          <button type="button" class="${a.primary ? "btn-primary" : "btn-secondary"} btn-sm" data-sc-act="${i}">${a.label}</button>
        `).join("")}
        <button type="button" class="btn-secondary btn-sm" data-sc-reset>返回未登录介绍</button>
      </div>
      <p class="sc-feedback" id="scFeedback" hidden></p>
    `;

    statusCard.querySelectorAll("[data-reason]").forEach((b) => {
      b.addEventListener("click", () => {
        currentReasonMap[currentState] = b.dataset.reason;
        renderStatusCard();
      });
    });

    statusCard.querySelectorAll("[data-sc-act]").forEach((b) => {
      b.addEventListener("click", () => {
        const a = actions[Number(b.dataset.scAct)];
        if (!a) return;
        if (a.action === "rules") { openRulesModal(); return; }
        if (a.action && a.action.startsWith("goto:")) {
          applyState(a.action.slice(5));
          return;
        }
        const fb = document.getElementById("scFeedback");
        if (fb && a.feedback) {
          fb.textContent = a.feedback;
          fb.hidden = false;
        }
      });
    });

    statusCard.querySelector("[data-sc-reset]")?.addEventListener("click", () => applyState("intro"));
    updateScroll();
  }

  function renderStateGroups() {
    if (!stateGroups) return;
    stateGroups.innerHTML = PRIMARY_STATES.map((p) => {
      const isAct = p.id === currentPrimary;
      const subs = p.substates && p.substates.length > 1 ? `
        <div class="sg-subs">
          ${p.substates.map((s) => `
            <button type="button" class="sg-sub-btn${isAct && currentSubMap[p.id] === s.key ? " is-active" : ""}" data-prim="${p.id}" data-sub="${s.key}">${s.label}</button>
          `).join("")}
        </div>
      ` : "";
      return `
        <div class="sg-group">
          <button type="button" class="sg-primary-btn${isAct ? " is-active" : ""}" data-prim="${p.id}">
            <span>${p.label}</span>
          </button>
          ${subs}
        </div>
      `;
    }).join("");

    stateGroups.querySelectorAll("[data-prim]").forEach((b) => {
      b.addEventListener("click", () => {
        const pid = b.dataset.prim;
        const subKey = b.dataset.sub;
        currentPrimary = pid;
        const pDef = PRIMARY_STATES.find((x) => x.id === pid);
        if (!pDef || !pDef.substates) {
          currentState = "intro";
        } else {
          const chosenKey = subKey || currentSubMap[pid] || pDef.substates[0].key;
          currentSubMap[pid] = chosenKey;
          const sDef = pDef.substates.find((x) => x.key === chosenKey) || pDef.substates[0];
          currentState = sDef.defId;
          if (sDef.reason) currentReasonMap[currentState] = sDef.reason;
        }
        if (statePillLabel && pDef) statePillLabel.textContent = pDef.pillLabel;
        renderStateGroups();
        renderStatusCard();
      });
    });
  }

  function applyState(stateId) {
    const mapped = LEGACY_TO_PRIMARY[stateId] || { primary: "intro" };
    currentPrimary = mapped.primary;
    const pDef = PRIMARY_STATES.find((x) => x.id === currentPrimary);
    if (!pDef || !pDef.substates) {
      currentState = "intro";
    } else {
      const subKey = mapped.sub || pDef.substates[0].key;
      currentSubMap[currentPrimary] = subKey;
      const sDef = pDef.substates.find((x) => x.key === subKey) || pDef.substates[0];
      currentState = sDef.defId;
      if (sDef.reason) currentReasonMap[currentState] = sDef.reason;
    }
    if (statePillLabel && pDef) statePillLabel.textContent = pDef.pillLabel;
    renderStateGroups();
    renderStatusCard();
  }

  function toggleStateDrawer(force) {
    if (!stateDrawer || !statePill) return;
    const open = typeof force === "boolean" ? force : stateDrawer.hidden;
    stateDrawer.hidden = !open;
    statePill.setAttribute("aria-expanded", open ? "true" : "false");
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

  renderStateGroups();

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
