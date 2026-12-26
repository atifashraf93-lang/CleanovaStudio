/* old APK -> does the app update itself? then: new APK over the old one */
import { execSync } from 'child_process'; import fs from 'fs';
fs.mkdirSync('shots', { recursive: true }); setInterval(() => {}, 1000); const { ID, FROM, TO } = process.env; const w = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
const sh = c => execSync(c, { encoding: 'utf8', timeout: 90000, maxBuffer: 5e7 }); const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'OK ' : 'BAD', n, x); }; const shot = n => { try { execSync('adb exec-out screencap -p > shots/' + n + '.png'); } catch (e) { /* none */ } };
async function open(tag) {
  sh('adb shell am force-stop ' + ID); await w(1000); sh('adb shell monkey -p ' + ID + ' -c android.intent.category.LAUNCHER 1'); let s = '';
  for (let i = 0; i < 45 && !s; i++) { await w(1000); const p = sh('adb shell pidof ' + ID + ' || true').trim(); if (p && sh('adb shell cat /proc/net/unix').includes('webview_devtools_remote_' + p)) s = 'webview_devtools_remote_' + p; }
  if (!s) { shot(tag); throw new Error('no page ' + tag); } sh('adb forward --remove-all || true'); sh('adb forward tcp:9222 localabstract:' + s); let t; for (let i = 0; i < 20 && !t; i++) { await w(1000); try { t = (await (await fetch('http://127.0.0.1:9222/json')).json()).find(x => x.type === 'page'); } catch (e) { /* wait */ } }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let id = 0; const P = {}; ws.onmessage = e => { const m = JSON.parse(e.data); if (P[m.id]) P[m.id](m); };
  const ev = x => Promise.race([w(15000).then(() => 'timeout'), new Promise(r => { P[++id] = m => r(m.result && m.result.result ? m.result.result.value : JSON.stringify(m.error)); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: '(async()=>{' + x + '})()', awaitPromise: true, returnByValue: true } })); })]);
  return { ev, close: () => ws.close() };
}
const ST = "const o={b:window.SMAA_BUILD||window.CL_BUILD,at:location.href,card:(document.querySelector('#smaaupd')||{}).innerText};for(const k of Object.keys(localStorage))if(/upd|ota|rel$|chk$/i.test(k))o[k]=localStorage[k].slice(0,160);return JSON.stringify(o)";
try {
  for (let n = 0, i = 0; n < 3 && i < 60; i++) { await w(1000); try { n = /package:/.test(sh('adb shell pm path android')) ? n + 1 : 0; } catch (e) { n = 0; } }
  sh('adb shell settings put global hide_error_dialogs 1'); console.log(sh('adb install v' + FROM + '.apk').trim());
  let p = await open('first'); let st = ''; for (let i = 0; i < 25; i++) { await w(4000); st = await p.ev(ST); if (/otaready":"\{/.test(st)) break; } console.log('after first opening', st); shot('1first'); p.close();
  p = await open('second'); await w(14000); p.close(); p = await open('third'); await w(6000); st = await p.ev(ST); console.log('after second opening', st); shot('2second'); ok('updates itself to ' + TO, st.includes('"b":' + TO), ''); p.close();
  let r = ''; try { r = sh('adb install -r v' + TO + '.apk'); } catch (e) { r = String(e.stdout) + e.stderr; } ok('new APK goes over the old one', /Success/.test(r), r.trim().slice(0, 300)); p = await open('over'); await w(6000); st = await p.ev(ST); ok('opens as ' + TO, st.includes('"b":' + TO), st); shot('3over');
  p.close(); sh('adb uninstall ' + ID); sh('adb install v' + FROM + '.apk'); p = await open('again'); await w(2000); p.close(); try { r = sh('adb install -r v' + TO + '.apk'); } catch (e) { r = String(e.stdout) + e.stderr; } p = await open('direct'); await w(6000); st = await p.ev(ST); ok('APK straight over ' + FROM, /Success/.test(r) && st.includes('"b":' + TO), st);
} catch (e) { bad++; console.log('BAD', e.message); shot('fail'); }
try { fs.writeFileSync('shots/log.txt', execSync('adb logcat -d -t 5000', { encoding: 'utf8', maxBuffer: 5e7 })); } catch (e) { /* none */ } console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
