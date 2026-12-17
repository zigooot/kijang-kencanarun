import { FaceLandmarker, FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision';
import type { FaceSample } from './types';

export interface Rect { x: number; y: number; w: number; h: number }

/** Pose kepala dalam piksel frame kamera (belum dicerminkan), untuk filter mahkota. */
export interface HeadPose {
  /** ubun-ubun (landmark 10) */
  topX: number;
  topY: number;
  /** vektor satuan dari dagu ke dahi (arah 'atas' kepala, ikut miring/roll) */
  upX: number;
  upY: number;
  faceW: number;
  faceH: number;
}

export interface TrackerDebug {
  fps: number;
  detectMs: number;
  mode: 'scan' | 'track';
  faceWpx: number;
  frame: { w: number; h: number };
  cropRect: Rect | null;
  handRect: Rect | null;
  noseX: number;
  noseY: number;
  hasFace: boolean;
  thumb: boolean;
  pitch: number;
  yaw: number;
  browUp: number;
  scanTile: number;
  head: HeadPose | null;
}

const NOSE = 1;
const CHEEK_L = 234;
const CHEEK_R = 454;
const FOREHEAD = 10;
const CHIN = 152;

export interface TrackerOptions {
  delegate: 'GPU' | 'CPU';
  baseUrl?: string;
}

/**
 * Webcam -> FaceSample. Dua strategi supaya wajah kecil (jarak 2 m, webcam sudut lebar) tetap terbaca:
 *  - scan : mencari wajah dengan memotong frame menjadi petak-petak (satu petak per frame)
 *  - track: setelah ketemu, memotong area di sekitar wajah (ROI) lalu mendeteksi hanya di situ
 * Isyarat jempol dibaca dengan GestureRecognizer hanya bila diminta (layar menu/pause/game over).
 */
export class FaceTracker {
  readonly video = document.createElement('video');
  readonly debug: TrackerDebug = {
    fps: 0, detectMs: 0, mode: 'scan', faceWpx: 0, frame: { w: 0, h: 0 }, cropRect: null, handRect: null,
    noseX: 0, noseY: 0, hasFace: false, thumb: false, pitch: 0, yaw: 0, browUp: 0, scanTile: 0, head: null,
  };
  handsEnabled = true;

  private face!: FaceLandmarker;
  private gesture!: GestureRecognizer;
  private canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d', { willReadFrequently: false })!;
  private box: Rect | null = null;
  private misses = 0;
  private tile = 0;
  private running = false;
  private lastHandAt = 0;
  private thumbUntil = 0;
  private stream: MediaStream | null = null;

  constructor(private opts: TrackerOptions) {
    this.video.playsInline = true;
    this.video.muted = true;
  }

  async init(onProgress?: (msg: string) => void): Promise<void> {
    const base = this.opts.baseUrl ?? './';
    onProgress?.('Memuat mesin deteksi…');
    const fileset = await FilesetResolver.forVisionTasks(base + 'wasm');
    onProgress?.('Memuat model wajah…');
    this.face = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: base + 'models/face_landmarker.task', delegate: this.opts.delegate },
      runningMode: 'IMAGE',
      numFaces: 2,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
      minFaceDetectionConfidence: 0.4,
      minFacePresenceConfidence: 0.4,
      minTrackingConfidence: 0.4,
    });
    onProgress?.('Memuat model tangan…');
    this.gesture = await GestureRecognizer.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: base + 'models/gesture_recognizer.task', delegate: this.opts.delegate },
      runningMode: 'IMAGE',
      numHands: 1,
    });
  }

  async listCameras(): Promise<MediaDeviceInfo[]> {
    const all = await navigator.mediaDevices.enumerateDevices();
    return all.filter((d) => d.kind === 'videoinput');
  }

  async startCamera(deviceId?: string): Promise<void> {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 },
        ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }),
      },
      audio: false,
    });
    this.video.srcObject = this.stream;
    await this.video.play();
    this.box = null;
    this.misses = 0;
    this.debug.frame = { w: this.video.videoWidth, h: this.video.videoHeight };
  }

  stop(): void {
    this.running = false;
    this.stream?.getTracks().forEach((t) => t.stop());
  }

  /** Mulai loop deteksi; onSample dipanggil sekali per frame video. */
  run(onSample: (s: FaceSample) => void): void {
    if (this.running) return;
    this.running = true;
    let lastT = performance.now();
    const loop = async () => {
      while (this.running) {
        await this.nextFrame();
        if (!this.running) break;
        const t0 = performance.now();
        let sample: FaceSample;
        try {
          sample = this.process(t0);
        } catch (e) {
          console.error(e);
          sample = this.empty(t0);
        }
        const t1 = performance.now();
        this.debug.detectMs += (t1 - t0 - this.debug.detectMs) * 0.1;
        this.debug.fps += (1000 / Math.max(1, t1 - lastT) - this.debug.fps) * 0.1;
        lastT = t1;
        onSample(sample);
      }
    };
    void loop();
  }

  private nextFrame(): Promise<void> {
    return new Promise((res) => {
      const v = this.video as HTMLVideoElement & {
        requestVideoFrameCallback?: (cb: () => void) => number;
      };
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => res());
      else requestAnimationFrame(() => res());
    });
  }

  private empty(t: number): FaceSample {
    this.debug.hasFace = false;
    this.debug.head = null;
    return { t, found: false, nx: 0, ny: 0, fw: 0, pitch: 0, yaw: 0, browUp: 0, thumbUp: this.thumbActive(t) };
  }

  private thumbActive(t: number): boolean {
    return this.handsEnabled && t < this.thumbUntil;
  }

  private scanRect(W: number, H: number): Rect {
    const side = Math.round(Math.min(W, H) * 0.58);
    const nx = Math.max(1, Math.ceil((W - side) / (side * 0.6)) + 1);
    const ny: number = 2;
    const total = nx * ny;
    const i = this.tile++ % total;
    this.debug.scanTile = i;
    const cx = i % nx;
    const cy = Math.floor(i / nx);
    return {
      x: Math.round(nx === 1 ? 0 : (cx * (W - side)) / (nx - 1)),
      y: Math.round(ny === 1 ? 0 : cy * (H - side)),
      w: side, h: side,
    };
  }

  private trackRect(W: number, H: number): Rect {
    const b = this.box!;
    const grow = 1 + Math.min(this.misses, 6) * 0.25;
    const side = Math.round(Math.min(Math.min(W, H), Math.max(160, Math.max(b.w, b.h) * 2.6 * grow)));
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    return {
      x: Math.round(Math.min(Math.max(cx - side / 2, 0), W - side)),
      y: Math.round(Math.min(Math.max(cy - side / 2, 0), H - side)),
      w: side, h: side,
    };
  }

  private drawCrop(r: Rect, outSide: number): HTMLCanvasElement {
    const s = Math.min(outSide, r.w);
    if (this.canvas.width !== s) {
      this.canvas.width = s;
      this.canvas.height = s;
    }
    this.ctx.drawImage(this.video, r.x, r.y, r.w, r.h, 0, 0, s, s);
    return this.canvas;
  }

  private process(t: number): FaceSample {
    const W = this.video.videoWidth;
    const H = this.video.videoHeight;
    if (!W || !H) return this.empty(t);
    this.debug.frame = { w: W, h: H };

    const tracking = this.box !== null;
    const rect = tracking ? this.trackRect(W, H) : this.scanRect(W, H);
    this.debug.mode = tracking ? 'track' : 'scan';
    this.debug.cropRect = rect;

    const res = this.face.detect(this.drawCrop(rect, 480));
    const faces = res.faceLandmarks;
    if (!faces || faces.length === 0) {
      this.misses++;
      if (this.misses > 8) this.box = null;
      return this.empty(t);
    }

    // pilih wajah terbesar (pemain terdekat)
    let best = 0;
    let bestW = -1;
    const px = (lm: { x: number; y: number }) => ({ x: rect.x + lm.x * rect.w, y: rect.y + lm.y * rect.h });
    faces.forEach((f, i) => {
      const w = Math.hypot(px(f[CHEEK_R]).x - px(f[CHEEK_L]).x, px(f[CHEEK_R]).y - px(f[CHEEK_L]).y);
      if (w > bestW) { bestW = w; best = i; }
    });
    const lm = faces[best];
    const nose = px(lm[NOSE]);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of lm) {
      const q = px(p);
      if (q.x < minX) minX = q.x;
      if (q.y < minY) minY = q.y;
      if (q.x > maxX) maxX = q.x;
      if (q.y > maxY) maxY = q.y;
    }
    this.box = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    this.misses = 0;

    let pitch = 0;
    let yaw = 0;
    const m = res.facialTransformationMatrixes?.[best]?.data;
    if (m && m.length >= 16) {
      // kolom-mayor: R[baris][kolom] = m[kolom*4 + baris]
      const r = (row: number, col: number) => m[col * 4 + row];
      pitch = (Math.atan2(r(2, 1), r(2, 2)) * 180) / Math.PI;
      yaw = (Math.asin(Math.max(-1, Math.min(1, -r(2, 0)))) * 180) / Math.PI;
    }
    const bs = res.faceBlendshapes?.[best]?.categories;
    const browUp = bs?.find((c) => c.categoryName === 'browInnerUp')?.score ?? 0;

    const top = px(lm[FOREHEAD]);
    const chin = px(lm[CHIN]);
    const fh = Math.hypot(top.x - chin.x, top.y - chin.y) || 1;
    this.debug.head = { topX: top.x, topY: top.y, upX: (top.x - chin.x) / fh, upY: (top.y - chin.y) / fh, faceW: bestW, faceH: fh };

    const thumb = this.readHands(t, this.box);

    this.debug.hasFace = true;
    this.debug.faceWpx = bestW;
    this.debug.noseX = nose.x;
    this.debug.noseY = nose.y;
    this.debug.pitch = pitch;
    this.debug.yaw = yaw;
    this.debug.browUp = browUp;
    this.debug.thumb = thumb;

    return { t, found: true, nx: W - nose.x, ny: nose.y, fw: bestW, pitch, yaw, browUp, thumbUp: thumb };
  }

  private readHands(t: number, face: Rect | null): boolean {
    if (!this.handsEnabled) {
      this.debug.handRect = null;
      return false;
    }
    if (t - this.lastHandAt >= 90) {
      this.lastHandAt = t;
      const W = this.video.videoWidth;
      const H = this.video.videoHeight;
      let r: Rect;
      if (face) {
        // area dada/tangan di depan pemain: ±4 lebar wajah, sedikit di bawah wajah
        const side = Math.round(Math.min(Math.min(W, H), Math.max(240, face.w * 8)));
        const cx = face.x + face.w / 2;
        const cy = face.y + face.h / 2 + face.w * 1.5;
        r = {
          x: Math.round(Math.min(Math.max(cx - side / 2, 0), W - side)),
          y: Math.round(Math.min(Math.max(cy - side / 2, 0), H - side)),
          w: side, h: side,
        };
      } else {
        r = { x: 0, y: 0, w: W, h: H };
      }
      this.debug.handRect = r;
      const rs = r.w === r.h ? 480 : 640;
      this.canvas.width = r.w === r.h ? Math.min(rs, r.w) : 640;
      this.canvas.height = r.w === r.h ? Math.min(rs, r.w) : Math.round((640 * r.h) / r.w);
      this.ctx.drawImage(this.video, r.x, r.y, r.w, r.h, 0, 0, this.canvas.width, this.canvas.height);
      const out = this.gesture.recognize(this.canvas);
      const top = out.gestures?.[0]?.[0];
      if (top && top.categoryName === 'Thumb_Up' && top.score >= 0.5) this.thumbUntil = t + 220;
    }
    return t < this.thumbUntil;
  }
}
