// Run after a completed story and an arena run. Test commands must not affect either save.
const before = JSON.stringify(['auto', 'manual', 'best'].map((k) => readSave(k)));
title();
runTest('win');
check(!testing.slots && screen === 'title', 'no instant win outside a fight');
for (const n of [0, 1, 2, 3]) {
  runTest('map-' + n, true);
  check(screen === 'talk', 'arrival scene');
  readAll();
  check(screen === 'world' && game.map === n && openCell(game.x, game.y) && !objectAt(game.x, game.y), 'teleport');
  save(true);
}
for (const n of [1, 2, 3]) {
  runTest('boss-' + n, true);
  check(screen === 'talk', 'boss introduction');
  readAll();
  check(screen === 'battle' && fight.o.id === 'boss' + n, 'start boss');
  action(1);
  action(0);
  check(screen === 'qte', 'start spell');
  runTest('win');
  check(screen === 'victory' && flag('boss' + n), 'instant win in QTE');
  reward();
  readAll();
  check(screen === (n === 3 ? 'ending' : 'world'), 'boss reward');
}
runTest('boss-3');
runTest('power');
action(0);
check(fx.values[0].v >= 1000, 'flat damage bonus');
runTest('win');
check(screen === 'victory', 'instant win mid-animation');
runTest('power');
check(!testing.damage, 'damage toggle');
runTest('boss-3');
fight.enemies[0].hp = 100;
nextHero();
check(screen === 'talk' && inFight(), 'phase two dialogue');
runTest('win');
check(screen === 'victory', 'instant win in phase two');
runTest('map-3');
runTest('chimes');
check([1, 2, 3].every((n) => flag('boss' + n)) && taskIds.flat().every(flag), 'three chimes');
visit('boss3');
check(screen === 'ending', 'chime shortcut');
runTest('epilogue');
check(screen === 'talk', 'epilogue shortcut');
readAll();
check(screen === 'ending', 'epilogue leads to gift');
title();
runTest('gift');
check(screen === 'ending', 'direct gift');
runTest('arena', false, 0);
check(screen === 'ending', 'invalid floor');
runTest('arena', false, 55);
check(game.floor === 55 && fight.boss, 'chosen arena boss');
game.party[1].hp = 0;
game.party[2].mp = 0;
runTest('heal');
check(
  game.floor === 55 && game.arena && game.party.every((p) => p.hp === p.max && p.mp === 3),
  'full heal in arena',
);
runTest('win');
reward();
check(options.length === 3 && readSave('best') === 55, 'test arena rewards');
options[0][1]();
check(game.floor === 56, 'arena continues from chosen floor');
endTest();
check(!testing.slots && !testing.damage && screen === 'title', 'exit test mode');
check(before === JSON.stringify(['auto', 'manual', 'best'].map((k) => readSave(k))), 'normal saves unchanged');
