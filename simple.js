/* Cleanova Studio - the simple screens: pictures + details -> finished video. Developed by SMAA */
(function () {
  'use strict';
  const S = window.Studio, A = S.auto, X = S.act, P = S.proj, TP = S.tpl, app = S.app, SCR = app.SCR, tt = S.tt, esc = S.esc, $ = S.$, $$ = S.$$;
  const li = () => (S.lang === 'ur' ? 0 : 1);
  const WORKS = [['صفائی مہم', 'Cleanliness drive'], ['سڑک کی تعمیر', 'Road construction'], ['گلی کی پختگی', 'Street paving'], ['سیوریج لائن', 'Sewerage line'], ['پانی کی لائن', 'Water line'], ['اسٹریٹ لائٹس', 'Street lights'], ['پارک کی بحالی', 'Park renovation'], ['شجرکاری', 'Tree plantation'], ['کھلی کچہری', 'Public hearing'], ['افتتاح', 'Inauguration']];
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const sv = S.get('act', {});
  const D = { clips: [], tags: {}, loading: 0, total: 0, title: '', place: sv.place || '', iso: today(), status: '', details: '', name: sv.name || '', role: sv.role || '', phone: sv.phone || '', logo: sv.logo || '', lang: sv.lang || S.lang, font: Object.assign({ ur: 'naskh', en: 'poppins' }, sv.font), theme: sv.theme || 'green', fmt: sv.fmt || '9:16', mood: sv.mood || 'epic', kind: sv.kind || 'synth', file: null, fdur: 0, cover: '', vol: sv.vol === undefined ? null : sv.vol, mst: sv.mst || 0, sound: sv.sound !== false, whoOpen: !(sv.name || sv.role) };
  const keep = () => S.set('act', { place: D.place, name: D.name, role: D.role, phone: D.phone, logo: D.logo, lang: D.lang, font: D.font, theme: D.theme, fmt: D.fmt, mood: D.mood, kind: D.kind, vol: D.vol, mst: D.mst, sound: D.sound });
  /* while the gallery is open the app must not restart for an update, or the picked files would be lost */
  let picking = 0; const pick = id => { picking = Date.now(); $(id).click(); };
  app.busyHome = () => (picking && Date.now() - picking < 15 * 60000) || D.clips.length > 0 || D.loading > 0 || !!(D.title || D.details);
  app.simple = D;
  /* ---- own music: kept on the phone (IndexedDB), so it is there the next time too ---- */
  const mdb = (mode, fn) => new Promise((res, rej) => { const q = indexedDB.open('cs-music', 1); q.onupgradeneeded = () => q.result.createObjectStore('m'); q.onerror = () => rej(q.error); q.onsuccess = () => { const db = q.result, t = db.transaction('m', mode), x = fn(t.objectStore('m')); t.oncomplete = () => { db.close(); res(x.result); }; t.onerror = t.onabort = () => { db.close(); rej(t.error); }; }; });
  const musReady = (async () => { try { const m = await mdb('readonly', o => o.get('own')); if (m && m.blob && !D.file) { D.file = new File([m.blob], m.name, { type: m.type }); D.fdur = m.dur; } } catch (e) { /* no storage */ } if (D.kind === 'file' && !D.file) D.kind = 'synth'; if ($('#mus')) paintMus(); })();
  const musLen = f => new Promise(res => { const a = document.createElement('audio'), u = URL.createObjectURL(f); let done = false; const end = v => { if (!done) { done = true; URL.revokeObjectURL(u); res(v); } }; a.preload = 'metadata'; a.onloadedmetadata = () => end(isFinite(a.duration) ? a.duration : 0); a.onerror = () => end(0); setTimeout(() => end(0), 6000); a.src = u; });
  async function setMusic(f) {
    const busy = document.createElement('div'); busy.className = 'dlg'; busy.innerHTML = '<div class="dbox"><h3><span class="spin"></span> ' + tt('موسیقی کھل رہی ہے…', 'Opening the music…') + '</h3></div>'; document.body.appendChild(busy);
    try {
      /* a very long recording would fill the phone's memory when it is unpacked */
      if (f.size > 60e6 || await musLen(f) > 900) { S.toast('یہ آڈیو بہت لمبی ہے، 15 منٹ سے چھوٹی چنیں', 'This audio is too long, pick one under 15 minutes', 5000); return false; }
      let buf; try { const ab = await f.arrayBuffer(), ac = new OfflineAudioContext(1, 1, 22050); buf = await new Promise((a, b) => { const q = ac.decodeAudioData(ab, a, b); if (q && q.catch) q.catch(() => { }); }); } catch (e) { S.toast('یہ آڈیو نہیں کھلی، MP3 فائل چنیں', 'This audio could not be opened, pick an MP3 file', 5000); return false; }
      if (buf.duration < 1) { S.toast('یہ آڈیو بہت چھوٹی ہے', 'This audio is too short', 4000); return false; }
      D.file = f; D.fdur = buf.duration; D.kind = 'file'; D.mst = 0; keep();
      try { const blob = new Blob([await f.arrayBuffer()], { type: f.type }); await mdb('readwrite', o => o.put({ blob, name: f.name, type: f.type, dur: D.fdur }, 'own')); } catch (e) { /* works now, only not remembered */ }
      return true;
    } finally { busy.remove(); }
  }
  const musName = () => { const n = D.file.name.replace(/\.[a-z0-9]{2,4}$/i, ''); return '🎵 ' + (n.length > 20 ? n.slice(0, 20) + '…' : n); };
  const musHtml = () => '<div class="chips">' + chip('mu', '_file', D.file ? musName() : '➕ ' + tt('اپنا گانا یا آڈیو ڈالیں', 'Add your own music'), D.kind === 'file') + (D.file ? chip('mu', '_new', '📂 ' + tt('دوسرا چنیں', 'Pick another'), false) : '') + S.music.list.map(m => chip('mu', m, S.music.MOODS[m].n[li()], D.kind === 'synth' && D.mood === m)).join('') + chip('mu', '_none', tt('بغیر موسیقی', 'No music'), D.kind === 'none') + '</div><input type="file" id="mf" accept="audio/*" hidden>';
  function bindMus(box, done) {
    const mf = box.querySelector('#mf'); mf.oncancel = () => { picking = 0; }; mf.onchange = async e => { picking = 0; const f = e.target.files[0]; e.target.value = ''; if (f && await setMusic(f)) done(); };
    $$('[data-mu]', box).forEach(b => b.onclick = () => { const v = b.dataset.mu; if (v === '_new' || (v === '_file' && !D.file)) { pick('#mf'); return; } if (v === '_file') D.kind = 'file'; else if (v === '_none') D.kind = 'none'; else { D.kind = 'synth'; D.mood = v; } keep(); done(); });
  }
  function paintMus() { const b = $('#mus'); if (!b) return; b.innerHTML = musHtml(); bindMus(b, paintMus); }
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
      '<div class="card"><h3><i class="no">5</i>' + tt('موسیقی', 'Music') + '</h3><div id="mus"></div></div>' +
      '<button class="mini" id="mv" style="width:100%;margin-top:12px"><span class="ico">🎞️</span><span>' + tt('میری ویڈیوز', 'My videos') + (nv ? ' (' + nv + ')' : '') + '</span></button><div class="credit">Developed by SMAA</div></div>' +
      '<div class="foot"><button class="pri go" id="go">🎬 ' + tt('ویڈیو بنائیں', 'Make the video') + '</button></div></div>';
    app.bindLang(); paint(); paintMus(); $('#hb').scrollTop = sc;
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
      await S.sleep(30); await musReady; const act = actOf(); await X.loadFonts(act); $('#pb').style.width = '45%';
      const p = await X.build({ clips: D.clips, tags: D.tags, act, details: D.details, fmt: D.fmt, music: { kind: D.kind === 'file' && !D.file ? 'synth' : D.kind, mood: D.mood, file: D.file }, sound: D.sound, cover: D.cover }); if (D.vol !== null) p.music.vol = D.vol; p.music.start = D.kind === 'file' ? D.mst : 0; $('#pb').style.width = '70%';
      if (p.music.kind === 'synth') { try { await S.music.get(p.music.mood, 1); } catch (e) { p.music.kind = 'none'; } } dlg.remove(); app.go('result', { p });
    } catch (e) { dlg.remove(); S.toast('خرابی: ' + (e.message || e), 'Error: ' + (e.message || e), 5000); }
  }

  /* ============ RESULT: watch, change the look, save ============ */
  let strip = '';
  /* saves the thumbnail as a JPG next to the video; phones with an older APK have no picture saving, they still get it as the first frame */
  app.saveThumb = async (name, p) => {
    try {
      const blob = await X.coverJpg(p); if (!blob) return null; const nat = S.native();
      if (nat && nat.saveBegin) { let v = 1; try { v = (await nat.api()).api || 1; } catch (e) { /* old */ } if (v < 2) return { old: true }; await nat.saveBegin({ name, mime: 'image/jpeg' }); await nat.saveChunk({ data: await S.blobToB64(blob) }); return await nat.saveEnd(); }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 2000); return { uri: '', where: tt('ڈاؤن لوڈ', 'Downloads') };
    } catch (e) { return null; }
  };
  SCR.result = function (arg) {
    const p = (arg && arg.p) || (R && R.p); if (!p) { app.go('home'); return; }
    $('#app').innerHTML = '<div class="scr"><div class="top"><button class="ib" id="bk" aria-label="' + tt('واپس', 'Back') + '">' + (S.lang === 'ur' ? '→' : '←') + '</button><h1>' + tt('آپ کی ویڈیو', 'Your video') + '</h1></div>' +
      '<div class="stage rs"><canvas id="cv"></canvas></div><div class="ctl"><button class="play" id="pl" aria-label="Play">▶</button><input type="range" id="sk" min="0" max="1000" value="0" aria-label="Time"><span class="tm" id="tm"></span></div>' +
      '<div class="ops" id="ops">' + [['thu', '🖼️', tt('تھمب نیل', 'Thumbnail')], ['col', '🎨', tt('رنگ', 'Colour')], ['fon', '🔤', tt('فونٹ', 'Font')], ['mus', '🎵', tt('موسیقی', 'Music')], ['siz', '📐', tt('سائز', 'Size')], ['adv', '✂️', tt('مزید', 'More')]].map(o => '<button data-op="' + o[0] + '"><i>' + o[1] + '</i>' + o[2] + '</button>').join('') + '</div><div class="strip" id="strip"></div>' +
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
    if (k === 'thu') {
      const card = p.clips.find(c => c.kind === 'c' && c.card.type === 'actcov'), L = D.clips.slice().sort((a, b) => a.date - b.date), two = L.some(c => D.tags[c.id] === 'b') && L.some(c => D.tags[c.id] === 'a'); if (!L.some(c => c.id === D.cover)) D.cover = '';
      E.pause(); E.seek(0); box.innerHTML = '<div class="lbl">' + tt('تھمب نیل کی تصویر چنیں', 'Pick the picture for the thumbnail') + '</div><div class="covs"><button data-cv="" class="' + (D.cover ? '' : 'on') + '">' + (two ? tt('پہلے + بعد', 'Before + After') : tt('خود', 'Auto')) + '</button>' + L.map(c => '<button data-cv="' + c.id + '" class="' + (D.cover === c.id ? 'on' : '') + '" aria-label="' + tt('تصویر', 'Picture') + '"><canvas></canvas></button>').join('') + '</div><div class="acts"><button id="cvs">💾 ' + tt('تھمب نیل کی تصویر محفوظ کریں', 'Save the thumbnail picture') + '</button></div>';
      $$('[data-cv]', box).forEach((b, i) => { if (i) { const h = L[i - 1].thumb, cv = b.firstChild; if (h) { cv.width = h.width; cv.height = h.height; cv.getContext('2d').drawImage(h, 0, 0); } } b.onclick = async () => { D.cover = b.dataset.cv; $$('[data-cv]', box).forEach(x => x.classList.toggle('on', x === b)); if (!card) return; await X.setCover(card, D.clips, D.tags, D.cover); if (R && R.E === E) { E.pause(); E.seek(0); E.loadCard(card); E.invalidate(); } }; });
      $('#cvs').onclick = async () => { const r = await app.saveThumb('Cleanova-Thumbnail-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.jpg', p); if (r && r.where) S.toast('تھمب نیل محفوظ ہو گیا: ' + r.where, 'Thumbnail saved: ' + r.where, 4000); else if (r && r.old) S.toast('الگ تصویر کے لیے ایپ کی نئی APK انسٹال کریں', 'Install the new APK to save the picture', 5000); else S.toast('تھمب نیل محفوظ نہیں ہو سکا', 'The thumbnail could not be saved', 4000); };
    }
    if (k === 'col') { box.innerHTML = '<div class="chips">' + Object.keys(X.THEMES).map(t => { const h = X.THEMES[t]; return chip('th', t, h.n[li()], D.theme === t, 'background:' + h.m + ';border-color:' + (D.theme === t ? '#fff' : h.a) + ';color:#fff'); }).join('') + '</div>'; $$('[data-th]', box).forEach(b => b.onclick = () => { D.theme = p.act.theme = b.dataset.th; keep(); E.invalidate(); strip = ''; op('col'); }); }
    if (k === 'fon') { box.innerHTML = fontsHtml(); bindFonts(() => { p.act.font = Object.assign({}, D.font); X.loadFonts(p.act).then(() => E.invalidate()); }); }
    if (k === 'siz') { box.innerHTML = '<div class="chips">' + [['9:16', tt('کھڑی: اسٹیٹس / ریل', 'Tall: Status / Reel')], ['1:1', tt('چوکور: فیس بک', 'Square: Facebook')], ['16:9', tt('چوڑی: یوٹیوب', 'Wide: YouTube')]].map(f => chip('fm', f[0], f[1], D.fmt === f[0])).join('') + '</div>'; $$('[data-fm]', box).forEach(b => b.onclick = () => { D.fmt = p.fmt = b.dataset.fm; keep(); E.size(); strip = ''; op('siz'); }); }
    if (k === 'mus') {
      const hv = p.clips.some(c => c.kind === 'v'), own = D.kind === 'file' && D.file, mx = Math.max(0, Math.floor(D.fdur - 3));
      box.innerHTML = musHtml() + (D.kind !== 'none' ? '<label class="rng"><span>' + tt('موسیقی کی آواز', 'Music volume') + '</span><input type="range" id="mvo" min="0" max="100" step="5" value="' + Math.round(p.music.vol * 100) + '"><b id="mvt">' + Math.round(p.music.vol * 100) + '%</b></label>' : '') +
        (own && mx > 0 ? '<label class="rng"><span>' + tt('گانا کہاں سے شروع ہو', 'Start the music from') + '</span><input type="range" id="mso" min="0" max="' + mx + '" step="1" value="' + Math.min(mx, D.mst) + '"><b id="mss">' + S.fmt(Math.min(mx, D.mst)) + '</b></label>' : '') +
        (hv ? '<label class="sw"><span>' + tt('ویڈیو کی اپنی آواز رکھیں', 'Keep the sound of the clips') + '</span><input type="checkbox" id="snd"' + (D.sound ? ' checked' : '') + '></label>' : '');
      const again = from0 => { if (!R || R.E !== E) return; E.pause(); if (from0) E.t = 0; E.play(); };
      bindMus(box, () => { if (!R || R.E !== E) return; E.pause(); p.music.kind = D.kind; p.music.mood = D.mood; p.music.file = D.file; p.music.start = D.kind === 'file' ? D.mst : 0; p._musBuf = null; keep(); strip = ''; op('mus'); again(true); });
      if ($('#mvo')) { $('#mvo').oninput = e => { D.vol = p.music.vol = e.target.value / 100; $('#mvt').textContent = e.target.value + '%'; }; $('#mvo').onchange = () => { keep(); again(false); }; }
      if ($('#mso')) { $('#mso').oninput = e => { D.mst = p.music.start = +e.target.value; $('#mss').textContent = S.fmt(D.mst); }; $('#mso').onchange = () => { keep(); again(true); }; }
      if ($('#snd')) $('#snd').onchange = e => { D.sound = e.target.checked; p.vvol = D.sound ? 1 : 0; keep(); const was = E.playing; E.pause(); if (was) E.play(); };
    }
  }
})();
