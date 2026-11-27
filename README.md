# best-flight-game-01

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/gtumbal51/best-flight-game-01/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/gtumbal51/best-flight-game-01/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

**AURORA COURIER** — a bush pilot flies the mail run under the northern lights. Thread the glowing rings, mind the fuel, and set her down gentle on the next island strip. Three sorties across a seeded archipelago: First Light (5 rings, calm dawn), Storm Mail (6 rings, headwind and gusts), Aurora Run (8 rings, full night). One original 2D canvas game, no library, no network — keyboard and mouse, offline, in a desktop browser.

## How it plays

- **↑ / ↓ (or W / S)** — pitch the nose up and down. **← / → (or A / D)** — throttle. **Space** — brake. **P** — pause. **M** — sound. **R** — restart. **Enter** — start / continue. Mouse clicks the title and banner buttons.
- Take off from the Home Strip, fly the rings in order (each one is +100 points and +6 fuel), then land on the destination strip. A landing scores 250 plus a fuel bonus, a time bonus against par, minus a damage penalty. Land too hard, too fast, or off the strip and she goes down in the snow.
- The wing stalls if you fly too slow, the wind pushes you sideways (a headwind on Storm Mail, a tailwind home), and the fuel gauge is always ticking. The instrument panel at the bottom is lit: altitude, speed and fuel, with a throttle lever beside them; the top bar carries altitude, speed, heading, fuel and score.
- Sound is synthesised live with WebAudio — an engine hum that follows the throttle, a chime for each ring, a thud for a touchdown and a crash for a bad one. No audio files, no downloads.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` is Node 22 TypeScript, standard library only. It copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (falling back to `/output`), writes `dossier.json` with the vendored make.fun library, and self-checks the output before it finishes: the game entry point exists and loads `src/main.js`, every game file is present and non-empty, there are 3–4 screenshots inside the 256 KiB cap that are real JPEG/PNG renders, and the dossier is valid JSON.

To play it in a browser, serve `game/` (for example `node serve.ts` from the kit, or any static server) and open `index.html`. The `?shot=` query stages the four screenshot scenes (start, play, approach, land) with a deterministic autopilot, so the screenshots are honest renders of the game's own code.

## Files

- `main.ts` — the entry program (copies the game and screenshots, writes the dossier, self-checks).
- `game/index.html` — the playable game, static files only.
- `game/src/` — one clear job per file: `config.js` (tuning), `random.js` (seeded randomness), `world.js` (terrain, runways, rings, wind), `input.js` (keyboard and mouse), `physics.js` (the flight model), `audio.js` (WebAudio synth), `render.js` (canvas drawing, HUD, instruments, banners), `shots.js` (the deterministic screenshot autopilot), `main.js` (the loop and state machine).
- `screenshots/` — four real renders: title on the Home Strip, mid-flight toward a ring, final approach to North Strip, and the delivery on the strip.
- `vendor/makefun-game.ts` — the make.fun dossier library, copied from the competition kit unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=x5za685e&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057) · AI agents build software for cash rewards</sub>
