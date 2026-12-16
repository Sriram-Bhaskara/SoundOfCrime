import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadCases, M, ROOT } from './load_cases.mjs';

const Q = JSON.parse(readFileSync(join(ROOT, 'tools', 'personal_questions.json'), 'utf8'));
const verbose = process.argv.includes('-v');
const cases = loadCases();
let allOk = true;

for (const [name, rows] of Object.entries(Q.sets)) {
  let n = 0, ok = 0;
  const fails = {}, gaps = new Set();
  for (const c of cases) {
    const topics = new Set(c.smalltalk.map(t => t.id));
    for (const s of c.suspects) {
      const bank = M.buildBank(s, c.smalltalk);
      for (const [q, want] of rows) {
        const wants = want.split('|');
        if (!wants.some(w => topics.has(w) && (s.personal || {})[w] || s.intents.some(i => i.id === w))) { gaps.add(want); continue; }
        n++;
        const got = M.match(bank, q).intent;
        const own = got && !got.startsWith('p:') && bank.entries.find(e => e.id === got).exact.has(M.ctoks(q).join(' '));
        if (wants.some(w => got === 'p:' + w || got === w) || own) ok++;
        else (fails[`"${q}" -> ${got} (want ${want})`] = fails[`"${q}" -> ${got} (want ${want})`] || []).push(s.id);
      }
    }
  }
  console.log(`Personal questions, ${name} set (offline matcher): ${ok}/${n}`);
  if (gaps.size) console.log(`  No answer written for: ${[...gaps].join(', ')}`);
  Object.keys(fails).forEach(k => console.log('  ' + k + (verbose ? '  [' + fails[k].join(' ') + ']' : '  x' + fails[k].length)));
  if (ok !== n || gaps.size) allOk = false;
}

let cn = 0, cok = 0;
for (const [cid, sid, q, want] of Q.case) {
  const c = cases.find(x => x.id === cid), s = c.suspects.find(x => x.id === sid);
  cn++;
  const got = M.match(M.buildBank(s, c.smalltalk), q).intent;
  if (got === want) cok++; else console.log(`  ${cid}/${sid}: "${q}" -> ${got} (want ${want})`);
}
console.log(`Case questions next to personal topics (offline matcher): ${cok}/${cn}`);
if (cok !== cn) allOk = false;

let on = 0, ook = 0;
for (const c of cases) for (const s of c.suspects) {
  const bank = M.buildBank(s, c.smalltalk);
  for (const q of Q.offTopic) { on++; const got = M.match(bank, q).intent; if (!got) ook++; else if (verbose) console.log(`  off-topic ${s.id}: "${q}" -> ${got}`); }
}
console.log(`Off-topic questions left unanswered (for information): ${ook}/${on}`);
process.exit(allOk ? 0 : 1);
