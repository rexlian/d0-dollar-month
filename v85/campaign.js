(() => {
  "use strict";

  /* v76: PRODUCT-6134 copy alignment, split #rules & #faq (6 screens), v74 deep purple-blue palette, 3 assistant pet clips */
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

  const ALL_SCREENS = [
    { id: "hero",  kfIdx: 0, palIdx: 0, clip: 0 },
    { id: "how",   kfIdx: 1, palIdx: 1, clip: 1 },
    { id: "try",   kfIdx: 2, palIdx: 2, clip: 2 },
    { id: "rules", kfIdx: 3, palIdx: 3, clip: 0 },
    { id: "faq",   kfIdx: 4, palIdx: 4, clip: 2 },
    { id: "cta",   kfIdx: 5, palIdx: 5, clip: 1 }
  ];

  /* Restored v73/v74 deep cosmic purple-indigo-blue spectrum */
  const PALETTES = [
    /* 0 hero — Deep D0 Violet */
    { bg: [0.030, 0.022, 0.090], core: [0.78, 0.62, 0.98], dust: [0.28, 0.16, 0.55], accent: [0.62, 0.42, 0.95] },
    /* 1 how — Indigo Dusk */
    { bg: [0.025, 0.030, 0.100], core: [0.62, 0.58, 0.98], dust: [0.18, 0.22, 0.58], accent: [0.48, 0.52, 0.98] },
    /* 2 try — Cool Nebula Teal-Blue */
    { bg: [0.018, 0.055, 0.100], core: [0.48, 0.82, 0.95], dust: [0.10, 0.36, 0.52], accent: [0.32, 0.72, 0.90] },
    /* 3 rules — Deep Obsidian-Plum */
    { bg: [0.040, 0.022, 0.070], core: [0.82, 0.55, 0.92], dust: [0.32, 0.14, 0.42], accent: [0.70, 0.38, 0.88] },
    /* 4 faq — Midnight Cobalt-Indigo */
    { bg: [0.020, 0.035, 0.110], core: [0.52, 0.58, 0.98], dust: [0.12, 0.26, 0.62], accent: [0.38, 0.52, 1.00] },
    /* 5 finale — Luminous D0 Amethyst */
    { bg: [0.055, 0.025, 0.110], core: [0.92, 0.72, 0.98], dust: [0.42, 0.20, 0.62], accent: [0.78, 0.48, 0.98] }
  ];

  const KEYFRAMES = [
    /* 0 Hero orb */      { x: 0.50, y: 0.52, scale: 1.00, sx: 1.00, sy: 1.00, rx: 0,  ry: 0,   rz: 0,   halo: "rgba(200,150,255,0.62)" },
    /* 1 Explorer */      { x: 0.76, y: 0.50, scale: 1.05, sx: 1.08, sy: 0.94, rx: 8,  ry: -24, rz: -9,  halo: "rgba(154,136,255,0.56)" },
    /* 2 Listening */     { x: 0.24, y: 0.50, scale: 1.05, sx: 0.93, sy: 1.09, rx: -7, ry: 24,  rz: 12,  halo: "rgba(120,230,240,0.55)" },
    /* 3 Sentinel */      { x: 0.76, y: 0.48, scale: 1.05, sx: 1.00, sy: 1.00, rx: 10, ry: -15, rz: 0,   halo: "rgba(206,158,255,0.52)" },
    /* 4 Thinker */       { x: 0.24, y: 0.52, scale: 1.02, sx: 1.06, sy: 0.95, rx: -8, ry: 20,  rz: -14, halo: "rgba(140,180,255,0.55)" },
    /* 5 Supernova */     { x: 0.50, y: 0.54, scale: 1.16, sx: 1.00, sy: 1.00, rx: 0,  ry: 0,   rz: 0,   halo: "rgba(216,170,255,0.68)" }
  ];

  /* ---- PRODUCT-6134: 16 Campaign & Logged-in States ---- */
  const PRIMARY_STATES = [
    {
      id: "intro",
      label: "未登录",
      pillLabel: "未登录 · 活动介绍",
      substates: null
    },
    {
      id: "deposit",
      label: "第 1 步 · 去入金",
      pillLabel: "第 1 步 · 去入金",
      substates: [
        { key: "deposit", label: "去入金", defId: "deposit" },
        { key: "wallet-preparing", label: "钱包准备中", defId: "wallet-preparing" },
        { key: "deposit-not-found", label: "还没查到入金", defId: "deposit-not-found" },
        { key: "deposit-confirming", label: "到账确认中", defId: "deposit-confirming" },
        { key: "deposit-invalid", label: "这笔不算", defId: "deposit-invalid" }
      ]
    },
    {
      id: "pay",
      label: "第 2 步 · 去付 $1",
      pillLabel: "第 2 步 · 去付 $1",
      substates: [
        { key: "ready-to-pay", label: "可以下单", defId: "ready-to-pay" },
        { key: "pending-payment", label: "待付款", defId: "pending-payment" }
      ]
    },
    {
      id: "confirming",
      label: "确认与开通中",
      pillLabel: "确认与开通中",
      substates: [
        { key: "confirming-payment", label: "正在确认付款", defId: "confirming-payment" },
        { key: "payment-still-confirming", label: "付款还在确认", defId: "payment-still-confirming" },
        { key: "activating", label: "开通中", defId: "activating" }
      ]
    },
    {
      id: "activated",
      label: "已开通",
      pillLabel: "已开通",
      substates: [
        { key: "activated", label: "已开通", defId: "activated" }
      ]
    },
    {
      id: "order-issue",
      label: "订单需处理",
      pillLabel: "订单需处理",
      substates: [
        { key: "order-issue", label: "订单需处理", defId: "order-issue" }
      ]
    },
    {
      id: "unavailable",
      label: "不可参与 / 已结束",
      pillLabel: "不可参与 / 已结束",
      substates: [
        { key: "before", label: "未开始", defId: "not-started", reason: "before" },
        { key: "ended", label: "已结束", defId: "not-started", reason: "ended" },
        { key: "sold-out", label: "已售罄", defId: "sold-out" },
        { key: "ineligible", label: "不能参加", defId: "ineligible" }
      ]
    }
  ];

  const LEGACY_TO_PRIMARY = {
    "intro":                    { primary: "intro" },
    "deposit":                  { primary: "deposit", sub: "deposit" },
    "wallet-preparing":         { primary: "deposit", sub: "wallet-preparing" },
    "deposit-not-found":        { primary: "deposit", sub: "deposit-not-found" },
    "deposit-confirming":       { primary: "deposit", sub: "deposit-confirming" },
    "deposit-invalid":          { primary: "deposit", sub: "deposit-invalid" },
    "pay":                      { primary: "pay", sub: "ready-to-pay" },
    "ready-to-pay":             { primary: "pay", sub: "ready-to-pay" },
    "pending-payment":          { primary: "pay", sub: "pending-payment" },
    "confirming":               { primary: "confirming", sub: "confirming-payment" },
    "confirming-payment":       { primary: "confirming", sub: "confirming-payment" },
    "payment-still-confirming": { primary: "confirming", sub: "payment-still-confirming" },
    "activating":               { primary: "confirming", sub: "activating" },
    "activated":                { primary: "activated", sub: "activated" },
    "order-issue":              { primary: "order-issue", sub: "order-issue" },
    "unavailable":              { primary: "unavailable", sub: "ineligible" },
    "not-started":              { primary: "unavailable", sub: "before" },
    "ended":                    { primary: "unavailable", sub: "ended" },
    "sold-out":                 { primary: "unavailable", sub: "sold-out" },
    "ineligible":               { primary: "unavailable", sub: "ineligible" }
  };

  let currentPrimary = "intro";
  let currentSubMap = {
    "deposit": "deposit",
    "pay": "ready-to-pay",
    "confirming": "confirming-payment",
    "activated": "activated",
    "order-issue": "order-issue",
    "unavailable": "ineligible"
  };

  function getPrimaryDef(pid) {
    return PRIMARY_STATES.find(function(p) { return p.id === pid; }) || PRIMARY_STATES[0];
  }

  const STATUS_DEFS = {
    "not-started": {
      pillLabel: "未开始 / 已结束",
      badge: "活动边界",
      tone: "neutral",
      reasons: [
        {
          id: "before",
          label: "未开始",
          title: "活动尚未开始",
          desc: "本期「1 美元用 D0 一个月」将于北京时间 2027/1/8 00:00 开放报名，届时注册的新用户可按规则参加。",
          actions: [
            { label: "看规则", primary: true, action: "rules" }
          ]
        },
        {
          id: "ended",
          label: "已结束",
          title: "本期活动已结束",
          desc: "活动报名已于北京时间 2027/1/22 00:00 截止。如你此前已下单或付款，仍可登录查看原订单进度。",
          actions: [
            { label: "登录查单", primary: true, action: "goto:activating" },
            { label: "看规则", primary: false, action: "rules" }
          ]
        }
      ]
    },
    "ineligible": {
      pillLabel: "不能参加",
      badge: "暂不符合条件",
      tone: "neutral",
      reasons: [
        {
          id: "early",
          label: "注册太早",
          title: "当前账号不能参加",
          desc: "本活动仅限北京时间 2027/1/8 00:00 至 1/22 00:00 注册的新用户。如已转入资金，仍在你自己的钱包里，不会扣除，可随时转出。"
        },
        {
          id: "expired",
          label: "本人期限已过",
          title: "下单期限已过",
          desc: "你的 72 小时个人下单期限已结束，无法继续以 1 美元下单。如已转入资金，仍在你自己的钱包里，不会扣除，可随时转出。"
        },
        {
          id: "bought",
          label: "已买过",
          title: "该账号已参加过活动",
          desc: "每个账号限购一次，你已完成本次活动购买。如已转入资金，仍在你自己的钱包里，不会扣除。"
        },
        {
          id: "pro",
          label: "持有 Pro",
          title: "当前账号不能参加",
          desc: "持有 Pro 会员的账号不参与本次 1 美元活动。如已转入资金，仍在你自己的钱包里，不会扣除，可随时转出。"
        },
        {
          id: "trial-or-paid",
          label: "试用中或曾付费",
          title: "当前账号不能参加",
          desc: "正在试用、用过 7 天试用或曾付费订阅的账号不参与本次活动。如已转入资金，仍在你自己的钱包里，不会扣除，可随时转出。"
        },
        {
          id: "restricted",
          label: "账号受限",
          title: "当前账号暂无法参加",
          desc: "当前账号状态受限，无法参与本次活动。如有疑问请联系支持；已转入资金仍在你自己的钱包里，不会扣除。"
        }
      ],
      actions: [
        { label: "查看套餐", primary: true, feedback: "已打开常规会员套餐页（预览）" },
        { label: "联系支持", primary: false, feedback: "已打开支持入口（预览）" }
      ]
    },
    "deposit": {
      pillLabel: "去入金",
      badge: "有资格 · 待入金",
      tone: "warm",
      title: "转入 ≥5U 即可解锁 $1 下单",
      desc: "从外部钱包或交易所单笔转入至少 5 USDC 或 5 USDT 到你的 Donut 钱包。转入的 5U 不会扣除，可随时转出；1 美元会员费另付。",
      countdown: "72h",
      allowLowStock: true,
      actions: [
        { label: "去 Donut 钱包入金", primary: true, feedback: "正在跳转 Donut 钱包入金页（预览）" },
        { label: "我已入金", primary: false, action: "goto:deposit-confirming" }
      ]
    },
    "deposit-not-found": {
      pillLabel: "还没查到入金",
      badge: "待核对",
      tone: "warn",
      title: "还没查到有效入金",
      desc: "暂未查询到符合条件的入账记录。请核对收款地址、所选网络以及单笔到账金额是否 ≥5 USDC/USDT（多笔不合并，站内互转不计入）。",
      countdown: "72h",
      allowLowStock: true,
      actions: [
        { label: "再去入金", primary: true, feedback: "正在打开 Donut 钱包入金页（预览）" },
        { label: "我已入金", primary: false, feedback: "正在重新查询链上入账记录…" }
      ]
    },
    "wallet-preparing": {
      pillLabel: "钱包准备中",
      badge: "创建中",
      tone: "neutral",
      title: "Donut 钱包准备中",
      desc: "你的 Donut 钱包正在初始化，暂时无法生成收款地址。请稍后再回来查看，不会影响你的 72 小时资格计算。",
      actions: [
        { label: "稍后再看", primary: true, feedback: "正在刷新钱包准备状态…" }
      ]
    },
    "deposit-confirming": {
      pillLabel: "到账确认中",
      badge: "链上确认中",
      tone: "warm",
      title: "已查到转账，正在等待到账确认",
      desc: "我们已监测到一笔转入交易，正在等待区块确认，请勿重复转账。确认完成后即可支付 1 美元会员费。",
      countdown: "72h",
      allowLowStock: true,
      actions: [
        { label: "重新查询", primary: true, action: "goto:ready-to-pay" }
      ]
    },
    "deposit-invalid": {
      pillLabel: "这笔不算",
      badge: "未满足入金条件",
      tone: "warn",
      reasons: [
        {
          id: "under",
          label: "金额不够",
          title: "这笔入金金额不足 5U",
          desc: "单笔实际到账需至少 5 USDC 或 5 USDT（注意扣除提币网络费）。这笔资金仍在你自己的钱包里，不会扣除；截止前再转入一笔合格的即可。",
          countdown: "72h"
        },
        {
          id: "split",
          label: "多笔不合并",
          title: "多笔转账不能合并计算",
          desc: "活动仅认可单笔到账 ≥5 USDC 或 5 USDT 的记录，拆成多笔转入不计入。资金仍在你自己的钱包里，截止前可再转入一笔合格的。",
          countdown: "72h"
        },
        {
          id: "internal",
          label: "站内互转",
          title: "站内互转不计入活动",
          desc: "Donut 账号之间的内部转账不计入有效入金，需从外部钱包或交易所转入。资金仍在你的钱包里，截止前可再转入一笔合格的。",
          countdown: "72h"
        },
        {
          id: "late",
          label: "截止后到账",
          title: "这笔到账时间已过截止线",
          desc: "该笔转账在你的下单截止时间之后才到账，无法用于本次 1 美元活动。资金仍在你自己的钱包里，不会扣除，可随时转出。",
          countdown: null
        }
      ],
      actions: [
        { label: "再去入金", primary: true, feedback: "正在打开 Donut 钱包入金页（预览）" },
        { label: "查看钱包", primary: false, feedback: "正在打开我的 Donut 钱包（预览）" }
      ]
    },
    "ready-to-pay": {
      pillLabel: "可以下单",
      badge: "已达标 · 可下单",
      tone: "ok",
      title: "单笔 ≥5U 已到账，可以下单",
      desc: "转入的 5U 留在你自己的钱包里，不会扣除、可随时转出。点击下方按钮前往 Infini 另付 1 美元，付款确认后开通 30 天 D0 会员。",
      countdown: "72h",
      allowLowStock: true,
      actions: [
        { label: "支付 1 美元", primary: true, action: "goto:pending-payment" }
      ]
    },
    "sold-out": {
      pillLabel: "已售罄",
      badge: "名额已满",
      tone: "neutral",
      title: "本期活动名额已售罄",
      desc: "当前所有 1 美元活动名额已发放完毕。你转入的资金仍在你自己的钱包里，不会扣除，可随时转出。",
      actions: [
        { label: "稍后再看", primary: true, feedback: "若后续有释放名额，刷新页面即可查看" },
        { label: "查看钱包", primary: false, feedback: "正在打开我的 Donut 钱包（预览）" }
      ]
    },
    "pending-payment": {
      pillLabel: "待付款",
      badge: "待完成支付",
      tone: "warm",
      title: "请在 30 分钟内完成 1 美元付款",
      desc: "你的活动订单已创建，名额暂为你保留。请在倒计时结束前前往 Infini 用加密货币完成支付，付款确认后开通。",
      countdown: "30m",
      actions: [
        { label: "继续付款", primary: true, action: "goto:confirming-payment" }
      ]
    },
    "confirming-payment": {
      pillLabel: "正在确认付款",
      badge: "查询中",
      tone: "warm",
      title: "正在确认你的付款结果",
      desc: "系统正在自动查询 Infini 支付回执，通常需要几秒到数分钟。确认付清后会立即为你开通 30 天 D0 会员，请勿重复付款。",
      actions: [
        { label: "我已完成付款", primary: true, action: "goto:activating" }
      ]
    },
    "payment-still-confirming": {
      pillLabel: "付款还在确认",
      badge: "确认耗时较长",
      tone: "warn",
      title: "付款仍在确认中，请勿重新付款",
      desc: "跳回已约 10 分钟仍未收到最终确认结果。你的原订单仍在处理，请勿再次下单或重新付款；可稍后刷新，或凭订单号联系支持。",
      orderId: "ORD-20270110-88421",
      actions: [
        { label: "我已完成付款", primary: true, feedback: "正在重新核对订单 ORD-20270110-88421 的付款状态…" },
        { label: "联系支持", primary: false, feedback: "已携带订单号 ORD-20270110-88421 打开支持入口（预览）" }
      ]
    },
    "activating": {
      pillLabel: "开通中",
      badge: "已付清 · 落账中",
      tone: "ok",
      title: "已确认付清，正在开通 30 天 D0",
      desc: "Infini 已确认收到你的 1 美元付款，会员权益正在为你落账。你可以先离开页面，稍后回来查看开通结果。",
      actions: [
        { label: "刷新进度", primary: true, action: "goto:activated" }
      ]
    },
    "activated": {
      pillLabel: "已开通",
      badge: "已生效",
      tone: "ok",
      title: "30 天 D0 会员已开通",
      desc: "欢迎使用 D0。本次活动会员只收一次费用，到期不自动续费，购买后不能再领取 7 天试用。",
      expiry: "2027/02/09 14:20 (UTC+8)",
      actions: [
        { label: "进入 D0", primary: true, feedback: "正在进入 D0 工作台（预览）" }
      ]
    },
    "order-issue": {
      pillLabel: "订单需处理",
      badge: "需人工核对",
      tone: "err",
      orderId: "ORD-20270110-88421",
      reasons: [
        {
          id: "underpaid",
          label: "少付",
          title: "订单实付金额不足",
          desc: "系统收到一笔低于 1 美元应付金额的付款，订单无法自动开通。请凭下方订单号联系支持处理，不要重新付款。"
        },
        {
          id: "paid-late",
          label: "过期后才付",
          title: "订单超时后才收到付款",
          desc: "付款在 30 分钟订单过期后才到账，系统无法自动开通。请凭下方订单号联系支持核对处理，不要重新付款。"
        },
        {
          id: "activate-failed",
          label: "付清后开通失败",
          title: "已付清但权益落账失败",
          desc: "你的 1 美元付款已确认，但会员权益自动落账失败。请凭下方订单号联系支持补发，不要重新付款。"
        },
        {
          id: "became-pro",
          label: "付款期间账号变成 Pro",
          title: "付款期间账号已升级为 Pro",
          desc: "订单支付期间检测到账号已成为 Pro 会员，本次活动权益无法叠加落账。请凭下方订单号联系支持处理，不要重新付款。"
        }
      ],
      actions: [
        { label: "联系支持", primary: true, feedback: "已携带订单号 ORD-20270110-88421 打开支持入口（预览）" }
      ]
    }
  };

  let currentState = "intro";
  let currentReasonMap = {
    "not-started": "before",
    "ineligible": "early",
    "deposit-invalid": "under",
    "order-issue": "underpaid"
  };
  let lowStockOn = false;
  let sub24hOn = true;
  let countdown72RemainingSec = 8 * 3600 + 42 * 60 + 15; // 08:42:15 for <24h ticking preview
  let countdown30RemainingSec = 29 * 60 + 48; // 29:48 for 30m payment countdown

  function getActiveScreens() {
    if (currentState === "intro") return ALL_SCREENS;
    return ALL_SCREENS.filter(function(s) { return s.id !== "how"; });
  }

  const STATE_VISUALS = {
    "not-started":              { accent: "slate",  clip: 0, step: 0 },
    "ineligible":               { accent: "slate",  clip: 2, step: 0 },
    "sold-out":                 { accent: "slate",  clip: 2, step: 0 },
    "wallet-preparing":         { accent: "slate",  clip: 0, step: 0 },
    "deposit":                  { accent: "violet", clip: 0, step: 1 },
    "deposit-not-found":        { accent: "amber",  clip: 2, step: 1 },
    "deposit-confirming":       { accent: "amber",  clip: 0, step: 1 },
    "deposit-invalid":          { accent: "rose",   clip: 2, step: 1, warn: true },
    "ready-to-pay":             { accent: "violet", clip: 1, step: 2 },
    "pending-payment":          { accent: "violet", clip: 0, step: 2 },
    "confirming-payment":       { accent: "amber",  clip: 0, step: 2 },
    "payment-still-confirming": { accent: "amber",  clip: 0, step: 2 },
    "order-issue":              { accent: "rose",   clip: 2, step: 2, warn: true },
    "activating":               { accent: "mint",   clip: 1, step: 3 },
    "activated":                { accent: "mint",   clip: 1, step: 4 }
  };

  function clipForActiveIndex(i) {
    const list = getActiveScreens();
    const clamped = Math.max(0, Math.min(list.length - 1, Math.round(i) | 0));
    const scr = list[clamped];
    if (scr && scr.id === "hero" && currentState !== "intro") {
      const vis = STATE_VISUALS[currentState];
      if (vis && typeof vis.clip === "number") return vis.clip;
    }
    return scr.clip;
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsapOk = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  if (gsapOk) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.ticker.lagSmoothing(0);
  }

  const nebulaCanvas = document.getElementById("nebula");
  const starsCanvas = document.getElementById("stars");
  const trailCanvas = document.getElementById("trail");
  const petActor = document.getElementById("petActor");
  const petRig = document.getElementById("petRig");
  const petClips = Array.prototype.slice.call(document.querySelectorAll(".pet-clip"));
  const petHalo = document.getElementById("petHalo");
  const faqList = document.getElementById("faqList");
  const fullRulesEl = document.getElementById("fullRules");
  const rulesModal = document.getElementById("rulesModal");
  const railFill = document.getElementById("railFill");
  const telDepth = document.getElementById("telDepth");
  const heroIntroView = document.getElementById("heroIntroView");
  const heroStatusView = document.getElementById("heroStatusView");
  const statusCardEl = document.getElementById("statusCard");
  const topCtaEl = document.getElementById("topCta");
  const finaleCtaEl = document.getElementById("finaleCta");
  const statePillEl = document.getElementById("statePill");
  const statePillLabelEl = document.getElementById("statePillLabel");
  const stateDrawerEl = document.getElementById("stateDrawer");
  const stateDrawerCloseEl = document.getElementById("stateDrawerClose");
  const stateGroupsEl = document.getElementById("stateGroups");
  const toggleLowStockEl = document.getElementById("toggleLowStock");
  const toggleSub24hEl = document.getElementById("toggleSub24h");

  let frozen = false;
  let freezeIdx = 0;
  let scrollProgress = 0;
  let scrollVel = 0;
  let lastScrollY = window.scrollY || 0;
  let pointer = { x: 0.5, y: 0.5 };
  let petPos = { x: 0.5, y: 0.5, scale: 1, sx: 1, sy: 1, rx: 0, ry: 0, rz: 0, form: 0 };
  let petPrev = { x: 0.5, y: 0.5 };
  let bounce = { active: false, t: 0, spin: 0 };
  let trailParts = [];
  let lastTs = performance.now();
  let stars = [];
  let breath = 0;

  /* ---- WebGL Warm Cosmic Nebula ---- */
  const VERT =
    "attribute vec2 a_pos;\n" +
    "void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }\n";
  const FRAG =
    "precision highp float;\n" +
    "uniform vec2 u_res;\n" +
    "uniform float u_time;\n" +
    "uniform float u_progress;\n" +
    "uniform vec3 u_bg;\n" +
    "uniform vec3 u_core;\n" +
    "uniform vec3 u_dust;\n" +
    "uniform vec3 u_accent;\n" +
    "uniform vec2 u_pan;\n" +
    "\n" +
    "float hash(vec2 p){\n" +
    "  p = fract(p * vec2(123.34, 456.21));\n" +
    "  p += dot(p, p + 45.32);\n" +
    "  return fract(p.x * p.y);\n" +
    "}\n" +
    "float noise(vec2 p){\n" +
    "  vec2 i = floor(p);\n" +
    "  vec2 f = fract(p);\n" +
    "  float a = hash(i);\n" +
    "  float b = hash(i + vec2(1.0, 0.0));\n" +
    "  float c = hash(i + vec2(0.0, 1.0));\n" +
    "  float d = hash(i + vec2(1.0, 1.0));\n" +
    "  vec2 u = f * f * (3.0 - 2.0 * f);\n" +
    "  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;\n" +
    "}\n" +
    "float fbm(vec2 p){\n" +
    "  float v = 0.0;\n" +
    "  float a = 0.5;\n" +
    "  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);\n" +
    "  for(int i = 0; i < 6; i++){\n" +
    "    v += a * noise(p);\n" +
    "    p = m * p;\n" +
    "    a *= 0.5;\n" +
    "  }\n" +
    "  return v;\n" +
    "}\n" +
    "\n" +
    "void main(){\n" +
    "  vec2 uv = gl_FragCoord.xy / u_res;\n" +
    "  float aspect = u_res.x / max(u_res.y, 1.0);\n" +
    "  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);\n" +
    "  p += u_pan * 0.08;\n" +
    "  p *= 1.15;\n" +
    "\n" +
    "  float t = u_time * 0.008;\n" +
    "  vec2 drift = vec2(sin(t * 0.35), cos(t * 0.28)) * 0.008;\n" +
    "\n" +
    "  vec2 q = p * 1.35 + drift;\n" +
    "  float n1 = fbm(q + vec2(0.0, t * 0.08));\n" +
    "  float n2 = fbm(q * 1.7 + vec2(n1 * 1.4 + t * 0.05, n1 * 0.8));\n" +
    "  float n3 = fbm(q * 2.4 + vec2(n2 * 1.8, -n2 * 1.2 + t * 0.04));\n" +
    "\n" +
    "  float band = abs(p.x * 0.55 + p.y * 0.85 + (n2 - 0.5) * 0.55);\n" +
    "  float milky = smoothstep(0.95, 0.05, band);\n" +
    "  milky *= 0.55 + 0.9 * n3;\n" +
    "\n" +
    "  float dustLane = smoothstep(0.15, 0.55, abs(band - 0.18 + n1 * 0.12));\n" +
    "  float lanes = (1.0 - dustLane) * milky * 0.85;\n" +
    "\n" +
    "  float knots = pow(max(0.0, n3 * milky), 3.2) * 1.8;\n" +
    "  float glow = pow(max(0.0, milky), 2.0) * 0.55;\n" +
    "\n" +
    "  float starField = 0.0;\n" +
    "  vec2 sp = floor(uv * u_res / 2.5);\n" +
    "  float sh = hash(sp);\n" +
    "  if(sh > 0.997){\n" +
    "    vec2 f = fract(uv * u_res / 2.5) - 0.5;\n" +
    "    float d = length(f);\n" +
    "    starField = smoothstep(0.08, 0.0, d) * (0.6 + 0.4 * hash(sp + 1.7));\n" +
    "  }\n" +
    "\n" +
    "  vec3 col = u_bg;\n" +
    "  col += u_dust * (milky * 0.95 + lanes * 0.45);\n" +
    "  col += u_core * (knots * 0.48 + glow * 0.34);\n" +
    "  col += u_accent * (glow * 0.34 + knots * 0.22);\n" +
    "  col = mix(col, col * vec3(0.66, 0.46, 0.46), lanes * 0.50);\n" +
    "  vec3 nebStars = vec3(1.00, 0.94, 0.84) * starField;\n" +
    "\n" +
    "  float bloom = pow(milky, 4.0) * 0.28;\n" +
    "  col += u_core * bloom * 0.5;\n" +
    "\n" +
    "  float vig = smoothstep(1.35, 0.25, length((uv - 0.5) * vec2(1.1, 1.0)));\n" +
    "  col *= 0.64 + 0.46 * vig;\n" +
    "  col = mix(col, col * vec3(1.12, 1.00, 0.88), 0.26);\n" +
    "  col *= 1.16;\n" +
    "\n" +
    "  float grain = (hash(uv * u_res + fract(u_time * 23.0)) - 0.5) * 0.115;\n" +
    "  col += grain;\n" +
    "  float dither = (hash(uv * u_res * 1.7 + 3.1) - 0.5) * 0.032;\n" +
    "  col += dither;\n" +
    "\n" +
    "  col = max(col, u_bg * 0.9);\n" +
    "  vec3 lum = vec3(0.2126, 0.7152, 0.0722);\n" +
    "  float L = dot(col, lum);\n" +
    "  float Lc = 0.60 * (1.0 - exp(-L / 0.38));\n" +
    "  col *= Lc / max(L, 0.0001);\n" +
    "  col += nebStars;\n" +
    "  gl_FragColor = vec4(col, 1.0);\n" +
    "}\n";

  function createGL() {
    if (!nebulaCanvas) return null;
    const gl = nebulaCanvas.getContext("webgl", {
      alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance"
    }) || nebulaCanvas.getContext("experimental-webgl", { alpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("shader", gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    }
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("link", gl.getProgramInfoLog(prog));
      return null;
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "a_pos");
    const uniforms = {};
    ["u_res","u_time","u_progress","u_bg","u_core","u_dust","u_accent","u_pan"].forEach(function(n) {
      uniforms[n] = gl.getUniformLocation(prog, n);
    });
    return { gl: gl, prog: prog, aPos: aPos, uniforms: uniforms, buf: buf };
  }

  let glState = createGL();

  function lerp3(a, b, t) {
    return [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t, a[2] + (b[2]-a[2])*t];
  }
  function paletteAt(p) {
    const list = getActiveScreens();
    const i = Math.min(list.length - 1, Math.max(0, Math.floor(p)));
    const f = Math.min(1, Math.max(0, p - i));
    const a = PALETTES[list[i].palIdx];
    const b = PALETTES[list[Math.min(list.length - 1, i + 1)].palIdx];
    return {
      bg: lerp3(a.bg, b.bg, f),
      core: lerp3(a.core, b.core, f),
      dust: lerp3(a.dust, b.dust, f),
      accent: lerp3(a.accent, b.accent, f)
    };
  }

  function resizeNebula() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.floor(window.innerWidth * dpr);
    const h = Math.floor(window.innerHeight * dpr);
    if (nebulaCanvas.width !== w || nebulaCanvas.height !== h) {
      nebulaCanvas.width = w;
      nebulaCanvas.height = h;
      nebulaCanvas.style.width = "100%";
      nebulaCanvas.style.height = "100%";
      if (glState) glState.gl.viewport(0, 0, w, h);
    }
  }

  function drawNebulaGL(time) {
    if (!glState) return;
    const gl = glState.gl, prog = glState.prog, aPos = glState.aPos, uniforms = glState.uniforms, buf = glState.buf;
    resizeNebula();
    const pal = paletteAt(scrollProgress);
    const panX = Math.sin(scrollProgress * 0.9) * 1.2 + (pointer.x - 0.5) * 0.35;
    const panY = scrollProgress * -0.55 + Math.cos(time * 0.00015) * 0.2;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uniforms.u_res, nebulaCanvas.width, nebulaCanvas.height);
    gl.uniform1f(uniforms.u_time, time * 0.001);
    gl.uniform1f(uniforms.u_progress, scrollProgress);
    gl.uniform3fv(uniforms.u_bg, pal.bg);
    gl.uniform3fv(uniforms.u_core, pal.core.map(function(v){ return v * 0.82; }));
    gl.uniform3fv(uniforms.u_dust, pal.dust);
    gl.uniform3fv(uniforms.u_accent, pal.accent.map(function(v){ return v * 0.88; }));
    gl.uniform2f(uniforms.u_pan, panX, panY);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function drawNebulaFallback() {
    if (!nebulaCanvas) return;
    resizeNebula();
    const ctx = nebulaCanvas.getContext("2d");
    if (!ctx) return;
    const w = nebulaCanvas.width, h = nebulaCanvas.height;
    const pal = paletteAt(scrollProgress);
    function toCSS(c) { return "rgb(" + ((c[0]*255)|0) + "," + ((c[1]*255)|0) + "," + ((c[2]*255)|0) + ")"; }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = toCSS(pal.bg);
    ctx.fillRect(0, 0, w, h);
    const cx = w * (0.5 + Math.sin(scrollProgress * 0.9) * 0.08);
    const cy = h * (0.48 + scrollProgress * -0.04);
    const g1 = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75);
    g1.addColorStop(0, "rgba(" + ((pal.core[0]*255)|0) + "," + ((pal.core[1]*255)|0) + "," + ((pal.core[2]*255)|0) + ",0.58)");
    g1.addColorStop(0.32, "rgba(" + ((pal.dust[0]*255)|0) + "," + ((pal.dust[1]*255)|0) + "," + ((pal.dust[2]*255)|0) + ",0.38)");
    g1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = g1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.55 + scrollProgress * 0.08);
    ctx.scale(1.75, 0.52);
    ctx.translate(-cx, -cy);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
  }

  function drawNebula(time) {
    if (glState) drawNebulaGL(time);
    else drawNebulaFallback();
  }

  /* ---- 3D Starfield Warp (warm champagne/gold tones) ---- */
  const STAR_COUNT = 1800;
  const STAR_COLORS = [
    [255, 246, 230], [255, 228, 180], [210, 230, 255], [255, 255, 245], [200, 210, 255]
  ];

  function buildStars() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.floor(window.innerWidth * dpr);
    const h = Math.floor(window.innerHeight * dpr);
    starsCanvas.width = w;
    starsCanvas.height = h;
    starsCanvas.style.width = "100%";
    starsCanvas.style.height = "100%";
    trailCanvas.width = w;
    trailCanvas.height = h;
    trailCanvas.style.width = "100%";
    trailCanvas.style.height = "100%";
    stars = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      const c = STAR_COLORS[(Math.random() * STAR_COLORS.length) | 0];
      stars.push({
        x: Math.random() * 2 - 1,
        y: Math.random() * 2 - 1,
        z: Math.random() * 0.98 + 0.02,
        r: 0.4 + Math.random() * 1.6,
        tw: Math.random() * Math.PI * 2,
        c: c,
        bright: 0.35 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * 0.00035,
        vy: (Math.random() - 0.5) * 0.00028
      });
    }
  }

  function drawStars(time) {
    const ctx = starsCanvas.getContext("2d");
    if (!ctx) return;
    const w = starsCanvas.width, h = starsCanvas.height;
    const cx = w * 0.5, cy = h * 0.5;
    ctx.clearRect(0, 0, w, h);
    const warp = Math.min(1, Math.abs(scrollVel) * 0.012);
    const fov = Math.min(w, h) * 0.72;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.x += s.vx; s.y += s.vy;
      if (s.x > 1.15) s.x = -1.15;
      if (s.x < -1.15) s.x = 1.15;
      if (s.y > 1.15) s.y = -1.15;
      if (s.y < -1.15) s.y = 1.15;
      let x3 = s.x + Math.sin(time * 0.00012 + s.tw) * 0.004;
      let y3 = s.y + scrollProgress * -0.018 * (1.15 - s.z);
      const z = s.z;
      const px = cx + (x3 / z) * fov;
      const py = cy + (y3 / z) * fov;
      if (px < -40 || py < -40 || px > w + 40 || py > h + 40) continue;
      const size = (s.r / z) * (0.7 + warp * 0.5);
      const twinkle = 0.55 + 0.45 * Math.sin(time * 0.0035 + s.tw);
      const alpha = s.bright * (0.35 + 0.65 * (1 - z)) * twinkle;
      const col = s.c;
      if (warp > 0.05) {
        const streak = warp * (18 / z);
        const dx = (px - cx) / Math.max(1, Math.hypot(px - cx, py - cy));
        const dy = (py - cy) / Math.max(1, Math.hypot(px - cx, py - cy));
        const sx0 = px - dx * streak * Math.sign(scrollVel || 1);
        const sy0 = py - dy * streak * Math.sign(scrollVel || 1) - Math.sign(scrollVel || 1) * streak * 0.35;
        const g = ctx.createLinearGradient(sx0, sy0, px, py);
        g.addColorStop(0, "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0)");
        g.addColorStop(1, "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + Math.min(0.75, alpha * 0.85) + ")");
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.min(2.2, Math.max(0.55, size * 0.65));
        ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(px, py); ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + Math.min(0.95, alpha) + ")";
        ctx.beginPath(); ctx.arc(px, py, size, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  /* ---- Warm cosmic trail particles ---- */
  function emitTrail(px, py, speed) {
    const n = Math.min(10, 2 + Math.floor(speed * 18));
    for (let i = 0; i < n; i++) {
      trailParts.push({
        x: px + (Math.random() - 0.5) * 30,
        y: py + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 1.2,
        vy: (Math.random() - 0.5) * 1.2 + 0.4,
        life: 1,
        decay: 0.012 + Math.random() * 0.02,
        r: 1 + Math.random() * 2.5,
        hue: Math.random() > 0.5 ? "240,201,141" : "170,150,255"
      });
    }
    if (trailParts.length > 260) trailParts.splice(0, trailParts.length - 260);
  }

  function burstStardust(px, py) {
    for (let i = 0; i < 48; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 5;
      trailParts.push({
        x: px, y: py,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: 1,
        decay: 0.01 + Math.random() * 0.018,
        r: 1.2 + Math.random() * 3,
        hue: Math.random() > 0.45 ? "240,201,141" : "180,140,255"
      });
    }
  }

  function drawTrail(dt) {
    const ctx = trailCanvas.getContext("2d");
    if (!ctx) return;
    const w = trailCanvas.width, h = trailCanvas.height;
    ctx.clearRect(0, 0, w, h);
    for (let i = trailParts.length - 1; i >= 0; i--) {
      const p = trailParts[i];
      p.life -= p.decay * (dt * 60);
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.98;
      p.vy *= 0.98;
      if (p.life <= 0) { trailParts.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.fillStyle = "rgba(" + p.hue + "," + (p.life * 0.75) + ")";
      ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---- Progress / pose ---- */
  function getProgress() {
    const list = getActiveScreens();
    const y = window.scrollY || 0;
    const last = list.length - 1;
    const tops = list.map(function(s) {
      const el = document.getElementById(s.id);
      return el ? el.getBoundingClientRect().top + y : 0;
    });
    if (y <= tops[0]) return 0;
    if (y >= tops[last]) return last;
    for (let i = 0; i < last; i++) {
      if (y >= tops[i] && y < tops[i + 1]) {
        const span = Math.max(1, tops[i + 1] - tops[i]);
        return i + (y - tops[i]) / span;
      }
    }
    return last;
  }

  function bezierPose(a, b, t) {
    const midY = (a.y + b.y) * 0.5 - 0.08;
    const bow = (b.x - a.x) * 0.18;
    const c1 = { x: a.x + bow, y: a.y - 0.06, scale: a.scale * 1.02, sx: (a.sx||1) * 1.06, sy: (a.sy||1) * 0.94, rx: a.rx, ry: a.ry * 1.15, rz: a.rz - 2, halo: a.halo };
    const c2 = { x: b.x - bow, y: midY, scale: (a.scale + b.scale) * 0.52, sx: ((a.sx||1)+(b.sx||1))*0.55, sy: ((a.sy||1)+(b.sy||1))*0.55, rx: (a.rx+b.rx)*0.5, ry: (a.ry+b.ry)*0.5, rz: (a.rz+b.rz)*0.5, halo: b.halo };
    function bez(p0, p1, p2, p3, u) {
      const m = 1 - u;
      return m*m*m*p0 + 3*m*m*u*p1 + 3*m*u*u*p2 + u*u*u*p3;
    }
    const u = t * t * t * (t * (t * 6 - 15) + 10);
    const midSquash = Math.sin(u * Math.PI) * 0.08;
    return {
      x: bez(a.x, c1.x, c2.x, b.x, u),
      y: bez(a.y, c1.y, c2.y, b.y, u),
      scale: bez(a.scale, c1.scale, c2.scale, b.scale, u),
      sx: bez(a.sx||1, c1.sx, c2.sx, b.sx||1, u) + midSquash,
      sy: bez(a.sy||1, c1.sy, c2.sy, b.sy||1, u) - midSquash,
      rx: bez(a.rx, c1.rx, c2.rx, b.rx, u),
      ry: bez(a.ry, c1.ry, c2.ry, b.ry, u),
      rz: bez(a.rz, c1.rz, c2.rz, b.rz, u),
      halo: u < 0.5 ? a.halo : b.halo,
      form: u < 0.5 ? (a.form|0) : (b.form|0)
    };
  }

  function slotAnchor(sel, fallback) {
    const el = document.querySelector(sel);
    if (!el) return { x: fallback.x, y: fallback.y };
    const r = el.getBoundingClientRect();
    return {
      x: (r.left + r.width / 2) / Math.max(1, window.innerWidth),
      y: (r.top + r.height / 2) / Math.max(1, window.innerHeight)
    };
  }

  function poseForActiveIndex(activeIdx) {
    const list = getActiveScreens();
    const clamped = Math.max(0, Math.min(list.length - 1, activeIdx | 0));
    const screen = list[clamped];
    const kf = KEYFRAMES[screen.kfIdx];
    const narrow = window.innerWidth <= 860;
    const vh = Math.max(1, window.innerHeight);
    const base = Object.assign({}, kf, { form: screen.clip, sx: kf.sx || 1, sy: kf.sy || 1 });

    if (screen.id === "hero") {
      if (currentState !== "intro") {
        const slot = document.getElementById("statusPetSlot");
        if (!narrow) {
          if (slot && slot.getClientRects().length) {
            const sr = slot.getBoundingClientRect();
            const vw = Math.max(1, window.innerWidth);
            return Object.assign({}, base, {
              x: (sr.left + sr.width / 2) / vw,
              y: (sr.top + sr.height / 2) / vh,
              scale: 1.02,
              rx: 3,
              ry: -14,
              rz: -3
            });
          }
          return Object.assign({}, base, { x: 0.71, y: 0.50, scale: 1.02, rx: 3, ry: -14, rz: -3 });
        }
        const baseSize = Math.min(window.innerWidth * 0.54, 260);
        if (slot && slot.getClientRects().length) {
          const sr = slot.getBoundingClientRect();
          const sc = Math.max(0.44, Math.min(0.68, (sr.height * 1.02) / baseSize));
          return Object.assign({}, base, {
            x: (sr.left + sr.width / 2) / Math.max(1, window.innerWidth),
            y: (sr.top + sr.height / 2) / vh,
            scale: sc,
            ry: -4,
            rz: 0
          });
        }
        return Object.assign({}, base, { x: 0.5, y: 0.19, scale: 0.54, ry: -4, rz: 0 });
      }
      const a = slotAnchor("#heroSlot", kf);
      /* v85b: desktop hero is left text / right coin — follow the right-column slot.
         The hero stage scrolls away with the page, so measure the slot as it sits at scroll 0. */
      if (!narrow) {
        const heroEl = document.getElementById("hero");
        const heroTop = heroEl ? heroEl.getBoundingClientRect().top + (window.scrollY || 0) : 0;
        const slotRestY = a.y + ((window.scrollY || 0) - heroTop) / vh;
        return Object.assign({}, base, { x: a.x, y: slotRestY, scale: 1.12, rx: 4, ry: -14, rz: -6 });
      }
      return Object.assign({}, base, { x: 0.5, y: Math.min(0.54, Math.max(0.46, a.y + 0.01)), scale: 0.86 });
    }
    if (screen.id === "cta") {
      const a = slotAnchor("#ctaSlot", kf);
      return Object.assign({}, base, { x: 0.5, y: Math.min(0.60, Math.max(0.52, a.y + 0.02)), scale: narrow ? 0.90 : 1.10 });
    }
    if (narrow && screen.id === "rules") {
      /* v75: short phones (375x667) tuck pet into bottom-right so expanded FAQ + 完整规则 never collide */
      const shortPhone = vh <= 720;
      const sc = shortPhone ? 0.28 : Math.min(0.46, Math.max(0.32, 0.46 * (vh / 844)));
      return Object.assign({}, base, {
        x: shortPhone ? 0.84 : 0.76,
        y: shortPhone ? 0.93 : 0.88,
        scale: sc,
        ry: kf.ry * 0.35,
        rz: kf.rz * 0.4
      });
    }
    if (narrow) {
      return Object.assign({}, base, {
        x: 0.5,
        y: 0.78,
        scale: Math.min(0.68, kf.scale * 0.58),
        ry: kf.ry * 0.4,
        rz: kf.rz * 0.5
      });
    }
    return base;
  }

  function targetFromProgress(p) {
    const list = getActiveScreens();
    const i = Math.floor(p);
    const f = p - i;
    const a = poseForActiveIndex(Math.min(i, list.length - 1));
    const b = poseForActiveIndex(Math.min(i + 1, list.length - 1));
    const pose = bezierPose(a, b, f);
    /* v85b: desktop hero coin sits on the right; the default upward arc would carry it off the top
       between hero and how, so glide straight from the hero pose to the how pose instead. */
    if (i === 0 && f > 0 && window.innerWidth > 860 && list[0] && list[0].id === "hero") {
      const u = f * f * f * (f * (f * 6 - 15) + 10);
      pose.y = a.y + (b.y - a.y) * u;
    }
    return pose;
  }

  /* ---- Pet render ---- */
  function renderPet() {
    if (!petActor || !petRig) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const narrow = w <= 860;
    const base = narrow ? Math.min(w * 0.54, 260) : Math.min(w * 0.34, 400);
    const breathY = Math.sin(breath * 1.15) * 7;
    const breathS = 1 + Math.sin(breath * 1.15) * 0.014;
    const gazeX = (pointer.x - 0.5) * 8;
    const gazeY = (pointer.y - 0.5) * -5;

    let sx = 1, sy = 1, extraSpin = 0, bounceScale = 1;
    if (bounce.active) {
      const t = bounce.t;
      bounceScale = 1 + Math.sin(Math.min(1, t) * Math.PI) * 0.18 * Math.exp(-t * 1.8);
      extraSpin = bounce.spin * Math.min(1, t) * (1 - Math.min(1, t * 0.55));
      sx = 1 + Math.sin(t * Math.PI * 2) * 0.06 * Math.exp(-t);
      sy = 1 - Math.sin(t * Math.PI * 2) * 0.06 * Math.exp(-t);
    }
    const squash = Math.max(-0.1, Math.min(0.1, scrollVel * 0.0014));
    sx *= 1 + squash;
    sy *= 1 - squash;

    const px = petPos.x * w;
    const py = petPos.y * h + breathY;
    const sc = petPos.scale * breathS * bounceScale;
    const size = base;

    petActor.style.width = size + "px";
    petActor.style.height = size + "px";
    petActor.style.transform = "translate3d(" + (px - size / 2) + "px," + (py - size / 2) + "px,0)";

    const morphX = (petPos.sx || 1);
    const morphY = (petPos.sy || 1);
    var morphScale = 1, morphYaw = 0, morphOp = 1;
    if (petRig.dataset.morphPhase === "in") { morphScale = 0.93; morphYaw = (Number(petRig.dataset.morphDir) || 1) * 6; morphOp = 0.85; }
    else if (petRig.dataset.morphPhase === "out") { morphScale = 1.03; morphOp = 1; }
    petRig.style.opacity = String(morphOp);
    petRig.style.transform =
      "perspective(1000px) rotateX(" + (petPos.rx + gazeY) + "deg) rotateY(" +
      (petPos.ry + gazeX + extraSpin + morphYaw) + "deg) rotateZ(" + petPos.rz + "deg) scale(" +
      (sc * sx * morphX * morphScale) + "," + (sc * sy * morphY * morphScale) + ")";

    if (petHalo) {
      petHalo.style.background = "radial-gradient(circle, " + (petPos.halo || KEYFRAMES[0].halo) + " 0%, transparent 68%)";
    }
    if (petActor) {
      const formVal = (typeof petPos.form === "number") ? petPos.form : clipForActiveIndex(Math.round(scrollProgress));
      petActor.setAttribute("data-form", String(formVal));
      var screenIdx = frozen ? freezeIdx : Math.round(scrollProgress);
      setPetClip(clipForActiveIndex(screenIdx));
      document.body.classList.toggle("is-hero", screenIdx === 0);
    }

    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const speed = Math.hypot(petPos.x - petPrev.x, petPos.y - petPrev.y) * 40;
    if (speed > 0.04 && !reduceMotion) {
      emitTrail(px * dpr, py * dpr, speed);
    }
    petPrev.x = petPos.x;
    petPrev.y = petPos.y;
    syncPetFace();
  }

  function triggerBounce() {
    bounce.active = true;
    bounce.t = 0;
    bounce.spin = 360;
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    burstStardust(petPos.x * w * dpr, petPos.y * h * dpr);
  }

  /* ---- FAQ / Rules / Copy ---- */
  function buildFaq() {
    if (!faqList) return;
    faqList.innerHTML = FAQ.map(function(pair, i) {
      return (
        '<div class="faq-item punk-row" data-faq="' + i + '">' +
          '<button type="button" class="faq-q" aria-expanded="false">' +
            "<span>" + pair[0] + '</span><span class="faq-icon" aria-hidden="true">+</span>' +
          "</button>" +
          '<div class="faq-a"><div class="faq-a-inner"><p>' + pair[1] + "</p></div></div>" +
        "</div>"
      );
    }).join("");
    faqList.addEventListener("click", function(e) {
      const btn = e.target.closest(".faq-q");
      if (!btn) return;
      const item = btn.closest(".faq-item");
      const open = item.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function buildRules() {
    if (!fullRulesEl) return;
    var KEYS = ["2027/1/8 00:00 至 1/22 00:00", "5 USDC 或 5 USDT", "不会扣除，可随时转出", "72 小时内", "2027/1/25 00:00", "1 美元", "30 天", "不自动续费"];
    function emphasize(text) {
      var out = text;
      KEYS.forEach(function(k) { out = out.split(k).join("<b>" + k + "</b>"); });
      return out;
    }
    fullRulesEl.innerHTML = '<ol class="modal-list">' + FULL_RULES.map(function(pair, i) {
      var n = (i + 1 < 10 ? "0" : "") + (i + 1);
      return '<li class="modal-item"><span class="modal-item-n" aria-hidden="true">' + n + '</span><div class="modal-item-c"><h3>' + pair[0] + "</h3><p>" + emphasize(pair[1]) + "</p></div></li>";
    }).join("") + "</ol>";
  }

  function openFaq(index) {
    const items = faqList ? faqList.querySelectorAll(".faq-item") : [];
    items.forEach(function(el, i) {
      const on = i === index;
      el.classList.toggle("is-open", on);
      const btn = el.querySelector(".faq-q");
      if (btn) btn.setAttribute("aria-expanded", on ? "true" : "false");
    });
  }

  var modalLastFocus = null;
  var modalCloseTimer = 0;
  function openModal() {
    if (!rulesModal) return;
    clearTimeout(modalCloseTimer);
    modalLastFocus = document.activeElement;
    rulesModal.hidden = false;
    rulesModal.setAttribute("aria-hidden", "false");
    void rulesModal.offsetWidth;
    rulesModal.classList.add("is-open");
    var dm = rulesModal.querySelector(".modal-donut-img");
    if (dm && !dm.getAttribute("src")) dm.setAttribute("src", dm.getAttribute("data-src"));
    var c = document.getElementById("closeRules");
    if (c) c.focus({ preventScroll: true });
  }
  function closeModal() {
    if (!rulesModal || rulesModal.hidden) return;
    rulesModal.classList.remove("is-open");
    rulesModal.setAttribute("aria-hidden", "true");
    clearTimeout(modalCloseTimer);
    modalCloseTimer = setTimeout(function() { rulesModal.hidden = true; }, 280);
    if (modalLastFocus && modalLastFocus.focus) modalLastFocus.focus({ preventScroll: true });
  }
  document.getElementById("openRules") && document.getElementById("openRules").addEventListener("click", openModal);
  document.getElementById("closeRules") && document.getElementById("closeRules").addEventListener("click", closeModal);
  document.getElementById("okRules") && document.getElementById("okRules").addEventListener("click", closeModal);
  document.getElementById("goRules") && document.getElementById("goRules").addEventListener("click", function() {
    closeModal();
    var target = document.getElementById(currentState === "intro" ? "cta" : "hero");
    if (!target) return;
    var top = target.getBoundingClientRect().top + (window.scrollY || 0);
    try { window.scrollTo({ top: top, behavior: reduceMotion ? "auto" : "smooth" }); }
    catch (e) { window.scrollTo(0, top); }
  });
  document.querySelectorAll("[data-open-rules]").forEach(function(btn) { btn.addEventListener("click", openModal); });
  rulesModal && rulesModal.addEventListener("click", function(e) {
    if (e.target === rulesModal) closeModal();
  });
  document.addEventListener("keydown", function(e) {
    if (e.key === "Escape") {
      closeModal();
      toggleSwitcher(false);
    }
  });

  document.querySelectorAll(".prompt").forEach(function(btn) {
    btn.addEventListener("click", function() {
      const text = btn.getAttribute("data-copy") || "";
      const done = function() {
        btn.classList.add("is-copied");
        const a = btn.querySelector(".prompt-a");
        if (a) a.textContent = "已复制 ✓";
        setTimeout(function() {
          btn.classList.remove("is-copied");
          if (a) a.textContent = "复制";
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(done);
      } else done();
    });
  });

  petActor && petActor.addEventListener("click", function(e) {
    e.preventDefault();
    triggerBounce();
  });

  /* ---- Status Card & State Switcher (PRODUCT-6134) ---- */
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function formatHMS(sec) {
    sec = Math.max(0, sec | 0);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return pad2(h) + ":" + pad2(m) + ":" + pad2(s);
  }
  function formatMS(sec) {
    sec = Math.max(0, sec | 0);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return pad2(m) + ":" + pad2(s);
  }

  function formatCountdownHtml(mode) {
    if (mode === "72h") {
      if (sub24hOn) {
        return '<span class="status-countdown-dot" aria-hidden="true"></span>' +
          '<span>剩余 <strong id="cdVal">' + formatHMS(countdown72RemainingSec) + '</strong> · 下单截止 1/12 18:00 (UTC+8)</span>';
      }
      return '<span class="status-countdown-dot" aria-hidden="true"></span>' +
        '<span>剩余 <strong id="cdVal">2 天 14 小时</strong> · 下单截止 1/14 18:00 (UTC+8)</span>';
    }
    if (mode === "30m") {
      return '<span class="status-countdown-dot" aria-hidden="true"></span>' +
        '<span>付款剩余 <strong id="cdVal">' + formatMS(countdown30RemainingSec) + '</strong> · 超时将释放名额</span>';
    }
    return "";
  }

  function tickCountdowns() {
    if (countdown72RemainingSec > 1) countdown72RemainingSec--;
    if (countdown30RemainingSec > 1) countdown30RemainingSec--;
    const cdEl = document.getElementById("cdVal");
    if (!cdEl) return;
    const mode = statusCardEl && statusCardEl.getAttribute("data-cd-mode");
    if (mode === "72h" && sub24hOn) {
      cdEl.textContent = formatHMS(countdown72RemainingSec);
    } else if (mode === "30m") {
      cdEl.textContent = formatMS(countdown30RemainingSec);
    }
  }
  setInterval(tickCountdowns, 1000);

  function syncRailForState() {
    const list = getActiveScreens();
    const howLink = document.querySelector('#chapterRail a[data-nav-id="how"]');
    if (howLink) howLink.hidden = (currentState !== "intro");
    let visibleIdx = 0;
    document.querySelectorAll("#chapterRail a").forEach(function(a) {
      if (a.hidden) return;
      a.setAttribute("data-nav", String(visibleIdx));
      const sp = a.querySelector("span");
      if (sp) sp.textContent = "0" + (visibleIdx + 1);
      visibleIdx++;
    });
    if (topCtaEl) {
      topCtaEl.setAttribute("href", currentState === "intro" ? "#how" : "#hero");
      topCtaEl.textContent = currentState === "intro" ? "立即参加" : "查看状态";
    }
    if (finaleCtaEl) {
      finaleCtaEl.setAttribute("href", currentState === "intro" ? "#how" : "#hero");
      finaleCtaEl.textContent = currentState === "intro" ? "立即参加" : "回到我的状态";
    }
    if (gsapOk && typeof ScrollTrigger !== "undefined") {
      try { ScrollTrigger.refresh(); } catch (e) {}
    }
    updateHud(frozen ? Math.min(freezeIdx, list.length - 1) : getProgress());
  }

  function renderStepperHtml(vis) {
    if (!vis || !vis.step) return "";
    const steps = [
      { n: 1, label: "入金 ≥5U" },
      { n: 2, label: "付 $1" },
      { n: 3, label: "开通 30 天" }
    ];
    return '<div class="status-progress" aria-label="开通进度">' + steps.map(function(st) {
      let cls = "sp-seg";
      if (vis.step > st.n) {
        cls += " is-done";
      } else if (vis.step === st.n) {
        cls += vis.warn ? " is-warn" : " is-active";
      }
      return '<div class="' + cls + '">' +
        '<span class="sp-bar" aria-hidden="true"></span>' +
        '<span class="sp-label">' + st.label + '</span>' +
      '</div>';
    }).join("") + '</div>';
  }

  function renderStatusCard() {
    if (!statusCardEl) return;
    const isIntro = currentPrimary === "intro";
    document.body.classList.toggle("is-logged-state", !isIntro);
    if (heroIntroView) heroIntroView.hidden = !isIntro;
    if (heroStatusView) heroStatusView.hidden = isIntro;

    const pDef = getPrimaryDef(currentPrimary);
    if (statePillLabelEl && isIntro) {
      statePillLabelEl.textContent = pDef.pillLabel;
    }
    if (typeof renderDrawerSubs === "function") renderDrawerSubs();

    if (isIntro) {
      statusCardEl.innerHTML = "";
      statusCardEl.removeAttribute("data-cd-mode");
      statusCardEl.removeAttribute("data-accent");
      document.body.removeAttribute("data-state-accent");
      setPetClip(0);
      syncRailForState();
      if (!frozen) Object.assign(petPos, poseForActiveIndex(0));
      return;
    }

    const subs = pDef.substates || [];
    const activeSubKey = currentSubMap[currentPrimary] || (subs[0] && subs[0].key);
    const activeSub = subs.find(function(s) { return s.key === activeSubKey; }) || subs[0];
    const defId = activeSub ? activeSub.defId : currentState;
    currentState = defId;
    if (activeSub && activeSub.reason) {
      currentReasonMap[defId] = activeSub.reason;
    }

    const def = STATUS_DEFS[defId];
    if (!def) return;
    const vis = STATE_VISUALS[defId] || { accent: "violet", clip: 0, step: 0 };

    let activeReason = null;
    if (def.reasons && def.reasons.length) {
      const rid = currentReasonMap[defId] || def.reasons[0].id;
      activeReason = def.reasons.find(function(r) { return r.id === rid; }) || def.reasons[0];
    }

    const title = (activeReason && activeReason.title) || def.title || "";
    const desc = (activeReason && activeReason.desc) || def.desc || "";
    const actions = (activeReason && activeReason.actions) || def.actions || [];
    const cdMode = (activeReason && activeReason.countdown !== undefined) ? activeReason.countdown : (def.countdown || null);
    const showLowStock = !!(def.allowLowStock && lowStockOn);

    statusCardEl.setAttribute("data-accent", vis.accent);
    document.body.setAttribute("data-state-accent", vis.accent);
    setPetClip(vis.clip);

    if (cdMode) statusCardEl.setAttribute("data-cd-mode", cdMode);
    else statusCardEl.removeAttribute("data-cd-mode");

    let html = "";
    html += '<div class="status-head">';
    html += '<div class="status-state"><span class="status-dot" aria-hidden="true"></span><span class="status-label">' + def.badge + '</span></div>';
    html += '<div class="status-head-right">';
    if (showLowStock) {
      html += '<span class="status-lowstock"><i aria-hidden="true"></i>即将售罄</span>';
    }
    if (vis.step > 0) {
      const stepNum = Math.min(vis.step, 3);
      html += '<span class="status-step-num">0' + stepNum + ' / 03</span>';
    }
    html += '</div></div>';

    html += '<div class="status-body">';
    html += '<h2 class="status-title">' + title + '</h2>';
    html += '<p class="status-desc">' + desc + '</p>';
    html += '</div>';

    html += renderStepperHtml(vis);

    const hasInfo = !!(def.orderId || def.expiry || cdMode);
    if (hasInfo) {
      html += '<div class="status-info">';
      if (def.orderId) {
        html += '<div class="status-meta">' +
          '<span class="status-meta-k">订单号</span>' +
          '<span class="status-meta-right">' +
            '<span class="status-meta-val">' + def.orderId + '</span>' +
            '<button type="button" class="status-copy-btn" data-copy-order="' + def.orderId + '">复制订单号</button>' +
          '</span>' +
        '</div>';
      }
      if (def.expiry) {
        html += '<div class="status-meta">' +
          '<span class="status-meta-k">会员到期时间</span>' +
          '<span class="status-meta-val">' + def.expiry + '</span>' +
        '</div>';
      }
      if (cdMode) {
        html += '<div class="status-countdown">' + formatCountdownHtml(cdMode) + '</div>';
      }
      html += '</div>';
    }

    if (actions.length) {
      const pairCls = actions.length > 1 ? " is-pair" : " is-single";
      html += '<div class="status-actions' + pairCls + '">';
      actions.forEach(function(act, i) {
        const cls = act.primary ? "btn-primary" : "status-btn-sec";
        html += '<button type="button" class="' + cls + '" data-act-idx="' + i + '">' + act.label + '</button>';
      });
      html += '</div>';
    }
    html += '<p class="status-feedback" id="statusFeedback"></p>';

    statusCardEl.innerHTML = html;

    const copyOrderBtn = statusCardEl.querySelector("[data-copy-order]");
    if (copyOrderBtn) {
      copyOrderBtn.addEventListener("click", function() {
        const val = copyOrderBtn.getAttribute("data-copy-order") || "";
        const done = function() {
          copyOrderBtn.textContent = "已复制 ✓";
          setTimeout(function() { copyOrderBtn.textContent = "复制订单号"; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(done).catch(done);
        } else done();
      });
    }

    statusCardEl.querySelectorAll("[data-act-idx]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        const act = actions[Number(btn.getAttribute("data-act-idx"))];
        if (!act) return;
        if (act.action === "rules") { openModal(); return; }
        if (act.action && act.action.indexOf("goto:") === 0) {
          setState(act.action.slice(5), { scrollTop: false });
          return;
        }
        const fb = document.getElementById("statusFeedback");
        if (fb && act.feedback) fb.textContent = act.feedback;
      });
    });

    syncRailForState();
    if (!frozen) Object.assign(petPos, poseForActiveIndex(0));
  }

  function setState(id, opts) {
    opts = opts || {};
    const mapped = LEGACY_TO_PRIMARY[id] || { primary: "intro" };
    currentPrimary = mapped.primary;
    if (mapped.sub) {
      currentSubMap[currentPrimary] = mapped.sub;
    }
    if (currentPrimary === "intro") {
      currentState = "intro";
    } else {
      const pDef = getPrimaryDef(currentPrimary);
      const subObj = (pDef.substates || []).find(function(s) { return s.key === currentSubMap[currentPrimary]; }) || (pDef.substates && pDef.substates[0]);
      currentState = subObj ? subObj.defId : "deposit";
      if (subObj && subObj.reason) currentReasonMap[currentState] = subObj.reason;
      if (opts.reason && STATUS_DEFS[currentState] && STATUS_DEFS[currentState].reasons) {
        currentReasonMap[currentState] = opts.reason;
      }
    }
    if (typeof opts.lowStock === "boolean") {
      lowStockOn = opts.lowStock;
      if (toggleLowStockEl) toggleLowStockEl.checked = lowStockOn;
    }
    if (typeof opts.sub24h === "boolean") {
      sub24hOn = opts.sub24h;
      if (toggleSub24hEl) toggleSub24hEl.checked = sub24hOn;
    }
    renderStatusCard();
    if (opts.scrollTop !== false) {
      window.scrollTo({ top: 0, behavior: opts.instant ? "instant" : (reduceMotion ? "auto" : "smooth") });
    }
    if (opts.updateUrl && window.history && window.history.replaceState) {
      try {
        const u = new URL(window.location.href);
        if (currentPrimary === "intro") u.searchParams.delete("state");
        else u.searchParams.set("state", currentPrimary);
        window.history.replaceState(null, "", u.toString());
      } catch (e) {}
    }
  }

  function toggleSwitcher(open) {
    if (!stateDrawerEl || !statePillEl) return;
    const next = typeof open === "boolean" ? open : stateDrawerEl.hidden;
    stateDrawerEl.hidden = !next;
    statePillEl.setAttribute("aria-expanded", next ? "true" : "false");
  }

  function activeSubFor(pDef) {
    const subs = pDef.substates || [];
    const key = currentSubMap[pDef.id] || (subs[0] && subs[0].key);
    return subs.find(function(s) { return s.key === key; }) || subs[0] || null;
  }

  function renderDrawerSubs() {
    if (!stateGroupsEl) return;
    const box = stateGroupsEl.querySelector(".state-subs");
    if (!box) return;
    const pDef = getPrimaryDef(currentPrimary);
    const subs = pDef.substates || [];
    const activeSub = activeSubFor(pDef);
    let html = "";
    if (subs.length > 1) {
      html += '<p class="state-subs-k">' + pDef.label + ' · 子状态</p><div class="state-subs-row">';
      subs.forEach(function(s) {
        const on = activeSub && s.key === activeSub.key;
        html += '<button type="button" class="state-sub' + (on ? " is-active" : "") + '" data-drawer-sub="' + s.key + '">' + s.label + '</button>';
      });
      html += '</div>';
    }
    const defId = activeSub ? activeSub.defId : null;
    const def = defId ? STATUS_DEFS[defId] : null;
    if (def && def.reasons && def.reasons.length && defId !== "not-started") {
      const rid = currentReasonMap[defId] || def.reasons[0].id;
      html += '<p class="state-subs-k">' + (activeSub ? activeSub.label : "") + ' · 原因</p><div class="state-subs-row">';
      def.reasons.forEach(function(r) {
        html += '<button type="button" class="state-sub' + (r.id === rid ? " is-active" : "") + '" data-drawer-reason="' + r.id + '" data-drawer-def="' + defId + '">' + r.label + '</button>';
      });
      html += '</div>';
    }
    box.innerHTML = html;
    box.hidden = !html;
    stateGroupsEl.querySelectorAll(".state-opt").forEach(function(btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-state-id") === currentPrimary);
    });
    if (statePillLabelEl && currentPrimary !== "intro") {
      let lab = pDef.pillLabel;
      if (activeSub && subs.length > 1) lab += " · " + activeSub.label;
      statePillLabelEl.textContent = lab;
    }
  }

  function buildStateSwitcher() {
    if (!stateGroupsEl) return;
    stateGroupsEl.innerHTML = '<div class="state-list-7">' +
      PRIMARY_STATES.map(function(st, idx) {
        return '<button type="button" class="state-opt' + (st.id === currentPrimary ? " is-active" : "") + '" data-state-id="' + st.id + '">' +
          '<span class="state-opt-idx">0' + (idx + 1) + '</span>' +
          '<span class="state-opt-name">' + st.label + '</span>' +
        '</button>';
      }).join("") +
      '</div><div class="state-subs" hidden></div>';

    stateGroupsEl.addEventListener("click", function(e) {
      const sub = e.target.closest("[data-drawer-sub]");
      if (sub) {
        currentSubMap[currentPrimary] = sub.getAttribute("data-drawer-sub");
        renderStatusCard();
        renderDrawerSubs();
        return;
      }
      const rs = e.target.closest("[data-drawer-reason]");
      if (rs) {
        currentReasonMap[rs.getAttribute("data-drawer-def")] = rs.getAttribute("data-drawer-reason");
        renderStatusCard();
        renderDrawerSubs();
        return;
      }
      const btn = e.target.closest(".state-opt");
      if (!btn) return;
      const id = btn.getAttribute("data-state-id");
      const pDef = getPrimaryDef(id);
      setState(id, { updateUrl: true });
      renderDrawerSubs();
      if (!pDef.substates || pDef.substates.length <= 1) toggleSwitcher(false);
    });

    statePillEl && statePillEl.addEventListener("click", function() { renderDrawerSubs(); toggleSwitcher(); });
    stateDrawerCloseEl && stateDrawerCloseEl.addEventListener("click", function() { toggleSwitcher(false); });
    toggleLowStockEl && toggleLowStockEl.addEventListener("change", function() {
      lowStockOn = !!toggleLowStockEl.checked;
      renderStatusCard();
    });
    toggleSub24hEl && toggleSub24hEl.addEventListener("change", function() {
      sub24hOn = !!toggleSub24hEl.checked;
      renderStatusCard();
    });
    const heroCheckOrder = document.getElementById("heroCheckOrder");
    if (heroCheckOrder) {
      heroCheckOrder.addEventListener("click", function() {
        setState("deposit", { updateUrl: true });
        renderDrawerSubs();
      });
    }
    renderDrawerSubs();
  }

  /* ---- HUD / reveals ---- */
  function updateHud(p) {
    const list = getActiveScreens();
    const pct = (p / Math.max(1, list.length - 1)) * 100;
    if (railFill) railFill.style.height = pct + "%";
    if (telDepth) telDepth.textContent = "DEPTH " + pct.toFixed(1) + "%";
    const idx = Math.round(p);
    document.querySelectorAll("#chapterRail a").forEach(function(a) {
      if (a.hidden) return;
      a.classList.toggle("is-active", Number(a.getAttribute("data-nav")) === idx);
    });
    list.forEach(function(s, n) {
      const sec = document.getElementById(s.id);
      if (!sec) return;
      const on = Math.abs(n - p) < 0.72;
      sec.classList.toggle("is-inview", on);
      if (on) {
        sec.querySelectorAll(".reveal").forEach(function(el) {
          el.classList.add("is-shown");
        });
      }
    });
  }

  function setupReveals() {
    /* v78: no scroll-driven opacity fades. Every screen's copy is painted at full
       opacity as soon as it scrolls into view, so mid-scroll text is never gray. */
    document.querySelectorAll(".reveal, .price, .finale-price, .ladder .num").forEach(function(el) {
      el.classList.add("is-shown");
      el.style.removeProperty("opacity");
      el.style.removeProperty("visibility");
      el.style.removeProperty("transform");
    });
  }

  /* ---- Animated WebP clip switcher ---- */
  var activeClip = -1;
  var pendingClip = -1;
  var morphBusy = false;
  var clipToken = 0;
  var warmed = {};
  function setPetClip(idx, opts) {
    idx = Math.max(0, Math.min(5, idx | 0));
    opts = opts || {};
    if (idx === pendingClip) return;
    if (idx === activeClip) {
      if (pendingClip >= 0) { clipToken++; pendingClip = -1; }
      return;
    }
    var next = petClips[idx];
    if (!next) return;
    var ds = next.getAttribute("data-src"); if (!next.getAttribute("src") && ds) next.setAttribute("src", ds);
    var token = ++clipToken;
    pendingClip = idx;
    var doMorph = !opts.instant && !reduceMotion && activeClip >= 0 && petRig && !document.body.classList.contains("is-intro");

    function swap() {
      if (token !== clipToken) return;
      next.classList.add("is-active");
      for (var i = 0; i < petClips.length; i++) {
        if (i === idx) continue;
        petClips[i].classList.remove("is-active");
        if (petClips[i].getAttribute("src")) petClips[i].removeAttribute("src");
      }
      activeClip = idx;
      pendingClip = -1;
      warmNeighbors(idx);
    }

    function show() {
      if (token !== clipToken) return;
      if (!doMorph) { swap(); return; }
      morphBusy = true;
      petRig.classList.add("is-morphing");
      petRig.dataset.morphPhase = "in";
      petRig.dataset.morphDir = String(idx > activeClip ? 1 : -1);
      setTimeout(function () {
        if (token !== clipToken) return;
        swap();
        petRig.dataset.morphPhase = "out";
        setTimeout(function () {
          delete petRig.dataset.morphPhase;
          delete petRig.dataset.morphDir;
          morphBusy = false;
          if (petRig) petRig.classList.remove("is-morphing");
        }, 130);
      }, 90);
    }

    if (next.complete && next.naturalWidth > 0) show();
    else if (next.decode) next.decode().then(show, show);
    else next.addEventListener("load", show, { once: true });
  }
  function warmNeighbors(idx) {
    [idx + 1, idx - 1].forEach(function (j) {
      if (j < 0 || j > 5 || warmed[j]) return;
      var el = petClips[j];
      var url = el && (el.getAttribute("data-src") || el.getAttribute("src"));
      if (!url) return;
      warmed[j] = true;
      try { fetch(url, { credentials: "same-origin" }).then(function (r) { return r.blob(); }).catch(function () {}); } catch (e) {}
    });
  }
  function syncPetFace() {
    setPetClip(clipForActiveIndex(frozen ? freezeIdx : Math.round(scrollProgress)));
  }

  /* ---- Freeze API for screenshots ---- */
  function freezePet(idx) {
    if (typeof skipIntro === "function") skipIntro(true);
    const list = getActiveScreens();
    frozen = true;
    freezeIdx = Math.max(0, Math.min(list.length - 1, idx | 0));
    const pose = poseForActiveIndex(freezeIdx);
    Object.assign(petPos, pose);
    scrollProgress = freezeIdx;
    scrollVel = 0;
    bounce.active = false;
    updateHud(freezeIdx);
    var sid = list[freezeIdx].id;
    var sec = document.getElementById(sid);
    if (sec) {
      sec.querySelectorAll(".reveal").forEach(function(el) {
        el.classList.add("is-shown");
      });
    }
    renderPet();
    drawNebula(performance.now());
    drawStars(performance.now());
    if (petRig) { petRig.style.mixBlendMode = "normal"; petRig.style.filter = "none"; petRig.style.opacity = "1"; }
    setPetClip(clipForActiveIndex(freezeIdx), { instant: true });
    document.body.classList.toggle("is-hero", freezeIdx === 0);
    syncPetFace();
  }

  function unfreezePet() {
    frozen = false;
  }

  /* ---- Main loop ---- */
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    breath += dt;

    const sy = window.scrollY || 0;
    scrollVel = scrollVel * 0.82 + (sy - lastScrollY) * 0.18;
    lastScrollY = sy;

    if (!frozen) {
      scrollProgress = getProgress();
      const target = targetFromProgress(scrollProgress);
      const k = reduceMotion ? 1 : 1 - Math.exp(-6.4 * dt);
      petPos.x += (target.x - petPos.x) * k;
      petPos.y += (target.y - petPos.y) * k;
      petPos.scale += (target.scale - petPos.scale) * k;
      petPos.sx = (petPos.sx || 1) + ((target.sx || 1) - (petPos.sx || 1)) * k;
      petPos.sy = (petPos.sy || 1) + ((target.sy || 1) - (petPos.sy || 1)) * k;
      petPos.rx += (target.rx - petPos.rx) * k;
      petPos.ry += (target.ry - petPos.ry) * k;
      petPos.rz += (target.rz - petPos.rz) * k;
      petPos.halo = target.halo;
      petPos.form = target.form;
      updateHud(scrollProgress);
    }

    if (bounce.active) {
      bounce.t += dt * 1.6;
      if (bounce.t > 2.2) bounce.active = false;
    }

    renderPet();
    if (!reduceMotion) {
      drawNebula(ts);
      drawStars(ts);
      drawTrail(dt);
    } else {
      drawNebula(ts);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener("pointermove", function(e) {
    pointer.x = e.clientX / Math.max(1, window.innerWidth);
    pointer.y = e.clientY / Math.max(1, window.innerHeight);
  }, { passive: true });

  window.addEventListener("resize", function() {
    buildStars();
    resizeNebula();
  });

  // Init
  buildFaq();
  buildRules();
  buildStateSwitcher();
  buildStars();
  resizeNebula();
  setPetClip(0);
  setupReveals();

  // Check URL ?state=<id>
  try {
    const qs = new URLSearchParams(window.location.search);
    const initState = qs.get("state");
    const initReason = qs.get("reason");
    const initLow = qs.get("lowStock") === "1" ? true : undefined;
    if (initState) {
      setState(initState, { reason: initReason || undefined, lowStock: initLow, instant: true, scrollTop: false });
    } else if (initLow) {
      lowStockOn = true;
      if (toggleLowStockEl) toggleLowStockEl.checked = true;
    }
    if (!initState) {
      syncRailForState();
    }
  } catch (e) {
    syncRailForState();
  }

  document.getElementById("hero") && document.getElementById("hero").classList.add("is-inview");
  Object.assign(petPos, poseForActiveIndex(0));
  petPrev.x = petPos.x; petPrev.y = petPos.y;
  updateHud(0);
  drawNebula(performance.now());
  renderPet();
  requestAnimationFrame(frame);

  document.querySelectorAll(".screen-hero .reveal, .screen-cta .reveal").forEach(function(el) {
    el.classList.add("is-shown");
  });

  /* ---- Opening intro: 3D mist video handoff ---- */
  var introStage = document.getElementById("introStage");
  var introVideo = document.getElementById("introVideo");
  var introSkipBtn = document.getElementById("introSkip");
  var introDone = false;
  var introFallback = 0;
  var introRaf = 0;

  function finishIntro(immediate, instantReveal) {
    if (introDone) return;
    introDone = true;
    if (introFallback) clearTimeout(introFallback);
    if (introRaf) cancelAnimationFrame(introRaf);
    var b = document.body;
    if (instantReveal) b.classList.add("intro-instant");
    b.classList.remove("is-intro");
    b.classList.remove("is-intro-active");
    b.classList.remove("is-revealing");
    b.classList.add("is-hero-revealed");
    setPetClip(0, { instant: true });
    if (introStage) {
      if (immediate) {
        introStage.style.transition = "none";
        introStage.style.display = "none";
      }
      introStage.classList.add("is-done");
      introStage.setAttribute("aria-hidden", "true");
    }
    setTimeout(function () {
      if (introVideo) { try { introVideo.pause(); } catch (e) {} }
      if (introStage) {
        introStage.style.display = "none";
        if (introStage.parentNode) introStage.parentNode.removeChild(introStage);
      }
    }, immediate ? 0 : 1050);
    setTimeout(function () {
      b.classList.add("hero-reveal-done");
      b.classList.remove("intro-instant");
    }, instantReveal ? 60 : 1300);
  }
  function skipIntro(immediate) { finishIntro(true, true); }

  function watchIntroTime() {
    if (introDone || !introVideo) return;
    var d = introVideo.duration;
    if (d && isFinite(d) && introVideo.currentTime >= d - 0.95) { finishIntro(false, false); return; }
    introRaf = requestAnimationFrame(watchIntroTime);
  }

  function runIntro() {
    if (!introStage || !introVideo || reduceMotion) { finishIntro(true, true); return; }
    document.body.classList.add("is-intro-active");
    introVideo.addEventListener("timeupdate", function () {
      if (introVideo.duration && introVideo.currentTime >= introVideo.duration - 0.95) finishIntro(false, false);
    });
    introVideo.addEventListener("ended", function () { finishIntro(false, false); });
    introVideo.addEventListener("error", function () { finishIntro(false, false); });
    var src = introVideo.querySelector("source");
    if (src) src.addEventListener("error", function () { finishIntro(false, false); });
    if (introSkipBtn) introSkipBtn.addEventListener("click", function (e) { e.stopPropagation(); finishIntro(true, true); });
    introStage.addEventListener("click", function () { finishIntro(true, true); });
    introStage.addEventListener("touchmove", function () { finishIntro(true, true); }, { passive: true });
    window.addEventListener("wheel", function () { if (!introDone) finishIntro(true, true); }, { passive: true });
    window.addEventListener("keydown", function (e) {
      if (!introDone && (e.key === "Escape" || e.key === " " || e.key === "Spacebar" || e.code === "Space")) finishIntro(true, true);
    });
    introFallback = setTimeout(function () { finishIntro(false, false); }, 4200);
    introRaf = requestAnimationFrame(watchIntroTime);
    try {
      var p = introVideo.play();
      if (p && p.catch) p.catch(function () { finishIntro(false, false); });
    } catch (e) {
      finishIntro(false, false);
    }
  }

  var noIntro = true; /* v85: pet intro disabled */
  if (noIntro) finishIntro(true, true);
  else runIntro();

  window.__v11 = {
    freezePet: freezePet,
    unfreezePet: unfreezePet,
    openFaq: openFaq,
    openModal: openModal,
    closeModal: closeModal,
    finishIntro: finishIntro,
    skipIntro: skipIntro,
    setState: setState,
    toggleSwitcher: toggleSwitcher,
    getActiveScreens: getActiveScreens,
    KEYFRAMES: KEYFRAMES,
    glOk: !!glState
  };
})();
