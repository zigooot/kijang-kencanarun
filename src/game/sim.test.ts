import { describe, expect, it } from 'vitest';
import { Sim, SMAX, JUMP_DUR, STUMBLE_DUR, MAX_LIVES, INVULN_DUR, LEVEL_DIST, BOOST_DUR, type Entity } from './sim';

const seeded = (seed = 1) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function run(sim: Sim, secs: number, dt = 1 / 60) { const ev: string[] = []; for (let t = 0; t < secs; t += dt) ev.push(...sim.step(dt)); return ev; }
function ent(partial: Partial<Entity>): Entity {
  return { id: 99, kind: 'low', lane: 0, s: 5, air: false, sprite: 'x', laneFrom: 0, laneTo: 0, ...partial };
}
function started(): Sim { const s = new Sim(seeded()); s.reset(); s.start(); return s; }

describe('Sim — gerak', () => {
  it('belum start: tidak bergerak; reset mengembalikan semuanya', () => {
    const s = new Sim(seeded()); s.reset();
    run(s, 1);
    expect(s.dist).toBe(0);
    s.start(); run(s, 1); expect(s.dist).toBeGreaterThan(10);
    s.reset(); expect(s).toMatchObject({ dist: 0, flowers: 0, bonus: 0, state: 'ready', lane: 0, lives: MAX_LIVES });
    expect(s.entities).toHaveLength(0);
  });
  it('pindah lane dibatasi -1..1 dan lane visual menyusul', () => {
    const s = started();
    expect(s.moveLane(-1)).toEqual(['lane']);
    expect(s.moveLane(-1)).toEqual([]);
    run(s, 0.5);
    expect(s.laneF).toBeLessThan(-0.95);
    s.moveLane(1); s.moveLane(1);
    expect(s.lane).toBe(1);
  });
  it('lompat: satu kali di udara, mendarat setelah durasi, tanpa lompat ganda', () => {
    const s = started();
    expect(s.jump()).toEqual(['jump']);
    expect(s.jump()).toEqual([]);
    run(s, JUMP_DUR / 2);
    expect(s.height).toBeGreaterThan(0.9);
    const ev = run(s, JUMP_DUR);
    expect(ev).toContain('land');
    expect(s.height).toBe(0);
    expect(s.jump()).toEqual(['jump']);
  });
  it('kecepatan dasar naik tiap level dan dibatasi', () => {
    const s = started();
    expect(s.level).toBe(1);
    expect(s.baseSpeed).toBe(15);
    s.dist = LEVEL_DIST * 3 + 1;
    expect(s.level).toBe(4);
    expect(s.baseSpeed).toBeCloseTo(15 + 3 * 2.4);
    s.dist = LEVEL_DIST * 40;
    expect(s.baseSpeed).toBe(38);
  });
  it('kecepatan menyusul target setelah naik level (tanpa lonjakan mendadak)', () => {
    const s = started(); s.dist = LEVEL_DIST * 2 + 1; s.entities = [];
    const v0 = s.speed;
    s.step(0.1); s.entities = [];
    expect(s.speed).toBeGreaterThan(v0);
    expect(s.speed - v0).toBeLessThan(2);
    for (let i = 0; i < 600; i++) { s.step(1 / 60); s.entities = []; }
    expect(s.speed).toBeCloseTo(s.baseSpeed, 0);
  });
  it('event levelup muncul sekali saat melewati batas level', () => {
    const s = started(); s.dist = LEVEL_DIST - 0.05; s.entities = [];
    const ev: string[] = [];
    for (let i = 0; i < 30; i++) { ev.push(...s.step(1 / 60)); s.entities = []; }
    expect(ev.filter((e) => e === 'levelup')).toHaveLength(1);
  });
});

describe('Sim — tabrakan dan koleksi', () => {
  it('rintangan rendah: kena bila di tanah, lolos bila melompat', () => {
    const a = started(); a.entities = [ent({ kind: 'low', s: 0.3 })];
    expect(a.step(0.016)).toContain('hit');
    const b = started(); b.jump(); run(b, JUMP_DUR / 2 - 0.2); b.entities = [ent({ kind: 'low', s: 0.2 })];
    expect(b.step(0.016)).not.toContain('hit');
  });
  it('penghadang karakter: lompat tidak menolong', () => {
    const s = started(); s.jump(); run(s, JUMP_DUR / 2); s.entities = [ent({ kind: 'block', s: 0.2 })];
    expect(s.step(0.016)).toContain('hit');
  });
  it('lane berbeda tidak menabrak', () => {
    const s = started(); s.entities = [ent({ kind: 'block', lane: 1, s: 0.2 })];
    expect(s.step(0.016)).not.toContain('hit');
  });
  it('bunga diambil: +10 poin, bunga besar +40, hilang dari dunia', () => {
    const s = started(); s.entities = [ent({ kind: 'flower', s: 0.2 }), ent({ id: 100, kind: 'flowerBig', s: 0.25 })];
    const ev = s.step(0.001);
    expect(ev).toEqual(expect.arrayContaining(['flower', 'flowerBig']));
    expect(s.flowers).toBe(2);
    expect(s.bonus).toBe(50);
    expect(s.score).toBe(Math.floor(s.dist) + 50);
  });
  it('bunga di udara hanya bisa diambil saat melompat, bunga tanah tidak saat di puncak', () => {
    const a = started(); a.entities = [ent({ kind: 'flower', air: true, s: 0.2 })];
    expect(a.step(0.001)).not.toContain('flower');
    const b = started(); b.jump(); run(b, JUMP_DUR / 2); b.entities = [ent({ kind: 'flower', air: true, s: 0.2 })];
    expect(b.step(0.001)).toContain('flower');
    const c = started(); c.jump(); run(c, JUMP_DUR / 2); c.entities = [ent({ kind: 'flower', s: 0.2 })];
    expect(c.step(0.001)).not.toContain('flower');
  });
  it('2 nyawa: tabrakan pertama mengurangi nyawa dan memberi kebal, game tetap lanjut', () => {
    const s = started();
    expect(s.lives).toBe(MAX_LIVES);
    s.entities = [ent({ kind: 'block', s: 0.2 })];
    const ev = s.step(0.016);
    expect(ev).toEqual(expect.arrayContaining(['hit', 'life_lost']));
    expect(s.lives).toBe(1);
    expect(s.state).toBe('running');
    expect(s.invuln).toBeGreaterThan(INVULN_DUR - 0.1);
    expect(s.stagger).toBeGreaterThan(0);
  });
  it('selama kebal tidak kehilangan nyawa lagi; setelah kebal habis bisa kena lagi', () => {
    const s = started();
    s.entities = [ent({ kind: 'block', s: 0.2 })]; s.step(0.016);
    s.entities = [ent({ id: 101, kind: 'block', s: 0.2 })];
    expect(s.step(0.016)).not.toContain('hit');
    expect(s.lives).toBe(1);
    run(s, INVULN_DUR + 0.1); s.entities = [];
    s.entities = [ent({ id: 102, kind: 'block', s: 0.2 })];
    expect(s.step(0.016)).toContain('hit');
  });
  it('nyawa habis: hit tanpa life_lost, lalu over setelah tersandung; skor membeku', () => {
    const s = started(); s.lives = 1; s.entities = [ent({ kind: 'block', s: 0.2 })];
    const ev = [...s.step(0.016), ...run(s, STUMBLE_DUR + 0.2)];
    expect(ev.filter((e) => e === 'hit')).toHaveLength(1);
    expect(ev).not.toContain('life_lost');
    expect(ev.filter((e) => e === 'over')).toHaveLength(1);
    expect(s.state).toBe('over');
    const d = s.dist; run(s, 1); expect(s.dist).toBe(d);
    expect(s.moveLane(1)).toEqual([]);
  });
  it('setLane absolut dibatasi -1..1 dan hanya memicu event bila berubah', () => {
    const s = started();
    expect(s.setLane(1)).toEqual(['lane']);
    expect(s.setLane(1)).toEqual([]);
    expect(s.setLane(5)).toEqual([]);
    expect(s.lane).toBe(1);
    expect(s.setLane(-3)).toEqual(['lane']);
    expect(s.lane).toBe(-1);
  });
});

describe('Sim — pola rintangan', () => {
  it('awal selalu aman: hanya bunga dalam 80 unit pertama', () => {
    const s = started(); const seen = new Set<string>();
    while (s.dist < 78) { s.step(1 / 60); s.entities.forEach((e) => seen.add(e.kind)); }
    expect([...seen].every((k) => k.startsWith('flower'))).toBe(true);
  });
  it('tidak pernah menutup 3 lane dengan penghadang yang tak bisa dilompati (1000 seed)', () => {
    for (let seed = 1; seed <= 1000; seed++) {
      const s = new Sim(seeded(seed)); s.reset(); s.start(); s.dist = 200;
      (s as unknown as { nextSpawn: number }).nextSpawn = 200;
      s.step(0.001);
      const rows = new Map<number, Entity[]>();
      for (const e of s.entities) if (e.kind === 'block' || e.kind === 'mover' || e.kind === 'low') {
        const key = Math.round(e.s);
        rows.set(key, [...(rows.get(key) ?? []), e]);
      }
      for (const row of rows.values()) {
        const lanes = new Set(row.filter((e) => e.kind === 'block').map((e) => Math.round(e.lane)));
        expect(lanes.size).toBeLessThan(3);
        if (row.some((e) => e.kind === 'low' && row.filter((x) => x.kind === 'low').length === 3)) {
          expect(row.every((e) => e.kind === 'low')).toBe(true);   // barisan penuh hanya rintangan yang bisa dilompati
        }
      }
    }
  });
  it('rintangan muncul di SMAX dan dibersihkan setelah lewat', () => {
    const s = started(); s.dist = 100; (s as unknown as { nextSpawn: number }).nextSpawn = 100;
    s.step(0.001);
    expect(s.entities.length).toBeGreaterThan(0);
    expect(Math.max(...s.entities.map((e) => e.s))).toBeGreaterThan(SMAX - 15);
  });
});

describe('Sim — boost dan pengejar', () => {
  it('ambil boost: kecepatan naik, kebal menerjang rintangan, bunga bernilai ganda, lalu berakhir', () => {
    const s = started(); s.entities = [ent({ kind: 'boost', s: 0.2 })];
    expect(s.step(0.01)).toContain('boost');
    expect(s.boost).toBeGreaterThan(BOOST_DUR - 0.1);
    const ev = run(s, 2); s.entities = [];
    expect(s.speed).toBeGreaterThan(s.baseSpeed * 1.3);
    s.entities = [ent({ id: 5, kind: 'block', s: 0.2 })];
    const e2 = s.step(0.01);
    expect(e2).toContain('smash');
    expect(e2).not.toContain('hit');
    expect(s.lives).toBe(MAX_LIVES);
    expect(s.fx.length).toBe(1);
    s.entities = [ent({ id: 6, kind: 'flower', s: 0.2 })];
    const b0 = s.bonus; s.step(0.01);
    expect(s.bonus - b0).toBe(20);
    void ev;
    const end = run(s, BOOST_DUR);
    expect(end).toContain('boost_end');
    expect(s.boost).toBe(0);
    for (let i = 0; i < 600; i++) { s.step(1 / 60); s.entities = []; }
    expect(s.speed).toBeLessThanOrEqual(s.baseSpeed + 0.5);
  });
  it('boost tidak diambil saat di puncak lompat', () => {
    const s = started(); s.jump(); run(s, JUMP_DUR / 2); s.entities = [ent({ kind: 'boost', s: 0.2 })];
    expect(s.step(0.001)).not.toContain('boost');
  });
  it('boost muncul berkala di barisan bunga yang aman (bukan di balik rintangan)', () => {
    const s = started(); s.entities = [];
    let found = 0;
    for (let i = 0; i < 60 * 120 && found < 2; i++) {
      s.step(1 / 60);
      for (const e of s.entities) if (e.kind === 'boost' && e.s > 60) {
        found++;
        const sameLane = s.entities.filter((x) => Math.abs(x.lane - e.lane) < 0.1 && Math.abs(x.s - e.s) < 6);
        expect(sameLane.every((x) => x.kind === 'flower' || x.kind === 'flowerBig' || x.kind === 'boost')).toBe(true);
      }
      s.entities = s.entities.filter((e) => e.kind.startsWith('flower') || e.kind === 'boost' || e.s > 30);
      s.entities.forEach((e) => { if (e.kind !== 'boost' && e.s < 30) e.s = 100; });
      if (found) s.entities = s.entities.filter((e) => e.kind === 'boost' ? e.s < 60 : true);
    }
    expect(found).toBeGreaterThan(0);
  });
  it('pengejar: menyergap saat nyawa hilang lalu menjauh perlahan; menangkap saat game over', () => {
    const s = started();
    const base = s.chase;
    s.entities = [ent({ kind: 'block', s: 0.2 })]; s.step(0.016);
    expect(s.chase).toBeGreaterThan(0.8);
    for (let i = 0; i < 60 * 30; i++) { s.step(1 / 60); s.entities = []; }
    expect(s.chase).toBeLessThan(0.45);
    expect(s.chase).toBeGreaterThan(base);                      // nyawa tinggal satu: tetap lebih dekat dari awal
    s.entities = [ent({ id: 9, kind: 'block', s: 0.2 })]; s.invuln = 0;
    s.step(0.016); run(s, STUMBLE_DUR + 0.2);
    expect(s.state).toBe('over');
    expect(s.chase).toBeGreaterThan(0.95);
  });
  it('boost menjauhkan pengejar', () => {
    const s = started(); s.chase = 0.8; s.entities = [ent({ kind: 'boost', s: 0.2 })]; s.step(0.01);
    for (let i = 0; i < 60 * 4; i++) { s.step(1 / 60); s.entities = []; }
    expect(s.chase).toBeLessThan(0.1);
  });
});

describe('Sim — kesulitan per level', () => {
  /** rata-rata jumlah rintangan per pemanggilan spawn pada level tertentu */
  const obstaclesPerSpawn = (level: number, seed: number) => {
    const s = new Sim(seeded(seed)); s.reset(); s.start();
    s.dist = (level - 1) * LEVEL_DIST + 1;
    const priv = s as unknown as { spawn(): void; nextBoostAt: number };
    priv.nextBoostAt = 1e9;
    let n = 0;
    for (let i = 0; i < 300; i++) {
      s.entities = [];
      priv.spawn();
      n += s.entities.filter((e) => e.kind === 'low' || e.kind === 'block' || e.kind === 'mover').length;
    }
    return n / 300;
  };
  it('level tinggi menghasilkan lebih banyak rintangan per pola daripada level rendah', () => {
    let lo = 0, hi = 0;
    for (let seed = 1; seed <= 20; seed++) { lo += obstaclesPerSpawn(2, seed); hi += obstaclesPerSpawn(9, seed); }
    expect(hi).toBeGreaterThan(lo * 1.6);
  });
  it('level rendah: satu baris; level 3+: dua baris; level 7+: tiga baris', () => {
    const rowsAt = (lvl: number) => {
      let max = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const s = new Sim(seeded(seed)); s.reset(); s.start(); s.dist = (lvl - 1) * LEVEL_DIST + 1;
        (s as unknown as { nextSpawn: number }).nextSpawn = s.dist; (s as unknown as { nextBoostAt: number }).nextBoostAt = 1e9;
        s.step(0.0001);
        const rows = new Set(s.entities.filter((e) => e.kind === 'block' || e.kind === 'low').map((e) => Math.round((e.s - 2) / 4)));
        max = Math.max(max, rows.size);
      }
      return max;
    };
    expect(rowsAt(1)).toBeLessThanOrEqual(1);
    expect(rowsAt(4)).toBeGreaterThanOrEqual(2);
    expect(rowsAt(8)).toBeGreaterThanOrEqual(3);
  });
  it('setiap baris menyisakan jalur aman dan jalur aman baris berurutan berdekatan (500 seed, level 9)', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const s = new Sim(seeded(seed)); s.reset(); s.start(); s.dist = 8 * LEVEL_DIST + 1;
      (s as unknown as { nextSpawn: number }).nextSpawn = s.dist; (s as unknown as { nextBoostAt: number }).nextBoostAt = 1e9;
      s.step(0.0001);
      const obst = s.entities.filter((e) => e.kind === 'block' || e.kind === 'low' || e.kind === 'mover');
      const byRow = new Map<number, Entity[]>();
      for (const e of obst) { const k = Math.round((e.kind === 'mover' ? e.s + 8 : e.s) / 2); byRow.set(k, [...(byRow.get(k) ?? []), e]); }
      const rows = [...byRow.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
      let prevSafe: number[] | null = null;
      for (const row of rows) {
        const taken = new Set(row.flatMap((e) => (e.kind === 'mover' ? [Math.round(e.laneFrom), Math.round(e.laneTo)] : [Math.round(e.lane)])));
        if (taken.size === 3 && row.every((e) => e.kind === 'low')) { prevSafe = null; continue; }   // barisan rendah penuh: bisa dilompati
        const safe = [-1, 0, 1].filter((l) => !taken.has(l));
        expect(safe.length).toBeGreaterThanOrEqual(1);
        if (prevSafe) expect(safe.some((a) => prevSafe!.some((b) => Math.abs(a - b) <= 1))).toBe(true);
        prevSafe = safe;
      }
    }
  });
});
