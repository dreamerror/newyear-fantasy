import { rnd, screen, W, panel, sprite, dim, white, line, red, area } from './core.js';
let audio,
  muted = false,
  beat = 0,
  nextBeat = 0;
try {
  muted = localStorage.getItem('nyf.mute') === '1';
} catch {}
function unlock() {
  if (!window.AudioContext) return;
  if (!audio) audio = new AudioContext();
  if (audio.state === 'suspended') audio.resume();
}
function tone(hz, len, kind = 'triangle', v = 0.08, delay = 0, end = hz) {
  if (!audio || muted) return;
  const at = audio.currentTime + delay,
    amp = audio.createGain(),
    o = audio.createOscillator();
  o.type = kind;
  o.frequency.setValueAtTime(hz, at);
  o.frequency.exponentialRampToValueAtTime(end, at + len);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(v, at + 0.009);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(amp);
  amp.connect(audio.destination);
  o.start(at);
  o.stop(at + len + 0.01);
}
function sfx(id) {
  if (!audio || muted) return;
  switch (id) {
    case 'move':
      tone(800, 0.08, 'square', 0.027, 0, 1050);
      break;
    case 'ok':
      tone(620, 0.12, 'square', 0.034);
      tone(950, 0.16, 'triangle', 0.1, 0.06);
      break;
    case 'hit':
      tone(170, 0.2, 'sawtooth', 0.09, 0, 33);
      tone(560, 0.07, 'square', 0.04, 0, 70);
      break;
    case 'crit':
      tone(1600, 0.3, 'square', 0.055, 0, 90);
      tone(220, 0.45, 'sawtooth', 0.11, 0, 30);
      break;
    case 'boom':
      for (let i = 0; i < 18; i++)
        tone(80 + rnd(180), 0.45 + Math.random() * 0.55, 'sawtooth', 0.044, i * 0.018, 26);
      tone(1700, 0.48, 'square', 0.04, 0, 40);
      break;
    case 'bad':
      tone(280, 0.24, 'square', 0.04, 0, 106);
      break;
    default: {
      let notes = {
        heal: [523, 784, 1047, 1319],
        win: [392, 523, 659, 587, 784, 988, 1175, 1047],
        chest: [587, 740, 880, 1175],
        bell: [659, 988, 1318],
      }[id] || [780];
      notes.forEach((f, i) => {
        tone(f, i === notes.length - 1 ? 1.35 : 0.46, 'triangle', 0.17, i * 0.122);
        tone(f / 2, 0.45, 'square', 0.03, i * 0.122);
      });
      nextBeat = audio.currentTime + notes.length * 0.13 + 1;
    }
  }
}
function music() {
  if (!audio || muted || audio.currentTime < nextBeat || document.hidden) return;
  const fight = ['battle', 'qte', 'effect'].includes(screen),
    n = beat++ % 32;
  const root = (fight ? [146.83, 155.56, 130.81, 110] : [196, 146.83, 164.81, 130.81])[n >> 3];
  nextBeat = audio.currentTime + (fight ? 0.198 : 0.36);
  if (n % 4 === 0) tone(root / 2, 1.25, 'triangle', 0.09);
  const step = (fight ? [0, 7, 12, 3, 7, 12, 15, 7] : [12, 19, 24, 26, 19, 28, 24, 19])[n % 8];
  const f = root * 2 ** ((step - (n >> 3 === 2 && step === 28 ? 1 : 0)) / 12);
  if (fight || n % 8 !== 7) tone(f, fight ? 0.31 : 1.55, 'triangle', 0.055);
  if (!fight && n % 4 === 2) tone(f * 2, 1.2, 'sine', 0.019, 0.05);
}
function muteButton() {
  const x = W - 35,
    y = 9;
  panel(x, y, 26, 21);
  sprite(
    [
      '....w......',
      '...ww..w...',
      '..www...w..',
      'wwwww.w..w.',
      'wwwww..w.w.',
      'wwwww..w.w.',
      'wwwww.w..w.',
      '..www...w..',
      '...ww..w...',
      '....w......',
    ],
    { w: muted ? dim : white },
    x + 8,
    y + 5,
  );
  if (muted) line(x + 6, y + 16, x + 18, y + 4, red, 2);
  area(x, y, 26, 21, () => {
    muted = !muted;
    try {
      localStorage.setItem('nyf.mute', muted ? '1' : '0');
    } catch {}
    if (muted) audio?.suspend();
    else {
      unlock();
      sfx('ok');
    }
  });
}
export { sfx, muted, unlock, music, muteButton };
