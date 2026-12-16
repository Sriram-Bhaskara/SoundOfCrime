import { loadCases, M } from './load_cases.mjs';

const rows = JSON.parse(await new Promise(r => { let d = ''; process.stdin.on('data', c => (d += c)); process.stdin.on('end', () => r(d)); }));
const banks = {};
for (const c of loadCases()) for (const s of c.suspects) banks[c.id + ':' + s.id] = M.buildBank(s, c.smalltalk);
process.stdout.write(JSON.stringify(rows.map(([cid, sid, text]) => M.spell(banks[cid + ':' + sid], text))));
