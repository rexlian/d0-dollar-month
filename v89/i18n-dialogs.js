/* Every word the dialogs show, in one place per language. Loaded after i18n.js. */
(() => {
  "use strict";
  const D = {
    "zh-CN": {
      close: "关闭", back: "返回", copy: "复制", copied: "已复制",
      rail: ["开通 30 天 D0", "第 1 步，入金", "第 2 步，支付 $1", "已开通"],
      left: "下单剩余", fee: "活动费", feeV: "$1.00，另付", renew: "自动续费", off: "关闭", orderNo: "订单号",
      product: "30 天 D0", low: "名额紧张",
      loginTitle: "登录确认资格", loginLead: "活动期内注册的新用户可参加。已参加的账号会直接打开订单。",
      loginInK: "转入自己的钱包", loginInV: "至少 5 USDC 或 USDT",
      loginBtn: "登录", loginBusy: "正在登录",
      depTitle: "转入至少 5 USDC 或 USDT", depLead: "钱留在自己的钱包，不扣款，随时可转出。",
      depHowK: "转入方式", depHowV: "外部单笔转入",
      depBtn: "去钱包入金", depDone: "我已入金", depBusy: "正在查询",
      which: "哪些算入金",
      whichYes: ["从交易所或外部钱包，单笔转入至少 5 枚"], whichNo: ["多笔小额累计", "Donut 账号之间划转"],
      missTitle: "暂未查到入金", missText: "转账可能还在路上。请核对网络，并确认单笔满 5 枚。",
      walTitle: "转入 Donut 钱包", walLead: "从外部钱包或交易所单笔转入至少 5 {token}。",
      tokenAria: "币种", netAria: "网络", addrK: "{net} 收款地址", addrCopy: "复制地址",
      walNote: "仅支持 {net} 网络的 {token}，选错网络可能无法到账。演示地址，请勿真实转账。",
      liveWait: "等待到账", liveBusy: "到账确认中", liveDone: "已到账 5.00 {token}",
      walBtn: "模拟转入 5 {token}",
      payTitle: "支付 $1 开通", payLead: "入金已到账。活动费在 Infini 用加密货币另付。",
      payIn: "已到账", payBtn: "去 Infini 支付 $1", payBusy: "正在打开 Infini",
      infTitle: "Infini 收银台", infLead: "付款后返回活动页，系统会自动确认并开通。", infDue: "应付金额", infWith: "付款币种", infLeft: "付款剩余",
      infNote: "演示收银台，不会真实扣款。", infBtn: "我已付款",
      cfTitle: "正在确认付款", cfLead: "通常 1 到 3 分钟，请勿重复付款。关掉窗口也不影响。",
      acTitle: "正在开通 30 天 D0", acLead: "付款已确认，几秒内完成。",
      tkIn: "入金到账", tkPay: "确认付款", tkOn: "开通 30 天 D0", tkNow: "进行中", tkOk: "完成",
      okTitle: "30 天 D0 已开通", okLead: "入金还在你的钱包里，随时可转出。到期不自动续费。",
      okBtn: "开始使用 D0", okClose: "完成", okToast: "演示原型，正式版会打开 D0",
      rulesTitle: "活动规则", rulesBtn: "去参加", rulesClose: "关闭",
      rules: {
        yes: "可以", no: "不可以",
        facts: [["转入自己钱包", "至少 5 枚", "USDC 或 USDT"], ["另付活动费", "$1", "加密货币支付"], ["开通", "30 天 D0", "不自动续费"]],
        timeTitle: "2027 年活动时间",
        dates: ["开始报名", "新用户报名截止", "最晚下单"],
        groups: [
          { id: "who", title: "谁可以参加", items: [["yes", "活动期内<b>注册的新用户</b>，每个账号限一次"], ["no", "持有 Pro、曾付费订阅，或用过 7 天试用的账号"]] },
          { id: "deposit", title: "怎样算入金", items: [["yes", "从外部钱包或交易所转入 Donut 钱包，<b>单笔到账至少 5 USDC 或 USDT</b>"], ["no", "多笔合并，或 Donut 账号之间转账"], ["info", "入金不会扣除，可随时转出。转账可能产生网络费"]] },
          { id: "time", title: "什么时候下单", items: [["info", "<b>注册后 72 小时内</b>完成入金和下单。例如 {exFrom} 注册，{exDeadline} 截止"], ["info", "名额有限，入金后也可能售罄。售罄时入金仍在你的钱包里，不会扣费"]] },
          { id: "after", title: "付款之后", items: [["info", "$1 在 Infini 用加密货币另付，付款确认后开通 30 天 D0"], ["info", "到期<b>不自动续费</b>，没有催款和宽限扣费"], ["info", "购买后不能再领取 7 天试用"]] }
        ],
        help: "付款后没有开通，请回到活动页登录查看订单，切勿重复付款。订单显示需要处理时，凭订单号联系支持团队。"
      },
      netCopied: "已复制收款地址", variant: "原因",
      signupClosed: ["新用户报名已截止", "你的 72 小时窗口仍有效，可以继续。"],
      lowStock: ["名额即将售罄", "如果售罄，入金仍在你的钱包里。"],
      status: {
        lookup: { tag: "订单查询", title: "登录查看订单", desc: "用参加活动的账号登录，查看入金、订单和开通状态。", act: ["登录", "返回"] },
        "no-order": { tag: "未查到订单", title: "这个账号没有活动订单", desc: "可以现在参加，或换一个账号查看。", act: ["返回活动页", "切换账号"] },
        "login-incomplete": { tag: "登录未完成", title: "登录中断了", desc: "授权被取消或已过期。钱包资金和活动进度不受影响。", act: ["重新登录", "返回"] },
        ineligible: { tag: "不可参加", title: "这个账号不能参加", desc: "活动仅限活动期内注册的新用户。", act: ["查看活动规则"], reasons: {
          "registered-early": { title: "注册时间早于活动开始", desc: "活动仅限活动期内注册的新用户，不需要为此入金。", rows: [["可参加的注册时间", "{signupFrom} 至 {signupTo}"]] },
          "expired-72h": { title: "72 小时下单时间已过", desc: "注册后 72 小时内没有完成入金和下单。已转入的钱仍在你的钱包里。" },
          "already-purchased": { title: "这个账号已经参加过", desc: "每个账号限一次。原订单和 30 天 D0 随时可查。", act: "查看订单" },
          "active-pro": { title: "Pro 账号不参加本次活动", desc: "你现有的 Pro 权益和有效期不受影响，不需要为此入金。" },
          "active-trial": { title: "正在使用 7 天试用", desc: "试用不能和 $1 活动叠加。你的试用照常使用，不需要为此入金。" },
          "past-paid-or-trial": { title: "账号有付费或试用记录", desc: "活动仅限没有付费或试用过的新用户，不需要为此入金。" },
          "account-restricted": { title: "账号暂时受限", desc: "目前无法确认资格，请先不要入金。客服可以帮你核对。", act: "联系客服", fb: "演示原型，正式版会打开客服对话" } } },
        deposit: { tag: "待入金", title: "转入至少 5 USDC 或 USDT", desc: "从外部钱包或交易所单笔转入。钱留在自己的钱包，随时可转出。", act: ["去入金", "我已入金"] },
        "wallet-preparing": { tag: "准备中", title: "正在准备你的钱包", desc: "收款地址还没生成，请稍后刷新。", act: ["刷新"], fb: "钱包还在准备，请稍后再试" },
        "deposit-not-found": { tag: "未查到入金", title: "暂未查到入金", desc: "转账可能还在路上。请核对网络，并确认单笔满 5 枚。", act: ["重新查询", "查看收款地址"], fb: "仍未查到，请稍后再试" },
        "deposit-confirming": { tag: "确认中", title: "入金确认中", desc: "已查到你的转账，请勿重复转入。到账后支付 $1 即可开通。", act: ["刷新"] },
        "deposit-invalid": { tag: "未满足条件", title: "这笔入金不算", desc: "钱仍在你的钱包里。", act: ["重新入金"], reasons: {
          "under-amount": { title: "单笔不足 5 枚", desc: "钱仍在你的钱包里。截止前再单笔转入至少 5 枚即可，多笔不合并。", rows: [["实际到账", "4.80 USDC"], ["最低要求", "5.00 USDC"]] },
          "internal-transfer": { title: "站内划转不算入金", desc: "钱仍在你的钱包里。请从外部钱包或交易所单笔转入。", rows: [["这笔来源", "Donut 站内划转"]] },
          "wrong-token": { title: "币种不是 USDC 或 USDT", desc: "这笔资产仍在你的钱包里。请转入至少 5 USDC 或 USDT。", rows: [["这笔币种", "SOL"]] },
          "late-deposit": { title: "到账时已过下单时间", desc: "这笔钱仍在你的钱包里，不会扣费。", act: "查看活动规则" } } },
        "ready-to-pay": { tag: "待下单", title: "入金已到账，可以开通了", desc: "活动费在 Infini 另付，入金不会被扣。", act: ["去 Infini 支付 $1"] },
        "pending-payment": { tag: "待付款", title: "订单还没付款", desc: "超时后订单会关闭，截止前可以重新下单。", act: ["继续付款"] },
        "confirming-payment": { tag: "确认中", title: "正在确认付款", desc: "通常 1 到 3 分钟，请勿重复付款。", act: ["刷新"] },
        "payment-still-confirming": { tag: "确认较慢", title: "付款还在确认", desc: "比平时慢一些，请勿重复付款。也可以凭订单号联系客服。", act: ["刷新"], fb: "仍在确认，请稍后再试" },
        activating: { tag: "开通中", title: "正在开通 30 天 D0", desc: "付款已确认，几秒内完成。", act: ["刷新"] },
        activated: { tag: "已开通", title: "30 天 D0 已生效", desc: "入金还在你的钱包里，随时可转出。到期不自动续费。", act: ["开始使用 D0"], fb: "演示原型，正式版会打开 D0" },
        "order-issue": { tag: "需要处理", title: "订单需要客服处理", desc: "请勿再次付款。", act: ["复制订单号并联系客服"], fb: "订单号已复制。演示原型，正式版会打开客服对话", reasons: {
          underpaid: { title: "付款金额不足", desc: "请勿再次付款。把订单号发给客服，我们来处理。", rows: [["实付", "$0.85"], ["应付", "$1.00"]] },
          "paid-after-expiry": { title: "付款时订单已过期", desc: "请勿再次付款。把订单号发给客服，我们来核对。", rows: [["实付", "$1.00"]] },
          "activation-failed": { title: "已付款，但开通失败", desc: "请勿再次付款。客服会为你补开通或退款。", rows: [["实付", "$1.00"]] },
          "became-pro": { title: "账号已经是 Pro", desc: "活动不能和 Pro 叠加。请勿再次付款，客服会为你退款。", rows: [["实付", "$1.00"]] } } },
        "service-unavailable": { tag: "暂时不可用", title: "暂时读取不到状态", desc: "你的资格和钱包资金不受影响，请稍后重试。", act: ["重试"], fb: "仍无法连接，请稍后再试" }
      }
    },
    "zh-TW": {
      close: "關閉", back: "返回", copy: "複製", copied: "已複製",
      rail: ["開通 30 天 D0", "第 1 步，入金", "第 2 步，支付 $1", "已開通"],
      left: "下單剩餘", fee: "活動費", feeV: "$1.00，另付", renew: "自動續費", off: "關閉", orderNo: "訂單號",
      product: "30 天 D0", low: "名額緊張",
      loginTitle: "登入確認資格", loginLead: "活動期內註冊的新用戶可參加。已參加的帳號會直接開啟訂單。",
      loginInK: "轉入自己的錢包", loginInV: "至少 5 USDC 或 USDT",
      loginBtn: "登入", loginBusy: "正在登入",
      depTitle: "轉入至少 5 USDC 或 USDT", depLead: "錢留在自己的錢包，不扣款，隨時可轉出。",
      depHowK: "轉入方式", depHowV: "外部單筆轉入",
      depBtn: "去錢包入金", depDone: "我已入金", depBusy: "正在查詢",
      which: "哪些算入金",
      whichYes: ["從交易所或外部錢包，單筆轉入至少 5 枚"], whichNo: ["多筆小額累計", "Donut 帳號之間劃轉"],
      missTitle: "暫未查到入金", missText: "轉帳可能還在路上。請核對網路，並確認單筆滿 5 枚。",
      walTitle: "轉入 Donut 錢包", walLead: "從外部錢包或交易所單筆轉入至少 5 {token}。",
      tokenAria: "幣種", netAria: "網路", addrK: "{net} 收款地址", addrCopy: "複製地址",
      walNote: "僅支援 {net} 網路的 {token}，選錯網路可能無法到帳。演示地址，請勿真實轉帳。",
      liveWait: "等待到帳", liveBusy: "到帳確認中", liveDone: "已到帳 5.00 {token}",
      walBtn: "模擬轉入 5 {token}",
      payTitle: "支付 $1 開通", payLead: "入金已到帳。活動費在 Infini 用加密貨幣另付。",
      payIn: "已到帳", payBtn: "去 Infini 支付 $1", payBusy: "正在開啟 Infini",
      infTitle: "Infini 收銀台", infLead: "付款後返回活動頁，系統會自動確認並開通。", infDue: "應付金額", infWith: "付款幣種", infLeft: "付款剩餘",
      infNote: "演示收銀台，不會真實扣款。", infBtn: "我已付款",
      cfTitle: "正在確認付款", cfLead: "通常 1 到 3 分鐘，請勿重複付款。關掉視窗也不影響。",
      acTitle: "正在開通 30 天 D0", acLead: "付款已確認，幾秒內完成。",
      tkIn: "入金到帳", tkPay: "確認付款", tkOn: "開通 30 天 D0", tkNow: "進行中", tkOk: "完成",
      okTitle: "30 天 D0 已開通", okLead: "入金還在你的錢包裡，隨時可轉出。到期不自動續費。",
      okBtn: "開始使用 D0", okClose: "完成", okToast: "演示原型，正式版會開啟 D0",
      rulesTitle: "活動規則", rulesBtn: "去參加", rulesClose: "關閉",
      rules: {
        yes: "可以", no: "不可以",
        facts: [["轉入自己錢包", "至少 5 枚", "USDC 或 USDT"], ["另付活動費", "$1", "加密貨幣支付"], ["開通", "30 天 D0", "不自動續費"]],
        timeTitle: "2027 年活動時間",
        dates: ["開始報名", "新用戶報名截止", "最晚下單"],
        groups: [
          { id: "who", title: "誰可以參加", items: [["yes", "活動期內<b>註冊的新用戶</b>，每個帳號限一次"], ["no", "持有 Pro、曾付費訂閱，或用過 7 天試用的帳號"]] },
          { id: "deposit", title: "怎樣算入金", items: [["yes", "從外部錢包或交易所轉入 Donut 錢包，<b>單筆到帳至少 5 USDC 或 USDT</b>"], ["no", "多筆合併，或 Donut 帳號之間轉帳"], ["info", "入金不會扣除，可隨時轉出。轉帳可能產生網路費"]] },
          { id: "time", title: "什麼時候下單", items: [["info", "<b>註冊後 72 小時內</b>完成入金和下單。例如 {exFrom} 註冊，{exDeadline} 截止"], ["info", "名額有限，入金後也可能售罄。售罄時入金仍在你的錢包裡，不會扣費"]] },
          { id: "after", title: "付款之後", items: [["info", "$1 在 Infini 用加密貨幣另付，付款確認後開通 30 天 D0"], ["info", "到期<b>不自動續費</b>，沒有催款和寬限扣費"], ["info", "購買後不能再領取 7 天試用"]] }
        ],
        help: "付款後沒有開通，請回到活動頁登入查看訂單，切勿重複付款。訂單顯示需要處理時，憑訂單號聯繫支援團隊。"
      },
      netCopied: "已複製收款地址", variant: "原因",
      signupClosed: ["新用戶報名已截止", "你的 72 小時窗口仍有效，可以繼續。"],
      lowStock: ["名額即將售罄", "如果售罄，入金仍在你的錢包裡。"],
      status: {
        lookup: { tag: "訂單查詢", title: "登入查看訂單", desc: "用參加活動的帳號登入，查看入金、訂單和開通狀態。", act: ["登入", "返回"] },
        "no-order": { tag: "未查到訂單", title: "這個帳號沒有活動訂單", desc: "可以現在參加，或換一個帳號查看。", act: ["返回活動頁", "切換帳號"] },
        "login-incomplete": { tag: "登入未完成", title: "登入中斷了", desc: "授權被取消或已過期。錢包資金和活動進度不受影響。", act: ["重新登入", "返回"] },
        ineligible: { tag: "不可參加", title: "這個帳號不能參加", desc: "活動僅限活動期內註冊的新用戶。", act: ["查看活動規則"], reasons: {
          "registered-early": { title: "註冊時間早於活動開始", desc: "活動僅限活動期內註冊的新用戶，不需要為此入金。", rows: [["可參加的註冊時間", "{signupFrom} 至 {signupTo}"]] },
          "expired-72h": { title: "72 小時下單時間已過", desc: "註冊後 72 小時內沒有完成入金和下單。已轉入的錢仍在你的錢包裡。" },
          "already-purchased": { title: "這個帳號已經參加過", desc: "每個帳號限一次。原訂單和 30 天 D0 隨時可查。", act: "查看訂單" },
          "active-pro": { title: "Pro 帳號不參加本次活動", desc: "你現有的 Pro 權益和有效期不受影響，不需要為此入金。" },
          "active-trial": { title: "正在使用 7 天試用", desc: "試用不能和 $1 活動疊加。你的試用照常使用，不需要為此入金。" },
          "past-paid-or-trial": { title: "帳號有付費或試用紀錄", desc: "活動僅限沒有付費或試用過的新用戶，不需要為此入金。" },
          "account-restricted": { title: "帳號暫時受限", desc: "目前無法確認資格，請先不要入金。客服可以幫你核對。", act: "聯繫客服", fb: "演示原型，正式版會開啟客服對話" } } },
        deposit: { tag: "待入金", title: "轉入至少 5 USDC 或 USDT", desc: "從外部錢包或交易所單筆轉入。錢留在自己的錢包，隨時可轉出。", act: ["去入金", "我已入金"] },
        "wallet-preparing": { tag: "準備中", title: "正在準備你的錢包", desc: "收款地址還沒產生，請稍後重新整理。", act: ["重新整理"], fb: "錢包還在準備，請稍後再試" },
        "deposit-not-found": { tag: "未查到入金", title: "暫未查到入金", desc: "轉帳可能還在路上。請核對網路，並確認單筆滿 5 枚。", act: ["重新查詢", "查看收款地址"], fb: "仍未查到，請稍後再試" },
        "deposit-confirming": { tag: "確認中", title: "入金確認中", desc: "已查到你的轉帳，請勿重複轉入。到帳後支付 $1 即可開通。", act: ["重新整理"] },
        "deposit-invalid": { tag: "未滿足條件", title: "這筆入金不算", desc: "錢仍在你的錢包裡。", act: ["重新入金"], reasons: {
          "under-amount": { title: "單筆不足 5 枚", desc: "錢仍在你的錢包裡。截止前再單筆轉入至少 5 枚即可，多筆不合併。", rows: [["實際到帳", "4.80 USDC"], ["最低要求", "5.00 USDC"]] },
          "internal-transfer": { title: "站內劃轉不算入金", desc: "錢仍在你的錢包裡。請從外部錢包或交易所單筆轉入。", rows: [["這筆來源", "Donut 站內劃轉"]] },
          "wrong-token": { title: "幣種不是 USDC 或 USDT", desc: "這筆資產仍在你的錢包裡。請轉入至少 5 USDC 或 USDT。", rows: [["這筆幣種", "SOL"]] },
          "late-deposit": { title: "到帳時已過下單時間", desc: "這筆錢仍在你的錢包裡，不會扣費。", act: "查看活動規則" } } },
        "ready-to-pay": { tag: "待下單", title: "入金已到帳，可以開通了", desc: "活動費在 Infini 另付，入金不會被扣。", act: ["去 Infini 支付 $1"] },
        "pending-payment": { tag: "待付款", title: "訂單還沒付款", desc: "逾時後訂單會關閉，截止前可以重新下單。", act: ["繼續付款"] },
        "confirming-payment": { tag: "確認中", title: "正在確認付款", desc: "通常 1 到 3 分鐘，請勿重複付款。", act: ["重新整理"] },
        "payment-still-confirming": { tag: "確認較慢", title: "付款還在確認", desc: "比平時慢一些，請勿重複付款。也可以憑訂單號聯繫客服。", act: ["重新整理"], fb: "仍在確認，請稍後再試" },
        activating: { tag: "開通中", title: "正在開通 30 天 D0", desc: "付款已確認，幾秒內完成。", act: ["重新整理"] },
        activated: { tag: "已開通", title: "30 天 D0 已生效", desc: "入金還在你的錢包裡，隨時可轉出。到期不自動續費。", act: ["開始使用 D0"], fb: "演示原型，正式版會開啟 D0" },
        "order-issue": { tag: "需要處理", title: "訂單需要客服處理", desc: "請勿再次付款。", act: ["複製訂單號並聯繫客服"], fb: "訂單號已複製。演示原型，正式版會開啟客服對話", reasons: {
          underpaid: { title: "付款金額不足", desc: "請勿再次付款。把訂單號發給客服，我們來處理。", rows: [["實付", "$0.85"], ["應付", "$1.00"]] },
          "paid-after-expiry": { title: "付款時訂單已過期", desc: "請勿再次付款。把訂單號發給客服，我們來核對。", rows: [["實付", "$1.00"]] },
          "activation-failed": { title: "已付款，但開通失敗", desc: "請勿再次付款。客服會為你補開通或退款。", rows: [["實付", "$1.00"]] },
          "became-pro": { title: "帳號已經是 Pro", desc: "活動不能和 Pro 疊加。請勿再次付款，客服會為你退款。", rows: [["實付", "$1.00"]] } } },
        "service-unavailable": { tag: "暫時不可用", title: "暫時讀取不到狀態", desc: "你的資格和錢包資金不受影響，請稍後重試。", act: ["重試"], fb: "仍無法連線，請稍後再試" }
      }
    },
    en: {
      close: "Close", back: "Back", copy: "Copy", copied: "Copied",
      rail: ["Get 30 days of D0", "Step 1, deposit", "Step 2, pay $1", "Active"],
      left: "Time left to order", fee: "Offer fee", feeV: "$1.00, paid separately", renew: "Auto-renew", off: "Off", orderNo: "Order ID",
      product: "30 days of D0", low: "Few left",
      loginTitle: "Sign in to check eligibility", loginLead: "For new users who registered during the offer. If you already joined, your order opens.",
      loginInK: "Into your own wallet", loginInV: "5+ USDC or USDT",
      loginBtn: "Sign in", loginBusy: "Signing in",
      depTitle: "Deposit at least 5 USDC or USDT", depLead: "It stays in your wallet. We never charge it, and you can withdraw anytime.",
      depHowK: "How to send", depHowV: "One external transfer",
      depBtn: "Open wallet", depDone: "I've deposited", depBusy: "Checking",
      which: "What counts",
      whichYes: ["One transfer of 5 or more from an exchange or external wallet"], whichNo: ["Several small transfers added up", "Transfers between Donut accounts"],
      missTitle: "No deposit found yet", missText: "It may still be on its way. Check the network, and that one transfer was 5 or more.",
      walTitle: "Send to your Donut wallet", walLead: "At least 5 {token} in one transfer from an external wallet or exchange.",
      tokenAria: "Token", netAria: "Network", addrK: "{net} address", addrCopy: "Copy address",
      walNote: "Send only {token} on {net}. Other networks may not arrive. Demo address, do not send real funds.",
      liveWait: "Waiting for your transfer", liveBusy: "Confirming", liveDone: "5.00 {token} received",
      walBtn: "Simulate 5 {token}",
      payTitle: "Pay $1 to activate", payLead: "Your deposit has arrived. Pay the fee separately in crypto on Infini.",
      payIn: "Received", payBtn: "Pay $1 on Infini", payBusy: "Opening Infini",
      infTitle: "Infini checkout", infLead: "Come back here after paying. We confirm and activate automatically.", infDue: "Amount due", infWith: "Pay with", infLeft: "Expires in",
      infNote: "Demo checkout. Nothing is charged.", infBtn: "I've paid",
      cfTitle: "Confirming your payment", cfLead: "Usually 1 to 3 minutes. Do not pay again. You can close this window.",
      acTitle: "Activating 30 days of D0", acLead: "Payment confirmed. Ready in seconds.",
      tkIn: "Deposit received", tkPay: "Confirm payment", tkOn: "Activate 30 days of D0", tkNow: "In progress", tkOk: "Done",
      okTitle: "30 days of D0, active", okLead: "Your deposit is still in your wallet and yours to withdraw. No auto-renewal.",
      okBtn: "Start using D0", okClose: "Done", okToast: "Prototype. The live page opens D0 here",
      rulesTitle: "Offer rules", rulesBtn: "Join now", rulesClose: "Close",
      rules: {
        yes: "Yes", no: "No",
        facts: [["Into your wallet", "5 or more", "USDC or USDT"], ["Offer fee", "$1", "Paid in crypto"], ["You get", "30 days", "No auto-renewal"]],
        timeTitle: "Offer dates, 2027",
        dates: ["Sign-up opens", "Sign-up closes", "Last order"],
        groups: [
          { id: "who", title: "Who can join", items: [["yes", "<b>New users who register during the offer</b>, once per account"], ["no", "Accounts with Pro, a past paid plan, or a used 7-day trial"]] },
          { id: "deposit", title: "What counts as a deposit", items: [["yes", "<b>One transfer of at least 5 USDC or USDT</b> from an external wallet or exchange to your Donut wallet"], ["no", "Several transfers added up, or transfers between Donut accounts"], ["info", "Never deducted, and yours to withdraw anytime. Network fees may apply"]] },
          { id: "time", title: "When to order", items: [["info", "Deposit and order <b>within 72 hours of sign-up</b>. Sign up {exFrom} and you have until {exDeadline}"], ["info", "Spots are limited. If they sell out after you deposit, it stays in your wallet and nothing is charged"]] },
          { id: "after", title: "After you pay", items: [["info", "The $1 is paid separately in crypto on Infini. D0 starts once it is confirmed"], ["info", "<b>No auto-renewal</b> and no recurring charges"], ["info", "The 7-day trial can't be claimed after purchase"]] }
        ],
        help: "Paid but not active? Sign in here to view your order, and do not pay again. If it needs review, contact support with your order ID."
      },
      netCopied: "Address copied", variant: "Reason",
      signupClosed: ["Sign-ups have closed", "Your 72-hour window is still open, so you can continue."],
      lowStock: ["Almost sold out", "If it sells out, your deposit stays in your wallet."],
      status: {
        lookup: { tag: "Order lookup", title: "Sign in to view your order", desc: "Use the account you joined with to see your deposit, order and activation.", act: ["Sign in", "Back"] },
        "no-order": { tag: "No order", title: "No order on this account", desc: "Join now, or check with another account.", act: ["Back to the offer", "Switch account"] },
        "login-incomplete": { tag: "Not signed in", title: "Sign-in was interrupted", desc: "It was cancelled or it expired. Your funds and progress are safe.", act: ["Sign in again", "Back"] },
        ineligible: { tag: "Not eligible", title: "This account can't join", desc: "Only for new users who register during the offer.", act: ["View offer rules"], reasons: {
          "registered-early": { title: "Registered before the offer began", desc: "Only for new users who register during the offer. No deposit is needed.", rows: [["Eligible sign-up", "{signupFrom} to {signupTo}"]] },
          "expired-72h": { title: "Your 72 hours have passed", desc: "The deposit and order were not finished in time. Anything you sent is still in your wallet." },
          "already-purchased": { title: "This account already joined", desc: "One per account. Your order and 30 days of D0 are always viewable.", act: "View order" },
          "active-pro": { title: "Not available on Pro", desc: "Your Pro plan and billing are unchanged. No deposit is needed." },
          "active-trial": { title: "You're on the 7-day trial", desc: "It can't be combined with the $1 offer. Your trial continues, and no deposit is needed." },
          "past-paid-or-trial": { title: "Paid plan or trial used before", desc: "Only for users who never paid or tried D0. No deposit is needed." },
          "account-restricted": { title: "This account is restricted", desc: "We can't confirm eligibility now, so please don't deposit. Support can check.", act: "Contact support", fb: "Prototype. The live page opens support here" } } },
        deposit: { tag: "Deposit needed", title: "Deposit at least 5 USDC or USDT", desc: "One transfer from an external wallet or exchange. It stays in your wallet.", act: ["Deposit", "I've deposited"] },
        "wallet-preparing": { tag: "Preparing", title: "Setting up your wallet", desc: "Your address is not ready yet. Refresh in a moment.", act: ["Refresh"], fb: "Still preparing. Try again soon" },
        "deposit-not-found": { tag: "Not found", title: "No deposit found yet", desc: "It may still be on its way. Check the network, and that one transfer was 5 or more.", act: ["Check again", "View address"], fb: "Nothing yet. Try again soon" },
        "deposit-confirming": { tag: "Confirming", title: "Confirming your deposit", desc: "We found your transfer, so do not send again. Then pay $1 to activate.", act: ["Refresh"] },
        "deposit-invalid": { tag: "Doesn't qualify", title: "This transfer doesn't count", desc: "It is still in your wallet.", act: ["Deposit again"], reasons: {
          "under-amount": { title: "Under 5 in one transfer", desc: "It is still in your wallet. Send 5 or more in one transfer before the deadline.", rows: [["Received", "4.80 USDC"], ["Minimum", "5.00 USDC"]] },
          "internal-transfer": { title: "Internal transfers don't count", desc: "It is still in your wallet. Send from an external wallet or exchange.", rows: [["Source", "Donut account"]] },
          "wrong-token": { title: "Not USDC or USDT", desc: "It is still in your wallet. Send at least 5 USDC or USDT.", rows: [["Token received", "SOL"]] },
          "late-deposit": { title: "Arrived after your deadline", desc: "It is still in your wallet, and nothing is charged.", act: "View offer rules" } } },
        "ready-to-pay": { tag: "Ready to pay", title: "Deposit received", desc: "Pay the fee separately on Infini. Your deposit is not touched.", act: ["Pay $1 on Infini"] },
        "pending-payment": { tag: "Unpaid", title: "Your order isn't paid yet", desc: "It closes when time runs out. You can order again before your deadline.", act: ["Continue to pay"] },
        "confirming-payment": { tag: "Confirming", title: "Confirming your payment", desc: "Usually 1 to 3 minutes. Do not pay again.", act: ["Refresh"] },
        "payment-still-confirming": { tag: "Taking longer", title: "Still confirming your payment", desc: "Slower than usual. Do not pay again. Support can help with your order ID.", act: ["Refresh"], fb: "Still confirming. Try again soon" },
        activating: { tag: "Activating", title: "Activating 30 days of D0", desc: "Payment confirmed. Ready in seconds.", act: ["Refresh"] },
        activated: { tag: "Active", title: "30 days of D0 is live", desc: "Your deposit is still in your wallet and yours to withdraw. No auto-renewal.", act: ["Start using D0"], fb: "Prototype. The live page opens D0 here" },
        "order-issue": { tag: "Needs attention", title: "Support needs to check this order", desc: "Do not pay again.", act: ["Copy order ID, contact support"], fb: "Order ID copied. The live page opens support here", reasons: {
          underpaid: { title: "The payment was short", desc: "Do not pay again. Send support your order ID and we will sort it out.", rows: [["Paid", "$0.85"], ["Due", "$1.00"]] },
          "paid-after-expiry": { title: "Paid after the order expired", desc: "Do not pay again. Send support your order ID and we will check.", rows: [["Paid", "$1.00"]] },
          "activation-failed": { title: "Paid, but activation failed", desc: "Do not pay again. Support will activate it or refund you.", rows: [["Paid", "$1.00"]] },
          "became-pro": { title: "This account is already Pro", desc: "It can't be combined with Pro. Do not pay again. Support will refund you.", rows: [["Paid", "$1.00"]] } } },
        "service-unavailable": { tag: "Unavailable", title: "We can't load your status", desc: "Your eligibility and funds are safe. Try again in a moment.", act: ["Try again"], fb: "Still no connection. Try again soon" }
      }
    }
  };
  const I = window.V86_I18N || {};
  // dates are written as {name} and filled in the visitor's own time zone, like the rest of the page
  const fill = (v, times) => typeof v === "string" ? v.replace(/\{(signupFrom|signupTo|exFrom|exDeadline)\}/g, (_, k) => times[k])
    : Array.isArray(v) ? v.map((x) => fill(x, times))
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, times)])) : v;
  Object.keys(D).forEach((loc) => {
    if (!I[loc]) return;
    const times = window.__d0Time.forLocale(loc);
    I[loc].dlg = fill(D[loc], times);
    I[loc].dlg.rules.dates = D[loc].rules.dates.map((name, i) => [name, ...times.stops[i]]);
  });
})();
