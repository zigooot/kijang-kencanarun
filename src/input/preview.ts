import type { FaceTracker } from './face-tracker';
import { PlacementSmoother, crownPlacement, defaultCrownCfg, type CrownCfg } from './crown';

interface Extra {
  crown: { file: string; w: number; h: number; anchorX: number; anchorY: number };
  frame: { file: string; mask: string; w: number; h: number; opening: { x0: number; y0: number; x1: number; y1: number } };
}

/** Ukuran kanvas pratinjau: bingkai awan 720x405 + ruang di atas supaya mahkota tidak terpotong. */
export const PREVIEW_W = 720;
export const PREVIEW_H = 495;
const FRAME_Y = 90;
const FRAME_H = 405;

function img(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Gagal memuat ' + src)); i.src = src; });
}

export interface PreviewOptions {
  /** garis zona lane di sekitar titik netral (px frame kamera, belum dicerminkan) */
  zone?: { x: number; half: number } | null;
  noseDot?: boolean;
  /** tampilkan mahkota */
  crown?: boolean;
}

/**
 * Pratinjau webcam: video di dalam bingkai awan (area wajah), mahkota emas mengikuti kepala sebagai filter wajah.
 * Mahkota dipasang di area rambut (di atas ubun-ubun), ikut miring dan ukuran wajah.
 */
export class FacePreview {
  private g: CanvasRenderingContext2D;
  private frame!: HTMLImageElement;
  private mask!: HTMLImageElement;
  private crown!: HTMLImageElement;
  private meta!: Extra;
  private smoother = new PlacementSmoother(0.55);
  private alpha = 0;
  cfg: CrownCfg;

  constructor(canvas: HTMLCanvasElement, private base: string) {
    canvas.width = PREVIEW_W;
    canvas.height = PREVIEW_H;
    this.g = canvas.getContext('2d')!;
    this.cfg = { ...defaultCrownCfg };
    try {
      Object.assign(this.cfg, JSON.parse(localStorage.getItem('kk-crown') ?? '{}'));
    } catch { /* pakai bawaan */ }
    const q = new URLSearchParams(location.search);
    for (const k of ['scale', 'lift', 'xOff'] as const) {
      const v = q.get('crown' + k[0].toUpperCase() + k.slice(1));
      if (v !== null && Number.isFinite(Number(v))) this.cfg[k] = Number(v);
    }
  }

  /** gambar mahkota untuk potret pemain (null sebelum dimuat) */
  crownSource(): { img: HTMLImageElement | null; anchorX: number; anchorY: number; cfg: CrownCfg } {
    const c = this.meta?.crown;
    return { img: this.crown ?? null, anchorX: c?.anchorX ?? 0.5, anchorY: c?.anchorY ?? 0.8, cfg: this.cfg };
  }

  async load(): Promise<void> {
    this.meta = (await (await fetch(this.base + 'assets/ui/extra.json')).json()) as Extra;
    [this.frame, this.mask, this.crown] = await Promise.all([
      img(this.base + 'assets/' + this.meta.frame.file),
      img(this.base + 'assets/' + this.meta.frame.mask),
      img(this.base + 'assets/' + this.meta.crown.file),
    ]);
  }

  draw(tracker: FaceTracker, opt: PreviewOptions = {}): void {
    const v = tracker.video;
    if (!this.frame || !v.videoWidth) return;
    const g = this.g;
    const d = tracker.debug;
    const o = this.meta.frame.opening;
    const fx = 0, fy = FRAME_Y, fw = PREVIEW_W, fh = FRAME_H;
    const ox = fx + o.x0 * fw, oy = fy + o.y0 * fh, ow = (o.x1 - o.x0) * fw, oh = (o.y1 - o.y0) * fh;
    const ocx = ox + ow / 2, ocy = oy + oh / 2;
    const vw = v.videoWidth, vh = v.videoHeight;
    const sc = Math.max(ow / vw, oh / vh);                 // cover: isi penuh bukaan

    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, PREVIEW_W, PREVIEW_H);
    // video tercermin, dipotong oleh bentuk bukaan bingkai
    g.save();
    g.translate(ocx, ocy); g.scale(-sc, sc);
    g.drawImage(v, -vw / 2, -vh / 2, vw, vh);
    g.restore();
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(this.mask, fx, fy, fw, fh);
    g.globalCompositeOperation = 'source-over';

    // koordinat frame (belum dicerminkan) -> kanvas pratinjau
    const toX = (x: number) => ocx + ((vw - x) - vw / 2) * sc;
    const toY = (y: number) => ocy + (y - vh / 2) * sc;

    if (opt.zone) {
      const x0 = toX(opt.zone.x - opt.zone.half), x1 = toX(opt.zone.x + opt.zone.half);
      g.fillStyle = '#ffda0030';
      g.fillRect(Math.min(x0, x1), oy, Math.abs(x1 - x0), oh);
      g.strokeStyle = '#ffda00'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x0, oy); g.lineTo(x0, oy + oh); g.moveTo(x1, oy); g.lineTo(x1, oy + oh); g.stroke();
    }
    if (opt.noseDot && d.hasFace) {
      g.fillStyle = '#7dff7d'; g.strokeStyle = '#21120f'; g.lineWidth = 3;
      g.beginPath(); g.arc(toX(d.noseX), toY(d.noseY), 9, 0, Math.PI * 2); g.fill(); g.stroke();
    }

    g.drawImage(this.frame, fx, fy, fw, fh);

    // filter mahkota
    const want = (opt.crown ?? true) && d.hasFace && d.head;
    this.alpha += ((want ? 1 : 0) - this.alpha) * 0.25;
    if (want && d.head) {
      const p = this.smoother.update(crownPlacement(d.head, vw, this.cfg));
      this.drawCrown(g, toX(vw - p.x), toY(p.y), p.w * sc, p.angle);
    } else if (this.alpha < 0.02) {
      this.smoother.reset();
    } else if (this.alpha > 0.02) {
      /* memudar saat wajah hilang: pakai posisi terakhir */
      const last = this.last;
      if (last) this.drawCrown(g, last.x, last.y, last.w, last.a);
    }
  }

  private last: { x: number; y: number; w: number; a: number } | null = null;

  private drawCrown(g: CanvasRenderingContext2D, x: number, y: number, w: number, angle: number): void {
    const c = this.meta.crown;
    const h = w * (c.h / c.w);
    this.last = { x, y, w, a: angle };
    g.save();
    g.globalAlpha = Math.max(0, Math.min(1, this.alpha));
    g.translate(x, y);
    g.rotate(angle);
    g.drawImage(this.crown, -w * c.anchorX, -h * c.anchorY, w, h);
    g.restore();
  }
}
