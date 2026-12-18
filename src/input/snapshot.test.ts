import { describe, expect, it } from 'vitest';
import { crownInSnapshot, snapshotRect } from './snapshot';
import { defaultCrownCfg } from './crown';
import type { HeadPose } from './face-tracker';

const head = (o: Partial<HeadPose> = {}): HeadPose => ({ topX: 640, topY: 250, upX: 0, upY: -1, faceW: 120, faceH: 160, ...o });

describe('snapshotRect', () => {
  it('persegi di dalam frame, berpusat di wajah dan sedikit ke atas', () => {
    const r = snapshotRect(head(), 1280, 720);
    expect(r.side).toBe(Math.round(160 * 1.9));
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.side).toBeLessThanOrEqual(1280);
    expect(r.y + r.side).toBeLessThanOrEqual(720);
    const cx = r.x + r.side / 2, cy = r.y + r.side / 2;
    expect(cx).toBeCloseTo(640, -1);
    // pusat wajah ada di topY + 0,5*faceH = 330; potret digeser ke atas dari situ
    expect(cy).toBeLessThan(330);
    expect(cy).toBeGreaterThan(250 - 40);
  });
  it('wajah di tepi frame: potret digeser agar tidak keluar frame', () => {
    const r = snapshotRect(head({ topX: 20, topY: 10 }), 1280, 720);
    expect(r.x).toBe(0); expect(r.y).toBe(0);
    const r2 = snapshotRect(head({ topX: 1270, topY: 700 }), 1280, 720);
    expect(r2.x + r2.side).toBe(1280); expect(r2.y + r2.side).toBe(720);
  });
  it('wajah sangat kecil: ukuran potret tidak kurang dari 64 px; sangat besar: tidak melebihi frame', () => {
    expect(snapshotRect(head({ faceW: 10, faceH: 12 }), 1280, 720).side).toBe(64);
    expect(snapshotRect(head({ faceW: 900, faceH: 1000 }), 1280, 720).side).toBe(720);
  });
});

describe('crownInSnapshot', () => {
  it('mahkota berada di bagian atas tengah potret untuk kepala tegak', () => {
    const h = head();
    const r = snapshotRect(h, 1280, 720);
    const m = crownInSnapshot(h, r, 1280, 192, defaultCrownCfg);
    expect(m.x).toBeGreaterThan(192 * 0.35);
    expect(m.x).toBeLessThan(192 * 0.65);
    expect(m.y).toBeGreaterThan(0);
    expect(m.y).toBeLessThan(192 * 0.5);
    expect(m.w).toBeCloseTo((h.faceW * defaultCrownCfg.scale * 192) / r.side);
    expect(m.angle).toBeCloseTo(0);
  });
});
