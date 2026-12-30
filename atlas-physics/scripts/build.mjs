import { readFile, writeFile } from 'node:fs/promises';
const load = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const lib = (await load('src/atlas.js')).replace(/^export /gm, '');
const demo = (await load('demo/play.js')).replace(/^import .*$/m, '');
const html = (await load('demo/index.html')).replace(
  '<script type="module" src="./play.js"></script>',
  () => '<script>\n(() => {\n' + lib + '\n' + demo + '\n})();\n</script>'
);
await writeFile(new URL('../atlas-demo.html', import.meta.url), html);
