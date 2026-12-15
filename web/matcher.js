(function (root) {
const SYN = {};
[['steal', 'steal stole stolen stealing steals theft thief thieves took take taken taking grab grabbed rob robbed robbery missing vanish vanished disappear disappeared gone swipe swiped pinch pinched nick nicked'],
 ['where', 'where alibi whereabouts location located'],
 ['money', 'money debt debts owe owed owing loan loans broke poor cash pay paid salary gamble gambling bet betting finance finances financial afford rupee rupees lakh lakhs rich wealthy business shop income earn'],
 ['see', 'see saw seen notice noticed witness witnessed observe observed spot spotted watch watched look looked'],
 ['strange', 'strange unusual odd weird suspicious fishy'],
 ['anyone', 'anyone someone anybody somebody person people'],
 ['go', 'go went gone visit visited enter entered'],
 ['leave', 'leave leaving depart departing exit home bus'],
 ['phone', 'phone phones mobile cell cellphone called calling message messages text texted sms whatsapp'],
 ['car', 'car cars boot trunk vehicle'],
 ['photo', 'photo photos photograph photographs picture pictures pic pics camera snaps'],
 ['carry', 'carry carrying carried hold holding held bundle bundles package parcel bag sack'],
 ['mic', 'mic mics microphone microphones mike'],
 ['buy', 'buy buying bought purchase purchased sell selling sold'],
 ['shoe', 'shoe shoes boots slipper slippers sandal sandals footwear feet foot chappal chappals'],
 ['veena', 'veena veenas instrument'],
 ['necklace', 'necklace necklaces jewel jewels jewellery jewelry emerald emeralds peacock'],
 ['sword', 'sword swords blade weapon talwar'],
 ['think', 'think opinion feel trust view'],
 ['clothes', 'clothes clothing wear wearing wore dress shirt saree sari kurta outfit colour color'],
 ['time', 'ten clock oclock time'],
 ['fireworks', 'fireworks firework crackers cracker sparkler sparklers rocket rockets']
].forEach(([c, ws]) => ws.split(' ').forEach(w => (SYN[w] = c)));
const STOP2 = new Set('a an the is are was were do did does i me my to of in on at for and or it its this that these those have has had be been being can could would will should shall please tell there any am so just very really then than with from by as if but not yes ok okay hey um uh like you your yours tonight night now here some about during while'.split(' '));
function canon(w) {
  w = w.replace(/'s$/, '').replace(/'/g, '');
  if (SYN[w]) return SYN[w];
  let st = w;
  if (st.length > 5 && st.endsWith('ing')) st = st.slice(0, -3);
  else if (st.length > 4 && st.endsWith('ed')) st = st.slice(0, -2);
  else if (st.length > 3 && st.endsWith('s') && !st.endsWith('ss')) st = st.slice(0, -1);
  return SYN[st] || st;
}
const ctoks = t => [...new Set(t.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(w => w && !STOP2.has(w)).map(canon).filter(w => w && !STOP2.has(w)))];
const QWORDS = new Set(['who', 'what', 'how', 'why', 'when', 'which', 'much', 'many']);
function buildBank(s, smalltalk) {
  const entries = s.intents.map(it => [it.id, [it.label, ...it.q], it.label + ' ' + it.id]).concat((smalltalk || []).filter(t => s.personal && s.personal[t.id]).map(t => ['p:' + t.id, t.q, '']))
    .map(([id, ps, lab]) => ({ id, ps, lab: new Set(ctoks(lab)), bag: new Set(ps.flatMap(ctoks)), exact: new Set(ps.map(p => ctoks(p).join(' '))) }));
  const df = {};
  entries.forEach(e => e.bag.forEach(t => (df[t] = (df[t] || 0) + 1)));
  const idf = {};
  Object.keys(df).forEach(t => (idf[t] = Math.log(1 + entries.length / df[t]) * (QWORDS.has(t) ? 0.35 : 1)));
  return { entries, idf };
}
function match(bank, text) {
  const { entries, idf } = bank;
  const q = ctoks(text), qs = q.join(' ');
  const known = q.filter(t => idf[t]);
  const total = known.reduce((a, t) => a + idf[t], 0);
  const scores = entries.map(e => {
    if (qs && e.exact.has(qs)) return [e.id, 1, 9];
    const hit = known.filter(t => e.bag.has(t)).reduce((a, t) => a + idf[t], 0);
    const lb = known.filter(t => e.lab.has(t)).reduce((a, t) => a + idf[t], 0);
    return [e.id, total ? (0.9 * hit + 0.1 * lb) / total * (e.id.startsWith('p:') ? 0.93 : 1) : 0, hit];
  }).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
  if (scores[0] && scores[0][0].startsWith('p:') && scores[0][2] !== 9) {
    const pb = entries.find(e => e.id === scores[0][0]).bag;
    const i = scores.findIndex(r => { const e = entries.find(x => x.id === r[0]); return !r[0].startsWith('p:') && known.some(t => e.lab.has(t) && !pb.has(t)); });
    if (i > 0) { const [r] = scores.splice(i, 1); scores.unshift([r[0], Math.max(r[1], scores[0][1] + 0.03), r[2]]); }
  }
  const top = scores[0];
  const ok = top && (top[1] === 1 && top[2] === 9 || (top[1] >= 0.45 && top[2] >= 1.2 && (!scores[1] || top[1] - scores[1][1] >= 0.03 || top[2] > scores[1][2])));
  return { intent: ok ? top[0] : null, ranked: scores.map(r => [r[0], r[1] * 0.6 + 0.3]) };
}
const M = { SYN, canon, ctoks, buildBank, match };
if (typeof module !== 'undefined' && module.exports) module.exports = M; else root.SOCMatch = M;
})(typeof self !== 'undefined' ? self : this);
