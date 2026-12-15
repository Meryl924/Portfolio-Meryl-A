/* Universe: the sky behind the page.
   Dark theme: a night sky. Three layers of twinkling stars that drift with the scroll and the pointer and stretch into
   trails as you scroll, frequent shooting stars (a shower in the sky section, one more on every click there),
   constellations that draw themselves around the pointer.
   Light theme: a daytime sky. A blue gradient, a soft sun, and clouds that drift and move with the scroll. No stars. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 760px)');
  const cv = document.createElement('canvas');
  cv.id = 'universe'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const g = cv.getContext('2d');
  if (!g) return;
  const root = document.documentElement;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let W = 0, H = 0, dpr = 1, dark = true, stars = [], neb = null, clouds = [], sprites = [];
  let mx = 0, my = 0, smx = 0, smy = 0, px = -999, py = -999, sy = scrollY, ssy = scrollY, lastSy = scrollY, svel = 0;
  let shoots = [], nextShoot = 1.5, t0 = performance.now(), last = 0;

  const LAYERS = [{ n: 70, depth: .12, size: [.5, 1], a: [.18, .42] }, { n: 26, depth: .3, size: [.8, 1.4], a: [.25, .5] }, { n: 7, depth: .62, size: [1.1, 2], a: [.35, .6] }];
  function seed() {
    const k = small.matches ? .45 : 1;
    stars = [];
    LAYERS.forEach((L, li) => {
      for (let i = 0; i < Math.round(L.n * k); i++) {
        const warm = Math.random();
        stars.push({ l: li, x: Math.random(), y: Math.random(), r: rnd(...L.size), a: rnd(...L.a), p: rnd(0, 6.28), s: rnd(.4, 1.6),
          c: warm < .1 ? 'r' : warm < .5 ? 'b' : 'w', f: li === 2 && Math.random() < .35 });
      }
    });
  }
  function nebulae() {
    neb = document.createElement('canvas'); neb.width = Math.ceil(W / 2); neb.height = Math.ceil(H / 2);
    const n = neb.getContext('2d'), w = neb.width, h = neb.height;
    const blob = (x, y, r, rgb, a) => { const gr = n.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * Math.max(w, h)); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); n.fillStyle = gr; n.fillRect(0, 0, w, h); };
    if (dark) { blob(.82, .1, .5, '56,102,241', .34); blob(.12, .9, .45, '229,56,59', .14); blob(.5, .55, .6, '30,60,160', .16); blob(.08, .18, .32, '110,80,230', .13); }
  }

  /* ---------- Clouds (light theme) ---------- */
  function cloudSprite(w, h, seedv) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    let s = seedv; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const puffs = 11 + Math.floor(r() * 5);
    for (let i = 0; i < puffs; i++) {
      const px2 = w * (.14 + .72 * (i / (puffs - 1))) + (r() - .5) * w * .06;
      const mid = 1 - Math.abs(i / (puffs - 1) - .5) * 1.5;
      const rad = h * (.26 + .3 * mid * (.6 + r() * .6));
      const py2 = h * .62 - rad * .35 + (r() - .5) * h * .08;
      const gr = x.createRadialGradient(px2, py2, rad * .1, px2, py2, rad);
      gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.55, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.beginPath(); x.arc(px2, py2, rad, 0, 6.2832); x.fill();
    }
    // a pale blue underside so the cloud has a body
    x.globalCompositeOperation = 'source-atop';
    const sh = x.createLinearGradient(0, h * .35, 0, h * .85);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(150,180,225,.5)');
    x.fillStyle = sh; x.fillRect(0, 0, w, h);
    return c;
  }
  function makeClouds() {
    sprites = [cloudSprite(520, 210, 11), cloudSprite(460, 190, 23), cloudSprite(600, 230, 37), cloudSprite(420, 170, 53)];
    const n = small.matches ? 7 : 12;
    clouds = Array.from({ length: n }, (_, i) => {
      const depth = rnd(.15, 1);
      return { s: sprites[i % sprites.length], x: Math.random(), y: rnd(.02, 1.05), depth, k: .55 + depth * .9, v: (4 + depth * 14) * (Math.random() < .12 ? -1 : 1), a: .5 + depth * .4 };
    });
    clouds.sort((a, b) => a.depth - b.depth);
  }
  function puff(x, y) { // a click in the sky adds a small cloud
    if (!sprites.length) return;
    clouds.push({ s: sprites[(Math.random() * sprites.length) | 0], x: x / W, y: y / H, depth: .5, k: .4, v: 10, a: 0, grow: 0, born: true });
    if (clouds.length > 26) clouds.splice(0, clouds.length - 26);
  }

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, small.matches ? 1.25 : 1.5);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    nebulae(); if (!stars.length) seed(); if (!sprites.length) makeClouds();
    if (reduce.matches) draw(0);
  }
  function theme() { dark = root.dataset.theme === 'dark'; nebulae(); if (reduce.matches) draw(0); }

  const col = (c, a) => c === 'r' ? `rgba(255,150,160,${a})` : c === 'b' ? `rgba(170,200,255,${a})` : `rgba(255,255,255,${a})`;
  const inSky = () => root.classList.contains('sky-on');

  /* ---------- Shooting stars ---------- */
  function launch(t, at) {
    const dir = Math.random() < .5 ? 1 : -1, ang = rnd(.22, .62), len = rnd(340, 620);
    const x = at ? at.x - Math.cos(ang) * len * dir * .5 : rnd(W * (dir > 0 ? .05 : .4), W * (dir > 0 ? .6 : .95));
    const y = at ? at.y - Math.sin(ang) * len * .5 : rnd(0, H * .45);
    shoots.push({ t, d: rnd(.75, 1.25), x, y, dx: Math.cos(ang) * len * dir, dy: Math.sin(ang) * len, w: rnd(1.4, 2.4) });
    if (shoots.length > 9) shoots.shift();
  }
  function drawShoots(t) {
    for (let i = shoots.length - 1; i >= 0; i--) {
      const s = shoots[i], k = (t - s.t) / s.d;
      if (k >= 1) { shoots.splice(i, 1); continue; }
      const e = 1 - Math.pow(1 - k, 2.2), x = s.x + s.dx * e, y = s.y + s.dy * e;
      const tl = .2 * Math.sin(Math.PI * Math.min(1, k * 1.1));
      const tx = x - s.dx * tl, ty = y - s.dy * tl;
      const gr = g.createLinearGradient(tx, ty, x, y);
      gr.addColorStop(0, 'rgba(160,195,255,0)'); gr.addColorStop(.7, 'rgba(200,220,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
      g.save();
      g.globalAlpha = Math.min(1, (1 - k) * 2.2);
      g.strokeStyle = gr; g.lineWidth = s.w; g.lineCap = 'round'; g.shadowColor = 'rgba(160,195,255,.9)'; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, s.w * 1.1, 0, 6.2832); g.fill();
      g.restore();
    }
  }

  /* ---------- Draw ---------- */
  function drawDay(t) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#5ea4ff'); sky.addColorStop(.55, '#a8d0ff'); sky.addColorStop(1, '#e6f2ff');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // sun glow, upper right, drifting a little with the pointer
    const sx = W * .84 + smx * -22, sy2 = H * .1 + smy * -14 - ssy * .01 % 30, R = Math.max(W, H) * .42;
    const sun = g.createRadialGradient(sx, sy2, 0, sx, sy2, R);
    sun.addColorStop(0, 'rgba(255,250,225,.95)'); sun.addColorStop(.12, 'rgba(255,244,200,.55)'); sun.addColorStop(1, 'rgba(255,244,200,0)');
    g.fillStyle = sun; g.fillRect(0, 0, W, H);
    // clouds: slow drift, parallax with scroll and pointer, they stretch a touch while scrolling
    const boost = inSky() ? 2.2 : 1;
    for (const c of clouds) {
      if (c.born) { c.grow = Math.min(1, (c.grow || 0) + .02); c.a = .85 * c.grow; }
      const w = c.s.width * c.k * (c.born ? (.6 + c.grow * .4) : 1), h = c.s.height * c.k * (c.born ? (.6 + c.grow * .4) : 1);
      c.x += (c.v * boost / W) * .033 * (reduce.matches ? 0 : 1);
      let x = ((c.x * W + smx * -40 * c.depth) % (W + w * 2) + (W + w * 2)) % (W + w * 2) - w;
      let y = c.y * H - ssy * c.depth * .22 + smy * -26 * c.depth;
      y = ((y % (H + h * 2)) + (H + h * 2)) % (H + h * 2) - h;
      g.globalAlpha = c.a;
      g.drawImage(c.s, x, y, w * (1 + Math.min(.25, Math.abs(svel) * .006)), h);
    }
    g.globalAlpha = 1;
  }
  function drawNight(t) {
    g.clearRect(0, 0, W, H);
    if (neb) { g.globalAlpha = .1; const ox = smx * -14, oy = -ssy * .03 % (H * .1) + smy * -10; g.drawImage(neb, -20 + ox, -20 + oy, W + 40, H + 40); g.globalAlpha = 1; }
    const near = [];
    const trail = Math.min(60, Math.abs(svel)) * (svel > 0 ? 1 : -1);
    for (const s of stars) {
      const L = LAYERS[s.l];
      let x = (s.x * W + smx * L.depth * 46 + t * 1.4 * L.depth) % W; if (x < 0) x += W;
      let y = (s.y * H - ssy * L.depth * .22 + smy * L.depth * 34) % H; if (y < 0) y += H;
      const tw = reduce.matches ? 1 : .55 + .45 * Math.sin(t * s.s + s.p);
      const a = s.a * tw;
      // scrolling stretches stars into short trails, even at a slow pace
      const len = trail * (.5 + L.depth * 2.2);
      if (Math.abs(len) > .8) { g.strokeStyle = col(s.c, a * .8); g.lineWidth = Math.max(.7, s.r * .9); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len * .22); g.stroke(); }
      g.fillStyle = col(s.c, a);
      g.beginPath(); g.arc(x, y, s.r, 0, 6.2832); g.fill();
      if (s.f && tw > .8) { const q = s.r * 5 * tw; g.strokeStyle = col(s.c, a * .35); g.lineWidth = .7; g.beginPath(); g.moveTo(x - q, y); g.lineTo(x + q, y); g.moveTo(x, y - q); g.lineTo(x, y + q); g.stroke(); }
      if (s.l === 2) near.push(x, y);
    }
    if (!reduce.matches && px > -900) {
      const R = 190, pts = [];
      for (let i = 0; i < near.length; i += 2) { const d = Math.hypot(near[i] - px, near[i + 1] - py); if (d < R) pts.push([near[i], near[i + 1], 1 - d / R]); }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d < 120) { g.strokeStyle = `rgba(160,195,255,${.16 * Math.min(pts[i][2], pts[j][2]) * (1 - d / 120)})`; g.lineWidth = .8; g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[j][0], pts[j][1]); g.stroke(); }
      }
    }
    drawShoots(t);
  }
  function draw(t) { if (dark) drawNight(t); else drawDay(t); }
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || root.classList.contains('perf-lite')) return;
    const t = (now - t0) / 1000;
    if (now - last < 33) return;
    last = now;
    smx += (mx - smx) * .05; smy += (my - smy) * .05; ssy += (sy - ssy) * .08;
    svel += ((sy - lastSy) - svel) * .25; lastSy = sy; if (Math.abs(svel) < .05) svel = 0;
    if (dark && !reduce.matches && t > nextShoot) { launch(t); nextShoot = t + (inSky() ? rnd(.3, 1) : rnd(1.8, 4.2)); }
    draw(t);
  }
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; } }, { passive: true });
  document.addEventListener('pointerleave', () => { px = py = -999; });
  addEventListener('scroll', () => { sy = scrollY; if (reduce.matches) { ssy = sy; draw(0); } }, { passive: true });
  addEventListener('resize', resize);
  // a click in the sky section: a shooting star at night, a new cloud by day
  addEventListener('mg-wish', e => { const d = e.detail || {}; const now = (performance.now() - t0) / 1000; if (dark) { launch(now, { x: d.x, y: d.y }); } else puff(d.x, d.y); });
  new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  dark = root.dataset.theme === 'dark';
  resize();
  if (!reduce.matches) requestAnimationFrame(frame);
})();
