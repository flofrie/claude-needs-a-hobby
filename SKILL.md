---
name: claude-needs-a-hobby
description: Play and optimize a browser game through browser tools while a person watches and suggests: set up a recurring check first so the agent keeps watching between messages, observe a changing interface, test hypotheses one change at a time, find hidden caps and rotating bottlenecks, write safe click-only userscripts (Tampermonkey) for fast reflexes, keep a notes file, get a scheduled second opinion from a reviewer subagent, and handle irreversible steps deliberately. Includes two complete runs of Universal Paperclips (5.5 hours with many hints, then 2 h 22 with a strategy and few hints), the strategy, a game-specific userscript, a game-agnostic helper and controllers that let an agent play it nearly by itself. Use when asked to play, automate, optimize or explain a browser game or any live web UI with a look-test-adjust loop.
---

# Claude needs a hobby

A skill for playing an unfamiliar browser game well, learned by playing Universal Paperclips from the first clip to the final 30 septendecillion twice with a person watching: once to learn it (about 5.5 hours), once as a speed run (about 2 h 22). The game-agnostic part was then tried by fresh agents on the `generic-rules` branch.

## How to start

0. **Schedule the recurring check before the first click** (`prompts/loop-prompt.md`: `CronCreate` every minute, confirm with `CronList`, `__pcbot.beat()` at every check). This is the one thing the person watching cannot fix later: without it the agent is not there between messages.
1. Read `RULES.md` (the generic rules, the same on both branches) and `AGENT_BRIEFING.md` (the lessons behind them, with examples).
2. If the game is Universal Paperclips, read `STRATEGY.md`: the route with measured numbers from both runs, stage by stage, the commands, the risks and the timeline. `PLAYBOOK.md` has the rules that held, recipes, mistakes and what the second run changed; `docs/run-log.md` the chronological notes.
3. Install the userscript and the helper (`README.md`); load `scripts/stage3-helpers.js` into the page when stage 2 starts.
4. Keep a notes file from `NOTES-TEMPLATE.md`, and spawn the reviewer from `prompts/reviewer-brief.md` on schedule.

## The method in seven sentences

- Keep watching: a one-minute loop, a heartbeat, one notes line per check, and each round an audit of what is idle (money, Yomi, creativity, a module switched off, a watcher that should be off).
- The person watches and gives ideas; treat each as a hypothesis, test it against the screen, and answer honestly, including when your own setup was wrong. A scheduled reviewer does part of that job when nobody is watching.
- Start every round with what is new on screen, then read stocks and rates, not just output.
- Find what the output is capped by: a flat result means a hidden cap, a pile means the next stage is the limit, and the limit rotates after every fix.
- Change one thing at a time, measure a per-unit metric over a short window, keep or revert by a rule written in advance; probe unknown effects cheaply before spending big on them.
- A script only reads the screen and presses buttons, keeps its timers in a registry, matches names carefully, reads live values, has a time limit and a log, and refuses irreversible steps by itself.
- Irreversible steps are separate and announced: back up the save, press one button, read the result.

## What is where

- `paperclips.user.js`: the Paperclips userscript 0.3.0 (stage 1 to 3 modules, the quantum clicker, computed tournament pick, investment withdraw helper, gate runner, `ending()`, heartbeat, milestone log, dry-run mode); `tests/test.js` (30 unit tests).
- `scaffold/game-helper.user.js`: the game-agnostic helper (screen report and alerts, bounded triggers with owners and shared pools, `once()`, `saveFor()`, snapshot for the reviewer); `tests/helper-test.js` (12 unit tests). `tools/serve.sh` serves both.
- `prompts/`: `loop-prompt.md` (the loop, per stage), `reviewer-brief.md` (the scheduled second opinion). `NOTES-TEMPLATE.md`.
- `scripts/`: `stage3-helpers.js` (stage 2/3 controllers: slider by wire stock, Think to a memory target, clip guard, growth breakdown, honor loop; plus allocation, safe point moves, win rate), `factory-boost.js`, `tournament-log.js`, `swarm-slider.js`, `tournament-collector.js`.
