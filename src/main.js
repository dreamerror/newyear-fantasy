import {
  dirs,
  screen,
  move,
  cursor,
  held,
  W,
  H,
  canvas,
  hit,
  select,
  beginFrame,
  noticeEnd,
  t,
  width,
  notice,
  panel,
  X,
  txt,
  gold,
  resize,
} from './core.js';
import { sfx, muted, unlock, music, muteButton } from './audio.js';
import { titlePick, options, back, title, game, drawTitle, drawChoice } from './state.js';
import {
  walk,
  interact,
  pauseWorld,
  enterWorld,
  advance,
  circuitKey,
  puzzleKey,
  hint,
  mapClick,
  updateWorld,
  drawWorld,
  drawMap,
  drawTalk,
  drawCircuit,
  drawPuzzle,
  drawEnding,
} from './world.js';
import { battleKey, drawBattle } from './battle.js';
import { setupDebug, debugOpen, toggleDebug } from './debug.js';
import { setupTouch, releaseTouch, updateTouch } from './touch.js';
const keys = {
  ArrowUp: '↑',
  KeyW: '↑',
  ArrowRight: '→',
  KeyD: '→',
  ArrowDown: '↓',
  KeyS: '↓',
  ArrowLeft: '←',
  KeyA: '←',
  Enter: 'ok',
  Space: 'ok',
  KeyE: 'ok',
  Escape: 'back',
  KeyM: 'back',
  KeyZ: 'ok',
  KeyX: 'back',
};

function input(k) {
  const d = dirs.indexOf(k),
    delta = d === 0 || d === 3 ? -1 : 1;
  if (k === 'ok') sfx('ok');
  switch (screen) {
    case 'title':
      if (d >= 0) move(delta, 3);
      else if (k === 'ok') titlePick(cursor);
      break;
    case 'choice':
      if (d >= 0) move(delta, options.length);
      else if (k === 'ok') options[cursor][1]();
      else if (k === 'back') back?.();
      break;
    case 'world':
      if (d >= 0) walk(d);
      else if (k === 'ok') interact();
      else pauseWorld();
      break;
    case 'map':
      enterWorld();
      break;
    case 'talk':
      if (d < 0) advance();
      break;
    case 'circuit':
      circuitKey(k);
      break;
    case 'puzzle':
      puzzleKey(k);
      break;
    case 'ending':
      if (d < 0) title();
      break;
    default:
      battleKey(k);
  }
}
function press(k) {
  if (debugOpen()) return;
  if (!muted) unlock();
  if (screen === 'world' && dirs.includes(k)) held.add(k);
  input(k);
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'F9' || (e.shiftKey && e.code === 'KeyD')) {
    e.preventDefault();
    if (!e.repeat) {
      release();
      toggleDebug();
    }
    return;
  }
  if (debugOpen()) return;
  if (e.code === 'KeyH' && screen === 'circuit') {
    hint();
    return;
  }
  const k = keys[e.code];
  if (!k) return;
  e.preventDefault();
  if (e.repeat) return;
  press(k);
});
window.addEventListener('keyup', (e) => held.delete(keys[e.code]));
function release() {
  releaseTouch();
  held.clear();
}
window.addEventListener('blur', release);

window.addEventListener('pointercancel', release);
function coords(e) {
  const rect = canvas.getBoundingClientRect();
  return [((e.clientX - rect.left) * W) / rect.width, ((e.clientY - rect.top) * H) / rect.height];
}
canvas.onpointerdown = (e) => {
  if (!muted) unlock();
  const [x, y] = coords(e),
    a = hit(x, y);
  if (a) {
    if (a.hover != null) select(a.hover);
    sfx('ok');
    a.fn();
    return;
  }
  if (screen === 'world') mapClick(x, y);
  else if (['talk', 'victory', 'defeat'].includes(screen)) input('ok');
};
canvas.onpointermove = (e) => {
  const a = hit(...coords(e));
  canvas.style.cursor = a || screen === 'world' ? 'pointer' : 'default';
  if (e.pointerType === 'mouse' && a?.hover != null && cursor !== a.hover) {
    select(a.hover);
    sfx('move');
  }
};
let lastTime = 0;
function render(now) {
  let dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (debugOpen()) dt = 0;
  beginFrame(dt);
  if (game) game.minutes += dt / 60;
  music();
  switch (screen) {
    case 'title':
      drawTitle();
      break;
    case 'choice':
      drawChoice();
      break;
    case 'world':
      if (!debugOpen()) updateWorld();
      drawWorld();
      break;
    case 'map':
      drawMap();
      break;
    case 'talk':
      drawTalk();
      break;
    case 'circuit':
      drawCircuit();
      break;
    case 'puzzle':
      drawPuzzle();
      break;
    case 'ending':
      drawEnding();
      break;
    default:
      drawBattle();
  }
  muteButton();
  updateTouch();
  if (noticeEnd > t) {
    let w = width(notice) + 24;
    const top = ['battle', 'effect', 'qte'].includes(screen) ? 35 : 9;
    panel(X - (w >> 1), top, w, 22);
    txt(notice, X, top + 7, gold, 1, 'center');
  }
  requestAnimationFrame(render);
}
resize();
window.addEventListener('resize', resize);
title();
setupTouch(press);
setupDebug();
requestAnimationFrame(render);
