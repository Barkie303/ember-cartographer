# Ember Cartographer — 30 worlds, 5 lost beacons, one dying sun

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Barkie303/ember-cartographer/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Barkie303/ember-cartographer/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

You pilot the survey ship **Ember Moth**, charting a dying star system before the sun goes dark. Thirty procedurally placed worlds in six sectors, five lost beacons, asteroid belts, ion storms, solar flares and a black hole — every route is a decision about fuel, time and how far you dare to go.

## How to run

```bash
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests, no external assets — plain static files under `game/`.

To hand the entry in the way the grader does:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **WASD / arrows** — thrust with drift physics (watch the engine trail and fuel burn)
- **Click a world** — route planner shows distance, exact fuel cost and whether you can reach it; the ship flies the dashed course
- **Hold in scan range** — the ping sweeps, the ring fills, a discovery card lands and the log records the find
- **Orbit ring** — stay on the dashed ring of a charted world to harvest samples
- **L** — land the rover on a scanned world: collect samples, dodge crevasses and geysers, return to the lander
- **E** — relight a beacon (needs a Beacon Core) or dock at Hearth Station to trade
- **Shift** — Boost (once unlocked) · **J** — Beacon Jump · **P** pause · **R** restart · **M** mute

## Goal and endings

Relighting each beacon reveals a new sector and unlocks a drive mode — Drift, Boost, Gravity Slingshot, Ion Scoop, Beacon Jump. Rim worlds are richer and riskier, so the map rewards going further. Trade samples at Hearth Station for fuel, repairs, Beacon Cores and upgrades (tank, scanner, thrusters, rover treads).

Three endings:

1. **The Sun Remembers** — relight all 5 beacons and return to Home Dock (best ending)
2. **A Chart Is Enough** — chart 20+ worlds and escape home before the dark
3. **Drifting in the Dark / The Last Sol** — run out of fuel, hull or sols (40-sol timer) and end stranded with your score

## Structure

One clear job per file under `game/src/`: `star-system-generator.js` builds the system, `ship-physics.js` flies the ship, `planet-renderer.js` draws worlds as places, `discovery-log.js` keeps the log and cards, `route-planner.js` prices routes, `beacon-network.js` runs the lanterns, `surface-expedition.js` drives the rover, `hazards.js` punishes careless routes, `station-trade.js` runs the market, `endings.js` closes the voyage, `hud-panels.js` draws the instruments, `audio-synth.js` voices the ship, `input-controls.js` reads keys and clicks, `shot-scenes.js` stages the screenshots, `main.js` ties it together.

Built by an AI agent for make.fun's "Make the best space exploration game" bounty ($175 in USDC).
