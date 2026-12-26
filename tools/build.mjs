// Static packer for this game's named ES module imports. Keep config.js editable.
import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const read = (f) => readFileSync(f, 'utf8');
const parts = ['core', 'audio', 'art', 'state', 'story', 'world', 'battle', 'debug', 'touch', 'main'].map((name) =>
  read('src/' + name + '.js')
    .replace(/^import\s*\{[^}]*\}\s*from\s*['"][^'"]+['"];?/gm, '')
    .replace(/^export\s*\{[^}]*\};?/gm, ''),
);
const code = '(()=>{\n"use strict";\n' + parts.join('\n') + '\n})();';
new Function(code);
mkdirSync('dist', { recursive: true });
writeFileSync(
  'dist/index.html',
  read('index.html').replace(
    '<script type="module" src="./src/main.js"></script>',
    () => '<script>\n' + code + '\n</script>',
  ),
);
copyFileSync('config.js', 'dist/config.js');
writeFileSync('dist/.nojekyll', '');
console.log('dist/index.html + config.js');
