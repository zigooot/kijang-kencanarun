/**
 * Tekstur jalan hutan yang bisa diulang (tile) ke arah jauh/dekat. Digambar sekali lewat kode.
 * Lebar tekstur = 6 lane (±3), jalan tanah ±1,55 lane di tengah, sisanya rumput dan semak.
 */
export const TEX_W = 2048;
export const TEX_H = 1024;
export const TEX_LANES = 6;               // lebar tekstur dalam satuan lane
/** 1 lane = 2,5 unit dunia: kerapatan piksel memanjang = 341/2,5 = 136 px per unit -> 1024 baris = 7,5 unit */
export const PERIOD = 7.5;

function rng(seed: number): () => number {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

export function makeForestTexture(W = TEX_W, H = TEX_H, seed = 7): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const R = rng(seed);
  const S = W / 1024;                     // skala ukuran fitur (2 untuk tekstur 2048)
  const rnd = (a: number, b: number) => a + R() * (b - a);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length) % a.length];
  /** gambar dengan pembungkusan vertikal supaya tile mulus */
  const wrap = (fn: (dy: number) => void) => { fn(0); fn(-H); fn(H); };

  const PATH_HALF = 1.55 * (W / TEX_LANES);
  const mid = W / 2;
  const half = (y: number) => PATH_HALF
    + 14 * S * Math.sin((2 * Math.PI * 2 * y) / H + 1)
    + 9 * S * Math.sin((2 * Math.PI * 5 * y) / H + 2)
    + 5 * S * Math.sin((2 * Math.PI * 11 * y) / H);
  const shift = (y: number) => 10 * S * Math.sin((2 * Math.PI * 3 * y) / H + 0.5);   // jalan sedikit berkelok
  const left = (y: number) => mid + shift(y) - half(y);
  const right = (y: number) => mid + shift(y) + half(y);

  // 1. rumput hutan
  g.fillStyle = '#2a6a32'; g.fillRect(0, 0, W, H);
  const greens = ['#2f7a38', '#245d2c', '#3b8a3f', '#1f5226', '#4a9a45', '#1a4a24'];
  for (let i = 0; i < 11000; i++) {
    const x = rnd(0, W), y = rnd(0, H), r = rnd(3, 11) * S;
    g.fillStyle = pick(greens); g.globalAlpha = 0.5;
    wrap((dy) => { g.beginPath(); g.ellipse(x, y + dy, r, r * 0.7, 0, 0, Math.PI * 2); g.fill(); });
  }
  g.globalAlpha = 1;

  // 2. jalan tanah
  const path = new Path2D();
  const step = 8;
  for (let y = 0; y <= H; y += step) { if (y === 0) path.moveTo(left(y), y); else path.lineTo(left(y), y); }
  for (let y = H; y >= 0; y -= step) path.lineTo(right(y), y);
  path.closePath();
  const grad = g.createLinearGradient(mid - PATH_HALF, 0, mid + PATH_HALF, 0);
  grad.addColorStop(0, '#55391f'); grad.addColorStop(0.12, '#7d5430'); grad.addColorStop(0.5, '#9b6c3b');
  grad.addColorStop(0.88, '#7d5430'); grad.addColorStop(1, '#55391f');
  g.fillStyle = grad; g.fill(path);

  const inPath = (y: number, margin = 0) => rnd(left(y) + margin, right(y) - margin);

  // 3. bercak tanah
  const dirts = ['#a97a46', '#86592f', '#b88a52', '#6f4a28', '#c19660', '#8e6335'];
  for (let i = 0; i < 7000; i++) {
    const y = rnd(0, H), x = inPath(y), r = rnd(4, 15) * S;
    g.fillStyle = pick(dirts); g.globalAlpha = 0.38;
    wrap((dy) => { g.beginPath(); g.ellipse(x, y + dy, r, r * 0.6, rnd(0, 3), 0, Math.PI * 2); g.fill(); });
  }
  g.globalAlpha = 1;

  // 4. bayangan tepi jalan
  g.save(); g.clip(path);
  g.strokeStyle = '#2a1a0c'; g.globalAlpha = 0.28; g.lineWidth = 26 * S;
  for (const f of [left, right]) { g.beginPath(); for (let y = -step; y <= H + step; y += step) { if (y === -step) g.moveTo(f(y), y); else g.lineTo(f(y), y); } g.stroke(); }
  g.restore(); g.globalAlpha = 1;

  // 5. jejak halus pemisah lane (±0,5 lane): alur tipis + kerikil kecil berderet
  const laneX = W / TEX_LANES;
  for (const off of [-0.5, 0.5]) {
    const x0 = mid + off * laneX;
    g.strokeStyle = '#4a2f16'; g.globalAlpha = 0.5; g.lineWidth = 10 * S;
    g.beginPath();
    for (let y = -step; y <= H + step; y += step) {
      const x = x0 + shift(y) * 0.6 + 2 * S * Math.sin((2 * Math.PI * 9 * y) / H);
      if (y === -step) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    g.globalAlpha = 1;
    for (let y = 0; y < H; y += 34 * S) {
      const x = x0 + shift(y) * 0.6 + rnd(-4, 4) * S;
      g.fillStyle = '#c9ba9a'; g.strokeStyle = '#4b4a44'; g.lineWidth = 2 * S;
      wrap((dy) => { g.beginPath(); g.ellipse(x, y + dy, rnd(3, 5) * S, rnd(2, 3.5) * S, 0, 0, Math.PI * 2); g.fill(); g.stroke(); });
    }
  }

  // 6. akar pohon: pendek, menjalar dari tepi jalan ke dalam, tidak melintang penuh
  for (let i = 0; i < 5; i++) {
    const y = ((i + R() * 0.8) * H) / 5;
    const fromLeft = R() < 0.5;
    const dir = fromLeft ? 1 : -1;
    const x0 = (fromLeft ? left(y) : right(y)) - dir * 30 * S;
    const len = rnd(0.25, 0.55) * PATH_HALF;
    const x1 = x0 + dir * len;
    const y1 = y + rnd(-60, 60) * S;
    for (const [col, w, o] of [['#3f2813', 14 * S, 0], ['#6b4727', 6 * S, -2.5 * S]] as [string, number, number][]) {
      g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
      wrap((dy) => { g.beginPath(); g.moveTo(x0, y + dy + o); g.bezierCurveTo(x0 + dir * len * 0.3, y + dy - 26 * S + o, x0 + dir * len * 0.7, y1 + dy + 22 * S + o, x1, y1 + dy + o); g.stroke(); });
    }
    g.lineWidth = 5 * S;                                   // cabang kecil
    g.strokeStyle = '#3f2813';
    wrap((dy) => { g.beginPath(); g.moveTo(x0 + dir * len * 0.5, y + dy + (y1 - y) * 0.5); g.lineTo(x0 + dir * len * 0.7, y1 + dy + rnd(-40, 40) * S); g.stroke(); });
  }

  // 7. kerikil
  for (let i = 0; i < 190; i++) {
    const y = rnd(0, H), x = inPath(y, 10), rx = rnd(4, 10) * S, ry = rx * rnd(0.55, 0.8);
    g.fillStyle = pick(['#a2a29a', '#8b8b84', '#b3ab98']); g.strokeStyle = '#3f3e39'; g.lineWidth = 1.5 * S;
    wrap((dy) => { g.beginPath(); g.ellipse(x, y + dy, rx, ry, rnd(0, 3), 0, Math.PI * 2); g.fill(); g.stroke(); });
  }

  // 8. daun gugur (di jalan dan tepi rumput)
  const leaves = ['#d4571e', '#e08a1e', '#c9372c', '#e6c229', '#8a3b1a', '#b8481a'];
  for (let i = 0; i < 230; i++) {
    const y = rnd(0, H), x = R() < 0.8 ? inPath(y) : (R() < 0.5 ? left(y) - rnd(5, 120) * S : right(y) + rnd(5, 120) * S);
    const rx = rnd(5, 9) * S, ry = rx * 0.45, a = rnd(0, Math.PI);
    g.fillStyle = pick(leaves); g.strokeStyle = '#2a1608'; g.lineWidth = 1.5 * S;
    wrap((dy) => { g.beginPath(); g.ellipse(x, y + dy, rx, ry, a, 0, Math.PI * 2); g.fill(); g.stroke(); });
  }

  // 9. rumput di tepi jalan + lumut
  for (const f of [left, right]) {
    const dir = f === left ? -1 : 1;
    for (let y = 0; y < H; y += 9 * S) {
      const x = f(y) + rnd(-6, 6) * S;
      for (let k = 0; k < 3; k++) {
        g.strokeStyle = pick(['#4fa84a', '#2d7a32', '#67bd54', '#1f5a28']); g.lineWidth = 3 * S; g.lineCap = 'round';
        const lean = dir * rnd(2, 14) * S + rnd(-6, 6) * S, h = rnd(12, 28) * S;
        wrap((dy) => { g.beginPath(); g.moveTo(x + k * 3 * S, y + dy); g.quadraticCurveTo(x + lean / 2, y + dy - h * 0.6, x + lean, y + dy - h); g.stroke(); });
      }
    }
    for (let i = 0; i < 70; i++) {
      const y = rnd(0, H), x = f(y) + rnd(-18, 18) * S, r = rnd(8, 20) * S;
      g.fillStyle = '#5fa044'; g.globalAlpha = 0.45;
      wrap((dy) => { g.beginPath(); g.ellipse(x, y + dy, r, r * 0.6, 0, 0, Math.PI * 2); g.fill(); });
      g.globalAlpha = 1;
    }
  }

  // 10. bunga liar di rumput
  const petals = ['#ff5fb0', '#ffe14a', '#ffffff', '#ff8a5c', '#a9d8ff'];
  for (let i = 0; i < 150; i++) {
    const y = rnd(0, H);
    const side = R() < 0.5 ? -1 : 1;
    const x = side < 0 ? rnd(8, left(y) - 14 * S) : rnd(right(y) + 14 * S, W - 8);
    if (x < 0 || x > W) continue;
    g.fillStyle = pick(petals); g.strokeStyle = '#1b3a1d'; g.lineWidth = 1.5 * S;
    const r = rnd(3, 6) * S;
    wrap((dy) => { g.beginPath(); g.arc(x, y + dy, r, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(x, y + dy, r * 0.35, 0, Math.PI * 2); g.fill(); g.fillStyle = pick(petals); });
  }

  // 11. bintik cahaya menembus kanopi
  for (let i = 0; i < 70; i++) {
    const y = rnd(0, H), x = inPath(y, -10), r = rnd(18, 48) * S;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(255,238,160,0.30)'); rg.addColorStop(1, 'rgba(255,238,160,0)');
    g.fillStyle = rg;
    wrap((dy) => { g.beginPath(); g.ellipse(x, y + dy, r, r * 0.7, 0, 0, Math.PI * 2); g.fill(); });
  }
  return c;
}

/** Versi diperkecil untuk baris jauh (mengurangi kedip/aliasing). */
export function downscale(src: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, w, h);
  return c;
}

/** Rumput polos (tanpa bunga/daun) untuk hamparan di luar jalan; diregangkan melebar per baris. */
export function makeGrassTexture(w = 512, h = TEX_H, seed = 21): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  const R = rng(seed);
  g.fillStyle = '#26602d'; g.fillRect(0, 0, w, h);
  const greens = ['#2f7a38', '#245d2c', '#38843c', '#1f5226', '#44923f', '#1a4a24'];
  for (let i = 0; i < 2600; i++) {
    const x = R() * w, y = R() * h, r = 3 + R() * 9;
    g.fillStyle = greens[Math.floor(R() * greens.length) % greens.length]; g.globalAlpha = 0.5;
    for (const dy of [0, -h, h]) { g.beginPath(); g.ellipse(x, y + dy, r * 0.8, r * 0.7, 0, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
  return c;
}
