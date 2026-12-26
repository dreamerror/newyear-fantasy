import { held, screen, toast } from './core.js';
import { game, testing, beginTest, endTest, newGame, setGame, restore } from './state.js';
import { maps, intro, arrivals, chats, afterBoss } from './story.js';
import { taskIds, dialogueType, enterWorld, talk, ending } from './world.js';
import { startFight, startArena, instantWin } from './battle.js';
import { muted, unlock, sfx } from './audio.js';

function inFight() {
  return ['battle', 'effect', 'qte'].includes(screen) || (screen === 'talk' && dialogueType === 'fight');
}

function testStory() {
  if (!game || game.arena) {
    setGame(newGame());
    enterWorld();
  }
}

function collectChimes(n) {
  for (let i = 1; i <= n; i++) {
    for (const id of taskIds[i]) game.flags[id] = true;
    game.flags['boss' + i] = true;
  }
}

function warp(map, boss, withIntro) {
  testStory();
  const start = map ? maps[map].objects.find((o) => o.type === 'exit' && o.arg === map - 1) : null;
  const guard = maps[map].objects.find((o) => o.id === 'boss' + map);
  game.map = map;
  game.x = boss ? guard.x : (start?.x ?? 12);
  game.y = boss ? guard.y + 1 : start ? start.y - 1 : 12;
  delete game.flags.end;
  delete game.scene;
  enterWorld();
  if (boss) {
    // Replays remain available even after this boss has been defeated.
    collectChimes(map - 1);
    for (const id of taskIds[map]) game.flags[id] = true;
    delete game.flags[guard.id];
    restore();
    if (withIntro) talk(chats[guard.id], () => startFight(guard));
    else startFight(guard);
  } else if (withIntro) talk(map ? arrivals[map] : intro);
}

function runTest(command, withIntro = false, floor = 1) {
  if (command === 'win' && !inFight()) return;
  if (command === 'arena' && (!Number.isSafeInteger(floor) || floor < 1 || floor > 9999)) return;
  beginTest();
  toast('');
  if (command.startsWith('map-')) return warp(Number(command.slice(4)), false, withIntro);
  if (command.startsWith('boss-')) return warp(Number(command.slice(5)), true, withIntro);
  switch (command) {
    case 'win':
      instantWin();
      break;
    case 'heal':
      if (!game) testStory();
      restore();
      sfx('heal');
      toast('ОЗ и заряды полностью восстановлены');
      break;
    case 'power':
      testing.damage = testing.damage ? 0 : 1000;
      toast(testing.damage ? 'Отряд получает +1000 к урону' : 'Обычный урон');
      break;
    case 'chimes':
      testStory();
      collectChimes(3);
      sfx('bell');
      toast('Удары часов 3/3. Подарок ждёт в башне');
      break;
    case 'epilogue':
      warp(3, false, false);
      collectChimes(3);
      game.x = 16;
      game.y = 5;
      talk(afterBoss[3], ending);
      break;
    case 'gift':
      ending();
      break;
    case 'arena':
      startArena(floor);
      break;
  }
}

const debugPanel = document.getElementById?.('debug');
const testTab = document.getElementById?.('test-tab');
function debugOpen() {
  return !!debugPanel?.open;
}
function toggleDebug() {
  held.clear();
  if (debugOpen()) {
    debugPanel.close();
    return;
  }
  debugPanel.querySelector('[data-test="win"]').disabled = !inFight();
  const boost = debugPanel.querySelector('[data-test="power"]');
  boost.setAttribute('aria-pressed', String(!!testing.damage));
  boost.textContent = testing.damage ? 'Убрать +1000' : '+1000 урона';
  debugPanel.querySelector('#end-test').hidden = !testing.slots;
  debugPanel.querySelector('#chimes').textContent = [1, 2, 3].filter((n) => game?.flags['boss' + n]).length + '/3';
  debugPanel.showModal();
  debugPanel.scrollTop = 0;
}
function setupDebug(release) {
  if (!debugPanel) return;
  const local = location.protocol === 'file:' ||
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (!local) {
    debugPanel.remove();
    testTab.remove();
    return;
  }
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'F9' && !(event.shiftKey && event.code === 'KeyD')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) {
      release();
      toggleDebug();
    }
  }, true);
  const introBox = debugPanel.querySelector('#with-intro');
  function execute(command, floor) {
    if (!muted) unlock();
    debugPanel.close();
    runTest(command, introBox.checked, floor);
    testTab.hidden = false;
  }
  testTab.onclick = toggleDebug;
  debugPanel.querySelector('#close-test').onclick = toggleDebug;
  debugPanel.querySelector('#end-test').onclick = () => {
    toggleDebug();
    endTest();
    toast('');
    testTab.hidden = true;
    const url = new URL(location.href);
    if (url.searchParams.has('debug') && url.protocol !== 'file:') {
      url.searchParams.delete('debug');
      history.replaceState(null, '', url.href);
    }
  };
  for (const b of debugPanel.querySelectorAll('button[data-test]')) {
    b.onclick = () => execute(b.dataset.test);
  }
  debugPanel.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    execute('arena', e.target.elements.floor.valueAsNumber);
  };
  if (new URLSearchParams(location.search).get('debug') === '1') {
    beginTest();
    testTab.hidden = false;
    toggleDebug();
  }
}
export { setupDebug };
