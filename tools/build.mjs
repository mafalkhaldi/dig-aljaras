// Joins src/ and content/ into the one file people play: Dig-Aljaras-v2.html
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { GAME_FILE, ROOT, readContent } from './content.mjs';
import { checkContent, report } from './check.mjs';

const stop = message => {
  console.error('Build stopped: ' + message + '. The old game file was not touched.');
  process.exit(1);
};

const content = readContent();
const result = checkContent(content);
report(result);
if (result.errors.length) stop('fix the errors above');

const read = file => fs.readFileSync(path.join(ROOT, 'src', file), 'utf8');
const code = fs.readdirSync(path.join(ROOT, 'src/js')).filter(f => f.endsWith('.js')).sort().map(f => read('js/' + f)).join('\n');
const { images, ...data } = content;
const json = x => JSON.stringify(x).replaceAll('<', '\\u003c');
const dataScript = 'const CONTENT=' + json(data) + ';\nconst IMAGES=' + json(images) + ';';

try {
  new vm.Script(dataScript + '\n' + code);
} catch (e) {
  stop('the code has a mistake: ' + e.message);
}
if (/<\/script/i.test(code)) stop('the code contains a closing script tag');

const parts = { STYLE: read('style.css'), CONTENT: dataScript, CODE: code };
const html = read('index.html').replace(/\/\*\{\{(\w+)\}\}\*\//g, (_, name) => '\n' + parts[name] + '\n');

const loads = html.match(/<link\b|<script[^>]+src=|@import|url\(\s*['"]?https?:|src=\\?["']https?:|\bfetch\(/gi);
if (loads) stop('the game would need the internet: ' + loads[0]);

fs.writeFileSync(GAME_FILE, html);
console.log('Built ' + path.basename(GAME_FILE) + ' (' + (Buffer.byteLength(html) / 1048576).toFixed(1) + ' MB)');
