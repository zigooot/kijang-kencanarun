/**
 * Simulasi runner 3 lane. Murni (tanpa DOM/canvas), deterministik bila rng diberikan.
 * Satuan: s = jarak di depan pemain (unit dunia), lane = -1 | 0 | 1 (bisa pecahan saat bergeser).
 */
export type Kind = 'flower' | 'flowerBig' | 'low' | 'block' | 'mover' | 'boost';
export type SimState = 'ready' | 'running' | 'hit' | 'over';
export type SimEvent =
  | 'jump' | 'land' | 'lane' | 'flower' | 'flowerBig' | 'hit' | 'life_lost' | 'over'
  | 'boost' | 'boost_end' | 'smash' | 'levelup';

export interface Entity {
  id: number;
  kind: Kind;
  lane: number;
  s: number;
  air: boolean;
  sprite: string;
  /** hanya mover: bergeser dari laneFrom ke laneTo saat mendekat */
  laneFrom: number;
  laneTo: number;
}

/** efek visual singkat yang digambar renderer (mis. rintangan hancur saat boost) */
export interface Fx { kind: 'smash'; lane: number; s: number; age: number }

export const SMAX = 64;
export const JUMP_DUR = 0.78;
export const STUMBLE_DUR = 0.95;
export const MAX_LIVES = 2;
export const INVULN_DUR = 1.5;
export const STAGGER_DUR = 0.55;
export const LEVEL_DIST = 220;          // jarak per level
export const BOOST_DUR = 5;
export const BOOST_MUL = 1.6;
const SPEED0 = 15;
const SPEED_STEP = 2.4;                 // tambahan kecepatan dasar tiap level
const SPEED_CAP = 38;
const SPEED_RATE = 5;                   // unit/dtk^2 saat menyesuaikan kecepatan
const LANE_LERP = 11;
const FLOWER_GAP = 2.4;
const FLOWERS = 10, FLOWERS_BIG = 40;
const CHASE_BASE = 0.16, CHASE_BASE_HURT = 0.38, CHASE_LUNGE = 0.9;
const FX_LIFE = 0.55;

export const LOW_SPRITES = ['obstacles/rock_bush_a', 'obstacles/rock_bush_b', 'obstacles/lotus_bush'];
export const BLOCK_SPRITES = ['characters/block_sarpakenaka', 'characters/block_trijata', 'characters/block_rama'];
export const MOVER_SPRITES = ['characters/monkey_2', 'characters/monkey_3', 'characters/hanoman_2', 'characters/monkey_5'];

const clampLane = (l: number) => Math.max(-1, Math.min(1, l));

export class Sim {
  state: SimState = 'ready';
  lane = 0;                 // lane tujuan
  laneF = 0;                // posisi lane visual (pecahan)
  jumpT = -1;               // detik sejak lompat, -1 = di tanah
  speed = SPEED0;
  dist = 0;
  flowers = 0;
  bonus = 0;
  stumbleT = 0;
  lives = MAX_LIVES;
  invuln = 0;
  stagger = 0;
  /** sisa detik boost */
  boost = 0;
  /** seberapa dekat pengejar (Rahwana): 0 jauh .. 1 menangkap */
  chase = CHASE_BASE;
  entities: Entity[] = [];
  fx: Fx[] = [];
  private nextId = 1;
  private nextSpawn = 20;
  private nextBoostAt = 140;
  private lastLevel = 1;

  constructor(private rng: () => number = Math.random) {}

  reset(): void {
    this.state = 'ready';
    this.lane = 0; this.laneF = 0; this.jumpT = -1;
    this.speed = SPEED0; this.dist = 0; this.flowers = 0; this.bonus = 0; this.stumbleT = 0;
    this.lives = MAX_LIVES; this.invuln = 0; this.stagger = 0; this.boost = 0; this.chase = CHASE_BASE;
    this.entities = []; this.fx = []; this.nextSpawn = 20; this.nextBoostAt = 140; this.lastLevel = 1;
  }

  start(): void { this.state = 'running'; }

  get level(): number { return 1 + Math.floor(this.dist / LEVEL_DIST); }
  /** kecepatan dasar level ini (tanpa boost) */
  get baseSpeed(): number { return Math.min(SPEED_CAP, SPEED0 + (this.level - 1) * SPEED_STEP); }
  get height(): number { return this.jumpT < 0 ? 0 : Math.sin((Math.PI * this.jumpT) / JUMP_DUR); }
  get score(): number { return Math.floor(this.dist) + this.bonus; }

  moveLane(d: -1 | 1): SimEvent[] { return this.setLane(this.lane + d); }

  /** Lane absolut (dipakai kontrol wajah): -1 kiri, 0 tengah, 1 kanan. */
  setLane(l: number): SimEvent[] {
    if (this.state !== 'running') return [];
    const n = clampLane(Math.round(l));
    if (n === this.lane) return [];
    this.lane = n;
    return ['lane'];
  }

  jump(): SimEvent[] {
    if (this.state !== 'running' || this.jumpT >= 0) return [];
    this.jumpT = 0;
    return ['jump'];
  }

  step(dt: number): SimEvent[] {
    const ev: SimEvent[] = [];
    if (this.state === 'ready' || this.state === 'over') return ev;
    this.laneF += (this.lane - this.laneF) * Math.min(1, LANE_LERP * dt);
    for (const f of this.fx) f.age += dt;
    this.fx = this.fx.filter((f) => f.age < FX_LIFE);

    if (this.state === 'hit') {
      this.stumbleT += dt;
      this.chase += (1 - this.chase) * Math.min(1, dt * 5);      // pengejar menyergap
      if (this.stumbleT >= STUMBLE_DUR) { this.state = 'over'; ev.push('over'); }
      return ev;
    }

    this.invuln = Math.max(0, this.invuln - dt);
    this.stagger = Math.max(0, this.stagger - dt);
    if (this.boost > 0) {
      this.boost = Math.max(0, this.boost - dt);
      if (this.boost === 0) ev.push('boost_end');
    }

    // kecepatan menuju target level (x boost), naik cepat, turun lebih pelan
    const target = this.baseSpeed * (this.boost > 0 ? BOOST_MUL : 1);
    const rate = SPEED_RATE * (target > this.speed ? 2 : 1);
    this.speed += Math.max(-rate * dt, Math.min(rate * dt, target - this.speed));

    const ds = this.speed * dt;
    this.dist += ds;
    if (this.level > this.lastLevel) { this.lastLevel = this.level; ev.push('levelup'); }

    // pengejar: kembali menjauh seiring waktu, makin dekat bila nyawa tinggal satu
    const base = this.boost > 0 ? 0 : this.lives < MAX_LIVES ? CHASE_BASE_HURT : CHASE_BASE;
    const tau = this.boost > 0 ? 1.4 : 7;
    this.chase += (base - this.chase) * (1 - Math.exp(-dt / tau));

    if (this.jumpT >= 0) {
      this.jumpT += dt;
      if (this.jumpT >= JUMP_DUR) { this.jumpT = -1; ev.push('land'); }
    }

    for (const e of this.entities) {
      e.s -= ds;
      if (e.kind === 'mover') {
        const t = Math.min(1, Math.max(0, (46 - e.s) / 32));
        e.lane = e.laneFrom + (e.laneTo - e.laneFrom) * t;
      }
    }

    const h = this.height;
    const mul = this.boost > 0 ? 2 : 1;                 // bunga bernilai ganda saat boost
    for (const e of this.entities) {
      if (e.s < -0.7 || e.s > 0.6) continue;
      if (Math.abs(this.laneF - e.lane) >= 0.55) continue;
      if (e.kind === 'flower' || e.kind === 'flowerBig') {
        if (!(e.air ? h > 0.3 : h < 0.6)) continue;
        e.s = -99;
        this.flowers += 1;
        this.bonus += (e.kind === 'flowerBig' ? FLOWERS_BIG : FLOWERS) * mul;
        ev.push(e.kind === 'flowerBig' ? 'flowerBig' : 'flower');
      } else if (e.kind === 'boost') {
        if (h >= 0.6) continue;
        e.s = -99;
        this.boost = BOOST_DUR;
        this.invuln = 0;
        ev.push('boost');
      } else if (e.kind === 'low' ? h < 0.35 : true) {
        if (this.boost > 0) {                           // boost: menerjang rintangan
          this.fx.push({ kind: 'smash', lane: e.lane, s: e.s, age: 0 });
          e.s = -99;
          this.bonus += 5;
          ev.push('smash');
          continue;
        }
        if (this.invuln > 0) continue;
        this.lives -= 1;
        ev.push('hit');
        if (this.lives <= 0) {
          this.state = 'hit';
          this.stumbleT = 0;
        } else {
          this.invuln = INVULN_DUR;
          this.stagger = STAGGER_DUR;
          this.chase = CHASE_LUNGE;
          ev.push('life_lost');
        }
        break;
      }
    }

    this.entities = this.entities.filter((e) => e.s > -3);
    while (this.dist >= this.nextSpawn) {
      this.spawn();
      const gapSec = Math.max(0.85, 1.7 - 0.08 * (this.level - 1));     // jeda antar pola makin pendek per level
      this.nextSpawn += Math.max(18, this.speed * gapSec);
    }
    return ev;
  }

  // ------------------------------------------------------------------ pola rintangan
  private pick<T>(a: readonly T[]): T { return a[Math.floor(this.rng() * a.length) % a.length]; }
  private shuffle<T>(a: readonly T[]): T[] {
    const l = [...a];
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  }
  private add(kind: Kind, lane: number, s: number, sprite: string, air = false, laneTo = lane): void {
    this.entities.push({ id: this.nextId++, kind, lane, s, air, sprite, laneFrom: lane, laneTo });
  }
  private flowerLine(lane: number, s0 = SMAX, n = 5, boostAt = -1): void {
    for (let i = 0; i < n; i++) {
      if (i === boostAt) this.add('boost', lane, s0 + i * FLOWER_GAP, 'characters/powerup_boost');
      else this.add(i === n - 1 && this.rng() < 0.25 ? 'flowerBig' : 'flower', lane, s0 + i * FLOWER_GAP, 'characters/coin');
    }
  }

  /** Kepadatan rintangan: jumlah baris, rintangan per baris, dan peluang tiap jenis naik seiring level. */
  private obstacleRows(lvl: number): void {
    const rows = lvl >= 7 ? 3 : lvl >= 3 ? 2 : 1;
    const rowGap = Math.max(10, 15 - lvl * 0.4);
    const pDouble = Math.min(0.85, 0.25 + 0.09 * lvl);
    const pMover = lvl >= 4 ? Math.min(0.2, 0.04 * (lvl - 3)) : 0;
    const pBlock = Math.min(0.65, 0.42 + 0.02 * lvl);
    let safe = this.pick([-1, 0, 1]);
    for (let r = 0; r < rows; r++) {
      if (r > 0) safe = clampLane(safe + this.pick([-1, 0, 1]));       // jalur aman baris berikutnya berdekatan
      const s = SMAX + r * rowGap;
      const others = [-1, 0, 1].filter((l) => l !== safe);
      const lanes = this.shuffle(others).slice(0, this.rng() < pDouble ? 2 : 1);
      for (const l of lanes) {
        const roll = this.rng();
        if (roll < pMover) {
          const to = others.find((o) => o !== l) ?? l;                  // monyet hanya melintas di antara lane tak aman
          this.add('mover', l, s - 8, this.pick(MOVER_SPRITES), false, to);
        } else if (roll < pMover + pBlock) this.add('block', l, s, this.pick(BLOCK_SPRITES));
        else this.add('low', l, s, this.pick(LOW_SPRITES));
      }
      this.flowerLine(safe, s - 7, r === 0 ? 3 : 2);
    }
  }

  private spawn(): void {
    const lvl = this.level;
    const l = this.shuffle([-1, 0, 1]);
    if (this.dist >= this.nextBoostAt && this.boost <= 0 && !this.entities.some((e) => e.kind === 'boost')) {
      this.nextBoostAt = this.dist + 280 + this.rng() * 160;
      this.flowerLine(l[0], SMAX, 5, 2);                     // boost di tengah barisan bunga, aman diambil
      return;
    }
    if (this.dist < 80) { this.flowerLine(l[0]); return; }
    const r = this.rng();
    const pFlowers = Math.max(0.06, 0.30 - 0.035 * (lvl - 1));
    const pLowRow = lvl >= 2 ? 0.10 : 0;
    if (r < pFlowers) this.flowerLine(l[0]);
    else if (r < pFlowers + pLowRow) {                       // barisan rendah 3 lane, bunga di udara
      for (const x of [-1, 0, 1]) { this.add('low', x, SMAX, this.pick(LOW_SPRITES)); this.add('flower', x, SMAX, 'characters/coin', true); }
      this.add('flowerBig', 0, SMAX + 3, 'characters/coin_big', true);
    } else this.obstacleRows(lvl);
  }
}
