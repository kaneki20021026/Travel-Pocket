// No bundler/build step: run after editing an external CSS/JS file, commit all outputs.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname, '..');
const files = ['assets/css/app.css','assets/js/home-screen.js','assets/js/app.js','assets/js/outline-frames.js'];
let html = fs.readFileSync(path.join(root,'index.html'),'utf8');
let worker = fs.readFileSync(path.join(root,'sw.js'),'utf8');
for (const file of files) {
  const version = createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex').slice(0,12);
  const pattern = new RegExp('\\./' + file.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '\\?v=[a-f0-9]+','g');
  if (!pattern.test(html)) throw Error(`Missing HTML reference: ${file}`);
  pattern.lastIndex = 0;
  html = html.replace(pattern, () => `./${file}?v=${version}`);
  pattern.lastIndex = 0;
  if (!pattern.test(worker)) throw Error(`Missing worker reference: ${file}`);
  pattern.lastIndex = 0;
  worker = worker.replace(pattern, () => `./${file}?v=${version}`);
}
fs.writeFileSync(path.join(root,'index.html'),html);
fs.writeFileSync(path.join(root,'sw.js'),worker);
console.log('Updated HTML and worker asset versions.');
