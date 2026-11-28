# turkey-escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/hhsan666/turkey-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/hhsan666/turkey-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Not on the Menu** is a Thanksgiving stealth-and-chase escape game for the desktop browser. It is Thanksgiving Day on Haskins Farm, dinner is at six, and Tom Tailfeather the turkey has no intention of being the centrepiece. Sneak, hop, dash and hide through four stages, from the farmyard and the barn to the pantry and finally the kitchen, while Farmer Clem patrols, spots, chases, searches and tries to corner you, the ovens roar and the carving knives fly.

- Keyboard and mouse: **WASD / arrow keys** move, **Space** flap-hops over knives, fences and spills, **Shift** dashes, **E** uses the selected item, **Q** swaps items, **left click** throws a corn decoy where you aim, **P** pauses, **M** mutes.
- Farmer Clem shows what he is about to do (patrolling, suspicious, chasing, aiming a knife, searching, cutting you off) with a vision cone, an intent label and his own lines.
- Hide in hay, corn stalks, flour sacks and under the tablecloth; chain near misses and pickups into an x5 score multiplier; collect power-ups; unlock badges.
- Everything is original and made in code: the art is drawn on a canvas, the sound and music are synthesised with Web Audio, and randomness comes from a seeded generator. No library, no build step and no network request.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Any static file server pointed at `game/` works too.

The hand-in program for the bounty is `main.ts` (Node 22.18+): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` with the kit's unchanged `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
