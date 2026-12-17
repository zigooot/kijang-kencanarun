import { describe, expect, it } from 'vitest';
import { InputMapper } from './mapper';
import type { FaceSample, MapperEvent } from './types';

const FW = 100;
function sample(t: number, o: Partial<FaceSample> = {}): FaceSample {
  return { t, found: true, nx: 640, ny: 300, fw: FW, pitch: 0, yaw: 0, browUp: 0, thumbUp: false, ...o };
}

/** jalankan urutan sampel (30 fps) dan kumpulkan semua event */
function run(m: InputMapper, from: number, ms: number, f: (t: number) => Partial<FaceSample>): [MapperEvent[], number] {
  const ev: MapperEvent[] = [];
  let t = from;
  const end = from + ms;
  while (t < end) {
    ev.push(...m.update(sample(t, f(t))));
    t += 33;
  }
  return [ev, t];
}

function startedMapper(): [InputMapper, number] {
  const m = new InputMapper();
  let [, t] = run(m, 0, 500, () => ({}));
  // jempol ditahan 600 ms -> start -> kalibrasi
  const [e1, t1] = run(m, t, 700, () => ({ thumbUp: true }));
  expect(e1.some((e) => e.type === 'start')).toBe(true);
  const [e2, t2] = run(m, t1, 1500, () => ({}));
  expect(e2.some((e) => e.type === 'calibrated')).toBe(true);
  expect(m.mode).toBe('playing');
  return [m, t2 + 700]; // lewati cooldown lompat awal
}

describe('InputMapper — mulai', () => {
  it('jempol ditahan >= 500 ms memulai, dan hanya sekali', () => {
    const m = new InputMapper();
    const [e] = run(m, 0, 2000, () => ({ thumbUp: true }));
    expect(e.filter((x) => x.type === 'start')).toHaveLength(1);
  });

  it('jempol sekilas (< 500 ms) tidak memulai', () => {
    const m = new InputMapper();
    const [e] = run(m, 0, 300, () => ({ thumbUp: true }));
    expect(e.some((x) => x.type === 'start')).toBe(false);
  });

  it('angguk (simpangan pitch lalu kembali cepat) memulai, arah apa pun', () => {
    for (const sign of [1, -1]) {
      const m = new InputMapper();
      let [, t] = run(m, 0, 600, () => ({}));
      const [e1, t1] = run(m, t, 300, () => ({ pitch: sign * 14 }));
      const [e2] = run(m, t1, 300, () => ({ pitch: 0 }));
      expect([...e1, ...e2].some((x) => x.type === 'start' && x.via === 'nod')).toBe(true);
    }
  });

  it('menunduk lama (> 1,1 s) bukan angguk', () => {
    const m = new InputMapper();
    let [, t] = run(m, 0, 600, () => ({}));
    const [e1, t1] = run(m, t, 1800, () => ({ pitch: 14 }));
    const [e2] = run(m, t1, 400, () => ({ pitch: 0 }));
    expect([...e1, ...e2].some((x) => x.type === 'start')).toBe(false);
  });

  it('gerak kecil (< 9°) bukan angguk', () => {
    const m = new InputMapper();
    const [e] = run(m, 0, 2000, (t) => ({ pitch: 5 * Math.sin(t / 150) }));
    expect(e.some((x) => x.type === 'start')).toBe(false);
  });
});

describe('InputMapper — bermain', () => {
  it('geser kanan melewati ambang pindah lane, kembali ke tengah dengan histeresis', () => {
    const [m, t0] = startedMapper();
    const [e1, t1] = run(m, t0, 400, () => ({ nx: 640 + 45 })); // 0,45 lebar wajah
    expect(e1.some((x) => x.type === 'lane' && x.lane === 1)).toBe(true);
    expect(m.lane).toBe(1);
    // di antara laneExit (0,18) dan laneEnter (0,30): tetap di lane kanan
    const [, t2] = run(m, t1, 400, () => ({ nx: 640 + 24 }));
    expect(m.lane).toBe(1);
    run(m, t2, 400, () => ({ nx: 640 + 5 }));
    expect(m.lane).toBe(0);
  });

  it('geser kiri', () => {
    const [m, t0] = startedMapper();
    run(m, t0, 400, () => ({ nx: 640 - 45 }));
    expect(m.lane).toBe(-1);
  });

  it('getaran kecil di tengah tidak pindah lane', () => {
    const [m, t0] = startedMapper();
    const [e] = run(m, t0, 3000, (t) => ({ nx: 640 + 8 * Math.sin(t / 90) }));
    expect(e.some((x) => x.type === 'lane')).toBe(false);
  });

  it('kepala naik cepat memicu lompat, dengan cooldown', () => {
    const [m, t0] = startedMapper();
    // naik 25 px (0,25 lebar wajah) dalam ±130 ms
    const [e1, t1] = run(m, t0, 600, (t) => ({ ny: 300 - Math.min(25, ((t - t0) / 130) * 25) }));
    expect(e1.filter((x) => x.type === 'jump').length).toBeGreaterThanOrEqual(1);
    const first = e1.filter((x) => x.type === 'jump').length;
    expect(first).toBe(1);
    // turun lagi pelan, lalu naik cepat sebelum cooldown selesai -> tidak lompat ganda
    const [e2] = run(m, t1, 100, () => ({ ny: 300 }));
    expect(e2.filter((x) => x.type === 'jump').length).toBe(0);
  });

  it('kepala naik pelan (drift) tidak memicu lompat', () => {
    const [m, t0] = startedMapper();
    const [e] = run(m, t0, 3000, (t) => ({ ny: 300 - ((t - t0) / 3000) * 25 }));
    expect(e.some((x) => x.type === 'jump')).toBe(false);
  });

  it('alis diangkat memicu lompat satu kali per angkatan', () => {
    const [m, t0] = startedMapper();
    const [e] = run(m, t0, 1500, (t) => ({ browUp: t - t0 > 300 ? 0.8 : 0 }));
    expect(e.filter((x) => x.type === 'jump' && x.via === 'brow')).toHaveLength(1);
  });

  it('menunduk/mengangguk saat bermain tidak memulai ulang', () => {
    const [m, t0] = startedMapper();
    const [e1, t1] = run(m, t0, 300, () => ({ pitch: 15 }));
    const [e2] = run(m, t1, 300, () => ({ pitch: 0 }));
    expect([...e1, ...e2].some((x) => x.type === 'start')).toBe(false);
  });
});

describe('InputMapper — wajah hilang', () => {
  it('pause setelah 1 s, lanjut saat wajah kembali, kembali ke menu setelah 8 s', () => {
    const [m, t0] = startedMapper();
    const lost = (t: number) => m.update({ ...sample(t), found: false });
    let t = t0;
    const ev: MapperEvent[] = [];
    for (; t < t0 + 1200; t += 33) ev.push(...lost(t));
    expect(m.mode).toBe('paused');
    expect(ev.some((x) => x.type === 'paused')).toBe(true);
    const back = m.update(sample(t));
    expect(back.some((x) => x.type === 'resumed')).toBe(true);
    expect(m.mode).toBe('playing');
    const ev2: MapperEvent[] = [];
    const t2 = t + 33;
    for (let u = t2; u < t2 + 9500; u += 33) ev2.push(...lost(u));
    expect(ev2.some((x) => x.type === 'abandoned')).toBe(true);
    expect(m.mode).toBe('menu');
  });

  it('tidak ada event saat belum pernah melihat wajah', () => {
    const m = new InputMapper();
    const ev: MapperEvent[] = [];
    for (let t = 0; t < 12000; t += 33) ev.push(...m.update({ ...sample(t), found: false }));
    expect(ev).toHaveLength(0);
  });
});
