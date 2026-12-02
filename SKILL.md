---
name: claude-needs-a-hobby
description: Play and optimize a browser game through browser tools while a person watches and suggests: observe a changing interface, test hypotheses one change at a time, find hidden caps and rotating bottlenecks, write safe click-only userscripts (Tampermonkey) for fast reflexes, schedule a recurring check so the agent stays attentive, and handle irreversible steps deliberately. Includes a complete worked run of Universal Paperclips (from the first clip to the last, with measured numbers, scripts and mistakes). Use when asked to play, automate, optimize or explain a browser game or any live web UI with a look-test-adjust loop.
---

# Claude needs a hobby

A skill for playing an unfamiliar browser game well, learned by playing Universal Paperclips from the first clip to the final 30 septendecillion with a person watching.

## How to start

1. Read `AGENT_BRIEFING.md` (the working rules for any game): what you may and may not touch, how to look at the screen every round, how to test, how to think about bottlenecks, how to write safe scripts, and the generic lessons from a full run.
2. If the game is Universal Paperclips, read `PLAYBOOK.md`: the route on one page, the rules that held in every stage, stage-by-stage numbers and levers, the ending, recipes, mistakes and a faster route. `docs/run-log.md` has the chronological notes behind it.
3. Install the userscript (`README.md`) for the fast layer, and schedule the recurring check from `scripts/check-prompt.md` so you keep acting between prompts.

## The method in six sentences

- The person watches and gives ideas; treat each as a hypothesis, test it against the screen, and answer honestly, including when your own setup was wrong.
- Start every round with an inventory of everything visible (`__pcbot.inventory()`), then read stocks and rates, not just output.
- Find what the output is capped by: a flat result means a hidden cap, a pile means the next stage is the limit, and the limit rotates after every fix.
- Change one thing at a time, measure a per-unit metric over a short window, keep or revert by a rule written in advance.
- A script only reads the screen and presses buttons, keeps its timers in a registry, matches names exactly, and refuses irreversible steps by itself.
- Irreversible steps are separate and announced: back up the save, cancel scheduled loops, press one button, read the result.

## What is where

- `paperclips.user.js`: the userscript (stage 1 to 3 modules, `inventory()`, never-buy list); `tests/test.js` (12 unit tests, `node tests/test.js`); `tools/serve.sh`.
- `scripts/`: `check-prompt.md` (recurring check), `stage3-helpers.js` (safe point moves, per-unit measurements, stocks, Think test, honor to Max Trust), `factory-boost.js` (guarded Factory dial), `tournament-log.js` (matrix and standings recorder), `swarm-slider.js`, `tournament-collector.js`.

Use the userscript as a template for other games: parameterized thresholds, exact-name matching, a timer registry, logged decisions, and irreversible actions kept out of every automatic list.
