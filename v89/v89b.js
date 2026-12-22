/* ==========================================================================
   v89b: single-line hero headline + three hero lifecycle states
   (未开始 not-started with countdown / 进行中 intro / 已结束 ended · sold-out)
   Rides on campaign.js: reads body[data-campaign-state], keeps all other states intact.
   ========================================================================== */
(function () {
  "use strict";
  var LIFECYCLE = { "not-started": 1, "ended": 1, "sold-out": 1 };
  // Campaign opens 2027/1/8 00:00 (UTC+8) — the start time already used by the site's own copy.
  var START_AT = Date.parse("2027-01-08T00:00:00+08:00");

  var $ = function (id) { return document.getElementById(id); };
  var hero = $("hero");
  var statusView = $("heroStatusView");
  var phase = $("v89HeroPhase");
  var countdown = $("v89Countdown");
  var active = $("v89HeroActive");
  var ended = $("v89HeroEnded");
  var joinBtn = $("heroJoinBtn");
  var checkBtn = $("heroCheckOrder");
  var rulesBtn = $("v89HeroRules");
  var reminderBtn = $("v89HeroReminder");
  var endedRules = $("v89EndedRules");
  var winLine = $("v89HeroWindow");
  var cdEls = { d: $("v89CdD"), h: $("v89CdH"), m: $("v89CdM"), s: $("v89CdS") };

  function dict() {
    var lang = document.documentElement.lang || "zh-CN";
    var d = window.V86_I18N || {};
    return d[lang] || d["zh-CN"] || {};
  }
  function pad(n) { n = Math.max(0, n | 0); return (n < 10 ? "0" : "") + n; }

  function tick() {
    var diff = Math.max(0, Math.floor((START_AT - Date.now()) / 1000));
    var d = Math.floor(diff / 86400);
    var h = Math.floor((diff % 86400) / 3600);
    var m = Math.floor((diff % 3600) / 60);
    var s = diff % 60;
    if (cdEls.d) cdEls.d.textContent = pad(d);
    if (cdEls.h) cdEls.h.textContent = pad(h);
    if (cdEls.m) cdEls.m.textContent = pad(m);
    if (cdEls.s) cdEls.s.textContent = pad(s);
  }

  function setHidden(el, h) { if (el) el.hidden = !!h; }

  function render() {
    var state = document.body.dataset.campaignState || "intro";
    var t = dict();
    var defs = t.statusDefs || {};
    var mode = state === "not-started" ? "before" : (state === "ended" || state === "sold-out") ? "ended" : "active";
    if (hero) hero.setAttribute("data-hero-phase", mode);

    // Lifecycle states live inline in the hero center (no modal card).
    if (LIFECYCLE[state] && statusView && !statusView.hidden) statusView.hidden = true;

    setHidden(countdown, mode !== "before");
    setHidden(active, mode !== "active");
    setHidden(ended, mode !== "ended");

    setHidden(joinBtn, mode !== "active");
    setHidden(checkBtn, mode !== "ended");
    setHidden(rulesBtn, mode !== "before");
    setHidden(reminderBtn, mode !== "before");
    setHidden(endedRules, mode !== "ended");
    setHidden(winLine, mode !== "active");

    if (mode === "before") {
      var ns = defs["not-started"] || {};
      if (phase) { phase.hidden = false; phase.textContent = ns.badge || "活动未开始"; }
      var when = $("v89CdWhen");
      if (when) when.textContent = t.v89CdWhen || "";
      var rl = $("v89HeroRulesLabel");
      if (rl) rl.textContent = (ns.actions && ns.actions[0] && ns.actions[0].label) || t.viewFullRules || "";
      var ml = $("v89HeroReminderLabel");
      if (ml) ml.textContent = (ns.actions && ns.actions[1] && ns.actions[1].label) || "";
      tick();
    } else if (mode === "ended") {
      var ed = defs[state] || {};
      if (phase) phase.hidden = true;
      if (checkBtn) checkBtn.textContent = t.checkOrder || "登录查看订单";
      var et = $("v89EndedTitle");
      if (et) et.textContent = state === "sold-out" ? (ed.badge || ed.title || "") : (ed.badge || "活动已结束");
      var eds = $("v89EndedDesc");
      if (eds) eds.textContent = ed.desc || "";
      var er = $("v89EndedRulesLabel");
      if (er) er.textContent = (ed.actions && ed.actions[1] && ed.actions[1].label) || t.viewFullRules || "";
    } else {
      if (phase) phase.hidden = true;
    }
  }

  if (reminderBtn) {
    reminderBtn.addEventListener("click", function () {
      var t = dict();
      var ns = (t.statusDefs && t.statusDefs["not-started"]) || {};
      var msg = (ns.actions && ns.actions[1] && ns.actions[1].feedback) || t.toastReminderSet || "";
      var toast = $("copyToast");
      if (!toast || !msg) return;
      toast.textContent = msg;
      toast.hidden = false;
      toast.classList.add("is-show");
      clearTimeout(reminderBtn._tt);
      reminderBtn._tt = setTimeout(function () { toast.classList.remove("is-show"); toast.hidden = true; }, 2600);
    });
  }

  var mo = new MutationObserver(render);
  mo.observe(document.body, { attributes: true, attributeFilter: ["data-campaign-state"] });
  var lmo = new MutationObserver(function () { setTimeout(render, 0); });
  lmo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  document.querySelectorAll("#langMenu [data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setTimeout(render, 0); });
  });

  render();
  setInterval(tick, 1000);
})();
