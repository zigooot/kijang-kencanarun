// Uji alur game di Edge headless tanpa kamera: judul -> hitung mundur -> main -> kalah -> hasil -> kembali ke menu.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const url = process.argv[2] ?? 'http://127.0.0.1:5173/?nocam&auto';
const outDir = process.argv[3] ?? '_preview';
const initialWait = Number(process.argv[4] ?? 3500);
const port = 9700 + Math.floor(Math.random() * 200);
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'kk-play-'))}`, '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
  '--window-size=1920,1080', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pages;
for (let i = 0; i < 40; i++) { try { pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (pages.length) break; } catch {} await sleep(250); }
const ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(); const errs = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errs.push(d.params.entry.text + ' ' + (d.params.entry.url ?? '')); };
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${outDir}/play_${name}.png`, Buffer.from(s.result.data, 'base64')); };
const key = (k) => ev(`window.dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(k)}}))`);
const screen = () => ev(`document.querySelector('#ui .screen.on')?.dataset.screen`);

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(initialWait);
console.log('layar awal:', await screen()); await shot('1_title');
await key('Enter'); await sleep(1300);
console.log('setelah Enter:', await screen()); await shot('2_countdown');
await sleep(3600);
console.log('main:', await screen());
// main dengan autopilot sederhana: geser dan lompat acak supaya ada bunga dan rintangan terlihat
let seen = [];
for (let i = 0; i < 200; i++) {
  await sleep(250);
  const s = await screen();
  if (s === 'result') { seen.push('result'); break; }
  if (i === 6) await shot('3a_early');
  if (i === 20) await shot('3_running');
  if (i % 9 === 3) await key(['ArrowLeft', 'ArrowRight'][i % 2]);
  if (i % 7 === 0) await key(' ');
  if (i === 60) await shot('3b_running');
}
console.log('layar terakhir:', await screen());
await sleep(800); await shot('4_result');
console.log('hud/result teks:', await ev(`document.querySelector('#res-score')?.textContent + ' skor, ' + document.querySelector('#res-flowers')?.textContent + ' bunga, best=' + document.querySelector('#res-best-line')?.textContent`));
await sleep(11000);
console.log('setelah 11 dtk di hasil:', await screen());
const ph = await ev(`(JSON.parse(localStorage.getItem('kk-scoreboard-v1')||'[]')[0]||{}).photo||''`);
if (ph) { writeFileSync(`${outDir}/photo_snapshot.jpg`, Buffer.from(ph.split(',')[1], 'base64')); console.log('foto papan skor tersimpan,', Math.round(ph.length / 1024), 'KB (data URL)'); } else console.log('tidak ada foto di papan skor');
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'tidak ada error console');
ws.close(); proc.kill(); process.exit(0);
