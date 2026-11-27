# Gobble Run — A Turkey Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/xfreehome/turkey-run-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/xfreehome/turkey-run-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A turkey escape game for [make.fun's "Make the best turkey escape game" ($250)](https://make.fun/bounty/turkey-run-game-01).

**The game:** You are a turkey on the morning of Thanksgiving, and the farmer is coming for you. Run 1000 metres from the farmyard, through the barn, into the kitchen, and out to the woods — before the farmer catches you or the oven and the carving knives finish the job.

- **Run:** the turkey runs on its own. Right / D speeds up, Left / A slows down.
- **Jump:** Space / Up / Click clears fences, hay bales, crates, pitchforks, ovens and pots.
- **Hide:** hold Down beside a hay bale and the turkey ducks behind it while the farmer searches. Hide while he is close and he corners you.
- **Feather burst:** Shift / F spends a burst for a short sprint (3 per run).
- **Collect:** corn for points, golden corn for more. Mud slows you down.
- **Win or lose:** reach the woods (1000m) and you escape; lose all 3 lives and you are caught — Thanksgiving dinner.

Three stages grow harder (farmyard → barn → kitchen), the farmer gets faster, and falling carving knives join the oven in the kitchen. Sound is synthesized with WebAudio (gobble, jump, corn, caught, win). Everything is drawn on a 2D canvas in an autumn palette — no images, no network, no library.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, the kit's copy, unchanged).

## Files

- `game/index.html` — the page and canvas.
- `game/src/config.js` — tuning, palette, stages.
- `game/src/random.js` — seeded RNG (mulberry32).
- `game/src/input.js` — keyboard and mouse input.
- `game/src/turkey.js` — the turkey: run, jump, duck, hide, burst.
- `game/src/farmer.js` — the farmer: chase, search, corner, catch.
- `game/src/field.js` — the world: spawning, collisions, score, lives, stages.
- `game/src/render.js` — all drawing: farm, barn, kitchen, HUD, screens.
- `game/src/audio.js` — synthesized WebAudio sounds.
- `game/src/shots.js` — screenshot scenes (autopilot plays the real rules).
- `game/src/main.js` — boot, game loop, screens, `?shot=` staging.
- `screenshots/` — 4 real renders of the game (1280×720 JPEG).
- `shots.json` — the four screenshot scenes.
