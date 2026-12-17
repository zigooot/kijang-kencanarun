import { GameUI, type ScreenName } from './ui';
import { fitArtboard } from './artboard';
import { AVATARS, type ScoreEntry } from '../game/scoreboard';

const ui = new GameUI(document.getElementById('ui')!, import.meta.env.BASE_URL);
fitArtboard(document.getElementById('viewport')!, document.getElementById('artboard')!);

const board: ScoreEntry[] = [4820, 3910, 3355, 2740, 2105, 1630, 1240, 880].map((score, i) => ({
  score, flowers: Math.round(score / 70), avatar: AVATARS[i % AVATARS.length], at: i,
}));
ui.setBoard(board);
ui.setBest(board[0].score);
ui.setHud({ score: 1240, flowers: 34, lives: 1 });
ui.setCalibration(0.6);
ui.setCount('3');
ui.setError('Aset tidak dapat dimuat. Periksa file permainan lalu coba lagi.');
ui.setResult({ score: 2105, flowers: 30, best: 4820, isBest: false, me: 4, board });
ui.setAutoMenu(10);

const names: ScreenName[] = ['boot', 'loading', 'error', 'title', 'howto', 'board', 'calibrating', 'countdown', 'hud', 'facelost', 'result'];
const nav = document.getElementById('nav')!;
const go = (n: string) => {
  if (n === 'result-best') {
    ui.setResult({ score: 5200, flowers: 61, best: 5200, isBest: true, me: 0, board: [{ score: 5200, flowers: 61, avatar: AVATARS[1], at: 99 }, ...board] });
    ui.show('result');
  } else if (n === 'countdown-go') { ui.setCount('MULAI!'); ui.show('countdown'); }
  else { if (n === 'countdown') ui.setCount('3'); ui.show(n as ScreenName); }
  history.replaceState(null, '', `?screen=${n}`);
};
for (const n of [...names, 'result-best', 'countdown-go']) {
  const b = document.createElement('button');
  b.textContent = n;
  b.onclick = () => go(n);
  nav.appendChild(b);
}
const q = new URLSearchParams(location.search);
if (q.has('nonav')) document.body.classList.add('hidenav');
go(q.get('screen') ?? 'title');
