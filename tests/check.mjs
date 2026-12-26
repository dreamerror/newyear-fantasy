import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

function readBuild(dir) {
  const page = fs.readFileSync(dir + '/index.html', 'utf8');
  assert.match(page, /<link rel="icon"[^>]+href="\.\/favicon\.svg"/);
  assert.deepEqual(fs.readFileSync(dir + '/favicon.svg'), fs.readFileSync('favicon.svg'));
  const meta = Object.fromEntries(
    [...page.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)">/g)].map(([, key, value]) => [key, value]),
  );
  assert.equal(meta['og:title'], 'Новогодняя фантазия');
  assert.ok(meta['og:description']);
  assert.equal(meta['og:url'], 'https://dreamerror.github.io/newyear-fantasy/');
  assert.equal(meta['og:image'], meta['og:url'] + 'cover.png');
  assert.equal(meta['twitter:card'], 'summary_large_image');
  for (const key of ['title', 'description', 'image', 'image:alt']) {
    assert.equal(meta['twitter:' + key], meta['og:' + key]);
  }
  const png = fs.readFileSync(dir + '/cover.png');
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), Number(meta['og:image:width']));
  assert.equal(png.readUInt32BE(20), Number(meta['og:image:height']));
  return page;
}

const pages = readBuild('dist-pages');
const local = readBuild('dist');
assert.doesNotMatch(pages, /debug|test-tab|data-test|instantWin|testing\.|runTest|['"]F9['"]|@(?:end)?local/i);
assert.match(local, /function setupDebug\(/);
const playthrough = fs.readFileSync('tests/playthrough.js', 'utf8');
for (const [accuracy, fast, withDebug = false] of [
  [1, false],
  [0.65, false],
  [0, false],
  [0.5, true],
  [0, true],
  [0.65, false, true],
]) {
  const body = (withDebug ? local : pages).split('<script>')[1].split('</script>')[0];
  const test = playthrough + (withDebug ? '\n' + fs.readFileSync('tests/debug.js', 'utf8') : '');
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
