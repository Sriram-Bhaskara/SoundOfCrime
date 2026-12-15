(function (root) {
const SAVE_VERSION = 2;
const arr = v => (v == null ? [] : Array.isArray(v) ? v : [v]);
const uniq = a => [...new Set(a)];
const everyone = c => (c.suspects || []).concat(c.witnesses || []);

function patchCase(c, v) {
  const set = (obj, k, val) => { if (val === null) delete obj[k]; else obj[k] = val; };
  Object.entries(v.clues || {}).forEach(([k, val]) => { c.clues[k] = { ...c.clues[k], ...val }; });
  Object.entries(v.suspects || {}).forEach(([sid, sp]) => {
    const s = everyone(c).find(x => x.id === sid); if (!s) return;
    Object.entries(sp).forEach(([k, val]) => {
      if (k === 'intents') Object.entries(val).forEach(([iid, iv]) => { const it = s.intents.find(x => x.id === iid); if (it) Object.entries(iv).forEach(([f, fv]) => set(it, f, fv)); });
      else if (k === 'present' || k === 'personal') { s[k] = s[k] || {}; Object.entries(val).forEach(([f, fv]) => set(s[k], f, fv)); }
      else set(s, k, val);
    });
  });
  if (v.world) {
    c.world = c.world || {};
    Object.entries(v.world).forEach(([k, val]) => {
      if (k === 'facts' || k === 'items') { c.world[k] = { ...(c.world[k] || {}) }; Object.entries(val).forEach(([f, fv]) => set(c.world[k], f, fv)); }
      else c.world[k] = val;
    });
  }
  ['solution', 'hints', 'askFirst', 'toasts', 'finalHint', 'overheard'].forEach(k => { if (k in v) c[k] = v[k]; });
  return c;
}

function migrateSave(s) {
  if (!s || typeof s !== 'object') return s;
  if ((s.version || 1) < 2) {
    s.found = arr(s.found); s.flags = arr(s.flags); s.asked = s.asked || {}; s.heard = s.heard || {}; s.hide = s.hide || {};
    s.stats = { voice: 0, typed: 0, chips: 0, hints: 0, wrong: 0, start: Date.now(), ...(s.stats || {}) };
    const ev = new Set(arr(s.ev));
    s.found.forEach(id => ev.add('c:' + id));
    Object.entries(s.asked).forEach(([sid, ids]) => arr(ids).forEach(iid => ev.add('i:' + sid + ':' + iid)));
    s.ev = [...ev];
    s.version = 2;
  }
  return s;
}

function evidence(c) {
  const out = {};
  Object.entries(c.clues || {}).forEach(([id, cl]) => { out['c:' + id] = { kind: 'clue', id, reveals: arr(cl.reveals), sets: [], needs: [id], text: cl.text, label: cl.name }; });
  everyone(c).forEach(s => {
    (s.intents || []).forEach(it => {
      out['i:' + s.id + ':' + it.id] = { kind: 'answer', who: s.id, intent: it.id, reveals: arr(it.reveals), sets: arr(it.sets), needs: [], text: it.a, label: it.label };
      arr(it.alt).forEach((al, k) => { out['a:' + s.id + ':' + it.id + ':' + k] = { kind: 'answer', who: s.id, intent: it.id, reveals: arr(al.reveals), sets: arr(al.sets), needsAny: arr(al.if), needs: [], text: al.a, label: it.label }; });
    });
    Object.entries(s.present || {}).forEach(([cid, r]) => {
      const o = typeof r === 'string' ? { a: r } : r;
      out['p:' + s.id + ':' + cid] = { kind: 'reply', who: s.id, clue: cid, reveals: arr(o.reveals), sets: arr(o.sets), needs: [cid], text: o.a, label: (c.clues[cid] || {}).name };
    });
  });
  arr(c.overheard).forEach(o => { out['o:' + o.id] = { kind: 'overheard', id: o.id, who: arr(o.lines).map(l => l[0]), reveals: arr(o.reveals), sets: arr(o.sets), needs: [], text: arr(o.lines).map(l => l[1]).join(' '), label: o.label }; });
  return out;
}

function spotClues(c) { const m = {}; (c.rooms || []).forEach(r => (r.spots || []).forEach(sp => { if (sp.clue) m[sp.clue] = (m[sp.clue] || 0) + 1; })); return m; }

function reachable(c) {
  const ev = evidence(c), onSpot = spotClues(c);
  const tokens = new Set(Object.keys(c.clues || {}).filter(id => onSpot[id]));
  const keys = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    Object.entries(ev).forEach(([k, e]) => {
      if (keys.has(k)) return;
      if (!e.needs.every(t => tokens.has(t))) return;
      if (e.needsAny && !e.needsAny.some(t => tokens.has(t))) return;
      keys.add(k); changed = true;
      e.sets.forEach(f => tokens.add(f));
    });
  }
  return { keys, tokens, evidence: ev };
}

function factsOf(c, keys) {
  const W = c.world || {}, F = W.facts || {}, ev = evidence(c), ids = [];
  arr([...keys]).forEach(k => { const e = ev[k]; if (e) e.reveals.forEach(id => ids.push(id)); });
  return uniq(ids).filter(id => F[id]).map(id => ({ id, ...F[id] }));
}

function traitsOf(c, p) {
  const s = (c.suspects || []).find(x => x.id === p), look = (s && s.look) || {};
  return { sex: look.sex, age: look.age || 'adult', ...(((c.world || {}).traits || {})[p] || {}) };
}
function descFits(attrs, tr) {
  return Object.entries(attrs || {}).every(([k, v]) => tr[k] === undefined || arr(tr[k]).includes(v));
}
const overlap = (a, b) => arr(a).some(x => arr(b).includes(x));

function evaluate(c, facts, heard) {
  const W = c.world, crime = W.crime, people = {};
  (c.suspects || []).forEach(s => {
    const p = s.id, tr = traitsOf(c, p), excluded = [];
    const alibi = crime.slots.map(sl => facts.find(f => f.kind === 'at' && f.p === p && f.loc !== crime.loc && arr(f.slots).includes(sl)));
    if (alibi.every(Boolean)) excluded.push({ why: 'alibi', facts: uniq(alibi.map(f => f.id)) });
    facts.filter(f => f.kind === 'desc' && f.crime && !descFits(f.attrs, tr)).forEach(f => excluded.push({ why: 'desc', facts: [f.id] }));
    const placed = facts.filter(f => f.kind === 'at' && f.p === p && f.loc === crime.loc && overlap(f.slots, crime.slots)).map(f => f.id);
    const linked = facts.filter(f => f.kind === 'owns' && f.p === p && facts.some(g => g.kind === 'item' && g.crime && g.item === f.item)).map(f => f.id);
    const cl = (W.claims || {})[p], lies = [];
    if (cl && (!heard || heard.has(p))) facts.forEach(f => {
      if (f.p !== p || !overlap(f.slots, cl.slots)) return;
      if ((f.kind === 'away' && f.loc === cl.loc) || (f.kind === 'at' && f.loc !== cl.loc)) lies.push(f.id);
    });
    people[p] = { possible: !excluded.length, excluded, placed, linked, lies };
  });
  return { people, possible: Object.keys(people).filter(p => people[p].possible) };
}

function locName(c, id) { const L = ((c.world || {}).locations || {})[id]; return L ? L.name : id; }
function personName(c, id) { const s = everyone(c).find(x => x.id === id); return s ? s.name : id; }
function slotText(slots) { const a = arr(slots); return a.length > 1 ? `from ${a[0]} to ${a[a.length - 1]}` : `at ${a[0]}`; }

function clock(sl) { const [h, m] = String(sl).split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; }
function span(slots) { const a = arr(slots); return a.length > 1 ? `from ${clock(a[0])} to ${clock(a[a.length - 1])}` : `at ${clock(a[0])}`; }
const TRAIT = {
  sex: v => (v === 'f' ? 'is a woman' : 'is a man'),
  feet: v => `has ${v} feet`,
  shoes: v => ({ sandals: 'wears sandals', barefoot: 'goes barefoot', leather: 'wears leather shoes', sports: 'wears sports shoes', chappals: 'wears chappals', boots: 'wears boots' }[v] || `wears ${v}`),
  clothes: v => `wears a ${v}`,
  strap: v => `carries a ${v} strap`,
  age: v => `is ${v}`
};
function attrText(attrs) { const p = Object.entries(attrs || {}).map(([k, v]) => (TRAIT[k] ? TRAIT[k](v) : `${k}: ${v}`)); return p.length > 1 ? p.slice(0, -1).join(', ') + ' and ' + p[p.length - 1] : p[0] || ''; }
function itemName(c, id) { const it = (((c.world || {}).items) || {})[id]; return (it && it.name) || id; }
function factText(c, f) {
  const who = personName(c, f.p), at = locName(c, f.loc);
  if (f.kind === 'at') return `${who} was at ${at} ${span(f.slots)}.`;
  if (f.kind === 'away') return `${who} was not at ${at} ${span(f.slots)}.`;
  if (f.kind === 'owns') return `The ${itemName(c, f.item)} belongs to ${who}.`;
  if (f.kind === 'item') return `The ${itemName(c, f.item)} was found in ${at}${f.crime ? ', tied to the theft' : ''}.`;
  if (f.kind === 'desc') return `${f.crime ? 'The thief' : 'Someone in ' + at} ${attrText(f.attrs)}.`;
  return '';
}
function whyText(c, facts, x, p) {
  const f = facts.find(g => g.id === x.facts[0]) || {};
  return x.why === 'alibi' ? `proven to be at ${locName(c, f.loc)} during the theft` : `does not fit: the thief ${attrText(f.attrs)}`;
}

function verdict(c, facts, accused) {
  const ev = evaluate(c, facts), me = ev.people[accused], name = personName(c, accused);
  if (!me) return { kind: 'wrong', reason: 'That person is not a suspect.', possible: ev.possible };
  if (!me.possible) {
    const x = me.excluded[0], f = facts.find(g => g.id === x.facts[0]);
    const reason = x.why === 'alibi' ? `${name} was proven to be at ${locName(c, f.loc)} while the theft happened.` : `${name} does not match what the evidence shows about the thief.`;
    return { kind: 'wrong', reason, excluded: x, possible: ev.possible };
  }
  const others = ev.possible.filter(p => p !== accused), tied = me.placed.length > 0 || me.linked.length > 0;
  if (!others.length && tied) return { kind: 'strong', reason: `The evidence rules out everyone else and ties ${name} to the theft.`, possible: ev.possible, placed: me.placed, linked: me.linked };
  const missing = [];
  if (others.length) missing.push(`Nothing yet rules out ${others.map(p => personName(c, p)).join(' or ')}.`);
  if (!tied) missing.push(`Nothing yet ties ${name} to the scene or to the stolen goods.`);
  return { kind: 'weak', reason: missing.join(' '), missing, possible: ev.possible };
}

function minimalProof(c, keys, culprit) {
  const all = [...keys], factsFor = ks => factsOf(c, ks);
  if (verdict(c, factsFor(all), culprit).kind !== 'strong') return null;
  let cur = all.slice();
  for (const k of all) { const t = cur.filter(x => x !== k); if (verdict(c, factsFor(t), culprit).kind === 'strong') cur = t; }
  return cur;
}

function proofRoutes(c, keys, culprit) {
  const all = [...keys], first = minimalProof(c, all, culprit), routes = [];
  if (!first) return routes;
  routes.push(first);
  first.forEach(k => { const alt = minimalProof(c, all.filter(x => x !== k), culprit); if (alt && !routes.some(r => r.slice().sort().join() === alt.slice().sort().join())) routes.push(alt); });
  return routes;
}

function pathAt(W, p, slot) { return arr(((W.truth || {})[p] || {})[slot]); }

function validate(c) {
  const errors = [], warnings = [], info = {};
  const err = m => errors.push(m), warn = m => warnings.push(m);
  const nonEmpty = (v, where) => { if (typeof v !== 'string' || !v.trim()) err(`Missing text: ${where}`); };
  const S = c.suspects || [], ids = S.map(s => s.id), sol = c.solution || {};
  nonEmpty(c.title, 'title');
  arr(c.intro).forEach((l, i) => nonEmpty(l.text, `intro line ${i + 1}`));
  Object.entries(c.clues || {}).forEach(([id, cl]) => { nonEmpty(cl.name, `clue ${id} name`); nonEmpty(cl.text, `clue ${id} text`); });
  const onSpot = spotClues(c);
  Object.keys(c.clues || {}).forEach(id => { if (onSpot[id] !== 1) err(`Clue ${id} is on ${onSpot[id] || 0} spots (needs exactly 1)`); });
  (c.rooms || []).forEach(r => (r.spots || []).forEach(sp => { if (sp.clue && !(c.clues || {})[sp.clue]) err(`Spot ${r.id}/${sp.id} points at unknown clue ${sp.clue}`); if (!sp.clue) nonEmpty(sp.text, `spot ${r.id}/${sp.id} text`); }));
  everyone(c).forEach(s => {
    ['name', 'greeting', 'default', 'presentDefault'].forEach(k => nonEmpty(s[k], `${s.id}.${k}`));
    (s.intents || []).forEach(it => {
      nonEmpty(it.label, `${s.id}.${it.id} label`); nonEmpty(it.a, `${s.id}.${it.id} answer`);
      if (!arr(it.q).length) err(`${s.id}.${it.id} has no phrasings`);
      arr(it.alt).forEach((al, k) => { nonEmpty(al.a, `${s.id}.${it.id} alt ${k}`); if (!arr(al.if).length) err(`${s.id}.${it.id} alt ${k} has no condition`); });
    });
    Object.entries(s.present || {}).forEach(([cid, r]) => { if (!(c.clues || {})[cid]) err(`${s.id} replies to unknown clue ${cid}`); nonEmpty(typeof r === 'string' ? r : r.a, `${s.id} reply to ${cid}`); });
  });
  if (!ids.includes(sol.culprit)) err(`Culprit ${sol.culprit} is not a suspect`);
  arr(sol.reveal).forEach((l, i) => nonEmpty(l.text, `reveal line ${i + 1}`));
  ids.filter(p => p !== sol.culprit).forEach(p => nonEmpty((sol.wrong || {})[p], `wrong-accusation text for ${p}`));
  nonEmpty(sol.weak, 'weak-evidence text');
  arr(sol.proof).forEach(id => { if (!(c.clues || {})[id]) err(`Proof clue ${id} does not exist`); });
  if (arr(sol.proof).length < 2) err('Fewer than two proof clues');
  arr(c.hints).forEach((h, i) => nonEmpty(h.text, `hint ${i + 1}`));
  arr(c.overheard).forEach(o => {
    if (!(c.rooms || []).some(r => r.id === o.room)) err(`Overheard ${o.id}: unknown room ${o.room}`);
    nonEmpty(o.label, `overheard ${o.id} label`); nonEmpty(o.where, `overheard ${o.id} where`);
    if (!arr(o.lines).length) err(`Overheard ${o.id} has no lines`);
    arr(o.lines).forEach(([who, t], i) => { if (!everyone(c).some(x => x.id === who)) err(`Overheard ${o.id} line ${i + 1}: unknown speaker ${who}`); nonEmpty(t, `overheard ${o.id} line ${i + 1}`); });
  });
  arr(c.askFirst).forEach(([sid, iid, t]) => { const s = S.find(x => x.id === sid); if (!s || !s.intents.some(x => x.id === iid)) err(`askFirst points at unknown ${sid}.${iid}`); nonEmpty(t, `askFirst ${sid}.${iid}`); });

  const R = reachable(c);
  info.evidence = R.keys.size;
  arr(sol.gotcha).forEach(f => { if (!R.tokens.has(f)) err(`Lie flag ${f} can never be reached`); });
  arr(sol.proof).forEach(id => { if (!R.tokens.has(id)) err(`Proof clue ${id} can never be found`); });
  const flagNames = new Set([...R.tokens]);
  arr(c.hints).forEach((h, i) => [...arr(h.all), ...arr(h.any)].forEach(f => { if (!flagNames.has(f)) warn(`Hint ${i + 1} waits for ${f}, which can never happen`); }));

  const W = c.world;
  if (!W) { info.model = 'legacy'; return { ok: !errors.length, errors, warnings, info }; }
  info.model = 'world';
  const slots = arr(W.slots), L = W.locations || {}, crime = W.crime || {};
  const locOk = l => Object.prototype.hasOwnProperty.call(L, l);
  if (!locOk(crime.loc)) err(`Crime location ${crime.loc} is unknown`);
  arr(crime.slots).forEach(sl => { if (!slots.includes(sl)) err(`Crime slot ${sl} is not on the clock`); });
  Object.values(L).forEach(l => { if (l.room && !(c.rooms || []).some(r => r.id === l.room)) err(`Location maps to unknown room ${l.room}`); });
  const near = new Set(), sees = new Set();
  arr(W.adjacent).forEach(([a, b]) => { near.add(a + '|' + b); near.add(b + '|' + a); });
  arr(W.visible).concat(arr(W.adjacent)).forEach(([a, b]) => { sees.add(a + '|' + b); sees.add(b + '|' + a); });
  const canSee = (from, to) => from === to || sees.has(from + '|' + to);
  const people = uniq([...ids, ...Object.keys(W.truth || {})]);
  ids.forEach(p => { if (!(W.truth || {})[p]) err(`No timeline (truth) for ${p}`); });
  Object.entries(W.truth || {}).forEach(([p, tl]) => {
    let prev = null;
    slots.forEach(sl => {
      const path = arr(tl[sl]);
      if (!path.length) { err(`${p} has no location at ${sl}`); return; }
      path.forEach(l => {
        if (!locOk(l)) err(`${p} at ${sl}: unknown location ${l}`);
        if (prev && prev !== l && !near.has(prev + '|' + l)) err(`${p} jumps from ${prev} to ${l} at ${sl} (not connected)`);
        prev = l;
      });
    });
  });
  const atCrime = p => arr(crime.slots).some(sl => pathAt(W, p, sl).includes(crime.loc));
  if (!atCrime(sol.culprit)) err(`The culprit ${sol.culprit} is never at ${crime.loc} during the crime`);
  people.filter(p => p !== sol.culprit && atCrime(p)).forEach(p => err(`${p} is also at the crime scene during the crime`));
  const liars = [];
  ids.forEach(p => {
    const cl = (W.claims || {})[p];
    if (!cl) { warn(`${p} makes no alibi claim`); return; }
    if (!locOk(cl.loc)) err(`${p} claims unknown location ${cl.loc}`);
    if (arr(cl.slots).some(sl => !pathAt(W, p, sl).every(l => l === cl.loc))) liars.push(p);
  });
  info.liars = liars;
  const items = W.items || {};
  Object.entries(W.facts || {}).forEach(([id, f]) => {
    const fs = arr(f.slots);
    fs.forEach(sl => { if (!slots.includes(sl)) err(`Fact ${id}: slot ${sl} not on the clock`); });
    if (f.loc && !locOk(f.loc)) err(`Fact ${id}: unknown location ${f.loc}`);
    if (f.kind === 'at') fs.forEach(sl => { if (!pathAt(W, f.p, sl).includes(f.loc)) err(`Fact ${id} is false: ${f.p} is not at ${f.loc} at ${sl}`); });
    else if (f.kind === 'away') fs.forEach(sl => { if (pathAt(W, f.p, sl).includes(f.loc)) err(`Fact ${id} is false: ${f.p} is at ${f.loc} at ${sl}`); });
    else if (f.kind === 'owns') { if (!items[f.item]) err(`Fact ${id}: unknown item ${f.item}`); else if (items[f.item].owner !== f.p) err(`Fact ${id} is false: ${f.item} belongs to ${items[f.item].owner}`); }
    else if (f.kind === 'item') { if (!items[f.item]) err(`Fact ${id}: unknown item ${f.item}`); else if (!!items[f.item].crime !== !!f.crime) err(`Fact ${id}: crime flag does not match item ${f.item}`); }
    else if (f.kind === 'desc') { const who = f.crime ? sol.culprit : f.of; if (!who) err(`Fact ${id}: description of nobody`); else if (!Object.entries(f.attrs || {}).every(([k, v]) => arr(traitsOf(c, who)[k]).includes(v))) err(`Fact ${id}: description does not fit ${who}`); }
    else err(`Fact ${id}: unknown kind ${f.kind}`);
    if (f.by) fs.forEach(sl => { const w = pathAt(W, f.by, sl); if (!w.length) err(`Fact ${id}: witness ${f.by} has no timeline`); else if (f.loc && !w.some(l => canSee(l, f.loc))) err(`Fact ${id}: ${f.by} could not see ${f.loc} at ${sl}`); });
  });
  const ev = evidence(c);
  Object.entries(ev).forEach(([k, e]) => e.reveals.forEach(id => { if (!(W.facts || {})[id]) err(`${k} reveals unknown fact ${id}`); }));
  const all = factsOf(c, R.keys);
  const E = evaluate(c, all);
  info.facts = all.length;
  info.possible = E.possible;
  const v = verdict(c, all, sol.culprit);
  info.verdict = v.kind;
  if (v.kind !== 'strong') err(`Not solvable: accusing ${sol.culprit} with every reachable piece of evidence is ${v.kind}. ${v.reason}`);
  ids.filter(p => p !== sol.culprit).forEach(p => { if (E.people[p].possible) err(`Ambiguous: ${p} is never ruled out`); });
  liars.forEach(p => { if (!E.people[p].lies.length) (p === sol.culprit ? err : warn)(`${p} lies about where they were, but no reachable fact shows it`); });
  ids.filter(p => !liars.includes(p)).forEach(p => { if (E.people[p].lies.length) err(`${p} tells the truth but a fact contradicts them (${E.people[p].lies.join(', ')})`); });
  const routes = proofRoutes(c, R.keys, sol.culprit);
  info.minimalProof = routes[0] || null;
  info.routes = routes;
  if (routes.length < 2) err(`Only ${routes.length} way to prove the case; a non-linear case needs at least 2`);
  return { ok: !errors.length, errors, warnings, info };
}

const E = { everyone, SAVE_VERSION, patchCase, migrateSave, evidence, reachable, factsOf, traitsOf, descFits, evaluate, verdict, minimalProof, validate, proofRoutes, personName, locName, slotText, clock, span, attrText, itemName, factText, whyText };
if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.SOCEngine = E;
})(typeof self !== 'undefined' ? self : this);
