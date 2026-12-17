import { BOOST_DUR, INVULN_DUR, SMAX, STAGGER_DUR, type Entity, type Sim } from './sim';
import { PERIOD, TEX_H, TEX_LANES, TEX_W, downscale, makeForestTexture, makeGrassTexture } from './forest';

const W = 1920, H = 1080;
const VX = 998, YH = 367, YP = 853;   // titik hilang (52%,34%) dan garis kaki pemain (79%), sesuai DESIGN.md
const LW = 330;                       // lebar lane di garis pemain (px)
const K = 9;
const sc = (s: number) => 1 / (1 + s / K);
const SC_FAR = sc(SMAX);

function proj(s: number, laneOff: number): { x: number; y: number; k: number } {
  const c = sc(s);
  const n = (c - SC_FAR) / (1 - SC_FAR);
  return { x: VX + (960 - VX + laneOff * LW) * c, y: YH + (YP - YH) * n, k: c };
}

interface Sprite { img: HTMLImageElement; w: number; h: number; ax: number; ay: number }
interface Meta { file: string; w: number; h: number; anchorX: number; anchorY: number }

const DECOR = ['decor/tree_a', 'decor/tree_b', 'decor/tree_vine_lantern'];
const HEIGHT: Record<string, number> = { low: 300, block: 520, mover: 380, flower: 120, flowerBig: 150, boost: 170 };
const RUN = ['kijang/run1', 'kijang/run2'];                       // tambah run3/run4 di sini bila ada frame baru
const CHASER = ['characters/chaser_rahwana_1', 'characters/chaser_rahwana_2', 'characters/chaser_rahwana_3', 'characters/chaser_rahwana_4'];
const CHASER_CONTENT = 540 / 640;                                 // tinggi isi sprite pengejar terhadap kanvasnya
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Renderer {
  private sprites = new Map<string, Sprite>();
  private sky: HTMLImageElement | null = null;
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** tinggi irisan baris jalan (px): 2 = halus, 4 = ringan untuk perangkat lambat */
  rowStep = 2;
  private tex: HTMLCanvasElement;
  private texFar: HTMLCanvasElement;
  private grass: HTMLCanvasElement;
  private band: HTMLCanvasElement | null = null;
  private lastNow = 0;
  private runPhase = 0;
  private chasePhase = 0;
  private chaseX = 0;
  private alphaMul = 1;
  private vignette: CanvasGradient;

  constructor(private g: CanvasRenderingContext2D, private base: string) {
    this.tex = makeForestTexture();
    this.texFar = downscale(this.tex, 512, 256);
    this.grass = makeGrassTexture();
    this.vignette = g.createRadialGradient(W / 2, H * 0.55, H * 0.45, W / 2, H * 0.55, H * 1.0);
    this.vignette.addColorStop(0, 'rgba(8,28,14,0)');
    this.vignette.addColorStop(1, 'rgba(8,28,14,0.42)');
  }

  private loadImg(src: string): Promise<HTMLImageElement> {
    return new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('Gagal memuat ' + src));
      i.src = src;
    });
  }

  async load(onProgress?: (done: number, total: number) => void): Promise<void> {
    const assets = (await (await fetch(this.base + 'assets/assets.json')).json()) as Record<string, Meta & { file: string }>;
    const kijang = (await (await fetch(this.base + 'assets/kijang/kijang.json')).json()) as {
      sprites: Record<string, Record<string, Meta>>;
    };
    const jobs: { key: string; path: string; m: Meta }[] = [];
    for (const [key, m] of Object.entries(assets)) {
      if (key.startsWith('characters/') || key.startsWith('obstacles/') || key === 'decor/tree_a' || key === 'decor/tree_b' || key === 'decor/tree_vine_lantern' || key === 'decor/garland_vine' || key === 'decor/bush_strip_trees') {
        jobs.push({ key, path: 'assets/' + m.file, m });
      }
    }
    for (const [name, v] of Object.entries(kijang.sprites)) jobs.push({ key: 'kijang/' + name, path: 'assets/kijang/' + v.base.file, m: v.base });
    const gp = (await (await fetch(this.base + 'assets/gameplay.json')).json()) as {
      chaser: (Meta & { key: string })[]; boost: Meta & { key: string };
    };
    for (const c of [...gp.chaser, gp.boost]) jobs.push({ key: c.key, path: 'assets/' + c.file, m: c });
    let done = 0;
    const total = jobs.length + 1;
    const buildBand = () => this.buildBand();
    await Promise.all([
      this.loadImg(this.base + 'assets/sky/backdrop_sunset.webp').then((i) => { this.sky = i; onProgress?.(++done, total); }),
      ...jobs.map(async (j) => {
        const img = await this.loadImg(this.base + j.path);
        this.sprites.set(j.key, { img, w: j.m.w, h: j.m.h, ax: j.m.anchorX, ay: j.m.anchorY });
        onProgress?.(++done, total);
      }),
    ]);
    buildBand();
  }

  /** barisan pohon di cakrawala: bagian bawah strip, memudar ke tengah supaya matahari terbit tetap terlihat */
  private buildBand(): void {
    const s = this.sprites.get('decor/bush_strip_trees');
    if (!s) return;
    const w = W, fullH = Math.round(W * (s.h / s.w)), h = Math.round(fullH * 0.46);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d')!;
    g.drawImage(s.img, 0, s.img.height * 0.54, s.img.width, s.img.height * 0.46, 0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    const m = g.createLinearGradient(0, 0, w, 0);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.3, 'rgba(0,0,0,1)'); m.addColorStop(0.43, 'rgba(0,0,0,0)');
    m.addColorStop(0.57, 'rgba(0,0,0,0)'); m.addColorStop(0.7, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = m; g.fillRect(0, 0, w, h);
    const v = g.createLinearGradient(0, 0, 0, h);          // tepi atas memudar, tanpa garis lurus
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.35, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = v; g.fillRect(0, 0, w, h);
    this.band = c;
  }

  /** gambar sprite dengan tinggi target `th` (px layar), jangkar di (x, y) */
  private spr(key: string, x: number, y: number, th: number, alpha = 1, flip = false): void {
    const s = this.sprites.get(key);
    if (!s) return;
    const k = th / s.h;
    const g = this.g;
    if (alpha !== 1) g.globalAlpha = alpha;
    if (flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(s.img, -s.ax * k, y - s.ay * k, s.w * k, s.h * k); g.restore(); }
    else g.drawImage(s.img, x - s.ax * k, y - s.ay * k, s.w * k, s.h * k);
    if (alpha !== 1) g.globalAlpha = 1;
  }

  /** sprite dengan rotasi/skala, jangkar di (x, y), tinggi gambar penuh = th */
  private sprT(key: string, x: number, y: number, th: number, alpha: number, rot = 0, sx = 1, sy = 1): void {
    const s = this.sprites.get(key);
    const a = alpha * this.alphaMul;
    if (!s || a < 0.02) return;
    const k = th / s.h, g = this.g;
    g.save();
    g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
    g.globalAlpha = Math.min(1, a);
    g.drawImage(s.img, -s.ax * k, -s.ay * k, s.w * k, s.h * k);
    g.restore();
  }

  /** siklus frame berulang dengan crossfade kontinu: tidak ada lompatan antar-pose */
  private cycle(keys: string[], phase: number, x: number, y: number, th: number, alpha: number, rot: number, sx: number, sy: number): void {
    const n = keys.length;
    const p = (((phase % 1) + 1) % 1) * n;
    const i = Math.floor(p);
    const w = smooth(0.2, 0.8, p - i);
    this.sprT(keys[i % n], x, y, th, alpha * Math.min(1, 2 * (1 - w)), rot, sx, sy);
    this.sprT(keys[(i + 1) % n], x, y, th, alpha * Math.min(1, 2 * w), rot, sx, sy);
  }

  draw(sim: Sim, nowMs: number): void {
    const g = this.g;
    const t = nowMs / 1000;
    const dt = this.lastNow ? Math.min(0.05, (nowMs - this.lastNow) / 1000) : 0.016;
    this.lastNow = nowMs;
    // fase langkah kontinu: kecepatan langkah ikut kecepatan lari tanpa melompat saat kecepatan berubah
    const cps = Math.min(6.5, 0.238 * sim.speed);
    this.runPhase = (this.runPhase + dt * cps) % 1;
    this.chasePhase = (this.chasePhase + dt * cps * 0.82) % 1;
    g.save();
    if (sim.stagger > 0 && !this.reducedMotion) g.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 8);

    // langit
    if (this.sky) g.drawImage(this.sky, 0, 0, W, YH + 120);
    else { g.fillStyle = '#6a3fa0'; g.fillRect(0, 0, W, YH + 120); }
    // lantai hutan + jalan tanah (tekstur dipetakan per baris dengan perspektif)
    g.fillStyle = '#245d2c'; g.fillRect(0, YH, W, H - YH);
    this.drawForestFloor(sim.dist);
    if (this.band) g.drawImage(this.band, 0, YH + 30 - this.band.height);
    // kabut tipis di cakrawala
    const mist = g.createLinearGradient(0, YH - 90, 0, YH + 190);
    mist.addColorStop(0, 'rgba(255,226,160,0)'); mist.addColorStop(0.32, 'rgba(255,226,160,0.5)'); mist.addColorStop(1, 'rgba(255,226,160,0)');
    g.fillStyle = mist; g.fillRect(0, YH - 90, W, 280);

    // objek dunia diurutkan dari jauh ke dekat
    type Item = { s: number; draw: () => void };
    const items: Item[] = [];
    this.collectDecor(sim, items);
    for (const e of sim.entities) if (e.s < SMAX + 12 && e.s > -2.5) items.push({ s: e.s, draw: () => this.drawEntity(e, t) });
    items.push({ s: 0, draw: () => this.drawDeer(sim, t) });
    if (sim.chase > 0.04) items.push({ s: -0.5, draw: () => this.drawChaser(sim, t, dt) });
    items.sort((a, b) => b.s - a.s).forEach((i) => i.draw());
    for (const f of sim.fx) this.drawSmash(f);
    if (sim.boost > 0) this.drawSpeedLines(t, Math.min(1, sim.boost / 0.5) * Math.min(1, (BOOST_DUR - sim.boost) / 0.15 + 0.35));
    this.drawCanopy(t);
    g.fillStyle = this.vignette; g.fillRect(0, 0, W, H);
    g.restore();
  }

  private drawForestFloor(dist: number): void {
    const g = this.g;
    const st = this.rowStep;
    for (let y = YH; y < H; y += st) {
      const n = (y - YH) / (YP - YH);
      const c = n * (1 - SC_FAR) + SC_FAR;
      const s = K * (1 / c - 1);
      const z = (((s + dist) % PERIOD) + PERIOD) % PERIOD / PERIOD;
      g.drawImage(this.grass, 0, Math.min(TEX_H - 1, Math.floor(z * TEX_H)), 512, 1, 0, y, W, st);   // hamparan rumput selebar layar
      const xl = VX + (960 - VX - (TEX_LANES / 2) * LW) * c;
      const xr = VX + (960 - VX + (TEX_LANES / 2) * LW) * c;
      const far = c < 0.34;                       // baris jauh memakai tekstur kecil agar tidak berkedip
      const src = far ? this.texFar : this.tex;
      const sw = far ? 512 : TEX_W, sh = far ? 256 : TEX_H;
      g.drawImage(src, 0, Math.min(sh - 1, Math.floor(z * sh)), sw, 1, xl, y, xr - xl, st);
    }
  }

  /** sulur kanopi di sisi atas layar, memberi kesan terowongan hutan */
  private drawCanopy(t: number): void {
    const v = this.sprites.get('decor/garland_vine');
    if (!v) return;
    const sway = this.reducedMotion ? 0 : Math.sin(t * 0.9) * 6;
    const g = this.g;
    g.globalAlpha = 0.95;
    g.drawImage(v.img, -20 + sway, -34, W + 40, 250);
    g.globalAlpha = 1;
  }

  private collectDecor(sim: Sim, out: { s: number; draw: () => void }[]): void {
    const N = 10, SPAN = SMAX;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < N; i++) {
        const s = (((i * SPAN) / N - sim.dist * 1) % SPAN + SPAN) % SPAN;
        const key = DECOR[(i + (side > 0 ? 1 : 0)) % DECOR.length];
        const lane = side * (2.7 + ((i * 7) % 5) * 0.42);
        const alpha = Math.min(1, (SMAX - s) / 10);
        out.push({
          s: s - 0.0001 * i,
          draw: () => { const p = proj(s, lane); this.spr(key, p.x, p.y + 4, (620 + ((i * 53) % 4) * 70) * p.k, alpha, (i + (side > 0 ? 1 : 0)) % 2 === 0); },
        });
      }
    }
  }

  private drawEntity(e: Entity, t: number): void {
    const g = this.g;
    const p = proj(e.s, e.lane);
    const base = HEIGHT[e.kind];
    if (e.kind === 'boost') {
      const lift = (150 + Math.sin(t * 4 + e.id) * 14) * p.k;
      const cy = p.y - lift;
      const glow = g.createRadialGradient(p.x, cy, 0, p.x, cy, 150 * p.k);
      glow.addColorStop(0, 'rgba(255,240,150,0.75)'); glow.addColorStop(1, 'rgba(255,240,150,0)');
      g.fillStyle = glow; g.fillRect(p.x - 160 * p.k, cy - 160 * p.k, 320 * p.k, 320 * p.k);
      g.fillStyle = '#0004'; g.beginPath(); g.ellipse(p.x, p.y, 44 * p.k, 10 * p.k, 0, 0, Math.PI * 2); g.fill();
      this.sprT('characters/powerup_boost', p.x, cy, base * p.k * (1 + Math.sin(t * 6) * 0.05), 1, Math.sin(t * 2.2) * 0.12);
      return;
    }
    if (e.kind === 'flower' || e.kind === 'flowerBig') {
      const lift = (e.air ? 230 : 70) * p.k;
      const spin = Math.max(0.15, Math.abs(Math.cos(t * 3 + e.id)));
      const key = e.kind === 'flowerBig' ? 'characters/coin_big' : 'characters/coin';
      g.fillStyle = '#0004';
      g.beginPath(); g.ellipse(p.x, p.y, 38 * p.k, 9 * p.k, 0, 0, Math.PI * 2); g.fill();
      const s = this.sprites.get(key);
      if (!s) return;
      const th = base * p.k;
      const w = th * (s.w / s.h) * spin;
      g.drawImage(s.img, p.x - w / 2, p.y - lift - th / 2, w, th);
      return;
    }
    g.fillStyle = '#0004';
    const sp = this.sprites.get(e.sprite);
    const w = sp ? base * (sp.w / sp.h) * 0.8 : 200;
    g.beginPath(); g.ellipse(p.x, p.y, (w / 2) * p.k, 18 * p.k, 0, 0, Math.PI * 2); g.fill();
    const bob = e.kind === 'mover' ? Math.abs(Math.sin(t * 8 + e.id)) * 14 * p.k : 0;
    this.spr(e.sprite, p.x, p.y - bob, base * p.k);
  }

  private drawDeer(sim: Sim, t: number): void {
    const g = this.g;
    const x = 960 + sim.laneF * LW;
    const h = sim.height;
    const y = YP - h * 270;
    const blink = sim.invuln > 0 && sim.invuln <= INVULN_DUR && sim.boost <= 0 && Math.floor(t * 12) % 2 === 0;
    this.alphaMul = blink ? 0.5 : 1;

    // bayangan
    g.fillStyle = '#0005';
    g.beginPath(); g.ellipse(x, YP + 4, 150 * (1 - h * 0.35), 26 * (1 - h * 0.3), 0, 0, Math.PI * 2); g.fill();

    // aura boost
    if (sim.boost > 0) {
      const pulse = 0.75 + Math.sin(t * 14) * 0.25;
      const fade = Math.min(1, sim.boost / 0.5);
      const cy = y - 210;
      const aura = g.createRadialGradient(x, cy, 20, x, cy, 420);
      aura.addColorStop(0, `rgba(255,220,90,${0.85 * pulse * fade})`); aura.addColorStop(0.45, `rgba(255,170,30,${0.5 * fade})`); aura.addColorStop(1, 'rgba(255,150,20,0)');
      g.save(); g.globalCompositeOperation = 'lighter';
      g.fillStyle = aura; g.fillRect(x - 440, cy - 440, 880, 880);
      g.restore();
    }

    // bobot tiap pose; pose lain memudar masuk/keluar alih-alih berganti mendadak
    const dl = sim.lane - sim.laneF;
    const wLean = smooth(0.1, 0.55, Math.abs(dl)) * (sim.jumpT < 0 ? 1 : 0);
    const wJump = sim.jumpT >= 0 ? smooth(0, 0.1, sim.jumpT) * (1 - smooth(0.78 - 0.12, 0.78, sim.jumpT)) : 0;
    let wHit = 0;
    if (sim.state === 'hit' || sim.state === 'over') wHit = 1;
    else if (sim.stagger > 0) wHit = smooth(0, 0.1, STAGGER_DUR - sim.stagger) * smooth(0, 0.2, sim.stagger);
    const wMax = Math.max(wLean, wJump, wHit);
    const baseA = 1 - wMax * 0.92;

    // gerak sekunder: naik-turun tiap langkah, miring, peregangan
    const ph = this.runPhase;
    const grounded = sim.jumpT < 0 ? 1 : 0;
    const bob = Math.abs(Math.sin(Math.PI * 2 * ph)) * 9 * grounded;
    const tilt = Math.sin(Math.PI * 2 * ph) * 0.022 * grounded + dl * -0.06;
    const sq = Math.cos(Math.PI * 4 * ph) * 0.022 * grounded;
    const TH = 420;
    this.cycle(RUN, ph, x, y - bob, TH, baseA, tilt, 1 - sq * 0.7, 1 + sq);
    if (wLean > 0.02) this.sprT(dl < 0 ? 'kijang/left' : 'kijang/right', x, y, TH, wLean * (1 - wJump) * (1 - wHit));
    if (wJump > 0.02) this.sprT('kijang/jump', x, y, TH, wJump * (1 - wHit), dl * -0.05);
    if (wHit > 0.02) this.sprT('kijang/hit', x, y, TH, wHit);
    this.alphaMul = 1;
  }

  /** Rahwana mengejar dari bawah layar; makin dekat bila nyawa hilang, menyergap saat kalah */
  private drawChaser(sim: Sim, t: number, dt: number): void {
    const g = this.g;
    const c = sim.chase;
    this.chaseX += (sim.laneF - this.chaseX) * Math.min(1, dt * 3.2);      // ikut lane dengan sedikit tertinggal
    const sway = Math.sin(Math.PI * 2 * this.chasePhase) * 12;
    const x = 960 + this.chaseX * LW * 1.15 + sway;
    const content = 430 + 110 * c;                                          // tinggi tubuh di layar
    const top = 1105 - c * 470;                                             // ujung mahkota
    const feet = top + content;
    const glow = g.createRadialGradient(x, top + content * 0.35, 20, x, top + content * 0.35, 420);
    glow.addColorStop(0, `rgba(255,36,69,${0.42 * c})`); glow.addColorStop(1, 'rgba(255,36,69,0)');
    g.fillStyle = glow; g.fillRect(x - 440, top - 90, 880, content + 200);
    const ph = this.chasePhase;
    this.alphaMul = 1;
    this.cycle(CHASER, ph, x, feet, content / CHASER_CONTENT, 1, Math.sin(Math.PI * 2 * ph) * 0.03, 1, 1);
    void t;
  }

  private drawSmash(f: { lane: number; s: number; age: number }): void {
    const g = this.g;
    const p = proj(Math.max(f.s, -0.5), f.lane);
    const k = f.age / 0.55;
    const r = (30 + 200 * k) * p.k;
    const cy = p.y - 150 * p.k;
    g.save();
    g.globalAlpha = Math.max(0, 1 - k);
    g.strokeStyle = '#fff6b0'; g.lineWidth = 10 * p.k * (1 - k) + 2;
    g.beginPath(); g.arc(p.x, cy, r, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + k * 1.4;
      const rr = r * (0.55 + (i % 3) * 0.22);
      const x = p.x + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.8;
      const sz = (16 + (i % 2) * 8) * p.k * (1 - k * 0.5);
      g.fillStyle = i % 2 ? '#ffd23c' : '#ff8a2a';
      g.beginPath();
      for (let j = 0; j < 8; j++) { const rad = j % 2 ? sz * 0.4 : sz; const aa = a + (j / 8) * Math.PI * 2; g.lineTo(x + Math.cos(aa) * rad, y + Math.sin(aa) * rad); }
      g.closePath(); g.fill();
    }
    g.restore();
  }

  private drawSpeedLines(t: number, intensity: number): void {
    const g = this.g;
    g.save();
    g.lineCap = 'round';
    const cx = VX, cy = YH + 70;
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.08;
      const ph = (t * 2.6 + (i * 0.6180339) % 1) % 1;
      const r0 = 230 + ph * ph * 820, r1 = r0 + 70 + ph * 260;
      const x0 = cx + Math.cos(a) * r0 * 1.5, y0 = cy + Math.sin(a) * r0 * 0.95;
      const x1 = cx + Math.cos(a) * r1 * 1.5, y1 = cy + Math.sin(a) * r1 * 0.95;
      g.globalAlpha = 0.8 * intensity * (1 - ph * 0.35);
      g.strokeStyle = i % 3 ? '#fff6b0' : '#ffffff';
      g.lineWidth = 3 + ph * 7;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    g.restore();
  }
}
