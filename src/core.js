import { sfx } from './audio.js';
const canvas = document.querySelector('canvas');
let c = canvas.getContext('2d', { alpha: false });
let W,
  H,
  X,
  Y,
  t = 0,
  hits = [],
  screen = 'title',
  cursor = 0,
  notice = '',
  noticeEnd = 0;
const white = '#fffdf2',
  gold = '#ffdf77',
  ice = '#89e8ff',
  dim = '#8297c8',
  ink = '#091333',
  red = '#ff9083',
  mint = '#8dffc1';
const clamp = (v, a, b) => Math.max(a, Math.min(v, b)),
  rnd = (n) => Math.floor(Math.random() * n);
function seed(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const dirs = ['↑', '→', '↓', '←'],
  held = new Set();
function select(i) {
  cursor = i;
}
function beginFrame(dt) {
  t += dt;
  hits = [];
}
function onSurface(img, fn) {
  const old = c;
  c = img.getContext('2d');
  try {
    fn();
  } finally {
    c = old;
  }
}
function resize() {
  const w = canvas.clientWidth || innerWidth,
    h = canvas.clientHeight || innerHeight;
  const scale = Math.min(w / 480, h / 288);
  W = canvas.width = Math.round(w / scale);
  H = canvas.height = Math.round(h / scale);
  X = W >> 1;
  Y = H >> 1;
  c.imageSmoothingEnabled = false;
}
function box(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
}
function line(x, y, x2, y2, col, w = 1) {
  const n = Math.max(Math.abs(x2 - x), Math.abs(y2 - y), 1);
  for (let i = 0; i <= n; i++)
    box(Math.round(x + ((x2 - x) * i) / n), Math.round(y + ((y2 - y) * i) / n), w, w, col);
}
function disk(x, y, r, col, aspect = 1) {
  for (let j = -Math.floor(r * aspect); j <= r * aspect; j++) {
    const k = Math.round(Math.sqrt(Math.max(0, r * r - (j * j) / (aspect * aspect))));
    box(x - k, y + j, 2 * k + 1, 1, col);
  }
}
function gradient(y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
// Hand-lettered bitmap, five columns, seven rows plus descenders.
const font = {};
function glyphs(chars, str) {
  str
    .trim()
    .split(/\s+/)
    .forEach((a, i) => (font[chars[i]] = a.split('').map((x) => parseInt(x, 32))));
}
glyphs(
  'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ',
  'ehhhvhh vgguhhu uhhuhhu vgggggg 7aaaaavh vgguggv a0vgsgv hllvllh eh161he hhjlphh a0hjlph hikokih 799999h hrllhhh hhhvhhh ehhhhhe vhhhhhh uhhuggg ehggghe v444444 hhha48g 4ellle4 hha4ahh hhhhhv1 hhhf111 hlllllv lllllv1 o88e99e hhhtllt ggguhhu eh171he irlllri fhhf9hh',
);
glyphs(
  'абвгдеёжзийклмнопрстуфхцчшщъыьэюя',
  '00e1fhf 36guhhe 00uhuhu 00vgggg 007aaavh 00ehvge a0ehvge 00hlelh 00e161e 00hjlph a4hjlph 00ikoki 007999h 00hrllh 00hhvhh 00ehhhe 00vhhhh 00uhhugg 00eggge 00v4444 00hhf1he 44ellle44 00ha4ah 00hhhhv1 00hhf11 00llllv 00llllv1 00o8e9e 00hhtlt 00gguhu 00e171e 00irlli 00fhf9h',
);
glyphs('0123456789', 'ehjlphe 4c4444e eh1248v u11611u 26aiv22 vggu11u egguhhe v124888 ehhehhe ehhf11e');
glyphs(
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  'ehhhvhh uhhuhhu ehggghe uhhhhhu vgguggv vgguggg ehgnhhe hhhvhhh e44444e 71111he hikokih ggggggv hvrllhh hpljhhh ehhhhhe uhhuggg ehhhlid uhhukih fgge11u v444444 hhhhhhe hhhhha4 hhhllla hha4ahh hha4444 v1248gv',
);
glyphs(
  '.,!?-+/%()«»…—=<>↑↓←→*#[]',
  '0000044 00000448 4444404 eh12404 000e000 004e400 112448g ph248hj 2488842 8422248 005aka5 00kalak 000000l 000v000 00v0v00 0248420 0842480 4ev4444 4444ve4 048vg84 042v124 04ele40 avava00 e88888e e22222e',
);
font[':'] = [0, 4, 4, 0, 4, 4, 0];
font[' '] = [];
font['–'] = font['—'];
font['|'] = [4, 4, 4, 4, 4, 4, 4];
font['"'] = [10, 10];
font['’'] = [4, 4, 8];
const stamps = {};
function stamp(ch) {
  if (stamps[ch]) return stamps[ch];
  const rows = font[ch] || font[ch.toUpperCase()] || font['?'],
    bits = rows.reduce((a, b) => a | b, 0);
  let left = bits ? Math.clz32(bits) - 27 : 0,
    w = bits ? 5 - left - Math.log2(bits & -bits) : 3,
    pts = [];
  rows.forEach((row, j) => {
    for (let i = 0; i < 5; i++) if (row & (16 >> i)) pts.push([i - left, j]);
  });
  return (stamps[ch] = { w, pts });
}
function width(s, z = 1) {
  return (Array.from(String(s)).reduce((n, k) => n + stamp(k).w + 1, 0) - 1) * z;
}
function txt(s, x, y, col = white, z = 1, align = 'left', shadow = true) {
  s = String(s);
  x = Math.round(x - (align === 'center' ? width(s, z) / 2 : align === 'right' ? width(s, z) : 0));
  y = Math.round(y);
  for (const ch of s) {
    let g = stamp(ch);
    if (shadow) for (let [i, j] of g.pts) box(x + i * z + z, y + j * z + z, z, z, '#071031');
    for (let [i, j] of g.pts) box(x + i * z, y + j * z, z, z, col);
    x += (g.w + 1) * z;
  }
}
function wrap(s, max) {
  let a = [''];
  for (let w of s.split(' ')) {
    if (width((a.at(-1) + ' ' + w).trim()) > max && a.at(-1)) a.push('');
    for (let ch of (a.at(-1) ? ' ' : '') + w) {
      if (width(a.at(-1) + ch) > max) a.push('');
      a[a.length - 1] += ch;
    }
  }
  return a;
}
function frame(x, y, w, h, col, r = 2) {
  box(x + r, y, w - 2 * r, h, col);
  box(x, y + r, w, r ? h - r * 2 : h, col);
  if (r > 1) box(x + 1, y + 1, w - 2, h - 2, col);
}
function panel(x, y, w, h) {
  frame(x + 2, y + 3, w, h, '#03081f99', 3);
  frame(x - 1, y - 1, w + 2, h + 2, ink, 3);
  frame(x, y, w, h, '#7896d2');
  frame(x + 1, y + 1, w - 2, h - 3, white);
  frame(x + 2, y + 2, w - 4, h - 5, '#c7e4ff');
  frame(x + 3, y + 3, w - 6, h - 6, '#16245b');
  frame(x + 4, y + 4, w - 8, h - 8, gradient(y, h, '#2857bcfa', '#18389bf7', '#0a1d6bfa', '#081450fa'), 1);
}
function area(x, y, w, h, fn, hover) {
  hits.push({ x, y, w, h, fn, hover });
}
function hit(x, y) {
  return hits.findLast((a) => x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h);
}
function button(s, x, y, w, fn, sel = false, col = white, h = 20) {
  panel(x, y, w, h);
  if (sel) box(x + 4, y + 4, w - 8, h - 8, '#55bcff52');
  txt(s, x + w / 2, y + h / 2 - 4, sel ? gold : col, 1, 'center');
  area(x, y, w, h, fn);
}
function sprite(rows, pal, x, y, z = 1, flip = false) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (pal[row[i]]) box(x + (flip ? row.length - 1 - i : i) * z, y + j * z, z, z, pal[row[i]]);
  });
}
function glove(x, y, z = 1) {
  sprite(
    [
      '...kkkkkk.....',
      '..kwwwwwkkkkk.',
      '.kwwwwwwwwwwk.',
      'kkbbwwwwwkkkk.',
      'kwbbwwwwwwk...',
      'kwbbwwwwwkk...',
      'kxbbwwwwwk....',
      'kkkxbbbbk.....',
      '...kkkkk......',
    ],
    { k: ink, w: white, b: '#bed7ff', x: '#678bcc' },
    x,
    y,
    z,
  );
}
function go(next, i = 0) {
  screen = next;
  cursor = i;
  hits = [];
}
function move(d, n) {
  cursor = (cursor + d + n) % n;
  sfx('move');
}
function toast(msg) {
  notice = msg;
  noticeEnd = msg ? t + 2.6 : 0;
}
function bar(x, y, w, v, color, h = 4) {
  box(x - 1, y - 1, w + 2, h + 2, ink);
  box(x, y, w, h, '#253060');
  box(x, y, Math.round(w * clamp(v, 0, 1)), h, color);
  if (h > 2) box(x, y, Math.round(w * clamp(v, 0, 1)), 1, '#ffffff77');
}
export {
  c,
  box,
  white,
  seed,
  W,
  t,
  H,
  clamp,
  gold,
  ink,
  disk,
  width,
  canvas,
  Y,
  gradient,
  X,
  line,
  sprite,
  txt,
  rnd,
  screen,
  panel,
  dim,
  red,
  area,
  go,
  toast,
  cursor,
  move,
  ice,
  bar,
  mint,
  glove,
  frame,
  button,
  dirs,
  held,
  hit,
  select,
  beginFrame,
  noticeEnd,
  notice,
  resize,
  wrap,
  onSurface,
};
