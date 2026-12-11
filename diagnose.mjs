import { readFileSync, existsSync } from 'node:fs';

const BASE = 'https://legasea-demo.pages.dev';
const NEEDED = ['content.mjs','src/main.css','src/main.js','src/placeholder.svg'];

console.log('=== source files ===');
for (const f of NEEDED) console.log(' ', existsSync(f) ? 'ok     ' : 'MISSING', f);

const b = readFileSync('build.mjs','utf8');

console.log('\n=== build.mjs : css/js references ===');
for (const line of b.split(/\r?\n/)) {
  if (/assets\/(css|js)\/main/.test(line)) console.log('  ' + line.trim());
}

console.log('\n=== build.mjs : head() ===');
const i = b.indexOf('const head');
console.log(i > -1 ? b.slice(i, i + 900) : 'NOT FOUND');

console.log('\n=== src/main.css ===');
const css = readFileSync('src/main.css','utf8');
console.log('  bytes:', css.length, ' has 041A31:', css.includes('041A31'));

console.log('\n=== LIVE ===');
try {
  const html = await (await fetch(BASE + '/en/')).text();
  const tags = [...html.matchAll(/<link[^>]*main\.css[^>]*>/g)].map(m => m[0]);
  console.log('  link tags:', tags.length);
  tags.forEach(t => console.log('    ' + t));
  const live = await (await fetch(BASE + '/assets/css/main.css')).text();
  console.log('  live css bytes :', live.length);
  console.log('  live has 041A31:', live.includes('041A31'));
  console.log('  live has 002142:', live.includes('002142'));
  console.log('  live has 0B7A70:', live.includes('0B7A70'));
} catch (e) {
  console.log('  fetch failed:', e.message);
}
