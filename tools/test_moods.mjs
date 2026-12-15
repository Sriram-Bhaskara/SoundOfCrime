import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { loadCases, loadVariants, E, WEB } from './load_cases.mjs';

const require = createRequire(import.meta.url);
const MO = require(join(WEB, 'moods.js'));
const src = readFileSync(join(WEB, 'moods.js'), 'utf8');
let failed = 0, versions = 0, compared = 0;
const fail = s => { failed++; console.log('FAIL  ' + s); };

if (/culprit|solution|gotcha/.test(src)) fail('moods.js mentions the culprit, the solution or gotcha flags; the mood function must not know who did it');
MO.ALL.forEach(m => { if (!MO.WORDS[m]) fail(`mood "${m}" has no description words`); });

function moodsOf(c, s) {
  const people = E.everyone(c).map(p => p.id).concat(c.ajji ? ['ajji'] : []);
  const out = {};
  const add = (ev, mood) => { const r = MO.lineMood(Object.assign({ mood }, ev), people); (out[r.type] = out[r.type] || new Set()).add(r.mood); MO.SUSPECT.includes(r.mood) || fail(`${c.id}/${s.id}: ${r.type} gave unknown mood ${r.mood}`); };
  add({ kind: 'greeting' }, s.greetingMood);
  (s.intents || []).forEach(it => { add({ kind: 'intent', intent: it, line: it }); (it.alt || []).forEach(a => add({ kind: 'alt', intent: it, line: a })); });
  Object.keys(c.clues || {}).forEach(cid => { const r = (s.present || {})[cid]; add({ kind: 'present', reply: r || null, line: r && typeof r === 'object' ? r : null }, r ? undefined : s.presentMood); });
  Object.keys(s.personal || {}).forEach(t => add({ kind: 'personal', topic: t }, (s.personalMood || {})[t]));
  for (let i = 0; i < 3; i++) add({ kind: 'deflect', index: i }, (s.deflectMood || [])[i]);
  return out;
}

for (const base of loadCases()) {
  const list = [['base', JSON.parse(JSON.stringify(base))]];
  Object.entries(loadVariants(base.id)).forEach(([who, v]) => list.push([who, E.patchCase(JSON.parse(JSON.stringify(base)), v)]));
  for (const [label, c] of list) {
    versions++;
    const tag = `${base.id} / ${label}`;
    MO.validate(c).forEach(e => fail(`${tag}: ${e}`));
    const thief = c.solution.culprit;
    const talkers = c.suspects.concat(c.witnesses || []);
    const T = moodsOf(c, talkers.find(s => s.id === thief));
    let bad = 0;
    for (const s of talkers) {
      if (s.id === thief) continue;
      const M = moodsOf(c, s);
      for (const type of Object.keys(T)) {
        if (!M[type]) continue;
        compared++;
        const a = [...T[type]].sort().join('/'), b = [...M[type]].sort().join('/');
        if (a !== b) { bad++; fail(`${tag}: "${type}" makes the thief ${thief} look ${a} but ${s.id} look ${b}`); }
      }
    }
    ['caught', 'contradiction'].forEach(k => { const r = MO.reaction(k); if (!MO.SUSPECT.includes(r.mood) || !MO.DETECTIVE.includes(r.detective)) fail(`${tag}: reaction ${k} uses an unknown mood`); });
    console.log(`${bad ? 'FAIL' : 'PASS'}  ${tag} · thief ${thief} · ${talkers.length - 1} others compared on ${Object.keys(T).length} question types`);
  }
}
console.log('');
console.log(failed ? `${failed} problem(s).` : `Moods are fair in all ${versions} case versions (${compared} thief-versus-innocent comparisons).`);
process.exit(failed ? 1 : 0);
