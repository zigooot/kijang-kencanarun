import type { HeadPose } from './face-tracker';
import { crownPlacement, type CrownCfg } from './crown';

export interface Rect { x: number; y: number; side: number }

/**
 * Area potret persegi di frame kamera (belum dicerminkan), berpusat di wajah dan sedikit ke atas
 * supaya mahkota ikut masuk. Selalu berada di dalam frame.
 */
export function snapshotRect(h: HeadPose, frameW: number, frameH: number): Rect {
  const k = h.faceH * (0.12 - 0.5);                      // pusat wajah, digeser 12% tinggi wajah ke atas
  const cx = h.topX + h.upX * k;
  const cy = h.topY + h.upY * k;
  const side = Math.round(Math.min(Math.max(Math.max(h.faceW, h.faceH) * 1.9, 64), Math.min(frameW, frameH)));
  const x = Math.round(Math.min(Math.max(cx - side / 2, 0), frameW - side));
  const y = Math.round(Math.min(Math.max(cy - side / 2, 0), frameH - side));
  return { x, y, side };
}

/** Pemetaan mahkota dari koordinat frame (tercermin) ke potret berukuran `size`. */
export function crownInSnapshot(h: HeadPose, r: Rect, frameW: number, size: number, cfg: CrownCfg) {
  const p = crownPlacement(h, frameW, cfg);
  const left = frameW - (r.x + r.side);                  // tepi kiri potret pada frame tercermin
  const k = size / r.side;
  return { x: (p.x - left) * k, y: (p.y - r.y) * k, w: p.w * k, angle: p.angle };
}

export interface CrownSource { img: HTMLImageElement | null; anchorX: number; anchorY: number; cfg: CrownCfg }

/** Mengambil potret wajah pemain dari webcam (dicerminkan, bermahkota) sebagai data URL JPEG kecil. */
export class SnapshotCamera {
  private canvas = document.createElement('canvas');

  constructor(private video: HTMLVideoElement, private getHead: () => HeadPose | null, private crown: () => CrownSource, readonly size = 192) {
    this.canvas.width = size;
    this.canvas.height = size;
  }

  /** null bila wajah tidak terlihat atau kamera belum siap */
  capture(): string | null {
    const h = this.getHead();
    const v = this.video;
    if (!h || !v.videoWidth) return null;
    const W = v.videoWidth, H = v.videoHeight, S = this.size;
    const r = snapshotRect(h, W, H);
    const g = this.canvas.getContext('2d')!;
    g.clearRect(0, 0, S, S);
    g.save();
    g.translate(S, 0); g.scale(-1, 1);
    g.drawImage(v, r.x, r.y, r.side, r.side, 0, 0, S, S);
    g.restore();
    const c = this.crown();
    if (c.img) {
      const m = crownInSnapshot(h, r, W, S, c.cfg);
      const ch = m.w * (c.img.height / c.img.width);
      g.save();
      g.translate(m.x, m.y); g.rotate(m.angle);
      g.drawImage(c.img, -m.w * c.anchorX, -ch * c.anchorY, m.w, ch);
      g.restore();
    }
    return this.canvas.toDataURL('image/jpeg', 0.82);
  }
}
