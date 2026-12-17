import { describe, expect, it } from 'vitest';
import { PlacementSmoother, crownPlacement, defaultCrownCfg } from './crown';
import type { HeadPose } from './face-tracker';

const head = (o: Partial<HeadPose> = {}): HeadPose => ({ topX: 700, topY: 300, upX: 0, upY: -1, faceW: 200, faceH: 260, ...o });

describe('crownPlacement', () => {
  it('kepala tegak: di atas ubun-ubun, lebar mengikuti wajah, tanpa rotasi, x dicerminkan', () => {
    const p = crownPlacement(head(), 1280);
    expect(p.x).toBeCloseTo(1280 - 700);
    expect(p.y).toBeCloseTo(300 - defaultCrownCfg.lift * 260);
    expect(p.y).toBeLessThan(300);                     // di atas dahi, area rambut
    expect(p.w).toBeCloseTo(200 * defaultCrownCfg.scale);
    expect(p.angle).toBeCloseTo(0);
  });
  it('wajah lebih dekat (lebih besar) -> mahkota lebih lebar', () => {
    expect(crownPlacement(head({ faceW: 300, faceH: 390 }), 1280).w).toBeGreaterThan(crownPlacement(head(), 1280).w);
  });
  it('kepala miring ke kanan pemain (puncak bergeser ke kanan frame) -> rotasi searah jarum jam di pratinjau tercermin?', () => {
    // up vector ke kanan frame (+x) berarti di pratinjau tercermin puncak ke kiri -> sudut negatif
    const p = crownPlacement(head({ upX: 0.3, upY: -Math.sqrt(1 - 0.09) }), 1280);
    expect(p.angle).toBeLessThan(0);
    const q = crownPlacement(head({ upX: -0.3, upY: -Math.sqrt(1 - 0.09) }), 1280);
    expect(q.angle).toBeGreaterThan(0);
    expect(q.angle).toBeCloseTo(-p.angle);
  });
  it('titik pasang ikut arah atas kepala saat miring', () => {
    const tilted = crownPlacement(head({ upX: 0.5, upY: -Math.sqrt(0.75) }), 1280);
    const upright = crownPlacement(head(), 1280);
    expect(tilted.x).toBeLessThan(upright.x);          // puncak ke kanan frame = kiri di cermin
  });
  it('cfg: lift dan scale dapat diatur', () => {
    const p = crownPlacement(head(), 1280, { scale: 1, lift: 0.2, xOff: 0 });
    expect(p.w).toBeCloseTo(200);
    expect(p.y).toBeCloseTo(300 - 0.2 * 260);
  });
});

describe('PlacementSmoother', () => {
  it('sampel pertama langsung dipakai, berikutnya menyusul bertahap', () => {
    const s = new PlacementSmoother(0.5);
    s.update({ x: 0, y: 0, w: 100, angle: 0 });
    const p = s.update({ x: 100, y: 0, w: 100, angle: 0 });
    expect(p.x).toBeCloseTo(50);
  });
  it('sudut lewat jalur terpendek (tidak berputar 360°)', () => {
    const s = new PlacementSmoother(1);
    s.update({ x: 0, y: 0, w: 1, angle: 3.0 });
    const p = s.update({ x: 0, y: 0, w: 1, angle: -3.0 });
    expect(Math.abs(p.angle - (-3.0)) % (2 * Math.PI)).toBeLessThan(0.01 + 0);
  });
});
