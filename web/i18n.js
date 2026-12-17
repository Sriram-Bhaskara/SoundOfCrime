(function (root) {
let lang = 'en';
try { lang = root.localStorage && root.localStorage.getItem('soc_lang') === 'hi' ? 'hi' : 'en'; } catch (e) {}
const D = new Map(), DL = new Map(), P = [], MISS = new Map(), FIX = [];
const DEV = /[ऀ-ॿ]/;
const clean = s => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const SPLIT_EN = /(?<![\s.][A-Z]\.)(?<=[.!?])\s+(?=["'(]?[A-Z0-9])/, SPLIT_HI = /(?<=[।!?])\s+/;
function add(dict) {
  Object.entries(dict).forEach(([k, v]) => { D.set(clean(k), v); DL.set(clean(k).toLowerCase(), v); });
  Object.entries(dict).forEach(([k, v]) => {
    const a = clean(k).split(SPLIT_EN), b = String(v).split(SPLIT_HI);
    if (a.length > 1 && a.length === b.length) a.forEach((x, i) => { if (!D.has(x)) { D.set(x, b[i]); DL.set(x.toLowerCase(), b[i]); } });
  });
}
function fix(list) { list.forEach(([a, b]) => FIX.push([new RegExp(a, 'g'), b])); }
function pats(list) { list.forEach(([re, out]) => P.push([new RegExp('^' + re + '$', 'i'), out])); }
function miss(s) { if (s.length > 1 && /[A-Za-z]{2}/.test(s)) MISS.set(s, (MISS.get(s) || 0) + 1); }
function look(k) {
  if (D.has(k)) return D.get(k);
  if (DL.has(k.toLowerCase())) return DL.get(k.toLowerCase());
  if (!D.has(k + '.') && DL.has(k.toLowerCase() + '.')) return DL.get(k.toLowerCase() + '.').replace(/।$/, '');
  const bare = k.replace(/[.!?]+$/, '');
  if (bare !== k && D.has(bare)) return D.get(bare) + (/[.!]$/.test(k) && !/[।!?]$/.test(D.get(bare)) ? '।' : k.endsWith('?') && !D.get(bare).endsWith('?') ? '?' : '');
  if (D.has(k + '.')) return D.get(k + '.').replace(/।$/, '');
  if (D.has(k + '?')) return D.get(k + '?').replace(/\?$/, '');
  if (bare !== k && D.has(bare + '?')) return D.get(bare + '?');
  return null;
}
function one(k, deep) {
  if (!k) return k;
  const hit = look(k);
  if (hit != null) return hit;
  if (!/[A-Za-z]{2}/.test(k)) return k;
  for (const [re, out] of P) { const m = k.match(re); if (m) return FIX.reduce((t, [a, b]) => t.replace(a, b), out.replace(/\$(\d)/g, (_, i) => (m[+i] == null ? '' : tr(m[+i], deep + 1)))); }
  if (DEV.test(k)) return k;
  const pre = k.match(/^([^:]{1,48}): (.+)$/);
  if (pre && look(pre[1]) != null) return look(pre[1]) + ': ' + tr(pre[2], deep + 1);
  if (deep < 4 && /, | and | or /.test(k)) {
    const items = k.replace(/[.]$/, '').split(/, (?:and |or )?| and | or /);
    const out = items.length > 1 ? items.map(x => (/^\d+$/.test(x) ? x : one(x, deep + 1))) : [null];
    if (out.every(x => x != null)) return (out.length > 2 || / and /.test(k) ? out.slice(0, -1).join(', ') + ' और ' + out[out.length - 1] : out.join(', ')) + (k.endsWith('.') ? '।' : '');
  }
  return null;
}
function tr(s, deep = 0) {
  if (lang === 'en' || s == null) return s;
  const str = String(s), core = str.match(/^([^A-Za-z0-9"'(“‘]*)([\s\S]*?)(\s*)$/);
  const lead = core[1], k = clean(core[2]);
  if (!k) return str;
  const parts = k.split(/(?<![\s.][A-Z]\.)(?<=[.!?…])\s+(?=["'“‘(]?[A-Z0-9])/);
  let r = parts.length > 1 ? look(k) : one(k, deep);
  if (r == null && parts.length > 1) r = parts.map(p => { const x = one(p, deep); if (x == null) { miss(p); return p; } return x; }).join(' ');
  if (r == null) { miss(k); r = k; }
  return lead + r + core[3];
}
const ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
function node(n) {
  if (n.nodeType === 3) {
    const p = n.parentElement, v = n.nodeValue;
    if (!p || !/[A-Za-z]{2}/.test(v) || p.closest('[data-notr],script,style,textarea')) return;
    const r = tr(v);
    if (r !== v) n.nodeValue = (/^\s/.test(v) && !/^\s/.test(r) ? ' ' : '') + r + (/\s$/.test(v) && !/\s$/.test(r) ? ' ' : '');
  } else if (n.nodeType === 1) {
    if (n.closest('[data-notr],script,style')) return;
    ATTRS.forEach(a => { const v = n.getAttribute(a); if (v && /[A-Za-z]{2}/.test(v)) { const r = tr(v); if (r !== v) n.setAttribute(a, r); } });
    n.childNodes.forEach(node);
  }
}
function start(doc) {
  if (lang === 'en') return;
  doc.documentElement.lang = 'hi';
  node(doc.body);
  new MutationObserver(ms => ms.forEach(m => {
    if (m.type === 'characterData') node(m.target);
    else if (m.type === 'attributes') node(m.target);
    else m.addedNodes.forEach(node);
  })).observe(doc.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
function setLang(l) { try { root.localStorage.setItem('soc_lang', l); } catch (e) {} }
const I = { get lang() { return lang; }, force: l => (lang = l), add, pats, fix, tr, start, setLang, misses: () => [...MISS.entries()].sort((a, b) => b[1] - a[1]), size: () => D.size, has: k => look(clean(k)) != null };
if (typeof module !== 'undefined' && module.exports) module.exports = I; else root.SOCI18n = I;
if (lang === 'hi' && root.document && root.document.readyState === 'loading') ['hi_ui.js', 'hi_veena.js', 'hi_necklace.js', 'hi_sword.js'].forEach(f => root.document.write(`<script src="i18n/${f}?v=20261220a"><\/script>`));
})(typeof self !== 'undefined' ? self : this);
