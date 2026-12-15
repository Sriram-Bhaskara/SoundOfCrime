import { loadCases, loadVariants, E } from './load_cases.mjs';

const cases = loadCases();
let failed = 0, checked = 0;
const line = s => console.log(s);

const seen = {};
cases.forEach(c => E.everyone(c).forEach(s => { (seen[s.id] = seen[s.id] || []).push(c.id); }));
const clash = Object.entries(seen).filter(([, cs]) => cs.length > 1);
if (clash.length) { failed++; clash.forEach(([id, cs]) => line(`FAIL  person id "${id}" is used in more than one case: ${cs.join(', ')}`)); }
const caseIds = cases.map(c => c.id);
if (new Set(caseIds).size !== caseIds.length) { failed++; line('FAIL  two cases share an id'); }

for (const base of cases) {
  const variants = loadVariants(base.id);
  const versions = [[base.solution.culprit + ' (base)', JSON.parse(JSON.stringify(base))]];
  Object.entries(variants).forEach(([who, v]) => {
    const c = E.patchCase(JSON.parse(JSON.stringify(base)), v);
    if (c.solution.culprit !== who) { failed++; line(`FAIL  ${base.id}: variant "${who}" names ${c.solution.culprit} as culprit`); }
    versions.push([who, c]);
  });
  for (const [label, c] of versions) {
    checked++;
    const r = E.validate(c);
    const tag = `${base.id} / ${label}`;
    const extra = r.info.model === 'world'
      ? ` · ${r.info.facts} facts from ${r.info.evidence} evidence items · ${(r.info.routes || []).length} ways to prove it`
      : ' · legacy rules (no world model yet)';
    line(`${r.ok ? 'PASS' : 'FAIL'}  ${tag}${extra}`);
    (r.info.routes || []).forEach((rt, i) => line(`      route ${i + 1}: ${rt.join(' + ')}`));
    r.errors.forEach(e => line('      error: ' + e));
    r.warnings.forEach(w => line('      warning: ' + w));
    if (!r.ok) failed++;
  }
}
line('');
line(failed ? `${failed} problem(s) in ${checked} case versions.` : `All ${checked} case versions pass.`);
process.exit(failed ? 1 : 0);
