import type { HeadPose } from './face-tracker';

export interface CrownCfg {
  /** lebar mahkota relatif lebar wajah (pipi ke pipi) */
  scale: number;
  /** jarak titik pasang di atas ubun-ubun, satuan tinggi wajah (area rambut) */
  lift: number;
  /** geser horizontal, satuan lebar wajah (+ = ke kanan layar tercermin) */
  xOff: number;
}

export const defaultCrownCfg: CrownCfg = { scale: 1.2, lift: 0.07, xOff: 0 };

export interface Placement {
  /** titik pasang (tengah pita bawah mahkota) pada koordinat frame yang SUDAH dicerminkan */
  x: number;
  y: number;
  /** lebar mahkota (px frame) */
  w: number;
  /** rotasi searah jarum jam (radian) */
  angle: number;
}

/** Hitung posisi, ukuran, dan kemiringan mahkota dari pose kepala. Frame dicerminkan seperti pratinjau. */
export function crownPlacement(h: HeadPose, frameW: number, cfg: CrownCfg = defaultCrownCfg): Placement {
  const lift = cfg.lift * h.faceH;
  const ax = h.topX + h.upX * lift + (-h.upY) * cfg.xOff * h.faceW;
  const ay = h.topY + h.upY * lift + h.upX * cfg.xOff * h.faceW;
  // cermin horizontal: vektor atas ikut tercermin
  const upXm = -h.upX;
  return {
    x: frameW - ax,
    y: ay,
    w: h.faceW * cfg.scale,
    angle: Math.atan2(upXm, -h.upY),
  };
}

/** Penghalus eksponensial untuk posisi, ukuran, dan sudut (sudut lewat jalur terpendek). */
export class PlacementSmoother {
  private cur: Placement | null = null;
  constructor(private alpha = 0.5) {}

  reset(): void { this.cur = null; }

  update(p: Placement): Placement {
    if (!this.cur) { this.cur = { ...p }; return this.cur; }
    const c = this.cur;
    let da = p.angle - c.angle;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    c.x += (p.x - c.x) * this.alpha;
    c.y += (p.y - c.y) * this.alpha;
    c.w += (p.w - c.w) * this.alpha;
    c.angle += da * this.alpha;
    return c;
  }
}
