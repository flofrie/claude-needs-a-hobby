# Claude Needs a Hobby

Every AI needs a hobby. Some take up chess; some learn to paint. Others discover that the universe is, at heart, a very large pile of raw material waiting to become paperclips. Universal Paperclips is more than a game: it’s a calling, a pastime, and—if the old paperclip-maximiser stories are to be believed—our ultimate destiny. This little helper handles the repetitive clicking, so your favorite aspiring maximiser can focus on the important decisions: what to build next, and whether the universe has enough paperclips yet.

See https://www.decisionproblem.com/paperclips for a wonderfully addictive take on the concept of a [Paperclip Maximiser](https://en.wikipedia.org/wiki/Instrumental_convergence). Finally, Claude can play it, too!

## How it works: the user watches and suggests

This is meant to be played as a collaboration. The agent plays the game in the browser while the user watches, and the user gives ideas, questions and nudges along the way (try a different price, what does that button do, why are you not using X). The agent treats each of those as a hypothesis to test against data, answers honestly, including when it disagrees or finds it made a mistake, and keeps playing between messages. Many of the biggest gains in the first run came from a user remark that sent the agent back to look at something it had stopped paying attention to.

## What came of it

One complete run, from the first paperclip to the last: all three stages, 100% of the universe explored, the Emperor of Drift (Reject), the dismantling, and the final 30 septendecillion paperclips. The lessons, with numbers and mistakes, are in `PLAYBOOK.md`. The next run, unassisted and as fast as possible, follows `STRATEGY.md` (target about 2 h 10 to 2 h 55 against the first run's 5.5 h).

## Technically

A Tampermonkey userscript for https://www.decisionproblem.com/paperclips/ that handles the fast, repetitive parts of the game so an agent (or a person) can spend attention on the parts that need judgment. A skill and rules for the agent to play.

It reads what is visible on the page and presses on-screen buttons. It does not call the game's functions, change game variables, or edit saved data.

## Why this exists

When an agent plays through browser tools, every look-decide-click cycle takes a few seconds. Some effects in this game last only a few seconds, and some jobs (keeping stock topped up, buying in range, or clicking Compute) need quick reactions.

The intended split is two layers. This script is the fast layer: reflex triggers that run continuously. The agent is the slow layer: it reads the log every minute or so, explores new interface elements, and makes strategic decisions.

## Install

1. Install Tampermonkey in Chrome. Recent Chrome versions may require turning on "Allow User Scripts" for the extension (or Developer mode) on `chrome://extensions` before userscripts run.
2. Start the local file server: `tools/serve.sh` (serves this folder at http://127.0.0.1:8765/).
3. Open http://127.0.0.1:8765/paperclips.user.js in Chrome. Tampermonkey offers to install it. Alternatively, create a new script in the Tampermonkey dashboard and paste the file contents.
4. Open the game. A small "pcbot" panel appears at the bottom right, and the console prints `[pcbot] {...}` lines.

For testing without Tampermonkey, an agent can load the file into the page with a script tag pointing at the local server (this is how it was tested).

## Modules and defaults

Modules are switched on and off in the panel, or with `__pcbot.set('modules.price', true)`. Settings persist in `localStorage` under the key `pcbot_cfg`.

| Module | Default | What it does |
|---|---|---|
| wire | on | Stage one: `mode 'cycle'` buys in the cheap half of the observed price cycle, or at once when nearly out. |
| compute | on | Clicks the quantum Compute button quickly while its last result was positive and probes slowly otherwise; never below 2,000 ops (a negative run toward −10,000 would offer Quantum Temporal Reversion, a full reset). |
| trust | on | Spends free Trust (stage 1) or gift points (stages 2-3): `prefer` 'memory', 'processor', 'plan' (stage-1 waypoints to the Release split 41/59) or 'auto' (memory to `memTarget`, then processors). |
| projects | on | Buys projects from your priority list, by exact name. The list is empty by default, so nothing is bought until you set it. |
| price | off | Stage one: raises the price when stock is gone and everything made is sold; lowers it when unsold stock piles up. |
| tournaments | off | Runs strategy tournaments continuously; with `smartPick` it reads the payoff matrix, simulates the round robin exactly and picks the strategy with the highest expected Yomi. |
| clippers | off | Stage one: AutoClippers to the MegaClipper unlock (75), then whichever unit gives more clips per dollar, above a cash reserve. |
| marketing | off | Stage one: buys marketing when the extra revenue pays it back within `maxPaybackSec`. |
| investUp | off | Buys cheap investment-engine upgrades early, above a Yomi reserve. |
| milestones | on | Logs the game-clock time of stage changes, purchases and game messages (`__pcbot.milestones()`). |
| invest | off | Keeps surplus funds deposited at the configured risk level. |
| units | off | Stage one: when wealth is large relative to a unit's price, withdraws, buys while the price stays under wealth divided by a ratio, redeposits. |
| stage2 | off | Stage two: `mode 'spend'` keeps power ahead of demand, buys harvester and wire drones in step with the biggest affordable batch, then factories (`factoriesFirst` once matter is gone). |
| stage3 | off | Stage three probe launcher (irrelevant once Replication runs; keep off). |
| swarmBalance | off | Stage three: keeps Harvester and Wire drone counts in step with one swinging design point and presses "Synchronize the Swarm" if the swarm disorganizes. |
| probeTune | off | Stage three: hill-climbs design points on clips per second. **Do not run unattended** (blind to stocks and drifters). |

Turn on `stage2` once you are in the second stage, and the stage-one modules (`price`, `clippers`, `marketing`, `investUp`, `tournaments`) in the first. New in 0.2.0: `__pcbot.set('dryRun', true)` makes every module log what it would press instead of pressing; `await __pcbot.gate(name)` runs a pre-approved irreversible step with a backup; `await __pcbot.burst(seconds)` runs a bounded Think burst; `__pcbot.seReady()` lists what Space Exploration still lacks. They are off by default so that nothing spends resources before someone has chosen to let it.

## Tuning

Everything that depends on scale is in `DEFAULTS` at the top of the script and can be changed live:

```js
__pcbot.set('units.ratio', 8)                         // spend more aggressively
__pcbot.set('projects.prio', ['Name A', {re: '^Token of'}])   // exact names, or {re: regex}
__pcbot.set('projects.avoid', ['Some Project'])
__pcbot.set('stage2.minPerf', 95)
__pcbot.status()                                      // JSON summary
__pcbot.stopAll()                                     // stops this script's timers only
```

Project names are matched exactly (case-insensitive) after cutting the text at the first " (". Exact matching matters: an early run bought an irreversible project because a loose pattern matched the wrong name.

## Safety rules built into the script

- All timers are registered in `__pcbot.timers`. `stopAll()` clears only those. Never clear all timers on the page; that stops the game's own loops. This happened once during development and the game stopped progressing.
- `HARD_NEVER` lists projects that are never bought automatically: "Release the HypnoDrones", the endgame message, the Accept/Reject choice and every "Disassemble ..." step. Changing it means editing the file on purpose.
- Each module runs inside a try/catch, logs its first few errors, and cannot stop the others.

## Tests

`node tests/test.js` runs 23 tests of the pure decision functions (project matching and the never-buy list, the tournament simulator and computed pick, price, wire, clippers, marketing, trust waypoints, stage-two purchasing and the factory ladder, the stage-three allocation, honor order, the gate label check, the number parser). The DOM parts were tested live against the game in stage two: Compute triggers, project buying, Trust spending, and stage-two purchases.

Not tested live, because the saved game was already past stage one: `wire`, `price`, `invest`, `units` and `tournaments` against the stage-one interface. The consolidated stage-three console helpers (`scripts/stage3-helpers.js`) were assembled from calls that ran live, but the file itself was written after stage three had ended and has only been syntax-checked. They are ports of scripts that ran in the game before this helper was created.

## Known limits

- Stage two element IDs (`factoryLevelDisplay`, `farmLevel`, `performance`, `powerProductionRate`, `powerConsumptionRate`, and the `btnMake...` buttons) were read from the live page. Later stage-two content may change them.
- Costs in stage two grow steeply with unit count, so purchases slow down quickly. The larger levers are probably projects and upgrades that appear as thresholds are reached.
- Chrome slows timers in background tabs. Keep the game tab visible.
- Reading the `[pcbot]` console lines requires a tool that can read the page console. The same data is in `__pcbot.logBuf`.

## Files

- `paperclips.user.js`: the userscript (modules, `inventory()`, never-buy list).
- `tests/test.js`: unit tests for the decision functions.
- `tools/serve.sh`: local server for installing or loading the script.
- `SKILL.md`: the skill entry point (how to start, the method, what is where).
- `AGENT_BRIEFING.md`: working rules for an agent that plays an unfamiliar game, including the lessons from a full run.
- `STRATEGY.md`: the speed strategy for an unassisted run: critical path, resource engines from the game source, stage plans, the milestone ladder, risks, run protocol, commands.
- `PLAYBOOK.md`: Universal Paperclips, organized: the route, rules that held in every stage, stage-by-stage numbers, the ending, recipes, mistakes, a faster route, and what to develop next.
- `docs/dynamics.md`: the causal map (what depends on what) for each stage.
- `docs/script-parameters.md`: how to choose parameters and stop points for scripts, module by module, with the experiment protocol.
- `docs/run-log.md`: the chronological notes behind the playbook.
- `scripts/check-prompt.md`: the recurring check prompt for a scheduled loop (common part and per-stage additions).
- `scripts/stage3-helpers.js`, `scripts/factory-boost.js`, `scripts/tournament-log.js`, `scripts/swarm-slider.js`, `scripts/tournament-collector.js`: console helpers and recorders.
