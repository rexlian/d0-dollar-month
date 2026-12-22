/* fx-look: flickering film grain (pre-baked tiles, swapped at ~12fps) */
(function () {
  "use strict";
  var grain = document.querySelector(".layer-grain");
  if (!grain || getComputedStyle(grain).display === "none") return;
  var halo = document.createElement("div");
  halo.className = "fx-halation";
  halo.setAttribute("aria-hidden", "true");
  grain.parentNode.insertBefore(halo, grain);

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var S = 256, N = reduce ? 1 : 6, tiles = [];
  var c = document.createElement("canvas");
  c.width = c.height = S;
  var ctx = c.getContext("2d");
  for (var t = 0; t < N; t++) {
    var img = ctx.createImageData(S, S), d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var g = (Math.random() + Math.random() + Math.random()) / 3;
      var v = Math.max(0, Math.min(255, 128 + (g - 0.5) * 360));
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    tiles.push('url("' + c.toDataURL("image/png") + '")');
  }
  grain.style.backgroundImage = tiles[0];
  if (N < 2) return;
  var k = 0, last = 0;
  function loop(now) {
    if (!document.hidden && now - last > 83) {
      last = now;
      k = (k + 1 + Math.floor(Math.random() * (N - 1))) % N;
      grain.style.backgroundImage = tiles[k];
      grain.style.backgroundPosition = (Math.random() * S | 0) + "px " + (Math.random() * S | 0) + "px";
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
