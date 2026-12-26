import {
  white,
  gold,
  sprite,
  rnd,
  go,
  t,
  toast,
  screen,
  cursor,
  move,
  H,
  seed,
  box,
  W,
  gradient,
  ice,
  X,
  disk,
  txt,
  red,
  bar,
  area,
  line,
  mint,
  panel,
  glove,
  dim,
  frame,
  ink,
  width,
  clamp,
  c,
  canvas,
  Y,
  button,
} from './core.js';
import { game, save, names, choose, title, setGame, restore, best, record, newGame, testing } from './state.js';
import { talk, enterWorld, resumeStory, arrows } from './world.js';
import { sfx } from './audio.js';
import { night, pine, hero, star, glow, cached, snowfall } from './art.js';
const foes = ['Жук-сапёр', 'Дрон', 'Дух льда', 'Рыцарь', 'Лесничий', 'Сортировщик', 'Хранитель'];
const enemyRows = [
  [
    '....k......k....',
    '....rk....kr....',
    '...krrrrrrrk....',
    '...ryrrrrryr....',
    '.k.rrkkrrkkrr.k.',
    '.k.kkggkkggkk.k.',
    '..krrkkkkkkrrk..',
    '..krrrroorrrrk..',
    '.kkorrrrrrrrokk.',
    'k..kkorrrrokk..k',
    '..k..kkkkkk..k..',
    '.kk.k......k.kk.',
    '.k..k......k..k.',
  ],
  [
    '.......g........',
    '.......k........',
    '..w..bbabb..w...',
    '.wwwbaaaaabwww..',
    'kaakakkkkkakaak.',
    'kbakkrgggrkkabk.',
    'kkkakrrrrkkaakk.',
    '.k..bkaaaakb..k.',
    '.r..bbabbabb..r.',
    '.....kewwek.....',
    '......eeee......',
    '.......ee.......',
  ],
  [
    '.......w........',
    '......wee.......',
    '.....weeee.w....',
    '..w.weewweew....',
    '..ewewwwwweee...',
    '..ewwwwwwwwee...',
    '..ewbkkbbkkwe...',
    '..ebbgkbbgkbe...',
    '..ebbbbbbbbbe...',
    '...ebbbaabbe....',
    '..eeebbbbbbee...',
    '.e..eeebbee.e...',
    '...ee..ee..e....',
    '..ee....e.......',
  ],
  [
    '..w.....r.......',
    '..aw..rrr...wa..',
    '..aabaaaaaawa...',
    '...baawwwaab....',
    '...kabbbbbak....',
    '...kkgrrrgkk..w.',
    '..ababkkbaba..w.',
    '.awwbbaabbwwa.w.',
    'kababaagababa.a.',
    'kbbbraggarbbkggg',
    '..kbbraagbbk..g.',
    '...arrrrarra....',
    '...kbbkkbbk.....',
    '..kaabkkbaak....',
  ],
  [
    '.g....g..g....g.',
    '.gg..gg..gg..gg.',
    '..gggg....gggg..',
    '....gawwwwag....',
    '...aeewwweeea...',
    '..wawwaaaawwww..',
    '..kkkgkkkkgkkk..',
    '..wawggkkggwaw..',
    '..aewwwrrwwwea..',
    '.beewwwwwwwweeb.',
    'beebewwwwwwebeeb',
    'ggbbeeewweeebbgg',
    'ggbggbggggbggbgg',
    '..beebbbbbbeeb..',
    '..ebbbbeebbbbe..',
    '.bbbab....babb..',
  ],
  [
    '..aaaa....aaaa..',
    '.awwwwaaaawwwwa.',
    'abbbbbbbbbbbbbba',
    'abggggggggggggba',
    'abgkkkkkkkkkkgba',
    'abgkerrkkrrekgba',
    'abgkkkkkkkkkkgba',
    'abggggggggggggba',
    'abbbbbbbbbbbbbba',
    'aabwwwwwwwwwwbaa',
    'gabgwwrrrrwwgbag',
    'gabbgwwrrwwgbbag',
    '..bbbgwwwwgbbb..',
    '..aaabggggbaaa..',
    '.kkkk......kkkk.',
  ],
  [
    '.......g........',
    '...g..gwg..g....',
    '...ggggggggg....',
    '...beewwweeb....',
    '..bwebbbbweeb...',
    '..bekkkkkkweb...',
    '..bkggeeggkkb...',
    '.aebkkkkkkkbea..',
    'gwweebggbbeewwg.',
    'gewegbeegbgeweg.',
    'gbbeggeegggebbg.',
    'abbebggggbebbba.',
    '.aebbeeeebbea...',
    '.ebbeewweebbe...',
    'bbbeewwwweebbb..',
    'aaeeeaaaaeeeaaa.',
  ],
];
function enemyArt(i, x, y, z, blink) {
  const pal = {
    k: '#08102b',
    w: white,
    g: gold,
    a: '#8b92bf',
    b: i === 6 ? '#54257d' : '#394877',
    r: '#f44a45',
    o: '#8b1740',
    e: i === 4 ? '#27af86' : '#51e1f3',
    y: '#ff9117',
  };
  if (blink) for (let k in pal) pal[k] = white;
  sprite(enemyRows[i], pal, x - 8 * z, y - enemyRows[i].length * z, z);
}
const commands = ['Атака', 'Стратагемы', 'Тим-ап', 'Предмет', 'Защита', 'Побег'];
const spells = [
  ['Орбитальный залп', 'Ковровый огонь'],
  ['Северный свет', 'Луч поддержки'],
  ['Сейсмомолот', 'Живая крепость'],
];
const codes = ['↑→↓↓↓', '←↓→↑', '↑↑→←', '→↓←↑', '↓↓↑→', '←↑→↓'];
let fight, fx, qte, mode, checkpoint;
const living = () => game.party.filter((p) => p.hp > 0),
  enemies = () => fight.enemies.filter((e) => e.hp > 0);
const perk = (id) => game.perks[id] || 0;
function startFight(o) {
  save();
  checkpoint = structuredClone(game);
  const n = game.arena ? Math.min(4, 1 + Math.floor(game.floor / 5)) : game.map,
    boss = o.arg >= 4;
  let wave = boss
    ? [o.arg]
    : game.arena
      ? Array.from({ length: game.floor > 2 ? 3 : 2 }, () => rnd(4))
      : [o.arg, (o.arg + n) % 4, ...(n >= 2 ? [(o.arg + 2) % 4] : [])];
  const scale = game.arena ? (1 + 0.105 * (game.floor - 1)) ** 1.36 : 1;
  fight = {
    o,
    round: 1,
    actor: -1,
    boss,
    shield: false,
    target: 0,
    enemies: wave.map((id, i) => {
      let hp = boss ? [1240, 2120, 3370][id - 4] : [146, 137, 165, 184][id] + (n - 1) * 58;
      let atk = boss ? [61, 79, 99][id - 4] : [23, 26, 22, 29][id] + (n - 1) * 5;
      if (game.arena) {
        hp = Math.ceil((boss ? 475 : 96 + id * 8) * scale);
        atk = Math.ceil((boss ? 39 : 19 + id) * scale ** 0.76);
      }
      return { id, i, hp, max: hp, atk };
    }),
  };

  nextHero();
}
function gain(v) {
  game.sync = Math.min(100, game.sync + v + perk('sync') * 3);
}
function nextHero() {
  if (!enemies().length) {
    victory();
    return;
  }
  const boss = fight.enemies[0];
  if (fight.o.id === 'boss3' && !fight.phase && boss.hp <= boss.max * 0.5) {
    fight.phase = 2;
    boss.atk += 16;
    talk(
      [
        ['Хранитель', 'Всё быстрее и быстрее. Даже сейчас я чувствую, как она ускользает.'],
        ['Искра', 'А помнишь ту ночь, когда мы три часа пытались пройти один перевал?'],
        ['Бур', 'Сначала я уронил мост. Потом ты уронила меня.'],
        ['Лада', 'И никто не вышел из отряда. Даже когда у меня отключился микрофон и я лечила по азбуке Морзе.'],
        ['Искра', 'Вот что мы запомним. Даже когда часы пойдут дальше.'],
        ['Хранитель', 'Тогда покажите, как вы держитесь друг за друга.'],
        ['Последний бой', 'Урон Хранителя вырос. Синергия полная! После метели защищайся от Полярной ночи.'],
      ],
      () => {
        game.sync = 100;
        nextHero();
      },
      'fight',
    );
    return;
  }
  if (!living().length) {
    defeat();
    return;
  }
  while (++fight.actor < 3) {
    let p = game.party[fight.actor];
    if (!p.hp) continue;
    if (!fight.enemies[fight.target].hp) fight.target = enemies()[0].i;
    p.guard = false;
    mode = 'cmd';
    go('battle');
    return;
  }
  mode = 'cmd';
  fight.turn = 0;
  enemyTurn();
}
function enemyTurn() {
  if (!living().length) {
    defeat();
    return;
  }
  const e = enemies()[fight.turn++];
  if (!e) {
    fight.round++;
    fight.actor = -1;
    fight.shield = false;
    for (let p of living()) p.hp = Math.min(p.max, p.hp + perk('regen') * 10);
    nextHero();
    return;
  }
  const big = fight.boss && fight.round % 3 === 0,
    all = big || (fight.boss && fight.round % 3 === 2);
  let list = living(),
    victims = all ? list : [list[rnd(list.length)]];
  const values = victims.map((p) => {
    const v = Math.round(
      e.atk *
        (0.91 + Math.random() * 0.18) *
        (big ? 1.13 : all ? 0.54 : 1) *
        (p.guard ? 0.27 : 1) *
        (fight.shield || 1) *
        0.92 ** perk('armor'),
    );
    p.hp = Math.max(0, p.hp - v);
    gain(5);
    return { p, v };
  });
  effect(
    big ? 'boom' : 'hit',
    e,
    values,
    foes[e.id] + (big ? '   /   Полярная ночь!' : all ? '   /   Метель' : '   /   Удар'),
    enemyTurn,
  );
}
function effect(kind, source, values, msg, done) {
  fx = {
    kind,
    source,
    values,
    msg,
    done,
    at: t,
    duration: kind === 'combo' ? 1.9 : kind === 'boom' ? 1.22 : kind === 'heal' ? 0.94 : 0.72,
  };
  sfx(kind === 'combo' ? 'boom' : kind);
  go('effect');
}
function battleOptions() {
  if (mode === 'item') return [...names, 'Назад'];
  if (mode === 'spell') return [...spells[fight.actor], 'Назад'];
  return commands;
}
function submode(newMode) {
  mode = newMode;
  go('battle');
}
function action(i) {
  const p = game.party[fight.actor];
  if (mode === 'item') {
    if (i === 3) {
      submode('cmd');
      return;
    }
    let ally = game.party[i];
    if (ally.hp === ally.max) {
      toast('У героя полное здоровье');
      return;
    }
    game.items--;
    let v = Math.min(ally.max - ally.hp, 135);
    ally.hp += v;
    gain(10);
    effect('heal', p, [{ p: ally, v }], 'Аптечка  /  ' + names[i], nextHero);
    return;
  }
  if (mode === 'spell') {
    if (i === 2) {
      submode('cmd');
      return;
    }
    if (p.mp < 2) {
      toast('Нужно два заряда');
      return;
    }
    qte = { index: p.i * 2 + i, code: codes[p.i * 2 + i], n: 0, start: t };
    go('qte');
    return;
  }
  switch (i) {
    case 0:
      p.mp = Math.min(3, p.mp + 1);
      attack('normal');
      break;
    case 1:
      if (p.mp < 2) {
        toast('Атака и защита вернут заряд');
        return;
      }
      submode('spell');
      break;
    case 2:
      if (game.sync < 100 || living().length < 2) {
        toast('Нужно 100% и два живых героя');
        return;
      }
      game.sync = 0;
      attack('combo');
      break;
    case 3:
      if (!game.items) {
        toast('Аптечек нет');
        return;
      }
      submode('item');
      break;
    case 4:
      p.guard = true;
      p.mp = Math.min(3, p.mp + 2);
      gain(16);
      effect('guard', p, [], 'Защита   /   Заряд +2', nextHero);
      break;
    case 5:
      if (game.arena)
        choose(
          'Завершить забег?',
          [
            ['Вернуться к бою', () => go('battle')],
            ['Завершить', title],
          ],
          () => go('battle'),
        );
      else {
        setGame(structuredClone(checkpoint));
        enterWorld();
        toast('Тактическая передислокация!');
      }
      break;
  }
}
function qteKey(k) {
  if (screen !== 'qte') return;
  if (t - qte.start >= 4.8 || k !== qte.code[qte.n]) {
    cast(false);
    return;
  }
  sfx('move');
  if (++qte.n === qte.code.length) cast(true);
}
function cast(ok) {
  let p = game.party[fight.actor],
    msg = spells[p.i][qte.index % 2] + (ok ? '!' : '   /   Базовый эффект');
  p.mp -= 2;
  if (qte.index === 2) {
    let values = living().map((a) => {
      let v = Math.min(a.max - a.hp, Math.round(p.atk * (ok ? 2.45 : 1.55)));
      a.hp += v;
      return { p: a, v };
    });
    gain(14);
    effect('heal', p, values, msg, nextHero);
  } else if (qte.index === 5) {
    fight.shield = ok ? 0.33 : 0.57;
    gain(18);
    effect('guard', p, [], msg, nextHero);
  } else attack('spell', ok, msg);
}
function attack(type, ok = false, msg = '') {
  let p = game.party[fight.actor],
    combo = type === 'combo',
    spell = type === 'spell',
    crit = !spell && !combo && Math.random() < 0.1 + perk('crit') * 0.15;
  let multi = combo || (spell && qte.index === 1);
  const partner = living().find((a) => a !== p);
  let damage = combo
    ? (p.atk + partner.atk) * 3.25
    : spell
      ? p.atk * (multi ? 1.18 : 1.9) * (ok ? 1.88 : 1) * (1 + perk('spell') * 0.3)
      : p.atk * (crit ? 1.85 : 1);
  let values = (multi ? enemies() : [fight.enemies[fight.target]]).map((e) => {
    let v = Math.round(damage * (0.94 + 0.12 * Math.random()));
    /* @local */
    v += testing.damage;
    /* @endlocal */
    e.hp = Math.max(0, e.hp - v);
    return { e, v };
  });
  if (!combo) gain(spell ? (ok ? 19 : 13) : 12);
  effect(
    combo ? 'combo' : ok ? 'boom' : crit ? 'crit' : 'hit',
    p,
    values,
    combo
      ? names[p.i] + ' + ' + names[partner.i] + '   /   ЗВЁЗДНЫЙ ЗАЛП'
      : msg || (crit ? 'Критический удар!' : names[p.i] + '   /   Атака'),
    nextHero,
  );
}
function battleKey(k) {
  if (screen === 'qte') {
    if (k !== 'ok') qteKey(k);
    return;
  }
  if (screen === 'defeat') {
    if (k === 'ok' || k === 'back') finishLoss(k === 'ok');
    return;
  }
  if (screen === 'victory') {
    if (k === 'ok' || k === 'back') reward();
    return;
  }
  if (screen !== 'battle') return;
  if (k === 'back') {
    submode('cmd');
    return;
  }
  if (k === 'ok') {
    action(cursor);
    return;
  }
  if (k === '↑' || k === '↓') move(k === '↑' ? -1 : 1, battleOptions().length);
  else {
    const a = enemies(),
      i = a.findIndex((e) => e.i === fight.target);
    fight.target = a[(i + (k === '→' ? 1 : -1) + a.length) % a.length].i;
    sfx('move');
  }
}
function defeat() {
  sfx('bad');
  go('defeat');
}
function finishLoss(retry) {
  if (game.arena) {
    if (retry) startArena();
    else title();
    return;
  }
  setGame(structuredClone(checkpoint));
  restore();
  game.items = Math.max(3, game.items);
  if (retry) startFight(fight.o);
  else {
    enterWorld();
    save();
  }
}
/* @local */
function instantWin() {
  for (const e of fight.enemies) e.hp = 0;
  victory();
}
/* @endlocal */
function victory() {
  sfx('win');
  go('victory');
  game.items++;
  if (game.arena) {
    if (game.floor > best) {
      record(game.floor);
    }
    return;
  }
  game.level++;
  game.flags[fight.o.id] = true;
  for (let p of game.party) {
    p.max += 7;
    p.atk++;
    p.hp = Math.min(p.max, p.hp + Math.round(0.28 * p.max));
    p.mp = Math.min(3, p.mp + 1);
  }
  if (fight.boss) {
    restore();
    game.scene = { kind: 'victory', page: 0 };
  }
  if (fight.o.id === 'boss3') game.flags.end = true;
  save();
}
function reward() {
  if (game.arena) {
    pickPerk();
    return;
  }
  resumeStory();
}
const perks = [
  ['spell', 'Орбита   /   Стратагемы +30%'],
  ['crit', 'Салют   /   Шанс крита +15%'],
  ['regen', 'Термос   /   +10 ОЗ за раунд'],
  ['armor', 'Броня   /   Урон по отряду -8%'],
  ['sync', 'Дружба   /   Прирост синергии +3'],
  ['atk', 'Клинок   /   Сила всех +8'],
  ['max', 'Закалка   /   Здоровье всех +45'],
  ['heal', 'Привал   /   Полное лечение и заряд'],
];
function startArena(floor = 1) {
  setGame(newGame(true));
  game.floor = floor;
  arenaFight();
}
function arenaFight() {
  startFight({ id: 'arena', arg: game.floor % 5 === 0 ? 4 + rnd(3) : rnd(4) });
}
function pickPerk() {
  const a = perks.filter(([k]) => perk(k) < ({ armor: 7, crit: 6, sync: 5 }[k] || Infinity));
  let choices = [];
  while (choices.length < 3) {
    const [k, s] = a.splice(rnd(a.length), 1)[0];
    choices.push([
      s,
      () => {
        game.perks[k] = perk(k) + 1;
        for (let p of game.party) {
          if (k === 'atk') p.atk += 8;
          if (k === 'max') {
            p.max += 45;
            p.hp += 45;
          }
          p.hp = Math.min(p.max, p.hp + Math.round(0.26 * p.max));
          p.mp = Math.min(3, p.mp + 1);
        }
        if (k === 'heal') restore();
        game.floor++;
        arenaFight();
      },
    ]);
  }
  choose('Этаж ' + game.floor + ' пройден! Выбери усиление', choices, null);
}
function field() {
  night();
  const y = H - 104,
    rand = seed(353);
  box(0, y - 54, W, 165, gradient(y - 54, 66, '#7199d4', '#c4ddf8', '#80a6da'));
  for (let i = 0; i < 200; i++)
    box(rand() * W, y - 54 + rand() * 65, rand() * 12, 1, rand() > 0.5 ? '#ffffff66' : '#336abb66');
  for (let i = 0; i < 12; i++) {
    pine(i * 15, y - 50 + rand() * 6, rand() * 70 + 20, 1);
    pine(W - i * 15, y - 50 + rand() * 6, rand() * 70 + 20, 1);
  }
  if (game.arena || game.map === 3) {
    for (let i = 0; i < W; i += 32) {
      box(i, y - 68, 24, 16, '#3b4780');
      box(i, y - 68, 24, 3, ice);
    }
    for (let x of [16, W - 40]) {
      box(x, 0, 24, y - 47, '#25295d');
      box(x + 4, 0, 5, y - 47, '#53578c');
      box(x - 5, y - 63, 34, 16, '#424e87');
      box(x - 5, y - 63, 34, 3, gold);
    }
  }
}
function pos(obj) {
  const y = H - 110;
  if ('mp' in obj) return [X + [104, 147, 111][obj.i], y - 76 + obj.i * 38];
  if (fight.boss) return [X - 114, y - 10];
  return [X + [-153, -77, -163][obj.i], y - 64 + obj.i * 31];
}
function bossHalo(id, x, y, phase) {
  const color = phase ? '#ffa36e' : id === 4 ? '#72ffd5' : ice;
  glow(x, y, 84, phase ? '#f14b7a99' : '#50bbff7f');
  if (id === 6) {
    const angle = t * 0.42;
    for (let i = 0; i < 60; i++) {
      let a = (i * Math.PI) / 30,
        r = i % 5 ? 58 : 54;
      line(
        x + Math.cos(a) * r,
        y + Math.sin(a) * r,
        x + Math.cos(a) * 61,
        y + Math.sin(a) * 61,
        i % 5 ? color : gold,
        i % 5 ? 1 : 2,
      );
      if (i % 5 === 0) star(x + Math.cos(a) * 65, y + Math.sin(a) * 65, 2, gold);
    }
    for (let sign of [-1, 1])
      for (let i = 0; i < 5; i++) {
        let a = x + sign * (76 - i * 6),
          b = y - 27 + Math.sin(angle * 5) * 3 + i * 11;
        line(x + sign * 25, y + 8 + i * 5, a, b, ink, 5);
        line(x + sign * 25, y + 8 + i * 5, a, b, color, 3);
        star(a, b, 3, white);
      }
  } else {
    for (let i = 0; i < 8; i++) {
      const k = (i * Math.PI) / 4 + t * 0.48;
      const a = x + Math.sin(k) * 62,
        b = y + Math.cos(k) * 48;
      if (id === 5) {
        box(a - 6, b - 4, 12, 8, white);
        line(a - 6, b - 4, a, b + 1, red);
        line(a, b + 1, a + 5, b - 4, red);
      } else star(a, b, 3, color);
    }
  }
}
function actors(anim, u) {
  for (let obj of [...fight.enemies, ...game.party]) {
    const friend = 'mp' in obj,
      i = obj.i,
      target = anim && fx.values.some((v) => (v.e || v.p) === obj);
    if (!obj.hp && !target && !friend) continue;
    let [x, y] = pos(obj),
      blink = target && u < 0.6 && Math.floor(u * 12) % 2 === 1;
    if (
      anim &&
      (fx.source === obj || (fx.kind === 'combo' && friend && obj === living().find((a) => a !== fx.source)))
    )
      x += Math.round((friend ? -1 : 1) * 32 * Math.sin(Math.PI * u));
    disk(x, y, friend ? 18 : fight.boss ? 53 : 21, '#10173a66', 0.21);
    const bob = Math.round(Math.sin(t * 3 + i * 2));
    if (friend) {
      if (obj.hp || target) hero(i, x, y + bob, 2, true, blink);
      else {
        txt('ОЗ 0', x, y - 13, red, 1, 'center');
        continue;
      }
      if (obj.guard || fight.shield) disk(x - 19, y - 17, 4, ice, 2);
      if (!anim && i === fight.actor) star(x - 25, y - 22, 4, gold);
    } else {
      const z = fight.boss ? 6 : 3;
      if (fight.boss) bossHalo(obj.id, x, y - 46, fight.phase);
      enemyArt(obj.id, x, y + bob, z, blink);
      if (fight.boss && obj.id === 6) {
        const cy = y + bob - 35;
        disk(x, cy, 14, ink);
        disk(x, cy, 12, gold);
        disk(x, cy, 10, '#482769');
        for (let i = 0; i < 12; i++) {
          let a = (i * Math.PI) / 6;
          box(x + Math.sin(a) * 9, cy + Math.cos(a) * 9, 1, 1, white);
        }
        line(x, cy, x - 5, cy - 5, white, 2);
        line(x, cy, x, cy - 8, gold, 2);
        star(x, cy, 2, white);
        for (let s of [-1, 1]) {
          glow(x + 12 * s, y + bob - 56, 11, fight.phase ? '#ff3e42cb' : '#ffb337ad');
          star(x + 12 * s, y + bob - 56, 3, fight.phase ? red : gold);
        }
      }
      const w = fight.boss ? 92 : 46;
      bar(x - w / 2, y + 2, w, obj.hp / obj.max, red);
      if (!anim && fight.target === i) txt('→', x - w / 2 - 22, y - 22, gold, 2);
      if (screen === 'battle') area(x - w / 2 - 6, y - z * 16, w + 12, z * 16 + 8, () => (fight.target = i));
    }
  }
}
function showFX(u) {
  const { kind, values } = fx,
    boom = kind === 'boom' || kind === 'combo';
  for (let { p, e, v } of values) {
    const [x, y] = pos(p || e),
      heal = kind === 'heal';
    if (boom) {
      const r = Math.ceil(Math.sin(u * Math.PI) * 14);
      box(x - r, 0, r * 2, y, kind === 'combo' ? '#38ecfcbb' : '#ffb238bb');
      box(x - r / 2, 0, r, y, '#ffffffcd');
      glow(x, y - 20, 61, '#ffe05eee');
      if (kind === 'combo') {
        for (let a of [fx.source, living().find((p) => p !== fx.source)]) {
          let [sx, sy] = pos(a);
          line(sx, sy - 17, x, y - 18, ice, 4);
          line(sx, sy - 16, x, y - 17, white, 2);
        }
      }
    }
    if (!boom && !heal && u < 0.52) {
      const f = Math.min(1, u * 2.7),
        d = Math.max(0, f - 0.42);
      line(x - 21 + 42 * d, y - 3 - 39 * d, x - 21 + 42 * f, y - 3 - 39 * f, gold, 3);
      line(x - 20 + 42 * d, y - 3 - 39 * d, x - 20 + 42 * f, y - 3 - 39 * f, white, 1);
    }
    for (let j = 0; j < (boom ? 28 : 10); j++) {
      const k = u * (boom ? 65 : 23),
        a = x + Math.sin(j * 17) * k,
        b = y - 19 + Math.cos(j * 17) * k * 0.7;
      star(a, b, heal || boom ? 2 : 1, heal ? mint : j % 2 ? gold : white);
    }
    const s = (heal ? '+' : '-') + v;
    txt(
      s,
      x,
      Math.max(39, y - 44 - Math.round(Math.sin(Math.PI * u) * 20)),
      heal ? mint : boom ? gold : white,
      2,
      'center',
    );
  }
  if (boom && u < 0.12) box(0, 0, W, H, '#fff6d682');
}
function combatReadout() {
  if (screen === 'effect') return [fx.msg, ''];
  const p = game.party[fight.actor];
  if (screen === 'qte') return [spells[p.i][qte.index % 2], [...qte.code.slice(qte.n)].join('  ')];
  const target = fight.enemies[fight.target];
  const subject = names[p.i] + '  ·  ' + battleOptions()[cursor];
  const status = 'ОЗ ' + p.hp + '/' + p.max + '   Заряд ' + p.mp + '/3   Тим-ап ' + game.sync + '%';
  const enemy =
    fight.boss && fight.round % 3 === 0
      ? 'Защити отряд от Полярной ночи!'
      : '←  ' + foes[target.id] + '  ' + target.hp + '/' + target.max + '  →';
  return [subject, status + '\n' + enemy];
}
function battleUI() {
  const y = H - 98,
    x = X - 232,
    p = game.party[fight.actor] || game.party[0],
    active = screen === 'battle';
  const opts = battleOptions();
  panel(x, y, 129, 94);
  panel(x + 131, y, 333, 94);
  opts.forEach((s, i) => {
    let yy = y + 9 + i * 13,
      selected = active && i === cursor;
    if (selected) {
      box(x + 5, yy - 2, 119, 12, '#517dd1');
      glove(x + 9, yy);
    }
    const disabled =
      mode === 'cmd' &&
      ((i === 1 && p.mp < 2) || (i === 2 && (game.sync < 100 || living().length < 2)) || (i === 3 && !game.items));
    txt(
      s + (mode === 'cmd' && i === 3 ? ' ' + game.items : ''),
      x + 27,
      yy,
      disabled ? dim : selected ? gold : white,
    );
    if (active) area(x + 4, yy - 2, 121, 13, () => action(i), i);
  });
  game.party.forEach((a, i) => {
    const yy = y + 11 + i * 17;
    txt(names[i], x + 144, yy, i === fight.actor ? gold : a.hp ? white : red);
    bar(x + 193, yy + 1, 89, a.hp / a.max, a.hp < a.max * 0.3 ? red : mint, 5);
    txt(a.hp + '/' + a.max, x + 292, yy);
    for (let j = 0; j < 3; j++) {
      frame(x + 364 + j * 11, yy, 8, 7, j < a.mp ? ice : ink, 1);
    }
    if (a.guard) txt('Щит', x + 404, yy, ice);
  });
  txt('Тим-ап', x + 144, y + 62, gold);
  bar(x + 193, y + 63, 191, game.sync / 100, gold, 5);
  txt(game.sync + '%', x + 395, y + 62, gold);
  const hints = [
    'Удар и заряд +1. Смена цели ← →',
    'Мощная команда за 2 заряда',
    'Два героя бьют всех врагов',
    'Лечение или воскрешение',
    'Урон -73% и заряд +2',
    game.arena ? 'Завершить забег' : 'Отойти и вернуть припасы',
  ];
  const skills = [
    'Удар с орбиты по одной цели',
    'Залп по всем противникам',
    'Лечение всех живых героев',
    'Удар светом по одной цели',
    'Сильный удар по одной цели',
    'Снизить урон по всем на раунд',
  ];
  let hint =
    mode === 'cmd'
      ? hints[cursor]
      : mode === 'spell' && cursor < 2
        ? skills[fight.actor * 2 + cursor]
        : mode === 'item'
          ? 'Кому дать аптечку?'
          : 'К командам';
  txt(active ? hint : '', x + 144, y + 77, ice);
  const target = fight.enemies[fight.target];
  let msg =
    screen === 'effect'
      ? fx.msg
      : fight.boss && fight.round % 3 === 0
        ? 'Опасность! Защити отряд от Полярной ночи!'
        : foes[target.id] + '  ' + target.hp + '/' + target.max + '    /    Раунд ' + fight.round;
  if (game.arena && screen !== 'effect') msg = 'Этаж ' + game.floor + '   ' + msg;
  let w = Math.max(238, width(msg) + 34);
  panel(X - (w >> 1), 8, w, 23);
  txt(msg, X, 16, fight.boss && fight.round % 3 === 0 ? red : gold, 1, 'center');
}
function drawBattle() {
  const anim = screen === 'effect',
    u = anim ? clamp((t - fx.at) / fx.duration, 0, 1) : 0;
  c.save();
  cached(game.arena || game.map === 3 ? 'tower' : 'forest', field);
  if (anim && ['boom', 'combo', 'crit', 'hit'].includes(fx.kind) && u < 0.45) {
    const d = fx.kind === 'hit' ? 2 : 5;
    c.translate(rnd(2 * d) - d, rnd(2 * d) - d);
    c.drawImage(canvas, 0, 0);
  }
  actors(anim, u);
  snowfall(42);
  if (anim) showFX(u);
  c.restore();
  if (screen === 'qte') {
    const left = 1 - (t - qte.start) / 4.8;
    const x = X - 137,
      y = H - 135;
    panel(x, y, 274, 130);
    txt(spells[fight.actor][qte.index % 2], X, y + 12, gold, 1, 'center');
    const code = qte.code;
    [...code].forEach((a, i) =>
      txt(
        a,
        X + (i - (code.length - 1) / 2) * 35,
        y + 31,
        i < qte.n ? mint : i === qte.n ? gold : white,
        3,
        'center',
      ),
    );
    bar(x + 17, y + 61, 240, left, left < 0.3 ? red : gold, 6);
    arrows(y + 78, qteKey);
    txt('Введи стрелки или WASD', X, y + 115, white, 1, 'center');
    if (left <= 0) cast(false);
  } else if (['victory', 'defeat'].includes(screen)) {
    const win = screen === 'victory',
      a = game.arena;
    box(0, 0, W, H, '#08123480');
    panel(X - 160, Y - 64, 320, 128);
    txt(win ? 'ПОБЕДА!' : 'ОТРЯД ПАЛ', X, Y - 46, win ? gold : red, 2, 'center');
    txt(
      a
        ? 'Этаж ' + game.floor + '   /   Рекорд ' + best
        : win
          ? 'Уровень ' + game.level + '   /   Сила +1   /   ОЗ +7'
          : 'Попробуем с полным здоровьем?',
      X,
      Y - 15,
      white,
      1,
      'center',
    );
    txt(
      win ? 'Аптечка +1' : a ? 'Время для нового забега' : 'Управляемая демократия ждёт',
      X,
      Y + 2,
      ice,
      1,
      'center',
    );
    if (win) button(a ? 'К усилениям' : 'Дальше', X - 55, Y + 24, 110, reward, true);
    else {
      button('Повторить', X - 124, Y + 24, 114, () => finishLoss(true), true);
      button(a ? 'В меню' : 'На карту', X + 9, Y + 24, 114, () => finishLoss(false));
    }
  } else battleUI();
  if (anim && u >= 1) fx.done();
}
export { battleKey, drawBattle, startArena, foes, enemyArt, startFight, instantWin, combatReadout };
