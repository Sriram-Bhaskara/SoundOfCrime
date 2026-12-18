<div align="center">

<img src="docs/banner.svg" alt="Sound of the Crime: an audio detective mystery you can play with your eyes closed" width="100%">

<br>

**Explore by listening. Question suspects with your own voice. Catch the lie.**

<br>

![Game for Good 2026](https://img.shields.io/badge/Game_for_Good-2026-f97316?style=for-the-badge)
![PS02 AccessQuest](https://img.shields.io/badge/PS02-AccessQuest-e11d48?style=for-the-badge)
![Intel OpenVINO](https://img.shields.io/badge/Intel-OpenVINO_GenAI-0071C5?style=for-the-badge&logo=intel&logoColor=white)

![three.js](https://img.shields.io/badge/three.js-r187-000000?style=flat-square&logo=threedotjs)
![Vanilla JS](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-server-3776AB?style=flat-square&logo=python&logoColor=white)
![Web Audio](https://img.shields.io/badge/Web_Audio-HRTF_3D_sound-8b5cf6?style=flat-square)
![Offline](https://img.shields.io/badge/runs-100%25_offline-22c55e?style=flat-square)
![MIT License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)
![Blind accessible](https://img.shields.io/badge/playable-eyes_closed-ffb347?style=flat-square)

<a href="https://sound-of-the-crime.vercel.app"><img src="https://img.shields.io/badge/▶_Play_the_web_demo-sound--of--the--crime.vercel.app-f97316?style=for-the-badge" alt="Play the web demo"></a>

[Try it in 3 minutes](#-try-it-in-3-minutes) · [Demo video](#-demo-video) · [Why it exists](#-why-this-game-exists) · [How to run](#-how-to-run) · [How to play](#-how-to-play) · [The cases](#-three-cases) · [Screenshots](#-screenshots) · [On-device AI](#-on-device-ai-intel-openvino-genai) · [Accessibility](#-accessibility)

</div>

---

## 🔎 What is it?

Something precious has vanished from the **Rao Haveli** (a *haveli* is a traditional Indian mansion) in Mysuru on a festival night. You are the detective.

You explore four rooms through **3D sound**, collect **eight clues**, interrogate **three suspects out loud**, catch a lie with evidence, and name the thief with proof.

- **Built for blind and low-vision players.** Every screen, choice and clue is narrated. You can finish the whole game with your eyes closed.
- **Also built for players who cannot hear.** Every line is captioned, and every sound shows a visual pulse on the sound radar.
- **Ask anything.** Hold <kbd>Space</kbd> and ask a question in your own words. Whisper and BGE on Intel OpenVINO run on your own PC and pick the right answer.
- **Suspects stay in character.** Ask about their family, food, faith, health, travels, regrets or plans, and they answer as themselves (48 personal topics each, every answer pre-written). Personal questions are matched as carefully as case questions: across three sets of 445 test wordings, every one reaches the right answer for all nine suspects, with the AI and without it.
- **Play in Hindi.** Press <kbd>L</kbd> on the title screen and every menu, story line, answer, caption and narrated sentence is in Hindi. You can type your questions in Hindi too.
- **Recall what you heard.** Search everything you have heard by a word (a name, a place, a thing) and hear any line again in that person's voice, so nobody has to remember every answer.
- **Worth replaying.** Every case has three possible thieves, so there are nine to catch. A casebook tracks who you have caught and 11 badges, Hard mode tightens the rules (still no timers), and mid-case you may overhear a whispered conversation that becomes evidence.

<div align="center">
<img src="docs/screenshots/veena-music.png" alt="The Music Room in The Missing Veena: a 3D haveli room with a grandfather clock, an empty veena stand and a rattling window, with the goal panel and narrator caption" width="90%">
</div>

## ⚡ Try it in 3 minutes

No install: open **https://sound-of-the-crime.vercel.app** in Chrome or Edge, with headphones if you have them.

1. Press <kbd>Enter</kbd> through the title and pick a detective. Choose **Case 3, The Dasara Sword**.
2. Walk with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or click an object. Press <kbd>Enter</kbd> next to it and follow the chime to find a clue.
3. Press <kbd>T</kbd>, pick **Manoj Pillai** and type *where were you at ten*. Then press <kbd>E</kbd> and show him a clue.
4. Press <kbd>N</kbd> then <kbd>L</kbd> for **Recall**, and search *sword*.
5. Press <kbd>B</kbd> for the case board, then <kbd>X</kbd> to accuse with your evidence.
6. Reload the page and press <kbd>L</kbd> on the title screen to play **in Hindi**. Ask Manoj *दस बजे आप कहाँ थे*.

To feel the accessibility, close your eyes for a room: the narrator and 3D sound carry everything. Voice questions need the full offline version below, because they run on OpenVINO on your PC.

**Fixed demo route.** Open **https://sound-of-the-crime.vercel.app/?demo** (or run `start_demo.bat` offline) for a route that plays out the same way every time: the original thief, the designed layout, and every clue hidden on the right of its object. A "Demo route" tag shows at the top. Open `?demo=0` to go back to normal play. In Case 1: find the thread (window), footprints (veena stand), wedding video (stage) and cancelled fireworks (cardboard box), wait in the kitchen for the overheard whispers, find the blanket (garage), catch Vikram's lie by showing him the fireworks note, and accuse him with the wedding video, the blanket and the kitchen whispers.

## 🎬 Demo video

<div align="center">
<a href="docs/demo.mp4"><img src="docs/demo-preview.gif" alt="Gameplay preview: finding a clue in the garden, catching Anita's lie with evidence (Gotcha!), and solving the case as Master Detective" width="100%"></a>
<br>
<b><a href="docs/demo.mp4">▶ Watch the full narrated playthrough (4.5 min, 1080p, with sound)</a></b>
<br>
<sub>The Peacock Necklace, solved from start to finish. Turn the sound on 🔊</sub>
<br><br>
<b><a href="docs/SoundOfTheCrime_Demo_3min.mp4">▶ 4-minute pitch video: the problem, how OpenVINO is used, free walking, the case board, Recall, the whole game in Hindi, and accessibility (1080p)</a></b>
</div>

The playthrough shows the case files, the story, finding clues by listening, questioning Anita, catching her lie with evidence, the accusation, the reveal and the end-screen stats. You hear the narrator read every room, clue and menu, with the game's rain and sound effects underneath. That is how a blind player experiences the game. The video was recorded from the web demo, with the question typed. The narration in it uses Windows' Indian English voices, while the game itself uses the voices built into your browser.

## 💛 Why this game exists

**Most video games are built for the eyes.** Clues are things you see, menus are things you read, and puzzles are things you point at. For a blind player, that usually means the game can't be played at all. Players who are deaf or hard of hearing miss every spoken line and every sound cue.

These players are not a small group. The WHO estimates that [at least **2.2 billion** people have a near or distance vision impairment](https://www.who.int/publications/i/item/9789241516570), and that [over **1.5 billion** people live with some degree of hearing loss](https://www.who.int/publications/i/item/9789240020481).

Sound of the Crime starts from the opposite direction. **It is designed for players with disabilities first, not adapted for them afterwards:**

| Barrier in most games | How this game removes it |
|---|---|
| Clues are visual | Clues are **sounds**. You find them by turning toward them in 3D audio |
| Menus and text must be read | **Everything is narrated**, with numbered choices, so you never need the screen |
| Talking to characters means reading dialogue options | You **ask out loud in your own words**. On-device AI (Intel OpenVINO) understands the question |
| Sound cues are lost on deaf players | **Captions** for every line and a **sound radar** that shows every sound as a visual pulse |
| Timers, reflexes and fail states add stress | **No timers, no game over.** Mistakes get a gentle explanation and you carry on |
| Fine mouse aiming | Play with **just the keyboard, just the mouse, or your voice** |

The aim is a game that blind, deaf and sighted players can all enjoy **in the same way, on equal terms**: a real mystery, not a simplified "accessible version".

## 🗂️ Three cases

Pick a detective, then open a case file. Each case has its own story, three suspects, eight clues, a lie to catch and a culprit. Each also has its own **dressed 3D haveli**. Progress and star ratings are saved separately for each case.

| | Case | Night | Suspects | The haveli looks like |
|:-:|---|---|---|---|
| 1 | 🎻 **The Missing Veena** | A wedding sangeet | Pandit Raghavan · Vikram Rao · Lakshmi | Monsoon rain, lanterns, a maroon wedding car |
| 2 | 🦚 **The Peacock Necklace** | Diwali | Joseph D'Souza · Sundar · Anita Desai | Rangoli, diyas, paper kandils, fairy lights and slow fireworks in the window |
| 3 | ⚔️ **The Dasara Sword** | Ayudha Puja | Prakash Hegde · Babu · Manoj Pillai | A heavy storm, Mysuru-palace bulb outlines, mango-leaf torans, marigolds and brass lamps |

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/cases.png" alt="Case Files screen with three case cards"><br><sub><b>Case Files</b>: choose one of three mysteries</sub></td>
    <td width="50%"><img src="docs/screenshots/talk.png" alt="Interrogating Manoj Pillai, the sound technician"><br><sub><b>Interrogation</b>: speak, type, or pick a numbered question</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/necklace-courtyard.png" alt="Diwali Courtyard with rangoli and lamps"><br><sub><b>The Peacock Necklace</b>: Diwali Courtyard</sub></td>
    <td><img src="docs/screenshots/sword-courtyard.png" alt="Dasara Courtyard lit with palace bulb outlines in the rain"><br><sub><b>The Dasara Sword</b>: Dasara Courtyard</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/necklace-music.png" alt="Music Room dressed for Diwali"><br><sub><b>The Peacock Necklace</b>: Music Room</sub></td>
    <td><img src="docs/screenshots/sword-music.png" alt="Music Room dressed for Ayudha Puja"><br><sub><b>The Dasara Sword</b>: Music Room</sub></td>
  </tr>
</table>

## 🏆 Track and judging criteria

**Track 1: Gaming for Social Impact, PS02 AccessQuest: Gaming Without Barriers.** The goal is an inclusive game that tackles the barriers people with disabilities face, through assistive and intelligent game mechanics.

| Criterion | How Sound of the Crime meets it |
|---|---|
| **Creativity and gameplay innovation** (3) | A detective game played **by ear**. You find clues by turning toward 3D sounds, and you question suspects **out loud** in your own words. Three cases with three possible thieves each (nine mysteries), overheard conversations that become evidence, a casebook with badges and a Hard mode |
| **Real-world relevance and impact** (2) | Most mystery and adventure games are unplayable for blind players. This one can be finished with the eyes closed, and also with the sound off (captions and sound radar). It is set in Mysuru, with Indian festivals and characters, and the whole game can be played in Hindi |
| **Meaningful Intel technology integration** (3) | **OpenVINO™ GenAI** runs Whisper (speech → text) and BGE embeddings (question understanding) **on the device**, with live CPU / GPU / NPU switching and a built-in benchmark. It works offline, and no voice data leaves the PC. Without this AI, voice interrogation for blind players wouldn't work |
| **Technical execution and measurable demonstration** (2) | Live latency in the AI panel, a benchmark saved to `results/`, and stats for each case (clues, voice vs typed questions, hints, wrong accusations, time, stars). Fallbacks mean the game can always be finished |

## 🚀 How to run

> An Intel®-powered Windows PC (Intel® Core™ Ultra recommended), Python 3 and a modern browser. Use headphones for the 3D sound.

```bat
setup.bat      :: first time only: creates .venv, installs OpenVINO GenAI, downloads the two models (~400 MB)
start.bat      :: starts the server on http://127.0.0.1:8770 and opens the game
```

| Option | What it does |
|---|---|
| `start.bat --device GPU` | Run the AI on another OpenVINO device (CPU, GPU, NPU) |
| `start.bat --port 8770` | Choose the port |
| `start.bat --no-browser` | Don't open a browser tab |
| `start.bat --no-ai` | Skip the models. Typed and numbered questions still work |

### 🌐 Web demo (no install)

**Play it now: https://sound-of-the-crime.vercel.app**

The `web/` folder also works on its own as a static website, for example on Vercel. When no game server is found, the game switches to **web demo** mode:

- It skips the login and plays as a guest, and progress is saved in the browser.
- The 3D rooms, 3D sound, narration, captions and all three cases work.
- Questions are typed or picked from the numbered list. Typed questions are matched on their meaning without AI (see Fallbacks below).
- Voice questions and AI question matching need OpenVINO, so they run only in the full version above.

The live demo redeploys automatically from `main` on every push. To host your own copy on Vercel, import this repository, set **Root Directory** to `web`, **Framework Preset** to **Other**, leave the build command empty, and deploy.

## 🎮 How to play

| Where | Keys | What happens |
|---|---|---|
| Room | <kbd>←</kbd> <kbd>→</kbd> | Turn toward a sound. The focused sound gets louder and its name is read out |
| Room | <kbd>Enter</kbd> | Walk up to it. Clues are hidden around it: move <kbd>←</kbd> <kbd>→</kbd>, follow the chime, and press <kbd>Enter</kbd> to search |
| Room | <kbd>M</kbd> <kbd>S</kbd> <kbd>N</kbd> <kbd>B</kbd> <kbd>H</kbd> <kbd>A</kbd> | Rooms · Suspects · Notebook · Case board · Hint · Accuse |
| Walking (default) | <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> / arrows, mouse drag, click, <kbd>Enter</kbd> | Walk around each room, seeing your detective from behind. Click an object (or its label) to walk to it and examine it, or walk up to it and press Enter. The narrator names what you are next to. While walking, <kbd>T</kbd> opens Suspects and <kbd>X</kbd> opens Accuse, because S and A walk |
| Walking view | <kbd>V</kbd> | Switch between seeing your detective (third person) and looking through their eyes (first person). The choice is remembered. Settings has **Simple view** for slow computers: first person only, no character |
| Guided mode | <kbd>G</kbd> | For screen readers: the arrow keys jump between the sounds in the room and Enter steps up to one. <kbd>G</kbd> again to walk |
| Overheard | <kbd>O</kbd> | After a few clues, you may overhear two people whispering behind a door. What you hear becomes evidence on your case board. <kbd>O</kbd> plays it again |
| Recall | <kbd>L</kbd> | Everything you have heard, kept in order: clues, every answer, what suspects said when shown evidence, and overheard whispers. Type a word (a name, a place, a thing) and press Enter; the narrator reads how many lines match and who said them. Press a number to hear a line again in that person's voice, or <kbd>S</kbd> to search again. Hindi words work too, in any form (*बगीचा* finds *बगीचे*). In the full version you can also hold <kbd>Space</kbd> and say the word. Words with the same meaning match, so *mobile* finds what Vikram said about his phone. It is also a tab in the notebook, and <kbd>L</kbd> inside the notebook jumps to it |
| Casebook | <kbd>C</kbd> on the case screen | Each case has 3 possible thieves, so there are 9 to catch. The casebook shows who you have caught, your stars, and 11 badges (No help needed, Lie catcher, Sharp ears, Eavesdropper, Hard-boiled, Grand master and more). A replay prefers a thief you have not caught yet |
| Hard mode | <kbd>D</kbd> on the case screen | Opens after your first solved case. The chime says only near or far (no left or right), each hint costs a star, and an accusation padded with extra evidence is turned down. Still no timers and no game over |
| Case board | <kbd>1</kbd>–<kbd>4</kbd> | People (who is ruled out, who lied), Facts, Timeline, Notes. Read aloud as a list |
| Interrogation | hold <kbd>Space</kbd> | Ask any question out loud (Whisper on OpenVINO) |
| Interrogation | type, or <kbd>1</kbd>–<kbd>8</kbd> | Type a question, or pick a listed one |
| Interrogation | <kbd>E</kbd> then a number | Show a clue to the suspect |
| Case Files | <kbd>1</kbd>–<kbd>3</kbd>, <kbd>Enter</kbd> | Pick a case and open it |
| Language | <kbd>L</kbd> on the title screen, or Settings → Language | Play in Hindi (हिन्दी) or English. In Hindi, every menu, story line, answer, caption and narrated sentence is in Hindi and read by the computer's Hindi voice. Questions can be typed in Hindi (*दस बजे आप कहाँ थे*) or English; Hindi ones are matched against the Hindi wording of each question, on the web demo too. In the full version, Hindi questions spoken out loud are translated to English by Whisper on the PC before matching (not yet tested with many speakers) |

The narrator reads every room, menu and choice aloud with its number, so a blind player never needs the screen.

### 🎭 Face to face

When you question someone, your detective and the suspect or witness sit face to face, and both faces react: eyebrows, eyelids, where they look, the mouth, and small touches such as a sweat drop or a tight jaw. Suspects can look calm, amused, nervous, defensive, angry, hurt, shocked, smug or thoughtful. Your detective listens, thinks, looks suspicious, pleased, sympathetic or surprised.

Faces are atmosphere, not evidence. The mood comes from the *kind* of question (an alibi question, evidence shown, small talk, a deflection), never from who the thief is, so every suspect looks equally nervous when asked where they were. `node tools/test_moods.mjs` checks this for all nine versions of the cases.

**Your detective in the room.** While walking you see Kavya, Arjun or Iqbal, built from simple 3D shapes in code with their own colours: Kavya's ponytail and notebook, Arjun's hat and satchel, Iqbal's beard and cane. They walk, turn, crouch to search, tilt their head toward the chime and pause when they reach something. When you examine or search, the view pushes in and the detective fades so nothing hides the object. The camera stays inside walls and never sits behind a prop. Calm motion keeps only a minimal walk.

**Describe expressions** (Settings) says the face out loud and in the captions before the line, for example "Vikram Rao looks nervous." It is on automatically in guided mode and can be set to always on or off.

### 🧩 The case board and proof (all three cases)

Every clue and every answer adds facts to your **case board**: where people were, what the thief looks like, and whose things were found where. The board works out who is ruled out and why, flags alibis that the facts break, and shows a **timeline** of where each person was, with the gaps. It is a list that the narrator reads aloud, with a table for sighted players.

Witnesses describe, they don't name: Savitri the cook saw someone cross the garden at 9:45 PM, and you match her description to a suspect.

To accuse, you pick the suspect and then **all the evidence that proves it**: clues and statements. The case holds up only if your evidence rules out everyone else *and* ties the thief to the theft. If it doesn't, Ajji tells you what is missing, and you carry on.

### 🔁 Replay

- **A different thief every replay.** Each case has three complete mysteries, one for each suspect as the thief. The clues, the lies, the evidence reactions, the hints and the ending are all rewritten for each one. Your first playthrough uses the original thief. Every replay picks a different thief from your last game, so you can't solve it from memory. The variants live in `web/variants_<case>.json` as changes on top of each case file.
- **The clues move.** Your first playthrough of a case uses the designed layout. Every replay of a solved case shuffles where each sound sits (left, straight ahead or right) in all four rooms. The 3D props, the 3D sound and the narration all follow the new layout, so you have to listen again instead of replaying from memory.
- **Catch all nine.** The casebook (<kbd>C</kbd>) shows every thief as a silhouette until you catch them, plus 11 badges for how you played: no hints, no wrong accusations, every lie caught, every clue with few empty searches, three voice questions, Hard mode and more. A replay prefers a thief you have not caught yet.
- **Hard mode** (<kbd>D</kbd>, after your first solved case). The search chime tells you near or far but not left or right, each hint costs a star, and an accusation padded with extra evidence is turned down: show only what proves it. Hard stars are kept separately. There are still no timers and no game over.
- **Overheard conversations.** After a few clues, two people may talk behind a door or a curtain without knowing you are there. Each of the nine versions has its own scene, and what you hear becomes evidence on your board (and a new way to prove the case). Press <kbd>O</kbd> to hear it again.
- **Earn all three stars.** At the end you get a rank (Rookie, Sharp or Master Detective). The game tells you exactly what earns the next star: no wrong accusations, 3 hints or fewer, and at least 6 of 8 clues. There are no timers. Your best rank for each case is shown on the case list.

## 🧠 On-device AI (Intel® OpenVINO™ GenAI)

```mermaid
flowchart LR
    A([🎙️ Player's voice]) --> B[Whisper base<br/><i>speech → text</i>]
    T([⌨️ Typed question]) --> C
    B --> C[BGE base embeddings<br/><i>text → closest question</i>]
    C -->|confident| D[✅ Pre-written answer<br/>in character]
    C -->|off-topic| E[🙅 Polite refusal +<br/>“Did you mean…”]
    D --> F([🔊 Narrated + captioned])
    E --> F
```

- **Speech recognition:** `OpenVINO/whisper-base-fp16-ov` through `openvino_genai.WhisperPipeline`.
- **Question understanding:** `OpenVINO/bge-base-en-v1.5-fp16-ov` through `openvino_genai.TextEmbeddingPipeline`. The player can word a question any way. Cosine similarity matches it to the closest question in that suspect's list, and a confidence threshold decides whether to answer.
- **Why the answers are pre-written:** the AI only decides *which* answer fits. A suspect can never invent a clue or contradict the mystery, so every case stays fair and the demo never breaks.
- **Fallbacks:** if the models are missing or still loading, typed questions use a built-in matcher (Hindi typed questions always use a Hindi version of it, matched against the translated question list). It groups words with the same meaning (for example *mobile* and *texting* both mean *phone*), gives rare words more weight, and favours case questions over small talk. It also expands contractions and chat-speak ("how old r u"), ignores polite padding ("if you don't mind me asking"), tolerates small typos and reads common phrases by meaning ("see you" is goodbye, "what should I call you" asks a name). In our tests (`node tools/test_matcher.mjs`) it matched 118 of 118 reworded questions, gave no answer to 40 off-topic ones, and still matched all 466 built-in phrasings. `node tools/test_personal.mjs` and `tools/test_personal_ai.py` check personal questions on both matchers. Every question is also a numbered button. The game can always be finished.
- **AI panel** (top right): device picker, model names, live latency of the last transcription and match, and a benchmark across every OpenVINO device. Results are saved to `results/`.

### Intel CPU, GPU and NPU

The AI panel lists every OpenVINO device on the PC: on an Intel® Core™ Ultra PC that is the **CPU**, the **Intel Arc / integrated GPU** and the **NPU**. You can switch devices live, and **Run benchmark** times Whisper and question matching on each one and saves the results to `results/`.

Question matching on reworded questions:

| Player says | Matched to | Score |
|---|---|:-:|
| "do you have any gambling problems" | *money* | 0.83 |
| "what colour is your shirt" | *clothes* | 0.83 |
| "who is the prime minister" | refused | 0.51 |

## ♿ Accessibility

| For | What the game does |
|---|---|
| 🦯 **Blind and low-vision players** | Narration of every screen · 3D HRTF positional sound · sound names read out on focus · numbered choices everywhere · **every movement is spoken**: walking, stepping, turning, stopping, bumping into a wall or furniture, reaching and leaving an object · after each stop the narrator says what is ahead and how many steps away · press **I** any time to hear where you are and where every object is |
| 🧏 **Deaf and hard-of-hearing players** | Captions for every line, including short narrator lines and every movement (shown in a caption strip on every screen) · each sound effect comes with a text banner · sound radar with pulse rings for every sound · large, high-contrast text |
| 🧩 **Cognitive comfort** | No timers and no game over · a wrong accusation gets a gentle explanation and you carry on · hints that know what you have already found |
| 🎛️ **Settings** | Narrator voice · captions · describe my movement (on by default) · speech speed · text size up to 130% · calm motion (turns off all animation and also follows the Windows "reduce motion" setting) · describe expressions (says how a face looks, on by default in guided mode) |
| 🗣️ **Hindi** | The whole game in Hindi: menus, story, every answer, captions and narration, using the Hindi voice built into Windows. If no Hindi voice is installed, the narrator speaks English while the captions stay in Hindi |
| ⌨️ **Input** | Keyboard only, mouse only, or voice · visible focus rings |

## 📊 Measurable results

The end screen and the saved stats record, for each case:

- clues found (out of 8)
- questions asked by voice, typed or picked from the list
- hints used
- wrong accusations
- case time
- a 1–3 star rank (and Hard-mode stars kept separately)
- lines replayed from Recall and empty searches

Across cases, the casebook records which of the nine thieves you have caught and which of the 11 badges you have earned.

## 🏗️ How it fits together

```mermaid
flowchart TB
    subgraph Browser["🌐 Browser (web/)"]
        UI[index.html<br/>UI · narration · Web Audio 3D sound · portraits]
        S3D[scene3d.js<br/>three.js haveli rooms<br/>themed for each case]
        CASES[(cases.json<br/>case.json · case_necklace.json · case_sword.json)]
        UI --> S3D
        CASES --> UI
    end
    subgraph Server["🐍 Local Python server (server.py)"]
        API[/api/stt · /api/match · /api/ai<br/>/api/device · /api/benchmark/]
        AI[ai.py<br/>OpenVINO GenAI engine]
        USERS[users.py<br/>local accounts]
    end
    UI <-->|HTTP on 127.0.0.1| API
    API --> AI
    API --> USERS
    CASES --> AI
```

## 📁 Project structure

```text
SoundOfCrime/
├── server.py              Local web server, accounts and AI endpoints
├── ai.py                  OpenVINO GenAI engine: Whisper + embeddings, device switching, benchmark
├── users.py               Local accounts (PBKDF2-SHA256 password hashes) in data/users.json
├── download_models.py     Downloads the two pre-converted OpenVINO models from Hugging Face
├── setup.bat / start.bat  One-click setup and launch
├── requirements.txt
├── docs/                  README banner, screenshots, demo videos and design notes (DECISIONS.md)
└── web/
    ├── index.html         The whole game: UI, procedural 3D audio, narration, portraits
    ├── engine.js          Evidence engine: facts, alibis, descriptions, caught lies, proof verdicts
    ├── matcher.js         Built-in question matcher (used when the AI is not loaded)
    ├── i18n.js            Hindi mode: translates every line the game shows or speaks, at the moment it appears
    ├── i18n/              Hindi text: hi_ui.js (menus and narration patterns) and one file per case
    ├── moods.js           Picks a face for each line from the kind of question, never from who the thief is
    ├── scene3d.js         Real-time 3D haveli rooms with per-case festival dressing
    ├── cases.json         The list of case files, in order
    ├── case.json          Case 1: rooms, sounds, clues, suspects, answers, 37 small-talk topics, solution
    ├── case_necklace.json Case 2 (same format; reuses case 1's detectives and small talk)
    ├── case_sword.json    Case 3
    ├── variants_*.json    The other two thieves of each case, as changes on top of the case file
    ├── board.js           Case board, timeline and the accusation screen
    ├── assets/props/      41 scanned 3D models (Poly Haven, CC0), compressed to 16 MB of GLB files
    ├── assets/tex/        12 PBR material sets for floors, walls, wood and stone (Poly Haven, CC0)
    ├── assets/hero/       Optional rigged detective (Mixamo FBX or GLB) listed in manifest.json
    └── vendor/three/      three.js r187 (MIT licence) with GLTFLoader and FBXLoader, so the game runs fully offline
tools/
├── validate_cases.mjs     Proves every case and every possible thief can be solved
├── test_matcher.mjs       Question-matcher test: held-out wordings, off-topic and built-in phrasings
├── test_personal.mjs      Personal-question test for the built-in matcher (three question sets, case questions, off-topic)
├── test_personal_ai.py    The same test for the OpenVINO matcher (run with the .venv Python)
├── personal_questions.json The wordings both personal-question tests use
├── test_moods.mjs         Fairness test: the thief's face never differs from an innocent person's for the same kind of question
├── spell.mjs              Applies the matcher's typo and chat-speak fixes (used by the AI test)
├── i18n_check.mjs         Checks every line of case text has a Hindi translation
└── i18n_merge.py          Merges a numbered list of new Hindi lines into a web/i18n file
```

Every sound is generated live with the Web Audio API, so the game has **no audio files**. The rooms use photoscanned furniture and PBR materials (wood, plaster, sandstone, terracotta, grass) from Poly Haven, all bundled in `web/assets/`, so they also load offline. Clue objects and characters are built in code. Narration uses the voices built into Windows, through the browser.

### The evidence engine

A case can describe its evening as a small world: a 15-minute story clock, the places in the haveli, where every person really was, and where each suspect *says* they were. Every clue, answer and reaction to evidence reveals facts about that world (Joseph's photos place him on the stage; small sandal prints rule out a man with big feet). The engine in `web/engine.js` works out from those facts who is ruled out, who is tied to the theft, and whose alibi is a lie. All three cases are built this way, for all three possible thieves in each: nine versions, each with at least three different ways to prove it.

Check every case with Node (no install needed):

```bash
node tools/validate_cases.mjs   # every case and every possible thief is solvable, with exactly one answer
node tools/test_matcher.mjs     # 118/118 held-out wordings, 40/40 off-topic, 466/466 built-in phrasings
node tools/test_moods.mjs       # faces never give the thief away
node tools/test_personal.mjs    # personal questions reach the right pre-written answer
.venv\Scripts\python tools\test_personal_ai.py   # the same, with the OpenVINO matcher
node tools/i18n_check.mjs       # every line of case text has Hindi (1288/1288)
```

### Adding a new case

1. Copy `web/case_necklace.json` and edit the story, clues, suspects and solution.
2. Add the file name to `web/cases.json`.
3. Keep suspect ids unique across all cases.
4. Run `node tools/validate_cases.mjs`.

The game, the hint system and the AI question bank pick the new case up automatically.

## 🔒 Privacy

- Speech is processed in memory on this PC. It is never recorded, saved or sent anywhere.
- Accounts and progress stay in `data/` on this PC.
- The game makes no network calls outside `127.0.0.1`.

## 📜 License

[MIT](LICENSE) © 2026 Sriram Bhaskara. three.js in `web/vendor/three/` keeps its own MIT licence.

**Art credits:** the 3D models in `web/assets/props/` and the textures in `web/assets/tex/` come from [Poly Haven](https://polyhaven.com) and are [CC0](https://polyhaven.com/license) (public domain). They were resized to 512 px textures and compressed with gltf-transform.

---

<div align="center">
<sub>Made for <b>Game for Good 2026</b> (CMRIT AI&amp;DS × Intel), problem statement <b>PS02 AccessQuest</b>.</sub>
</div>
