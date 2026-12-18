export const AVATARS = ['avatar_raja', 'avatar_kijang', 'avatar_raja_kera', 'avatar_gajah', 'avatar_garuda', 'avatar_kijang_kedip'] as const;

export interface ScoreEntry {
  score: number;
  flowers: number;
  /** avatar maskot, dipakai bila tidak ada foto pemain */
  avatar: string;
  /** epoch ms */
  at: number;
  /** foto pemain (data URL JPEG/WebP kecil), hanya tersimpan di perangkat ini */
  photo?: string;
}

const PHOTO_RE = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
export const MAX_PHOTO_CHARS = 60000;

/** Hanya data URL gambar base64 yang wajar yang dianggap foto (data dari localStorage tidak dipercaya begitu saja). */
export function validPhoto(p: unknown): p is string {
  return typeof p === 'string' && p.length <= MAX_PHOTO_CHARS && PHOTO_RE.test(p);
}

export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

const KEY = 'kk-scoreboard-v1';
const MAX = 10;

/** Papan skor lokal di perangkat booth. Tanpa nama: tiap entri memakai avatar maskot. */
export class Scoreboard {
  private entries: ScoreEntry[] = [];

  constructor(private store: StorageLike, private rand: () => number = Math.random) {
    this.load();
  }

  private load(): void {
    try {
      const raw = JSON.parse(this.store.getItem(KEY) ?? '[]') as unknown;
      if (Array.isArray(raw)) {
        this.entries = raw
          .filter((e): e is ScoreEntry => typeof e?.score === 'number' && typeof e?.at === 'number')
          .map((e) => (validPhoto(e.photo) ? e : { ...e, photo: undefined }))
          .sort((a, b) => b.score - a.score || a.at - b.at)
          .slice(0, MAX);
      }
    } catch {
      this.entries = [];
    }
  }

  private save(): void {
    try {
      this.store.setItem(KEY, JSON.stringify(this.entries));
    } catch {
      /* penyimpanan penuh/diblokir: papan skor hanya berlaku selama sesi */
    }
  }

  top(n = MAX): ScoreEntry[] {
    return this.entries.slice(0, n);
  }

  /** Skor tertinggi yang benar-benar tersimpan; null bila belum ada. */
  best(): number | null {
    return this.entries.length ? this.entries[0].score : null;
  }

  /** Tambah hasil main. Mengembalikan peringkat (1..MAX) bila masuk papan, atau null. */
  add(score: number, flowers: number, now = Date.now(), photo?: string): { rank: number | null; entry: ScoreEntry; isBest: boolean } {
    const entry: ScoreEntry = {
      score: Math.max(0, Math.round(score)),
      flowers: Math.max(0, Math.round(flowers)),
      avatar: AVATARS[Math.floor(this.rand() * AVATARS.length) % AVATARS.length],
      at: now,
      ...(validPhoto(photo) ? { photo } : {}),
    };
    const prevBest = this.best();
    this.entries.push(entry);
    this.entries.sort((a, b) => b.score - a.score || a.at - b.at);
    const idx = this.entries.indexOf(entry);
    const rank = idx >= 0 && idx < MAX ? idx + 1 : null;
    this.entries = this.entries.slice(0, MAX);
    if (entry.score > 0) this.save();
    else this.entries = this.entries.filter((e) => e !== entry);
    return { rank: entry.score > 0 ? rank : null, entry, isBest: entry.score > 0 && (prevBest === null || entry.score > prevBest) };
  }

  clear(): void {
    this.entries = [];
    this.store.removeItem(KEY);
  }
}
