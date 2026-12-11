(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v || 0));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  // Motion plays by default. A visitor can switch it off with the "Motion" button; the choice is remembered.
  let motionPref = null; try { motionPref = localStorage.getItem('motion'); } catch (e) {}
  const still = motionPref === 'off';
  document.addEventListener('DOMContentLoaded', () => $$('[data-motion]').forEach(btn => {
    btn.textContent = still ? 'Turn motion on' : 'Turn motion off';
    btn.addEventListener('click', () => { try { localStorage.setItem('motion', still ? 'on' : 'off'); } catch (e) {} scrollTo(0, 0); location.reload(); });
  }));
  let helixAlpha = still ? 1 : 0;
  if (still) document.documentElement.classList.add('still');
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  function fit(c) {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return { x, w, h };
  }
  function onView(el, cb) { const o = new IntersectionObserver(e => cb(e[0].isIntersecting), { rootMargin: '80px' }); o.observe(el); }

  /* ---------- helix ribbon ---------- */
  (function helix() {
    const c = $('#helix'); if (!c) return;
    let live = true, t0 = performance.now();
    onView(c, v => { if (v && !live) { live = true; requestAnimationFrame(draw); } else live = v; });
    const quads = [];
    function ribbon(x, o, t) {
      const N = o.n, tilt = o.tilt, ct = Math.cos(tilt), st = Math.sin(tilt), f = 900;
      let prev = null;
      for (let i = 0; i <= N; i++) {
        const u = i / N - .5, a = u * o.turns * Math.PI * 2 + t * o.speed + o.phase + scrollY * .0022;
        const R = o.R * (.72 + .28 * Math.sin(u * 5 + t * .25 + o.phase));
        const pt = ang => {
          const lx = R * Math.cos(ang), lz = R * Math.sin(ang), ly = u * o.L, s = f / (f + lz);
          return [o.cx + (lx * ct - ly * st) * s, o.cy + (lx * st + ly * ct) * s, lz];
        };
        const A = pt(a), B = pt(a + o.width);
        if (prev) quads.push({ p: [prev[0], prev[1], B, A], z: (A[2] + B[2] + prev[0][2] + prev[1][2]) / 4, face: Math.cos(a + o.width / 2 + .6), u, o });
        prev = [A, B];
      }
    }
    function draw() {
      if (!live) return;
      if (helixAlpha < .01) { requestAnimationFrame(draw); return; }
      const { x, w, h } = fit(c), t = (performance.now() - t0) / 1000, m = Math.min(w, h), mob = w < 820;
      x.clearRect(0, 0, w, h); quads.length = 0;
      const base = { cx: mob ? w * .7 : w * .73, cy: mob ? h * .34 : h * .5, L: Math.max(w, h) * 1.35, tilt: -.5, n: 190 };
      ribbon(x, { ...base, R: m * (mob ? .2 : .23), turns: 2.6, speed: .32, phase: 0, width: 1.15, hot: 1 }, t);
      ribbon(x, { ...base, R: m * (mob ? .2 : .23), turns: 2.6, speed: .32, phase: Math.PI, width: .28, hot: 0 }, t);
      quads.sort((a, b) => b.z - a.z);
      for (const q of quads) {
        const k = (q.face + 1) / 2, depth = clamp(1 - (q.z / (m * .23) + 1) / 2), edge = clamp(1 - Math.abs(q.u) * 2.1) ** .6;
        let r, g, b, al;
        if (q.o.hot) { r = lerp(120, 255, k); g = lerp(28, 190, k * k); b = lerp(8, 96, k ** 3); al = (.22 + .7 * depth) * edge * (mob ? .7 : 1); }
        else { r = 243; g = 239; b = 230; al = (.08 + .5 * depth) * edge * (mob ? .6 : 1); }
        x.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${al.toFixed(3)})`;
        x.beginPath(); x.moveTo(q.p[0][0], q.p[0][1]); x.lineTo(q.p[1][0], q.p[1][1]); x.lineTo(q.p[2][0], q.p[2][1]); x.lineTo(q.p[3][0], q.p[3][1]); x.closePath(); x.fill();
      }
      if (!still) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw); addEventListener('resize', () => still && draw());
  })();

  /* ---------- intro: fall through the event horizon ---------- */
  (function intro() {
    const sec = $('.intro'), c = $('#hole'); if (!sec || !c || still) return;
    const helix = $('#helix'), veil = $('.veil'), flash = $('.flash'), cue = $('#cue'), skip = $('.skip-intro'), hudL = $('#hudLabel'), hudV = $('#hudVal');
    const B = n => $(`[data-beat="${n}"]`, sec);
    //            el    in0   in1   out0  out1  exit scale
    const beats = [[B(0), -1, -1, .06, .14, 2.3], [B(1), .135, .18, .235, .28, 1.5], [B(2), .265, .31, .365, .41, 1.5], [B(3), .395, .445, .53, .6, 1.7], [B(4), .66, .7, .755, .795, 1.2], [B(5), .8, .885, 2, 2, 1]];
    const r = rng(77), stars = Array.from({ length: 760 }, () => ({ a: r() * 6.283, r: .16 + Math.pow(r(), .7) * 2.1, s: .4 + r() * 1.3, al: .25 + r() * .75, tw: .6 + r() * 2.4, p: r() * 6.28, d: .4 + r() * 1.1, w: 0 }));
    stars.forEach(s => s.w = .012 / Math.pow(s.r, 1.5));
    const clumps = Array.from({ length: 54 }, () => ({ k: 1.28 + Math.pow(r(), 1.4) * 2.3, a: r() * 6.283, sp: .5 + r() * .7, len: .12 + r() * .5, al: .25 + r() * .6 }));
    let target = 0, p = 0, live = true; const t0 = performance.now();
    const read = () => { const b = sec.getBoundingClientRect(); target = clamp(-b.top / (b.height - innerHeight)); };
    function setBeat([el, a, b, c2, d, ex], P) {
      let o = 0, sc = 1, bl = 0, y = 0;
      if (P < a) o = 0;
      else if (P < b) { const k = smooth((P - a) / (b - a)); o = k; sc = lerp(.86, 1, k); bl = (1 - k) * 20; y = (1 - k) * 46; }
      else if (P <= c2) { o = 1; sc = 1 + clamp((P - b) / Math.max(.0001, c2 - b)) * .05; }
      else if (P < d) { const k = Math.pow((P - c2) / (d - c2), 1.6); o = 1 - k; sc = 1.05 + k * (ex - 1); bl = k * 16; y = -k * 26; }
      if (o <= .001) { if (el.style.visibility !== 'hidden') { el.style.visibility = 'hidden'; el.style.opacity = 0; } return; }
      el.style.visibility = 'visible'; el.style.opacity = o.toFixed(3);
      el.style.transform = `translate3d(0,${y.toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
      el.style.filter = bl > .3 ? `blur(${bl.toFixed(1)}px)` : 'none';
    }
    function disc(x, R, t, front) {
      const K = 24, lg = x.createLinearGradient(-R * 3.8, 0, R * 3.8, 0);
      lg.addColorStop(0, 'rgba(255,170,90,.0)'); lg.addColorStop(.16, 'rgba(255,214,160,1)'); lg.addColorStop(.42, 'rgba(255,150,70,.95)'); lg.addColorStop(.72, 'rgba(230,80,24,.55)'); lg.addColorStop(1, 'rgba(160,40,10,0)');
      x.strokeStyle = lg; x.lineWidth = Math.max(1, R * .075);
      for (let k = 0; k < K; k++) {
        const rx = R * (1.26 + k * .105), ry = rx * .105; x.globalAlpha = Math.pow(1 - k / K, 1.7) * .34;
        x.beginPath(); x.ellipse(0, 0, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); x.stroke();
      }
      x.strokeStyle = 'rgba(255,240,220,1)'; x.lineWidth = Math.max(.8, R * .028);
      for (const cl of clumps) {
        const a = (cl.a + t * cl.sp / Math.pow(cl.k, 1.5)) % 6.283, mid = (a + cl.len / 2) % 6.283;
        if ((Math.sin(mid) > 0) !== front) continue;
        const rx = R * cl.k, left = .45 + .55 * Math.max(0, -Math.cos(mid));
        x.globalAlpha = cl.al * left * Math.pow(1 - (cl.k - 1.28) / 2.4, 1.2) * .8;
        x.beginPath(); x.ellipse(0, 0, rx, rx * .105, 0, a, a + cl.len); x.stroke();
      }
      x.globalAlpha = 1;
    }
    function draw(now) {
      if (!live) return;
      p = Math.abs(target - p) < .0004 ? target : lerp(p, target, .11);
      const P = p, t = (now - t0) / 1000, boot = smooth(clamp((now - t0) / 1800));
      beats.forEach(b => setBeat(b, P));
      beats[5][0].classList.toggle('on', P > .86);
      const other = smooth(clamp((P - .8) / .08));
      helixAlpha = other; helix.style.opacity = other; veil.style.opacity = other; c.style.opacity = 1 - other;
      flash.style.opacity = (Math.max(0, 1 - Math.abs(P - .8) / .045) ** 1.5 * .95).toFixed(3);
      cue.style.opacity = P > .02 ? 0 : 1; skip.style.opacity = P > .78 ? 0 : 1;
      const dist = Math.max(0, 12.4 * (1 - P / .64));
      hudV.textContent = P > .64 ? (P > .8 ? '∞' : '0.00') : dist.toFixed(2); hudL.textContent = P > .8 ? 'The other side' : P > .64 ? 'Horizon crossed' : 'Distance to horizon';

      if (other < 1) {
        const { x, w, h } = fit(c), m = Math.min(w, h), cx = w / 2, cy = h / 2, diag = Math.hypot(w, h) / 2;
        const fall = clamp((P - .43) / .25), fe = fall * fall * fall;
        const R = m * (.135 + .05 * smooth(clamp(P / .43))) * (1 + fe * 34) * (.6 + .4 * boot) * (1 + Math.sin(t * .8) * .012);
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
        // star field, lensed around the hole, streaking as we fall
        const zoom = 1 + P * .7 + fe * 6, streak = fe * 1.5; x.lineCap = 'round';
        for (const s of stars) {
          const a = s.a + t * s.w * 6 + P * 1.4 / s.r; let rr = s.r * m * zoom; rr += R * R / rr * .6;
          const ca = Math.cos(a), sa = Math.sin(a), px = cx + ca * rr, py = cy + sa * rr;
          if (px < -40 || px > w + 40 || py < -40 || py > h + 40) continue;
          const al = s.al * (.55 + .45 * Math.sin(t * s.tw + s.p)) * boot * (1 - fall * .6);
          if (streak > .03) { const r2 = rr * (1 + streak * s.d * .5); x.strokeStyle = `rgba(255,232,210,${al})`; x.lineWidth = s.s; x.beginPath(); x.moveTo(px, py); x.lineTo(cx + ca * r2, cy + sa * r2); x.stroke(); }
          else { x.fillStyle = `rgba(255,240,228,${al})`; x.beginPath(); x.arc(px, py, s.s * .75, 0, 6.283); x.fill(); }
        }
        if (R < diag * 2.4) {
          x.save(); x.translate(cx, cy); x.rotate(-.3); x.globalCompositeOperation = 'lighter';
          const g = x.createRadialGradient(0, 0, R * .95, 0, 0, R * 4.4);
          g.addColorStop(0, `rgba(255,130,60,${.5 * boot})`); g.addColorStop(.12, `rgba(255,96,30,${.24 * boot})`); g.addColorStop(.45, 'rgba(255,80,20,.06)'); g.addColorStop(1, 'rgba(255,80,20,0)');
          x.fillStyle = g; x.beginPath(); x.arc(0, 0, R * 4.4, 0, 6.283); x.fill();
          // lensed halo: the far side of the disc bent over the top and bottom
          let halo = 'rgba(255,170,100,1)';
          if (x.createConicGradient) { halo = x.createConicGradient(0, 0, 0); halo.addColorStop(0, 'rgba(210,70,20,.45)'); halo.addColorStop(.5, 'rgba(255,225,185,1)'); halo.addColorStop(1, 'rgba(210,70,20,.45)'); }
          x.strokeStyle = halo;
          [[.52, .1], [.36, .16], [.2, .3], [.09, .55]].forEach(([wd, al]) => { x.globalAlpha = al * boot; x.lineWidth = R * wd; x.beginPath(); x.arc(0, 0, R * 1.24, 0, 6.283); x.stroke(); });
          x.globalAlpha = 1; disc(x, R, t, false);
          x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, R, 0, 6.283); x.fill();
          x.globalCompositeOperation = 'lighter'; x.strokeStyle = `rgba(255,232,205,${.9 * boot})`; x.lineWidth = Math.max(1.2, R * .022); x.shadowColor = '#ff7a30'; x.shadowBlur = Math.min(40, R * .14);
          x.beginPath(); x.arc(0, 0, R * 1.025, 0, 6.283); x.stroke(); x.shadowBlur = 0;
          disc(x, R, t, true); x.restore();
        }
      }
      requestAnimationFrame(draw);
    }
    onView(sec, v => { if (v && !live) { live = true; requestAnimationFrame(draw); } else live = v; if (!v) helixAlpha = 0; });
    addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read(); p = target;
    requestAnimationFrame(draw);
  })();

  /* ---------- sparkles ---------- */
  (function sparkles() {
    const c = $('#sparkles'); if (!c) return;
    const r = rng(11), P = Array.from({ length: 90 }, () => ({ x: r(), y: r(), s: .4 + r() * 1.4, v: .02 + r() * .06, ph: r() * 6.28, sp: .8 + r() * 2.2, hot: r() > .7 }));
    let live = true; onView(c, v => { if (v && !live) { live = true; requestAnimationFrame(draw); } else live = v; });
    function draw(now) {
      if (!live) return; const { x, w, h } = fit(c), t = now / 1000; x.clearRect(0, 0, w, h);
      for (const p of P) {
        const y = ((p.y + t * p.v) % 1) * h, a = (.5 + .5 * Math.sin(t * p.sp + p.ph)) * (1 - y / h);
        x.fillStyle = p.hot ? `rgba(255,170,90,${a})` : `rgba(255,255,255,${a})`;
        x.beginPath(); x.arc(p.x * w, y, p.s, 0, 6.283); x.fill();
      }
      if (!still) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  })();

  /* ---------- memo: words light up with scroll ---------- */
  (function memo() {
    const el = $('#memoText'), sec = $('#memo'); if (!el || still) return;
    const wrap = n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => { if (!p) return; if (/^\s+$/.test(p)) f.append(' '); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = p; f.append(s); } });
        n.replaceWith(f);
      } else [...n.childNodes].forEach(wrap);
    };
    wrap(el);
    const ws = $$('.w', el);
    const upd = () => {
      const r = sec.getBoundingClientRect(), p = clamp((-r.top + innerHeight * .25) / (r.height - innerHeight * .75)), n = Math.round(p * 1.08 * ws.length);
      ws.forEach((w, i) => w.classList.toggle('lit', i < n));
    };
    addEventListener('scroll', upd, { passive: true }); upd();
  })();

  /* ---------- the distribution map ---------- */
  (function graph() {
    const c = $('#graph'), sec = $('#map'); if (!c) return;
    const FONT = 'system-ui, -apple-system, "Inter", "Helvetica Neue", Arial, sans-serif';
    const r = rng(2026), hubs = [], dots = [];
    const hub = (stage, x, y, size, label, parent, tone, off) => hubs.push({ stage, x, y, size, label, parent, tone, off: off == null ? r() : off, a: 0 }) - 1;
    const cluster = (h, n, spread) => { for (let i = 0; i < n; i++) dots.push({ hub: h, stage: hubs[h].stage, ang: r() * 6.283, d: spread * (.3 + Math.sqrt(r()) * .7), sp: (r() - .5) * .24, off: r(), tw: r() * 6.28, s: .9 + r() * 1.1, a: 0, px: 0, py: 0 }); };
    const polar = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];

    // the business, and the three thin threads it lives on today
    const me = hub(0, 0, 0, 20, 'your business', -1, 'core');
    [['referrals', -2.6], ['a cold email', -.5], ['that one post from March', 1.15]].forEach(([l, a]) => { const [x, y] = polar(a, .15); cluster(hub(0, x, y, 4.5, l, me, 'cold'), 3, .05); });
    // 1 founder profile and its posts
    const [fx, fy] = polar(-1.15, .34), founder = hub(1, fx, fy, 11, '', me, 'hot', 0);
    for (let i = 0; i < 6; i++) { const [x, y] = polar(-1.15 + (i - 2.5) * .62, i % 2 ? .125 : .156); cluster(hub(1, fx + x, fy + y, 3.6, '', founder, 'warm', .15 + i * .12), 7, .055); }
    // 2 content engine, 3 UGC creators, 4 creator partners
    const engNames = ['weekly reels', '', 'carousels', '', 'case studies', '', 'newsletter', '', 'shorts', '', 'repurposed clips', '', 'founder posts', ''], eng = [], ugc = [], par = [];
    engNames.forEach((l, i) => { const a = .35 + i / engNames.length * 6.283 + (r() - .5) * .12, [x, y] = polar(a, .63 + (i % 2) * .07), id = hub(2, x, y, 5.5, l, me, 'warm'); hubs[id].ang = a; eng.push(id); cluster(id, 9, .075); });
    for (let i = 0; i < 10; i++) { const a = .05 + i / 10 * 6.283 + (r() - .5) * .2, [x, y] = polar(a, .95 + (r() - .5) * .08), id = hub(3, x, y, 7, '', me, 'hot', .06 + r() * .36); hubs[id].ang = a; ugc.push(id); cluster(id, 22, .1); }
    for (let i = 0; i < 5; i++) { const a = .7 + i / 5 * 6.283, [x, y] = polar(a, 1.22), id = hub(3, x, y, 11, '', me, 'hot', .58 + r() * .32); hubs[id].ang = a; par.push(id); cluster(id, 44, .15); }
    const near = (ids, a) => ids.reduce((b, id) => { const d = Math.abs(Math.atan2(Math.sin(hubs[id].ang - a), Math.cos(hubs[id].ang - a))); return d < b[1] ? [id, d] : b; }, [ids[0], 9])[0];
    const tags = [
      { n: 1, text: 'Founder profile', hub: founder },
      { n: 2, text: 'Content engine', hub: near(eng, -.8) },
      { n: 3, text: 'UGC creators', hub: near(ugc, .6) },
      { n: 4, text: 'Creator partners', hub: near(par, 1.3) },
    ];
    hubs[tags[1].hub].off = 0; hubs[tags[1].hub].label = ''; hubs[tags[2].hub].off = 0; hubs[tags[3].hub].off = .5;

    const pulses = [], ripples = [], mPaths = $('#mPaths'), mDots = $('#mDots'), mAll = $('#mAll'), mBar = $('#mBar'), rail = $('#rail'), stages = $$('.stage'), uiEl = $('.map-ui', sec), layerEls = $$('#layers li'), cmp = $('#cmp');
    if (mAll) mAll.textContent = dots.length;
    let target = -.6, p = -.6, live = false, mass = 0, lastStage = -1, lastP = '', lastD = '', lastL = -1, frame = 0, override = null, overY = 0, ui = { left: 0, top: 0, right: 0, bottom: 0 };
    const ORB = [[.665, 2], [.95, 3], [1.22, 3]], WAVE = [0, .52, .8, 1.4];
    const vis = (e, p) => e.stage === 0 ? 1 : clamp((p - (e.stage - 1) - .1 - e.off * .6) / .1);
    const extent = p => { const k = [[-1, .78], [0, .78], [1, .9], [2, 1.08], [3, 1.46], [9, 1.46]]; for (let i = 0; i < k.length - 1; i++) if (p <= k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smooth(clamp((p - k[i][0]) / (k[i + 1][0] - k[i][0])))); return 1.46; };
    const kick = () => { if (still && live) requestAnimationFrame(draw); };
    function setOverride(v) { override = v; overY = scrollY; sec.classList.toggle('cmp-on', v != null); if (cmp) cmp.textContent = v == null ? 'See where you started' : 'Back to now'; }
    function scroll() {
      const b = sec.getBoundingClientRect(), P = clamp(-b.top / (b.height - innerHeight));
      target = P * 5.1 - .6; if (rail) rail.style.height = (P * 100) + '%';
      if (override != null && Math.abs(scrollY - overY) > 80) setOverride(null);
    }
    if (cmp) cmp.addEventListener('click', () => { setOverride(override == null ? -.6 : null); kick(); });
    function setStage(s) { if (s === lastStage) return; lastStage = s; sec.dataset.stage = s; stages.forEach(e => e.classList.toggle('on', +e.dataset.s === s)); }
    function measure() { const a = c.getBoundingClientRect(), b = uiEl.getBoundingClientRect(); ui = { left: b.left - a.left, top: b.top - a.top, right: b.right - a.left, bottom: b.bottom - a.top }; }
    const rrect = (x, bx, by, bw, bh, rad) => { x.beginPath(); x.moveTo(bx + rad, by); x.arcTo(bx + bw, by, bx + bw, by + bh, rad); x.arcTo(bx + bw, by + bh, bx, by + bh, rad); x.arcTo(bx, by + bh, bx, by, rad); x.arcTo(bx, by, bx + bw, by, rad); x.closePath(); };
    const at = (u, q) => { const pts = u.pts, seg = clamp(q) * (pts.length - 1), si = Math.min(pts.length - 2, seg | 0), f = smooth(seg - si), A = pts[si], B = pts[si + 1]; return [lerp(A.px, B.px, f), lerp(A.py, B.py, f)]; };

    function draw(now) {
      if (!live) return;
      const { x, w, h } = fit(c), t = now / 1000, mob = w < 820, tg = override != null ? override : target;
      p = still ? tg : lerp(p, tg, .09);
      setStage(p < 0 ? 0 : Math.min(4, Math.floor(p) + 1));
      if (!(frame++ % 24)) measure();
      let cx, cy, room;
      if (mob) { const av = Math.max(170, h - ui.bottom - 56); cx = w / 2; cy = ui.bottom + av / 2 + 4; room = Math.min(w * .54, av * .56); }
      else { cx = w * .645; cy = h * .52; room = Math.min(w * .345, h * .47); }
      const S = room / extent(p), grav = clamp(p - 3), k = mob ? .9 : 1.25;
      const coreR = (20 + Math.min(14, mass * .22) + grav * 8 + (still ? 0 : Math.sin(t * 2) * 1.2)) * (mob ? .72 : 1);
      x.clearRect(0, 0, w, h); x.lineCap = 'round';

      // gravity well
      const glow = x.createRadialGradient(cx, cy, 0, cx, cy, room * (.55 + grav * .9));
      glow.addColorStop(0, `rgba(255,90,31,${.12 + .2 * grav + Math.min(.25, mass * .004)})`); glow.addColorStop(1, 'rgba(255,90,31,0)');
      x.fillStyle = glow; x.fillRect(0, 0, w, h);
      if (grav > 0 && !still) for (let i = 0; i < 5; i++) {
        const q = 1 - ((t * .16 + i / 5) % 1); x.strokeStyle = `rgba(255,150,80,${(1 - q) * .3 * grav})`; x.lineWidth = 1.2;
        x.beginPath(); x.arc(cx, cy, q * room * 1.3 + 10, 0, 6.283); x.stroke();
      }
      // orbits: one per layer, lit once that layer is switched on
      x.setLineDash([2, 8]); x.lineDashOffset = still ? 0 : -t * 5; x.lineWidth = 1;
      for (const [rad, s] of ORB) { const a = clamp((p - (s - 1)) / .4); x.strokeStyle = a > 0 ? `rgba(255,150,80,${.07 + .2 * a})` : 'rgba(243,239,230,.05)'; x.beginPath(); x.arc(cx, cy, rad * S, 0, 6.283); x.stroke(); }
      // the small circle you live in today
      const today = clamp(1 - p * 2.2);
      if (today > 0) { x.setLineDash([3, 6]); x.lineDashOffset = 0; x.strokeStyle = `rgba(160,170,186,${.6 * today})`; x.lineWidth = 1.2; x.beginPath(); x.arc(cx, cy, .225 * S, 0, 6.283); x.stroke(); }
      x.setLineDash([]);
      // a shockwave each time a layer switches on
      for (let s = 1; s <= 3; s++) { const q = clamp((p - (s - 1) - .02) / .5); if (q > 0 && q < 1) { x.strokeStyle = `rgba(255,170,110,${(1 - q) * .55})`; x.lineWidth = 2.2; x.beginPath(); x.arc(cx, cy, q * WAVE[s] * S, 0, 6.283); x.stroke(); } }

      // edges, with dashes that flow towards you
      let nH = 0, nD = 0;
      for (const hb of hubs) { hb.a = vis(hb, p); hb.px = cx + hb.x * S; hb.py = cy + hb.y * S; }
      for (const hb of hubs) {
        if (hb.parent < 0 || hb.a <= 0) continue; if (hb.a > .5) nH++;
        const pa = hubs[hb.parent], cold = hb.tone === 'cold';
        x.strokeStyle = cold ? `rgba(111,123,140,${.5 * hb.a})` : `rgba(255,140,70,${(.2 + .16 * grav) * hb.a})`; x.lineWidth = cold ? 1 : hb.size > 8 ? 1.8 : 1.2;
        x.beginPath(); x.moveTo(hb.px, hb.py); x.lineTo(pa.px, pa.py); x.stroke();
        if (!cold && !still) { x.setLineDash([4, 18]); x.lineDashOffset = -t * 46 - hb.off * 40; x.strokeStyle = `rgba(255,205,160,${.6 * hb.a})`; x.stroke(); x.setLineDash([]); }
      }
      // people: grey until something reaches them, lit after
      for (const d of dots) {
        const hb = hubs[d.hub], an = d.ang + (still ? 0 : t * d.sp), dx = hb.px + Math.cos(an) * d.d * S, dy = hb.py + Math.sin(an) * d.d * S, cold = d.stage === 0;
        const a = cold ? 1 : Math.min(hb.a, clamp((p - (d.stage - 1) - .14 - d.off * .6) / .08));
        d.a = a; d.px = dx; d.py = dy; if (a > .5) nD++;
        if (dx < -30 || dx > w + 30 || dy < -30 || dy > h + 30) continue;
        if (a < 1) { x.fillStyle = `rgba(150,158,174,${.6 * (1 - a)})`; x.beginPath(); x.arc(dx, dy, d.s * k * .9, 0, 6.283); x.fill(); }
        if (a <= 0) continue;
        const tw = still ? 1 : .55 + .45 * Math.sin(t * 1.6 + d.tw);
        x.strokeStyle = cold ? `rgba(150,160,176,.3)` : `rgba(255,200,150,${.1 * a})`; x.lineWidth = .7;
        x.beginPath(); x.moveTo(dx, dy); x.lineTo(hb.px, hb.py); x.stroke();
        if (cold) { x.fillStyle = `rgba(214,220,230,${.6 + .3 * tw})`; x.beginPath(); x.arc(dx, dy, d.s * k, 0, 6.283); x.fill(); continue; }
        const rad = d.s * k * (1.1 + Math.sin(a * 3.1416) * 1.8);
        x.fillStyle = `rgba(255,140,60,${.1 * a})`; x.beginPath(); x.arc(dx, dy, rad * 3.2, 0, 6.283); x.fill();
        x.fillStyle = `rgba(255,${(214 + 30 * tw) | 0},${(170 + 60 * tw) | 0},${a * (.55 + .45 * tw)})`; x.beginPath(); x.arc(dx, dy, rad, 0, 6.283); x.fill();
      }
      // attention falling inward
      const want = p < 0 ? 3 : Math.min(mob ? 80 : 170, 4 + nD * .26);
      if (!still && pulses.length < want && Math.random() < .5 + nD / 380) {
        const d = dots[(Math.random() * dots.length) | 0];
        if (d.a > .5) { const pts = [d, hubs[d.hub]]; let q = hubs[d.hub]; while (q.parent >= 0) { q = hubs[q.parent]; pts.push(q); } pulses.push({ d, pts, k: 0, v: (d.stage === 0 ? .004 : .007 + Math.random() * .006) * (1 + grav * .8) }); }
      }
      for (let i = pulses.length - 1; i >= 0; i--) {
        const u = pulses[i], cold = u.d.stage === 0; u.k += u.v;
        if (u.k >= 1 || u.d.a < .3) { pulses.splice(i, 1); if (u.k >= 1) { mass = Math.min(60, mass + 1); if (ripples.length < 5) ripples.push(0); } continue; }
        const [ax, ay] = at(u, u.k - .06), [bx, by] = at(u, u.k);
        x.strokeStyle = cold ? 'rgba(170,180,195,.45)' : 'rgba(255,130,60,.6)'; x.lineWidth = cold ? 1.2 : 2.2; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
        x.fillStyle = cold ? '#b4bdca' : '#ffe2c2'; x.shadowColor = cold ? 'transparent' : '#ff5a1f'; x.shadowBlur = cold ? 0 : 12;
        x.beginPath(); x.arc(bx, by, cold ? 1.7 : 2.8, 0, 6.283); x.fill();
      }
      x.shadowBlur = 0; mass *= .985;
      for (let i = ripples.length - 1; i >= 0; i--) { const q = (ripples[i] += .028); if (q >= 1) { ripples.splice(i, 1); continue; } x.strokeStyle = `rgba(255,170,110,${(1 - q) * .6})`; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, coreR + 6 + q * 46, 0, 6.283); x.stroke(); }

      // hubs
      for (const hb of hubs) {
        if (hb.a <= 0) continue; const core = hb.tone === 'core', cold = hb.tone === 'cold';
        const rad = core ? coreR : hb.size * (.7 + .3 * hb.a) * (mob ? .75 : 1); hb.r = rad;
        if (!cold) { x.shadowColor = '#ff5a1f'; x.shadowBlur = core ? 34 + mass : 16; }
        x.fillStyle = core ? '#f3efe6' : cold ? `rgba(150,160,176,${hb.a})` : hb.tone === 'hot' ? `rgba(255,90,31,${hb.a})` : `rgba(255,179,71,${hb.a})`;
        x.beginPath(); x.arc(hb.px, hb.py, rad, 0, 6.283); x.fill(); x.shadowBlur = 0;
        if (core || hb.size > 8) { x.strokeStyle = core ? '#ff5a1f' : `rgba(255,150,90,${.55 * hb.a})`; x.lineWidth = core ? 3 : 1.5; x.beginPath(); x.arc(hb.px, hb.py, rad + (core ? 6 : 5 + (still ? 0 : Math.sin(t * 2.4 + hb.off * 9) * 1.5)), 0, 6.283); x.stroke(); }
      }
      x.fillStyle = '#140a05'; x.font = `800 ${Math.round(coreR * .58)}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('YOU', cx, cy + 1);

      // labels: pills that never overlap each other or the text panel
      const boxes = mob ? [] : [[ui.left - 12, ui.top - 12, ui.right + 26, ui.bottom + 12]], topSafe = mob ? ui.bottom - 30 : 78, botSafe = mob ? 50 : 70;
      const hit = q => boxes.some(b => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]);
      const put = (text, ax, ay, gap, o) => {
        if (o.a <= .02) return;
        const big = o.n != null, words = !(big && mob), fs = big ? 14 : o.strong ? (mob ? 12 : 13.5) : (mob ? 10.5 : 12), ph = big ? (mob ? 24 : 32) : (mob ? 21 : 25), badge = big ? ph - 8 : 0;
        x.font = `${big || o.strong ? 600 : 500} ${fs}px ${FONT}`;
        const tw = words ? x.measureText(text).width : 0, pw = big ? (words ? badge + 16 + tw + 12 : ph) : tw + 20;
        const R = [ax + gap, ay - ph / 2], L = [ax - gap - pw, ay - ph / 2], T = [ax - pw / 2, ay - gap - ph], B = [ax - pw / 2, ay + gap];
        const cands = o.below ? [B, T] : ax >= cx ? [R, T, B, L] : [L, T, B, R];
        for (const [bx, by] of cands) {
          const q = [bx - 4, by - 4, bx + pw + 4, by + ph + 4];
          if (bx < 6 || bx + pw > w - 6 || by < topSafe || by + ph > h - botSafe || hit(q)) continue;
          boxes.push(q);
          rrect(x, bx, by, pw, ph, ph / 2); x.fillStyle = `rgba(12,9,8,${.86 * o.a})`; x.fill();
          x.strokeStyle = o.tone === 'hot' ? `rgba(255,120,60,${.8 * o.a})` : o.tone === 'cold' ? `rgba(130,142,160,${.6 * o.a})` : `rgba(243,239,230,${.22 * o.a})`; x.lineWidth = 1; x.stroke();
          if (big) {
            x.fillStyle = `rgba(255,90,31,${o.a})`; x.beginPath(); x.arc(bx + ph / 2, by + ph / 2, badge / 2, 0, 6.283); x.fill();
            x.fillStyle = '#140a05'; x.font = `800 ${mob ? 12 : 13}px ${FONT}`; x.textAlign = 'center'; x.fillText(String(o.n), bx + ph / 2, by + ph / 2 + .5);
            x.font = `600 ${fs}px ${FONT}`;
          }
          if (words) { x.textAlign = 'left'; x.fillStyle = o.tone === 'cold' ? `rgba(190,198,210,${o.a})` : `rgba(243,239,230,${o.a})`; x.fillText(text, bx + (big ? badge + 12 : 10), by + ph / 2 + .5); }
          return;
        }
      };
      x.textBaseline = 'middle';
      boxes.push([cx - coreR - 8, cy - coreR - 8, cx + coreR + 8, cy + coreR + 8]);
      put('your business', cx, cy + coreR, 12, { below: true, strong: true, a: 1 });
      let bits = 0;
      tags.forEach((g, i) => { const hb = hubs[g.hub]; if (hb.a > .5) bits |= 1 << i; put(g.text, hb.px, hb.py, hb.r + 9, { n: g.n, tone: 'hot', a: hb.a }); });
      const coldA = clamp((1.15 - p) / .35);
      for (const hb of hubs) if (hb.tone === 'cold') put(hb.label, hb.px, hb.py, hb.r + 8, { tone: 'cold', a: coldA });
      if (today > 0) put('everyone who knows you today', cx, cy + .225 * S, 9, { below: true, tone: 'cold', a: today });
      if (!mob) for (const id of eng) { const hb = hubs[id]; if (hb.label) put(hb.label, hb.px, hb.py, hb.r + 8, { a: hb.a * .9 }); }

      const sp = String(nH), sd = String(nD);
      if (sp !== lastP) { lastP = sp; mPaths.textContent = sp; }
      if (sd !== lastD) { lastD = sd; mDots.textContent = sd; if (mBar) mBar.style.transform = `scaleX(${Math.max(.012, nD / dots.length)})`; }
      if (bits !== lastL) { lastL = bits; layerEls.forEach((e, i) => e.classList.toggle('on', !!(bits & 1 << i))); }
      if (!still) requestAnimationFrame(draw);
    }
    onView(sec, v => { if (v && !live) { live = true; scroll(); requestAnimationFrame(draw); } else live = v; });
    addEventListener('scroll', () => { scroll(); kick(); }, { passive: true });
    addEventListener('resize', () => { scroll(); kick(); });
  })();

  /* ---------- reveals, counters, glow ---------- */
  (function reveal() {
    const els = $$('.tag,.big,.res-lede,.vs .col,.vs li,.card,.teach-note,.person,.qa details,.cross-copy>*,.pane').filter(e => !e.closest('.map,.memo'));
    els.forEach(e => { e.classList.add('rv'); const sib = [...e.parentElement.children].filter(s => s.tagName === e.tagName); e.style.setProperty('--d', Math.min(.6, sib.indexOf(e) * .08) + 's'); });
    const count = dd => {
      const to = +dd.dataset.count, dec = +(dd.dataset.dec || 1), suf = dd.dataset.suffix || ''; if (still) return;
      const s = performance.now(), step = n => { const k = clamp((n - s) / 1400), v = to * (1 - Math.pow(1 - k, 4)); dd.textContent = v.toFixed(dec) + suf; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; e.target.classList.add('in'); $$('[data-count]', e.target).forEach(count); io.unobserve(e.target); }), { threshold: .14 });
    els.forEach(e => io.observe(e)); const foot = $('.foot'); if (foot) io.observe(foot);
    $$('.card,.pane').forEach(el => el.addEventListener('pointermove', ev => { const b = el.getBoundingClientRect(); el.style.setProperty('--mx', (ev.clientX - b.left) + 'px'); el.style.setProperty('--my', (ev.clientY - b.top) + 'px'); }));
  })();

  /* ---------- enquiry form ---------- */
  (function form() {
    const f = $('#form'); if (!f) return;
    const tabs = $('.tabs', f), status = $('#status'), steps = $$('.step', f), tabBtns = $$('.tab', f);
    const go = n => { tabs.dataset.at = n; steps.forEach(s => s.classList.toggle('on', +s.dataset.step === n)); tabBtns.forEach(b => { const on = +b.dataset.step === n; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); status.textContent = ''; const first = $('input,textarea', steps[n]); if (first && matchMedia('(pointer:fine)').matches) setTimeout(() => first.focus({ preventScroll: true }), 300); };
    tabBtns.forEach(b => b.addEventListener('click', () => go(+b.dataset.step)));
    $$('[data-go]', f).forEach(b => b.addEventListener('click', () => go(+b.dataset.go)));
    let busy = false;
    f.addEventListener('submit', async e => {
      e.preventDefault(); if (busy) return;
      const data = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()]).filter(([, v]) => v));
      const real = Object.keys(data).filter(k => k !== 'company_url');
      if (!real.length) { status.textContent = 'Give us something to go on. Even just a name.'; return; }
      busy = true; status.textContent = 'Sending…';
      try {
        const res = await fetch('/api/inquire', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
        if (!res.ok) throw new Error(res.status);
        status.textContent = ''; f.classList.add('sent'); $('#done').setAttribute('aria-hidden', 'false');
      } catch (err) { status.textContent = 'That did not send. Try again, or DM Shivam on Instagram.'; }
      busy = false;
    });
  })();
})();
