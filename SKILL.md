---
name: claude-needs-a-hobby
description: Play Universal Paperclips (or another browser game) through browser tools while a person watches, in one of two modes the agent must settle first - Optimized (with the full strategy, measurements and game-specific userscript from two complete runs) or Discovery (learning the game from scratch with only generic rules and a game-agnostic helper). Covers the one-minute check loop and heartbeat, noticing what appears on screen, goals and the late resource, idle audits, experiments, bounded triggers for fast reflexes, a notes file, a scheduled reviewer subagent, and irreversible steps. Use when asked to play, learn, automate or optimize a browser game or a similar live web UI.
---

# Claude needs a hobby

There are two ways to play. **Before anything else, settle which one.**

## Step 0: choose the mode (not optional)

- If the person has named a mode, use it.
- If not, ask them, in one short question, before you open any other file or the game:
  1. **Optimized:** play as well and as fast as possible with everything learned in earlier runs: the full strategy, measured numbers, a game-specific userscript and controllers. Expect few interventions from the person; the interest is in the speed and the narration.
  2. **Discovery:** learn the game from scratch, as a first-time player. Only generic rules and a helper that knows nothing about the game; the earlier runs' material is off limits. The interest is in how well the agent learns by itself.
- If you cannot ask (no person available), choose **Discovery**: it is the one that cannot be undone. Once you have read the strategy, you cannot unread it.

Say which mode you are in at the start of your first narration, and stay in it for the whole run.

## Both modes

- **Schedule the one-minute check loop before the first click** (`CronCreate` with `* * * * *`, confirm with `CronList`). Without it you are not watching between messages; this is the one thing the person cannot fix later.
- Read `RULES.md`: the routine of every round, goals, noticing, experiments, automation, idle audits, irreversible steps and the scheduled reviewer. It is the same in both modes.
- Keep a notes file from `NOTES-TEMPLATE.md`, and spawn the reviewer from `prompts/reviewer-brief.md` on schedule.

## Discovery mode

Read `DISCOVERY.md` next and respect its **spoiler fence**: besides the files it lists (`RULES.md`, `NOTES-TEMPLATE.md`, `prompts/loop-prompt.md`, `prompts/reviewer-brief.md`, `scaffold/game-helper.user.js`, `tests/helper-test.js`, `tools/serve.sh`), open nothing else in this repository and no git history. Use `prompts/loop-prompt.md` as the loop prompt and the helper (`scaffold/game-helper.user.js`) as your only script; make sure the game-specific userscript is not running.

## Optimized mode

Everything in the repository is available:

- `STRATEGY.md` first: the route, with measured numbers from both runs, the commands, the risks and the timeline.
- `AGENT_BRIEFING.md` (the lessons behind the rules, with examples), `PLAYBOOK.md` (rules that held, recipes, mistakes), `docs/` (the causal map, script parameters, the chronological run log).
- `prompts/loop-prompt-paperclips.md` as the loop prompt (a common part plus one section per stage of the game).
- `paperclips.user.js` (the game-specific userscript, 30 unit tests in `tests/test.js`), `scripts/stage3-helpers.js` (controllers for the later stages), and the generic helper `scaffold/game-helper.user.js` alongside for new triggers and the reviewer's snapshot. Installation: `README.md`.
