// Static packer for the game's named ES module imports. Keep config.js editable.
import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const read = (f) => readFileSync(f, 'utf8');

function build(dir, local) {
  const modules = ['core', 'audio', 'art', 'state', 'story', 'world', 'battle', 'touch'];
  if (local) modules.push('debug');
  modules.push('main');
  const parts = modules.map((name) => {
    const source = read('src/' + name + '.js')
      .replace(/^import\s*\{[^}]*\}\s*from\s*['"][^'"]+['"];?/gm, '')
      .replace(/^export\s*\{[^}]*\};?/gm, '');
    return local ? source : source.replace(/\/\* @local \*\/[\s\S]*?\/\* @endlocal \*\//g, '');
  });
  const code = '(()=>{\n"use strict";\n' + parts.join('\n') + '\n})();';
  new Function(code);
  let page = read('index.html');
  if (!local) page = page.replace(/<!-- @local -->[\s\S]*?<!-- @endlocal -->/g, '');
  page = page.replace('<script type="module" src="./src/main.js"></script>', () => '<script>\n' + code + '\n</script>');
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + '/index.html', page);
  for (const file of ['config.js', 'favicon.svg', 'cover.png']) copyFileSync(file, dir + '/' + file);
  writeFileSync(dir + '/.nojekyll', '');
  console.log(dir + (local ? ' (local)' : ' (GitHub Pages)'));
}

build('dist', true);
build('dist-pages', false);
