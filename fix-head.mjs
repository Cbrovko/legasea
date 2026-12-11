import { readFileSync, writeFileSync } from 'node:fs';

const P = 'build.mjs';
let s = readFileSync(P, 'utf8');
const before = s.length;

s = s.replace(/\n<link rel="stylesheet" href="\/assets\/css\/main\.css">/g, '');
s = s.replace(/\n<script src="\/assets\/js\/main\.js"><\/script>\n<\/body>/g, '\n</body>');

writeFileSync(P, s);

const styleLinks = (s.match(/assets\/css\/main\.css/g) || []).length;
const scriptTags = (s.match(/assets\/js\/main\.js/g) || []).length;

console.log('bytes removed  :', before - s.length);
console.log('stylesheet refs:', styleLinks, '(want 1)');
console.log('script refs    :', scriptTags, '(want 1)');
