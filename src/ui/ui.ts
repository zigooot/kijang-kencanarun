import './ui.css';
import { AVATARS, validPhoto, type ScoreEntry } from '../game/scoreboard';

export type ScreenName =
  | 'boot' | 'loading' | 'error' | 'title' | 'howto' | 'board'
  | 'calibrating' | 'countdown' | 'hud' | 'facelost' | 'result';

export type UiAction = 'boot' | 'start' | 'howto' | 'back' | 'retry' | 'menu' | 'sound';

export interface HudData { score: number; flowers: number; lives: number; maxLives?: number; level?: number; /** sisa boost 0..1, 0 = tidak aktif */ boost?: number }
export interface ResultData {
  score: number; flowers: number; best: number | null; isBest: boolean;
  /** indeks pada board (0-based) milik pemain ini, atau -1 */
  me: number; board: ScoreEntry[];
}

const fmt = (n: number, pad = 0) => Math.max(0, Math.round(n)).toString().padStart(pad, '0');

export class GameUI {
  private screens = new Map<ScreenName, HTMLElement>();
  private current: ScreenName = 'loading';
  private cb: (a: UiAction) => void = () => undefined;
  private attractTimer = 0;
  private attractIdx = 0;
  private base: string;

  constructor(private root: HTMLElement, base = './') {
    this.base = base;
    this.build();
    this.root.addEventListener('click', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (t) this.cb(t.dataset.action as UiAction);
    });
  }

  onAction(cb: (a: UiAction) => void): void { this.cb = cb; }
  get screen(): ScreenName { return this.current; }

  private a(p: string): string { return `${this.base}assets/${p}`; }

  // ------------------------------------------------------------------ pembangunan DOM
  private bgHtml(): string {
    return `<div class="bg" aria-hidden="true">
      <img class="sky" src="${this.a('sky/backdrop_sunset.webp')}" alt="">
      <img class="cloud" style="left:120px;top:60px;width:360px" src="${this.a('sky/cloud_sunset_4.webp')}" alt="">
      <img class="cloud" style="left:1280px;top:150px;width:300px;animation-duration:80s" src="${this.a('sky/cloud_sunset_9.webp')}" alt="">
      <img class="deco" style="left:-150px;bottom:140px;height:700px" src="${this.a('decor/tree_a.webp')}" alt="">
      <img class="deco strip" src="${this.a('decor/bush_strip.webp')}" alt="">
    </div>`;
  }

  private gestureHint(): string {
    return `<div class="gesture" role="note"><span class="ico">👍</span><span class="or">atau</span><span class="ico">🙂</span><span>angguk</span></div>`;
  }

  private build(): void {
    const add = (name: ScreenName, html: string) => {
      const el = document.createElement('section');
      el.className = 'screen';
      el.dataset.screen = name;
      el.setAttribute('aria-label', name);
      el.innerHTML = html;
      this.root.appendChild(el);
      this.screens.set(name, el);
    };
    const logo = `<img class="logo" src="${this.a('ui/logo_lokacita.webp')}" alt="LOKACITA Vol.3 — Satu Tempat Banyak Cerita">`;

    add('boot', `<div class="center-stack">${logo}<h2 id="boot-msg">Uji kontrol wajah</h2>
      <button class="btn" data-action="boot">Aktifkan kamera</button>
      <p>Berdiri 2 m dari layar. Video hanya diproses di komputer ini, tidak dikirim dan tidak disimpan.</p></div>`);

    add('loading', `<div class="center-stack">${logo}<h2 id="loading-msg">Memuat permainan…</h2><div class="bar indeterminate"><i></i></div></div>`);

    add('error', `<div class="center-stack">${logo}<h2>Ups, permainan belum bisa dimuat</h2><p id="error-msg"></p>
      <div style="display:flex;gap:28px"><button class="btn" data-action="boot">Coba lagi</button><button class="btn secondary" data-action="back">Kembali</button></div></div>`);

    add('title', `${this.bgHtml()}
      <div class="title-left">${logo}
        <h1 class="display stroke-text">KIJANG<br>KENCANARUN</h1>
        <div class="title-actions">
          <div class="row"><button class="btn" data-action="start">MULAI BERMAIN</button></div>
          <div class="row">${this.gestureHint()}<button class="btn secondary small" data-action="howto">CARA MAIN</button></div>
          <div class="best-chip" id="best-chip" hidden></div>
        </div>
      </div>
      <img class="hero" src="${this.a('kijang/idle_hd.webp')}" alt="Kijang Kalamarica mengedip">
      <button class="icon-btn" data-action="sound" id="sound-btn" aria-label="Suara">🔊</button>`);

    add('howto', `${this.bgHtml()}
      <div class="howto-wrap panel"><h2 class="display">Cara Main</h2>
        <div class="steps">
          <div class="step"><div class="pic"><span aria-hidden="true">↔️🙂</span></div><h3 class="display">Geser kepala</h3><p>Miringkan atau geser kepala ke kiri atau kanan untuk pindah jalur</p></div>
          <div class="step"><div class="pic"><span aria-hidden="true">🙂⬆️</span></div><h3 class="display">Lompat</h3><p>Angkat kepala atau alis dengan cepat untuk melompat</p></div>
          <div class="step"><div class="pic"><img src="${this.a('characters/coin_big.webp')}" alt=""></div><h3 class="display">Kumpulkan bunga</h3><p>Ambil bunga emas, hindari rintangan. Kamu punya 2 nyawa</p></div>
        </div>
        <div class="howto-actions">${this.gestureHint()}<button class="btn small" data-action="start">MULAI</button><button class="btn secondary small" data-action="back">KEMBALI</button></div>
      </div>`);

    add('board', `${this.bgHtml()}
      <div class="board-wrap panel"><h2 class="display">Papan Skor</h2><ol class="board" id="board-main"></ol>
        <p class="board-note" id="board-note"></p>
        <p class="privacy">📷 Foto diambil saat permainan berakhir dan hanya disimpan di perangkat ini.</p></div>`);

    add('calibrating', `<div class="veil"><h2 class="display stroke-text">Tatap layar…</h2><div class="bar" style="width:900px"><i id="calib-fill" style="width:0"></i></div></div>`);

    add('countdown', `<div class="veil" style="background:#0b0b1440"><p class="count display stroke-text" id="count-num">3</p></div>`);

    add('hud', `<div class="flash-red" id="flash"></div>
      <div class="hud-left"><img class="hud-logo" src="${this.a('ui/logo_lokacita.webp')}" alt="LOKACITA Vol.3">
        <div class="pill"><span class="lab">Skor</span><span class="val num" id="hud-score">00000</span></div></div>
      <div class="hud-sub"><div class="chip" id="hud-level" aria-label="Level">LEVEL 1</div>
        <div class="boost-meter" id="boost-meter" aria-label="Boost"><span class="display">BOOST</span><div class="bar"><i id="boost-fill"></i></div></div></div>
      <div class="toast display stroke-text" id="toast" aria-live="polite"></div>
      <div class="hud-right">
        <div class="pill" role="group" aria-label="Bunga"><img src="${this.a('characters/coin.webp')}" alt=""><span class="val num" id="hud-flowers">000</span></div>
        <div class="pill" role="group" aria-label="Nyawa"><span class="lives" id="hud-lives"></span></div></div>
      <div class="hint-bar" id="hint-bar"><div class="gesture"><span class="ico">↔️</span><span>Geser kepala = pindah jalur</span></div>
        <div class="gesture"><span class="ico">⬆️</span><span>Angkat kepala = lompat</span></div></div>`);

    add('facelost', `<div class="veil"><div class="facelost-panel panel"><h2 class="display">Wajah tidak terlihat</h2><p>Kembali ke depan layar untuk lanjut</p></div></div>`);

    add('result', `${this.bgHtml()}
      <img class="result-hero" id="result-hero" src="${this.a('kijang/gameover_hd.webp')}" alt="Kijang Kalamarica kelelahan tapi senang">
      <div class="result-panel panel">
        <h2 class="display" id="result-title">Hebat!</h2><p class="msg">Hebat! Coba lagi dan kalahkan skormu.</p>
        <div class="stats"><div class="stat"><div class="k">Skor</div><div class="v display num" id="res-score">0</div></div>
          <div class="stat"><div class="k">Bunga</div><div class="v display num" id="res-flowers">0</div></div></div>
        <div style="text-align:center" id="res-best-line"></div>
        <ol class="board" id="board-result"></ol>
        <div class="result-actions"><div class="row"><button class="btn small" data-action="retry">MAIN LAGI</button><button class="btn secondary small" data-action="menu">MENU UTAMA</button></div>
          <div class="row">${this.gestureHint()}</div><div class="auto-menu" id="auto-menu"></div><div class="privacy small">📷 Foto hanya disimpan di perangkat ini.</div></div>
      </div>`);
  }

  // ------------------------------------------------------------------ navigasi
  show(name: ScreenName): void {
    if (name !== 'title' && name !== 'howto' && name !== 'board') this.stopAttract();
    this.current = name;
    this.screens.forEach((el, k) => el.classList.toggle('on', k === name));
    if (name === 'result') this.root.querySelector<HTMLElement>('[data-screen="result"] .btn')?.focus({ preventScroll: true });
  }

  /** Layar tunggu booth: bergantian judul → cara main → papan skor. */
  startAttract(periodMs = 9000): void {
    this.stopAttract();
    const seq: ScreenName[] = ['title', 'howto', 'board'];
    this.attractIdx = 0;
    this.show('title');
    this.attractTimer = window.setInterval(() => {
      this.attractIdx = (this.attractIdx + 1) % seq.length;
      const name = seq[this.attractIdx];
      this.current = name;
      this.screens.forEach((el, k) => el.classList.toggle('on', k === name));
    }, periodMs);
  }

  stopAttract(): void {
    if (this.attractTimer) { clearInterval(this.attractTimer); this.attractTimer = 0; }
  }

  // ------------------------------------------------------------------ pembaruan data
  setBootMessage(msg: string, busy = false): void {
    this.q('#boot-msg').textContent = msg;
    this.q<HTMLButtonElement>('[data-screen="boot"] .btn').disabled = busy;
  }
  setLoadingMessage(msg: string): void { this.q('#loading-msg').textContent = msg; }
  setError(msg: string): void { this.q('#error-msg').textContent = msg; }

  setBest(best: number | null): void {
    const c = this.q('#best-chip');
    c.hidden = best === null;
    if (best !== null) c.textContent = `Skor terbaik: ${fmt(best)}`;
  }

  setCalibration(p: number): void { this.q('#calib-fill').style.width = `${Math.round(Math.min(1, Math.max(0, p)) * 100)}%`; }

  setCount(label: string): void {
    const n = this.q('#count-num');
    n.textContent = label;
    n.classList.toggle('go', !/^\d$/.test(label));
    n.style.animation = 'none';
    void n.offsetWidth;          // ulang animasi
    n.style.animation = '';
  }

  setHud(d: HudData): void {
    this.q('#hud-score').textContent = fmt(d.score, 5);
    this.q('#hud-flowers').textContent = fmt(d.flowers, 3);
    const max = d.maxLives ?? 2;
    const lives = this.q('#hud-lives');
    if (lives.childElementCount !== max) {
      lives.innerHTML = Array.from({ length: max }, () => `<img src="${this.a('ui/avatar_kijang.webp')}" alt="">`).join('');
    }
    [...lives.children].forEach((el, i) => el.classList.toggle('lost', i >= d.lives));
    if (d.level !== undefined) this.q('#hud-level').textContent = `LEVEL ${d.level}`;
    const bm = this.q('#boost-meter');
    const b = d.boost ?? 0;
    bm.classList.toggle('on', b > 0);
    this.q('#boost-fill').style.width = `${Math.round(Math.min(1, b) * 100)}%`;
  }

  /** teks besar singkat di tengah (LEVEL 3!, BOOST!) */
  toast(text: string): void {
    const t = this.q('#toast');
    t.textContent = text;
    t.classList.remove('show');
    void t.offsetWidth;
    t.classList.add('show');
  }

  showHint(on: boolean): void { this.q('#hint-bar').classList.toggle('hide', !on); }

  flashHit(): void {
    const f = this.q('#flash');
    f.classList.add('on');
    requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on')));
  }

  private boardHtml(entries: ScoreEntry[], rows: number, me = -1): string {
    return Array.from({ length: rows }, (_, i) => {
      const e = entries[i];
      if (!e) return `<li class="empty"><span class="rank display">${i + 1}</span><span></span><span class="fl">—</span><span class="sc display num">—</span></li>`;
      const av = AVATARS.includes(e.avatar as (typeof AVATARS)[number]) ? e.avatar : AVATARS[0];
      // foto pemain bila ada (sudah divalidasi sebagai data URL gambar), selain itu avatar maskot
      const media = validPhoto(e.photo) ? `<img class="photo" src="${e.photo}" alt="Foto pemain">` : `<img src="${this.a(`ui/${av}.webp`)}" alt="">`;
      return `<li class="${i === me ? 'me' : ''}"><span class="rank display">${i + 1}</span>${media}
        <span class="fl">${fmt(e.flowers)} bunga</span><span class="sc display num">${fmt(e.score)}</span></li>`;
    }).join('');
  }

  setBoard(entries: ScoreEntry[]): void {
    this.q('#board-main').innerHTML = this.boardHtml(entries, 10);
    this.q('#board-note').textContent = entries.length ? '' : 'Belum ada skor. Jadilah yang pertama!';
  }

  setResult(d: ResultData): void {
    this.q('#res-score').textContent = fmt(d.score);
    this.q('#res-flowers').textContent = fmt(d.flowers);
    this.q('#result-title').textContent = d.isBest ? 'Rekor baru!' : 'Permainan Selesai';
    this.q('#res-best-line').innerHTML = d.isBest
      ? `<span class="badge-best">Skor terbaik baru!</span>`
      : d.best !== null ? `<span class="badge-best" style="background:var(--brand-blue)">Skor terbaik: ${fmt(d.best)}</span>` : '';
    this.q('#board-result').innerHTML = this.boardHtml(d.board, 5, d.me);
    const hero = this.q<HTMLImageElement>('#result-hero');
    hero.src = this.a(d.isBest ? 'ui/sticker_party.webp' : 'kijang/gameover_hd.webp');
    hero.style.height = d.isBest ? '700px' : '900px';
    hero.style.left = d.isBest ? '140px' : '20px';
    hero.style.bottom = d.isBest ? '120px' : '20px';
  }

  setSound(on: boolean): void {
    const b = this.q('#sound-btn');
    b.textContent = on ? '🔊' : '🔇';
    b.setAttribute('aria-pressed', String(!on));
  }

  setAutoMenu(seconds: number | null): void {
    this.q('#auto-menu').textContent = seconds === null ? '' : `Kembali ke menu dalam ${seconds} detik`;
  }

  private q<T extends HTMLElement = HTMLElement>(sel: string): T {
    const el = this.root.querySelector<T>(sel);
    if (!el) throw new Error('elemen UI tidak ditemukan: ' + sel);
    return el;
  }
}
