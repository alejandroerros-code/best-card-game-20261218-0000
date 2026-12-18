# Lanternfall Duels — a card duel of ember, tide, stone and gale

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/alejandroerros-code/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/alejandroerros-code/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

You are a Lantern Keeper. Across the harbour table sits the Gloam Keeper,
and only one set of lanterns stays lit. **Lanternfall Duels** is a complete
browser card game: a 34-card deck of four elements, an AI opponent whose
intent you can read and counter, and two combo rules that make every hand
a decision.

- **▲ Ember** burns the Keeper, **■ Stone** raises your shield,
  **▼ Tide** mends your light, **● Gale** strikes and draws.
- **Resonance:** the second card of the same element in one turn is +2
  stronger — order matters, so save the big Ember for second.
- **Spectrum:** play three different elements in one turn to heal and draw.
- **Six Sigils** (Phoenix Sigil, Moonwell, Mirror Mist, Cinder Crown…)
  bend the rules; **energy** grows from 3 to 6 as rounds pass; shield
  absorbs damage first, then melts at your next turn. From round 13 the
  harbour dark bites both keepers, so a duel always ends. First light to
  reach 0 loses.
- The Keeper's **intent line** is read from its real hand: see Ember
  gathering, raise Stone first. Three difficulties — Apprentice, Keeper,
  Archon — change its light, energy and how often it misplays.
- Cards slide, flip and land with weight; damage floats, portraits shake,
  banners announce Resonance and Spectrum; every element has its own
  synthesised WebAudio voice. Mouse, or keys 1–7 / arrows + Enter, E ends
  the turn, H help, M mute, R new duel. Fully offline, no dependencies.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand-in program (writes `game/`, `screenshots/` and `dossier.json` to
`MAKEFUN_OUTPUT_DIR`, or `/output` in the grader):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/src/` — the game: `config.js` (tuning),
  `cards.js` (the deck), `state.js` (rules), `ai.js` (the Keeper),
  `render.js` (the table), `input.js` (keys), `audio.js` (synth sound),
  `shots.js` (screenshot stages), `main.js` (turn flow).
- `main.ts` — deterministic hand-in; `vendor/makefun-game.ts` is the kit's
  dossier library, unchanged. `screenshots/` holds four real 1280×720
  renders of the game; `shots.json` names the stage behind each.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
