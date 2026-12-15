import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const WEB = join(ROOT, 'web');
export const M = require(join(WEB, 'matcher.js'));
export const E = existsSync(join(WEB, 'engine.js')) ? require(join(WEB, 'engine.js')) : null;

const read = f => JSON.parse(readFileSync(join(WEB, f), 'utf8'));

export function loadCases() {
  const files = read('cases.json');
  const cases = files.map(f => Object.assign(read(f), { _file: f }));
  const base = cases[0], talk = base.smalltalk || [];
  cases.forEach(c => {
    c.ajji = c.ajji || base.ajji;
    c.detectives = c.detectives || base.detectives;
    c.smalltalk = talk.map(t => ({ id: t.id, q: t.q.concat((c.smalltalkExtra || {})[t.id] || []) }));
  });
  return cases;
}

export function loadVariants(id) {
  const f = join(WEB, 'variants_' + id + '.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
}
