/* Mega immersion layer. Reads the page only; content, routing and translations are untouched.
   Pieces: floating objects with depth, warp streaks tied to scroll speed, particle portrait, cursor with labels,
   magnetic buttons, scroll-driven marquees, and an Immersion switch so the visitor stays in control. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = matchMedia('(max-width: 760px)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const t = s => (window.I18N && I18N.t ? I18N.t(s) : s);
  const home = () => document.querySelector('.page[data-page="home"]');
  const onHome = () => { const h = home(); return !!h && h.classList.contains('active'); };

  /* ---------- Immersion switch ---------- */
  let calm = reduce;
  try { const s = localStorage.getItem('mg-calm'); if (s !== null) calm = s === '1'; } catch (_) {}
  const applyCalm = () => { root.classList.toggle('mg-calm', calm); btn.setAttribute('aria-pressed', String(!calm)); };
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'music-btn mg-toggle';
  btn.setAttribute('aria-label', 'Immersion'); btn.title = 'Immersion';
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/></svg>';
  btn.addEventListener('click', () => { calm = !calm; try { localStorage.setItem('mg-calm', calm ? '1' : '0'); } catch (_) {} applyCalm(); });
  document.body.appendChild(btn);
  applyCalm();
  if (reduce) { btn.hidden = true; return; }

  /* ---------- Shared state ---------- */
  let sy = scrollY, vel = 0, lastSy = scrollY, mx = innerWidth / 2, my = innerHeight / 2, pmx = mx, pmy = my;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
  const dark = () => root.getAttribute('data-theme') === 'dark';

  /* ---------- Warp streaks ---------- */
  const wc = document.createElement('canvas'); wc.id = 'mg-warp'; wc.setAttribute('aria-hidden', 'true');
  document.body.appendChild(wc);
  const wg = wc.getContext('2d');
  let WW = 0, WH = 0;
  const sizeWarp = () => { const dpr = Math.min(devicePixelRatio || 1, 1.5); WW = wc.width = Math.floor(innerWidth * dpr); WH = wc.height = Math.floor(innerHeight * dpr); wg.setTransform(dpr, 0, 0, dpr, 0, 0); };
  sizeWarp(); addEventListener('resize', sizeWarp, { passive: true });
  const stars = Array.from({ length: small ? 60 : 130 }, () => ({ a: rnd(0, 6.283), r: rnd(.05, 1), s: rnd(.4, 1.2) }));
  function tickWarp() {
    const v = Math.min(Math.abs(vel), 90);
    const on = !calm && dark() && v > 14;
    wc.style.opacity = on ? String(clamp((v - 14) / 40, 0, 1) * .9) : '0'; wc.style.visibility = on ? 'visible' : 'hidden';
    if (!on) { if (wc.dataset.dirty) { wg.clearRect(0, 0, innerWidth, innerHeight); wc.dataset.dirty = ''; } return; }
    wc.dataset.dirty = '1';
    const w = innerWidth, h = innerHeight, cx = w / 2, cy = h / 2, R = Math.hypot(cx, cy);
    wg.clearRect(0, 0, w, h);
    wg.lineCap = 'round';
    const dir = vel > 0 ? 1 : -1;
    for (const s of stars) {
      s.r += dir * (v / 900) * s.s * (.4 + s.r);
      if (s.r > 1) s.r -= .95; if (s.r < .04) s.r += .95;
      const r0 = s.r * R, len = (v / 90) * 120 * s.r * s.s + 4;
      const x0 = cx + Math.cos(s.a) * r0, y0 = cy + Math.sin(s.a) * r0;
      const x1 = cx + Math.cos(s.a) * (r0 - dir * len), y1 = cy + Math.sin(s.a) * (r0 - dir * len);
      wg.strokeStyle = dark() ? 'rgba(150,180,255,' + (.35 + s.r * .6) + ')' : 'rgba(56,102,241,' + (.25 + s.r * .5) + ')';
      wg.lineWidth = .8 + s.r * 1.8;
      wg.beginPath(); wg.moveTo(x0, y0); wg.lineTo(x1, y1); wg.stroke();
    }
  }

  /* ---------- Magnetic buttons ---------- */
  if (fine) {
    const MAG = '.btn, .hx-btn, .nav .btn';
    document.addEventListener('pointermove', e => {
      document.querySelectorAll('.mg-mag').forEach(m => { if (!m.matches(':hover')) { m.style.translate = ''; m.classList.remove('mg-mag'); } });
      const b = e.target.closest && e.target.closest(MAG);
      if (!b) return;
      const r = b.getBoundingClientRect();
      const px = (e.clientX - (r.left + r.width / 2)) / r.width, py = (e.clientY - (r.top + r.height / 2)) / r.height;
      b.classList.add('mg-mag'); b.style.translate = (px * 10).toFixed(1) + 'px ' + (py * 8).toFixed(1) + 'px';
    }, { passive: true });
  }

  /* ---------- Sky section: a shower while it is in view, a click adds a star or a cloud ---------- */
  const sky = document.getElementById('sky');
  if (sky) {
    new IntersectionObserver(es => es.forEach(e => root.classList.toggle('sky-on', e.isIntersecting && !calm)), { threshold: .35 }).observe(sky);
    sky.addEventListener('pointerdown', e => { if (calm || e.target.closest('a, button')) return; dispatchEvent(new CustomEvent('mg-wish', { detail: { x: e.clientX, y: e.clientY } })); });
  }

  /* ---------- Particle portrait ---------- */
  const fig = document.querySelector('.hx-fig');
  const photo = fig && fig.querySelector('.hx-photo');
  let pp = null;
  function buildPortrait() {
    if (!fig || !photo || pp || small) return;
    const rect = fig.getBoundingClientRect();
    if (rect.width < 80) return;
    const W = Math.round(rect.width), H = Math.round(rect.height);
    const off = document.createElement('canvas'); off.width = W; off.height = H;
    const og = off.getContext('2d', { willReadFrequently: true });
    // the image is object-fit: contain, bottom aligned
    const iw = photo.naturalWidth, ih = photo.naturalHeight; if (!iw) return;
    const k = Math.min(W / iw, H / ih), dw = iw * k, dh = ih * k, ox = (W - dw) / 2, oy = H - dh;
    og.drawImage(photo, ox, oy, dw, dh);
    let data; try { data = og.getImageData(0, 0, W, H).data; } catch (_) { return; }
    const step = Math.max(4, Math.round(W / 95));
    const pts = [];
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
      const i = (y * W + x) * 4, a = data[i + 3];
      if (a < 150) continue;
      const fade = y > H * .6 ? 1 - (y - H * .6) / (H * .4) : 1;
      const edge = Math.min(1, x / (W * .09), (W - x) / (W * .09));
      const al = fade * edge; if (al < .08) continue;
      pts.push({ tx: x, ty: y, c: 'rgb(' + data[i] + ',' + data[i + 1] + ',' + data[i + 2] + ')', a: al });
    }
    const cv = document.createElement('canvas'); cv.className = 'mg-pp'; cv.setAttribute('aria-hidden', 'true');
    const dpr = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * dpr; cv.height = H * dpr;
    fig.appendChild(cv);
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    pts.forEach(p => { const ang = rnd(0, 6.283), rr = rnd(.4, 1.3) * Math.max(W, H); p.x = W / 2 + Math.cos(ang) * rr; p.y = H / 2 + Math.sin(ang) * rr * .7; p.vx = p.vy = 0; p.d = rnd(0, .5); });
    pp = { cv, g, W, H, pts, dust: [], t0: performance.now(), step, phase: 'form', alpha: 1 };
    fig.classList.add('mg-forming');
    setTimeout(() => { if (fig) fig.classList.remove('mg-forming'); }, 4200);
  }
  function tickPortrait(now) {
    if (!pp) return;
    const { g, W, H, pts } = pp;
    const el = (now - pp.t0) / 1000;
    g.clearRect(0, 0, W, H);
    const live = !calm && onHome();
    if (pp.phase === 'form' && live) {
      let settled = 0;
      for (const p of pts) {
        if (el < p.d) continue;
        p.vx += (p.tx - p.x) * .035; p.vy += (p.ty - p.y) * .035; p.vx *= .86; p.vy *= .86; p.x += p.vx; p.y += p.vy;
        if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) < 1.5) settled++;
        g.globalAlpha = p.a * pp.alpha; g.fillStyle = p.c; g.fillRect(p.x, p.y, pp.step * .8, pp.step * .8);
      }
      if (el > 2.6) { fig.classList.remove('mg-forming'); pp.alpha -= .03; if (pp.alpha <= 0) { pp.phase = 'dust'; pp.alpha = 0; } }
    } else if (pp.phase === 'form') { fig.classList.remove('mg-forming'); pp.phase = 'dust'; }
    // dust: the portrait sheds particles where the pointer passes
    if (pp.phase === 'dust' && live && fine) {
      const r = fig.getBoundingClientRect();
      const px = mx - r.left, py = my - r.top;
      const sp = Math.hypot(mx - pmx, my - pmy);
      if (px > 0 && py > 0 && px < W && py < H && sp > 3) {
        const near = pts.filter(p => Math.abs(p.tx - px) < 46 && Math.abs(p.ty - py) < 46);
        for (let i = 0; i < Math.min(8, near.length); i++) {
          const p = near[(Math.random() * near.length) | 0];
          pp.dust.push({ x: p.tx, y: p.ty, vx: (p.tx - px) * .05 + rnd(-1, 1) + (mx - pmx) * .05, vy: (p.ty - py) * .05 + rnd(-1.4, .4), life: 1, c: p.c, s: rnd(2, 4.2) });
        }
        if (pp.dust.length > 260) pp.dust.splice(0, pp.dust.length - 260);
      }
    }
    for (let i = pp.dust.length - 1; i >= 0; i--) {
      const d = pp.dust[i]; d.x += d.vx; d.y += d.vy; d.vx *= .97; d.vy = d.vy * .97 + .02; d.life -= .018;
      if (d.life <= 0) { pp.dust.splice(i, 1); continue; }
      g.globalAlpha = d.life; g.fillStyle = d.c; g.fillRect(d.x, d.y, d.s, d.s);
    }
    g.globalAlpha = 1;
  }
  const tryPortrait = () => { if (photo && photo.complete) buildPortrait(); else if (photo) photo.addEventListener('load', buildPortrait, { once: true }); };
  // start once the intro loader is gone, so the viewer actually sees it assemble
  (function waitLoader() {
    if (!root.classList.contains('loading')) { setTimeout(tryPortrait, 250); return; }
    const mo = new MutationObserver(() => { if (!root.classList.contains('loading')) { mo.disconnect(); setTimeout(tryPortrait, 250); } });
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    setTimeout(() => { mo.disconnect(); tryPortrait(); }, 9000);
  })();

  /* ---------- Main loop ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    sy = scrollY;
    const raw = (sy - lastSy) / Math.max(dt, .008) / 60;
    vel += (raw - vel) * .12; lastSy = sy;
    if (Math.abs(vel) < .05) vel = 0;
    if (!document.hidden) {
      tickWarp(); tickPortrait(now);
    }
    pmx = mx; pmy = my;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
