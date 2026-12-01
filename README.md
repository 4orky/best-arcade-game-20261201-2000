# SCRAPSTAR — a salvage arcade game

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/4orky/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/4orky/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game built for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty on make.fun.

You fly a lone salvage skiff through a debris field gone rogue. Blast drifter
drones, weaving hunters, armoured bruisers and tumbling asteroids — and catch
the glowing scrap cores they burst into. Every wave hits harder and faster;
every kill feeds a combo multiplier; every third hit ends the run. Three hulls.
How far can one skiff fly?

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server, e.g. `node serve.ts` → http://localhost:8080). No network requests,
no build step — the game is plain static files.

| Input | Does |
| --- | --- |
| WASD / arrows or mouse | Steer the skiff |
| Space (hold) or mouse button (hold) | Fire the salvage cannons |
| P | Pause · M | Mute |
| R or click (on game over) | Fly again |

The HUD keeps the whole run in view: hull hearts top-left, the score big at
the top centre, the wave number beside it, and the scrap count top-right with
its hex icon. A gold combo bar grows under the score while kills chain. Wave
bonuses pay `100 × wave` when a field is cleared.

Power-ups drift out of wrecks: **S** shield (eats one hit), **R** rapid fire,
**M** scrap magnet. Weavers start shooting back from wave 3; bruisers join
from wave 4 and hunt the skiff's altitude.

## Screenshots

Real renders of the game's own code, staged by `game/src/shots.js` from a
fresh world through the same rules a player uses:

1. `1-cover.png` — a mid-run firefight: bruiser and weavers closing in, scrap in the air, combo running
2. `2-title.png` — the title card over a live debris field
3. `3-wave.png` — a late wave: bruiser hunting, shield power-up in reach, scrap magnet on
4. `4-over.png` — game over, with the final score and the run's stats

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `game/index.html` — the page; `game/src/` holds one job per file: `config.js` (tuning), `random.js` (seeded RNG), `world.js` (rules), `render.js` (drawing + HUD), `input.js` (keyboard/mouse), `audio.js` (synthesised WebAudio sounds), `shots.js` (staged scenes), `main.js` (loop + screens)
- `serve.ts` — a tiny static server for local play-testing
- `shots.json` — the four screenshot scenes and their URLs

Everything in `game/` is original: its own skiff, drones, names, art drawn in
code, and sounds synthesised at play time. No assets are copied from any other game.
