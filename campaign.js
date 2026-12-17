function campaign(){
  const params = new URLSearchParams(location.search);
  const initial = params.get('state') === 'eligible' ? 'eligible' : 'guest';
  return {
    state: initial,
    openRules: false,
    openFaq: params.get('faq') === 'open' ? 0 : -1,
    faq: [
      ['报名最后一天注⁠册，还有完整的 72 小时吗？','有。北京时间 1 月 21 日 23:30 注册，截止时间是 1 月 24 日 23:30。'],
      ['已经有 D0 会员，还能参加吗？','可以。会员还剩 10 天时，从原到期时间起再加 30 天；已到期的，从开通时起算 30 天。持有 Pro 不能参加。'],
      ['付款后没有开通怎么办？','请用同一账号回到活动页查看原订单。显示「订单需处理」时，凭订单号联系支持，不要重新付款。'],
      ['到期后会自动扣费吗？','不会。活动会员只收一次费用，每个账号限购一次。购买后不能再领取试用权益。']
    ],
    fullRules: [
      ['参加资格','仅限北京时间 2027/1/8 00:00 至 1/22 00:00 注册的新用户，每个账号限一次。持有 Pro、曾付费订阅或用过 7 天试用的账号不能参加。'],
      ['有效入金','从外部钱包或交易所转入你的 Donut 钱包，单笔到账至少 5 USDC 或 5 USDT，多笔不合并。Donut 账号之间的转账不计入。转账可能产生网络费。'],
      ['名额','数量有限，入金后也可能售罄；售罄时入金仍在你的钱包里，不扣会员费。'],
      ['下单截止','注册后 72 小时内完成入金和下单，最晚北京时间 2027/1/25 00:00。'],
      ['付款与开通','在 Infini 用加密货币另付 1 美元，付款确认后开通 30 天 D0 会员。'],
      ['已有会员与到期','已有 D0 会员的，从原到期时间起再加 30 天；已到期的，从开通时起算。购买后不能再领取试用。到期不自动续费。']
    ]
  }
}

(function(){
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const guide = document.getElementById('guidePet');
  const ribbonLayer = document.getElementById('ribbonLayer');
  const ribbonSvg = document.getElementById('ribbonSvg');
  const ribbonPath = document.getElementById('ribbonPath');
  const ribbonCore = document.getElementById('ribbonCore');
  const halftone = document.getElementById('halftone');
  const video = document.getElementById('guideVideo');
  const still = document.getElementById('guideStill');
  const root = document.documentElement;
  const galaxyCanvas = document.getElementById('galaxyCanvas');

  const faces = {
    open: './assets/pet-open.png',
    blink: './assets/pet-blink.png',
    squint: './assets/pet-squint.png',
    soft: './assets/pet-soft.png',
    idle: './assets/pet-idle.png'
  };

  function slotCenter(el){
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width/2 + window.scrollX, y: r.top + r.height/2 + window.scrollY };
  }

  function isNarrow(){ return window.innerWidth <= 900; }

  function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }

  /* ----- Purple galaxy: bright core + spiral arms of dense stars + nebula clouds ----- */
  let stars = [];
  let armStars = [];
  let nebClouds = [];
  let galaxyRaf = 0;

  function initGalaxy(){
    if(!galaxyCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    galaxyCanvas.width = Math.floor(w * dpr);
    galaxyCanvas.height = Math.floor(h * dpr);
    const ctx = galaxyCanvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);

    const cx = w * 0.52;
    const cy = h * 0.46;
    const scale = Math.min(w, h);
    const arms = 3;

    const bgCount = isNarrow() ? 320 : 600;
    stars = Array.from({length:bgCount}, () => ({
      x: Math.random()*w,
      y: Math.random()*h,
      r: Math.random()*1.35 + 0.12,
      a: Math.random()*0.55 + 0.12,
      tint: Math.random(),
      tw: Math.random()*Math.PI*2,
      sp: 0.6 + Math.random()*1.4
    }));

    armStars = [];
    const armN = isNarrow() ? 3200 : 5600;
    for (let i = 0; i < armN; i++){
      const arm = i % arms;
      const t = Math.random();
      const baseAng = (arm / arms) * Math.PI * 2 + 0.35;
      const radius = scale * (0.04 + t * 0.62);
      const ang = baseAng + t * 3.85;
      const jit = (0.04 + t * 0.1) * scale * (Math.random()-0.5);
      const x = cx + Math.cos(ang) * radius * 1.25 + Math.cos(ang + 1.57) * jit;
      const y = cy + Math.sin(ang) * radius * 0.58 + Math.sin(ang + 1.57) * jit * 0.62;
      armStars.push({
        x, y,
        r: Math.random()*1.8 + 0.35,
        a: 0.55 + Math.random()*0.45,
        arm,
        tw: Math.random()*Math.PI*2,
        sp: 0.5 + Math.random()*1.6
      });
    }

    nebClouds = [];
    const cloudN = isNarrow() ? 26 : 40;
    const hues = [280, 300, 265, 320, 250, 290, 270, 310];
    for (let i = 0; i < cloudN; i++){
      const arm = i % arms;
      const t = 0.08 + (i / cloudN) * 0.75;
      const baseAng = (arm / arms) * Math.PI * 2 + 0.35;
      const radius = scale * (0.04 + t * 0.48);
      const ang = baseAng + t * 3.4;
      const jitter = (Math.random()-0.5) * scale * 0.08;
      const x = cx + Math.cos(ang) * radius * 1.15 + jitter;
      const y = cy + Math.sin(ang) * radius * 0.52 + jitter * 0.5;
      const rad = scale * (0.06 + Math.random()*0.08);
      nebClouds.push({
        x: x, y: y,
        rx: rad,
        ry: rad * (0.88 + Math.random()*0.16),
        rot: Math.random() * Math.PI,
        a: 0.28 + Math.random()*0.22,
        hue: hues[i % hues.length],
        phase: Math.random()*Math.PI*2
      });
    }
    for (let arm = 0; arm < arms; arm++){
      for (let k = 0; k < 22; k++){
        const t = 0.06 + k / 10 * 0.72;
        const baseAng = (arm / arms) * Math.PI * 2 + 0.35;
        const radius = scale * (0.05 + t * 0.55);
        const ang = baseAng + t * 3.85;
        const rad = scale * (0.05 + (k % 3) * 0.015);
        nebClouds.push({
          x: cx + Math.cos(ang) * radius * 1.2,
          y: cy + Math.sin(ang) * radius * 0.55,
          rx: rad, ry: rad * 0.9,
          rot: 0,
          a: 0.55 + (k % 4) * 0.08,
          hue: [285, 305, 265, 295][(arm + k) % 4],
          phase: k * 0.7
        });
      }
    }
  }

  function paintGalaxy(t){
    if (!galaxyCanvas) return;
    const ctx = galaxyCanvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (galaxyCanvas.width !== Math.floor(vw * dpr) || galaxyCanvas.height !== Math.floor(vh * dpr)) {
      galaxyCanvas.width = Math.floor(vw * dpr);
      galaxyCanvas.height = Math.floor(vh * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);

    ctx.fillStyle = '#04010c';
    ctx.fillRect(0, 0, vw, vh);

    const cx = vw * 0.52;
    const cy = vh * 0.46;
    const scale = Math.min(vw, vh);
    const time = t || 0;

    const amb = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 0.95);
    amb.addColorStop(0, 'rgba(130,50,190,0.18)');
    amb.addColorStop(0.35, 'rgba(70,25,120,0.10)');
    amb.addColorStop(0.7, 'rgba(30,10,60,0.04)');
    amb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = amb;
    ctx.fillRect(0, 0, vw, vh);

    (nebClouds || []).forEach(function(c){
      if (c.ox != null) return;
      const pulse = 0.88 + 0.12 * Math.sin(time / 3200 + (c.phase || 0));
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.max(c.rx, c.ry) * 1.6);
      const hue = c.hue || 290;
      g.addColorStop(0, 'hsla(' + hue + ',95%,68%,' + (0.28 * c.a * pulse) + ')');
      g.addColorStop(0.4, 'hsla(' + hue + ',88%,48%,' + (0.12 * c.a * pulse) + ')');
      g.addColorStop(1, 'hsla(' + hue + ',80%,30%,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx * 1.35, c.ry * 1.35, c.rot || 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Bright ROUND core — never a flattened diagonal ellipse (reads as slab)
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 0.28);
    core.addColorStop(0, 'rgba(246,232,255,0.74)');
    core.addColorStop(0.1, 'rgba(240,208,255,0.66)');
    core.addColorStop(0.28, 'rgba(200,120,255,0.44)');
    core.addColorStop(0.55, 'rgba(110,45,180,0.2)');
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 0.28, 0, Math.PI * 2);
    ctx.fill();

    const mag = ctx.createRadialGradient(cx + scale * 0.08, cy - scale * 0.02, 0, cx + scale * 0.08, cy - scale * 0.02, scale * 0.16);
    mag.addColorStop(0, 'rgba(255,90,200,0.36)');
    mag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mag;
    ctx.beginPath();
    ctx.arc(cx + scale * 0.08, cy - scale * 0.02, scale * 0.16, 0, Math.PI * 2);
    ctx.fill();
    const blu = ctx.createRadialGradient(cx - scale * 0.12, cy + scale * 0.04, 0, cx - scale * 0.12, cy + scale * 0.04, scale * 0.14);
    blu.addColorStop(0, 'rgba(100,150,255,0.3)');
    blu.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = blu;
    ctx.beginPath();
    ctx.arc(cx - scale * 0.12, cy + scale * 0.04, scale * 0.14, 0, Math.PI * 2);
    ctx.fill();

    /* ambient stars with copy wells */
    (function(){
      const wells = [];
      ['.how-intro .section-lead','.rule-line p','.rule-line h3','.cascade-text'].forEach(function(sel){
        document.querySelectorAll(sel).forEach(function(el){
          const r = el.getBoundingClientRect();
          if (r.bottom < -20 || r.top > vh + 20) return;
          wells.push({x:r.left+r.width*0.42, y:r.top+r.height*0.5, rx:r.width*0.9+48, ry:r.height*1.3+36});
        });
      });
      function near(x,y){
        for (let i=0;i<wells.length;i++){ const w=wells[i]; const dx=(x-w.x)/w.rx, dy=(y-w.y)/w.ry; if (dx*dx+dy*dy<1) return true; }
        return false;
      }
      (stars || []).forEach(function(s){
        if (near(s.x, s.y)) return;
        const tw = 0.5 + 0.5 * Math.sin(time * 0.001 * (s.sp || 1) + (s.tw || 0));
        ctx.globalAlpha = (s.a || 0.4) * tw;
        if ((s.tint || 0) > 0.7) ctx.fillStyle = '#ffd6ff';
        else if ((s.tint || 0) > 0.4) ctx.fillStyle = '#d4c4ff';
        else ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    })();

    // Spiral arm dust bands — readable galaxy structure (soft clouds, not slabs)
    (function drawArmBands(){
      const arms = 3;
      for (let arm = 0; arm < arms; arm++) {
        for (let k = 0; k < 36; k++) {
          const t = 0.05 + k / 36 * 0.78;
          const baseAng = (arm / arms) * Math.PI * 2 + 0.35;
          const radius = scale * (0.05 + t * 0.58);
          const ang = baseAng + t * 3.85;
          const x = cx + Math.cos(ang) * radius * 1.22;
          const y = cy + Math.sin(ang) * radius * 0.56;
          const rad = scale * (0.045 + t * 0.035);
          const hue = [290, 310, 270][arm];
          const a = 0.16 + (1 - t) * 0.14;
          const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 1.8);
          g.addColorStop(0, 'hsla(' + hue + ',90%,62%,' + a + ')');
          g.addColorStop(0.45, 'hsla(' + hue + ',85%,45%,' + (a * 0.45) + ')');
          g.addColorStop(1, 'hsla(' + hue + ',80%,30%,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(x, y, rad * 1.7, rad * 0.85, ang + 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    })();

    (function(){
      const wells = [];
      ['.how-intro .section-lead','.rule-line p','.rule-line h3','.cascade-text','.cascade-q'].forEach(function(sel){
        document.querySelectorAll(sel).forEach(function(el){
          const r = el.getBoundingClientRect();
          if (r.bottom < -20 || r.top > vh + 20) return;
          wells.push({x:r.left+r.width*0.42, y:r.top+r.height*0.5, rx:r.width*0.85+40, ry:r.height*1.2+30});
        });
      });
      function armStarNearCopy(x,y){
        for (let i=0;i<wells.length;i++){
          const w=wells[i];
          const dx=(x-w.x)/w.rx, dy=(y-w.y)/w.ry;
          if (dx*dx+dy*dy < 1) return true;
        }
        return false;
      }
      (armStars || []).forEach(function(s){
        if (armStarNearCopy(s.x, s.y)) return; // keep copy free of bright arm glitter
        const tw = 0.55 + 0.45 * Math.sin(time * 0.0012 * (s.sp || 1) + (s.tw || 0));
        ctx.globalAlpha = (s.a || 0.5) * tw;
        if (s.arm === 1) ctx.fillStyle = '#ffc2f0';
        else if (s.arm === 2) ctx.fillStyle = '#c8b0ff';
        else ctx.fillStyle = '#ffe9ff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    })();


  }

  function loopGalaxy(ts){
    paintGalaxy(ts||0);
    if(!reduce) galaxyRaf = requestAnimationFrame(loopGalaxy);
  }

  function updateGalaxyProgress(){
    const hero = document.getElementById('hero');
    if(!hero) return;
    const rect = hero.getBoundingClientRect();
    const trigger = window.innerHeight * 0.48;
    const on = rect.bottom < trigger ? 1 : 0;
    root.style.setProperty('--galaxy', String(on));
  }

  function waypointXY(id, pageW){
    const el = document.getElementById(id);
    const base = el ? slotCenter(el) : { x: pageW*0.7, y: 400 };
    const narrow = isNarrow();
    // Keep pet center inset so full body stays in view (origin top-left + scale)
    const inset = narrow ? 72 : 110;
    const safeRight = pageW - (isNarrow() ? 110 : 200);

    if (id === 'slotHero') {
      if (narrow) {
        const stage = document.querySelector('.hero-stage');
        if (stage) {
          const r = stage.getBoundingClientRect();
          // Center of stage — never over eyebrow/copy
          return {
            x: Math.min(safeRight, r.left + r.width * 0.62),
            y: r.top + window.scrollY + r.height * 0.52
          };
        }
        return { x: pageW * 0.62, y: base.y };
      }
      return base;
    }
    if (id === 'heroExit') {
      // Jump below whole hero so ribbon never threads the CTA
      const hero = document.getElementById('hero');
      const how = document.getElementById('how');
      let y;
      if (hero) y = hero.getBoundingClientRect().bottom + window.scrollY + 40;
      else if (how) y = how.getBoundingClientRect().top + window.scrollY + 80;
      else y = base.y;
      return { x: Math.min(safeRight, pageW * (narrow ? 0.88 : 0.86)), y: y };
    }

    if (narrow) {
      if (id === 'slotHow1' || id === 'slotHow2' || id === 'slotHow3') {
        // Present the step from ABOVE-right — never sit on the station card
        const step = el && el.closest ? el.closest('.stair-step') : null;
        const body = step ? step.querySelector('.stair-body') : null;
        if (body) {
          const r = body.getBoundingClientRect();
          return {
            x: Math.min(safeRight, Math.max(r.right - 10, pageW - 56)),
            y: r.top + window.scrollY - 72
          };
        }
        return { x: Math.min(safeRight, pageW * 0.86), y: base.y };
      }
      if (id === 'slotTry') {
        const tryEl = document.getElementById('try');
        const head = tryEl ? tryEl.querySelector('.try-head') : null;
        const b1 = tryEl ? tryEl.querySelector('.bubble.b1') : null;
        if (head && b1) {
          const hr = head.getBoundingClientRect();
          const br = b1.getBoundingClientRect();
          const gapTop = hr.bottom + window.scrollY + 36;
          const gapBot = br.top + window.scrollY - 20;
          let midY = gapTop + 72;
          if (gapBot > gapTop + 100) {
            midY = gapTop + Math.min(140, (gapBot - gapTop) * 0.62);
          }
          return { x: Math.min(safeRight, pageW * 0.72), y: midY };
        }
        if (head) {
          return { x: Math.min(safeRight, pageW * 0.78), y: head.getBoundingClientRect().bottom + window.scrollY + 64 };
        }
        return { x: Math.min(safeRight, pageW * 0.78), y: base.y + 48 };
      }
      if (id === 'slotRules') {
        // Mark effective-deposit rule
        const rules = document.getElementById('rules');
        const r2 = rules ? rules.querySelector('.rule-line.r2') : null;
        if (r2) {
          const r = r2.getBoundingClientRect();
          return {
            x: Math.min(safeRight, Math.max(r.right + 28, pageW * 0.72)),
            y: r.top + window.scrollY + Math.min(28, r.height * 0.2)
          };
        }
        return { x: Math.min(safeRight, pageW * 0.78), y: base.y };
      }
      if (id === 'slotFaq') {
        const faq = document.getElementById('faq');
        const cascade = faq ? faq.querySelector('.cascade') : null;
        const head = faq ? faq.querySelector('.faq-head') : null;
        // Far-right gutter, ABOVE first card — never on question or +/-
        const topY = cascade
          ? cascade.getBoundingClientRect().top + window.scrollY - 70
          : (head ? head.getBoundingClientRect().bottom + window.scrollY + 4 : base.y);
        return { x: Math.min(safeRight, pageW - 78), y: topY };
      }
      return { x: Math.min(safeRight, pageW * 0.84), y: base.y };
    }

    // Desktop: present content mid-section, stay inset
    if (id === 'slotHow1' || id === 'slotHow2' || id === 'slotHow3') {
      const step = el && el.closest ? el.closest('.stair-step') : null;
      const body = step ? step.querySelector('.stair-body') : null;
      if (body) {
        const r = body.getBoundingClientRect();
        // Hover above the step body, mid-page — present the station, not right rail
        return {
          x: Math.min(safeRight, Math.max(pageW * 0.36, Math.min(r.left + r.width * 0.5, pageW * 0.54))),
          y: r.top + window.scrollY - 56
        };
      }
      return { x: Math.min(safeRight, pageW * 0.52), y: base.y };
    }
    if (id === 'slotTry') {
      const tryEl = document.getElementById('try');
      const b1 = tryEl ? tryEl.querySelector('.bubble.b1') : null;
      const b2 = tryEl ? tryEl.querySelector('.bubble.b2') : null;
      if (b1 && b2) {
        const ra = b1.getBoundingClientRect();
        const rb = b2.getBoundingClientRect();
        return {
          x: Math.min(safeRight, Math.max(pageW * 0.48, Math.min((ra.right + rb.left) / 2, pageW * 0.7))),
          y: Math.min(ra.top, rb.top) + window.scrollY - 20
        };
      }
      if (b2) {
        const br = b2.getBoundingClientRect();
        return { x: Math.min(safeRight, pageW * 0.66), y: br.top + window.scrollY - 16 };
      }
      return { x: Math.min(safeRight, pageW * 0.62), y: base.y };
    }
    if (id === 'slotRules') {
      const rules = document.getElementById('rules');
      const r2 = rules ? rules.querySelector('.rule-line.r2') : null;
      if (r2) {
        const r = r2.getBoundingClientRect();
        return {
          x: Math.min(safeRight, Math.max(r.left + r.width * 0.8, pageW * 0.52)),
          y: r.bottom + window.scrollY + 28
        };
      }
      return { x: Math.min(safeRight, pageW * 0.62), y: base.y };
    }
    if (id === 'slotFaq') {
      const faq = document.getElementById('faq');
      const head = faq ? faq.querySelector('.faq-head') : null;
      const c1 = faq ? faq.querySelector('.cascade-item.c1') : null;
      let y = base.y;
      let x = pageW * 0.68;
      if (head && c1) {
        const hr = head.getBoundingClientRect();
        const ir = c1.getBoundingClientRect();
        y = (hr.bottom + ir.top) / 2 + window.scrollY + 8;
        x = Math.min(safeRight, Math.max(pageW * 0.42, Math.min(ir.left + ir.width * 0.35, pageW * 0.55)));
      }
      return { x: x, y: y };
    }
    if (id === 'slotCta') {
      const h2 = document.querySelector('.portal h2');
      const btn = document.querySelector('.portal .btn-primary');
      const portal = document.querySelector('.portal');
      if (h2) {
        const r = h2.getBoundingClientRect();
        // Above heading, fully inset, presenting 「立即参加」
        const xCta = isNarrow()
          ? Math.min(safeRight, pageW * 0.72)
          : Math.min(safeRight, pageW * 0.66);
        const yCta = r.top + window.scrollY - (isNarrow() ? 100 : 150);
        return { x: xCta, y: yCta };
      }
      if (btn) {
        const r = btn.getBoundingClientRect();
        return { x: Math.min(safeRight, pageW * 0.7), y: r.top + window.scrollY - (isNarrow() ? 90 : 130) };
      }
      return { x: Math.min(safeRight, pageW * 0.62), y: base.y - 120 };
    }

    return { x: Math.min(safeRight, pageW * 0.82), y: base.y };
  }

  function buildPath(){
    const pageH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    const pageW = document.documentElement.clientWidth;
    ribbonLayer.style.height = pageH + 'px';
    ribbonSvg.setAttribute('viewBox', '0 0 ' + pageW + ' ' + pageH);
    ribbonSvg.setAttribute('width', pageW);
    ribbonSvg.setAttribute('height', pageH);

    const ids = ['slotHero','heroExit','slotHow1','slotHow2','slotHow3','slotTry','slotRules','slotFaq','slotCta'];
    // heroExit is synthetic — waypointXY handles it
    let pts = ids.map(function(id){ return waypointXY(id, pageW); });

    // Clean monotonic gutter path — no Y reversals, no hooks
    {
      const sy = function(el, edge){
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        return (edge === 'bottom' ? r.bottom : r.top) + window.scrollY;
      };
      const hero = document.getElementById('hero');
      const stage = document.querySelector('.hero-stage');
      const btn = document.querySelector('.hero .btn-primary');
      const how = document.getElementById('how');
      const stair = how ? how.querySelector('.stair') : null;
      const tryEl = document.getElementById('try');
      const rules = document.getElementById('rules');
      const stack = rules ? rules.querySelector('.rule-stack') : null;
      const faq = document.getElementById('faq');
      const cascade = faq ? faq.querySelector('.cascade') : null;
      const portal = document.querySelector('.portal');
      const ctaH2 = document.querySelector('.portal h2');

      const rail = isNarrow()
        ? pageW - 14
        : Math.min(pageW - 96, pageW * 0.90);

      const pts2 = [];
      // Hero: right of stage, drop below CTA button
      if (stage) {
        const sr = stage.getBoundingClientRect();
        let gx = rail;
        if (btn) {
          const br = btn.getBoundingClientRect();
          gx = Math.max(gx, br.right + (isNarrow() ? 16 : 24));
          gx = Math.min(gx, pageW - (isNarrow() ? 20 : 72));
        }
        const stageX = Math.min(gx, Math.max(sr.left + sr.width * 0.62, pageW * (isNarrow() ? 0.7 : 0.78)));
        pts2.push({ x: stageX, y: sy(stage) + sr.height * 0.55 });
        pts2.push({ x: gx, y: sy(stage, 'bottom') - 4 });
        if (btn) {
          pts2.push({ x: gx, y: sy(btn, 'bottom') + (isNarrow() ? 36 : 48) });
        } else if (hero) {
          pts2.push({ x: gx, y: sy(hero, 'bottom') + 20 });
        }
      }

      // How gutter
      if (stair) {
        const top = sy(stair) - 8;
        const bot = sy(stair, 'bottom') + 12;
        const gx = rail;
        pts2.push({ x: gx, y: top });
        pts2.push({ x: gx, y: top + (bot - top) * 0.35 });
        pts2.push({ x: gx, y: top + (bot - top) * 0.7 });
        pts2.push({ x: gx, y: bot });
      }

      // Try gutter — single vertical rail, no hook beside pet
      if (tryEl) {
        const head = tryEl.querySelector('.try-head');
        const top = head ? sy(head, 'bottom') + 16 : sy(tryEl) + 40;
        const mid = sy(tryEl) + tryEl.getBoundingClientRect().height * 0.5;
        const bot = sy(tryEl, 'bottom') + 20;
        const gx = rail;
        pts2.push({ x: gx, y: top });
        pts2.push({ x: gx, y: mid });
        pts2.push({ x: gx, y: bot });
      }

      // Rules gutter
      if (stack) {
        const top = sy(stack) - 20;
        const bot = sy(stack, 'bottom') + 20;
        const gx = isNarrow() ? pageW - 14 : rail;
        pts2.push({ x: gx, y: top });
        pts2.push({ x: gx, y: top + (bot - top) * 0.5 });
        pts2.push({ x: gx, y: bot });
      }

      // FAQ gutter then ease to CTA
      if (cascade) {
        const cr = cascade.getBoundingClientRect();
        let laneX = isNarrow() ? (pageW - 13) : Math.min(pageW - 100, Math.max(cr.right + 28, pageW - 56));
        const above = sy(cascade) - (isNarrow() ? 40 : 56);
        const below = sy(cascade, 'bottom') + (isNarrow() ? 80 : 48);
        pts2.push({ x: laneX, y: above });
        pts2.push({ x: laneX, y: above + (below - above) * 0.45 });
        pts2.push({ x: laneX, y: below });

        let ctaX = laneX;
        let ctaY = below + (isNarrow() ? 140 : 100);
        if (ctaH2) {
          const tr = ctaH2.getBoundingClientRect();
          ctaX = Math.min(laneX, Math.max(pageW * (isNarrow() ? 0.62 : 0.58), tr.right + (isNarrow() ? 8 : 20)));
          ctaX = Math.min(ctaX, pageW - (isNarrow() ? 40 : 72));
          ctaY = sy(ctaH2) - (isNarrow() ? 90 : 130);
        } else if (portal) {
          ctaY = sy(portal) + 40;
        }
        const exitY = below + 24;
        const targetY = Math.max(exitY + 80, ctaY);
        const steps = 6;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const ease = t * t * (3 - 2 * t);
          pts2.push({
            x: laneX + (ctaX - laneX) * ease,
            y: exitY + (targetY - exitY) * t
          });
        }
      } else if (ctaH2) {
        pts2.push({ x: rail, y: sy(ctaH2) - 120 });
      }

      if (isNarrow() && pts2.length) {
        const yStart = pts2[1] ? pts2[1].y : pts2[0].y;
        pts2.forEach(function(pt, i){
          if (i === 0) return; // keep the stage exit anchored
          if (pt.x < pageW - 30) return; // only the right gutter
          const sway = 5 * Math.sin((pt.y - yStart) / 260);
          pt.x = Math.min(pageW - 9, Math.max(pageW - 23, pt.x + sway));
        });
      }

      // Enforce strictly increasing Y (kills hooks/loops)
      pts2.sort(function(a, b){ return a.y - b.y; });
      const clean = [];
      let lastY = -1e9;
      for (let i = 0; i < pts2.length; i++) {
        const p = pts2[i];
        if (p.y < lastY + 8) {
          if (clean.length) clean[clean.length - 1].x = p.x;
          continue;
        }
        clean.push({ x: p.x, y: p.y });
        lastY = p.y;
      }
      if (clean.length >= 2) pts = clean;
    }


    let d = 'M ' + pts[0].x + ' ' + pts[0].y;
    for(let i=0;i<pts.length-1;i++){
      const a = pts[i], b = pts[i+1];
      const dy = b.y - a.y;
      // Keep gutter segments nearly straight so ribbon never arcs through titles
      // Smooth cubic; vertical gutters stay vertical (no hook/loop)
      const p0 = pts[Math.max(0, i-1)];
      const p3 = pts[Math.min(pts.length-1, i+2)];
      const dx = b.x - a.x;
      let tx1 = (b.x - p0.x) / 6;
      let ty1 = (b.y - p0.y) / 6;
      let tx2 = (p3.x - a.x) / 6;
      let ty2 = (p3.y - a.y) / 6;
      if (Math.abs(dx) < 18) {
        // nearly vertical segment — zero horizontal handles
        tx1 = 0; tx2 = 0;
        ty1 = dy / 3; ty2 = dy / 3;
      }
      const cx1 = a.x + tx1;
      const cy1 = a.y + ty1;
      const cx2 = b.x - tx2;
      const cy2 = b.y - ty2;
      d += ' C ' + cx1 + ' ' + cy1 + ', ' + cx2 + ' ' + cy2 + ', ' + b.x + ' ' + b.y;
    }
    ribbonPath.setAttribute('d', d);
    ribbonCore.setAttribute('d', d);

    halftone.innerHTML = '';
    const len = ribbonPath.getTotalLength();
    const colors = ['#5eb0ff','#8f7bff','#a66bff','#d66bff','#ff6ec7'];
    const n = Math.min(140, Math.max(36, Math.floor(len/20)));
    for(let i=0;i<n;i++){
      const t = n===1 ? 0 : i/(n-1);
      const p = ribbonPath.getPointAtLength(t*len);
      const p2 = ribbonPath.getPointAtLength(Math.min(len, t*len+2));
      const ang = Math.atan2(p2.y-p.y, p2.x-p.x) + Math.PI/2;
      const wave = Math.sin(t*Math.PI*5)*(isNarrow()?2:4) + Math.sin(t*Math.PI*2.2)*(isNarrow()?1:2);
      const ox = Math.cos(ang)*wave;
      const oy = Math.sin(ang)*wave;
      const r = (isNarrow()?0.9:1.2) + (i%5===0?1.8:0) + Math.abs(Math.sin(t*20))*1.1;
      const c = document.createElementNS('http://www.w3.org/2000/svg','circle');
      c.setAttribute('cx', p.x+ox);
      c.setAttribute('cy', p.y+oy);
      c.setAttribute('r', r);
      c.setAttribute('class','halftone-dot');
      c.style.color = colors[i % colors.length];
      c.dataset.t = String(t);
      /* HALFTONE_DISABLED */ /* halftone.appendChild(c); */
    }
    return { pts: pts, len: len, pageW: pageW, pageH: pageH };
  }


  let pathMeta = null;
  let pathLen = 1000;

  function measure(){
    pathMeta = buildPath();
    try {
      pathLen = ribbonPath.getTotalLength() || 1000;
    } catch(e){ pathLen = 1000; }
    initGalaxy();
    updateGalaxyProgress();
  }

  function setFace(mode){
    if(mode === 'video'){
      still.hidden = true;
      still.classList.add('is-off');
      still.style.cssText = 'display:none!important';
      video.hidden = false;
      video.classList.remove('is-off');
      video.style.cssText = '';
      try { video.play(); } catch(e){}
      return;
    }
    try { video.pause(); } catch(e){}
    video.hidden = true;
    video.classList.add('is-off');
    video.style.cssText = 'display:none!important';
    still.hidden = false;
    still.classList.remove('is-off');
    still.style.cssText = '';
    still.src = faces[mode] || faces.idle;
  }

  function placeGuide(progress){
    if(!pathMeta) return;
    const p = clamp(progress, 0, 1);
    let len;
    try { len = ribbonPath.getTotalLength(); } catch(e){ return; }
    const pt = ribbonPath.getPointAtLength(len * p);
    const size = parseFloat(getComputedStyle(root).getPropertyValue('--guide-size')) || 220;

    // scale, pose, flip — section-aware visual guide (not a parked ball)
    let scale = 1;
    let rot = 0;
    let flip = 1; // 1 = default face, -1 = mirror toward content
    const howEl = document.getElementById('how');
    const tryEl0 = document.getElementById('try');
    const rulesEl0 = document.getElementById('rules');
    const faqEl0 = document.getElementById('faq');
    const portalEl0 = document.querySelector('.portal');
    function band(el, a, b){
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      return r.top < vh * (b || 0.72) && r.bottom > vh * (a || 0.18);
    }
    if (p < 0.10) {
      scale = 1.12; rot = -6; flip = 1; setFace('video');
    } else if (band(howEl, 0.12, 0.78)) {
      scale = isNarrow() ? 1.02 : 1.14; rot = isNarrow() ? -16 : -22; flip = -1; setFace('open');
    } else if (band(tryEl0, 0.12, 0.78)) {
      scale = isNarrow() ? 0.98 : 1.08; rot = 14; flip = 1; setFace('blink');
    } else if (band(rulesEl0, 0.12, 0.78)) {
      scale = isNarrow() ? 0.92 : 1.02; rot = -12; flip = -1; setFace('squint');
    } else if (band(faqEl0, 0.1, 0.82)) {
      scale = isNarrow() ? 0.88 : 0.96; rot = 10; flip = 1; setFace('soft');
    } else if (band(portalEl0, 0.25, 0.92)) {
      scale = isNarrow() ? 1.0 : 1.1; rot = -18; flip = -1; setFace('open');
    } else if (p < 0.28) {
      scale = 0.9; rot = -10; flip = 1; setFace('open');
    } else if (p < 0.55) {
      scale = 0.86; rot = 8; flip = 1; setFace('squint');
    } else {
      scale = 0.92; rot = -8; flip = 1; setFace('soft');
    }
    if (isNarrow()) scale *= 0.94;
    if (guide) guide.style.setProperty('--guide-flip', String(flip));

    // transform-origin is top-left: x,y are visual top-left after scale
    let x = pt.x - (size * scale) / 2;
    let y = pt.y - (size * scale) / 2 - window.scrollY;

    // Pull pet off the gutter toward section content — desktop AND narrow
    {
      const pageW = document.documentElement.clientWidth;
      const pageH = window.innerHeight;
      const how = document.getElementById('how');
      const tryEl = document.getElementById('try');
      const rules = document.getElementById('rules');
      const faq = document.getElementById('faq');
      const portal = document.querySelector('.portal');
      function inView(el, topFrac, botFrac){
        if (!el) return false;
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        return r.top < vh * (botFrac || 0.75) && r.bottom > vh * (topFrac || 0.2);
      }
      if (inView(how)) {
        const body = document.querySelector('.stair-step.is-lit .stair-body') || document.querySelector('.stair-body');
        if (body) {
          const r = body.getBoundingClientRect();
          if (isNarrow()) {
            // Present the lit station from above-right
            scale = Math.min(scale, 0.9);
            x = Math.min(pageW - size * scale - 18, Math.max(pageW * 0.55, r.right - size * scale * 0.35));
            y = Math.max(52, Math.min(r.top - size * scale * 0.55, pageH * 0.22));
            rot = -18;
          } else {
            x = Math.min(x, Math.max(pageW * 0.38, r.left + r.width * 0.55 - (size * scale) / 2));
            y = Math.min(y, r.top - (size * scale) * 0.55);
            y = Math.max(52, y);
            rot = -20;
          }
        }
      } else if (inView(tryEl)) {
        const b1 = tryEl.querySelector('.bubble.b1');
        const b2 = tryEl.querySelector('.bubble.b2');
        if (b1 && b2) {
          const ra = b1.getBoundingClientRect();
          const rb = b2.getBoundingClientRect();
          if (isNarrow()) {
            // Hover above the first prompt, leading down the cascade
            scale = Math.min(scale, 0.88);
            x = Math.min(pageW - size * scale - 16, Math.max(pageW * 0.58, ra.right - size * scale * 0.2));
            y = Math.max(52, Math.min(ra.top - size * scale * 0.7, pageH * 0.18));
            rot = 12;
          } else {
            x = Math.min(x, Math.max(pageW * 0.42, (ra.right + rb.left) / 2 - (size * scale) / 2));
            y = Math.min(Math.min(ra.top, rb.top) - (size * scale) * 0.4, y);
            y = Math.max(52, y);
            rot = 12;
          }
        }
      } else if (inView(rules)) {
        const r1 = rules.querySelector('.rule-line.r1');
        const h1 = r1 ? r1.querySelector('h3') : null;
        const p1 = r1 ? r1.querySelector('p') : null;
        if (isNarrow() && h1 && p1) {
          const hr = h1.getBoundingClientRect();
          const pr = p1.getBoundingClientRect();
          scale = Math.min(scale, 0.78);
          // Beside 「谁能参加」, fully above its paragraph
          x = Math.min(pageW - size * scale - 14, Math.max(hr.right + 8, pageW - size * scale - 22));
          y = Math.max(48, Math.min(hr.top - 4, pr.top - size * scale - 12));
          rot = -14;
        } else {
          const r2 = rules.querySelector('.rule-line.r2');
          if (r2) {
            const r = r2.getBoundingClientRect();
            x = Math.min(x, Math.max(pageW * 0.46, r.left + r.width * 0.35 - (size * scale) / 2));
            y = Math.max(52, Math.min(y, r.top - size * scale * 0.25));
            rot = -10;
          }
        }
      } else if (inView(faq, 0.12, 0.85)) {
        const head = faq.querySelector('.faq-head');
        const c1 = faq.querySelector('.cascade-item.c1');
        if (head && c1) {
          const hr = head.getBoundingClientRect();
          const ir = c1.getBoundingClientRect();
          if (isNarrow()) {
            scale = Math.min(scale, 0.72);
            x = Math.min(pageW - size * scale - 14, pageW * 0.72);
            y = Math.max(48, Math.min(hr.bottom + 4, ir.top - size * scale - 10));
            rot = 8;
          } else {
            x = Math.min(x, Math.max(pageW * 0.42, ir.left + ir.width * 0.15 - (size * scale) / 2));
            y = Math.max(52, Math.min(y, (hr.bottom + ir.top) / 2 - (size * scale) / 2));
            rot = 8;
          }
        }
      } else if (inView(portal, 0.28, 0.92)) {
        const h2 = portal.querySelector('h2');
        const btn = portal.querySelector('.btn-primary');
        if (h2) {
          const r = h2.getBoundingClientRect();
          if (isNarrow()) {
            scale = Math.min(scale, 0.82);
            x = Math.min(pageW - size * scale - 14, Math.max(pageW * 0.58, r.right - size * scale * 0.15));
            y = Math.max(40, r.top - size * scale - 16);
            rot = -16;
          } else {
            x = Math.min(x, Math.max(pageW * 0.52, r.right - (size * scale) * 0.15));
            y = Math.max(52, r.top - (size * scale) - 28);
            rot = -16;
          }
        }
        if (btn) {
          // lean toward the CTA button
          const br = btn.getBoundingClientRect();
          if (y + size * scale > br.top - 8) y = Math.max(36, br.top - size * scale - 14);
        }
      }
    }

    (function clearObstacles(){
      const pageW = document.documentElement.clientWidth;
      const pageH = window.innerHeight;
      const edge = isNarrow() ? 8 : 12;
      function gw(){ return size * scale; }
      function gh(){ return size * scale; }
      function clampInView(){
        const inset = 36;
        x = Math.min(x, pageW - gw() - inset);
        x = Math.max(x, inset);
        y = Math.min(y, pageH - gh() - inset);
        y = Math.max(y, inset);
      }
      function hit(el){
        if(!el) return false;
        const r = el.getBoundingClientRect();
        return !(x+gw() < r.left || x > r.right || y+gh() < r.top || y > r.bottom);
      }
      function shoveBelow(el, pad){
        if(!el || !hit(el)) return;
        y = Math.max(y, el.getBoundingClientRect().bottom + (pad||10));
      }
      function shoveAbove(el, pad){
        if(!el || !hit(el)) return;
        y = Math.min(y, el.getBoundingClientRect().top - gh() - (pad||10));
      }
      function shoveLeftOf(el, pad){
        if(!el || !hit(el)) return;
        const r = el.getBoundingClientRect();
        const target = r.left - gw() - (pad||10);
        if (target >= edge) x = Math.min(x, target);
        else {
          shoveBelow(el, pad||12);
          scale = Math.min(scale, isNarrow() ? 0.7 : 0.78);
          x = pt.x - (size * scale) / 2;
        }
      }
      clampInView();
      // Hero: never cover eyebrow or CTA
      shoveBelow(document.querySelector('.hero .eyebrow'), 10);
      shoveLeftOf(document.querySelector('.hero .eyebrow'), 10);
      shoveBelow(document.querySelector('.hero .btn-primary'), 14);
      shoveLeftOf(document.querySelector('.hero .btn-primary'), 14);
      shoveAbove(document.querySelector('.portal h2'), 36);
      shoveAbove(document.querySelector('.portal .btn-primary'), 16);
      shoveLeftOf(document.querySelector('.portal h2'), 12);
      shoveLeftOf(document.querySelector('.portal .btn-primary'), 12);
      document.querySelectorAll('.rule-line h3').forEach(function(el){ shoveLeftOf(el, 12); shoveBelow(el, 10); shoveAbove(el, 10); });
      document.querySelectorAll('.stair-step .stair-body, .stair-step .stair-body h3, .stair-step .stair-body p').forEach(function(el){
        shoveLeftOf(el, isNarrow() ? 18 : 12); shoveAbove(el, isNarrow() ? 16 : 12); shoveBelow(el, 12);
      });
      shoveBelow(document.querySelector('.how-intro .section-lead'), 14);
      document.querySelectorAll('.stair-body h3, .stair-body p').forEach(function(el){
        shoveLeftOf(el, 10);
        shoveBelow(el, 10);
      });
      shoveBelow(document.querySelector('.try-head .section-lead'), 16);
      document.querySelectorAll('.bubble').forEach(function(el){
        shoveAbove(el, 10);
        shoveLeftOf(el, 12);
        if (hit(el)) shoveBelow(el, 14);
      });
      shoveBelow(document.querySelector('.rule-line.r2 p'), 20);
      shoveLeftOf(document.querySelector('.rule-line.r2 p'), 12);
      shoveLeftOf(document.querySelector('.rule-line.r2 h3'), 12);
      // FAQ: off every card and every +/−
      document.querySelectorAll('.cascade-item, .cascade-item .cascade-text, .cascade-item .cascade-q, .cascade-item .plus').forEach(function(el){
        shoveAbove(el, 28);
        shoveLeftOf(el, 24);
      });
      (function parkFaq(){
        const faq = document.getElementById('faq');
        if (!faq) return;
        const fr = faq.getBoundingClientRect();
        // Only when FAQ is the active band in view
        if (fr.bottom < 80 || fr.top > pageH - 80) return;
        const cascade = faq.querySelector('.cascade');
        const head = faq.querySelector('.faq-head');
        let overlaps = false;
        faq.querySelectorAll('.cascade-item, .cascade-item .cascade-text, .cascade-item .cascade-q, .cascade-item .plus').forEach(function(el){
          if (hit(el)) overlaps = true;
        });
        if (cascade) {
          const r = cascade.getBoundingClientRect();
          // Near-miss over mosaic counts; also force park when FAQ is primary view
          if (!(x+gw() < r.left - 8 || x > r.right + 8 || y+gh() < r.top - 8 || y > r.bottom + 8)) overlaps = true;
          if (fr.top < pageH * 0.55 && fr.bottom > pageH * 0.35) overlaps = true;
        }
        if (overlaps && cascade) {
          const r = cascade.getBoundingClientRect();
          const hr = head ? head.getBoundingClientRect() : null;
          scale = Math.min(scale, isNarrow() ? 0.78 : 0.88);
          x = Math.min(pageW - gw() - (isNarrow() ? 16 : 32), Math.max(edge, pageW * (isNarrow() ? 0.7 : 0.78)));
          // Prefer gap under head / above cascade
          let targetY = r.top - gh() - 18;
          if (hr && hr.bottom + 6 < r.top - 8) {
            targetY = Math.min(targetY, hr.bottom + 6);
          }
          y = Math.max(28, Math.min(targetY, r.top - gh() - 12));
          // If still overlapping after park, push fully above head
          faq.querySelectorAll('.cascade-item, .cascade-item .plus').forEach(function(el){
            if (hit(el)) {
              y = Math.min(y, (head ? head.getBoundingClientRect().top : r.top) - gh() - 8);
              y = Math.max(8, y);
            }
          });
        }
      })();
      document.querySelectorAll('.cascade-item .plus').forEach(function(el){ shoveLeftOf(el, 18); shoveAbove(el, 14); });
      // Narrow rules: keep pet off every rule paragraph — sit beside 「谁能参加」 title, above its paragraph
      if (isNarrow()) {
        const rulesEl = document.getElementById('rules');
        const rulesIn = rulesEl && (function(){ const rr = rulesEl.getBoundingClientRect(); return rr.top < pageH * 0.7 && rr.bottom > pageH * 0.2; })();
        if (rulesIn) {
          const r1 = rulesEl.querySelector('.rule-line.r1');
          const p1 = r1 ? r1.querySelector('p') : null;
          const h1 = r1 ? r1.querySelector('h3') : null;
          if (p1 && h1) {
            const pr = p1.getBoundingClientRect();
            const hr = h1.getBoundingClientRect();
            // Place beside the title, with bottom above the paragraph
            y = Math.min(y, pr.top - gh() - 10);
            x = Math.min(pageW - gw() - 16, Math.max(hr.right + 16, pageW - gw() - 28));
            document.querySelectorAll('.rule-line p, .rule-line h3, .rules-head, .link-more').forEach(function(el){
              if (hit(el)) {
                // lift above the paragraph if still colliding
                if (el === p1 || p1.contains(el)) y = pr.top - gh() - 10;
              }
            });
          }
        }
      }
      // Narrow how: keep pet off station cards entirely
      if (isNarrow()) {
        const how = document.getElementById('how');
        const howInView = how && (function(){
          const hr = how.getBoundingClientRect();
          return hr.top < pageH * 0.7 && hr.bottom > pageH * 0.25;
        })();
        scale = Math.min(scale, 0.82);
        // Prefer content-relative x from waypoint; only nudge into gutter if overlapping a card
        x = Math.min(pageW - gw() - 16, Math.max(edge, Math.min(x, pageW * 0.78)));
        if (howInView) {
          // Park in right gutter in a gap between stations (or above nearest body)
          const bodies = [...document.querySelectorAll('.stair-body')];
          let parked = false;
          for (let i = 0; i < bodies.length; i++) {
            const r = bodies[i].getBoundingClientRect();
            const overlaps = !(x+gw() < r.left-4 || x > r.right+4 || y+gh() < r.top-4 || y > r.bottom+4);
            if (!overlaps) continue;
            // try gap above this body
            const above = r.top - gh() - 12;
            const prev = i > 0 ? bodies[i-1].getBoundingClientRect() : null;
            if (above >= 10 && (!prev || above >= prev.bottom + 4)) {
              y = above;
              parked = true;
              break;
            }
            // try gap below this body before next
            const next = i+1 < bodies.length ? bodies[i+1].getBoundingClientRect() : null;
            const below = r.bottom + 10;
            if (!next || below + gh() <= next.top - 4) {
              y = Math.min(pageH - gh() - 8, below);
              parked = true;
              break;
            }
          }
          if (!parked) {
            // default: above the lowest visible body that we still clip
            bodies.forEach(function(el){
              const r = el.getBoundingClientRect();
              if (!(x+gw() < r.left || x > r.right || y+gh() < r.top || y > r.bottom)) {
                y = Math.max(28, Math.min(y, r.top - gh() - 12));
              }
            });
          }
        } else {
          document.querySelectorAll('.stair-body').forEach(function(el){
            const r = el.getBoundingClientRect();
            if (!(x+gw() < r.left || x > r.right || y+gh() < r.top || y > r.bottom)) {
              y = Math.max(28, Math.min(y, r.top - gh() - 12));
            }
          });
        }
      }
      // When bottom CTA is the primary view, arrive there (don't linger on FAQ)
      (function parkCta(){
        const portal = document.querySelector('.portal');
        if (!portal) return;
        const pr = portal.getBoundingClientRect();
        if (!(pr.top < pageH * 0.55 && pr.bottom > pageH * 0.4)) return;
        const h2 = portal.querySelector('h2');
        const btn = portal.querySelector('.btn-primary');
        scale = Math.min(scale, isNarrow() ? 0.84 : 0.96);
        if (h2) {
          const hr = h2.getBoundingClientRect();
          x = Math.min(pageW - gw() - (isNarrow() ? 16 : 32), Math.max(isNarrow() ? 16 : 32, isNarrow() ? pageW * 0.62 : pageW * 0.58));
          y = Math.max(16, hr.top - gh() - (isNarrow() ? 18 : 36));
        }
        if (btn && hit(btn)) {
          y = Math.min(y, btn.getBoundingClientRect().top - gh() - 12);
        }
        if (h2 && hit(h2)) {
          y = Math.min(y, h2.getBoundingClientRect().top - gh() - 12);
          y = Math.max(28, y);
        }
      })();
      clampInView();
      y = Math.max(36, Math.min(y, window.innerHeight - gh() - 28));
      x = Math.min(x, pageW - gw() - (isNarrow() ? 18 : 28));
      x = Math.max(x, isNarrow() ? 18 : 28);
    })();
    // hard viewport inset — keep rotated AABB fully inside
    {
      const _pw = document.documentElement.clientWidth;
      const _gw = size * scale;
      const _rad = Math.abs(rot * Math.PI / 180);
      // After scale+rotate around top-left, top of AABB can rise by gw*sin
      const _lift = Math.ceil(_gw * Math.sin(_rad)) + 6;
      const _side = Math.ceil(_gw * (1 - Math.cos(_rad))) + 6;
      y = Math.max(48 + _lift, Math.min(y, window.innerHeight - _gw - _lift - 16));
      x = Math.min(Math.max(x, 16 + _side), _pw - _gw - _side - 16);
      // Near top of viewport, kill rotation so the pet does not tip out
      if (y < 96) rot = 0;
    }
    guide.style.transform = 'translate3d('+x+'px,'+y+'px,0) rotate('+rot+'deg) scale('+scale+')';

    // light steps near guide
    document.querySelectorAll('.stair-step').forEach(function(el){
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height/2;
      const lit = Math.abs(mid - (pt.y - window.scrollY)) < Math.max(140, r.height*0.7);
      el.classList.toggle('is-lit', lit);
    });

    updateGalaxyProgress();
  }

  function scrollProgress(){
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp(window.scrollY / max, 0, 1);
  }

  function onScroll(){ placeGuide(scrollProgress()); updateGalaxyProgress(); }

  function reveal(){
    const io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(e.isIntersecting) e.target.classList.add('is-in'); });
    },{threshold:0.12, rootMargin:'0px 0px -6% 0px'});
    document.querySelectorAll('.stair-step, .bubble, .rule-line').forEach(function(el){ io.observe(el); });
  }

  function boot(){
    measure();
    guide.classList.add('is-ready');
    setFace('video');
    placeGuide(scrollProgress());
    reveal();
    if(!reduce) loopGalaxy(0);
    else paintGalaxy(0);

    if(!reduce && window.gsap && window.ScrollTrigger){
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.addEventListener('refreshInit', measure);
      ScrollTrigger.create({
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: function(self){ placeGuide(self.progress); },
        invalidateOnRefresh: true
      });
      gsap.to('.price', {
        y: isNarrow() ? -16 : -36, ease:'none',
        scrollTrigger:{ trigger:'#hero', start:'top top', end:'bottom top', scrub:true }
      });
    } else {
      window.addEventListener('scroll', onScroll, {passive:true});
    }

    let resizeTimer;
    window.addEventListener('resize', function(){
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function(){
        measure();
        placeGuide(scrollProgress());
        if(window.ScrollTrigger) ScrollTrigger.refresh();
      }, 120);
    });
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', function(){
    measure(); placeGuide(scrollProgress());
    if(window.ScrollTrigger) ScrollTrigger.refresh();
  });
})();
