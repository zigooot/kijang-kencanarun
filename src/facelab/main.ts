import { FaceTracker } from '../input/face-tracker';
import { InputMapper } from '../input/mapper';
import { defaultConfig, type MapperConfig, type MapperEvent } from '../input/types';

// ------------------------------------------------------------------ elemen
const stage = document.getElementById('stage') as HTMLCanvasElement;
const g = stage.getContext('2d')!;
const preview = document.getElementById('preview') as HTMLCanvasElement;
const pg = preview.getContext('2d')!;
const previewBox = document.getElementById('preview-box') as HTMLElement;
const overlay = document.getElementById('overlay') as HTMLElement;
const overlayMsg = document.getElementById('overlay-msg') as HTMLElement;
const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
const debugEl = document.getElementById('debug') as HTMLElement;

const params = new URLSearchParams(location.search);
const BASE = import.meta.env.BASE_URL;

// ------------------------------------------------------------------ aset
interface SpriteMeta { file: string; w: number; h: number; anchorX: number; anchorY: number }
const sprites = new Map<string, { img: HTMLImageElement; m: SpriteMeta }>();
let sky: HTMLImageElement | null = null;

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('gagal memuat ' + src));
    i.src = src;
  });
}

async function loadAssets(): Promise<void> {
  const meta = (await (await fetch(BASE + 'assets/kijang/kijang.json')).json()) as {
    sprites: Record<string, Record<string, SpriteMeta>>;
  };
  await Promise.all(
    Object.entries(meta.sprites).flatMap(([name, v]) =>
      Object.entries(v).map(async ([variant, m]) => {
        const img = await loadImg(BASE + 'assets/kijang/' + m.file);
        sprites.set(variant === 'base' ? name : name + variant, { img, m });
      }),
    ),
  );
  sky = await loadImg(BASE + 'assets/sky/backdrop_sunset.webp');
}

// ------------------------------------------------------------------ suara
const sfx = new Map<string, HTMLAudioElement>();
for (const n of ['detect', 'go', 'jump', 'lane', 'countdown', 'pause']) {
  const a = new Audio(`${BASE}audio/sfx/sfx_${n}.wav`);
  a.preload = 'auto';
  sfx.set(n, a);
}
function play(n: string): void {
  const a = sfx.get(n);
  if (!a) return;
  const c = a.cloneNode() as HTMLAudioElement;
  c.volume = 0.6;
  void c.play().catch(() => undefined);
}

// ------------------------------------------------------------------ logika
const saved = JSON.parse(localStorage.getItem('kk-proto-cfg') ?? '{}') as Partial<MapperConfig>;
const mapper = new InputMapper(saved);
const tracker = new FaceTracker({ delegate: params.has('cpu') ? 'CPU' : 'GPU', baseUrl: BASE });
let cameraOn = false;
let showDebug = params.has('debug');
let showTiles = false;

const log: string[] = [];
const counts = { jump: 0, lane: 0, start: 0 };
function addLog(msg: string): void {
  log.unshift(`${(performance.now() / 1000).toFixed(1).padStart(6)}s ${msg}`);
  if (log.length > 12) log.pop();
}

let jumpStart = -1;
let laneX = 0;
let lastRun = 0;
const JUMP_MS = 750;

function handle(ev: MapperEvent[]): void {
  for (const e of ev) {
    switch (e.type) {
      case 'start': counts.start++; play('detect'); addLog(`MULAI via ${e.via}`); break;
      case 'calibrated': play('go'); addLog('kalibrasi selesai'); break;
      case 'jump': counts.jump++; jumpStart = performance.now(); play('jump'); addLog(`LOMPAT (${e.via})`); break;
      case 'lane': counts.lane++; play('lane'); addLog(`lane ${e.lane === 0 ? 'tengah' : e.lane < 0 ? 'KIRI' : 'KANAN'}`); break;
      case 'paused': play('pause'); addLog('pause: wajah hilang'); break;
      case 'resumed': addLog('lanjut'); break;
      case 'abandoned': addLog('pemain pergi -> menu'); break;
    }
  }
}

function sync(): void {
  tracker.handsEnabled = mapper.mode === 'menu' || mapper.mode === 'paused';
}

// ------------------------------------------------------------------ gambar panggung
const W = 1920, H = 1080, HORIZON = 430, ROAD_TOP = 220, ROAD_BOTTOM = 1560, DEER_Y = 940;
function roadHalfWidth(y: number): number {
  return (ROAD_TOP + ((ROAD_BOTTOM - ROAD_TOP) * (y - HORIZON)) / (H - HORIZON)) / 2;
}
function laneCenter(lane: number, y: number): number {
  return W / 2 + lane * (roadHalfWidth(y) * 2) / 3;
}

function text(s: string, x: number, y: number, size: number, color = '#fff', align: CanvasTextAlign = 'center'): void {
  g.font = `800 ${size}px "Segoe UI", system-ui, sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = size * 0.16;
  g.strokeStyle = '#1b1b38';
  g.strokeText(s, x, y);
  g.fillStyle = color;
  g.fillText(s, x, y);
}

function drawSprite(name: string, x: number, y: number, height: number): void {
  const s = sprites.get(name);
  if (!s) return;
  const k = height / s.m.h;
  g.drawImage(s.img, x - s.m.anchorX * k, y - s.m.anchorY * k, s.m.w * k, s.m.h * k);
}

function drawScene(now: number): void {
  const st = mapper.state();
  g.clearRect(0, 0, W, H);
  if (sky) g.drawImage(sky, 0, 0, W, HORIZON + 120);
  else { g.fillStyle = '#6a3fa0'; g.fillRect(0, 0, W, HORIZON); }
  const grd = g.createLinearGradient(0, HORIZON, 0, H);
  grd.addColorStop(0, '#2a7a3a'); grd.addColorStop(1, '#0f4a26');
  g.fillStyle = grd; g.fillRect(0, HORIZON, W, H - HORIZON);

  // jalan
  g.beginPath();
  g.moveTo(W / 2 - ROAD_TOP / 2, HORIZON); g.lineTo(W / 2 + ROAD_TOP / 2, HORIZON);
  g.lineTo(W / 2 + ROAD_BOTTOM / 2, H); g.lineTo(W / 2 - ROAD_BOTTOM / 2, H); g.closePath();
  g.fillStyle = '#d9a35a'; g.fill();
  g.lineWidth = 8; g.strokeStyle = '#1b1b38'; g.stroke();

  // garis lane bergerak
  const scroll = (now / 600) % 1;
  g.strokeStyle = '#fff8'; g.lineWidth = 6;
  for (const edge of [-1 / 6, 1 / 6]) {
    for (let i = 0; i < 9; i++) {
      const t0 = (i + scroll) / 9, t1 = (i + scroll + 0.5) / 9;
      const y0 = HORIZON + (H - HORIZON) * t0 * t0, y1 = HORIZON + (H - HORIZON) * Math.min(1, t1) * Math.min(1, t1);
      g.beginPath();
      g.moveTo(W / 2 + edge * 2 * roadHalfWidth(y0) * 1.0, y0);
      g.lineTo(W / 2 + edge * 2 * roadHalfWidth(y1) * 1.0, y1);
      g.stroke();
    }
  }

  // kijang
  const target = laneCenter(st.lane, DEER_Y);
  laneX += (target - laneX) * 0.22;
  const jp = jumpStart >= 0 ? (now - jumpStart) / JUMP_MS : -1;
  const jumping = jp >= 0 && jp < 1;
  if (jp >= 1) jumpStart = -1;
  const lift = jumping ? Math.sin(Math.PI * jp) * 300 : 0;
  const playing = st.mode === 'playing' || st.mode === 'paused';

  if (playing || st.mode === 'calibrating') {
    g.fillStyle = '#0006';
    g.beginPath(); g.ellipse(laneX, DEER_Y + 6, 150 - lift * 0.2, 26 - lift * 0.04, 0, 0, Math.PI * 2); g.fill();
    let name: string;
    const dxPx = target - laneX;
    if (jumping) name = 'jump';
    else if (dxPx < -60) name = 'left';
    else if (dxPx > 60) name = 'right';
    else { if (now - lastRun > 130) lastRun = now; name = Math.floor(now / 130) % 2 ? 'run1' : 'run2'; }
    drawSprite(name, laneX, DEER_Y - lift, 430);
  }

  // meter lane
  const mx = W / 2, my = H - 70;
  for (let i = -1; i <= 1; i++) {
    g.fillStyle = st.lane === i ? '#ffd23c' : '#fff3';
    g.fillRect(mx + i * 130 - 55, my - 22, 110, 44);
  }
  const bx = mx + Math.max(-1.2, Math.min(1.2, st.dx / mapper.cfg.laneEnter)) * 130;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, my, 14, 0, Math.PI * 2); g.fill();

  // overlay status
  if (st.mode === 'menu' || st.mode === 'calibrating' || st.mode === 'paused') {
    g.fillStyle = st.mode === 'menu' ? '#0b0b14b0' : '#0b0b1470';
    g.fillRect(0, 0, W, H);
  }
  if (st.mode === 'menu') {
    const idle = sprites.get('idle_hd');
    if (idle) { const k = 700 / idle.m.h; g.drawImage(idle.img, 1500 - idle.m.anchorX * k, 960 - idle.m.anchorY * k, idle.m.w * k, idle.m.h * k); }
    text('KIJANG KENCANARUN', 690, 310, 100, '#ffd23c');
    text('Angguk atau acungkan jempol', 690, 490, 76);
    text('untuk mulai', 690, 580, 76);
    text('👍', 440, 770, 130); text('atau', 690, 770, 64); text('🙂↕', 930, 770, 130);
    if (!tracker.debug.hasFace && cameraOn) text('Wajah belum terlihat — berdiri di depan layar', 690, 920, 50, '#ffb4b4');
  } else if (st.mode === 'calibrating') {
    text('Tatap layar…', W / 2, 520, 120);
    g.fillStyle = '#fff3'; g.fillRect(W / 2 - 400, 640, 800, 40);
    g.fillStyle = '#ffd23c'; g.fillRect(W / 2 - 400, 640, 800 * st.calib, 40);
  } else if (st.mode === 'paused') {
    text('Wajah tidak terlihat', W / 2, 500, 120, '#ffb4b4');
    text('Kembali ke depan layar untuk lanjut', W / 2, 640, 64);
  }
}

// ------------------------------------------------------------------ pratinjau wajah (tengah atas)
function drawPreview(): void {
  const v = tracker.video;
  if (!cameraOn || !v.videoWidth) return;
  const w = preview.width, h = preview.height;
  const d = tracker.debug;
  const sx = w / v.videoWidth, sy = h / v.videoHeight;
  pg.save();
  pg.translate(w, 0); pg.scale(-1, 1);
  pg.drawImage(v, 0, 0, w, h);
  pg.restore();
  const mx = (x: number) => w - x * sx;      // cerminkan
  const base = mapper.baseline();
  const st = mapper.state();
  if (base) {
    // zona 3 lane di sekitar titik netral
    const t = mapper.cfg.laneEnter * base.fw * sx;
    const cx = mx(base.x);
    pg.fillStyle = '#ffd23c33';
    pg.fillRect(cx - t, 0, 2 * t, h);
    pg.strokeStyle = '#ffd23c'; pg.lineWidth = 2;
    pg.beginPath(); pg.moveTo(cx - t, 0); pg.lineTo(cx - t, h); pg.moveTo(cx + t, 0); pg.lineTo(cx + t, h); pg.stroke();
  }
  if (d.hasFace) {
    pg.fillStyle = st.mode === 'playing' ? '#7dff7d' : '#fff';
    pg.beginPath(); pg.arc(mx(d.noseX), d.noseY * sy, 7, 0, Math.PI * 2); pg.fill();
    pg.strokeStyle = '#1b1b38'; pg.lineWidth = 2; pg.stroke();
  }
  if (showTiles) {
    pg.lineWidth = 2;
    if (d.cropRect) { pg.strokeStyle = '#4af'; const r = d.cropRect; pg.strokeRect(mx(r.x + r.w), r.y * sy, r.w * sx, r.h * sy); }
    if (d.handRect) { pg.strokeStyle = '#f84'; const r = d.handRect; pg.strokeRect(mx(r.x + r.w), r.y * sy, r.w * sx, r.h * sy); }
  }
  if (d.thumb) { pg.font = '40px sans-serif'; pg.fillText('👍', 8, 44); }
}

// ------------------------------------------------------------------ panel debug
const sliderDefs: { key: keyof MapperConfig; min: number; max: number; step: number }[] = [
  { key: 'laneEnter', min: 0.1, max: 0.8, step: 0.01 },
  { key: 'laneExit', min: 0.05, max: 0.6, step: 0.01 },
  { key: 'smooth', min: 0.1, max: 1, step: 0.05 },
  { key: 'jumpRise', min: 0.05, max: 0.5, step: 0.01 },
  { key: 'jumpCooldownMs', min: 300, max: 1500, step: 50 },
  { key: 'browJump', min: 0.2, max: 1, step: 0.05 },
  { key: 'nodDeg', min: 4, max: 25, step: 1 },
  { key: 'thumbHoldMs', min: 200, max: 1500, step: 50 },
];

function buildDebug(): void {
  debugEl.innerHTML = `
    <b>Debug kontrol wajah</b> <small>(D: tampil/sembunyi, T: petak deteksi)</small>
    <h3>Kamera</h3>
    <select id="cam"></select>
    <button id="recal">Kalibrasi ulang (C)</button>
    <h3>Status</h3><div id="stat"></div>
    <h3>Ambang (tersimpan)</h3><div id="sliders"></div>
    <button id="reset-cfg">Kembalikan bawaan</button>
    <h3>Log</h3><div class="log" id="log"></div>`;
  const sl = debugEl.querySelector('#sliders')!;
  for (const d of sliderDefs) {
    const lab = document.createElement('label');
    lab.innerHTML = `<span>${d.key}</span><input type="range" min="${d.min}" max="${d.max}" step="${d.step}" value="${mapper.cfg[d.key]}"><span>${mapper.cfg[d.key]}</span>`;
    const input = lab.querySelector('input')!;
    const val = lab.querySelector('span:last-child')!;
    input.addEventListener('input', () => {
      (mapper.cfg as unknown as Record<string, number>)[d.key] = Number(input.value);
      val.textContent = input.value;
      localStorage.setItem('kk-proto-cfg', JSON.stringify(mapper.cfg));
    });
    sl.appendChild(lab);
  }
  (debugEl.querySelector('#reset-cfg') as HTMLButtonElement).onclick = () => {
    localStorage.removeItem('kk-proto-cfg');
    Object.assign(mapper.cfg, defaultConfig);
    buildDebug();
  };
  (debugEl.querySelector('#recal') as HTMLButtonElement).onclick = () => mapper.recalibrate(performance.now());
  const cam = debugEl.querySelector('#cam') as HTMLSelectElement;
  cam.onchange = () => { void tracker.startCamera(cam.value); };
  void tracker.listCameras().then((list) => {
    cam.innerHTML = list.map((c, i) => `<option value="${c.deviceId}">${c.label || 'Kamera ' + (i + 1)}</option>`).join('');
  });
}

function updateDebug(): void {
  if (!showDebug) { debugEl.hidden = true; return; }
  debugEl.hidden = false;
  const d = tracker.debug, st = mapper.state();
  const fw = d.faceWpx;
  const fwClass = fw >= 80 ? 'ok' : 'bad';
  const stat = debugEl.querySelector('#stat');
  if (stat) {
    stat.innerHTML = `
      <div class="row"><span>mode</span><b>${st.mode}</b></div>
      <div class="row"><span>lane</span><b>${st.lane}</b></div>
      <div class="row"><span>dx / dy (lebar wajah)</span><b>${st.dx.toFixed(2)} / ${st.dy.toFixed(2)}</b></div>
      <div class="row"><span>pitch dev / yaw</span><b>${st.pitchDev.toFixed(1)}° / ${d.yaw.toFixed(1)}°</b></div>
      <div class="row"><span>alis / jempol</span><b>${d.browUp.toFixed(2)} / ${d.thumb ? 'YA' : '-'}</b></div>
      <div class="row"><span>lebar wajah</span><b class="${fwClass}">${fw.toFixed(0)} px ${fw >= 80 ? '(cukup)' : '(kecil, ideal ≥ 80)'}</b></div>
      <div class="row"><span>frame kamera</span><b>${d.frame.w}×${d.frame.h}</b></div>
      <div class="row"><span>deteksi</span><b>${d.mode}${d.mode === 'scan' ? ' petak ' + d.scanTile : ''}</b></div>
      <div class="row"><span>fps / ms deteksi</span><b>${d.fps.toFixed(0)} / ${d.detectMs.toFixed(1)}</b></div>
      <div class="row"><span>hitung</span><b>mulai ${counts.start} · lompat ${counts.jump} · lane ${counts.lane}</b></div>`;
  }
  const l = debugEl.querySelector('#log');
  if (l) l.textContent = log.join('\n');
}

// ------------------------------------------------------------------ jalan
async function boot(): Promise<void> {
  btnStart.disabled = true;
  try {
    overlayMsg.textContent = 'Memuat aset…';
    await loadAssets();
    await tracker.init((m) => { overlayMsg.textContent = m; });
    overlayMsg.textContent = 'Meminta izin kamera…';
    await tracker.startCamera();
    cameraOn = true;
    previewBox.style.display = 'block';
    overlay.style.display = 'none';
    buildDebug();
    sync();
    tracker.run((s) => {
      handle(mapper.update(s));
      sync();
    });
  } catch (e) {
    console.error(e);
    overlayMsg.textContent = 'Gagal: ' + (e instanceof Error ? e.message : String(e)) + ' — pakai keyboard (Enter, panah, spasi).';
    btnStart.disabled = false;
    btnStart.textContent = 'Coba lagi';
    overlay.style.display = 'grid';
    void loadAssets().catch(() => undefined);
  }
}

btnStart.addEventListener('click', () => void boot());

// cadangan keyboard (untuk operator / debugging)
addEventListener('keydown', (e) => {
  const now = performance.now();
  if (e.key === 'd' || e.key === 'D') { showDebug = !showDebug; if (showDebug && !debugEl.innerHTML) buildDebug(); }
  else if (e.key === 't' || e.key === 'T') showTiles = !showTiles;
  else if (e.key === 'c' || e.key === 'C') mapper.recalibrate(now);
  else if (e.key === 'Enter' && mapper.mode === 'menu') {
    if (cameraOn) mapper.recalibrate(now); else { mapper.forcePlaying(); overlay.style.display = 'none'; }
    handle([{ type: 'start', via: 'thumb' }]);
  }
  else if (e.key === ' ') { jumpStart = now; counts.jump++; play('jump'); }
  else if (e.key === 'ArrowLeft') { mapper.lane = (Math.max(-1, mapper.lane - 1)) as -1 | 0 | 1; play('lane'); }
  else if (e.key === 'ArrowRight') { mapper.lane = (Math.min(1, mapper.lane + 1)) as -1 | 0 | 1; play('lane'); }
});

// loop gambar
let dbgTimer = 0;
function frame(now: number): void {
  drawScene(now);
  drawPreview();
  if (now - dbgTimer > 200) { dbgTimer = now; updateDebug(); }
  requestAnimationFrame(frame);
}
void loadAssets().catch(() => undefined);
requestAnimationFrame(frame);
