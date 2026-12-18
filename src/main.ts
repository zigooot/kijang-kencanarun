import './main.css';
import { GameUI, type UiAction } from './ui/ui';
import { fitArtboard } from './ui/artboard';
import { Renderer } from './game/render';
import { Sim, type SimEvent } from './game/sim';
import { Scoreboard } from './game/scoreboard';
import { AudioBus } from './game/audio';
import { FaceTracker } from './input/face-tracker';
import { InputMapper } from './input/mapper';
import { FacePreview } from './input/preview';
import { SnapshotCamera } from './input/snapshot';
import type { MapperEvent } from './input/types';
import { BOOST_DUR, LEVEL_DIST } from './game/sim';

const BASE = import.meta.env.BASE_URL;
const params = new URLSearchParams(location.search);

const viewport = document.getElementById('viewport')!;
const artboard = document.getElementById('artboard')!;
const stage = document.getElementById('stage') as HTMLCanvasElement;
const preview = document.getElementById('preview') as HTMLCanvasElement;
const previewBox = document.getElementById('preview-box')!;
fitArtboard(viewport, artboard);

const ui = new GameUI(document.getElementById('ui')!, BASE);
const renderer = new Renderer(stage.getContext('2d')!, BASE);
const sim = new Sim();
const audio = new AudioBus(BASE);
const board = new Scoreboard(localStorage);
const saved = JSON.parse(localStorage.getItem('kk-proto-cfg') ?? '{}');   // ambang dari Face Lab
const mapper = new InputMapper(saved);
const tracker = new FaceTracker({ delegate: params.has('cpu') ? 'CPU' : 'GPU', baseUrl: BASE });
const facePreview = new FacePreview(preview, BASE);
// foto pemain untuk papan skor: dari webcam, dicerminkan, bermahkota; tidak pernah dikirim keluar perangkat
const snapshot = new SnapshotCamera(tracker.video, () => tracker.debug.head, () => facePreview.crownSource());
const photosEnabled = !params.has('nophoto');
let lastPhoto: { url: string; at: number } | null = null;
let finalPhoto: string | null = null;
let lastSnapAt = 0;

function takePhoto(): string | null {
  if (!photosEnabled || !cameraOn) return null;
  try { return snapshot.capture(); } catch { return null; }
}

type Phase = 'loading' | 'menu' | 'calibrating' | 'countdown' | 'running' | 'paused' | 'result';
let phase: Phase = 'loading';
let cameraOn = false;
let assetsReady = false;
let countdownStart = 0;
let lastCountStep = -1;
let hintUntil = 0;
let resultAt = 0;
const COUNT_STEP_MS = 900;
const COUNT_LABELS = ['3', '2', '1', 'MULAI!'];
const AUTO_MENU_MS = 10000;

ui.setSound(!audio.muted);
ui.show('boot');

// ------------------------------------------------------------------ alur
function goMenu(): void {
  phase = 'menu';
  sim.reset();
  mapper.toMenu();
  ui.setBoard(board.top());
  ui.setBest(board.best());
  ui.setAutoMenu(null);
  ui.startAttract();
  audio.duck(false);
}

function enterCalibration(): void {
  phase = 'calibrating';
  sim.reset();
  lastHud = '';
  ui.show('calibrating');
}

function startCountdown(now: number): void {
  phase = 'countdown';
  countdownStart = now;
  lastCountStep = -1;
  ui.show('countdown');
}

/** Mulai dari tombol/keyboard operator (tanpa gestur). */
function operatorStart(): void {
  if (phase !== 'menu' && phase !== 'result') return;
  audio.play('detect');
  if (cameraOn && !params.has('fakehead')) { mapper.recalibrate(performance.now()); enterCalibration(); }
  else { mapper.forcePlaying(); sim.reset(); startCountdown(performance.now()); }
}

function endRun(now: number): void {
  // foto saat tersandung (kalah); bila gagal pakai foto terbaru dari beberapa detik terakhir
  const photo = finalPhoto ?? (lastPhoto && now - lastPhoto.at < 8000 ? lastPhoto.url : null);
  finalPhoto = null;
  const r = board.add(sim.score, sim.flowers, Date.now(), photo ?? undefined);
  const top = board.top();
  ui.setBoard(top);
  ui.setBest(board.best());
  ui.setResult({ score: sim.score, flowers: sim.flowers, best: board.best(), isBest: r.isBest, me: r.rank ? r.rank - 1 : -1, board: top });
  phase = 'result';
  ui.show('result');
  audio.play(r.isBest ? 'highscore' : 'gameover');
  mapper.toMenu();           // di layar hasil, anggukan/jempol = main lagi
  resultAt = now + AUTO_MENU_MS;
}

function simEvents(evs: SimEvent[], now: number): void {
  for (const e of evs) {
    switch (e) {
      case 'jump': audio.play('jump'); break;
      case 'land': audio.play('land', 0.3); break;
      case 'lane': audio.play('lane', 0.35); break;
      case 'flower': audio.play('coin', 0.5); break;
      case 'flowerBig': audio.play('coin_big', 0.6); break;
      case 'hit':
        audio.play('hit'); ui.flashHit();
        if (sim.lives <= 0) finalPhoto = takePhoto();
        break;
      case 'life_lost': audio.play('life_lost', 0.5); break;
      case 'boost': audio.play('boost', 0.7); ui.toast('BOOST!'); break;
      case 'boost_end': audio.play('boost_end', 0.5); break;
      case 'smash': audio.play('smash', 0.55); break;
      case 'levelup': audio.play('levelup', 0.6); ui.toast(`LEVEL ${sim.level}!`); break;
      case 'over': endRun(now); break;
    }
  }
}

function onMapper(evs: MapperEvent[], now: number): void {
  for (const e of evs) {
    switch (e.type) {
      case 'start':
        if (phase === 'menu' || phase === 'result') { audio.play('detect'); enterCalibration(); }
        break;
      case 'calibrated':
        if (phase === 'calibrating') startCountdown(now);
        break;
      case 'jump':
        if (phase === 'running') simEvents(sim.jump(), now);
        break;
      case 'lane':
        if (phase === 'running') simEvents(sim.setLane(e.lane), now);
        break;
      case 'paused':
        if (phase === 'running') { phase = 'paused'; ui.show('facelost'); audio.play('pause'); }
        break;
      case 'resumed':
        if (phase === 'paused') { phase = 'running'; ui.show('hud'); }
        break;
      case 'abandoned':
        if (phase === 'paused') goMenu();
        break;
    }
  }
  if (phase === 'calibrating' && mapper.mode === 'menu') goMenu();   // wajah hilang saat kalibrasi
  tracker.handsEnabled = mapper.mode === 'menu' || mapper.mode === 'paused';
}

/** Parameter uji (hanya untuk pengembangan): ?level=6 &boost &hurt &god */
function applyDebugStart(): void {
  const lv = Number(params.get('level'));
  if (lv > 1) { sim.dist = (lv - 1) * LEVEL_DIST + 1; sim.speed = sim.baseSpeed; (sim as unknown as { lastLevel: number }).lastLevel = sim.level; }
  if (params.has('boost')) sim.boost = BOOST_DUR;
  if (params.has('hurt')) { sim.lives = 1; sim.chase = 0.9; }
  if (params.has('god')) sim.invuln = 1e6;
}

// ------------------------------------------------------------------ boot
async function boot(): Promise<void> {
  ui.show('loading');
  audio.startMusic();
  try {
    if (!assetsReady) {
      await renderer.load((d, t) => ui.setLoadingMessage(`Memuat permainan… (${d}/${t})`));
      assetsReady = true;
    }
    if (!params.has('nocam') && !cameraOn) {
      await tracker.init((m) => ui.setLoadingMessage(m));
      await facePreview.load();
      ui.setLoadingMessage('Meminta izin kamera…');
      await tracker.startCamera();
      cameraOn = true;
      previewBox.style.display = 'block';
      tracker.run((s) => onMapper(mapper.update(s), performance.now()));
    }
    goMenu();
  } catch (e) {
    console.error(e);
    ui.setError((e instanceof Error ? e.message : String(e)) + ' — periksa kamera dan izin, lalu coba lagi.');
    ui.show('error');
  }
}

ui.onAction((a: UiAction) => {
  switch (a) {
    case 'boot': void boot(); break;
    case 'start': case 'retry': operatorStart(); break;
    case 'howto': ui.show('howto'); break;
    case 'back': if (assetsReady) ui.startAttract(); else ui.show('boot'); break;
    case 'menu': goMenu(); break;
    case 'sound': audio.setMuted(!audio.muted); ui.setSound(!audio.muted); break;
  }
});

// cadangan keyboard untuk operator / uji
addEventListener('keydown', (e) => {
  const now = performance.now();
  const k = e.key;
  if (k === 'm' || k === 'M') { audio.setMuted(!audio.muted); ui.setSound(!audio.muted); }
  else if (e.ctrlKey && e.shiftKey && k === 'Delete') {      // operator: hapus papan skor beserta semua foto
    board.clear(); ui.setBoard([]); ui.setBest(null); lastPhoto = null; audio.play('pause');
    console.info('papan skor dan foto dihapus');
  }
  else if (k === 'Enter') operatorStart();
  else if (phase === 'running') {
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') simEvents(sim.moveLane(-1), now);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') simEvents(sim.moveLane(1), now);
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); simEvents(sim.jump(), now); }
  } else if (phase === 'menu' && k === 'Escape') ui.startAttract();
});

// ------------------------------------------------------------------ pratinjau wajah (bingkai awan + filter mahkota)
function drawPreview(): void {
  if (!cameraOn) return;
  // layar penuh-panel (cara main, papan skor, hasil) tidak memberi ruang di tengah atas
  const hide = ui.screen === 'howto' || ui.screen === 'board' || ui.screen === 'result';
  previewBox.style.opacity = hide ? '0' : '1';
  if (params.has('fakehead')) {                      // uji tampilan tanpa wajah asli: pose kepala simulasi
    const t = performance.now() / 1000, w = tracker.video.videoWidth || 1280, h = tracker.video.videoHeight || 720;
    const roll = Math.sin(t * 1.3) * 0.25;
    tracker.debug.hasFace = true;
    tracker.debug.noseX = w / 2; tracker.debug.noseY = h * 0.5;
    tracker.debug.head = { topX: w / 2 + Math.sin(t) * 120, topY: h * 0.36, upX: Math.sin(roll), upY: -Math.cos(roll), faceW: w * 0.2, faceH: w * 0.26 };
  }
  const base = mapper.baseline();
  facePreview.draw(tracker, {
    zone: base && (phase === 'running' || phase === 'paused') ? { x: base.x, half: mapper.cfg.laneEnter * base.fw } : null,
    noseDot: phase === 'running',
    crown: true,
  });
}

// ------------------------------------------------------------------ loop
let last = performance.now();
let lastHud = '';
let slowFrames = 0;
let frames = 0;
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (phase === 'countdown') {
    const step = Math.floor((now - countdownStart) / COUNT_STEP_MS);
    if (step !== lastCountStep) {
      lastCountStep = step;
      if (step >= COUNT_LABELS.length) {
        sim.start();
        applyDebugStart();
        phase = 'running';
        ui.show('hud');
        ui.showHint(true);
        hintUntil = now + 6000;
        audio.duck(true);
      } else {
        ui.setCount(COUNT_LABELS[step]);
        audio.play(step === 3 ? 'go' : 'countdown', step === 3 ? 0.6 : 0.5);
      }
    }
  } else if (phase === 'calibrating') {
    ui.setCalibration(mapper.state().calib);
  } else if (phase === 'running') {
    simEvents(sim.step(dt), now);
    if (phase === 'running') {
      const boostFrac = Math.round((sim.boost / BOOST_DUR) * 40) / 40;
      const hud = `${sim.score}|${sim.flowers}|${sim.lives}|${sim.level}|${boostFrac}`;
      if (hud !== lastHud) { lastHud = hud; ui.setHud({ score: sim.score, flowers: sim.flowers, lives: sim.lives, level: sim.level, boost: boostFrac }); }
      if (hintUntil && now > hintUntil) { ui.showHint(false); hintUntil = 0; }
      if (now - lastSnapAt > 1500) {                       // cadangan: foto terbaru selama bermain
        lastSnapAt = now;
        const url = takePhoto();
        if (url) lastPhoto = { url, at: now };
      }
    }
  } else if (phase === 'result') {
    const left = Math.ceil((resultAt - now) / 1000);
    ui.setAutoMenu(Math.max(0, left));
    if (now >= resultAt) goMenu();
  }

  const drawing = assetsReady && (phase === 'countdown' || phase === 'running' || phase === 'paused' || phase === 'calibrating');
  if (drawing) {
    renderer.draw(sim, now);
    // kualitas turun otomatis bila frame time rata-rata > 24 ms (di bawah ±42 fps) selama ±3 detik
    frames++;
    slowFrames += dt > 0.024 ? 1 : 0;
    if (frames >= 180) {
      if (slowFrames > 120 && renderer.rowStep < 4) { renderer.rowStep = 4; console.info('kualitas jalan diturunkan'); }
      frames = 0; slowFrames = 0;
    }
  }
  drawPreview();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (params.has('auto')) void boot();
