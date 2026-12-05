const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const baseline = '969cbb5808cb460870a978aa6b9a2a97928929b8';
const original = execFileSync('git', ['show', `${baseline}:index.html`], {cwd: root, maxBuffer: 2e6}).toString();
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const paths = ['assets/css/app.css', 'assets/js/home-screen.js', 'assets/js/app.js', 'assets/js/outline-frames.js'];
const blocks = [...original.matchAll(/<(style|script)>([\s\S]*?)<\/\1>/g)];
assert.equal(blocks.length, paths.length);
let restored = html;
const urls = [];
for (const [index, file] of paths.entries()) {
  const content = fs.readFileSync(path.join(root, file), 'utf8');
  // The subsequent map-retention fix changes only tpMapMorph; covered separately.
  const comparable = file === 'assets/js/app.js' ? content.replace(/function tpMapMorph\([\s\S]*?(?=function tpMapEnsurePanels)/, () => blocks[index][2].match(/function tpMapMorph\([\s\S]*?(?=function tpMapEnsurePanels)/)[0]) : content;
  assert.equal(comparable, blocks[index][2], `${file}: original bytes outside approved map fix`);
  const hash = createHash('sha256').update(content).digest('hex').slice(0, 12);
  const url = `./${file}?v=${hash}`;
  const tag = index === 0 ? `<link rel="stylesheet" href="${url}">` : `<script src="${url}"></script>`;
  assert.equal(html.split(tag).length, 2, `${file}: one blocking reference`);
  restored = restored.replace(tag, () => blocks[index][0]);
  urls.push(url);
  if (index) new vm.Script(content, {filename:file});
}
assert.equal(restored, original, 'HTML, SVG, script order and all other markup unchanged');
assert(!/<style\b|<script>/.test(html), 'no embedded stylesheet/program blocks');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
new vm.Script(sw, {filename:'sw.js'});
const manifest = vm.runInNewContext(sw.slice(0, sw.indexOf('const CACHE')) + ';SHELL_ASSETS');
assert.deepEqual(Array.from(manifest), urls, 'worker manifest matches HTML and file hashes');
assert(!/localStorage|indexedDB|caches\.delete/.test(sw.replace(/\/\/[^\n]*/g,'')), 'worker never clears user data or previous shells');
console.log('PASS: byte-exact extraction outside approved tpMapMorph fix / reconstructed HTML; syntax; cache versions and manifest; no storage deletion.');
module.exports = {root, baseline, original, urls};
