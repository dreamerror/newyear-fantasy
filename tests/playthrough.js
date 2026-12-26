// Run inside the packed game with a deterministic clock and a mock Canvas.
let turns = 0,
  rounds = 0,
  battles = 0,
  dialogs = 0,
  losses = 0;
function check(condition, label) {
  if (!condition) throw Error(label + ' ' + screen + ' ' + JSON.stringify([game?.map, game?.x, game?.y, fight?.o]));
}
function readAll() {
  while (screen === 'talk') {
    // Loading any important scene must resume the current page and keep rewards unchanged.
    if (coverage && dialogueType === 'checkpoint') {
      const expected = JSON.stringify([game.map, game.level, game.items, game.party, queue]);
      title();
      titlePick(1);
      options[0][1]();
      check(
        screen === 'talk' && JSON.stringify([game.map, game.level, game.items, game.party, queue]) === expected,
        'scene resume',
      );
    }
    dialogs++;
    advance();
  }
}
function completeBattle(skill = 1) {
  let turnsInFight = 0;
  while (!['victory', 'defeat'].includes(screen)) {
    if (screen === 'talk') {
      readAll();
      continue;
    }
    if (screen === 'effect') {
      if (coverage) {
        beginFrame(0.25);
        drawBattle();
      }
      beginFrame(2);
      if (coverage) drawBattle();
      else fx.done();
      continue;
    }
    check(screen === 'battle', 'battle expected');
    if (coverage) drawBattle();
    const p = game.party[fight.actor],
      weak = living().some((a) => a.hp < a.max * 0.57);
    if (living().length === 1 && game.items) {
      action(3);
      action(game.party.find((a) => !a.hp).i);
    } else if (game.sync >= 100 && living().length >= 2) action(2);
    else if (p.mp >= 2) {
      action(1);
      action(
        p.i === 1
          ? weak
            ? 0
            : 1
          : p.i === 2
            ? fight.boss && fight.round % 3 === 0
              ? 1
              : 0
            : enemies().length > 1
              ? 1
              : 0,
      );
      if (coverage) drawBattle();
      if (Math.random() < skill) for (let k of qte.code) input(k);
      else qteKey('miss');
    } else if (weak && game.items && living().some((a) => a.hp < 0.35 * a.max)) {
      action(3);
      action(living().sort((a, b) => a.hp - b.hp)[0].i);
    } else action(fight.boss && fight.round % 3 === 0 ? 4 : 0);
    turns++;
    check(++turnsInFight < 200, 'battle duration');
  }
  rounds += fight.round;
  battles++;
  if (screen === 'defeat') {
    losses++;
    return false;
  }
  reward();
  return true;
}
function visit(id) {
  const target = here().objects.find((o) => o.id === id);
  check(target, id);
  camX = camY = 0;
  mapClick(target.x * 16 + 8, target.y * 16 + 8);
  check(path.length, 'unreachable ' + id);
  while (path.length) {
    t += 0.2;
    updateWorld();
  }
  readAll();
  if (screen === 'choice' && here().objects.find((o) => o.id === id).type === 'fire') {
    options[1][1]();
    readAll();
  }
  if (screen === 'battle') {
    let attempts = 0;
    while (!completeBattle(accuracy)) {
      check(++attempts < 6, 'stuck at ' + id);
      finishLoss(true);
    }
    readAll();
  }
  if (screen === 'circuit') {
    for (let i = 0; i < 30 && screen === 'circuit'; i++) hint();
    check(screen === 'talk', 'circuit');
    readAll();
  }
  if (screen === 'choice' && id.startsWith('mail')) {
    options[mailChallenges[id][3]][1]();
    readAll();
  }
  if (screen === 'puzzle') {
    check(memoryReadout()[1].join('') === pattern.join(''), 'memory preview');
    t += 5;
    check(memoryReadout()[1].join('') === '?????', 'memory input');
    for (const k of pattern) input(k);
    readAll();
  }
  if (screen === 'choice') {
    logicTest();
    readAll();
  }
}
function logicTest() {
  options[0][1]();
  readAll();
  options[1][1]();
}
startStory();
readAll();
save(true);
const fastRoute = [
  'gate',
  'a1',
  'a5',
  'west',
  'a2',
  'a6',
  'east',
  'boss1',
  'next1',
  'mail3',
  'b2',
  'b4',
  'mail1',
  'b3',
  'b5',
  'mail2',
  'b7',
  'boss2',
  'next2',
  'c1',
  'c3',
  'memory',
  'c2',
  'c4',
  'logic',
  'boss3',
];
for (let id of typeof fast !== 'undefined' && fast
  ? fastRoute
  : [
      'first',
      'home',
      'gate',
      'a1',
      'extra1',
      'blade',
      'a3',
      'a5',
      'west',
      'f1',
      'a2',
      'med',
      'a4',
      'lost',
      'coat',
      'a6',
      'east',
      'f1',
      'boss1',
      'next1',
      'f2',
      'mail3',
      'b2',
      'belt',
      'b4',
      'mail1',
      'b6',
      'pin',
      'f3',
      'b1',
      'extra2',
      'b3',
      'gift',
      'b5',
      'mail2',
      'b7',
      'f3',
      'boss2',
      'next2',
      'f4',
      'c1',
      'extra3',
      'c3',
      'memory',
      'f4',
      'c2',
      'tea',
      'c4',
      'logic',
      'f5',
      'boss3',
    ])
  visit(id);
check(screen === 'ending' && game.flags.end, 'ending');
check(count(['extra1', 'extra2', 'extra3']) === (typeof fast !== 'undefined' && fast ? 0 : 3), 'postcards');
check(readSave('manual').level === 1 && readSave('auto').flags.end, 'slots');
console.log({ accuracy, battles, turns, rounds, dialogs, losses, steps: game.steps });
title();
titlePick(1);
options[0][1]();
check(screen === 'ending' && !game.scene, 'completed epilogue should open the gift');
startArena();
let cleared = 0;
while (cleared < 12 && completeBattle()) {
  check(screen === 'choice' && options.length === 3 && new Set(options.map((a) => a[0])).size === 3, 'perks');
  options[0][1]();
  cleared++;
}
check(cleared >= 1 && readSave('best') === cleared && readSave('auto').flags.end, 'arena saves');
console.log({ cleared });
startStory();
readAll();
startFight({ arg: 6, id: 'boss3' });
action(1);
action(0);
t += 5;
drawBattle();
check(screen === 'effect', 'QTE timeout');
while (screen !== 'defeat') {
  if (screen === 'effect') fx.done();
  else action(0);
}
finishLoss(true);
check(screen === 'battle' && living().length === 3, 'retry');
action(5);
check(screen === 'world' && !flag('boss3'), 'escape');
