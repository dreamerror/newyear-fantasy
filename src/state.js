import { startArena } from './battle.js';
import {
  toast,
  go,
  X,
  Y,
  panel,
  cursor,
  frame,
  glove,
  t,
  txt,
  dim,
  gold,
  white,
  area,
  width,
  box,
  W,
  H,
} from './core.js';
import { sfx } from './audio.js';
import { startStory, resumeStory, talk, drawWorld } from './world.js';
import { maps } from './story.js';
import { backdrop, emblem } from './art.js';
const names = ['Искра', 'Лада', 'Бур'],
  roles = ['Десантник', 'Медик', 'Танк'];
/* @local */
// A test session shadows the normal slots without writing to localStorage.
const testing = { slots: null, damage: 0 };
function beginTest() {
  testing.slots ??= new Map();
}
function endTest() {
  testing.slots = null;
  testing.damage = 0;
  best = readSave('best') || 0;
  title();
}
/* @endlocal */
let game,
  best = readSave('best') || 0,
  options = [];
function setGame(data) {
  game = data;
}
function record(floor) {
  best = floor;
  storeGame('best', best);
}
function newGame(arena = false) {
  const party = [156, 124, 206].map((max, i) => ({ i, hp: max, max, mp: 3, atk: [29, 21, 34][i] }));
  return {
    version: 1,
    arena,
    party,
    items: 4,
    sync: 0,
    map: 0,
    x: 12,
    y: 12,
    flags: {},
    level: 1,
    steps: 0,
    floor: 1,
    perks: {},
    minutes: 0,
  };
}
function readSave(id) {
  try {
    /* @local */
    if (testing.slots?.has(id)) return JSON.parse(testing.slots.get(id));
    /* @endlocal */
    const s = JSON.parse(localStorage.getItem('nyf.' + id));
    if (id === 'best') return Number.isSafeInteger(s) ? s : 0;
    if (s?.version === 1 && s.party?.length === 3 && s.flags && s.map >= 0 && s.map < 4) return s;
  } catch {}
}
function storeGame(id, data) {
  try {
    /* @local */
    if (testing.slots) {
      testing.slots.set(id, JSON.stringify(data));
      return true;
    }
    /* @endlocal */
    localStorage.setItem('nyf.' + id, JSON.stringify(data));
    return true;
  } catch {
    toast('Сохранение недоступно в этом браузере');
    return false;
  }
}
function save(manual = false) {
  if (!game || game.arena) return;
  game.date = new Date().toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  if (storeGame(manual ? 'manual' : 'auto', game) && manual) {
    sfx('bell');
    /* @local */
    if (testing.slots) return toast('Тестовое сохранение в памяти');
    /* @endlocal */
    toast('Игра сохранена вручную');
  }
}
function restore() {
  for (let p of game.party) {
    p.hp = p.max;
    p.mp = 3;
  }
}
function title() {
  game = null;
  go('title');
  hasSave = !!(readSave('auto') || readSave('manual'));
}
let hasSave = false;
function titlePick(i) {
  if (i === 0) {
    if (!readSave('auto')) startStory();
    else
      choose(
        'Заменить автосохранение?',
        [
          ['Назад', title],
          ['Начать заново', startStory],
        ],
        title,
      );
  } else if (i === 1) {
    if (!hasSave) {
      sfx('bad');
      toast('Здесь появятся твои сохранения');
      return;
    }
    const items = [];
    for (let [slot, label] of [
      ['auto', 'Авто'],
      ['manual', 'Вручную'],
    ]) {
      const s = readSave(slot);
      if (s)
        items.push([
          label + '  ' + maps[s.map].name + '  ' + s.date,
          () => {
            game = s;
            resumeStory();
          },
        ]);
    }
    choose('Продолжить', [...items, ['Назад', title]], title);
  } else
    choose(
      'Роглайк-Башня   /   Рекорд ' + best,
      [
        ['Начать забег', startArena],
        [
          'Как играть',
          () =>
            talk(
              [
                [
                  'Башня',
                  'После каждого боя выбирай один из трёх перков. Каждый пятый этаж охраняет босс. Забег длится до первого поражения. В памяти останется лучший пройденный этаж.',
                ],
              ],
              () => titlePick(2),
            ),
        ],
        ['Назад', title],
      ],
      title,
    );
}
function drawTitle() {
  backdrop();
  emblem();
  const x = X - 101,
    y = Y - 16;
  panel(x, y, 202, 99);
  ['Новая игра', 'Продолжить', 'Роглайк-Башня'].forEach((label, i) => {
    const yy = y + 9 + i * 28,
      sel = cursor === i;
    if (sel) {
      frame(x + 7, yy - 1, 188, 25, '#4e8bec77', 1);
      glove(x + 12 + Math.round(Math.sin(t * 5) * 2), yy + 3, 2);
    }
    txt(label, X + 12, yy + 4, i === 1 && !hasSave ? dim : sel ? gold : white, 2, 'center');
    area(x + 5, yy - 2, 192, 27, () => titlePick(i), i);
  });
  const a = Y + 119;
  if (document.body?.classList.contains('touch')) {
    txt('Нажми на пункт меню или кнопку A', X, a, '#c7ddff', 1, 'center');
    return;
  }
  for (let [xx, key, label] of [
    [X - 92, '↑ ↓', 'Выбор'],
    [X - 23, 'Enter', 'Принять'],
  ]) {
    frame(xx, a - 4, width(key) + 10, 15, '#142952');
    txt(key, xx + 5, a, '#e1f3ff');
    txt(label, xx + width(key) + 16, a, '#c7ddff');
  }
}
let promptText, back;
function choose(title, rows, onBack) {
  promptText = title;
  options = rows;
  back = onBack;
  go('choice');
}
function drawChoice() {
  if (game && !game.arena) drawWorld();
  else backdrop();
  box(0, 0, W, H, '#050c2b80');
  const w = Math.min(W - 20, Math.max(228, ...[promptText, ...options.map((o) => o[0])].map((s) => width(s) + 54))),
    x = X - Math.floor(w / 2),
    h = 44 + options.length * 24,
    y = Y - (h >> 1);
  panel(x, y, w, h);
  txt(promptText, X, y + 13, gold, 1, 'center');
  options.forEach(([s, fn], i) => {
    let yy = y + 31 + i * 24;
    if (cursor === i) {
      box(x + 7, yy, w - 14, 21, '#73bcff55');
      glove(x + 11, yy + 6);
    }
    txt(s, X, yy + 7, cursor === i ? gold : white, 1, 'center');
    area(x, yy, w, 23, fn, i);
  });
}
export {
  beginTest,
  endTest,
  testing,
  game,
  save,
  names,
  choose,
  title,
  setGame,
  restore,
  best,
  record,
  newGame,
  titlePick,
  options,
  promptText,
  back,
  drawTitle,
  drawChoice,
  roles,
};
