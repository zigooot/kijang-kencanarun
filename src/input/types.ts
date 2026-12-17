/** Satu sampel dari pelacak wajah per frame. Satuan posisi: piksel pada frame kamera penuh. */
export interface FaceSample {
  /** waktu dalam ms (performance.now) */
  t: number;
  found: boolean;
  /** x hidung, sudah dicerminkan (kanan pemain = nilai lebih besar) */
  nx: number;
  ny: number;
  /** lebar wajah (px), dipakai sebagai satuan normalisasi */
  fw: number;
  /** sudut kepala (derajat) dari matriks transformasi; 0 bila tidak ada */
  pitch: number;
  yaw: number;
  /** blendshape browInnerUp 0..1 */
  browUp: number;
  /** isyarat jempol terbaca pada frame ini */
  thumbUp: boolean;
}

export type Lane = -1 | 0 | 1;

export type Mode = 'menu' | 'calibrating' | 'playing' | 'paused';

export type MapperEvent =
  | { type: 'start'; via: 'nod' | 'thumb' }
  | { type: 'calibrated' }
  | { type: 'jump'; via: 'rise' | 'brow' }
  | { type: 'lane'; lane: Lane }
  | { type: 'paused' }
  | { type: 'resumed' }
  | { type: 'abandoned' };

export interface MapperState {
  mode: Mode;
  lane: Lane;
  /** pergeseran horizontal ternormalisasi (satuan lebar wajah), sudah dihaluskan */
  dx: number;
  /** pergeseran vertikal ternormalisasi, positif = turun */
  dy: number;
  pitchDev: number;
  /** progres kalibrasi 0..1 */
  calib: number;
}

export interface MapperConfig {
  laneEnter: number;       // |dx| untuk pindah lane (satuan lebar wajah)
  laneExit: number;        // |dx| untuk kembali ke tengah (histeresis)
  smooth: number;          // 0..1, makin besar makin responsif
  jumpRise: number;        // kenaikan kepala (satuan lebar wajah) dalam jendela waktu
  jumpWindowMs: number;
  jumpCooldownMs: number;
  browJump: number;        // ambang blendshape alis
  nodDeg: number;          // simpangan pitch minimal
  nodMaxMs: number;        // nod harus kembali dalam waktu ini
  nodCooldownMs: number;
  thumbHoldMs: number;
  calibrationMs: number;
  facePauseMs: number;     // wajah hilang selama ini -> pause
  faceAbandonMs: number;   // wajah hilang selama ini -> kembali ke menu
}

export const defaultConfig: MapperConfig = {
  laneEnter: 0.30,
  laneExit: 0.18,
  smooth: 0.55,
  jumpRise: 0.16,
  jumpWindowMs: 260,
  jumpCooldownMs: 650,
  browJump: 0.6,
  nodDeg: 9,
  nodMaxMs: 1100,
  nodCooldownMs: 1500,
  thumbHoldMs: 500,
  calibrationMs: 1200,
  facePauseMs: 1000,
  faceAbandonMs: 8000,
};
