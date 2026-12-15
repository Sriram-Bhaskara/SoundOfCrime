import { loadCases, M } from './load_cases.mjs';

const T = {
  veena: {
    raghavan: [['where were you when it was stolen', 'where'], ['would you like the instrument for yourself', 'motive'], ['did you watch the crackers', 'fireworks'], ['did you spot somebody acting weird', 'saw'], ['how old is the veena', 'veena'], ['do you trust vikram', 'vikram'], ['your opinion of lakshmi', 'lakshmi'], ['tell me about the veena', 'veena']],
    vikram: [['are you in debt', 'money'], ['do you gamble', 'money'], ['what are you wearing', 'clothes'], ["where's your vehicle", 'car'], ['can i check your mobile', 'phone'], ['what is your alibi', 'where'], ['what do you feel about the music teacher raghavan', 'raghavan'], ['who were you calling', 'phone'], ['do you owe anyone money', 'money']],
    lakshmi: [['what was inside the bundle', 'bundle'], ['is there another door out of the kitchen', 'door'], ['did you notice anyone strange', 'saw'], ['where were you at the time of the theft', 'where'], ['what were you carrying', 'bundle']]
  },
  necklace: {
    joseph: [['can i look at your pictures', 'photos'], ['was anita there during the fireworks', 'anita'], ['what time were the fireworks', 'fireworks'], ['where were you when the necklace vanished', 'where'], ['your opinion on sundar', 'sundar'], ['show me your camera', 'photos']],
    sundar: [['did you visit the garage', 'garage'], ['tell me about the vehicle', 'car'], ['how much are the emeralds worth', 'necklace'], ['what do you think about anita', 'anita'], ['did you see anybody suspicious', 'saw'], ['what is in the boot of the car', 'car']],
    savitri: [['who did you see near the garden', 'saw'], ['what was the person wearing', 'look'], ['what time did this happen', 'time'], ['was it a man', 'look'], ['did you get a look at their face', 'face'], ['where were you all evening', 'where'], ['did you notice someone go by', 'saw']],
    anita: [['where were you when it was stolen', 'where'], ['are you short of money', 'money'], ['how is business', 'money'], ['when do you leave', 'leaving'], ['who keeps texting you', 'phone'], ['tell me about the jewel', 'necklace'], ['do you trust joseph', 'joseph'], ['did you notice anything odd', 'saw'], ['when is your bus', 'leaving']]
  },
  sword: {
    prakash: [['did you want to purchase the sword', 'motive'], ['what happened with the mic', 'mic'], ['tell me about the blade', 'sword'], ['where were you when the sword went missing', 'where'], ['your view on babu', 'babu'], ['was the microphone broken', 'mic']],
    babu: [['what were you holding', 'bundle'], ['did anybody ask about the music room', 'window'], ['did you see anyone strange', 'saw'], ['do you trust manoj', 'manoj'], ['what was in the package', 'bundle']],
    manoj: [['what footwear do you have on', 'boots'], ["where's the crew vehicle", 'car'], ['are you broke', 'money'], ['can i see your mobile', 'phone'], ['what were you doing at ten', 'where'], ['what do you think of prakash', 'prakash'], ['show me your shoes', 'boots']]
  }
};
const SMALL = [['hello there', 'p:greet'], ['what should i call you', 'p:name'], ['how old are you', 'p:age'], ['who are you', 'p:name'], ['tell me about yourself', 'p:name']];
const OFF = ['what is the capital of france', 'what is two plus two', 'tell me a joke about cats', 'what is the speed of light'];
const EXTRA = (globalThis.MATCHER_EXTRA || []);

let n = 0, ok = 0, off = 0, offBad = 0, self = 0, selfOk = 0;
const fails = [];
const cases = loadCases();
for (const c of cases) {
  for (const s of c.suspects.concat(c.witnesses || [])) {
    const bank = M.buildBank(s, c.smalltalk);
    const held = ((T[c.id] || {})[s.id] || []).concat(SMALL.filter(([, id]) => s.personal && s.personal[id.slice(2)]));
    for (const [q, want] of held) { n++; const got = M.match(bank, q).intent; if (got === want) ok++; else fails.push(`${c.id}/${s.id}: "${q}" -> ${got} (want ${want})`); }
    if (T[c.id] && T[c.id][s.id]) for (const q of OFF) { off++; const got = M.match(bank, q).intent; if (got) { offBad++; fails.push(`OFF-TOPIC ${c.id}/${s.id}: "${q}" -> ${got}`); } }
    for (const it of s.intents) for (const q of [it.label, ...it.q]) {
      self++; const got = M.match(bank, q).intent;
      if (got === it.id) selfOk++; else fails.push(`SELF ${c.id}/${s.id}: "${q}" -> ${got} (want ${it.id})`);
    }
  }
}
for (const [cid, sid, q, want] of EXTRA) { const c = cases.find(x => x.id === cid); const s = c && c.suspects.find(x => x.id === sid); if (!s) continue; n++; const got = M.match(M.buildBank(s, c.smalltalk), q).intent; if (got === want) ok++; else fails.push(`${cid}/${sid}: "${q}" -> ${got} (want ${want})`); }

console.log(`Held-out wordings: ${ok}/${n}`);
console.log(`Off-topic checks: ${off - offBad}/${off} returned nothing`);
console.log(`Built-in phrasings: ${selfOk}/${self}`);
if (fails.length) { console.log('\nFailures:'); fails.forEach(f => console.log('  ' + f)); }
process.exit(ok === n && !offBad && selfOk === self ? 0 : 1);
