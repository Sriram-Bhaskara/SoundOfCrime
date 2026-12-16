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
 ['car', 'car cars boot trunk vehicle van jeep'],
 ['photo', 'photo photos photograph photographs picture pictures pic pics camera snaps'],
 ['carry', 'carry carrying carried hold holding held bundle bundles package parcel bag sack'],
 ['mic', 'mic mics microphone microphones mike'],
 ['buy', 'buy buying bought purchase purchased sell selling sold'],
 ['shoe', 'shoe shoes boots slipper slippers sandal sandals footwear feet foot chappal chappals'],
 ['veena', 'veena veenas instrument'],
 ['necklace', 'necklace necklaces jewel jewels jewellery jewelry emerald emeralds peacock'],
 ['sword', 'sword swords blade weapon talwar'],
 ['think', 'think opinion trust view'],
 ['clothes', 'clothes clothing wear wearing wore dress shirt saree sari kurta outfit'],
 ['time', 'ten clock oclock time'],
 ['fireworks', 'fireworks firework crackers cracker sparkler sparklers rocket rockets'],
 ['live', 'live lives living stay staying hometown native birthplace raised village town city'],
 ['job', 'job jobs work working profession occupation career employed employment trade'],
 ['study', 'study studied school college university degree graduate graduation educated education qualification qualified'],
 ['sport', 'sport sports cricket cricketer football kabaddi player players team ipl match matches'],
 ['film', 'film films movie movies cinema actor actress'],
 ['song', 'song songs sing singing singer singers'],
 ['health', 'health healthy fit fitness exercise gym sick ill illness unwell disease medicine medicines'],
 ['travel', 'travel travelled traveled travelling traveling traveller trip trips abroad tour touring country countries foreign plane planes flight flights fly flew flown'],
 ['book', 'book books read reading reader novel novels author authors writer writers newspaper newspapers library'],
 ['vice', 'alcohol beer liquor wine whisky smoke smoked smoker smokers smoking cigarette cigarettes tobacco drinker drinkers'],
 ['happy', 'happy happiness content contented satisfied cheerful'],
 ['regret', 'regret regrets regretted mistake mistakes'],
 ['angry', 'angry anger mad annoy annoys annoyed irritate irritates irritated temper furious cross'],
 ['afraid', 'afraid scared scare scares frighten frightens frightened fear fears nightmare nightmares'],
 ['partner', 'spouse partner girlfriend boyfriend dating lover engaged'],
 ['faith', 'god gods pray prayer prayers temple church mosque religion religious believe believer spiritual'],
 ['friend', 'friend friends buddy pal pals'],
 ['pet', 'pet pets dog dogs cat cats animal animals puppy'],
 ['language', 'language languages tongue kannada english hindi tamil telugu malayalam tulu'],
 ['nice', 'nice good great lovely beautiful handsome pretty smart kind elegant gorgeous stunning charming cute wonderful'],
 ['tomorrow', 'tomorrow'],
 ['drink', 'drink drinks drinking beverage'],
 ['favourite', 'favourite favorite fave'],
 ['hue', 'colour colours color colors red blue green yellow black white pink orange purple maroon golden'],
 ['festival', 'festival festivals diwali deepavali dasara dussehra ugadi sankranti pongal onam christmas eid holi ganesh ganesha chaturthi navratri'],
 ['bengaluru', 'bengaluru bangalore'],
 ['mysuru', 'mysuru mysore'],
 ['day', 'today day days routine daily'],
 ['ok', 'ok okay alright fine'],
 ['feel', 'feel feeling feelings'],
 ['guilty', 'guilty innocent culprit involved involve'],
 ['detective', 'detective detectives investigator'],
 ['hello', 'hello hi hey hiya namaste namaskara namaskaram namaskar vanakkam greetings'],
 ['speak', 'speak speaks spoken talk'],
 ['parent', 'parent parents father mother mom mum dad amma appa'],
 ['secret', 'secret secrets hide hiding hidden'],
 ['all', 'all everything'],
 ['enjoy', 'enjoy enjoys love loves fond fun'],
 ['relax', 'relax relaxing unwind chill'],
 ['sleep', 'sleep sleeping slept sleepy asleep rest tired'],
 ['laugh', 'laugh laughing funny humour humor'],
 ['thank', 'thank thanks cheers grateful']
].forEach(([c, ws]) => ws.split(' ').forEach(w => (SYN[w] = c)));
const STOP2 = new Set('a an the is are was were do did does i me my to of in on at for and or it its this that these those have has had be been being can could would will should shall please tell there any am so just very really then than with from by as if but not yes um uh like you your yours tonight night now here some about during while appear seem exactly actually honestly basically even got say said lot lots often ever recently lately well no biggest big worst best most greatest'.split(' '));
const NOSTEM = new Set('anything something nothing everything morning evening wedding building ceiling sibling darling'.split(' '));
function canon(w) {
  w = w.replace(/'s$/, '').replace(/'/g, '');
  if (SYN[w]) return SYN[w];
  let st = w;
  if (NOSTEM.has(w)) return w;
  if (st.length > 4 && st.endsWith('ies')) st = st.slice(0, -3) + 'y';
  else if (st.length > 5 && st.endsWith('ing')) st = st.slice(0, -3);
  else if (st.length > 4 && st.endsWith('ed')) st = st.slice(0, -2);
  else if (st.length > 5 && st.endsWith('ly')) st = st.slice(0, -2);
  else if (st.length > 3 && st.endsWith('s') && !st.endsWith('ss')) st = st.slice(0, -1);
  if (st !== w && st.length > 3 && st[st.length - 1] === st[st.length - 2] && !/[aeiou]/.test(st[st.length - 1])) st = st.slice(0, -1);
  return SYN[st] || st;
}
function chat(t) {
  return String(t).toLowerCase().replace(/[‘’`]/g, "'")
    .replace(/\br u\b/g, 'are you').replace(/\bu\b/g, 'you').replace(/\bur\b/g, 'your')
    .replace(/\b(tonite|2nite|tonyt)\b/g, 'tonight').replace(/\b(wat|wht|wut|wot)\b/g, 'what').replace(/\b(whr|whre|wher|were abouts)\b/g, 'where').replace(/\bwen\b/g, 'when').replace(/\babt\b/g, 'about').replace(/\b(pls|plz|plez)\b/g, 'please').replace(/\b(thx|thnx|thnks|tq|ty)\b/g, 'thanks').replace(/\b(coz|cuz|bcoz|bcz)\b/g, 'because').replace(/\bgud\b/g, 'good').replace(/\bluv\b/g, 'love').replace(/\bwud\b/g, 'would').replace(/\b(cud|cld)\b/g, 'could').replace(/\b(hw)\b/g, 'how').replace(/\b(knw|kno)\b/g, 'know').replace(/\b(yr|yur|yor)\b/g, 'your');
}
function norm(t) {
  return chat(t)
    .replace(/\b(children|kids|sons?|daughters?)'?s? names?\b/g, 'kid')
    .replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/n't\b/g, ' not')
    .replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'m\b/g, ' am').replace(/'ll\b/g, ' will').replace(/'d\b/g, ' would')
    .replace(/\b(what|where|who|how|that|it|there|here|when|why|whats)'s\b/g, '$1 is')
    .replace(/^(ok|okay|so|well|right|alright|hmm+|um+|uh+|and)\b[ ,.!]+(?=\w)/, '')
    .replace(/\b(if you do not mind( me asking)?|may i ask|can i ask|i want to know|i wanted to know|i would like to know|could you tell me|can you tell me|would you tell me|let me ask you|in your opinion)\b/g, ' ')
    .replace(/^(and )?you are\W*$/, 'name')
    .replace(/\b(you )?want to (share|tell|say)\b/g, ' ')
    .replace(/\bare you into\b/g, 'do you like').replace(/\bin love\b/g, 'partner')
    .replace(/\b(for|earn|make|making|earning) (a|your) living\b/g, 'job')
    .replace(/\b(know|knew|met|meet|connected to|related to|connection to|connection with|relation to|relationship with) (this|the|ajji's|ajjis|rao) family\b/g, 'ajji')
    .replace(/\bwhere (are|will) you (going|go|be) (tomorrow|next|after)/g, 'plan $3')
    .replace(/\b(where|how) do you see yourself\b|\bsee yourself\b|\bin (five|ten|twenty|a few) years\b/g, ' future ')
    .replace(/\bnot (you )?(want|wish) (me|anyone|us) to know\b/g, 'secret')
    .replace(/\bdid you (steal|rob|pinch|nick|swipe)\b/g, 'guilty steal')
    .replace(/\b(place|places) (you have|you've) (been|visited|seen|gone)\b|\bhave you (been|gone) to\b|\bhave you visited\b/g, ' travel ')
    .replace(/\bdo i (scare|frighten|worry|make you nervous)/g, 'afraid detective')
    .replace(/\b(as an? (child|kid|boy|girl)|when you were (young|little|small|an? (child|kid|boy|girl)))\b/g, 'childhood')
    .replace(/\bgood (morning|afternoon|evening|night|day)\b/g, 'hello').replace(/^(morning|evening)\b/, 'hello')
    .replace(/\b(this|next|coming) (weekend|week|month|year)\b/g, 'tomorrow')
    .replace(/\bwhat are you doing (tomorrow|next|after|later)\b/g, 'plan $1')
    .replace(/\b(did|done|do|doing) (it|this|that)(?=\s*($|[?.!,]|tonight|or|and|then|alone))/g, 'crime')
    .replace(/\b(not|off) (working|at work|busy)\b|\boff work\b|\bdays? off\b/g, 'free')
    .replace(/\bare you an? (parent|father|mother|dad|mom|mum)\b/g, 'kid')
    .replace(/\b(have|had) (anything|something) to do with\b/g, 'involved')
    .replace(/\b(look|looks|looked|looking) like\b/g, ' describe ')
    .replace(/\byou (look|looking|seem|seeming)\b/g, 'you appear')
    .replace(/\b(should|do|can|to|people|they|i|we) call (you|yourself)\b/g, 'name').replace(/\b(are|were) you called\b/g, 'name')
    .replace(/^(see|catch|talk to) you( later| soon| around| tomorrow| again)?\b/, 'bye')
    .replace(/\bhow are you (doing|holding up|keeping( up)?|getting on|getting along|coping|managing)\b/g, 'how are you').replace(/\bwith all this\b/g, ' ')
    .replace(/\bwho am i (talking|speaking) (to|with)\b/g, 'name')
    .replace(/\b(older|younger|elder) than( \w+)?/g, 'age').replace(/\bmake me (smile|laugh)\b/g, 'laugh').replace(/\b(tea|coffee) drinker\b/g, '$1')
    .replace(/\b(solve|crack) (this|it|the case)\b/g, 'detective')
    .replace(/\bwhat do you do( here| exactly| for work)*\s*\W*$/, 'job').replace(/\bfull[- ]time\b/g, ' ')
    .replace(/\b(wife|husband|partner|spouse)'?s? name\b/g, '$1')
    .replace(/\bfrom (around|near) here\b/g, ' live ').replace(/\b(are|were) you from\b/g, ' live ')
    .replace(/\bhow (many times|often) have you been (here|to this house)\b/g, 'house')
    .replace(/,? yes or no\b/g, ' ')
    .replace(/\bbelieve (you|me|him|her|that|what)\b/g, 'trust $1')
    .replace(/\b(will|can|could) i (solve|crack|find)\b/g, 'detective')
    .replace(/\bgets? on your nerves\b/g, 'angry')
    .replace(/\b(is )?life treating you\b/g, 'happy')
    .replace(/\bhow (did|was|has|is) your day( go| been)?\b/g, 'how day')
    .replace(/\b(were|are) you up to\b/g, 'doing')
    .replace(/\bin your hands?\b/g, ' carrying ')
    .replace(/\b(earn|make|making|earning) (a|your) living\b/g, 'job')
    .replace(/\b(seeing|dating) (anyone|someone|somebody)\b/g, 'partner')
    .replace(/^(was it you|it was you|it is you)\b/, 'guilty')
    .replace(/\b(of|about|trust|like|believe|fear|afraid of|scared of|frightened of) me\b/g, '$1 detective')
    .replace(/\ba (little|bit)\b/g, '')
    .replace(/(?<!\b(you|are|is|feel|feeling|all|everything|it|that|be|things|alright))[ ,]+(ok|okay|please|then|now|na|yaar)\s*[?.!]*\s*$/, '');
}
const ctoks = t => [...new Set(norm(t).replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(w => w && !STOP2.has(w)).map(canon).filter(w => w && !STOP2.has(w)))];
const QWORDS = new Set(['who', 'what', 'how', 'why', 'when', 'which', 'much', 'many']);
function buildBank(s, smalltalk) {
  const entries = s.intents.map(it => [it.id, [it.label, ...it.q], it.label + ' ' + it.id]).concat((smalltalk || []).filter(t => s.personal && s.personal[t.id]).map(t => ['p:' + t.id, t.q, '']))
    .map(([id, ps, lab]) => { const ph = ps.map(ctoks).filter(p => p.length); return { id, ph, lab: new Set(ctoks(lab)), bag: new Set(ph.flat()), exact: new Set(ph.map(p => p.join(' '))) }; });
  const df = {};
  entries.forEach(e => e.bag.forEach(t => (df[t] = (df[t] || 0) + 1)));
  const idf = {};
  Object.keys(df).forEach(t => (idf[t] = Math.log(1 + entries.length / df[t]) * (QWORDS.has(t) ? 0.35 : 1)));
  entries.forEach(e => (e.phw = e.ph.map(p => p.reduce((a, t) => a + idf[t], 0))));
  const owners = {};
  entries.forEach(e => e.exact.forEach(k => (owners[k] = (owners[k] || 0) + 1)));
  entries.forEach(e => e.exact.forEach(k => { if (owners[k] > 1) e.exact.delete(k); }));
  const rawv = new Set([...STOP2, ...Object.keys(SYN)]);
  s.intents.forEach(it => [it.label, ...it.q].forEach(p => words(p).forEach(w => rawv.add(w))));
  (smalltalk || []).forEach(t => t.q.forEach(p => words(p).forEach(w => rawv.add(w))));
  return { entries, idf, vocab: Object.keys(idf), rawv: [...rawv], rawset: rawv };
}
const words = t => String(t).toLowerCase().replace(/[‘’`]/g, "'").split(/[^a-z']+/).filter(Boolean);
function fixWords(text, bank) {
  if (!bank.rawset) return text;
  return String(text).replace(/[A-Za-z]+/g, m => {
    const w = m.toLowerCase();
    if (w.length < 3 || bank.rawset.has(w) || bank.idf[canon(w)] || NOSTEM.has(w) || norm(w).trim() !== w) return m;
    if (w.length <= 4) { let best = null; for (const v of STOP2) if (v[0] === w[0] && Math.abs(v.length - w.length) <= 1 && v.length >= 3 && edits(w, v, 2) === 1) { if (best) return m; best = v; } return best || m; }
    const v = near(w, bank.rawv);
    return v && (v.length !== w.length || [...v].sort().join() === [...w].sort().join()) ? v : m;
  });
}
function near(w, vocab) {
  if (w.length < 5) return null;
  let best = null, bd = w.length >= 8 ? 3 : 2;
  for (const v of vocab) {
    if (Math.abs(v.length - w.length) >= bd || v[0] !== w[0]) continue;
    const d = edits(w, v, bd);
    if (d < bd) { bd = d; best = v; }
  }
  return best;
}
function edits(a, b, cap) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let lo = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); lo = Math.min(lo, cur[j]); }
    if (lo >= cap) return cap;
    prev = cur;
  }
  return prev[b.length];
}
const UNK = 1.1;
function match(bank, text) {
  const { entries, idf } = bank;
  const fixed = fixWords(text, bank), raw = ctoks(fixed), nt = norm(fixed);
  const pf = /\b(you|your|yours|yourself)\b/.test(nt) || !/\b(person|people|they|them|their|he|she|him|his|her|someone|somebody|anyone|anybody|man|woman|men|women|thief|stranger|whoever)\b/.test(nt) ? 0.97 : 0.8;
  const q = [...new Set(raw.map(t => idf[t] ? t : (near(t, bank.vocab || Object.keys(idf)) || t)))], qs = q.join(' ');
  const known = q.filter(t => idf[t]);
  const total = known.reduce((a, t) => a + idf[t], 0) + UNK * (q.length - known.length);
  const scores = entries.map(e => {
    if (qs && e.exact.has(qs)) return [e.id, 1, 9];
    const hit = known.filter(t => e.bag.has(t)).reduce((a, t) => a + idf[t], 0);
    const lb = known.filter(t => e.lab.has(t)).reduce((a, t) => a + idf[t], 0);
    let ph = 0;
    e.ph.forEach((p, i) => { const h = known.filter(t => p.includes(t)).reduce((a, t) => a + idf[t], 0); if (h) ph = Math.max(ph, h / Math.sqrt(total * e.phw[i])); });
    const bag = total ? (0.9 * hit + 0.1 * lb) / total : 0;
    return [e.id, (0.5 * bag + 0.5 * ph) * (e.id.startsWith('p:') ? pf : 1), hit];
  }).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
  if (scores[0] && scores[0][0].startsWith('p:') && scores[0][2] !== 9) {
    const pb = entries.find(e => e.id === scores[0][0]).bag;
    const i = scores.findIndex(r => { const e = entries.find(x => x.id === r[0]); return !r[0].startsWith('p:') && r[1] >= scores[0][1] * 0.8 && known.some(t => e.lab.has(t) && !pb.has(t)); });
    if (i > 0) { const [r] = scores.splice(i, 1); scores.unshift([r[0], Math.max(r[1], scores[0][1] + 0.03), r[2]]); }
  }
  const top = scores[0], rival = top && !top[0].startsWith('p:') ? scores.find((r, i) => i && !r[0].startsWith('p:')) : scores[1];
  const ok = top && (top[1] === 1 && top[2] === 9 || (top[1] >= 0.42 && top[2] >= 1.2 && (!rival || top[1] - rival[1] >= 0.03 || top[2] > rival[2])));
  return { intent: ok ? top[0] : null, ranked: scores.map(r => [r[0], r[1] * 0.6 + 0.3]) };
}
function spell(bank, text) { return chat(fixWords(text, bank)).replace(/\s+/g, ' ').trim(); }
const M = { SYN, canon, ctoks, buildBank, match, spell };
if (typeof module !== 'undefined' && module.exports) module.exports = M; else root.SOCMatch = M;
})(typeof self !== 'undefined' ? self : this);
