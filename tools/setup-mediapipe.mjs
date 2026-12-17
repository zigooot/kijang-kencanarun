// Salin wasm MediaPipe dan unduh model ke public/ supaya game jalan offline.
import { cpSync, mkdirSync, existsSync, createWriteStream, statSync } from 'node:fs';
import { get } from 'node:https';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(root, 'public/wasm'), { recursive: true });
mkdirSync(join(root, 'public/models'), { recursive: true });
cpSync(join(root, 'node_modules/@mediapipe/tasks-vision/wasm'), join(root, 'public/wasm'), { recursive: true });
console.log('wasm disalin');

const models = {
  'face_landmarker.task': 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
  'gesture_recognizer.task': 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
};
for (const [name, url] of Object.entries(models)) {
  const dest = join(root, 'public/models', name);
  if (existsSync(dest) && statSync(dest).size > 100000) { console.log('sudah ada', name); continue; }
  await new Promise((res, rej) => get(url, (r) => {
    if (r.statusCode !== 200) return rej(new Error(name + ' HTTP ' + r.statusCode));
    r.pipe(createWriteStream(dest)).on('finish', res).on('error', rej);
  }).on('error', rej));
  console.log('unduh', name, Math.round(statSync(dest).size / 1024), 'KB');
}
