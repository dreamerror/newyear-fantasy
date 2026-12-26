import { maps, intro, arrivals, chats, campStories, afterBoss } from './story.js';
import { game, setGame, newGame, save, names, title, restore, choose, roles } from './state.js';
import {
  go,
  t,
  held,
  wrap,
  X,
  H,
  panel,
  txt,
  gold,
  ice,
  area,
  Y,
  white,
  button,
  toast,
  dirs,
  rnd,
  mint,
  sprite,
  ink,
  box,
  W,
  seed,
  red,
  clamp,
  width,
  onSurface,
  c,
  screen,
  disk,
  frame,
  bar,
  dim,
  select,
  cursor,
  move,
  line,
} from './core.js';
import { backdrop, hero, star, pine, glow, fire, snowfall } from './art.js';
import { foes, enemyArt, startFight } from './battle.js';
import { sfx } from './audio.js';
let queue = [],
  afterTalk,
  path = [],
  nextWalk = 0,
  face = 0,
  camX,
  camY,
  lockMove = 0;
const dx = [0, 1, 0, -1],
  dy = [-1, 0, 1, 0],
  here = () => maps[game.map],
  flag = (id) => game.flags[id];
function startStory() {
  setGame(newGame());
  beginScene('arrival');
}
// Store the current page, never a callback or a second copy of the rewards.
function beginScene(kind) {
  game.scene = { kind, page: 0 };
  save();
  resumeStory();
}
function resumeStory() {
  const scene = game.scene;
  let lines;
  if (scene?.kind === 'victory') lines = afterBoss[game.map];
  if (scene?.kind === 'arrival') lines = game.map ? arrivals[game.map] : intro;
  const finish = game.flags.end ? ending : enterWorld;
  if (!lines?.length) {
    finish();
    return;
  }
  talk(
    lines,
    () => {
      delete game.scene;
      save();
      finish();
    },
    'checkpoint',
  );
  queue.splice(0, clamp(scene.page, 0, queue.length - 1));
}
function enterWorld() {
  go('world');
  path = [];
  lockMove = t + 0.14;
  held.clear();
}
let dialogueType;
function talk(lines, done = enterWorld, type = 'story') {
  dialogueType = type;
  queue = lines.flatMap(([n, s]) => {
    const lines = wrap(s, 350),
      out = [];
    while (lines.length) out.push([n, lines.splice(0, 4)]);
    return out;
  });
  afterTalk = done;
  go('talk');
}
function advance() {
  queue.shift();
  if (!queue.length) afterTalk();
  else if (dialogueType === 'checkpoint') {
    game.scene.page++;
    save();
  }
}
function drawTalk() {
  if (game && !game.arena) drawWorld();
  else backdrop();
  const [name, lines] = queue[0],
    x = X - 227,
    y = H - 93;
  panel(x, y, 454, 85);
  txt(name, x + 65, y + 11, gold);
  const i = names.indexOf(name);
  const monster = foes.indexOf(name);
  if (monster >= 0) enemyArt(monster, x + 33, y + 64, 3, false);
  else if (i >= 0) hero(i, x + 33, y + 63, 2);
  else if (name.includes('исьмо') || name.includes('ткрытка')) envelope(x + 33, y + 42, 3);
  else if (name === 'Часы') star(x + 33, y + 42, 10, gold);
  else hero(name === 'Бур' || name === 'Повар' ? 2 : name === 'Радист' ? 0 : 1, x + 33, y + 63, 2);
  lines.forEach((s, j) => txt(s, x + 65, y + 27 + j * 12));
  txt('Далее ↓', x + 436, y + 69 + Math.round(Math.sin(t * 5)), ice, 1, 'right');
  area(x, y, 454, 85, advance);
}
function ending() {
  go('ending');
}
function drawEnding() {
  backdrop();
  for (let i = 0; i < 8; i++) {
    const u = (t * 0.65 + i * 0.37) % 1,
      x = X + Math.sin(22 + i * 217) * 215,
      b = Y - 64 + Math.cos(i * 13.9) * 67;
    const r = Math.sqrt(u) * 40;
    c.globalAlpha = 1 - u;
    for (let j = 0; j < 20; j++)
      star(x + Math.cos(j * 2.2) * r, b + Math.sin(j * 2.2) * r + u * u * 22, 1, [gold, ice, mint, red][i % 4]);
  }
  c.globalAlpha = 1;
  const text = String(window.GIFT_MESSAGE),
    parts = text.split(/(?<=!)\s+/);
  const size = text.length > 255 ? 1 : 2,
    rows = parts.flatMap((s) => wrap(s, 340 / size)),
    h = rows.length * (size * 9 + 3) + 80,
    y = Y - (h >> 1) - Math.min(33, Math.max(0, (H - h) / 2 - 12));
  panel(X - 210, y, 420, h);
  txt('С НОВЫМ ГОДОМ!', X, y + 15, gold, 2, 'center');
  rows.forEach((s, i) => txt(s, X, y + 45 + i * (size * 9 + 3), white, size, 'center'));
  button('В главное меню', X - 57, y + h - 28, 114, title);
}
function count(ids) {
  return ids.filter(flag).length;
}
const taskIds = [[], ['west', 'east'], ['mail1', 'mail2', 'mail3'], ['memory', 'logic']];
function objective() {
  let n = game.map,
    ids = taskIds[n],
    k = count(ids);
  if (!n) return 'К северным воротам';
  if (n === 3 && flag('boss3')) return 'К часам за подарком';
  if (flag('boss' + n)) return 'Дальше на север';
  if (k < ids.length)
    return ['', 'Зажги маяки', 'Найди письма', 'Пройди испытания'][n] + ' ' + k + '/' + ids.length;
  return ['', 'Победи Лесничего', 'Победи Сортировщика', 'Верни третий удар'][n];
}
function worldObject(o) {
  if (o.type !== 'enemy' || !flag(o.id)) return o;
  if (o.id === 'boss3') return { ...o, type: 'gift', id: 'present' };
}
function objectAt(x, y) {
  const o = here().objects.find((o) => o.x === x && o.y === y);
  return o && worldObject(o);
}
function openCell(x, y) {
  if (
    !game.map &&
    [
      [5, 5],
      [17, 4],
      [20, 10],
      [3, 12],
      [8, 11],
      [15, 9],
      [7, 14],
      [19, 5],
    ].some(([u, v]) => x >= u - 1 && x <= u && y >= v - 1 && y <= v)
  )
    return false;
  return !!here().cells[y]?.[x];
}
function mapClick(px, py) {
  const u = Math.floor((px + camX) / 16),
    v = Math.floor((py + camY) / 16);
  if (u === game.x && v === game.y) {
    interact();
    return;
  }
  if (!openCell(u, v)) return;
  let q = [[game.x, game.y, []]],
    seen = new Set();
  path = [];
  for (let [x, y, p] of q) {
    if (x === u && y === v) {
      path = p;
      nextWalk = t;
      return;
    }
    for (let d = 0; d < 4; d++) {
      let a = x + dx[d],
        b = y + dy[d],
        key = a + ',' + b;
      if (!openCell(a, b) || seen.has(key)) continue;
      seen.add(key);
      if ((a === u && b === v) || !objectAt(a, b)) q.push([a, b, p.concat(d)]);
    }
  }
  toast('Сначала освободи проход');
}
function updateWorld() {
  if (t < nextWalk || t < lockMove) return;
  const d = dirs.findIndex((k) => held.has(k));
  if (d >= 0) walk(d);
  else if (path.length) walk(path.shift(), true);
}
function walk(d, auto = false) {
  if (!auto) path = [];
  nextWalk = t + 0.115;
  face = d;
  let x = game.x + dx[d],
    y = game.y + dy[d];
  if (!openCell(x, y)) return;
  const obj = objectAt(x, y);
  if (obj) {
    path = [];
    trigger(obj);
    return;
  }
  game.x = x;
  game.y = y;
  if (++game.steps % 12 === 0) save();
}
function interact() {
  for (let d of [face, 0, 1, 2, 3]) {
    let o = objectAt(game.x + dx[d], game.y + dy[d]);
    if (o) {
      trigger(o);
      return;
    }
  }
  toast('Подойди поближе или нажми на цель');
}
function trigger(o) {
  const { id, arg, type } = o,
    n = game.map;
  path = [];
  held.clear();
  if (type === 'gift') {
    game.flags.end = true;
    beginScene('victory');
    return;
  }
  if (type === 'exit') {
    let up = arg > n;
    if (up && n && !flag('boss' + n)) {
      toast('Сначала победи стража');
      return;
    }
    const dest = maps[arg].objects.find((a) => a.type === 'exit' && a.arg === n);
    game.map = arg;
    game.x = dest.x;
    game.y = dest.y + (up ? -1 : 1);
    face = up ? 0 : 2;
    sfx('bell');
    enterWorld();
    if (up && !flag(id)) {
      game.flags[id] = true;
      beginScene('arrival');
    } else save();
    return;
  }
  if (type === 'fire') {
    restore();
    game.items = Math.max(3, game.items);
    save();
    sfx('heal');
    const story = campStories[n],
      key = 'rest' + n;
    const lines = [
      ['Костёр', 'Здоровье и заряд восстановлены. В сумке не меньше трёх аптечек. Прогресс сохранён.'],
    ];
    if (flag(key)) talk(lines);
    else
      talk([...lines, ...story.lines], () => {
        function answer(index) {
          game.flags[key] = true;
          game.sync = Math.min(100, game.sync + 25);
          save();
          sfx('heal');
          talk([...story.answers[index].slice(1), ['Костёр', 'Отряд стал ближе. Синергия +25%.']]);
        }
        choose(
          story.question,
          story.answers.map(([label], i) => [label, () => answer(i)]),
          enterWorld,
        );
      });
    return;
  }
  if (type === 'enemy') {
    if (arg >= 4) {
      let ids = taskIds[n];
      if (count(ids) < ids.length) {
        talk([['Печать', objective() + '. Открой карту в меню, чтобы найти золотые метки.']]);
        return;
      }
      talk(chats[id], () => startFight(o));
    } else startFight(o);
    return;
  }
  if (type === 'sign' && id.startsWith('lock')) {
    const direction = flag('boss' + n) ? '' : ' Страж ждёт на севере.';
    talk([['Указатель', objective() + '.' + direction + ' Нажми на название локации, чтобы увидеть всю карту.']]);
    return;
  }
  if (type === 'npc' || type === 'sign') {
    talk(chats[id]);
    return;
  }
  if (flag(id)) {
    toast(type === 'chest' ? 'Сундук уже открыт' : 'Готово!  ' + objective());
    return;
  }
  if (type === 'puzzle') {
    beginPuzzle(id);
    return;
  }
  if (type === 'beacon') {
    startCircuit(id);
    return;
  }
  if (id.startsWith('mail')) {
    mailGame(id);
    return;
  }
  game.flags[id] = true;
  sfx('chest');
  if (type === 'chest') {
    const loot = {
      item: 'Три аптечки. В бою лечат и поднимают павших.',
      blade: 'Сабля салюта. Атака Искры +8.',
      coat: 'Тёплые шарфы. Здоровье всех +24.',
      belt: 'Ремень богатыря. Атака Бура +10.',
      pin: 'Значок лучшего хилера. Сила Лады +12.',
    };
    if (arg === 'item') game.items += 3;
    if (arg === 'blade') game.party[0].atk += 8;
    if (arg === 'coat')
      game.party.forEach((p) => {
        p.max += 24;
        p.hp += 24;
      });
    if (arg === 'belt') game.party[2].atk += 10;
    if (arg === 'pin') game.party[1].atk += 12;
    talk([['Сундук', loot[arg]]]);
  } else {
    const lines = chats[id].slice();
    if (id.startsWith('extra')) {
      const k = count(['extra1', 'extra2', 'extra3']);
      lines.push(['Почтальон', 'Открытки со звездой  ' + k + '/3']);
      if (k === 3) {
        game.party.forEach((p) => (p.atk += 6));
        lines.push(
          ['Лада', 'Смотри, они сложились в конверт. И тут твоё имя. Похоже, все три были для тебя.'],
          ['Отряд', 'Тёплые слова. Сила всех героев +6.'],
        );
      }
    } else lines.push(['Отряд', objective()]);
    talk(lines);
  }
  save();
}
function pauseWorld() {
  path = [];
  choose(
    here().name + '   /   ' + objective(),
    [
      ['Вернуться', enterWorld],
      ['Карта и отряд', () => go('map')],
      [
        'Сохранить вручную',
        () => {
          enterWorld();
          save(true);
        },
      ],
      [
        'Как играть',
        () =>
          talk(
            [
              ...chats.guide,
              [
                'Бой',
                'Нажми на врага, чтобы сменить цель. Атака даёт один заряд, защита — два и снижает урон. У Лады есть групповое лечение. У Бура — щит для всех.',
              ],
              [
                'Бой',
                'При 100% синергии двое живых героев могут сделать тим-ап. Аптечка вернёт в строй даже павшего. После поражения можно повторить бой.',
              ],
            ],
            pauseWorld,
          ),
      ],
      [
        'В главное меню',
        () => {
          save();
          title();
        },
      ],
    ],
    enterWorld,
  );
}
let trial,
  pattern = [],
  entered = 0,
  showTill = 0,
  tries = 0;
function beginPuzzle(id) {
  trial = id;
  tries = 0;
  pattern = Array.from({ length: 5 }, () => dirs[rnd(4)]);
  entered = 0;
  if (id === 'logic') logicTrial();
  else
    talk(
      [['Левый циферблат', 'Запомни пять сигналов. Когда они погаснут, повтори их стрелками. Спешить некуда.']],
      () => {
        showTill = t + 4;
        go('puzzle');
      },
    );
}
function logicTrial() {
  choose(
    'На часах 23:59. Через 62 минуты будет…',
    [
      ['00:01', wrong],
      ['01:01', solve],
      ['01:02', wrong],
      ['Вернуться', enterWorld],
    ],
    enterWorld,
  );
  function wrong() {
    talk(
      [['Бур', 'Сначала прибавь минуту до полуночи. А потом ещё час и одну минуту. Я на мандаринах проверил.']],
      logicTrial,
    );
  }
}
function solve() {
  game.flags[trial] = true;
  sfx('bell');
  save();
  talk([['Циферблат', 'Шестерни пришли в движение. ' + objective()]]);
}
function puzzleKey(k) {
  if (k === 'back') {
    enterWorld();
    return;
  }
  if (!dirs.includes(k) || t < showTill) return;
  if (pattern[entered] === k) {
    sfx('ok');
    if (++entered === 5) solve();
  } else {
    sfx('bad');
    entered = 0;
    tries++;
    showTill = t + 2.6;
  }
}
function memoryReadout() {
  const waiting = t < showTill;
  const title = waiting ? 'Запомни сигналы' : 'Повтори по памяти';
  const visible = pattern.map((v, i) => (waiting || i < entered || tries >= 2 ? v : '?'));
  return [title, visible];
}
function drawPuzzle() {
  drawWorld();
  panel(X - 145, Y - 68, 290, 136);
  const [instruction, signals] = memoryReadout();
  txt(instruction, X, Y - 55, gold, 1, 'center');
  signals.forEach((v, i) => txt(v, X - 64 + i * 32, Y - 33, i < entered ? mint : white, 2, 'center'));
  arrows(Y - 3, puzzleKey);
  button('Выйти', X - 32, Y + 38, 64, enterWorld);
}
function arrows(y, fn) {
  dirs.forEach((v, i) => {
    const x = X - 86 + 44 * i;
    panel(x, y, 40, 33);
    txt(v, x + 20, y + 9, white, 2, 'center');
    area(x, y, 40, 33, () => fn(v));
  });
}
function envelope(x, y, z = 1) {
  sprite(
    [
      'kkkkkkkkkk',
      'kwwwwwwwwk',
      'kywwwwwwyk',
      'kwywwwwywk',
      'kwwyrrywwk',
      'kwwwrrwwwk',
      'kwwwwwwwwk',
      'kkkkkkkkkk',
    ],
    { k: ink, w: white, y: '#c0b791', r: '#e13c43' },
    x - 5 * z,
    y - 4 * z,
    z,
  );
}
function mapBase(m) {
  const tower = m === 3,
    post = m === 2;
  box(0, 0, W, H, tower ? '#101633' : post ? '#24558a' : '#0a2141');
  const f = seed(523);
  for (let y = -11; y < here().h + 11; y++)
    for (let x = -13; x < here().w + 13; x++) {
      let a = x * 16,
        b = y * 16,
        k = here().cells[y]?.[x];
      if (!k) {
        if (post) {
          box(a, b, 16, 16, '#23538c');
          if (f() < 0.12 && !here().cells[y - 1]?.[x]) {
            disk(a + 8, b + 8, 7, '#5995bc', 0.5);
            disk(a + 7, b + 6, 6, '#a4d4e5', 0.48);
            if (f() > 0.4) disk(a + 4, b + 4, 3, '#daeffc', 0.5);
          }
          box(a + f() * 9, b + f() * 13, 7, 1, '#5892bd');
          box(a + f() * 8, b + f() * 12, 4, 1, '#4774a4');
        } else if (tower) {
          box(a, b, 15, 7, '#252951');
          box(a, b + 8, 7, 7, '#1d2245');
          box(a + 8, b + 8, 8, 7, '#1d2245');
          if (here().cells[y + 1]?.[x]) {
            box(a, b + 11, 16, 5, '#12162e');
            box(a, b + 11, 16, 1, '#697199');
            if (x % 3 === 0) {
              box(a + 6, b + 1, 4, 11, '#232040');
              box(a + 7, b, 2, 7, gold);
              glow(a + 8, b + 1, 21, '#ff994099');
            } else if (x % 3 === 1) {
              box(a + 3, b - 12, 9, 21, '#7f2a4d');
              box(a + 4, b - 11, 7, 18, '#ae385b');
              star(a + 7, b - 2, 3, gold);
              box(a + 1, b - 13, 13, 2, gold);
            }
          }
          if (!here().cells[y - 1]?.[x] && !here().cells[y + 1]?.[x] && f() < 0.045) {
            disk(a + 8, b + 6, 5, '#0b142d', 1.45);
            box(a + 5, b + 4, 7, 9, '#335589');
            box(a + 8, b + 3, 1, 10, '#101239');
            box(a + 5, b + 7, 7, 1, '#101239');
          }
        } else {
          const edge = openCell(x, y - 1),
            high = openCell(x, y - 2);
          if (edge) box(a, b, 16, 5, '#426598');
          pine(
            a + 5 + f() * 6,
            b + 15,
            edge ? 12 + f() * 4 : high ? 20 + f() * 9 : 20 + f() * 18,
            f() > 0.65 ? 1 : 0,
          );
        }
        continue;
      }
      if (tower) {
        box(a, b, 16, 16, k === 2 ? '#8f3357' : '#4c5486');
        box(a + 1, b + 1, 14, 14, k === 2 ? '#b64561' : '#626e9d');
        if (k === 2) {
          for (let i of [1, 14]) box(a + i, b, 1, 16, gold);
          star(a + 8, b + 7, 2, '#df805f');
        }
      } else {
        box(a, b, 16, 16, k === 2 ? '#99b7dc' : '#c6e4f6');
        if (k === 2 && post) {
          const across = here().cells[y]?.[x - 1] === 2 || here().cells[y]?.[x + 1] === 2;
          for (let i = 0; i < 4; i++) {
            const u = a + (across ? i * 4 : 0),
              v = b + (across ? 0 : i * 4);
            box(u, v, across ? 3 : 16, across ? 16 : 3, '#9b6151');
            box(u, v, across ? 1 : 16, across ? 16 : 1, '#e3ac75');
          }
          for (const k of [1, 13])
            box(across ? a : a + k, across ? b + k : b, across ? 16 : 2, across ? 2 : 16, '#69444e');
        } else
          for (let i = 0; i < 4; i++) box(a + f() * 13, b + f() * 14, 2 + f() * 2, 1, k === 2 ? '#7395bf' : white);
        if (!here().cells[y + 1]?.[x]) {
          box(a, b + 13, 16, 3, '#75a1d4');
          box(a, b + 12, 16, 1, white);
        }
        if (!here().cells[y]?.[x - 1]) box(a, b, 2, 16, '#749ecb');
      }
    }
  if (!m) {
    for (let [x, y] of [
      [5, 5],
      [17, 4],
      [20, 10],
      [3, 12],
    ]) {
      const a = x * 16,
        b = y * 16;
      box(a - 14, b - 14, 29, 25, '#4c3450');
      box(a - 12, b - 13, 25, 22, '#974839');
      for (let j = 0; j < 6; j++) box(a - 12, b - 12 + j * 4, 25, 1, '#663345');
      box(a - 10, b - 7, 8, 9, gold);
      box(a - 7, b - 7, 1, 9, '#803743');
      box(a - 10, b - 4, 8, 1, '#803743');
      box(a + 3, b - 3, 7, 12, '#482841');
      for (let j = 0; j < 17; j++) {
        box(a - j, b - 29 + j, j * 2 + 1, 6, '#355791');
        box(a - j, b - 30 + j, j * 2 + 1, 3, '#e9ffff');
      }
      glow(a - 6, b, 17, '#ffb93492');
      for (let i = 0; i < 8; i++) {
        box(a - 14 + 4 * i, b - 12, 2, 2, [gold, red, mint][i % 3]);
        glow(a - 14 + 4 * i, b - 12, 4, '#ffcc6970');
      }
    }
  }
}
let terrain = [];
function drawWorld() {
  const m = game.map,
    l = here(),
    px = game.x * 16 + 8,
    py = game.y * 16 + 8;
  const camera = (p, size, total) =>
    total + 44 < size ? Math.round((total - size) / 2) : clamp(p - (size >> 1), -26, total - size + 26);
  camX = camera(px, W, l.w * 16);
  camY = camera(py, H, l.h * 16);
  if (!terrain[m]) {
    const img = document.createElement('canvas');
    img.width = (l.w + 26) * 16;
    img.height = (l.h + 22) * 16;
    onSurface(img, () => {
      c.translate(208, 176);
      mapBase(m);
    });
    terrain[m] = img;
  }
  box(0, 0, W, H, m === 2 ? '#24558a' : '#0a1839');
  c.drawImage(terrain[m], -camX - 208, -camY - 176);

  for (const source of l.objects) {
    const o = worldObject(source);
    if (!o) continue;
    let x = o.x * 16 + 8 - camX,
      y = o.y * 16 + 8 - camY;
    if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
    const done = flag(o.id);

    if (screen === 'world') {
      const big = o.type === 'enemy' && o.arg >= 4;
      area(x - (big ? 16 : 8), y - (big ? 36 : 14), big ? 32 : 16, big ? 44 : 22, () => mapClick(x, y));
    }
    disk(x, y + 5, 7, '#18265266', 0.37);
    switch (o.type) {
      case 'gift':
        glow(x, y, 17, '#ffb33399');
        box(x - 7, y - 6, 14, 12, '#d83c4e');
        box(x - 8, y - 8, 16, 3, gold);
        box(x - 1, y - 8, 3, 14, gold);
        star(x, y - 11, 3, gold);
        break;
      case 'fire':
        fire(x, y + 4);
        break;
      case 'npc':
        hero(o.arg, x, y + 5);
        txt('!', x, y - 25, gold, 1, 'center');
        break;
      case 'exit':
        panel(x - 10, y - 10, 20, 20);
        txt(o.arg > m ? '↑' : '↓', x, y - 4, gold, 1, 'center');
        break;
      case 'sign':
        box(x - 1, y, 3, 7, ink);
        frame(x - 7, y - 8, 15, 10, ink, 1);
        box(x - 6, y - 7, 13, 8, '#945541');
        txt('?', x, y - 7, gold, 1, 'center');
        break;
      case 'enemy': {
        const boss = o.arg >= 4;
        if (boss) glow(x, y - 5, 23, '#ffe37899');
        enemyArt(o.arg, x, y + 7, boss ? 2 : 1, false);
        const top = boss ? y - 37 : y - 22;
        frame(x - 4, top - 2, 9, 11, '#8e173b');
        txt('!', x, top, white, 1, 'center');
        break;
      }
      case 'chest':
        frame(x - 7, y - 6, 15, 12, ink, 1);
        box(x - 6, y - 5, 13, 10, '#a13e37');
        box(x - 6, y - 1, 13, 2, gold);
        box(x - 1, y - 2, 3, 4, gold);
        if (done) box(x - 6, y - 5, 13, 6, ink);
        break;
      case 'letter':
        envelope(x, y);
        if (!done && o.id.startsWith('extra')) star(x, y - 9, 3, gold);
        break;
      default:
        box(x - 5, y - 10, 11, 16, ink);
        box(x - 4, y - 8, 9, 13, '#416aa0');
        star(x, y - 6, 4, done ? mint : gold);
        if (done) glow(x, y - 6, 18, '#52ffe79f');
    }
    if (!done && taskIds[m].includes(o.id)) star(x, y - 16 + Math.sin(t * 4), 3, gold);
    if (done && o.type === 'letter') box(x - 5, y - 4, 10, 8, '#2c376c99');
  }
  disk(px - camX, py - camY + 6, 7, '#18265266', 0.45);
  hero(0, px - camX, py - camY + 6 + (t < nextWalk && game.steps % 2 ? 1 : 0), 1, face === 3);
  if (!m) {
    for (let [a, b] of [
      [8, 11],
      [15, 9],
      [7, 14],
      [19, 5],
    ]) {
      const x = a * 16 - camX,
        y = b * 16 - camY;
      pine(x, y, 33, 1);
      star(x, y - 33, 3, gold);
      for (let i = 0; i < 7; i++)
        box(x + (i % 2 ? 1 : -1) * i * 0.95, y - 26 + i * 3, 2, 2, [red, gold, mint][i % 3]);
    }
  }
  if (m !== 3) snowfall(52);
  if (screen !== 'world') return;
  const w = Math.max(width(l.name), width(objective())) + 25;
  panel(8, 8, w, 35);
  txt(l.name, 19, 15, gold);
  txt(objective(), 19, 27);
  area(8, 8, w, 35, () => go('map'));
  button('Меню', W - 93, 9, 52, pauseWorld, false, white, 21);
  button('Карта', W - 72, H - 32, 64, () => go('map'));
  panel(8, H - 32, 181, 24);
  game.party.forEach((p, i) => {
    txt(names[i], 17 + i * 56, H - 24);
    bar(49 + i * 56, H - 22, 18, p.hp / p.max, mint);
  });
}
function drawMap() {
  drawWorld();
  box(0, 0, W, H, '#061331ac');
  panel(X - 223, Y - 127, 446, 254);
  const l = here(),
    z = 5,
    x = X - 110 - Math.floor((l.w * z) / 2),
    y = Y - Math.floor((l.h * z) / 2);
  txt(l.name, X - 110, Y - 112, gold, 1, 'center');
  for (let j = 0; j < l.h; j++)
    for (let i = 0; i < l.w; i++) if (l.cells[j][i]) box(x + i * z, y + j * z, z, z, '#6589bb');
  for (const source of l.objects) {
    const o = worldObject(source);
    if (!o) continue;
    let col =
      { fire: '#ff9f35', exit: mint, enemy: '#e84552', npc: ice, chest: '#bb79fc', sign: dim }[o.type] || gold;
    if (flag(o.id) && o.type !== 'exit') continue;
    box(x + o.x * z - 1, y + o.y * z - 1, 7, 7, ink);
    box(x + o.x * z, y + o.y * z, 5, 5, col);
  }
  star(x + game.x * z + 2, y + game.y * z + 2, 5, white);
  txt('Ты', X - 195, Y + 97);
  txt('Цель', X - 166, Y + 97, gold);
  txt('Выход', X - 130, Y + 97, mint);
  txt('Враг', X - 87, Y + 97, red);
  txt('Лут', X - 49, Y + 97, '#cf9aff');
  txt(objective(), X + 16, Y - 110, gold);
  txt('Уровень ' + game.level + '    Аптечки ' + game.items, X + 16, Y - 90);
  game.party.forEach((p, i) => {
    let yy = Y - 62 + 33 * i;
    hero(i, X + 25, yy + 13);
    txt(names[i] + '  /  ' + roles[i], X + 43, yy - 5, ice);
    txt('ОЗ ' + p.hp + '/' + p.max + '   Сила ' + p.atk, X + 43, yy + 7);
  });
  txt(
    'Открытки  ' + count(['extra1', 'extra2', 'extra3']) + '/3    Время ' + Math.floor(game.minutes) + ' мин',
    X + 16,
    Y + 48,
    gold,
  );
  txt('Оранжевый огонь лечит отряд', X + 16, Y + 66);
  button('Вернуться', X + 16, Y + 89, 110, enterWorld);
}

// A route is stored as cell indices from the left socket to the right socket.
// Each tile keeps its connected edges as directions (clockwise from north).
let grid, solution, side, beaconId;
function startCircuit(id) {
  beaconId = id;
  side = id === 'west' ? 4 : 5;
  const track =
    side === 4
      ? [12, 8, 9, 10, 6, 5, 4, 0, 1, 2, 3]
      : [20, 21, 16, 15, 10, 11, 12, 17, 22, 23, 24, 19, 14, 13, 8, 7, 6, 1, 2, 3, 4];
  const edge = (i, j) => (j === i - 1 ? 3 : j === i + 1 ? 1 : j < i ? 0 : 2);
  solution = Array.from({ length: side * side }, (_, i) => {
    let k = track.indexOf(i);
    if (k < 0) return [0, 1 + rnd(2)];
    return [k === 0 ? 3 : edge(i, track[k - 1]), k === track.length - 1 ? 1 : edge(i, track[k + 1])];
  });
  grid = solution.map((pair) => {
    let r = 1 + rnd(3);
    return pair.map((d) => (d + r) % 4);
  });
  talk(
    [
      [
        'Смотритель',
        'Лёд провернул контакты. Соедини светящийся вход внизу слева с выходом вверху справа. Лишние детали можно не трогать.',
      ],
      ['Бур', 'А если застрянем, позовём Ладу. Она одним взглядом чинит.'],
    ],
    () => go('circuit', side * (side - 1)),
  );
}
function trace() {
  let i = side * (side - 1),
    from = 3,
    lit = [];
  while (grid[i] && grid[i].includes(from) && !lit.includes(i)) {
    lit.push(i);
    let d = grid[i].find((k) => k !== from);
    if (i === side - 1 && d === 1) return { lit, win: true };
    if ((i % side === 0 && d === 3) || (i % side === side - 1 && d === 1)) break;
    i += dx[d] + side * dy[d];
    from = (d + 2) % 4;
  }
  return { lit, win: false };
}
function checkLight() {
  if (!trace().win) return;
  game.flags[beaconId] = true;
  save();
  sfx('bell');
  talk([...chats[beaconId], ['Отряд', objective()]]);
}
function hint() {
  const i = solution.findIndex((pair, j) => !pair.every((d) => grid[j].includes(d)));
  if (i >= 0) {
    grid[i] = solution[i].slice();
    select(i);
    sfx('heal');
  }
  checkLight();
}
function rotate(i) {
  grid[i] = grid[i].map((k) => (k + 1) % 4);
  checkLight();
}
function circuitKey(k) {
  if (k === 'back') {
    enterWorld();
    return;
  }
  if (k === 'ok') {
    rotate(cursor);
    return;
  }
  let d = dirs.indexOf(k);
  move(dx[d] + side * dy[d], grid.length);
}
function drawCircuit() {
  drawWorld();
  box(0, 0, W, H, '#06133199');
  panel(X - 201, Y - 113, 402, 226);
  const step = 34,
    x = X - 179,
    y = Y - Math.floor((step * side) / 2);
  const { lit } = trace();
  grid.forEach((pair, i) => {
    let a = x + (i % side) * step,
      b = y + Math.floor(i / side) * step;
    frame(a, b, 32, 32, i === cursor ? gold : '#728dce');
    frame(a + 2, b + 2, 28, 28, '#0b214d');
    const color = lit.includes(i) ? gold : '#90b7db';
    for (let d of pair) line(a + 14, b + 14, a + 14 + dx[d] * 14, b + 14 + dy[d] * 14, color, 4);
    disk(a + 16, b + 16, 4, color);
    area(a, b, 32, 32, () => rotate(i), i);
  });
  star(x - 7, y + 16 + (side - 1) * step, 5, gold);
  star(x + side * step + 4, y + 16, 5, mint);
  txt('Питание маяка', X + 18, Y - 83, gold, 2);
  [
    'Веди свет от жёлтой звезды',
    'к зелёной. Нажми на плитку,',
    'чтобы повернуть её.',
    '',
    'Стрелки — выбор, Enter — ход.',
    'Лада поможет с одной плиткой.',
  ].forEach((s, i) => txt(s, X + 18, Y - 48 + i * 13));
  button('Помощь Лады  /  H', X + 18, Y + 44, 154, hint);
  button('Вернуться', X + 18, Y + 72, 154, enterWorld);
}
const mailChallenges = {
  mail1: [
    'Письмо с кляксой',
    'Папа заберёт посылку во вторник. Отправка за два дня. В какой день её отправить?',
    ['В субботу', 'В воскресенье', 'В понедельник'],
    1,
    'Понедельник — один день до вторника. Отсчитай ещё один назад.',
  ],
  mail2: [
    'Письмо без марки',
    'На складе три ящика. Красный левее синего. Зелёный правее синего. Где ящик для медика, если на нём красный крест и он не синий и не зелёный?',
    ['Слева', 'Посередине', 'Справа'],
    0,
    'Порядок слева направо — красный, синий, зелёный.',
  ],
  mail3: [
    'Письмо на салфетке',
    'Друзья могут встретиться только в выходной. В субботу дежурит радист. В пятницу у повара банкет. Когда накрываем стол?',
    ['В пятницу', 'В субботу', 'В воскресенье'],
    2,
    'В неделе ещё один выходной.',
  ],
};
function mailGame(id) {
  const [name, question, answers, right, help] = mailChallenges[id];
  const ask = () => talk([['Сортировщик', question]], pick);
  const pick = () =>
    choose(
      name,
      [
        ...answers.map((answer, i) => [
          answer,
          () => {
            if (i !== right) {
              sfx('bad');
              talk([['Лада', help]], ask);
              return;
            }
            game.flags[id] = true;
            sfx('chest');
            save();
            talk([
              ['Сортировщик', 'Адрес подтверждён. Письмо принято.'],
              ['Отряд', objective()],
            ]);
          },
        ]),
        ['Повтори вопрос', ask],
        ['Вернуться', enterWorld],
      ],
      enterWorld,
    );
  talk(chats[id], ask);
}
export {
  resumeStory,
  memoryReadout,
  taskIds,
  objective,
  dialogueType,
  queue,
  talk,
  enterWorld,
  ending,
  hint,
  arrows,
  walk,
  interact,
  pauseWorld,
  advance,
  circuitKey,
  puzzleKey,
  mapClick,
  updateWorld,
  drawWorld,
  drawMap,
  drawTalk,
  drawCircuit,
  drawPuzzle,
  drawEnding,
  startStory,
};
