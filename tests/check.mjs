import fs from 'node:fs';
import vm from 'node:vm';
const body = fs.readFileSync('dist/index.html', 'utf8').split('<script>')[1].split('</script>')[0];
const test = fs.readFileSync('tests/playthrough.js', 'utf8') + '\n' + fs.readFileSync('tests/debug.js', 'utf8');
for (const [accuracy, fast] of [
  [1, false],
  [0.65, false],
  [0, false],
  [0.5, true],
  [0, true],
]) {
  const storage = new Map(),
    fn = () => {},
    ctx = new Proxy({}, { get: (_, key) => (key.startsWith('create') ? () => ({ addColorStop: fn }) : fn) }),
    canvas = { getContext: () => ctx };
  const sandbox = {
    innerWidth: 1280,
    innerHeight: 720,
    document: { querySelector: () => canvas, createElement: () => canvas },
    window: { addEventListener: fn },
    localStorage: { getItem: (key) => storage.get(key), setItem: (k, v) => storage.set(k, v) },
    console,
    requestAnimationFrame: fn,
    structuredClone,
    accuracy,
    fast,
    coverage: accuracy === 1,
  };
  vm.runInNewContext(
    body
      .replace('"use strict";', '"use strict"; Math.random=seed(127);')
      .replace(/\}\)\(\);\s*$/, '\n' + test + '\n})();'),
    sandbox,
    { timeout: 30000 },
  );
}
