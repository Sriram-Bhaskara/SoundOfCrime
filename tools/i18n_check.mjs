import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { WEB } from './load_cases.mjs';

const require = createRequire(import.meta.url);
const I = require(join(WEB, 'i18n.js'));
globalThis.SOCI18n = I;
I.force('hi');
const files = ['hi_ui.js', 'hi_veena.js', 'hi_necklace.js', 'hi_sword.js'].map(f => join(WEB, 'i18n', f)).filter(existsSync);
files.forEach(f => new Function('SOCI18n', readFileSync(f, 'utf8'))(I));

const SKIP = new Set(['id', 'room', 'if', 'sets', 'contradicts', 'reveals', 'after', 'needs', 'needsAny', 'culprit', 'gotcha', 'proof', 'q', 'sound', 'ambient', 'palette', 'look', 'voice', 'accent', 'pos', 'slots', 'adjacent', 'truth', 'visible', 'owner', 'kind', 'loc', 'p', 'item', 'clue', 'num', 'claims', 'crime', 'sex', 'icon', 'det', 'case', 'base', 'spot', 'smalltalkExtra', 'smalltalk', 'feet', 'shoes']);
const strings = new Map();
function walk(o, key, file) {
  if (SKIP.has(key)) return;
  if (typeof o === 'string') {
    if (SKIP.has(key) || /Mood$/.test(key) || /^#|^\d\d:\d\d$/.test(o) || /^[a-z0-9_:-]+$/.test(o) && !/clothes|strap|name/.test(key) || /^[a-z]+[A-Z]\w*$|^[A-Z]\d+$|\.json$/.test(o)) return;
    if (!strings.has(o)) strings.set(o, file);
  } else if (Array.isArray(o)) {
    if (key === 'lines') o.forEach(([, t]) => walk(t, 'text', file));
    else o.forEach(x => walk(x, key, file));
  } else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => walk(v, k, file));
}
const group = f => /necklace/.test(f) ? 'necklace' : /sword/.test(f) ? 'sword' : /veena|^case\.json/.test(f) ? 'veena' : 'ui';
readdirSync(WEB).filter(f => /^(case|variants|cases).*\.json$/.test(f)).sort((a, b) => (a === 'case.json' ? -1 : b === 'case.json' ? 1 : a.localeCompare(b))).forEach(f => walk(JSON.parse(readFileSync(join(WEB, f), 'utf8')), '', group(f)));

const missing = [...strings].filter(([s]) => !I.has(s));
const by = {};
missing.forEach(([s, g]) => (by[g] = by[g] || []).push(s));
console.log(`Hindi dictionary: ${I.size()} entries. Case text translated: ${strings.size - missing.length}/${strings.size}`);
Object.entries(by).forEach(([g, l]) => console.log(`  missing in ${g}: ${l.length}`));
const dump = process.argv.indexOf('--dump');
if (dump > 0) {
  const out = process.argv[dump + 1];
  Object.entries(by).forEach(([g, l]) => writeFileSync(join(out, `todo_${g}.txt`), l.map((s, i) => `${i + 1}\t${s}`).join('\n') + '\n'));
}
process.exitCode = missing.length ? 1 : 0;
