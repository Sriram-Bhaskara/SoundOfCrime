(function (root) {
const SUSPECT = ['neutral', 'calm', 'amused', 'nervous', 'defensive', 'angry', 'hurt', 'shocked', 'smug', 'thinking'];
const DETECTIVE = ['listening', 'thinking', 'suspicious', 'pleased', 'sympathetic', 'surprised'];
const ALL = SUSPECT.concat(DETECTIVE.filter(m => !SUSPECT.includes(m)));

const WORDS = {
  neutral: 'looks blank', calm: 'looks calm', amused: 'looks amused', nervous: 'looks nervous', defensive: 'looks defensive',
  angry: 'looks angry', hurt: 'looks hurt', shocked: 'looks shocked', smug: 'looks smug', thinking: 'looks thoughtful',
  listening: 'listens closely', suspicious: 'looks suspicious', pleased: 'looks pleased', sympathetic: 'looks sympathetic', surprised: 'looks surprised'
};

const ALIBI = /^(where|leaving)$/;
const PRESSED = /^(motive|money|clothes|boots|car|phone|bundle|garage|photos|mic)$/;
const SEEN = /^(saw|look|face|fireworks|door|window)$/;
const ALIBI_LABEL = /\bwhere were you\b|\balibi\b|\bgoing home\b/i;
const PRESSED_LABEL = /\bmoney\b|\bowe\b|\bdebt\b|\bfor yourself\b|\bbuy\b|\bwearing\b|\bshoes\b|\bphone\b|\bcarrying\b|\bbundle\b|\bdoing well\b|\bcar\b/i;
const PERSON_LABEL = /\bthink of\b|\bwas \w+ at\b/i;
const SEEN_LABEL = /\bsee\b|\bsaw\b|\blook like\b/i;

function classify(intent, people) {
  const id = String(intent && intent.id || ''), label = String(intent && intent.label || '');
  if (ALIBI.test(id) || ALIBI_LABEL.test(label)) return 'alibi';
  if (PRESSED.test(id) || PRESSED_LABEL.test(label)) return 'pressed';
  if ((people || []).includes(id) || PERSON_LABEL.test(label)) return 'person';
  if (SEEN.test(id) || SEEN_LABEL.test(label)) return 'seen';
  if (/^tell me about the\b/i.test(label)) return 'object';
  return 'other';
}

const TYPE_MOOD = {
  greeting: ['calm', 'calm'],
  alibi: ['nervous', 'neutral'],
  pressed: ['defensive', 'neutral'],
  person: ['thinking', 'neutral'],
  seen: ['thinking', 'neutral'],
  object: ['calm', 'calm'],
  other: ['neutral', 'neutral'],
  alt: ['hurt', 'neutral'],
  evidenceHit: ['shocked', 'nervous'],
  evidenceKnown: ['thinking', 'calm'],
  evidenceNone: ['neutral', 'neutral'],
  deflect: ['neutral', 'neutral']
};
const DEFLECT_ROTA = ['neutral', 'thinking', 'defensive'];

const TOPIC = {
  greet: 'calm', how: 'calm', name: 'amused', age: 'amused', job: 'calm', family: 'calm', married: 'calm', kids: 'amused',
  home: 'calm', food: 'amused', hobby: 'amused', music: 'amused', film: 'amused', cricket: 'amused', wedding: 'calm',
  ajji: 'calm', house: 'calm', rain: 'calm', childhood: 'amused', dream: 'thinking', fear: 'thinking', secret: 'thinking',
  guilty: 'hurt', who: 'thinking', tea: 'amused', joke: 'amused', thanks: 'calm', bye: 'calm', compliment: 'amused',
  sleep: 'calm', education: 'calm', rich: 'thinking', colour: 'amused', festival: 'amused', pet: 'amused', language: 'calm', friends: 'calm',
  faith: 'calm', health: 'calm', travel: 'amused', books: 'calm', habits: 'amused', happy: 'calm', regret: 'thinking', plans: 'calm',
  trustme: 'thinking', anger: 'thinking', day: 'calm'
};
const SMALL = ['neutral', 'calm', 'amused'];
function topicMood(topic) {
  if (TOPIC[topic]) return TOPIC[topic];
  let h = 0; for (const ch of String(topic)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SMALL[h % SMALL.length];
}

function typeOf(ev, people) {
  if (ev.kind === 'intent') return classify(ev.intent, people);
  if (ev.kind === 'present') return ev.reply && typeof ev.reply === 'object' ? 'evidenceHit' : ev.reply ? 'evidenceKnown' : 'evidenceNone';
  if (ev.kind === 'personal') return 'personal:' + ev.topic;
  if (ev.kind === 'deflect') return 'deflect:' + ((ev.index || 0) % DEFLECT_ROTA.length);
  return ev.kind;
}

function valid(m) { return typeof m === 'string' && SUSPECT.includes(m); }

function lineMood(ev, people) {
  const authored = ev.line && typeof ev.line === 'object' ? ev.line.mood : ev.mood;
  const type = typeOf(ev, people);
  let mood, rest;
  if (type.startsWith('personal:')) { mood = topicMood(ev.topic); rest = mood === 'amused' ? 'calm' : mood === 'hurt' ? 'neutral' : mood; }
  else if (type.startsWith('deflect:')) { mood = DEFLECT_ROTA[(ev.index || 0) % DEFLECT_ROTA.length]; rest = 'neutral'; }
  else [mood, rest] = TYPE_MOOD[type] || TYPE_MOOD.other;
  if (valid(authored)) mood = authored;
  return { type, mood, rest, detective: detectiveAfter(mood, type) };
}

function detectiveAfter(mood, type) {
  if (String(type).startsWith('deflect')) return 'suspicious';
  if (mood === 'hurt') return 'sympathetic';
  if (mood === 'shocked') return 'pleased';
  if (mood === 'amused') return 'pleased';
  if (mood === 'defensive' || mood === 'nervous') return 'suspicious';
  if (mood === 'thinking') return 'thinking';
  return 'listening';
}

const REACT = {
  caught: { mood: 'angry', rest: 'defensive', detective: 'pleased' },
  contradiction: { mood: 'nervous', rest: 'defensive', detective: 'suspicious' }
};
function reaction(kind) { return REACT[kind] || { mood: 'neutral', rest: 'neutral', detective: 'listening' }; }

function describe(name, mood) { return WORDS[mood] ? `${name} ${WORDS[mood]}.` : ''; }

function authoredLines(c) {
  const out = [], push = (where, o) => { if (o && typeof o === 'object' && 'mood' in o) out.push([where, o.mood]); };
  (c.suspects || []).concat(c.witnesses || []).forEach(s => {
    push(`${s.id}.greeting`, s.greetingMood !== undefined ? { mood: s.greetingMood } : null);
    (s.intents || []).forEach(it => { push(`${s.id}.${it.id}`, it); (it.alt || []).forEach((a, i) => push(`${s.id}.${it.id}.alt${i}`, a)); });
    Object.entries(s.present || {}).forEach(([k, r]) => push(`${s.id}.present.${k}`, r));
    if (s.presentMood !== undefined) push(`${s.id}.presentDefault`, { mood: s.presentMood });
    if (s.personalMood) Object.entries(s.personalMood).forEach(([k, m]) => push(`${s.id}.personal.${k}`, { mood: m }));
    if (s.deflectMood) s.deflectMood.forEach((m, i) => push(`${s.id}.deflect${i}`, { mood: m }));
  });
  return out;
}
function validate(c) { return authoredLines(c).filter(([, m]) => !valid(m)).map(([w, m]) => `${w}: unknown mood "${m}"`); }

const MOODS = { SUSPECT, DETECTIVE, ALL, WORDS, classify, typeOf, lineMood, detectiveAfter, reaction, describe, topicMood, validate, authoredLines };
if (typeof module !== 'undefined' && module.exports) module.exports = MOODS; else root.SOCMoods = MOODS;
})(typeof self !== 'undefined' ? self : this);
