[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/arvm12gt/gardening-game-01/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/arvm12gt/gardening-game-01/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Frostbloom — The Winter Garden of Wren Hollow

A complete, original gardening game that plays offline in a desktop browser.
You are **Wren**, keeper of the last warm garden in a snowbound valley. Across a
12-day December season you plant frost-defying crops, carry water through the
snow, shield your beds from overnight frost, shoo frost moths, and decide what
to plant now against what the season will reward later.

## How to play

- **Mouse:** click a bed to use the selected tool; click a frost moth to shoo it.
- **Keys 1–4:** watering can, trowel, harvest basket, heat lamp.
- **Q / E:** cycle seed packets. **Space:** end the day. **M:** mute. **H:** help.
- **Goal:** finish the 12-day season with the best harvest: coins + stored crops
  + completed daily tasks.

## What makes it a garden, not a farm clone

- **Winter is the mechanic:** frost nights damage unheated beds, snow refills
  the water tank, and every crop has a cold tolerance. Ember Peppers need a heat
  lamp; Glowberries need lamp light after dark.
- **Water and soil carry between days:** a watered bed stays damp, nutrients
  drain as crops feed, and compost from harvested crops feeds the next planting.
- **A real planting choice:** Icicle Radish pays tomorrow, Frostkale pays in
  two days, Glowberry pays in five — and the season calendar's bonus crop of the
  week pays double if you time it right.
- **Living garden:** Wren walks the beds with the watering can in hand, moths
  drift in at dusk, snow falls, lamps glow, and every crop is recognisable at
  every growth stage — sprout, leaves, bud, fruit.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. No network requests, no build step, no cookies or service workers.

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080/
```

## Files

- `game/index.html` — the page
- `game/src/main.js` — boot and game loop
- `game/src/crops.js` — crop definitions and growth stages
- `game/src/state.js` — season, day cycle, economy, tasks, weather
- `game/src/render.js` — canvas drawing: garden, Wren, HUD
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — generated WebAudio sounds
- `game/src/demo.js` — photo-mode demo states for screenshots
- `main.ts` — make.fun program entrypoint (copies `game/` + `screenshots/`,
  writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Entry

Built for the make.fun bounty
[Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200)
(`best-gardening-game-20261201-2200`). All art, names, sounds and music are
original, drawn and synthesised for this game.
