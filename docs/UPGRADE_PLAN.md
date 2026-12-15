# Investigation upgrade plan

Goal: make Sound of the Crime play like an evidence-driven investigation (clues come from a simulated evening; alibis are checked against facts; the accusation needs a proof chain), without losing any accessibility, offline or web-demo behaviour.

Work happens on the `investigation-upgrade` branch. `main` stays as the submitted, deployed version until this branch is merged.

## Data model

Each case may carry a `world` block. Cases without one keep the old hand-written rules.

```
world: {
  slots: ["21:15", "21:30", ...],         ordered 15-minute story-clock slots
  crime: { loc: "music", slots: [...] },  where and when the theft could have happened
  locations: { id: { name, room } },      room = the player-visible room, or null for offscreen places
  adjacent: [[a, b], ...],                who can walk where
  visible:  [[a, b], ...],                who can see where (for witness checks)
  traits: { personId: { feet, shoes, ... } },  extra visible traits; merged over the suspect's look
  truth:  { personId: { slot: loc | [loc, loc] } },  where each person really was (a list = passed through)
  claims: { suspectId: { loc, slots } },  what each suspect says
  facts:  { factId: fact }                every fact that evidence can reveal
}
```

Fact kinds:

| kind | fields | meaning |
|---|---|---|
| `at` | p, loc, slots, by? | p was at loc during slots (by = witness id when it comes from testimony) |
| `away` | p, loc, slots, by? | p was not at loc during slots |
| `owns` | p, item | item belongs to p |
| `item` | item, loc, crime | item was found at loc; crime = tied to the theft |
| `desc` | attrs, loc, slots, crime, by? | someone with these visible traits; crime = it describes the thief |

Evidence reveals facts through `reveals: [factId]` on clues, intents, intent `alt` answers and `present` replies. At runtime the save records which evidence the player has actually seen in `save.ev` (keys `c:C3`, `i:sid:iid`, `a:sid:iid:n`, `p:sid:C3`).

Variants keep the patch format. A variant may add `world`; its top-level keys replace the base case's keys, and `facts` merge by id.

## Engine (`web/engine.js`, shared by browser and Node)

- `patchCase`, `migrateSave`: moved out of `index.html`.
- `reachable(case)`: fixed-point over clues, answers and evidence replies; gives every flag and evidence key a player can reach.
- `factsOf(case, evidenceKeys)`.
- `evaluate(case, facts, heard)`: per suspect: excluded (alibi or description), placed at the scene, linked to a crime item, caught lies.
- `verdict(case, facts, accused)`: strong / weak / wrong, with the plain-language reason and what is missing.
- `validate(case)`: solvability, uniqueness, reachability, truth/claim/visibility consistency, narrated strings.

## Phases

1. **Foundations.** engine.js, matcher.js (matcher moved out of index.html), save version 2 and migration, `world` for The Peacock Necklace and both of its variants, `tools/validate_cases.mjs`, `tools/test_matcher.mjs`. No player-visible change.
2. **Open investigation.** Witnesses, records, time-aware questions with numbered fallbacks, Case Board (list view first), Timeline, proof-chain accusation. Convert the other two cases.
3. **Generator.** Story kits, seeds, generated cases on the Cases screen. Needs the owner's story notes.
4. **Polish.** First-run guide, accessibility audit, stats, README, Vercel check.

## Risks

- `index.html` is large and live. New code goes in new files; index.html only gets thin hooks.
- Old saves: version 2 migration adds missing fields and never drops data.
- `ai.py` keys its bank by suspect id: new witnesses need unique ids too.
- The README's matcher numbers must still hold: `tools/test_matcher.mjs` runs in every phase.
- Time: the hackathon deadline is today. Each phase is committed separately, so the branch is always playable.

## Tests every phase

- `node tools/validate_cases.mjs` (all cases, all culprit variants)
- `node tools/test_matcher.mjs` (106 held-out wordings, 36 off-topic checks, every built-in phrasing)
- `python -m py_compile ai.py server.py users.py`
- Web demo served statically: guest play, no console errors, a full case in the browser
