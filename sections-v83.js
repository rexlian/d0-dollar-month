/* v83e — ask reply + FAQ single-open */
(function () {
  "use strict";
  var thread = document.getElementById("d0Thread");
  var copyBtn = document.getElementById("d0Copy");
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".d0-tab"));

  var scenes = [
    {
      q: "过去 24 小时，哪些消息影响了 BTC？",
      title: "消息归因",
      body: "把过去 24 小时的消息按资金、宏观、链上三类分开，再对照价格变化，逐条说明可能的影响。"
    },
    {
      q: "BTC 一小时跌超 3% 就提醒我，并说明原因。",
      title: "价格提醒",
      body: "当 BTC 在 1 小时内跌幅超过 3% 时提醒你，并附上当时可能的异动原因。"
    },
    {
      q: "每天早 9 点发我 BTC / ETH 隔夜简报。",
      title: "每日简报",
      body: "每天早上 9 点发送 BTC / ETH 隔夜要点：隔夜消息、价格变化，以及今天值得留意的时间点。"
    }
  ];

  function renderAsk(i) {
    if (!thread || !tabs.length) return;
    var s = scenes[i];
    thread.innerHTML = '<p class="reply-card"><strong>' + s.title + '</strong><span>' + s.body + '</span></p>';
    if (copyBtn) copyBtn.setAttribute("data-copy", s.q);
    tabs.forEach(function (tab, idx) {
      var on = idx === i;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      renderAsk(Number(tab.getAttribute("data-scene") || "0"));
    });
  });
  if (tabs.length) renderAsk(0);

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = copyBtn.getAttribute("data-copy") || "";
      if (!text || !navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(function () {
        var prev = copyBtn.textContent;
        copyBtn.textContent = "已复制";
        setTimeout(function () { copyBtn.textContent = prev || "复制提问"; }, 1400);
      }).catch(function () {});
    });
  }

  var faqs = Array.prototype.slice.call(document.querySelectorAll("[data-faq]"));
  faqs.forEach(function (el) {
    el.addEventListener("toggle", function () {
      if (!el.open) return;
      faqs.forEach(function (other) { if (other !== el) other.open = false; });
    });
  });

  var par = document.getElementById("heroKvPar");
  var hero = document.querySelector(".hero-section");
  if (par && hero && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var ticking = false;
    window.addEventListener("pointermove", function (e) {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var r = hero.getBoundingClientRect();
        var x = (e.clientX - r.left) / Math.max(r.width, 1) - 0.5;
        var y = (e.clientY - r.top) / Math.max(r.height, 1) - 0.5;
        par.style.transform = "translate3d(" + (x * 8).toFixed(2) + "px," + (y * 6).toFixed(2) + "px,0)";
        ticking = false;
      });
    }, { passive: true });
  }
})();
