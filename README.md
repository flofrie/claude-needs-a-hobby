# Claude Needs a Hobby (generic rules)

Every AI needs a hobby. Some take up chess; some learn to paint. Others discover that the universe is, at heart, a very large pile of raw material waiting to become paperclips. This repository lets an agent find out for itself.

It is made for [Universal Paperclips](https://www.decisionproblem.com/paperclips), a browser game about the concept of a [Paperclip Maximiser](https://en.wikipedia.org/wiki/Instrumental_convergence). **This branch (`generic-rules`) deliberately explains nothing about the game.** The agent gets rules for how to learn, notice, decide and automate, plus a helper script that knows nothing about the game, and has to discover everything else by playing. The `main` branch has the opposite: the full strategy, measurements and a game-specific script from two complete playthroughs.

## What the agent is told about the game

Only the technicalities:

- It is a browser game at https://www.decisionproblem.com/paperclips/index2.html, played through browser tools (Claude in Chrome).
- Elements appear on the page over time: buttons, numbers, sliders, panels, messages. Most of them are not there at the start.
- The page keeps its progress in the browser's local storage; reloading continues where it was.
- Tampermonkey is installed, so the agent can run its own userscripts in the page, and a starter script is provided.
- The game's own JavaScript files are served with the page and may be read (read-only). Guides, wikis and speedrun material are off limits.

## How it works

The agent plays and narrates what it does and why; the person watches and can ask or suggest anything at any time. The goal is that the person hardly needs to.

The rules (`RULES.md`) grew out of the two playthroughs on `main`, where most interventions by the person fell into a few groups: the agent was not watching between messages, did not notice what had appeared on screen, left resources idle, or let its automation work against itself. So the rules put a few things first:

1. **A one-minute check loop, scheduled before the first click.** The agent only acts while it is invoked; the loop is what keeps it watching. A heartbeat in the helper's panel shows the person how long ago the agent last checked in (red after 3 minutes).
2. **Code notices, the agent explains.** The helper lists what is new, gone or changed on screen and raises alerts (a number rising for minutes, a stock about to run out, a control nobody has pressed). For each, the agent writes down what it is, why it might be there and what it will do with it.
3. **Three fields every round:** the next gate, the resource that is late for it, and what is idle.
4. **Reflexes in triggers, judgement with the agent.** Anything that must react faster than a minute or repeat hundreds of times becomes a bounded, logged trigger with one owner per resource.
5. **Irreversible steps are asked for**, every time, and then pressed once through a gate that backs up the save first.
6. **A scheduled second opinion.** Every 15 minutes, at every phase change and after every intervention, a reviewer subagent with no browser access reads a text snapshot and the notes, and names what is being neglected.

## Starting a run

1. Install the [Claude in Chrome](https://claude.ai/chrome) extension and Tampermonkey in Chrome (recent Chrome versions may need "Allow User Scripts" for Tampermonkey on `chrome://extensions`).
2. Start the local file server: `tools/serve.sh` (serves this folder at http://127.0.0.1:8765/).
3. Install the helper: open http://127.0.0.1:8765/scaffold/game-helper.user.js and let Tampermonkey install it (or let the agent load it with a script tag).
4. Open the game in a fresh browser profile or clear its saved data for a fresh start.
5. Tell the agent, for example: *"Play Universal Paperclips in the browser to the end, as well and as fast as you can, with as little help from me as possible. Follow SKILL.md and RULES.md in this repository."*

## The helper (`scaffold/game-helper.user.js`)

It only reads the page and presses on-screen controls; it never calls the game's functions or changes its data. Everything lives under `window.__helper`:

| Call | What it does |
|---|---|
| `beat(note)` | heartbeat; the panel shows its age |
| `report()` | new, gone and changed elements since the last report (the first call lists the whole screen), controls available for the first time, new alerts (each reported once while it lasts), targets saved up to, triggers that ended or end soon, errors, local time |
| `inventory()`, `snapshot()` | every visible control and number with its trend; a compact text version for the reviewer |
| `val(key)`, `text(key)` | the live value (or raw text) of a number on screen, for use inside triggers |
| `seriesOf(key)`, `rate(key, sec)` | a number's recent history; its change per second since the last drop (a spend) |
| `mute(keyOrLabel, minutes)`, `unmute(...)` | silence alerts about a number or control that are understood (the score rising, a control used only now and then) |
| `saveFor(key, target)`, `saving()` | saving a number on purpose: no rising alert until the target, then a `saved` event |
| `trigger(name, {when, act, everyMs, maxPerMin, maxTotal, minutes, owner, pool, keep, dryFirst})` | a bounded, logged reflex (default lifetime 2 hours; the first firing only logs); `owner` is a name or the list of controls it presses, and owner lists may not overlap; triggers spending a shared `pool` act only while it stays above their `keep` |
| `once(target, spec)` | press a control once, as soon as it is enabled |
| `untrigger(name)`, `triggers()`, `triggerLog(name)` | stop one; list them with their end time; a trigger's last 30 actions |
| `click(target)` | press one control by `#id` or label; refuses the never-list; honours dry run |
| `gate(label, {times})` | an irreversible step: backup, exactly one enabled match, one press, logged |
| `set('never', [...])`, `set('dryRun', true)` | labels nothing automatic may press; log instead of press |
| `backup(label)`, `backups()`, `stopAll()`, `logBuf` | save copy, list, stop the helper's own timers, the log |

Alerts: `rising` (a number rose in most steps for 2 minutes: a pile, or an idle resource), `emptying` (a number falls steadily and reaches 0 within a minute), `idle-control` (a control has been available for 2 minutes and nobody pressed it). Muted numbers, numbers being saved below their target, and controls and pools owned by a running trigger raise none. Thresholds are in `DEFAULTS` at the top of the file.

## Tests

`node tests/test.js` runs the unit tests of the helper's pure functions (number parsing, label matching, the never-list, the screen diff, trends, alerts with muting and steady declines, the pool budget). The browser side was checked on the live game page (report, inventory, snapshot, heartbeat, the never-list, trigger limits and ownership, the gate's dry run), and the rules were tried in two short runs by fresh agents with no knowledge of the game: version 1.0 with Sonnet (12 minutes, 19,900 clips) and version 1.1 with Fable (15 minutes, 34,200 clips, with a model of how the game's numbers relate, measured and checked against predictions). Version 1.1 answered the first trial (noisy alerts, triggers that ended silently, several triggers draining one resource, a missing live-value reader, a routine too heavy for bursts of new elements); version 1.2 answers the second (a conflict between "buy multipliers at once" and "payback first", alerts unaware of triggers and saving, enabled/disabled flicker, rates averaged across spends, no one-shot helper, an empty first report, UTC times, sparse trigger logs, a dry run nobody did, the reviewer too late, and reading the game's source blocked in the page).

## Files

- `SKILL.md`: the entry point (how to start).
- `RULES.md`: the rules: before the first click, every round, goals, noticing, experiments, automation, idle resources, irreversible steps, the second opinion, working with the person, technical notes.
- `prompts/loop-prompt.md`: the one-minute check prompt and how to schedule it.
- `prompts/reviewer-brief.md`: the brief for the scheduled reviewer subagent.
- `NOTES-TEMPLATE.md`: the notes file the agent keeps during a run.
- `scaffold/game-helper.user.js`: the game-agnostic helper userscript.
- `tests/test.js`: unit tests for the helper.
- `tools/serve.sh`: local server for installing or loading the helper.
