const SFX = ['detect', 'go', 'jump', 'land', 'lane', 'countdown', 'pause', 'coin', 'coin_big', 'hit', 'life_lost', 'gameover', 'highscore', 'boost', 'boost_end', 'levelup', 'smash'] as const;
export type SfxName = (typeof SFX)[number];

export class AudioBus {
  private sfx = new Map<string, HTMLAudioElement>();
  private music: HTMLAudioElement;
  muted: boolean;

  constructor(base: string) {
    for (const n of SFX) {
      const a = new Audio(`${base}audio/sfx/sfx_${n}.wav`);
      a.preload = 'auto';
      this.sfx.set(n, a);
    }
    this.music = new Audio(`${base}audio/music_gamelan.mp3`);
    this.music.loop = true;
    this.music.volume = 0.32;
    this.muted = localStorage.getItem('kk-muted') === '1';
  }

  play(n: SfxName, vol = 0.6): void {
    if (this.muted) return;
    const a = this.sfx.get(n);
    if (!a) return;
    const c = a.cloneNode() as HTMLAudioElement;
    c.volume = vol;
    void c.play().catch(() => undefined);
  }

  startMusic(): void {
    if (!this.muted) void this.music.play().catch(() => undefined);
  }

  setMuted(m: boolean): void {
    this.muted = m;
    localStorage.setItem('kk-muted', m ? '1' : '0');
    if (m) this.music.pause(); else this.startMusic();
  }

  duck(on: boolean): void { this.music.volume = on ? 0.14 : 0.32; }
}
