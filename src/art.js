import {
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
  canvas,
  Y,
  gradient,
  X,
  line,
  sprite,
  txt,
} from './core.js';

function glow(x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  box(x - r, y - r, r * 2, r * 2, g);
}
function star(x, y, r, col = white) {
  box(x - r, y, 2 * r + 1, 1, col);
  box(x, y - r, 1, 2 * r + 1, col);
  if (r > 2) box(x - 1, y - 1, 3, 3, col);
}
function snowfall(count = 90) {
  const rand = seed(777);
  for (let i = 0; i < count; i++) {
    const v = rand(),
      x = (rand() * W + t * v * 4 + Math.sin(i + t * 0.8) * 5 + W) % W,
      y = (rand() * H + t * (6 + v * 15)) % H;
    box(x, y, v > 0.9 ? 2 : 1, 1, v > 0.6 ? '#ebffffda' : '#b2d8ff90');
  }
}
function pine(x, y, h, shade = 0) {
  const pal = [
    ['#061331', '#102958', '#214786', '#4371ac', '#8ab7de'],
    ['#102558', '#193970', '#2d5295', '#679ad2', '#c0e8ff'],
    ['#253e79', '#315993', '#4073ad', '#7bafe1', '#9fdafe'],
  ][shade];
  const f = seed(Math.floor(x * 27 + y * 91 + h));
  x = Math.round(x);
  y = Math.round(y);
  h = Math.round(h);
  box(x - Math.ceil(h / 32), y - h, Math.ceil(h / 16), h, pal[0]);
  for (let a = 7; a >= 1; a--) {
    const w = Math.ceil((h * (a + 1)) / 33),
      top = y - h + Math.floor((h * (a - 1)) / 10),
      depth = Math.floor(h * 0.13 + w * 0.78);
    for (let i = -w; i <= w; i++) {
      let edge = Math.abs(i / w),
        k = top + Math.floor(edge * depth * 0.84 + f() * h * 0.04),
        len = Math.floor((1 - edge * 0.8) * depth * 0.88 + f() * h * 0.045);
      box(x + i, k, 1, len, pal[0]);
      box(x + i, k, 1, len * 0.68, pal[1]);
      box(x + i, k, 1, len * 0.33, pal[2]);
      if (edge > 0.22 || a === 1) {
        const l = Math.floor((0.12 + f() * 0.12) * len);
        box(x + i, k - 1, 1, l + 1, pal[3]);
        if (i > 0 || f() > 0.45) box(x + i, k - 1, 1, Math.ceil(l * 0.46), pal[4]);
      }
    }
  }
}
function mountain(x, y, h, w, pal, r) {
  let ridge = 0;
  for (let j = 0; j < h; j++) {
    ridge = clamp(ridge + r() * 4 - 2, -j * 0.42, j * 0.42);
    let l = Math.floor((-w * j) / h + r() * 5),
      right = Math.floor((j * w) / h + r() * 6),
      mid = Math.floor(ridge - j * 0.28);
    box(x + l, y + j, right - l, 1, pal[0]);
    box(x + mid, y + j, right - mid, 1, pal[1]);
    if (j < h * 0.63) {
      let a = Math.floor((1 - (j / h) * 1.6) * j);
      box(x + mid, y + j, a + r() * 5, 1, pal[2]);
      box(x + right - a * 0.8, y + j, a * 0.8 + 1, 1, pal[2]);
      if (j < h * 0.21 + r() * 5) box(x + l, y + j, mid - l, 1, pal[1]);
      for (let b = 1; b < 4; b++) box(x + mid - j * b * 0.36 + r() * 3, y + j, 1 + Math.floor(r() * 3), 1, pal[1]);
    }
  }
}
function spire(x, base, h, w, flag = false) {
  x = Math.round(x);
  const y = base - h,
    r = Math.floor(w * 0.5);
  box(x - r - 1, y, w + 2, h, '#101d49');
  box(x - r, y, w - 1, h, '#3c5793');
  box(x - r, y, r - 1, h, '#273b75');
  box(x + r - 3, y, 2, h, '#758bc1');
  for (let i = 0; i < w * 1.65; i++) {
    const d = Math.round(w * 0.68 * (1 - i / (w * 1.65)) ** 1.42);
    box(x - d - 1, y - i, 2 * d + 3, 1, '#0e1e4c');
    box(x, y - i, d, 1, '#30568e');
    box(x + d, y - i, 1, 1, '#92d4f4');
    if (i < 2) box(x - d, y - i, 2 * d, 1, '#a4ddf8');
  }
  const top = Math.floor(y - w * 1.65);
  box(x, top - 5, 1, 7, gold);
  if (flag) {
    box(x, top - 9, 1, 11, ink);
    for (let i = 1; i < 14; i++)
      box(x - i, top - 9 + Math.round(Math.sin(i * 0.47)), 1, i > 10 ? 3 : 5, i < 7 ? '#ff5257' : '#d73355');
  }
  for (let a = y + 5; a < base - 4; a += 11)
    for (let i = x - r + 2; i < x + r - 1; i += 5) {
      box(i - 1, a - 1, 4, 6, '#16244d');
      box(i, a, 2, 4, '#ff9943');
      box(i, a, 1, 3, '#fff5aa');
      glow(i, a, 6, '#ffb33065');
    }
}
function castle(x, y) {
  for (let i = -108; i < 115; i += 21) {
    box(x + i, y, 4, 65, '#102253');
    for (let j = 0; j < 9; j++) {
      box(x + i + 4 + j, y, 1, 13 - Math.sqrt(j) * 3, '#192d60');
      box(x + i + 20 - j, y, 1, 13 - Math.sqrt(j) * 3, '#192d60');
    }
    box(x + i - 1, y - 6, 2, 7, ink);
    box(x + i - 1, y - 6, 2, 3, gold);
    glow(x + i, y - 5, 6, '#ff9a3680');
  }
  box(x - 110, y, 220, 4, '#203264');
  box(x - 110, y - 1, 220, 1, '#c7e9fc');
  spire(x - 22, y, 41, 11);
  spire(x + 16, y, 51, 10);
  spire(x - 5, y, 59, 16, true);
  spire(x + 32, y, 32, 12);
  box(x - 32, y - 23, 60, 24, '#243769');
  spire(x - 33, y, 26, 10, true);
  spire(x + 6, y, 34, 13);
  spire(x + 23, y, 26, 10);
  for (let i = -27; i < 22; i += 4) {
    box(x + i, y - 25, 3, 4, '#a1cae0');
    box(x + i, y - 18, 2, 5, gold);
  }
  spire(x - 16, y, 29, 9);
  disk(x - 4, y - 8, 6, ink);
  box(x - 10, y - 8, 13, 9, ink);
  disk(x - 4, y - 7, 4, gold);
  box(x - 8, y - 7, 9, 8, '#ff9739');
  glow(x - 4, y - 6, 19, '#ffb73396');
  const f = seed(85);
  for (let i = -54; i < 55; i++) {
    let a = y + Math.max(0, Math.abs(i) - 37) * 0.86 + f() * 3;
    box(x + i, a, 1, 93, ['#0d2151', '#122459', '#162e67'][Math.floor(f() * 3)]);
    box(x + i, a, 1, 1 + f() * 6, '#4474aa');
    box(x + i, a, 1, 1 + f() * 2, '#abd9ff');
  }
  for (let i = 0; i < 20; i++)
    pine(x + Math.floor(f() * 84 - 42), y + 18 + Math.floor(f() * 18), 8 + Math.floor(f() * 22), 1);
}
let vistas = new Map();
function cached(id, draw) {
  const key = id + W + 'x' + H;
  if (!vistas.has(key)) {
    if (vistas.size > 5) vistas.clear();
    draw();
    const img = document.createElement('canvas');
    img.width = W;
    img.height = H;
    img.getContext('2d').drawImage(canvas, 0, 0);
    vistas.set(key, img);
  } else c.drawImage(vistas.get(key), 0, 0);
}
function night() {
  const f = seed(612),
    base = Y + 44;
  box(0, 0, W, H, gradient(0, base + 32, '#060e32', '#102464', '#1852a0', '#5887c8', '#f69e96'));
  for (let i = 0; i < W; i++) {
    const wave = Math.sin(i * 0.024) + 0.4 * Math.cos(i * 0.058),
      z = Y - 64 + wave * 15 + Math.sin(i * 0.01) * 23;
    const h = 21 + f() * 34;
    c.globalAlpha = 0.35 + 0.33 * Math.sin(i * 0.033) + f() * 0.2;
    box(i, z - h, 1, h + 14, gradient(z - h, h + 14, '#146bc800', '#10ffc357', '#46ffcf96', '#00e9ff00'));
  }
  c.globalAlpha = 1;
  for (let i = 0; i < W * 0.78; i++) {
    let x = f() * W,
      y = f() * (base - 30);
    if (f() > 0.96) star(x, y, 2, '#cffcff');
    else box(x, y, 1, 1, f() > 0.5 ? '#91bdf8' : '#ffffff');
  }
  const mx = X + Math.min(177, X - 65),
    my = Y - 85;
  glow(mx, my, 71, '#71deffae');
  disk(mx, my, 26, '#a6dcff');
  disk(mx, my, 25, '#e6ffff');
  disk(mx + 2, my - 2, 22, '#fffde6');
  for (let i = 0; i < 34; i++) {
    let a = f() * 6.28,
      r = f() * 20;
    disk(mx + Math.sin(a) * r, my + Math.cos(a) * r, 1 + f() * 3, '#bbdded66');
  }
  for (let i = 0; i < 48; i++) {
    const x = f() * W,
      y = Y - 64 + f() * 92;
    for (let j = 0; j < 9; j++) {
      let w = f() * 42;
      box(x + f() * 35, y - f() * 5, w, 1 + f() * 2, '#aaccff32');
    }
  }
  for (let j = 0; j < 2; j++)
    for (let i = -50; i < W + 55; i += 65 + f() * 58) {
      const y = Math.floor(Y - 34 + f() * 29 + j * 23);
      mountain(i, y, 130, 133, j ? ['#1b397b', '#3861a4', '#8cbdf0'] : ['#365eac', '#6b9bdb', '#bce2fe'], f);
    }
  for (let i = 0; i < W; i += 3) pine(i, base + 42, 30 + f() * 33 + 17 * Math.cos(i * 0.031), 2);
  box(0, base + 31, W, H, '#193469');
  for (let i = 0; i < 70; i++) {
    let x = f() * W,
      y = base + 20 + f() * 30;
    box(x, y, 8, 6, '#1b3165');
    line(x - 1, y, x + 4, y - 4, '#80a2e3');
    line(x + 4, y - 4, x + 9, y, '#b3d9fc');
    box(x + 2, y + 2, 2, 2, gold);
    glow(x + 3, y + 3, 6, '#ff9c4569');
  }
  castle(mx - 7, Y + 35);
  for (let i = 0; i < W; i += 5) pine(i, Y + 98, 24 + f() * 25 + Math.cos(i * 0.038) * 9, 1);
  for (let i = 0; i < W; i += 6) pine(i, Y + 126, 32 + f() * 40, 0);
  for (let i = 0; i < 6; i++) {
    pine(i * 15, Y + 95, 137 - i * 17 + f() * 23, 0);
    pine(W - i * 13, Y + 105, 127 - i * 15 + f() * 23, 0);
  }
  for (let i = 0; i < W; i++) {
    const y = Math.floor(Y + 98 + Math.sin((i - X) * 0.021) * 7 + 15 * Math.cos((i - X) * 0.014) + f() * 2);
    box(i, y, 1, H, '#10265b');
    box(i, y, 1, 8 + f() * 7, '#30518e');
    box(i, y, 1, 5 + f() * 3, '#689cdb');
    box(i, y, 1, 2 + f() * 2, '#b4e6ff');
  }
  const ax = X - 144,
    ay = Y + 91;
  disk(ax, ay + 24, 119, '#18356c', 0.28);
  disk(ax, ay + 16, 107, '#4371b2', 0.26);
  disk(ax, ay + 12, 102, '#85b9eb', 0.21);
  for (let i = 0; i < 160; i++)
    box(ax + f() * 162 - 81, ay + 5 + f() * 21, f() * 8 + 1, 1, f() > 0.6 ? '#5982c5' : '#d0efff');
  box(0, Y + 109, W, H, gradient(Y + 109, 36, '#05113100', '#030c28'));
  for (let i = 0; i < 4; i++) {
    pine(i * 14 - 9, Y + 165, 134 - i * 17, 0);
    pine(W - i * 19, Y + 164, 135 - i * 22, 0);
  }
}
const heroRows = [
  [
    '......yy........',
    '....yyyyyy......',
    '...yrrrrrry.....',
    '..rraaaaaaak....',
    '..raaaalllllk...',
    '..kaldddddddk...',
    '..kadgggggggk...',
    '..kdkkggggkk....',
    '...kdaddddk.....',
    '..rrrrrroorr....',
    '..drrrrrrrldk...',
    '.kaadlbbblldk...',
    '.kldbrllllbdk...',
    '.kddbrbbbbbgk...',
    '..kkrbbbdllk....',
    '...rrrdddddk....',
    '..rorrkkdddk....',
    '.roradk.kadk....',
    '.rrdddk.kdddk...',
    '...kkkk.kkkkk...',
  ],
  [
    '......ww........',
    '.....wiww.......',
    '....iibiiw......',
    '...wiwwwwwi.....',
    '..wiiiiiiiww....',
    '..iwwwwwwwwi....',
    '..qbssssssbk....',
    '..qbskssksbk....',
    '..qisshssiqk....',
    '..qbiiiiibqk....',
    '.qbwwwwwwwib....',
    '.qiwibwbwibi....',
    '.qgwwrrrwwsk....',
    '..kbwwrwwbk.....',
    '...bwwwwwbk.....',
    '..bwwwwwwwbk....',
    '..biiwwwiiik....',
    '...kbqk.kbqk....',
    '...kqqk.kqqk....',
    '...kkk..kkkk....',
  ],
  [
    '..w.........w...',
    '..iw..oooo.wi...',
    '..yi.oyyyoyiy...',
    '..oyyyaaaayyo...',
    '...oaaallaao....',
    '..kaddddddddk...',
    '..kadrrdrrdak...',
    '..kdoohhhoodk...',
    '...oyooooyyo....',
    '.yyaoyyyyoyyya..',
    'yoolaooooylaaay.',
    'yalllabbblaaaay.',
    'kdddbbyybbdddk..',
    'kaddbbggbbaddk..',
    'kdddyaaaaydddk..',
    '.kkdrryyrrdkk...',
    '...drdddddkk....',
    '...kadk.kadk....',
    '..kaadk.kaadk...',
    '..kkkkk.kkkkk...',
  ],
];
const heroPal = {
  k: '#08102c',
  d: '#253455',
  a: '#59698d',
  l: '#a8c2db',
  g: '#ffdb5e',
  r: '#dd2441',
  y: '#ffac33',
  o: '#ae441f',
  s: '#ffdab3',
  h: '#fa965c',
  b: '#1881ae',
  w: '#fffdf2',
  i: '#80f1f3',
  q: '#394f98',
};
function hero(i, x, y, z = 1, flip = false, flash = false) {
  let rows = heroRows[i];
  if (i === 0 && Math.sin(t * 5) > 0)
    rows = rows
      .slice(0, 16)
      .concat(['..orrdkkdddk....', '.rrradk.kadk....', 'rrodddk.kdddk...', '...kkkk.kkkkk...']);
  sprite(
    rows,
    flash ? Object.fromEntries(Object.keys(heroPal).map((k) => [k, white])) : heroPal,
    x - 8 * z,
    y - 20 * z,
    z,
    flip,
  );
}
function fire(x, y, z = 1) {
  glow(x, y - 4 * z, z * (28 + Math.sin(t * 7) * 2), '#ff952eab');
  for (let i = -1; i <= 1; i++) line(x - 6 * z, y + i * z, x + 5 * z, y - i * z, '#55253b', 2 * z);
  for (let i = 0; i < 13; i++) {
    const h = 3 + Math.sin(i * 12 + t * 9) * 1.6 + (6 - Math.abs(6 - i)) * 1.6;
    box(x + (i - 6) * z, y - Math.round(h) * z, z, Math.round(h) * z, '#fc5320');
    box(x + (i - 6) * z, y - Math.floor(h * 0.72) * z, z, Math.floor(h * 0.72) * z, '#ffb32e');
    if (i > 2 && i < 10) box(x + (i - 6) * z, y - Math.floor(h * 0.4) * z, z, Math.floor(h * 0.4) * z, '#fff797');
  }
  for (let i = 0; i < 10; i++)
    box(x + Math.sin(i * 37 + t * 2) * 6 * z, y - ((t * 12 + i * 7) % 21) * z, z, z, gold);
}
const logo = [
  [
    '000111000',
    '011111110',
    '111111111',
    '110111011',
    '110111011',
    '110111011',
    '111111111',
    '011111110',
    '000111000',
    '000111000',
    '001111100',
  ],
  [
    '000111000',
    '000111000',
    '001111100',
    '001101100',
    '001101100',
    '011000110',
    '011111110',
    '011111110',
    '111000111',
    '110000011',
    '110000011',
  ],
  [
    '111000111',
    '111000111',
    '011000110',
    '011000110',
    '011111110',
    '011111110',
    '011000110',
    '011000110',
    '011000110',
    '111000111',
    '111000111',
  ],
  [
    '111111111',
    '111111111',
    '110111011',
    '100111001',
    '000111000',
    '000111000',
    '000111000',
    '000111000',
    '000111000',
    '001111100',
    '001111100',
  ],
  null,
  [
    '011111100',
    '111111110',
    '110000111',
    '000000111',
    '000111110',
    '000111100',
    '000001111',
    '000000111',
    '110000111',
    '111111110',
    '011111100',
  ],
  [
    '111000111',
    '111000111',
    '011000110',
    '011001110',
    '011011110',
    '011111110',
    '011110110',
    '011100110',
    '011000110',
    '111000111',
    '111000111',
  ],
  [
    '001111111',
    '011111111',
    '111000110',
    '111000110',
    '111000110',
    '011111110',
    '001111110',
    '001110110',
    '011100110',
    '111000111',
    '110000111',
  ],
];
function emblem() {
  const y = Y - 86;
  for (let [dx, dy, color] of [
    [0, 5, '#050c31'],
    [0, 3, '#1c539c'],
    [0, 0, '#090f3c'],
    [0, 0, null],
  ]) {
    logo.forEach((v, a) =>
      (v || logo[1]).forEach((row, j) =>
        [...row].forEach((val, i) => {
          if (val === '0') return;
          const xx = X - 118 + a * 30 + i * 3,
            yy = y + j * 4 + dy;
          if (color) box(xx - 1, yy - 1, 5, 6, color);
          else {
            box(
              xx,
              yy,
              3,
              4,
              [
                '#fffef2',
                '#fffffa',
                '#fbffff',
                '#faffff',
                '#e1faff',
                '#b5e3ff',
                '#83befa',
                '#9bdaff',
                '#c6efff',
                '#eaffff',
                '#ffffff',
              ][j],
            );
            if (row[i + 1] !== '1') box(xx + 2, yy, 1, 4, '#86b4e5');
          }
        }),
      ),
    );
  }
  const label = 'НОВОГОДНЯЯ';
  [...label].forEach((s, i) => txt(s, X - 72 + 16 * i, y - 24, gold, 2, 'center'));
  for (let d of [-1, 1]) {
    line(X + d * 85, y - 17, X + d * 118, y - 17, gold);
    star(X + d * 85, y - 17, 3, gold);
    star(X + d * 122, y - 17, 2, gold);
  }
  for (let [x, j] of [
    [-98, 0],
    [22, 40],
    [111, 1],
  ]) {
    glow(X + x, y + j, 10, '#caffffc0');
    star(X + x, y + j, 4 + Math.round(Math.sin(x + t * 3)));
  }
}
function partyCamp() {
  const x = X - 147,
    y = Y + 92;
  disk(x - 19, y + 1, 36, '#375294', 0.13);
  disk(x + 22, y + 6, 25, '#36518b', 0.16);
  hero(1, x + 20, y + 4, 2, true);
  hero(2, x - 38, y - 4, 2);
  hero(0, x - 14, y + 3, 2);
  fire(x + 2, y + 12, 2);
}
function backdrop() {
  cached('night', night);
  partyCamp();
  snowfall(110);
}
export { night, pine, hero, star, glow, cached, snowfall, backdrop, emblem, fire };
