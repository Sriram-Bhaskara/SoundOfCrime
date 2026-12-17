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

## Phase 2 (first part)

- **Scope for the deadline.** The case board, the timeline, the proof-chain accusation and engine hints come first, for The Peacock Necklace. Witnesses, records, time-aware questions and converting the other two cases are next.
- **Board is a list first.** The People tab is the default: one entry per suspect with plain sentences ("Ruled out: proven to be at the courtyard during the theft."). The timeline is a real table with headers, and its gaps are also given as sentences. Every tab is read aloud when opened; keys 1 to 4 switch tabs and R repeats.
- **A claim counts once it is heard.** A lie is flagged on the board only after the player has asked that suspect where they were.
- **Accusation.** For cases with a world model the player picks any number of clues and statements. Strong (others ruled out, thief tied to the theft) solves the case. The thief with weak evidence gets "not enough proof" plus the engine's reason. An innocent suspect gets the case's own explanation, plus the engine's reason when the evidence directly clears them. Both count as a wrong accusation, as before.
- **Stars are unchanged.** The new end-screen stat "Lies uncovered" is shown but does not change the star rules, so old and new cases are scored the same way.
- **Player-made links between facts** (spec 5.5) are not built yet; free notes are. The auto-detected contradictions are shown under "Things that don't add up".

## Phase 2 (second part)

- **Witnesses** live in a case's `witnesses` list, with the same shape as suspects (questions, evidence replies, small talk, portrait). They appear after the suspects in "Question someone" and in the notebook, but never in the accusation. `ai.py` adds them to the question bank. Person ids stay unique across cases (the validator checks suspects and witnesses together).
- **Savitri, the cook**, is the necklace witness. She watched the garden from the kitchen back door at 9:45 PM and describes, never names, whoever she saw. Her description is written for each of the three possible thieves, and the validator checks that she could see the garden and that the description fits the real thief.
- **Two routes or more.** The validator now looks for different ways to prove each case (it removes one piece of a proof and searches again). A case with a world model must have at least two. Each version of the necklace case has three.
- **Matcher test set grew** with 7 wordings for Savitri, so the held-out total is now 118, with 40 off-topic checks. Her "Who was it?" question was renamed "Did you see their face?" because "who was it" reduces to the same words as the small-talk "who are you".
- **Time-aware questions** (spec 5.4) are not built: every suspect's "where were you" answer already covers the whole theft window, and Savitri answers "what time was that". A free time parser is left for later.
- **Records** (spec 5.3) are not a separate kind yet: the fireworks photos and the lost phone already work as records through the same clue and fact system.

## The Missing Veena on the world model

- **Story clock.** Four slots, 9:45 PM to 10:30 PM. The theft happens at the music room at 10:15 PM, just after the rain starts. The terrace and the back gate are places on the clock but not rooms you can walk into.
- **No new characters.** The other two people in the house already act as witnesses: Pandit Raghavan can see the terrace and the kitchen corridor from the stage, and Lakshmi sees the thief near the music room window from the garden once she has admitted where she went.
- **Small text changes only.** Raghavan's fireworks answer in the base case now ends with "the terrace was dark and empty by quarter past ten", so Vikram's terrace alibi can be broken by testimony as well as by the cancelled fireworks. In the Raghavan version he is not on the stage, so that sentence and its fact are removed.
- **A suspect's own alibi is never proof.** An early draft let Vikram's "I was at the card table" clear him in the Lakshmi version. It was removed; he is cleared there by the bare footprints instead. An admission against a suspect's own interest (Lakshmi saying she went out, Vikram saying he was on the phone on the terrace) still counts.
- **New shoe words** in the engine: "goes barefoot" and "wears leather shoes".
- Each version of the case has three ways to prove it. The Dasara Sword is still on the older rules.

## Free walking

- **Optional, not the default.** Guided mode (pick a place with the arrows, Enter to step up to it) stays the default because it works with a screen reader and needs no aiming. Free walking is a toggle (F or the "Walk freely" button) for players who want to roam.
- **No new barriers in walking mode.** Movement is keyboard-first (W A S D or arrows; arrows turn), mouse drag only adds looking up and down, there is no speed or timer, and walls and props stop you. Whatever you are next to is named aloud, and Enter examines it, so the clue search works the same way. Soft footsteps play as you move; calm mode turns off head bob.
- In walking mode W A S D move you, so Suspects and Accuse are reached through their buttons (Tab) instead of S and A.

## Walking by default

- Free walking is now the default and the button is gone. Click an object or its label and the detective walks to it and examines it. G switches to guided mode (arrow keys jump between sounds, made for screen readers) and back; the tour explains both. Without WebGL the game stays in guided mode.

## The Dasara Sword on the world model

- Same clock as Veena (9:45 PM to 10:30 PM, theft at 10:15 PM in the music room). The sound desk is its own place on the clock, inside the courtyard, so Manoj's "I never left the desk" can be broken by the event manager's note and by Prakash's dead microphone.
- Prakash (from the stage) and Babu (from the garden, once he admits the sugarcane) are the witnesses; no new characters or dialogue were added.
- All three cases and all nine culprit versions now use the evidence engine, the case board and the proof-chain accusation.
- Case files are fetched with `cache: 'no-cache'` and the scripts carry a version, so a browser never mixes an old case file with new code.

## Replay: casebook, badges, hard mode, overheard scenes
One case took about five minutes, and the only thing that changed on replay was the thief. Three additions give reasons to come back without adding timers or a way to lose:
- **Casebook and badges.** The game remembers which of the 9 thieves (3 per case) you have caught and awards 11 badges for how you played. A replay now prefers a thief you have not caught yet. Older saves fill the casebook from the thief of each case already solved.
- **Hard mode.** It opens after the first solved case. The search chime drops its left and right cue, each hint costs a star, and an accusation needs a tight proof: no more than two pieces beyond the smallest set that proves it. A padded accusation is turned down but does not count as a wrong guess.
- **Overheard scenes.** Each of the 9 case versions has one whispered conversation. It plays in one room once three clues are found, and it is spoken and captioned like every other line. It becomes evidence (`o:` keys in the engine) and reveals one fact that is already true in that version's world, so the validator checks it like any clue. A scene counts only after it has been heard to the end. If a menu interrupts it, it plays again later.
- Start now waits for the case files to load. Before this, a returning player who pressed Start very quickly could hit an error.

## Faces and expressions

- **Moods are drawn in the portrait, not as new pictures.** Each portrait has eyebrows, eyelids, irises, a head group and a set of mouth lines and small extras (sweat drop, furrowed brow, worry lines, tight jaw, flush, a glint). A `data-mood` attribute on the wrapper sets a few CSS variables and shows the matching mouth, so switching costs nothing and transitions are 0.18 to 0.22 seconds. Calm motion and "reduce motion" remove every transition and idle movement, but the faces still change.
- **Fairness first.** `web/moods.js` picks the mood from the kind of line only: greeting, alibi question, pressing question (money, clothes, car, phone and so on), a question about someone else, what they saw, the stolen object, an answer that changes after you learn something, evidence shown (with a specific reaction, a plain reply, or no reply), small-talk topic, and deflection. It never reads the culprit or the solution, and `tools/test_moods.mjs` fails if it does or if the thief's mood differs from an innocent person's for any kind of question in any of the nine versions. The test was checked by planting an "angry" alibi on the thief, which it caught.
- **Reactions follow what the game already announces.** A "Gotcha" (a lie caught with evidence) makes the suspect angry, then defensive, and your detective pleased. A contradiction makes them nervous and your detective suspicious. Both only happen after the banner and narration have already said so, so the face adds no new information.
- **Authored moods are optional.** An intent, an `alt` answer or an object `present` reply can carry `"mood"`. String lines use `greetingMood`, `presentMood`, `personalMood` (topic to mood) and `deflectMood` (by position). None are used yet; the fairness test checks any that are added.
- **Describe expressions** is a three-way setting: Auto (on in guided mode), always on, and off. The words come from one fixed table ("looks nervous", "looks thoughtful"), are spoken before the line in the narrator's voice, and appear in the caption bubble. Your own detective's face is not described.
- **Face to face.** The talk screen shows your detective (mirrored, in their accent colour) and the other person side by side. Both use `data-who`, so whoever is speaking moves their mouth. The question panel, evidence tray and all keys are unchanged.

## Third-person detective

- **Built in code.** `buildHero` in `web/scene3d.js` makes the detective from capsules, spheres, cylinders, boxes and tori: about 30 meshes, with geometry cached and shared between detectives and one set of materials per detective, made once. Colours come from the detective's portrait look (skin, hair, coat, shirt, accent). Silhouettes come from the look too: a ponytail and notebook, a hat with an accent band and a satchel, or a bald head, white beard, stoop and cane for an older detective. Nothing is copied from another game or film.
- **Animation is code.** A walk cycle tied to `walk.moving`, smooth turning toward the walking direction, idle breathing, a crouch and lean while searching, a head tilt toward the chime, a small nod and a 0.35 second pause on arriving at an object. Calm motion keeps a small leg swing and drops the bob, breathing, tilt, nod and pause.
- **Position, not camera.** The walker's position was already the detective's position, so `onWalkNear`, `onWalkArrive`, click-to-walk, searching and narration are untouched. Only the camera moved behind and above.
- **Camera.** A smoothed chase camera three metres behind. Its arm is shortened by the room's walls, ceiling and any prop taller than the line of sight, then lifted slightly and aimed closer, so it never goes through a wall or sits behind a prop. Examining and searching push the view in to just behind the detective's head and look at the object, and the detective fades out as the camera gets close, so the object is never hidden. An over-the-shoulder push was tried and rejected because the detective's body covered the veena stand.
- **Torch.** In third person the torch is carried at the detective's chest instead of the camera, so the character is not washed out. Materials have a faint self-glow so the detective stays readable in dark rooms.
- **Start position.** In third person the detective starts 0.6 m further into the room than the first-person start, because the old start was against the front wall with no room for the camera. When walking switches on, the position is also kept inside the room (the first-person view used to inherit the entry camera position just outside the wall, which was harmless there).
- **Shadow and cost.** The character casts no real shadow; a soft blob under the feet is its one shadow. The hero and camera code make no allocations per frame. On a laptop with AMD integrated graphics, frame time was the same with and without the character (about 21 to 22 ms in the test browser). The Intel demo PC still needs checking.
- **Choosing the view.** V switches third and first person and is saved in settings (`view`). Third person is the new default for walking; guided mode is unchanged. **Simple view** (`simple`) forces first person with no character. If walking runs below about 22 frames a second for several seconds in third person, the game suggests Simple view once, by toast and the screen-reader live region.

## Personal questions

- **Still pre-written.** Eleven topics were added (faith, health, travel, books, habits, happiness, regrets, plans, what they think of the detective, what makes them angry, and their day), so there are 48, each answered by all nine suspects in their own voice. Answers stay away from case facts and are the same in every version, so they never point at the thief. Each new topic has a fixed mood in `web/moods.js`, and the fairness test covers them.
- **Measured, not guessed.** `tools/personal_questions.json` holds three sets of wordings written at different times. The first was used for tuning. The second was written after the first was tuned and scored 96% (AI) and 86% (built-in matcher) on first contact. The third was written after the second was tuned and scored 96% and 73% on first contact, which showed the built-in matcher was learning sentences rather than words. Fixes after that went into vocabulary and phrase meaning, not single sentences. All three sets now pass fully on both matchers, along with 25 case questions asked next to the personal topics.
- **Built-in matcher changes.** Scores mix the old bag-of-words score with the best single phrasing, so a question is compared with whole sentences as well as words. Contractions and chat-speak are expanded, polite padding is dropped, small typos are corrected against the bank's own words, and a few phrases are read by meaning first ("see you", "what should I call you", "how are you holding up", "did it", "do you trust me"). A phrasing that two topics share is never an exact match. When a case question and a personal topic tie, the case question wins, because it was written for that suspect (Sundar's "is there anything you are hiding" gets his answer about the garage).
- **Trade-off.** More topics means some nonsense questions now get a personal answer ("play some music for me" gets the suspect's taste in music). The built-in matcher leaves 146 of 270 off-topic questions unanswered and the AI 234 of 270. Raising the threshold would cut those but make suspects dodge real personal questions, which matters more.

## Recall

- **Why.** We looked at how other listening and detective games treat what the player has already heard. Searching interview transcripts by keyword (as in *Her Story*) and replaying conversations as often as you like with no penalty (as in *Unheard*) both suit a game played by ear, and our notebook could not do either: the testimony tab was a visual list that was never read aloud, and only the latest overheard scene could be replayed. Recall borrows the two ideas, not any content. A fill-in-the-blanks deduction screen (as in *The Case of the Golden Idol*) was considered and left out, because the case board and the proof-chain accusation already do that job.
- **Built from the save.** Recall rebuilds its lines from the evidence log the game already keeps (`c:` clues, `i:` and `a:` answers, `p:` evidence replies, `o:` overheard scenes), so old saves get a full Recall straight away and nothing new is stored except a count of replays.
- **Search.** It uses the question matcher's word groups and stemming, so a search for *mobile* finds a line about a phone. Lines that contain every search word come first; if none do, lines that contain some of them are listed, best first. Nothing is limited or hidden, since this is a memory aid, not a puzzle.
- **By ear.** The narrator says how many lines match and who said each one (up to nine, numbered). A number replays the line in the speaker's own voice; S searches again. Personal small talk is not kept, because it is not evidence.

## Checks and quick fixes

- **Checked by hand.** A keyboard-only playthrough with narration, and saves from two older versions of the game: both load with their clues, questions and Recall intact.
- **Narrated tutorial and testimony.** The "How to play" cards and the Testimony tab were visual only. Both are now read aloud: each card with its number, and each person with how many answers they gave and how many do not add up.
- **Typo-proof questions.** Chat-speak ("wat", "hw old r u", "thx") and small typos are fixed before either matcher sees the question, so the AI gets the corrected text too. A word is only corrected if it is unknown and the fix is a single dropped, added or swapped letter. A test set of 16 misspelt questions passes on both matchers.
- **Personal topics in "Did you mean…?".** Suggestions now include personal topics, not only case questions.
- **Savitri's small talk.** The cook in case 2 answered 5 of the 48 personal topics. She now answers all 48, in character, and never about the case.
- **Questions about someone else stay on the case.** "What was the person wearing" used to pick a personal topic. Personal topics now score lower when the question is about a third person and not about "you". This also lowered off-topic answers on the built-in matcher from 146 to 137 of 270.
- **Recall by voice.** In the full version, hold Space in Recall and say a word to search.

## Hindi

- **Translate at the moment of output.** The case files, the evidence engine, the matcher and the saves all stay in English. `web/i18n.js` translates each string just as it is shown, spoken or captioned: a dictionary of whole lines first, then one sentence at a time, then patterns for sentences the game builds ("Vikram Rao was not at the terrace at 10:15 PM." becomes "विक्रम राव रात 10:15 बजे छत पर नहीं थे।"). Because nothing upstream changes, the proof logic and the nine solvable versions are untouched, and old saves load in either language.
- **Complete, and checked.** `tools/i18n_check.mjs` finds every line of case text and fails if any lacks Hindi (1288 of 1288 today). A scripted playthrough of all three cases in Hindi (every room, search, question, evidence, overheard scene, board tab, accusation and ending) collects any line that was shown or spoken in English. The last run left only a typed test word, a URL and model names.
- **Voice.** The narrator and suspects use the Hindi voice built into Windows when there is one. Without one, the speech stays English so it is never garbled, while captions and screens stay Hindi. Spoken questions in Hindi mode go to Whisper with its translate task, so they arrive as English and use the same matcher and the same pre-written answers. The AI still never writes an answer.
- **Grammar.** Hindi changes a noun's ending before में, पर and के ("बगीचा" becomes "बगीचे में"), so composed sentences pass through a short list of fixes. Verbs that describe the thief use forms that read naturally for a man or a woman ("पहने है").
- **Not yet reviewed by a native speaker.** The translation was written for this game in simple spoken Hindi. It should be reviewed by a native speaker before it is promoted as finished.
- **Typing stays English.** Typed questions are matched in English. Matching typed Hindi would need a second set of phrasings for every question, so it was left out.

## Scanned props and PBR materials

The judges' review said the graphics could be better. The rooms now use 41 photoscanned models from Poly Haven (CC0): a day bed, a chandelier, a cabinet with books, a mirror, brass pots and vases, a tea set, a wooden elephant, kitchen produce, potted plants, benches, planters and hedges. Floors and walls use 12 PBR material sets (colour, normal, and AO/roughness/metal maps), such as worn wood, red plaster, sandstone blocks and terracotta tiles.

- **Size:** each model was compressed with gltf-transform (quantized meshes, WebP textures at 512 px), so all 41 models total 16 MB and the textures total 3.8 MB. GLTFLoader reads both formats without a decoder, so nothing extra is downloaded.
- **Offline:** every file is in `web/assets/`. The server serves them with the right content types. No CDN is used.
- **No hitch:** textures are created empty and filled in when the image loads, so a material's shader never has to recompile. Models are loaded once and cloned, so a room built again shares the same geometry.
- **Gameplay unchanged:** clue objects keep their code-built shapes and animations (the clock's pendulum and hands, for example). The new furniture sits away from the clue spots, and each large piece has a collider so the detective walks around it.
- **Rigged detective (optional):** `web/assets/hero/manifest.json` can name a Mixamo character with idle, walk and kneel clips, per detective id or `*` for all. The walk clip is pinned in place and blended with idle and kneel from the same movement and search values the built-in figure uses. If the manifest is empty or a file is missing, the built-in figure is used.

## Every movement is spoken and shown

Free walking used to give only a footstep sound. Now the 3D scene reports each change in movement (walking, stepping, turning, from the keys or the mouse), each stop, and each bump into a wall, a clue object or furniture. The game turns these into one short line that is spoken and shown in a caption strip. When the player stops, the line also says what is ahead and how many steps away, so a blind player always knows where they are. **I** reads the room, the direction the player faces and where every object is.

- Movement lines never cut off story or dialogue. They are only spoken when the narrator is quiet, but they are always shown as text and sent to the screen reader. A bump always plays a soft thud.
- Narrator lines that used to be voice-only (such as "Walking to the clock" or a settings change) now also appear in the caption strip, on every screen.
- "Describe my movement" in Settings turns the movement lines off for players who find them too much. The bump sound stays.
- All new lines are translated into Hindi.

