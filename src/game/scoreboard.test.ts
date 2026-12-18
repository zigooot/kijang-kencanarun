import { describe, expect, it } from 'vitest';
import { AVATARS, MAX_PHOTO_CHARS, Scoreboard, validPhoto, type StorageLike } from './scoreboard';

function mem(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

describe('Scoreboard', () => {
  it('kosong: best null, top kosong', () => {
    const s = new Scoreboard(mem());
    expect(s.best()).toBeNull();
    expect(s.top()).toEqual([]);
  });
  it('urut menurun, peringkat benar, isBest hanya bila mengalahkan rekor', () => {
    const s = new Scoreboard(mem(), () => 0);
    expect(s.add(100, 5, 1)).toMatchObject({ rank: 1, isBest: true });
    expect(s.add(300, 9, 2)).toMatchObject({ rank: 1, isBest: true });
    expect(s.add(200, 1, 3)).toMatchObject({ rank: 2, isBest: false });
    expect(s.top().map((e) => e.score)).toEqual([300, 200, 100]);
    expect(s.best()).toBe(300);
  });
  it('skor sama: yang lebih dulu tetap di atas', () => {
    const s = new Scoreboard(mem());
    s.add(50, 0, 1);
    const r = s.add(50, 0, 2);
    expect(r.rank).toBe(2);
    expect(r.isBest).toBe(false);
  });
  it('hanya 10 teratas; skor rendah di luar papan tidak punya peringkat', () => {
    const s = new Scoreboard(mem());
    for (let i = 1; i <= 10; i++) s.add(i * 100, 0, i);
    expect(s.add(10, 0, 99).rank).toBeNull();
    expect(s.top()).toHaveLength(10);
    expect(s.top()[9].score).toBe(100);
  });
  it('skor 0 tidak disimpan dan tidak mendapat peringkat', () => {
    const s = new Scoreboard(mem());
    expect(s.add(0, 0).rank).toBeNull();
    expect(s.best()).toBeNull();
  });
  it('tersimpan dan terbaca ulang; data rusak diabaikan', () => {
    const m = mem();
    new Scoreboard(m).add(777, 3, 5);
    expect(new Scoreboard(m).best()).toBe(777);
    m.setItem('kk-scoreboard-v1', '{rusak');
    expect(new Scoreboard(m).top()).toEqual([]);
  });
  it('avatar dipilih dari daftar maskot', () => {
    const s = new Scoreboard(mem(), () => 0.99);
    expect(AVATARS).toContain(s.add(10, 0).entry.avatar);
  });
  it('clear menghapus semuanya', () => {
    const m = mem();
    const s = new Scoreboard(m);
    s.add(10, 0);
    s.clear();
    expect(s.best()).toBeNull();
    expect(m.data.size).toBe(0);
  });
});

describe('Scoreboard — foto pemain', () => {
  const PHOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
  it('validPhoto hanya menerima data URL gambar base64 yang wajar', () => {
    expect(validPhoto(PHOTO)).toBe(true);
    expect(validPhoto('data:image/webp;base64,UklGRg==')).toBe(true);
    for (const bad of ['', 'http://x/y.jpg', 'data:text/html;base64,PHNjcmlwdD4=', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/jpeg;base64,abc"onerror="x', null, 5, undefined]) expect(validPhoto(bad)).toBe(false);
    expect(validPhoto('data:image/jpeg;base64,' + 'A'.repeat(MAX_PHOTO_CHARS))).toBe(false);
  });
  it('foto ikut tersimpan, terbaca ulang, dan tetap ada setelah urutan berubah', () => {
    const m = mem();
    const s = new Scoreboard(m);
    s.add(100, 1, 1, PHOTO);
    s.add(300, 2, 2);
    expect(s.top()[0].photo).toBeUndefined();
    expect(s.top()[1].photo).toBe(PHOTO);
    expect(new Scoreboard(m).top()[1].photo).toBe(PHOTO);
  });
  it('foto tidak valid dibuang (juga yang disusupkan lewat localStorage)', () => {
    const m = mem();
    const s = new Scoreboard(m);
    expect(s.add(50, 0, 1, 'javascript:alert(1)').entry.photo).toBeUndefined();
    m.setItem('kk-scoreboard-v1', JSON.stringify([{ score: 9, flowers: 0, avatar: 'avatar_raja', at: 1, photo: 'x" onerror="alert(1)' }]));
    const t = new Scoreboard(m).top();
    expect(t).toHaveLength(1);
    expect(t[0].photo).toBeUndefined();
  });
  it('clear menghapus foto juga', () => {
    const m = mem();
    const s = new Scoreboard(m);
    s.add(10, 0, 1, PHOTO); s.clear();
    expect(m.data.size).toBe(0);
  });
});
