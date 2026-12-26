/* Cleanova Studio - local bodies activity video: fonts, look, on-screen drawing and the automatic edit. Developed by SMAA */
(function () {
  'use strict';
  const S = window.Studio, P = S.proj, A = S.auto, FX = S.fx, M = S.music, C = S.cards;
  const X = S.act = {}; const PI = Math.PI;
  const cl = (v, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, v));
  const eo = p => 1 - Math.pow(1 - cl(p), 3);

  /* ---------- fonts the user can pick (all open licence, inside the app) ---------- */
  X.FONTS = {
    ur: { naskh: ['نسخ', 'CSNaskh', 1], nastaliq: ['نستعلیق', 'CSNastaliq', .84], gulzar: ['گلزار', 'CSGulzar', .95], lalezar: ['لالہ زار', 'CSLalezar', 1.08], vazir: ['وزیر', 'CSVazir', .95], kufi: ['کوفی', 'CSKufi', .86] },
    en: { poppins: ['Poppins', 'CSPoppins', .9], oswald: ['Oswald', 'CSOswald', 1.02], bebas: ['Bebas', 'CSBebas', 1.16], playfair: ['Playfair', 'CSPlayfair', .98], pacifico: ['Pacifico', 'CSPacifico', .9], system: ['Simple', 'system-ui', .96] }
  };
  X.fontCss = (lang, id) => { const f = X.FONTS[lang][id] || X.FONTS[lang][Object.keys(X.FONTS[lang])[0]]; return '"' + f[1] + '"'; };
  X.loadFonts = a => { if (!document.fonts || !document.fonts.load) return Promise.resolve(); const f = l => document.fonts.load('700 40px ' + X.fontCss(l, a.font[l]), l === 'ur' ? 'اردو' : 'Aa').catch(() => { }); return Promise.race([Promise.all([f('ur'), f('en')]), S.sleep(6000)]); };

  X.THEMES = {
    green: { n: ['سبز', 'Green'], d: '#06402b', m: '#0b6b45', a: '#ffc93c', t: '#ffffff' },
    blue: { n: ['نیلا', 'Blue'], d: '#0a2a55', m: '#12509b', a: '#ffb930', t: '#ffffff' },
    red: { n: ['سرخ', 'Red'], d: '#5c0f1a', m: '#a51c2e', a: '#ffd66b', t: '#ffffff' },
    teal: { n: ['فیروزی', 'Teal'], d: '#083c44', m: '#0d7381', a: '#ff9d5c', t: '#ffffff' },
    black: { n: ['سیاہ', 'Black'], d: '#14161a', m: '#343a43', a: '#ff8a3d', t: '#ffffff' }
  };
  const LB = { ur: { b: 'پہلے', d: 'کام جاری', a: 'بعد', done: 'کام مکمل', going: 'کام جاری', open: 'افتتاح', visit: 'دورہ' }, en: { b: 'BEFORE', d: 'WORK IN PROGRESS', a: 'AFTER', done: 'COMPLETED', going: 'IN PROGRESS', open: 'INAUGURATION', visit: 'SITE VISIT' } };
  X.label = (a, k) => (LB[a.lang] || LB.ur)[k] || '';

  /* ---------- text ---------- */
  function setFont(c, a, text, size) { const l = S.isRTL(text) ? 'ur' : 'en', id = a.font[l], f = X.FONTS[l][id] || Object.values(X.FONTS[l])[0], sz = size * f[2]; const one = /^(gulzar|lalezar|bebas|pacifico)$/.test(id); c.font = (one ? 400 : 700) + ' ' + sz + 'px "' + f[1] + '","CSNaskh",system-ui,sans-serif'; c.direction = l === 'ur' ? 'rtl' : 'ltr'; return l === 'ur'; }
  /* how far the letters really reach above and below the line. Old WebViews (before Chrome 77) cannot say, so the text is drawn small once and its pixels are looked at */
  const seen = {}; let mcv = null;
  function reach(c, a, text, z) {
    const m = c.measureText(text); if (isFinite(m.actualBoundingBoxAscent)) return [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
    const key = a.font.ur + a.font.en + text; if (!seen[key]) {
      const q = 40; if (!mcv) mcv = document.createElement('canvas'); mcv.height = q * 5; mcv.width = 10; let g = mcv.getContext('2d'); setFont(g, a, text, q); mcv.width = Math.min(3000, Math.ceil(g.measureText(text).width) + q * 2); g = mcv.getContext('2d'); setFont(g, a, text, q); g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.fillText(text, mcv.width / 2, q * 3);
      const d = g.getImageData(0, 0, mcv.width, mcv.height).data, w4 = mcv.width * 4; let t = -1, e = -1; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const y = Math.floor(i / w4); if (t < 0) t = y; e = y; } const r = t < 0 ? [.75, .25] : [(q * 3 - t) / q, (e + 1 - q * 3) / q];
      if (document.fonts && !document.fonts.check(g.font, text)) return [r[0] * z, r[1] * z]; seen[key] = r;
    }
    return [seen[key][0] * z, seen[key][1] * z];
  }
  /* measure wrapped text: real glyph heights are used, so tall Nastaliq never touches the next line */
  function wrap(c, a, text, size, maxW, maxL) {
    let z = size, ls, lh, asc, tries = 0;
    for (;;) {
      c.save(); setFont(c, a, text, z); ls = []; let cur = '', wide = false;
      String(text).split(/\s+/).filter(Boolean).forEach(w => { const t = cur ? cur + ' ' + w : w; if (cur && c.measureText(t).width > maxW) { ls.push(cur); cur = w; } else cur = t; if (c.measureText(cur).width > maxW) wide = true; });
      if (cur) ls.push(cur); asc = 0; let de = 0; ls.forEach(l => { const m = reach(c, a, l, z); asc = Math.max(asc, m[0]); de = Math.max(de, m[1]); }); c.restore(); lh = (asc + de) + z * .2;
      if ((ls.length <= maxL && !wide) || tries++ > 14) break; z *= .93;
    }
    return { ls, lh, asc, z, h: ls.length ? ls.length * lh - z * .2 : 0, w: 0, text };
  }
  function put(c, a, m, x, y, o) {
    o = o || {}; c.save(); const rtl = setFont(c, a, m.text, m.z); c.textBaseline = 'alphabetic'; c.textAlign = o.align || (rtl ? 'right' : 'left'); c.fillStyle = o.color || '#fff'; if (o.shadow) { c.shadowColor = o.shadow; c.shadowBlur = m.z * .3; }
    m.ls.forEach((l, i) => { const e = o.u === undefined ? 1 : eo((o.u - i * .14) / .5); if (e <= 0) return; c.save(); c.globalAlpha *= e; c.fillText(l, x, y + m.asc + i * m.lh + (1 - e) * m.z * .6); c.restore(); }); c.restore();
  }
  const width = (c, a, text, size) => { c.save(); setFont(c, a, text, size); const w = c.measureText(text).width; c.restore(); return w; };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); else c.rect(x, y, w, h); };
  function pin(c, x, y, s, col) { c.save(); c.fillStyle = col; c.beginPath(); c.arc(x, y - s * .16, s * .34, PI * .85, PI * .15); c.lineTo(x, y + s * .5); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(x, y - s * .16, s * .13, 0, PI * 2); c.fill(); c.restore(); }
  function phoneIcon(c, x, y, s, col) { c.save(); c.translate(x, y); c.rotate(-.5); c.strokeStyle = col; c.lineWidth = s * .2; c.lineCap = 'round'; c.beginPath(); c.arc(s * .42, 0, s * .5, PI * .68, PI * 1.32); c.stroke(); c.lineWidth = s * .3; c.beginPath(); c.moveTo(s * .1, -s * .38); c.lineTo(s * .16, -s * .34); c.moveTo(s * .1, s * .38); c.lineTo(s * .16, s * .34); c.stroke(); c.restore(); }
  const geo = (W, H) => { const B = Math.min(W, H * .75); return { B, m: B * .05 }; };
  function logo(c, src, x, y, r, ring) { const im = C.logoImg(src); c.save(); c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fillStyle = '#fff'; c.fill(); if (im) { c.save(); c.clip(); const k = Math.max(2 * r / im.width, 2 * r / im.height); c.drawImage(im, x - im.width * k / 2, y - im.height * k / 2, im.width * k, im.height * k); c.restore(); } c.lineWidth = r * .09; c.strokeStyle = ring; c.stroke(); c.restore(); }
  function pill(c, a, T, text, xEdge, y, rtl, B, o) {
    o = o || {}; const sz = B * .04, h = B * .076, ic = o.pin ? h * .5 : 0, max = o.max || B * .8; let mm = wrap(c, a, text, sz, max - h - ic, 1); const tw = width(c, a, mm.ls.join(' '), mm.z), w = tw + h * .8 + ic, x = rtl ? xEdge - w : xEdge;
    c.save(); c.globalAlpha *= o.al === undefined ? 1 : o.al; rr(c, x, y, w, h, h * .28); c.fillStyle = o.bg; c.fill();
    if (o.pin) pin(c, rtl ? x + w - h * .5 : x + h * .5, y + h / 2, h * .62, T.a);
    const m2 = Object.assign({}, mm, { text }); put(c, a, m2, x + (rtl ? w - h * .4 - ic : h * .4 + ic), y + h / 2 - mm.h / 2, { color: o.color, align: rtl ? 'right' : 'left' }); c.restore(); return w;
  }

  const band = (a, B) => (a.name || a.role || a.logo ? B * (a.name && a.role ? (/nastaliq|gulzar/.test(a.font.ur) && S.isRTL(a.name + a.role) ? .215 : .165) : .13) : 0);

  function bandDraw(c, a, T, W, H, e, max) {
    const { B, m } = geo(W, H), rtl = a.lang === 'ur', E = rtl ? W - m : m, bh = band(a, B), by = H - m - bh; if (!bh) return;
    c.save(); c.globalAlpha = e; c.translate((rtl ? 1 : -1) * (1 - e) * W * .3, 0); const bw = Math.min(max || W, W - 2 * m, B * .9), bx = rtl ? E - bw : E;
    rr(c, bx, by, bw, bh, B * .026); const gg = c.createLinearGradient(bx, 0, bx + bw, 0); gg.addColorStop(rtl ? 1 : 0, T.d); gg.addColorStop(rtl ? 0 : 1, T.m); c.fillStyle = gg; c.fill(); c.save(); c.clip(); c.fillStyle = T.a; c.fillRect(rtl ? bx + bw - B * .014 : bx, by, B * .014, bh); c.restore();
    let tx = rtl ? bx + bw - B * .05 : bx + B * .05; if (a.logo) { const r = bh * .37; logo(c, a.logo, rtl ? tx - r : tx + r, by + bh / 2, r, T.a); tx += (rtl ? -1 : 1) * (2 * r + B * .03); }
    const mw = rtl ? tx - bx - B * .03 : bx + bw - tx - B * .03, l1 = a.name || a.role, l2 = a.name ? a.role : ''; let k = 1, m1, m2, gp, th; do { m1 = wrap(c, a, l1, B * .054 * k, mw, 1); m2 = l2 ? wrap(c, a, l2, B * .038 * k, mw, 1) : null; gp = B * .016; th = m1.h + (m2 ? gp + m2.h : 0); k *= .94; } while (th > bh * .84 && k > .5); const y0 = by + bh / 2 - th / 2;
    const al = rtl ? 'right' : 'left'; put(c, a, m1, tx, y0, { align: al, color: '#fff' }); if (m2) put(c, a, m2, tx, y0 + m1.h + gp, { align: al, color: T.a }); c.restore();
  }

  /* ---------- everything that sits on top of the pictures ---------- */
  X.draw = function (c, p, t, W, H) {
    const a = p.act; if (!a) return; const T = X.THEMES[a.theme] || X.THEMES.green, { B, m } = geo(W, H), rtl = a.lang === 'ur';
    let cur = null; p.clips.forEach(k => { if (k.t0 <= t + 1e-6) cur = k; }); if (!cur || (cur.kind === 'c' && /^act(end|cov)$/.test(cur.card.type))) return;
    const u = t - cur.t0, nx = p.clips[p.clips.indexOf(cur) + 1], left = cur.t1 - (nx ? nx.d : 0) - t, first = cur === p.clips[0], E = rtl ? W - m : m, isBA = cur.kind === 'c';
    const who = !!(a.name || a.role || a.logo), bh = band(a, B), by = H - m - bh;
    /* shade so white text always reads */
    const g = c.createLinearGradient(0, first ? H * .3 : H * .62, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, first ? 'rgba(0,0,0,.86)' : 'rgba(0,0,0,.6)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    /* identity band */
    if (who) bandDraw(c, a, T, W, H, eo((t - .35) / .6));
    const yb = by - (who ? B * .045 : 0);
    if (first) {
      /* opening: big title over the best picture */
      const al = rtl ? 'right' : 'left', mw = Math.min(W - 2 * m, B * 1.1), k = eo(left / .3), sub = [a.place, a.date].filter(Boolean); c.save(); c.globalAlpha = k; let y = yb;
      if (sub.length) { const h = B * .076; y -= h; const w1 = a.place ? pill(c, a, T, a.place, E, y, rtl, B, { bg: 'rgba(0,0,0,.6)', color: '#fff', pin: 1, al: k * eo((u - .9) / .5), max: a.date ? mw * .58 : mw }) : 0; if (a.date) pill(c, a, T, a.date, rtl ? E - (w1 ? w1 + B * .02 : 0) : E + (w1 ? w1 + B * .02 : 0), y, rtl, B, { bg: 'rgba(0,0,0,.6)', color: '#fff', al: k * eo((u - 1.1) / .5), max: mw * .4 }); y -= B * .04; }
      if (a.title) { const mt = wrap(c, a, a.title, B * .14, mw, 3); y -= mt.h; put(c, a, mt, E, y, { align: al, u: u - .25, shadow: 'rgba(0,0,0,.7)' }); const lw = B * .2 * eo((u - .1) / .6); c.fillStyle = T.a; c.fillRect(rtl ? E - lw : E, y - B * .045, lw, B * .014); y -= B * .045; }
      if (a.status) { y -= B * .1; pill(c, a, T, X.label(a, a.status), E, y, rtl, B, { bg: T.a, color: T.d, al: k * eo(u / .4) }); }
      c.restore(); return;
    }
    /* small tags at the top: before / after / status, and the place */
    const tag = isBA ? '' : a.tags && a.tags[cur.id] && a.tags[cur.id] !== 'w' ? X.label(a, a.tags[cur.id]) : a.status ? X.label(a, a.status) : ''; const yt = Math.max(m, H * .045); let off = 0;
    if (tag) off = pill(c, a, T, tag, E, yt, rtl, B, { bg: a.tags && a.tags[cur.id] === 'b' ? '#c62d3a' : a.tags && a.tags[cur.id] === 'a' ? '#13894f' : T.a, color: a.tags && /^[ab]$/.test(a.tags[cur.id] || '') ? '#fff' : T.d, max: B * .5 }) + B * .02;
    if (a.place && !isBA) pill(c, a, T, a.place, rtl ? E - off : E + off, yt, rtl, B, { bg: 'rgba(0,0,0,.6)', color: '#fff', pin: 1, max: W - 2 * m - off });
    /* detail line for this picture */
    const cap = a.caps && a.caps[cur.id]; if (cap && cap.length && !isBA) {
      const mw = Math.min(W - 2 * m, B * .9), pad = B * .04, e = Math.min(eo((u - cur.d * .6) / .5), eo(left / .3)); if (e > 0) {
        const n = cap.length, ms = cap.map(s => wrap(c, a, s, B * (n > 2 ? .046 : n > 1 ? .052 : .064), mw - pad * 2.3, n > 1 ? 2 : 4)), gp = B * .028, h = ms.reduce((s, q) => s + q.h, 0) + gp * (n - 1) + pad * 2, y = yb - h + (1 - e) * B * .08, x = rtl ? E - mw : E;
        c.save(); c.globalAlpha = e; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = B * .03; rr(c, x, y, mw, h, B * .026); c.fillStyle = 'rgba(255,255,255,.96)'; c.fill(); c.shadowBlur = 0; c.save(); rr(c, x, y, mw, h, B * .026); c.clip(); c.fillStyle = T.m; c.fillRect(rtl ? x + mw - B * .014 : x, y, B * .014, h); c.restore();
        let yy = y + pad; ms.forEach((q, i) => { put(c, a, q, rtl ? x + mw - pad * 1.25 : x + pad * 1.25, yy, { align: rtl ? 'right' : 'left', color: T.d, u: u - cur.d * .6 - .2 - i * .35 }); yy += q.h + gp; }); c.restore();
      }
    }
  };

  /* ---------- before / after picture and the closing card ---------- */
  const cover = (c, b, x, y, w, h, z, ay) => { if (!b) { c.fillStyle = '#222'; c.fillRect(x, y, w, h); return; } c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const k = Math.max(w / b.width, h / b.height) * (z || 1); c.drawImage(b, x + w / 2 - b.width * k / 2, y + (h - b.height * k) * (ay === undefined ? .5 : ay), b.width * k, b.height * k); c.restore(); };
  C.draw2 = C.draw2 || {};
  C.draw2.actba = (c, clip, p, u, W, H, R) => {
    const a = p.act || X.blank(), T = X.THEMES[a.theme] || X.THEMES.green, { B, m } = geo(W, H), b0 = R.imgs[0], b1 = R.imgs[1], wide = b0 && b1 && (b0.width / b0.height + b1.width / b1.height) / 2 > 1.05, rtl = a.lang === 'ur', z = 1 + .05 * u / clip.len; c.fillStyle = T.d; c.fillRect(0, 0, W, H);
    const lab = (k, x, y, al) => { c.save(); c.globalAlpha = al; pill(c, a, T, X.label(a, k), x, y, rtl, B * 1.25, { bg: k === 'b' ? '#c62d3a' : '#13894f', color: '#fff' }); c.restore(); }; const E = rtl ? W - m : m;
    if (wide && H > W) {
      const who = a.name || a.role || a.logo, hh = (H - (who ? band(a, B) + B * .1 : 0)) / 2, e = eo((u - .6) / .7); cover(c, b0, 0, 0, W, hh, z); c.save(); c.translate((rtl ? -1 : 1) * (1 - e) * W, 0); cover(c, b1, 0, hh, W, hh, z); c.fillStyle = T.a; c.fillRect(0, hh - B * .006, W, B * .012); c.restore(); lab('b', E, Math.max(m, H * .045), eo(u / .4)); lab('a', E, hh + m, eo((u - 1) / .4));
    } else {
      cover(c, b0, 0, 0, W, H, z); const q = eo((u - 1.5) / 1.5), x = rtl ? W * (1 - q) : 0, w = W * q; if (q > 0) { c.save(); c.beginPath(); c.rect(x, 0, w, H); c.clip(); cover(c, b1, 0, 0, W, H, z); c.restore(); if (q < 1) { c.fillStyle = T.a; c.fillRect((rtl ? x : w) - B * .007, 0, B * .014, H); } }
      const y = Math.max(m, H * .045); if (q < .5) lab('b', E, y, Math.min(eo(u / .4), 1 - q * 2)); else lab('a', E, y, q * 2 - 1);
    }
  };
  /* the cover: first scene of the video and also the thumbnail picture. Complete from the very first frame, because the gallery, WhatsApp and Facebook show that frame */
  C.draw2.actcov = (c, clip, p, u, W, H, R) => {
    const a = p.act || X.blank(), T = X.THEMES[a.theme] || X.THEMES.green, { B, m } = geo(W, H), rtl = a.lang === 'ur', E = rtl ? W - m : m, al = rtl ? 'right' : 'left', two = !!clip.card.two, b0 = R.imgs[0], b1 = R.imgs[1], z = 1 + .05 * cl(u / clip.len), g = B * .012;
    /* tall and square: pictures on top, text below. Wide: text panel at the reading side, pictures beside it, so heads are not cut off */
    const wide = W > H * 1.2, bh = band(a, B), mw = wide ? Math.min(W * .46, B * .9 + m) - m : W - 2 * m, h = B * .076, sub = a.place || a.date; let y = H - m - bh - (bh ? B * .045 : B * .02), yp = 0; if (sub) { y -= h; yp = y; y -= B * .045; }
    let mt = null, k = 1; do { mt = wrap(c, a, a.title || '', B * .165 * k, mw, wide ? 5 : 3); k *= .92; } while (mt.h > H * (wide ? .42 : .27) && k > .4); y -= mt.h; if (wide) y -= Math.max(0, (y - m - (a.status ? B * .12 : 0)) / 2); const yt = y;
    const pw = mw + 2 * m, rx = wide ? (rtl ? 0 : pw) : 0, rw = wide ? W - pw : W, rh = wide ? H : Math.round(y - B * (a.status ? .085 : .065)), re = rtl ? rx + rw - m : rx + m;
    c.fillStyle = T.d; c.fillRect(0, 0, W, H);
    if (two) {
      const q = b0 && b1 ? (b0.width / b0.height + b1.width / b1.height) / 2 : 1.3, off = v => Math.abs(Math.log(v / q)), st = off(rw / (rh / 2)) <= off(rw / 2 / rh), xb = rx + (rtl ? rw / 2 : 0), xa = rx + (rtl ? 0 : rw / 2);
      if (st) { cover(c, b0, rx, 0, rw, rh / 2, z, .36); cover(c, b1, rx, rh / 2, rw, rh / 2, z, .36); c.fillStyle = T.a; c.fillRect(rx, rh / 2 - g / 2, rw, g); } else { cover(c, b0, xb, 0, rw / 2, rh, z, .36); cover(c, b1, xa, 0, rw / 2, rh, z, .36); c.fillStyle = T.a; c.fillRect(rx + rw / 2 - g / 2, 0, g, rh); }
      const o = bg => ({ bg, color: '#fff' }); pill(c, a, T, X.label(a, 'b'), re, m, rtl, B * 1.2, o('#c62d3a')); pill(c, a, T, X.label(a, 'a'), st ? re : rtl ? rx + rw / 2 - m : rx + rw / 2 + m, st ? rh / 2 + m * .8 : m, rtl, B * 1.2, o('#13894f'));
    } else cover(c, b0, rx, 0, rw, rh, z, .36);
    const px = wide ? (rtl ? W - pw : 0) : 0, py = wide ? 0 : rh, gg = c.createLinearGradient(0, py, 0, H); gg.addColorStop(0, T.m); gg.addColorStop(1, T.d); c.fillStyle = gg; c.fillRect(px, py, wide ? pw : W, H - py); c.fillStyle = T.a; if (wide) c.fillRect((rtl ? px : pw) - g / 2, 0, g, H); else c.fillRect(0, rh - g / 2, W, g);
    if (a.status) pill(c, a, T, X.label(a, a.status), E, wide ? yt - B * .12 : rh - B * .046, rtl, B * 1.15, { bg: T.a, color: T.d });
    put(c, a, mt, E, yt, { align: al, color: '#fff' });
    if (sub) { const w1 = a.place ? pill(c, a, T, a.place, E, yp, rtl, B, { bg: 'rgba(0,0,0,.38)', color: '#fff', pin: 1, max: a.date ? mw * .58 : mw }) : 0, d = w1 ? w1 + B * .02 : 0; if (a.date) pill(c, a, T, a.date, rtl ? E - d : E + d, yp, rtl, B, { bg: 'rgba(0,0,0,.38)', color: '#fff', max: mw * .4 }); }
    if (bh) { c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = B * .02; bandDraw(c, a, T, W, H, 1, mw); c.restore(); }
  };
  /* which pictures the cover shows: the user's choice, else before + after, else the best one */
  const top1 = l => l.slice().sort((x, y) => y.score - x.score)[0];
  X.setCover = async (card, all, tags, id) => {
    const mine = id && all.find(c => c.id === id), bef = all.filter(c => tags[c.id] === 'b'), aft = all.filter(c => tags[c.id] === 'a'), free = all.filter(c => !tags[c.id]), two = !mine && bef.length && aft.length, l = two ? [top1(bef), top1(aft)] : [mine || top1(aft.length ? aft : free.length ? free : bef)];
    const tk = card._tk = {}, f = []; for (const c of l) f.push(await X.bigFrame(c)); if (card._tk !== tk) return; card.cfiles = [f[0], f[1] || null]; card.cbmp = [null, null]; card._cl0 = card._cl1 = false; card.card.two = !!two;
    const tc = document.createElement('canvas'), g = tc.getContext('2d'); tc.width = 120; tc.height = 200; if (two) { cover(g, l[0].thumb, 0, 0, 120, 100); cover(g, l[1].thumb, 0, 100, 120, 100); } else cover(g, l[0].thumb, 0, 0, 120, 200); card.thumb = tc;
  };
  X.coverJpg = async p => {
    const k = p.clips.find(c => c.kind === 'c' && c.card.type === 'actcov'); if (!k) return null; await X.loadFonts(p.act); const r = { '1:1': [1080, 1080], '16:9': [1920, 1080], '4:5': [1080, 1350] }[p.fmt] || [1080, 1920], cv = document.createElement('canvas'); cv.width = r[0]; cv.height = r[1];
    if (p.act.logo) for (let i = 0; i < 40 && !C.logoImg(p.act.logo); i++) await S.sleep(50);
    const imgs = []; for (const f of k.cfiles) imgs.push(f ? await createImageBitmap(f) : null); C.draw2.actcov(cv.getContext('2d'), k, p, 0, r[0], r[1], { imgs }); imgs.forEach(b => b && b.close && b.close()); return new Promise(res => cv.toBlob(res, 'image/jpeg', .92));
  };
  C.draw2.actend = (c, clip, p, u, W, H) => {
    const a = p.act || X.blank(), T = X.THEMES[a.theme] || X.THEMES.green, { B } = geo(W, H), cx = W / 2; const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.m); g.addColorStop(1, T.d); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = .07; c.strokeStyle = '#fff'; c.lineWidth = B * .05; for (let i = -3; i < 9; i++) { c.beginPath(); c.moveTo(W * i * .22 + u * B * .02, 0); c.lineTo(W * i * .22 + H * .5 + u * B * .02, H); c.stroke(); } c.restore();
    const it = [], mw = Math.min(W * .86, B); if (a.logo) it.push({ h: B * .34, f: (y, e) => { c.save(); c.translate(cx, y + B * .16); c.scale(e, e); logo(c, a.logo, 0, 0, B * .16, T.a); c.restore(); } });
    const tx = (s, z, col, mx) => { if (!s) return; const q = wrap(c, a, s, z, mw, mx || 2); it.push({ h: q.h, f: (y, e) => { c.save(); c.globalAlpha *= e; put(c, a, q, cx, y + (1 - e) * B * .04, { align: 'center', color: col }); c.restore(); } }); };
    tx(a.name, B * .095, '#fff'); tx(a.role, B * .052, T.a); if (a.name || a.role) it.push({ h: B * .012, f: (y, e) => { c.fillStyle = T.a; c.fillRect(cx - B * .12 * e, y, B * .24 * e, B * .01); } }); tx(a.title, B * .056, '#fff', 3); tx(a.place, B * .044, 'rgba(255,255,255,.85)');
    if (a.phone) { const s = B * .056, tw = width(c, a, a.phone, s), h = B * .12, w = tw + h * 1.5; it.push({ h, f: (y, e) => { c.save(); c.globalAlpha *= e; rr(c, cx - w / 2, y, w, h, h / 2); c.fillStyle = T.a; c.fill(); phoneIcon(c, cx - w / 2 + h * .48, y + h / 2, h * .42, T.d); const q = wrap(c, a, a.phone, s, tw * 1.1, 1); put(c, a, q, cx + h * .3, y + h / 2 - q.h / 2, { align: 'center', color: T.d }); c.restore(); } }); }
    const gp = B * .055, tot = it.reduce((s, i) => s + i.h, 0) + gp * (it.length - 1); let y = H * .47 - tot / 2; it.forEach((i, k) => { const e = eo((u - .15 - k * .16) / .5); if (e > 0) i.f(y, e); y += i.h + gp; });
  };

  /* ---------- the automatic edit ---------- */
  X.blank = () => ({ lang: 'ur', theme: 'green', font: { ur: 'naskh', en: 'poppins' }, title: '', place: '', date: '', status: '', name: '', role: '', phone: '', logo: '', caps: {}, tags: {} });
  /* details -> short lines: every row, and long rows are cut at the sentence end */
  X.split = txt => { const o = []; A.cleanLines(txt).forEach(l => { l = l.replace(/^[-•*●\d]+[.)\-\s]+(?=\D)|^[-•*●]\s*/, ''); if (l.length <= 95) { if (l) o.push(l); return; } let cur = ''; l.split(/(?<=[۔!?؟])\s*|(?<=\.)\s+/).filter(Boolean).forEach(s => { if (cur && (cur + ' ' + s).length > 95) { o.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s; }); if (cur) o.push(cur); }); return o; };
  const readT = s => Math.min(7, 1.4 + String(s).length * .055);
  const TRS = ['fade', 'slideL', 'dissolve', 'wipeL', 'zoomIn', 'pushL'];
  X.bigFrame = async c => { /* a sharp still of a clip for the before/after scene */
    if (c.kind === 'i') return c.file; const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = c.url; const wait = (ev, ms) => new Promise(r => { v.addEventListener(ev, r, { once: true }); setTimeout(r, ms); }); await wait('loadeddata', 6000); const w = A.window(c, 1); const sk = wait('seeked', 3000); v.currentTime = Math.min(c.dur - .05, w[0] + .5); await sk;
    const k = Math.min(1, 1600 / Math.max(c.sw, c.sh)), cv = document.createElement('canvas'); cv.width = Math.round(c.sw * k); cv.height = Math.round(c.sh * k); cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height); v.removeAttribute('src'); v.load(); return new Promise(r => cv.toBlob(r, 'image/jpeg', .9));
  };
  /* o: {clips, tags:{id:'b'|'a'}, act fields..., details, fmt, music:{kind,mood,file}, sound} */
  X.build = async function (o) {
    const a = Object.assign(X.blank(), o.act), p = P.newProject(); p.act = a; a.caps = {}; a.tags = {}; p.fmt = o.fmt || '9:16'; p.res = S.get('res', 1080); p.fit = 'blur'; p.credit = S.get('credit', true) !== false; p.name = (a.title || '').slice(0, 40); p.style = 'simple'; p.kind = 'act';
    const all = o.clips.slice().sort((x, y) => x.date - y.date), tg = o.tags || {}, bef = all.filter(c => tg[c.id] === 'b'), aft = all.filter(c => tg[c.id] === 'a'); const dd = A.dedupe(all.filter(c => !tg[c.id])), wk = dd.kept; p.dropped = dd.dropped.length;
    const mood = (o.music && o.music.mood) || 'epic', kind = (o.music && o.music.kind) || 'synth', beat = kind === 'synth' ? 60 / M.bpm(mood) : 0;
    /* the best finished picture, otherwise the best working picture */
    const pool = aft.length ? aft : wk.length ? wk : bef, best = pool.slice().sort((x, y) => y.score - x.score)[0]; const copy = c => P.newClip({ kind: c.kind, name: c.name, file: c.file, url: c.url, date: c.date, dur: c.dur, sw: c.sw, sh: c.sh, thumb: c.thumb, an: c.an, score: c.score, in: c.in, out: c.out });
    const seq = [], rest = all.filter(c => dd.dropped.indexOf(c) < 0);
    const inR = l => l.filter(c => rest.indexOf(c) >= 0).map(copy), B2 = inR(bef), W2 = inR(wk), A2 = inR(aft), op = P.newCard('actcov', {}, 1); B2.forEach(c => { a.tags[c.id] = 'b'; }); A2.forEach(c => { a.tags[c.id] = 'a'; });
    await X.setCover(op, all, tg, o.cover); { const v = cl(2.2 + a.title.length * .03, 2.6, 4); op.len = (beat ? Math.round(v / beat) * beat : v) + .5; }
    seq.push(op); B2.forEach(c => seq.push(c)); W2.forEach(c => seq.push(c));
    if (bef.length && aft.length) { const b = P.newCard('actba', {}, 5.2), s = l => l.slice().sort((x, y) => y.score - x.score)[0]; b.cfiles = [await X.bigFrame(s(bef)), await X.bigFrame(s(aft))]; const tc = document.createElement('canvas'); tc.width = 120; tc.height = 200; b.thumb = tc; const g = tc.getContext('2d'); cover(g, s(bef).thumb, 0, 0, 120, 100); cover(g, s(aft).thumb, 0, 100, 120, 100); seq.push(b); }
    A2.forEach(c => seq.push(c));
    /* lengths: more pictures = quicker cuts */
    const m = Math.max(1, seq.length - 1), ph = m > 24 ? 1.6 : m > 14 ? 2.1 : m > 7 ? 2.6 : 3.2, vm = cl(45 / m, 3.5, 15);
    /* detail lines go on the working / finished pictures, spread evenly */
    const L = X.split(o.details); let tar = W2.concat(A2); if (!tar.length) tar = B2; if (!tar.length && L.length) { const c = copy(best); seq.splice(1, 0, c); tar = [c]; } const st = tar.length > L.length + 1 && L.length ? tar.length / L.length : 0;
    L.forEach((s, i) => { const k = st ? Math.floor(i * st) : L.length <= tar.length ? i : Math.floor(i * tar.length / L.length), c = tar[k]; (a.caps[c.id] = a.caps[c.id] || []).push(s); });
    seq.push(P.newCard('actend', {}, a.name || a.role || a.phone || a.logo ? 3.8 : 2.6));
    seq.forEach((c, i) => {
      c.trans = i ? { type: c.kind === 'c' ? 'fade' : TRS[(i - 1) % TRS.length], dur: beat ? cl(beat * .7, .35, .6) : .5 } : { type: 'none', dur: 0 }; if (c.kind === 'c') return; c.adj = A.adjFor(c); c.vfx = 'none';
      let v = i ? (c.kind === 'v' ? Math.min(c.dur, vm) : ph) : Math.max(3.6, 2.2 + a.title.length * .05); const cp = a.caps[c.id]; if (cp) v = Math.max(v, cp.reduce((s, q) => s + readT(q), 0) * (cp.length > 1 ? .8 : 1)); if (beat) v = Math.max(1, Math.round(v / beat)) * beat; const nd = seq[i + 1] ? .5 : 0;
      if (c.kind === 'v') { const w = A.window(c, Math.min(c.dur, v)); c.in = w[0]; c.out = Math.min(c.dur, w[0] + v + nd); c.anim = { in: 'none', mid: 'none', out: 'none' }; if (c.out - c.in < v * .8 && (cp || !i)) { c.speed = cl((c.out - c.in) / v, .8, 1); } c.len = (c.out - c.in) / c.speed; } else { c.len = v + nd; c.anim = { in: 'none', mid: 'kenburns', out: 'none' }; }
    });
    /* fill the frame: the opening covers it, the others are enlarged so a wide picture is not a thin strip */
    seq.forEach((c, i) => { if (c.kind !== 'c') { if (i) c.z = 1.4; else { c.fit = 'cover'; c.pan = a.lang === 'ur' ? 1 : -1; c.anim = { in: 'none', mid: 'none', out: 'none' }; } } });
    p.clips = seq; seq.forEach(c => { if (c.kind === 'c' && !c.thumb) c.thumb = C.thumb(c, p); }); const hv = seq.some(c => c.kind === 'v'); p.vvol = o.sound === false ? 0 : 1; p.music = { kind, mood, seed: 1, vol: hv && p.vvol ? .32 : .55, start: 0, duck: true, file: (o.music && o.music.file) || null }; if (kind === 'none') p.music.kind = 'none';
    P.layout(p); return p;
  };
})();
