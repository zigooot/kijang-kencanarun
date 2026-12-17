import {
  defaultConfig,
  type FaceSample,
  type Lane,
  type MapperConfig,
  type MapperEvent,
  type MapperState,
  type Mode,
} from './types';

/**
 * Mengubah sampel wajah menjadi aksi game: geser lane, lompat, mulai (angguk/jempol).
 * Murni (tanpa DOM) supaya bisa diuji tanpa kamera.
 */
export class InputMapper {
  cfg: MapperConfig;
  mode: Mode = 'menu';
  lane: Lane = 0;

  private baseX = 0;
  private baseY = 0;
  private baseFw = 1;
  private basePitch = 0;
  private hasBase = false;
  private menuInit = false;

  private calibStart = 0;
  private calibSum = { x: 0, y: 0, fw: 0, p: 0, n: 0 };

  private dx = 0;
  private dy = 0;
  private pitchDev = 0;
  private ySmoothed = 0;
  private hist: { t: number; y: number }[] = [];
  private lastJump = -1e9;
  private lastBrowHigh = false;

  private nodArmedAt = -1;
  private lastNod = -1e9;
  private thumbSince = -1;
  private thumbFired = false;

  private lastFound = -1;
  private everSeen = false;

  constructor(cfg: Partial<MapperConfig> = {}) {
    this.cfg = { ...defaultConfig, ...cfg };
  }

  /** Titik netral hasil kalibrasi (px frame kamera), null bila belum dikalibrasi. */
  baseline(): { x: number; y: number; fw: number } | null {
    return this.hasBase ? { x: this.baseX, y: this.baseY, fw: this.baseFw } : null;
  }

  state(): MapperState {
    const calib =
      this.mode === 'calibrating' ? Math.min(1, (this.lastT - this.calibStart) / this.cfg.calibrationMs) : this.hasBase ? 1 : 0;
    return { mode: this.mode, lane: this.lane, dx: this.dx, dy: this.dy, pitchDev: this.pitchDev, calib };
  }

  private lastT = 0;

  /** Kembali ke menu (mis. setelah game over). */
  toMenu(): void {
    this.mode = 'menu';
    this.menuInit = false;
    this.lane = 0;
    this.resetGestures();
  }

  /** Langsung bermain tanpa kalibrasi wajah (mode keyboard cadangan). */
  forcePlaying(): void {
    this.mode = 'playing';
    this.lane = 0;
    this.resetGestures();
  }

  /** Mulai kalibrasi ulang tanpa lewat menu (tombol operator). */
  recalibrate(t: number): void {
    this.mode = 'calibrating';
    this.beginCalib(t);
  }

  private resetGestures(): void {
    this.nodArmedAt = -1;
    this.thumbSince = -1;
    this.thumbFired = false;
    this.hist = [];
  }

  private beginCalib(t: number): void {
    this.calibStart = t;
    this.calibSum = { x: 0, y: 0, fw: 0, p: 0, n: 0 };
    this.lane = 0;
    this.dx = 0;
    this.dy = 0;
  }

  update(s: FaceSample): MapperEvent[] {
    const ev: MapperEvent[] = [];
    this.lastT = s.t;

    if (!s.found || s.fw <= 0) {
      this.onFaceLost(s.t, ev);
      return ev;
    }
    if (this.mode === 'paused') {
      this.mode = 'playing';
      this.hist = [];
      ev.push({ type: 'resumed' });
    }
    this.lastFound = s.t;
    this.everSeen = true;

    switch (this.mode) {
      case 'menu':
        this.updateMenu(s, ev);
        break;
      case 'calibrating':
        this.updateCalib(s, ev);
        break;
      case 'playing':
        this.updatePlaying(s, ev);
        break;
    }
    return ev;
  }

  private onFaceLost(t: number, ev: MapperEvent[]): void {
    this.thumbSince = -1;
    this.nodArmedAt = -1;
    if (!this.everSeen) return;
    const gone = t - this.lastFound;
    if ((this.mode === 'playing' || this.mode === 'calibrating') && gone > this.cfg.facePauseMs) {
      if (this.mode === 'playing') {
        this.mode = 'paused';
        ev.push({ type: 'paused' });
      } else {
        this.mode = 'menu';
        this.menuInit = false;
      }
    }
    if (this.mode === 'paused' && gone > this.cfg.faceAbandonMs) {
      this.mode = 'menu';
      this.menuInit = false;
      this.lane = 0;
      this.resetGestures();
      ev.push({ type: 'abandoned' });
    }
  }

  // ------------------------------------------------------------ menu: angguk / jempol
  private updateMenu(s: FaceSample, ev: MapperEvent[]): void {
    // baseline pitch beradaptasi pelan selagi pemain diam di menu
    if (!this.menuInit) {
      this.basePitch = s.pitch;
      this.menuInit = true;
    }
    const dev = s.pitch - this.basePitch;
    this.pitchDev = dev;

    if (this.nodArmedAt < 0) {
      this.basePitch += (s.pitch - this.basePitch) * 0.02;
      if (Math.abs(dev) > this.cfg.nodDeg && s.t - this.lastNod > this.cfg.nodCooldownMs) this.nodArmedAt = s.t;
    } else if (s.t - this.nodArmedAt > this.cfg.nodMaxMs) {
      this.nodArmedAt = -1;          // terlalu lama: bukan angguk, hanya menunduk/menoleh
      this.basePitch = s.pitch;
    } else if (Math.abs(dev) < this.cfg.nodDeg * 0.5) {
      this.nodArmedAt = -1;
      this.lastNod = s.t;
      this.startCalibration(s.t, 'nod', ev);
      return;
    }

    if (s.thumbUp) {
      if (this.thumbSince < 0) this.thumbSince = s.t;
      if (!this.thumbFired && s.t - this.thumbSince >= this.cfg.thumbHoldMs) {
        this.thumbFired = true;
        this.startCalibration(s.t, 'thumb', ev);
      }
    } else {
      this.thumbSince = -1;
      this.thumbFired = false;
    }
  }

  private startCalibration(t: number, via: 'nod' | 'thumb', ev: MapperEvent[]): void {
    this.mode = 'calibrating';
    this.beginCalib(t);
    this.resetGestures();
    ev.push({ type: 'start', via });
  }

  // ------------------------------------------------------------ kalibrasi
  private updateCalib(s: FaceSample, ev: MapperEvent[]): void {
    const c = this.calibSum;
    c.x += s.nx; c.y += s.ny; c.fw += s.fw; c.p += s.pitch; c.n += 1;
    if (s.t - this.calibStart >= this.cfg.calibrationMs && c.n >= 5) {
      this.baseX = c.x / c.n;
      this.baseY = c.y / c.n;
      this.baseFw = c.fw / c.n;
      this.basePitch = c.p / c.n;
      this.hasBase = true;
      this.mode = 'playing';
      this.ySmoothed = 0;
      this.hist = [];
      this.lastJump = s.t;           // cegah lompat palsu tepat setelah kalibrasi
      ev.push({ type: 'calibrated' });
    }
  }

  // ------------------------------------------------------------ bermain: geser + lompat
  private updatePlaying(s: FaceSample, ev: MapperEvent[]): void {
    const k = this.cfg.smooth;
    const rawX = (s.nx - this.baseX) / this.baseFw;
    const rawY = (s.ny - this.baseY) / this.baseFw;
    this.dx += (rawX - this.dx) * k;
    this.dy += (rawY - this.dy) * k;
    this.pitchDev = s.pitch - this.basePitch;

    // lane dengan histeresis
    let lane: Lane = this.lane;
    if (this.lane === 0) {
      if (this.dx > this.cfg.laneEnter) lane = 1;
      else if (this.dx < -this.cfg.laneEnter) lane = -1;
    } else if (this.lane === 1) {
      if (this.dx < this.cfg.laneExit) lane = 0;
    } else if (this.dx > -this.cfg.laneExit) {
      lane = 0;
    }
    if (lane !== this.lane) {
      this.lane = lane;
      ev.push({ type: 'lane', lane });
    }

    // lompat: kepala naik cepat (y mengecil) dalam jendela waktu
    this.ySmoothed += (rawY - this.ySmoothed) * 0.7;
    this.hist.push({ t: s.t, y: this.ySmoothed });
    const cut = s.t - this.cfg.jumpWindowMs;
    while (this.hist.length > 1 && this.hist[0].t < cut) this.hist.shift();
    let maxY = -Infinity;
    for (const h of this.hist) if (h.y > maxY) maxY = h.y;
    const rise = maxY - this.ySmoothed;
    const cooled = s.t - this.lastJump > this.cfg.jumpCooldownMs;
    if (cooled && rise >= this.cfg.jumpRise) {
      this.lastJump = s.t;
      this.hist = [];
      ev.push({ type: 'jump', via: 'rise' });
    }

    // lompat: alis diangkat (tepi naik)
    const browHigh = s.browUp >= this.cfg.browJump;
    if (browHigh && !this.lastBrowHigh && cooled && s.t - this.lastJump > this.cfg.jumpCooldownMs) {
      this.lastJump = s.t;
      ev.push({ type: 'jump', via: 'brow' });
    }
    this.lastBrowHigh = browHigh;
  }
}
