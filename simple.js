/* Cleanova Studio - the simple screens: pictures + details -> finished video. Developed by SMAA */
(function () {
  'use strict';
  const S = window.Studio, A = S.auto, X = S.act, P = S.proj, TP = S.tpl, app = S.app, SCR = app.SCR, tt = S.tt, esc = S.esc, $ = S.$, $$ = S.$$;
  const li = () => (S.lang === 'ur' ? 0 : 1);
  const WORKS = [['صفائی مہم', 'Cleanliness drive'], ['سڑک کی تعمیر', 'Road construction'], ['گلی کی پختگی', 'Street paving'], ['سیوریج لائن', 'Sewerage line'], ['پانی کی لائن', 'Water line'], ['اسٹریٹ لائٹس', 'Street lights'], ['پارک کی بحالی', 'Park renovation'], ['شجرکاری', 'Tree plantation'], ['کھلی کچہری', 'Public hearing'], ['افتتاح', 'Inauguration']];
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const sv = S.get('act', {});
  const D = { clips: [], tags: {}, loading: 0, total: 0, title: '', place: sv.place || '', iso: today(), status: '', details: '', name: sv.name || '', role: sv.role || '', phone: sv.phone || '', logo: sv.logo || '', lang: sv.lang || S.lang, font: Object.assign({ ur: 'naskh', en: 'poppins' }, sv.font), theme: sv.theme || 'green', fmt: sv.fmt || '9:16', mood: sv.mood || 'epic', kind: sv.kind || 'synth', file: null, sound: sv.sound !== false, whoOpen: !(sv.name || sv.role) };
  const keep = () => S.set('act', { place: D.place, name: D.name, role: D.role, phone: D.phone, logo: D.logo, lang: D.lang, font: D.font, theme: D.theme, fmt: D.fmt, mood: D.mood, kind: D.kind === 'file' ? 'synth' : D.kind, sound: D.sound });
  /* while the gallery is open the app must not restart for an update, or the picked files would be lost */
  let picking = 0; const pick = id => { picking = Date.now(); $(id).click(); };
  app.busyHome = () => (picking && Date.now() - picking < 15 * 60000) || D.clips.length > 0 || D.loading > 0 || !!(D.title || D.details);
  app.simple = D;
  const chip = (attr, v, label, on, st) => '<button class="chip' + (on ? ' on' : '') + '" data-' + attr + '="' + esc(v) + '"' + (st ? ' style="' + st + '"' : '') + '>' + esc(label) + '</button>';
  const fontRow = l => '<div class="chips">' + Object.keys(X.FONTS[l]).map(k => chip('f' + l, k, l === 'ur' ? X.FONTS.ur[k][0] : X.FONTS.en[k][0], D.font[l] === k, "font-family:'" + X.FONTS[l][k][1] + "','CSNaskh',system-ui;font-size:16px;line-height:1.9")).join('') + '</div>';
  const fontsHtml = () => '<div class="lbl">' + tt('اردو فونٹ', 'Urdu font') + '</div>' + fontRow('ur') + '<div class="lbl">' + tt('انگلش فونٹ', 'English font') + '</div>' + fontRow('en');
  const langHtml = () => '<div class="chips">' + chip('vl', 'ur', 'اردو', D.lang === 'ur') + chip('vl', 'en', 'English', D.lang === 'en') + '</div>';

  /* ============ HOME: everything on one screen ============ */
  SCR.home = function () {
    const nv = S.get('videos', []).length, sc = $('#hb') ? $('#hb').scrollTop : 0, i = li();
    $('#app').innerHTML = '<div class="scr"><div class="top"><img class="logo" src="icon-192.png" alt=""><h1>Cleanova Studio<small>Developed by SMAA</small></h1>' + app.langBox() + '<button class="ib" id="gear" aria-label="' + tt('سیٹنگز', 'Settings') + '">⚙️</button></div>' +
      '<div class="body" id="hb"><input type="file" id="fi" accept="image/*,video/*" multiple hidden><input type="file" id="lg" accept="image/*" hidden>' +
      '<div class="card"><h3><i class="no">1</i>' + tt('تصویریں اور ویڈیوز ڈالیں', 'Add photos and videos') + '</h3><div id="media"></div></div>' +
      '<div class="card"><h3><i class="no">2</i>' + tt('تفصیل لکھیں', 'Write the details') + '</h3>' +
      '<label class="lbl" for="d_t">' + tt('کیا کام ہوا؟', 'What work was done?') + '</label><input class="inp" id="d_t" dir="auto" maxlength="90" value="' + esc(D.title) + '" placeholder="' + tt('مثال: صفائی مہم', 'e.g. Cleanliness drive') + '"><div class="chips" id="wk">' + WORKS.map(w => chip('wk', w[i], w[i], D.title === w[i])).join('') + '</div>' +
      '<div class="row"><div><label class="lbl" for="d_p">' + tt('جگہ', 'Place') + '</label><input class="inp" id="d_p" dir="auto" maxlength="60" value="' + esc(D.place) + '" placeholder="' + tt('محلہ / یو سی', 'Area / UC') + '"></div><div><label class="lbl" for="d_d">' + tt('تاریخ', 'Date') + '</label><input class="inp" type="date" id="d_d" value="' + esc(D.iso) + '"></div></div>' +
      '<div class="lbl">' + tt('کام کی حالت (اختیاری)', 'Status (optional)') + '</div><div class="chips" id="stt">' + [['done', tt('مکمل', 'Completed')], ['going', tt('جاری', 'In progress')], ['open', tt('افتتاح', 'Inauguration')], ['visit', tt('دورہ', 'Site visit')]].map(s => chip('st', s[0], s[1], D.status === s[0])).join('') + '</div>' +
      '<label class="lbl" for="d_x">' + tt('مزید باتیں (ہر بات نئی لائن میں، ویڈیو پر خود لگیں گی)', 'More points (one per line, they appear on the video)') + '</label><textarea id="d_x" rows="4" dir="auto" placeholder="' + esc(tt('گلیوں کی صفائی کی گئی\nکچرا اٹھا لیا گیا\nدرختوں کی کٹائی کی گئی', 'Streets were swept\nGarbage was lifted\nTrees were trimmed')) + '">' + esc(D.details) + '</textarea></div>' +
      '<div class="card"><h3><i class="no">3</i>' + tt('نام اور لوگو', 'Name and logo') + '</h3>' + (D.whoOpen ?
        '<label class="lbl" for="d_n">' + tt('نام', 'Name') + '</label><input class="inp" id="d_n" dir="auto" maxlength="50" value="' + esc(D.name) + '" placeholder="' + tt('چیئرمین / کونسلر / ادارے کا نام', 'Chairman / councillor / office name') + '"><label class="lbl" for="d_r">' + tt('عہدہ', 'Position') + '</label><input class="inp" id="d_r" dir="auto" maxlength="60" value="' + esc(D.role) + '" placeholder="' + tt('مثال: چیئرمین یونین کونسل 5', 'e.g. Chairman, Union Council 5') + '"><label class="lbl" for="d_h">' + tt('فون (اختیاری)', 'Phone (optional)') + '</label><input class="inp" id="d_h" type="tel" dir="ltr" maxlength="30" value="' + esc(D.phone) + '">' +
        '<div class="acts"><button id="lgb">' + (D.logo ? '<img src="' + D.logo + '" alt="" class="lgi"> ' + tt('لوگو بدلیں', 'Change logo') : '🖼️ ' + tt('لوگو یا تصویر', 'Logo or photo')) + '</button>' + (D.logo ? '<button id="lgx">' + tt('ہٹائیں', 'Remove') + '</button>' : '') + '</div><div class="mut">' + tt('ایک بار لکھیں، آئندہ خود آ جائے گا۔', 'Write it once, it is remembered.') + '</div>' :
        '<div class="whol">' + (D.logo ? '<img src="' + D.logo + '" alt="" class="lgi big">' : '') + '<div><b>' + esc(D.name || D.role) + '</b><span class="mut">' + esc([D.name ? D.role : '', D.phone].filter(Boolean).join(' · ')) + '</span></div><button class="chip" id="whoe">✏️ ' + tt('بدلیں', 'Edit') + '</button></div>') + '</div>' +
      '<div class="card"><h3><i class="no">4</i>' + tt('ویڈیو کی زبان اور فونٹ', 'Video language and font') + '</h3>' + langHtml() + fontsHtml() + '</div>' +
      '<button class="mini" id="mv" style="width:100%;margin-top:12px"><span class="ico">🎞️</span><span>' + tt('میری ویڈیوز', 'My videos') + (nv ? ' (' + nv + ')' : '') + '</span></button><div class="credit">Developed by SMAA</div></div>' +
      '<div class="foot"><button class="pri go" id="go">🎬 ' + tt('ویڈیو بنائیں', 'Make the video') + '</button></div></div>';
    app.bindLang(); $('#hb').scrollTop = sc; paint();
    $('#gear').onclick = () => app.go('settings'); $('#mv').onclick = () => app.go('videos'); $('#go').onclick = make;
    $('#fi').oncancel = $('#lg').oncancel = () => { picking = 0; }; $('#fi').onchange = e => { picking = 0; add(e.target.files); e.target.value = ''; };
    const t = (id, k, f) => { const el = $(id); if (el) el.oninput = () => { D[k] = el.value; if (f) f(); keep(); }; };
    t('#d_t', 'title', () => $$('[data-wk]').forEach(b => b.classList.toggle('on', b.dataset.wk === D.title))); t('#d_p', 'place'); t('#d_d', 'iso'); t('#d_x', 'details'); t('#d_n', 'name'); t('#d_r', 'role'); t('#d_h', 'phone');
    $$('[data-wk]').forEach(b => b.onclick = () => { D.title = b.dataset.wk; $('#d_t').value = D.title; $$('[data-wk]').forEach(x => x.classList.toggle('on', x === b)); });
    $$('[data-st]').forEach(b => b.onclick = () => { D.status = D.status === b.dataset.st ? '' : b.dataset.st; $$('[data-st]').forEach(x => x.classList.toggle('on', x.dataset.st === D.status)); });
    if ($('#whoe')) $('#whoe').onclick = () => { D.whoOpen = true; SCR.home(); };
    if ($('#lgb')) $('#lgb').onclick = () => pick('#lg'); if ($('#lgx')) $('#lgx').onclick = () => { D.logo = ''; keep(); SCR.home(); };
    $('#lg').onchange = async e => { picking = 0; const f = e.target.files[0]; if (!f) return; try { D.logo = await TP.logoFromFile(f); keep(); SCR.home(); } catch (x) { S.toast('یہ تصویر نہیں کھلی', 'This picture could not be opened'); } };
    bindFonts(() => { });
    $$('[data-vl]').forEach(b => b.onclick = () => { D.lang = b.dataset.vl; keep(); $$('[data-vl]').forEach(x => x.classList.toggle('on', x === b)); });
  };
  function bindFonts(done) { ['ur', 'en'].forEach(l => $$('[data-f' + l + ']').forEach(b => b.onclick = () => { D.font[l] = b.dataset['f' + l]; keep(); $$('[data-f' + l + ']').forEach(x => x.classList.toggle('on', x === b)); done(); })); }

  async function add(files) {
    files = Array.from(files || []); if (!files.length) return; let bad = 0; D.total += files.length; D.loading += files.length; paint();
    for (const f of files) { try { D.clips.push(await A.loadFile(f, false)); } catch (e) { bad++; } D.loading--; paint(); }
    if (!D.loading) D.total = 0; if (bad) S.toast(bad + ' فائلیں نہیں کھل سکیں', bad + ' files could not be opened', 4200);
  }
  function paint() {
    const box = $('#media'); if (!box) return; const L = D.clips.slice().sort((a, b) => a.date - b.date);
    if (!L.length && !D.loading) { box.innerHTML = '<button class="drop" id="addm"><b>＋</b><span>' + tt('یہاں دبائیں اور گیلری سے چنیں', 'Tap here and pick from the gallery') + '</span></button>'; }
    else {
      box.innerHTML = '<div class="grid">' + L.map(c => '<div class="tile" data-i="' + c.id + '"><canvas data-th="' + c.id + '"></canvas><button class="x" data-x="' + c.id + '" aria-label="' + tt('ہٹائیں', 'Remove') + '">✕</button>' + (c.kind === 'v' ? '<span class="k v">▶ ' + S.dur(c.dur) + '</span>' : '') + '<span class="tg ' + (D.tags[c.id] || '') + '">' + (D.tags[c.id] === 'b' ? tt('پہلے', 'Before') : D.tags[c.id] === 'a' ? tt('بعد', 'After') : tt('کام', 'Work')) + '</span></div>').join('') + '<button class="tile add" id="addm">' + (D.loading ? '<span class="spin"></span>' : '＋') + '</button></div>' +
        '<div class="mut" style="margin-top:8px">' + (D.loading ? tt('تصویریں کھل رہی ہیں… ', 'Opening… ') + (D.total - D.loading) + '/' + D.total : tt('تصویر کو چھو کر "پہلے" یا "بعد" بتا سکتے ہیں، پھر فرق خود دکھے گا۔', 'Tap a picture to mark it Before or After; the video then shows the change.')) + '</div>';
      L.forEach(c => { const cv = box.querySelector('[data-th="' + c.id + '"]'); if (cv && c.thumb) { cv.width = c.thumb.width; cv.height = c.thumb.height; cv.getContext('2d').drawImage(c.thumb, 0, 0); } });
      $$('.tile[data-i]', box).forEach(b => b.onclick = () => { const k = b.dataset.i, n = { b: 'a', a: '' }; D.tags[k] = D.tags[k] ? n[D.tags[k]] : 'b'; if (!D.tags[k]) delete D.tags[k]; paint(); });
      $$('[data-x]', box).forEach(b => b.onclick = e => { e.stopPropagation(); const i = D.clips.findIndex(c => c.id === b.dataset.x); if (i >= 0) { URL.revokeObjectURL(D.clips[i].url); delete D.tags[b.dataset.x]; D.clips.splice(i, 1); paint(); } });
    }
    $('#addm').onclick = () => pick('#fi'); const g = $('#go'); if (g) g.disabled = !D.clips.length || D.loading > 0;
  }
  const dateTxt = () => { if (!D.iso) return ''; const d = new Date(D.iso.replace(/-/g, '/')); if (isNaN(d)) return ''; if (D.lang === 'ur') { const M = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر']; return d.getDate() + ' ' + M[d.getMonth()] + ' ' + d.getFullYear(); } return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const actOf = () => ({ lang: D.lang, theme: D.theme, font: Object.assign({}, D.font), title: D.title.trim(), place: D.place.trim(), date: dateTxt(), status: D.status, name: D.name.trim(), role: D.role.trim(), phone: D.phone.trim(), logo: D.logo });

  let R = null;
  async function make() {
    if (!D.clips.length || D.loading) return; if (!D.title.trim()) { S.toast('پہلے لکھیں کہ کیا کام ہوا', 'First write what work was done', 3500); const t = $('#d_t'); if (t) { t.scrollIntoView({ block: 'center' }); t.focus(); } return; }
    keep(); if (D.name || D.role) D.whoOpen = false; S.stat('act_make'); const dlg = document.createElement('div'); dlg.className = 'dlg'; dlg.innerHTML = '<div class="dbox"><h3>🎬 ' + tt('ویڈیو بن رہی ہے', 'Making your video') + '</h3><div class="bar"><i id="pb" style="width:25%"></i></div></div>'; document.body.appendChild(dlg);
    try {
      await S.sleep(30); const act = actOf(); await X.loadFonts(act); $('#pb').style.width = '45%';
      const p = await X.build({ clips: D.clips, tags: D.tags, act, details: D.details, fmt: D.fmt, music: { kind: D.kind === 'file' && !D.file ? 'synth' : D.kind, mood: D.mood, file: D.file }, sound: D.sound }); $('#pb').style.width = '70%';
      if (p.music.kind === 'synth') { try { await S.music.get(p.music.mood, 1); } catch (e) { p.music.kind = 'none'; } } dlg.remove(); app.go('result', { p });
    } catch (e) { dlg.remove(); S.toast('خرابی: ' + (e.message || e), 'Error: ' + (e.message || e), 5000); }
  }

  /* ============ RESULT: watch, change the look, save ============ */
  let strip = '';
  SCR.result = function (arg) {
    const p = (arg && arg.p) || (R && R.p); if (!p) { app.go('home'); return; }
    $('#app').innerHTML = '<div class="scr"><div class="top"><button class="ib" id="bk" aria-label="' + tt('واپس', 'Back') + '">' + (S.lang === 'ur' ? '→' : '←') + '</button><h1>' + tt('آپ کی ویڈیو', 'Your video') + '</h1></div>' +
      '<div class="stage rs"><canvas id="cv"></canvas></div><div class="ctl"><button class="play" id="pl" aria-label="Play">▶</button><input type="range" id="sk" min="0" max="1000" value="0" aria-label="Time"><span class="tm" id="tm"></span></div>' +
      '<div class="ops" id="ops">' + [['col', '🎨', tt('رنگ', 'Colour')], ['fon', '🔤', tt('فونٹ', 'Font')], ['mus', '🎵', tt('موسیقی', 'Music')], ['siz', '📐', tt('سائز', 'Size')], ['adv', '✂️', tt('مزید', 'More')]].map(o => '<button data-op="' + o[0] + '"><i>' + o[1] + '</i>' + o[2] + '</button>').join('') + '</div><div class="strip" id="strip"></div>' +
      '<div class="foot"><button class="sec" id="chg">✏️ ' + tt('تفصیل بدلیں', 'Change details') + '</button><button class="pri" id="save">💾 ' + tt('محفوظ / شیئر', 'Save / Share') + '</button></div></div>';
    const E = new S.Engine($('#cv')); S.engine = E; if (R && R.E) R.E.destroy(); R = { p, E }; E.shortSide = 540; E.setProject(p); app.attach(p, E); strip = '';
    const time = () => { $('#tm').textContent = S.fmt(E.t) + ' / ' + S.fmt(E.dur); const sk = $('#sk'); if (document.activeElement !== sk || E.playing) sk.value = Math.round(E.t / Math.max(.1, E.dur) * 1000); };
    E.onTick = time; E.onState = on => { const b = $('#pl'); if (b) b.textContent = on ? '⏸' : '▶'; }; time();
    const back = () => { E.destroy(); app.detach(); R = null; app.go('home'); }; $('#bk').onclick = back; $('#chg').onclick = back; const tog = () => { if (E.playing) E.pause(); else E.play(); }; $('#pl').onclick = tog; $('#cv').onclick = tog; $('#sk').oninput = e => { E.seek(e.target.value / 1000 * E.dur); time(); };
    $('#save').onclick = () => app.exportNow(); $$('[data-op]').forEach(b => b.onclick = () => op(b.dataset.op));
    X.loadFonts(p.act).then(() => E.invalidate()); setTimeout(() => { if (R && R.E === E && !E.playing && !E.exporting) E.play(); }, 350);
    if (p.dropped) S.toast(p.dropped + ' ملتی جلتی تصویریں چھوڑ دیں', p.dropped + ' near-identical pictures were left out', 3500);
  };
  function op(k) {
    const { p, E } = R, box = $('#strip'); if (k === 'adv') { const q = p; E.destroy(); app.detach(); R = null; app.go('editor', { p: q }); return; }
    strip = strip === k ? '' : k; $$('[data-op]').forEach(b => b.classList.toggle('on', b.dataset.op === strip)); if (!strip) { box.innerHTML = ''; return; }
    if (k === 'col') { box.innerHTML = '<div class="chips">' + Object.keys(X.THEMES).map(t => { const h = X.THEMES[t]; return chip('th', t, h.n[li()], D.theme === t, 'background:' + h.m + ';border-color:' + (D.theme === t ? '#fff' : h.a) + ';color:#fff'); }).join('') + '</div>'; $$('[data-th]', box).forEach(b => b.onclick = () => { D.theme = p.act.theme = b.dataset.th; keep(); E.invalidate(); strip = ''; op('col'); }); }
    if (k === 'fon') { box.innerHTML = fontsHtml(); bindFonts(() => { p.act.font = Object.assign({}, D.font); X.loadFonts(p.act).then(() => E.invalidate()); }); }
    if (k === 'siz') { box.innerHTML = '<div class="chips">' + [['9:16', tt('کھڑی: اسٹیٹس / ریل', 'Tall: Status / Reel')], ['1:1', tt('چوکور: فیس بک', 'Square: Facebook')], ['16:9', tt('چوڑی: یوٹیوب', 'Wide: YouTube')]].map(f => chip('fm', f[0], f[1], D.fmt === f[0])).join('') + '</div>'; $$('[data-fm]', box).forEach(b => b.onclick = () => { D.fmt = p.fmt = b.dataset.fm; keep(); E.size(); strip = ''; op('siz'); }); }
    if (k === 'mus') {
      const hv = p.clips.some(c => c.kind === 'v'); box.innerHTML = '<div class="chips">' + S.music.list.map(m => chip('mu', m, S.music.MOODS[m].n[li()], D.kind === 'synth' && D.mood === m)).join('') + chip('mu', '_file', D.file ? '🎵 ' + D.file.name.slice(0, 14) : tt('اپنی آڈیو', 'My audio'), D.kind === 'file') + chip('mu', '_none', tt('بغیر موسیقی', 'No music'), D.kind === 'none') + '</div>' + (hv ? '<label class="sw"><span>' + tt('ویڈیو کی اپنی آواز رکھیں', 'Keep the sound of the clips') + '</span><input type="checkbox" id="snd"' + (D.sound ? ' checked' : '') + '></label>' : '') + '<input type="file" id="mf" accept="audio/*" hidden>';
      const set = async () => { const was = E.playing; E.pause(); p.music.kind = D.kind; p.music.mood = D.mood; p.music.file = D.file; p._musBuf = null; keep(); strip = ''; op('mus'); if (was || E.t < E.dur) { E.play(); } };
      $$('[data-mu]', box).forEach(b => b.onclick = () => { const v = b.dataset.mu; if (v === '_file') { $('#mf').click(); return; } if (v === '_none') D.kind = 'none'; else { D.kind = 'synth'; D.mood = v; } set(); }); $('#mf').onchange = e => { const f = e.target.files[0]; if (f) { D.file = f; D.kind = 'file'; set(); } };
      if ($('#snd')) $('#snd').onchange = e => { D.sound = e.target.checked; p.vvol = D.sound ? 1 : 0; keep(); const was = E.playing; E.pause(); if (was) E.play(); };
    }
  }
})();
