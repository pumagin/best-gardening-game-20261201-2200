# Sunpetal Acres

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/pumagin/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/pumagin/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A twenty-day gardening game, built for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

## The game

You are the keeper of a small garden for one full year — four seasons, five days
each. Plant seeds in twenty beds, water them every day, and harvest when they
glow ripe. Each crop pays off on its own schedule:

- **Frosturnip** — ripe in 1 day, sells for 4 coins (Winter pays double)
- **Sunpetal** — ripe in 2 days, sells for 7 coins (Spring pays double)
- **Starberry** — ripe in 3 days, sells for 13 coins (Autumn pays double)
- **Moonmelon** — ripe in 4 days, sells for 18 coins (Summer pays double)

Water carries between days (a soaked bed stays wet), tired soil grows slowly
until you work compost into it, aphids steal a day of growth until you shoo
them, and harvesting several crops in one day builds a combo that pays more.
Tend every growing crop and the garden pays a dawn bonus.

## How to play

- **Mouse:** click a bed to use the held tool; click the well to refill the can
- **1–4:** hold a seed · **Q:** watering can · **E:** harvest glove · **C:** compost
- **Enter:** end the day · **P:** pause · **M:** mute · **R:** restart

## Run it

Serve `game/` from any static server and open `game/index.html` in desktop
Chrome. No build step, no network requests, no dependencies — every sound is a
WebAudio synth and every sprite is drawn procedurally on canvas.

```sh
cd game && python3 -m http.server 8080
```

## Layout

- `game/src/config.js` — tuning, crops, seasons, palette
- `game/src/random.js` — the seeded generator
- `game/src/world.js` — the garden: beds, growth, water, soil, pests, economy
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/render.js` — everything the player sees, drawn on canvas
- `game/src/shots.js` — the deterministic screenshot scenes
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own code,
taken in headless Chrome from the `?shot=` scenes in `shots.json` (seed 7).

<sub>Entered on [make.fun](https://make.fun/?ref=z9221bm1&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
