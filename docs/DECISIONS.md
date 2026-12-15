# Decisions

Choices made during the investigation upgrade, so they can be reviewed later.

## Phase 1

- **Branch.** Work happens on `investigation-upgrade`. `main` is the version submitted to the hackathon and deployed to Vercel, so it only changes when this branch is merged.
- **15-minute story clock.** The Peacock Necklace uses five slots, 9:15 PM to 10:15 PM. The theft window is 9:30 to 10:00 (the fireworks), at the music room.
- **A slot can hold a path.** `truth` may list several places for one slot (for example the thief going music room → garden → garage within 15 minutes). A fact `at(p, loc, slot)` is true if loc is on the path; `away` is true only if loc is not on it.
- **Testimony counts as proof.** A witness statement reveals facts just like a clue. The validator makes sure every such fact is actually true in the world and that the witness could see the place. So a lie in the story is always a *claim*, never a fact.
- **Ruling someone out.** A suspect is ruled out by an alibi (proven somewhere else in every theft slot) or by a description that does not fit them (for example "small sandal prints" against a man with big feet). A trait the evidence does not mention never rules anyone out.
- **Tying the thief to the crime.** Either a fact places them at the scene in the theft window, or they own an item that is tied to the theft (the bundle wrapping, the phone with the buyer's message, a trace on the window latch).
- **Phase 1 changes nothing on screen.** The accusation still uses the hand-written proof lists. The engine runs alongside and the validator proves the pilot solvable. The proof-chain accusation replaces the old rule in Phase 2.
- **Variants.** A variant may carry a `world` block. Its keys replace the base world's keys, except `facts` and `items`, which merge by id; `null` deletes a fact that is no longer true for that thief.
- **Matcher moved out of `index.html`** into `web/matcher.js`, unchanged, so `tools/test_matcher.mjs` tests the exact code the game runs. The held-out test set is the one used for the README numbers (recovered from the earlier test run).
- **The `/api/ai` probe.** In the web demo the game asks the page's own server for `/api/ai` to find out whether the full version is running. On a static host this returns 404, which shows in the console as a failed request. It is not an outbound request and was already there before the upgrade; it is left as is.
