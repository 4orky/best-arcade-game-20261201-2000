# SCRAPSTAR — a salvage arcade game

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/4orky/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/4orky/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

Built for the [Make the best arcade game](https://make.fun/c/best-arcade-game-20261201-2000) bounty on make.fun.

## The game

You fly a lone salvage skiff through a debris field. Rogue drones and
tumbling asteroids drift in from the right; your cannons turn them into
glowing scrap, and every hex of scrap you catch pays 25 points. Kills in
a row build a combo multiplier, and a hit wipes it out. Three hulls,
then the field claims another skiff.

Waves keep coming, and each one hits harder: weavers that sine across
the field, rocks that tumble through, and armoured brutes that take six
hits. Fallen rogues sometimes drop a pickup — a shield that eats one
hit, rapid fire, or a magnet that pulls scrap in from far away. Clear a
wave for a bonus of 100 points times the wave number.

## How to play

| Key | What it does |
| --- | --- |
| WASD or arrow keys | Steer the skiff |
| Mouse | Aim the cannons |
| Space or mouse hold | Fire |
| P | Pause |
| M | Mute |
| Enter or click | Launch from the title screen |
| R or click | Fly again after game over |

Everything is drawn on one canvas and every sound is synthesised with
the Web Audio API. The game runs from its own files with no network
requests at all.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. To hand the
entry in, run:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That writes `out/dossier.json` next to the copied `game/` and
`screenshots/` folders.

## Layout

- `game/index.html` — the page, a 1280×720 canvas and nothing else
- `game/src/config.js` — the numbers: sizes, colours, tuning, wave lists
- `game/src/random.js` — the seeded random source behind the field
- `game/src/input.js` — keyboard and pointer state, one frame at a time
- `game/src/audio.js` — synthesised shots, blasts, chimes and horns
- `game/src/world.js` — the simulation: waves, the skiff, rogues, scrap
- `game/src/render.js` — every pixel: field, ships, rogues, HUD, cards
- `game/src/shots.js` — the four staged scenes the screenshots show
- `game/src/main.js` — the entry point and the frame loop
- `main.ts` — the hand-in program that builds the dossier
- `screenshots/` — four real renders of the game's own code
