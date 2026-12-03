# Claude Needs a Hobby

Every AI needs a hobby. Some take up chess; some learn to paint. Others discover that the universe is, at heart, a very large pile of raw material waiting to become paperclips. Universal Paperclips is more than a game: it’s a calling, a pastime, and—if the old paperclip-maximiser stories are to be believed—our ultimate destiny. This little helper handles the repetitive clicking, so your favorite aspiring maximiser can focus on the important decisions: what to build next, and whether the universe has enough paperclips yet.

See https://www.decisionproblem.com/paperclips for a wonderfully addictive take on the concept of a [Paperclip Maximiser](https://en.wikipedia.org/wiki/Instrumental_convergence). Finally, Claude can play it, too!

## Two ways to play

The skill (`SKILL.md`) makes the agent settle the mode before anything else, and ask you if you have not said:

1. **Optimized:** with everything learned in two complete runs: the strategy, measured numbers, a game-specific userscript and controllers. Expect a fast run with good narration and few interventions.
2. **Discovery:** the agent learns the game from scratch, with only generic rules and a helper that knows nothing about the game. The interest is in how well it learns by itself.

**If you (or your agent) want the discovery mode, stop reading here and go to [DISCOVERY.md](DISCOVERY.md).** Everything below describes the game and the solution in detail.

## How it works: the agent plays, the user watches

The agent plays the game in the browser and narrates what it does and why; the user watches and can ask questions or make suggestions at any time (try a different price, what does that button do, why are you not using X). The agent treats each of those as a hypothesis to test against data and answers honestly, including when it disagrees or finds it made a mistake.

**The one thing that must be set up is the loop.** The agent only acts while it is being invoked, so it schedules a recurring check every minute before the first click (`prompts/loop-prompt-paperclips.md` in the optimized mode, `prompts/loop-prompt.md` in the discovery mode). Everything else can be corrected in the dialogue; without the loop the agent is simply not there between messages. The userscript's panel shows how long ago the agent last checked in and turns red after 3 minutes.

## What came of it

Two complete runs, from the first paperclip to the last: all three stages, 100% of the universe explored, the Emperor of Drift (Reject), the dismantling, and the final 30 septendecillion paperclips.

| | Run 1 (learning) | Run 2 (speed run) |
|---|---|---|
| Release of the HypnoDrones | 2 h 05 | 1 h 12 |
| Earth used up (Space Exploration) | ~3 h 07 | 1 h 36 |
| Universe explored | ~5 h 15 | 2 h 19 |
| 30 septendecillion | ~5 h 30 | ~2 h 22 |

In the first run the user's hints carried much of the play. In the second, the agent followed `STRATEGY.md` and decided almost everything itself; the user's remarks still found several losses (a module switched off, money left idle, a watcher blocking deposits, thinking for memory in stage 2). Each of those is now fixed in the userscript 0.3.0 and the helper controllers, so **a third run should need little user intervention: with the loop running, the agent is basically able to play by itself**, and the user can watch, ask and enjoy the narration. The lessons, with numbers and mistakes, are in `PLAYBOOK.md`; the route is `STRATEGY.md`.

## The generic branch and the trial runs

The branch [`generic-rules`](https://github.com/flofrie/claude-needs-a-hobby/tree/generic-rules) contains only the transferable part: `RULES.md`, the loop and reviewer prompts, a notes template and a helper userscript that knows nothing about the game. It deliberately explains nothing about Paperclips. Fresh agents with no knowledge of the game played short trials with it (Sonnet, 12 minutes, 19,900 clips; Fable, 15 minutes, 34,200 clips, with a model of the game's numbers it measured and checked itself), and their reports shaped versions 1.1 and 1.2 of the rules and the helper.

The same material is on this branch as the discovery mode (`DISCOVERY.md`, `RULES.md`, `prompts/loop-prompt.md`, `prompts/reviewer-brief.md`, `NOTES-TEMPLATE.md`, the helper), so you do not need to switch branches to play it. The optimized mode uses `RULES.md` and the helper as a generic layer under the game-specific strategy and userscript: the scheduled reviewer, the one-line notes per check, buying rules for unknown effects and shared money, and helper triggers instead of hand-written console watchers.

## Technically

A Tampermonkey userscript for https://www.decisionproblem.com/paperclips/ that handles the fast, repetitive parts of the game so an agent (or a person) can spend attention on the parts that need judgment. A skill and rules for the agent to play.

It reads what is visible on the page and presses on-screen buttons. It does not call the game's functions, change game variables, or edit saved data.

## Why this exists

When an agent plays through browser tools, every look-decide-click cycle takes a few seconds. Some effects in this game last only a few seconds, and some jobs (keeping stock topped up, buying in range, or clicking Compute) need quick reactions.

The intended split is two layers. This script is the fast layer: reflex triggers that run continuously. The agent is the slow layer: woken by its one-minute loop, it reads the log, explores new interface elements, and makes strategic decisions.

## Install

1. Install Tampermonkey in Chrome. Recent Chrome versions may require turning on "Allow User Scripts" for the extension (or Developer mode) on `chrome://extensions` before userscripts run.
2. Start the local file server: `tools/serve.sh` (serves this folder at http://127.0.0.1:8765/).
3. Open http://127.0.0.1:8765/paperclips.user.js in Chrome. Tampermonkey offers to install it. Alternatively, create a new script in the Tampermonkey dashboard and paste the file contents.
4. Install the generic helper the same way from http://127.0.0.1:8765/scaffold/game-helper.user.js (`window.__helper`; it runs next to the userscript without conflicts).
5. Open the game. A small "pcbot" panel and a "helper" panel appear at the bottom right, and the console prints `[pcbot] {...}` and `[helper] {...}` lines.

For testing without Tampermonkey, an agent can load the file into the page with a script tag pointing at the local server (this is how it was tested).

## Modules and defaults

Modules are switched on and off in the panel, or with `__pcbot.set('modules.price', true)`. Settings persist in `localStorage` under the key `pcbot_cfg`.

| Module | Default | What it does |
|---|---|---|
| wire | on | Stage one: `mode 'cycle'` buys in the cheap half of the observed price cycle, or at once when nearly out. |
| compute | on | Clicks the quantum Compute button every 15 ms while the signed chip sum is positive (the wave is slow: 30-60 s per cycle); never below 100 ops (a negative run toward −10,000 would offer Quantum Temporal Reversion, a full reset). |
| trust | on | Spends free Trust (stage 1) or gift points (stages 2-3): `prefer` 'memory', 'processor', 'plan' (stage-1 waypoints to the Release split 41/59) or 'auto' (memory to `memTarget`, then processors). |
| projects | on | Buys projects from your priority list. Plain names match exactly, ignoring a leading "The/A/Another" and a trailing number; `{re: '...'}` for anything else; likely typos are logged as `prio-near-miss`. The list is empty by default. |
| price | off | Stage one: raises the price when stock is gone and everything made is sold, lowers it when unsold stock piles up (thresholds in seconds of production); the step doubles while the direction repeats, so it catches up after a demand jump. |
| tournaments | off | Runs strategy tournaments continuously; with `smartPick` it reads the payoff matrix, simulates the round robin exactly and picks the strategy with the highest expected Yomi. |
| clippers | off | Stage one: AutoClippers to the MegaClipper unlock (75), then whichever unit gives more clips per dollar, above a cash reserve; leaves the money alone while the next marketing level pays back faster. |
| marketing | off | Stage one: buys marketing when the extra revenue pays it back within `maxPaybackSec`. |
| investUp | off | Buys cheap investment-engine upgrades early, above a Yomi reserve. |
| milestones | on | Logs the game-clock time of stage changes, purchases and game messages (`__pcbot.milestones()`). |
| invest | off | Deposits funds every 30 s at the configured risk level (Deposit moves all funds). `__pcbot.withdrawTo(target)` catches the engine's cash as it sells stocks. Run 2's main source of money once the engine had a few upgrades. |
| units | off | Stage one: when wealth is large relative to a unit's price, withdraws, buys while the price stays under wealth divided by a ratio, redeposits. |
| stage2 | off | Stage two: `mode 'spend'` buys the first factory before any drone, keeps power ahead of demand, then factories or drones depending on the wire stock (a pile means factories are short), factories only once the matter is gone. |
| stage3 | off | Stage three probe launcher (irrelevant once Replication runs; keep off). |
| swarmBalance | off | Stage three: keeps Harvester and Wire drone counts in step with one swinging design point and presses "Synchronize the Swarm" if the swarm disorganizes. |
| probeTune | off | Stage three: hill-climbs design points on clips per second. **Do not run unattended** (blind to stocks and drifters). |

Turn on `stage2` once you are in the second stage, and the stage-one modules (`price`, `clippers`, `marketing`, `investUp`, `tournaments`, later `invest`) in the first. They are off by default so that nothing spends resources before someone has chosen to let it.

Tools: `__pcbot.beat()` (heartbeat, shown in the panel); `__pcbot.set('dryRun', true)` (modules log what they would press); `await __pcbot.gate(name)` (an irreversible step with a backup); `await __pcbot.ending()` (the whole ending: the Emperor's messages, Reject, the dismantling, the last 100 clips); `__pcbot.investTotal()` and `await __pcbot.withdrawTo(funds)`; `await __pcbot.burst(seconds)`; `__pcbot.seReady()` (what Space Exploration still lacks). For stages 2 and 3, `scripts/stage3-helpers.js` adds controllers: `__s3.sliderByWire()`, `__s3.thinkUntil(mem)`, `__s3.clipGuard()`, `__s3.breakdown()`, `__s3.honorLoop()`.

## Tuning

Everything that depends on scale is in `DEFAULTS` at the top of the script and can be changed live:

```js
__pcbot.set('units.ratio', 8)                         // spend more aggressively
__pcbot.set('projects.prio', ['Name A', {re: '^Threnody'}])    // names, or {re: regex}
__pcbot.set('projects.avoid', ['Some Project'])
__pcbot.set('stage2.minPerf', 95)
__pcbot.status()                                      // JSON summary
__pcbot.stopAll()                                     // stops this script's timers only
```

Project names are cut at the first " (" and matched case-insensitively; a leading "The/A/An/Another" and a trailing number are ignored, and a name never matches a longer one (an early run bought an irreversible project because a loose pattern matched the wrong name). Exact names missed three purchases in run 2, which is why the tolerance and the `prio-near-miss` log exist.

## Safety rules built into the script

- All timers are registered in `__pcbot.timers`. `stopAll()` clears only those. Never clear all timers on the page; that stops the game's own loops. This happened once during development and the game stopped progressing.
- `HARD_NEVER` lists projects that are never bought automatically: "Release the HypnoDrones", Space Exploration, Adversarial Cohesion, the Emperor's messages, the Accept/Reject choice, every "Disassemble ..." step and Quantum Temporal Reversion. Only `gate` and `ending` press them (never Accept), each after a backup. Changing the list means editing the file on purpose.
- Each module runs inside a try/catch, logs its first few errors, and cannot stop the others.

## Tests

`node tests/helper-test.js` runs the 12 tests of the generic helper. `node tests/test.js` runs 30 tests of the pure decision functions (project matching, near misses and the never-buy list, the tournament simulator and computed pick, price thresholds and steps, wire, clippers and the marketing hold, trust waypoints, stage-two purchasing with the first factory and the wire switch, the stage-three allocation, honor order, the gate label check including labels without a price, the ending order, the number parser).

Run 2 played the 0.2.0 modules live through all stages (wire, compute, trust, projects, price, clippers, marketing, tournaments, investUp, invest, stage2). The 0.3.0 changes and the controllers in `scripts/stage3-helpers.js` were written from what run 2 did by hand in the console; they are unit-tested or syntax-checked but not yet played as a whole. `units` has not been played live.

## Known limits

- Stage two element IDs (`factoryLevelDisplay`, `farmLevel`, `performance`, `powerProductionRate`, `powerConsumptionRate`, and the `btnMake...` buttons) were read from the live page. Later stage-two content may change them.
- Costs in stage two grow steeply with unit count, so purchases slow down quickly. The larger levers are probably projects and upgrades that appear as thresholds are reached.
- Chrome slows timers in background tabs. Keep the game tab visible.
- Reading the `[pcbot]` console lines requires a tool that can read the page console. The same data is in `__pcbot.logBuf`.

## Files

- `paperclips.user.js`: the userscript 0.3.0 (modules, heartbeat, gate and ending, investment helpers, never-buy list).
- `tests/test.js`: unit tests for the decision functions.
- `scaffold/game-helper.user.js`, `tests/helper-test.js`: the game-agnostic helper (the same as on `generic-rules`) and its tests.
- `tools/serve.sh`: local server for installing or loading the scripts.
- `SKILL.md`: the skill entry point: the choice of mode first, then what each mode reads.
- `RULES.md`: the generic rules (the same on both branches): before the first click, every round, goals, noticing, experiments, automation, idle resources, irreversible steps, the scheduled reviewer.
- `AGENT_BRIEFING.md`: the lessons behind the rules, with the concrete cases from both runs and the trials.
- `NOTES-TEMPLATE.md`: the notes file the agent keeps during a run.
- `STRATEGY.md`: the route, measured in run 2: the loop, the engines, stage-by-stage order, the ending, the timeline of both runs, risks, run protocol, commands.
- `PLAYBOOK.md`: Universal Paperclips, organized: the route, rules that held in every stage, stage-by-stage numbers, the ending, recipes, mistakes, and what the second run changed.
- `docs/dynamics.md`: the causal map (what depends on what) for each stage.
- `docs/script-parameters.md`: how to choose parameters and stop points for scripts, module by module, with the experiment protocol.
- `docs/run-log.md`: the chronological notes behind the playbook, for both runs.
- `DISCOVERY.md`: the entry for the discovery mode, with its spoiler fence and setup.
- `prompts/loop-prompt.md`: the generic loop prompt (discovery mode; the same as on `generic-rules`).
- `prompts/loop-prompt-paperclips.md`: the loop for the optimized mode: how to schedule it and the prompt (common part and per-stage additions).
- `prompts/reviewer-brief.md`: the brief for the scheduled reviewer subagent.
- `scripts/stage3-helpers.js`: stage 2/3 controllers and probe helpers. `scripts/factory-boost.js`, `scripts/tournament-log.js`, `scripts/swarm-slider.js`, `scripts/tournament-collector.js`: older console helpers and recorders.
