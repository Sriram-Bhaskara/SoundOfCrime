const BOARD = { tab: 'people', cache: null };

function hasWorld() { return !!(CASE && CASE.world); }
function evMap() {
  const k = CASE.id + ':' + CASE.solution.culprit;
  if (!BOARD.cache || BOARD.cache.k !== k) BOARD.cache = { k, ev: SOCEngine.evidence(CASE) };
  return BOARD.cache.ev;
}
function evLabel(key) {
  const e = evMap()[key]; if (!e) return key;
  if (e.kind === 'clue') return 'Clue: ' + e.label;
  if (e.kind === 'overheard') return 'Overheard: ' + e.label;
  const who = SOCEngine.personName(CASE, e.who);
  return e.kind === 'answer' ? `${who}: ${e.label}` : `${who}, shown the ${e.label}`;
}
function myKeys() { return (S.save.ev || []).filter(k => evMap()[k]); }
function heardClaims() { return new Set(CASE.suspects.filter(s => (S.save.asked[s.id] || []).includes('where')).map(s => s.id)); }
function myFacts() {
  const keys = myKeys(), src = {};
  keys.forEach(k => evMap()[k].reveals.forEach(id => (src[id] = src[id] || []).push(k)));
  return SOCEngine.factsOf(CASE, keys).map(f => ({ ...f, src: src[f.id] || [], text: SOCEngine.factText(CASE, f) }));
}
function boardModel() {
  const facts = myFacts(), E = SOCEngine.evaluate(CASE, facts, heardClaims()), W = CASE.world;
  const people = CASE.suspects.map(s => {
    const p = E.people[s.id], out = { id: s.id, name: s.name, possible: p.possible, lines: [] };
    if (!p.possible) out.lines.push('Ruled out: ' + SOCEngine.whyText(CASE, facts, p.excluded[0], s.id) + '.');
    else out.lines.push('Still possible.');
    p.linked.forEach(id => { const f = facts.find(x => x.id === id); out.lines.push(`Tied to the theft: the ${SOCEngine.itemName(CASE, f.item)} is theirs.`); });
    if (p.placed.length) out.lines.push('Placed at the scene during the theft.');
    if (p.lies.length) { const cl = W.claims[s.id]; out.lines.push(`Caught lying: claims to have been at ${SOCEngine.locName(CASE, cl.loc)} ${SOCEngine.span(cl.slots)}. The evidence: ${facts.find(x => x.id === p.lies[0]).text}`); }
    out.lied = p.lies.length > 0;
    return out;
  });
  const odd = people.filter(p => p.lied).map(p => p.lines.find(l => l.startsWith('Caught lying')).replace('Caught lying: claims', `${p.name} claims`));
  return { facts, people, odd, possible: E.possible };
}

function timelineRows(facts) {
  const W = CASE.world;
  return CASE.suspects.map(s => {
    const cells = W.slots.map(sl => {
      const at = facts.find(f => f.kind === 'at' && f.p === s.id && f.slots.includes(sl));
      if (at) return { t: SOCEngine.locName(CASE, at.loc).replace(/^the /, ''), k: 'at' };
      const away = facts.find(f => f.kind === 'away' && f.p === s.id && f.slots.includes(sl));
      if (away) return { t: 'not ' + SOCEngine.locName(CASE, away.loc).replace(/^the /, ''), k: 'away' };
      return { t: '?', k: 'gap' };
    });
    const gaps = W.crime.slots.filter(sl => cells[W.slots.indexOf(sl)].k !== 'at');
    return { s, cells, gaps };
  });
}

const BTABS = [['people', 'People'], ['facts', 'Facts'], ['timeline', 'Timeline'], ['notes', 'Notes']];
function openBoard(tab) {
  if (!hasWorld()) { toast('This case uses the classic notebook. The case board comes with The Peacock Necklace.', 5000); return openNotebook('clues'); }
  BOARD.tab = tab || BOARD.tab;
  renderBoard();
  if (!$('#ov-board').classList.contains('open')) openOverlay('board');
  S.ctx = 'board';
  sayBoard(true);
}
function renderBoard() {
  const M = boardModel(), W = CASE.world;
  $('#boardTabs').innerHTML = BTABS.map(([k, t], i) => `<button class="btn sm ${BOARD.tab === k ? '' : 'ghost'}" data-t="${k}" role="tab" aria-selected="${BOARD.tab === k}"><span class="kbd">${i + 1}</span>${t}</button>`).join('');
  $$('#boardTabs button').forEach(b => b.onclick = () => { BOARD.tab = b.dataset.t; renderBoard(); sayBoard(false); });
  let h = '';
  if (BOARD.tab === 'people') {
    h = `<ul class="blist" aria-label="People">${M.people.map(p => `<li tabindex="0" class="${p.possible ? 'open' : 'out'}"><b>${esc(p.name)}</b>${p.lines.map(l => `<span class="${l.startsWith('Caught') ? 'lie' : l.startsWith('Tied') ? 'tie' : ''}">${esc(l)}</span>`).join('')}</li>`).join('')}</ul>`;
    if (M.odd.length) h += `<h3 class="bh">Things that don't add up</h3><ul class="blist" aria-label="Contradictions">${M.odd.map(t => `<li tabindex="0" class="odd">${esc(t)}</li>`).join('')}</ul>`;
  } else if (BOARD.tab === 'facts') {
    h = M.facts.length ? `<ul class="blist" aria-label="Facts">${M.facts.map(f => `<li tabindex="0"><span>${esc(f.text)}</span><small>From: ${esc(f.src.map(evLabel).join('; '))}</small></li>`).join('')}</ul>` : '<p class="lead">No facts yet. Search the rooms and question the suspects.</p>';
  } else if (BOARD.tab === 'timeline') {
    const rows = timelineRows(M.facts);
    h = `<div class="tl-wrap"><table class="tl"><caption>Where each person was. Shaded columns are the time of the theft.</caption><thead><tr><th scope="col">Person</th>${W.slots.map(sl => `<th scope="col" class="${W.crime.slots.includes(sl) ? 'crime' : ''}">${SOCEngine.clock(sl)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${esc(r.s.name)}</th>${r.cells.map((c, i) => `<td class="${c.k} ${W.crime.slots.includes(W.slots[i]) ? 'crime' : ''}">${esc(c.t)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const gaps = rows.filter(r => r.gaps.length);
    if (gaps.length) h += `<h3 class="bh">Gaps</h3><ul class="blist">${gaps.map(r => `<li tabindex="0" class="odd">No one can place ${esc(r.s.name)} ${esc(SOCEngine.span(r.gaps))}.</li>`).join('')}</ul>`;
  } else {
    h = `<label class="bh" for="boardNotes">Your notes for this case</label><textarea id="boardNotes" rows="8" placeholder="Write anything you want to remember.">${esc(S.save.notes || '')}</textarea>`;
  }
  $('#boardBody').innerHTML = h;
  const ta = $('#boardNotes'); if (ta) { ta.oninput = () => { S.save.notes = ta.value; persist(); }; ta.onkeydown = e => { if (e.key === 'Escape') { ta.blur(); } e.stopPropagation(); }; }
}
function sayBoard(first) {
  const M = boardModel(), out = M.people.filter(p => !p.possible).length;
  let t = '';
  if (first) t = `Case board. ${out} of ${M.people.length} ruled out. ${M.odd.length ? M.odd.length + (M.odd.length > 1 ? ' things don\'t' : ' thing doesn\'t') + ' add up. ' : ''}Press 1 for people, 2 for facts, 3 for the timeline, 4 for notes. `;
  if (BOARD.tab === 'people') t += M.people.map(p => `${p.name}. ${p.lines.join(' ')}`).join(' ') + (M.odd.length ? ' Things that don\'t add up: ' + M.odd.join(' ') : '');
  else if (BOARD.tab === 'facts') t += M.facts.length ? `${M.facts.length} facts. ` + M.facts.map(f => f.text).join(' ') : 'No facts yet.';
  else if (BOARD.tab === 'timeline') { const rows = timelineRows(M.facts); t += rows.map(r => `${r.s.name}: ` + r.cells.map((c, i) => c.k === 'gap' ? '' : `${SOCEngine.clock(CASE.world.slots[i])}, ${c.t}`).filter(Boolean).join('; ') + (r.gaps.length ? `. No one can place them ${SOCEngine.span(r.gaps)}.` : '.')).join(' '); }
  else t += 'Notes. Press Tab to reach the text box, and type.';
  say('narrator', t, { noCaption: true });
}
function boardKey(e) {
  const k = e.key;
  if (/^[1-4]$/.test(k)) { BOARD.tab = BTABS[+k - 1][0]; renderBoard(); sayBoard(false); return true; }
  if (k === 'r' || k === 'R') { sayBoard(false); return true; }
  return false;
}

function chainItems() {
  const ev = evMap(), keys = myKeys();
  const clues = S.save.found.map(id => 'c:' + id).filter(k => ev[k]);
  const talk = keys.filter(k => !k.startsWith('c:') && ev[k].reveals.length);
  return clues.concat(talk);
}
function renderChain() {
  const items = ACC.items = chainItems(), ev = evMap(), sel = ACC.ev || (ACC.ev = []);
  $('#accBody').innerHTML = items.length ? `<p class="muted" style="margin:0">Pick every piece of evidence that proves it: what rules the others out, and what ties this person to the theft.</p><div class="board chain">${items.map((k, i) => { const e = ev[k]; return `<div class="clue pick ${e.kind === 'clue' ? '' : e.kind === 'overheard' ? 'stmt heard' : 'stmt'} ${sel.includes(k) ? 'sel' : ''}" style="--i:${i}" data-k="${k}" tabindex="0" role="checkbox" aria-checked="${sel.includes(k)}"><div class="cid">${i < 9 ? i + 1 + ' · ' : ''}${e.kind === 'clue' ? 'CLUE ' + e.id.slice(1) : e.kind === 'overheard' ? 'OVERHEARD' : 'STATEMENT'}</div><h4>${esc(e.kind === 'clue' ? e.label : evLabel(k))}</h4><p>${esc(e.text)}</p></div>`; }).join('')}</div>` : '<p class="lead">You need evidence before you can accuse anyone.</p>';
  $$('#accBody .clue').forEach(c => c.onclick = () => toggleChain(c.dataset.k));
  $('#accGo').disabled = !sel.length;
  $('#accGo').innerHTML = icon('i-gavel') + 'Accuse ' + esc(CASE.suspects.find(s => s.id === ACC.suspect).name) + (sel.length ? ` with ${sel.length} piece${sel.length > 1 ? 's' : ''} of evidence` : '');
}
function toggleChain(k) {
  const sel = ACC.ev, i = sel.indexOf(k);
  if (i >= 0) sel.splice(i, 1); else sel.push(k);
  const focusK = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k;
  renderChain();
  if (focusK) { const el = $(`#accBody .clue[data-k="${focusK}"]`); if (el) el.focus(); }
  say('narrator', (evMap()[k].kind === 'clue' ? evMap()[k].label : evLabel(k)) + (sel.includes(k) ? ' added.' : ' removed.') + ` ${sel.length} chosen. Press Enter when you are ready.`, { noCaption: true });
}
function sayChainStart(name) {
  const items = chainItems();
  say('narrator', `${name}. Now choose the evidence that proves it, as many pieces as you need. ` + items.slice(0, 9).map((k, i) => `${i + 1}, ${evMap()[k].kind === 'clue' ? evMap()[k].label : evLabel(k)}`).join('. ') + (items.length > 9 ? '. Use the up and down arrows for the rest.' : '.'), { noCaption: true });
}
function chainKey(e) {
  const k = e.key, cards = $$('#accBody .clue'), num = /^[1-9]$/.test(k) ? +k : 0;
  if (num && ACC.items[num - 1]) { toggleChain(ACC.items[num - 1]); return true; }
  if (k === 'ArrowDown' || k === 'ArrowUp') {
    e.preventDefault();
    const i = cards.indexOf(document.activeElement), n = i < 0 ? 0 : Math.max(0, Math.min(cards.length - 1, i + (k === 'ArrowDown' ? 1 : -1)));
    if (cards[n]) { cards[n].focus(); const key = cards[n].dataset.k; say('narrator', `${n + 1} of ${cards.length}. ${evMap()[key].kind === 'clue' ? evMap()[key].label : evLabel(key)}. ${(ACC.ev || []).includes(key) ? 'Chosen.' : 'Not chosen.'} ${evMap()[key].text}`, { noCaption: true }); }
    return true;
  }
  if ((k === ' ' || k === 'Enter') && document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k) { e.preventDefault(); toggleChain(document.activeElement.dataset.k); return true; }
  return false;
}
async function judgeChain() {
  const sol = CASE.solution, s = CASE.suspects.find(x => x.id === ACC.suspect);
  if (S.save.hard && ACC.suspect === sol.culprit) {
    const m = SOCEngine.minimalProof(CASE, ACC.ev, ACC.suspect);
    if (m && ACC.ev.length > m.length + 2) { closeOverlays(); SFX.bad(); banner('Too much noise', 'Pick only the evidence that proves it.'); return say('ajji', `Detective, you have shown me ${ACC.ev.length} things, but only ${m.length} of them prove anything. On a hard case, the proof must be tight. Choose again.`); }
  }
  const v = SOCEngine.verdict(CASE, SOCEngine.factsOf(CASE, ACC.ev), ACC.suspect);
  S.save.stats.chain = (S.save.stats.chain || 0) + 1;
  closeOverlays(); setTension(2); setTimeout(() => setTension(0), 4000);
  SFX.drum(); await sleep(1000);
  if (ACC.suspect === sol.culprit && v.kind === 'strong') {
    SFX.win(); banner('Case solved!', s.name + ' is the thief.', true);
    S.save.stats.end = Date.now(); S.save.solved = true; S.save.stats.proof = ACC.ev.length; persist();
    await sleep(1800);
    runStory('reveal');
  } else if (ACC.suspect === sol.culprit) {
    S.save.stats.wrong++; persist(); SFX.bad(); banner('Not enough proof', 'The case does not hold up yet.');
    await sleep(1400); say('ajji', `${sol.weak} ${v.reason}`);
  } else {
    S.save.stats.wrong++; persist(); SFX.bad(); banner('Objection!', s.name + ' did not do it.');
    await sleep(1400); say('ajji', (v.kind === 'wrong' ? v.reason + ' ' : '') + sol.wrong[ACC.suspect]);
  }
}

function engineHint() {
  if (!hasWorld()) return null;
  const facts = myFacts(), E = SOCEngine.evaluate(CASE, facts, heardClaims()), W = CASE.world;
  const names = E.possible.map(p => SOCEngine.personName(CASE, p));
  if (E.possible.length > 1) return `${names.length} people are still possible: ${names.join(', ')}. Look for proof of where each of them was ${SOCEngine.span(W.crime.slots)}, or for anything that tells you what the thief looks like. Press B to see your case board.`;
  if (E.possible.length === 1) { const p = E.people[E.possible[0]]; if (!p.placed.length && !p.linked.length) return `Only ${names[0]} is left. Now find something that ties them to the theft: something of theirs, or proof they were at the scene.`; }
  return null;
}
function liesUncovered() {
  if (!hasWorld()) return null;
  const E = SOCEngine.evaluate(CASE, myFacts(), heardClaims());
  return Object.values(E.people).filter(p => p.lies.length).length;
}
