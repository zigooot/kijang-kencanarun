// Uji asap: buka prototipe di Edge headless dengan kamera palsu, cek model termuat & loop deteksi jalan.
// Kamera palsu tidak punya wajah, jadi ini menguji pipeline (wasm, model, kamera, loop), bukan akurasi.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = process.argv[2] ?? 'http://127.0.0.1:5173/?debug&cpu=1';
const out = process.argv[3] ?? 'smoke.png';
const port = 9333;
const profile = mkdtempSync(join(tmpdir(), 'kk-edge-'));
const proc = spawn(edge, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
  '--window-size=1920,1080', '--autoplay-policy=no-user-gesture-required', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pages;
for (let i = 0; i < 40; i++) {
  try { pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (pages.length) break; } catch {}
  await sleep(250);
}
const ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
const logs = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type))
    logs.push(d.params.type + ': ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
  if (d.method === 'Runtime.exceptionThrown') logs.push('EXC: ' + (d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text));
};
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send('Runtime.enable');
await send('Page.enable');
await send('Page.navigate', { url });
await sleep(2500);
await evalJs("document.getElementById('btn-start').click()");
let ready = false;
for (let i = 0; i < 60 && !ready; i++) {
  await sleep(1000);
  ready = await evalJs("document.getElementById('overlay').style.display === 'none'");
}
console.log('kamera+model siap:', ready);
console.log('pesan overlay:', await evalJs("document.getElementById('overlay-msg').textContent"));
await sleep(6000);
console.log('--- panel debug ---');
console.log(await evalJs("document.getElementById('debug').innerText"));
const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
console.log('--- console error/warning ---');
console.log(logs.length ? logs.join('\n') : '(tidak ada)');
ws.close(); proc.kill();
process.exit(ready ? 0 : 1);
