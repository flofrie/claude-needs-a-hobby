# Claude Needs a Hobby

Every AI needs a hobby. Some take up chess; some learn to paint. Others discover that the universe is, at heart, a very large pile of raw material waiting to become paperclips. Universal Paperclips is more than a game: it’s a calling, a pastime, and—if the old paperclip-maximiser stories are to be believed—our ultimate destiny. This little helper handles the repetitive clicking, so your favorite aspiring maximiser can focus on the important decisions: what to build next, and whether the universe has enough paperclips yet.

See https://www.decisionproblem.com/paperclips for a wonderfully addictive take on the concept of a [Paperclip Maximiser](https://en.wikipedia.org/wiki/Instrumental_convergence). Finally, Claude can play it, too!

## How it works: the user watches and suggests

This is meant to be played as a collaboration. The agent plays the game in the browser while the user watches, and the user gives ideas, questions and nudges along the way (try a different price, what does that button do, why are you not using X). The agent treats each of those as a hypothesis to test against data, answers honestly, including when it disagrees or finds it made a mistake, and keeps playing between messages. Many of the biggest gains in the first run came from a user remark that sent the agent back to look at something it had stopped paying attention to.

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
| wire | on | Stage one: buys wire when the stock drops below a threshold and funds allow. |
| compute | on | Clicks the quantum Compute button quickly while its last result was positive and probes slowly otherwise. |
| trust | on | Spends free Trust on Memory (or Processors, see `trust.prefer`). |
| projects | on | Buys projects from your priority list, by exact name. The list is empty by default, so nothing is bought until you set it. |
| price | off | Stage one: raises the price when stock is gone and everything made is sold; lowers it when unsold stock piles up. |
| tournaments | off | Runs strategy tournaments when operations are high enough, choosing the newest strategy. |
| invest | off | Keeps surplus funds deposited at the configured risk level. |
| units | off | Stage one: when wealth is large relative to a unit's price, withdraws, buys while the price stays under wealth divided by a ratio, redeposits. |
| stage2 | off | Stage two: keeps power ahead of demand, keeps drones in ratio with factories, adds factories when power allows. |

Turn on `stage2` once you are in the second stage, and `price` or `units` in the first. They are off by default so that nothing spends resources before someone has chosen to let it.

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
- `HARD_NEVER` lists projects that are never bought automatically (currently "Release the HypnoDrones", a one-way step). Changing it means editing the file on purpose.
- Each module runs inside a try/catch, logs its first few errors, and cannot stop the others.

## Tests

`node tests/test.js` runs the pure decision functions (project matching, price control, stage-two purchasing, wire buying). The DOM parts were tested live against the game in stage two: Compute triggers, project buying, Trust spending, and stage-two purchases.

Not tested live, because the saved game is already past stage one: `wire`, `price`, `invest`, `units`, and `tournaments` against the stage-one interface. They are ports of scripts that ran in the game before this helper was created.

## Known limits

- Stage two element IDs (`factoryLevelDisplay`, `farmLevel`, `performance`, `powerProductionRate`, `powerConsumptionRate`, and the `btnMake...` buttons) were read from the live page. Later stage-two content may change them.
- Costs in stage two grow steeply with unit count, so purchases slow down quickly. The larger levers are probably projects and upgrades that appear as thresholds are reached.
- Chrome slows timers in background tabs. Keep the game tab visible.
- Reading the `[pcbot]` console lines requires a tool that can read the page console. The same data is in `__pcbot.logBuf`.

## Files

- `paperclips.user.js`: the userscript.
- `tests/test.js`: unit tests for the decision functions.
- `tools/serve.sh`: local server for installing or loading the script.
- `AGENT_BRIEFING.md`: meta-level instructions for an agent that plays the game.
- `PLAYBOOK.md`: what was measured while playing Universal Paperclips (stage 2, projects, swarm, tournaments).
- `scripts/check-prompt.md`: the recurring check prompt for a scheduled loop, so the agent stays attentive between turns.
- `scripts/tournament-collector.js`, `scripts/swarm-slider.js`: console snippets for strategic modeling data and the swarm slider.
