---
name: claude-needs-a-hobby-generic
description: Rules and a game-agnostic helper for an agent that plays a browser game it does not know (written for Universal Paperclips) through browser tools, with as little help from the person watching as possible. Covers the one-minute check loop and heartbeat, noticing what appears on screen, goals and the late resource, idle-resource audits, experiments, automating reflexes with bounded triggers, irreversible steps, and a scheduled reviewer subagent. Use when asked to play, learn or optimize a browser game or a similar live web UI.
---

# Claude needs a hobby (generic rules)

How to start:

0. **Schedule the one-minute check loop before the first click** (`prompts/loop-prompt.md`; `CronCreate` with `* * * * *`, confirm with `CronList`). Without it you are not watching between messages, and that is the one thing the person cannot fix later.
1. Read `RULES.md` once: sections 0 and 1 are the start and the routine of every round, the rest explains how.
2. Load `scaffold/game-helper.user.js` into the game page (Tampermonkey or a script tag; `README.md`). Call `__helper.beat()` and `__helper.report()` at every check.
3. Copy `NOTES-TEMPLATE.md` to a notes file and keep it current.
4. Every 15 minutes, at every phase change and after every intervention by the person, spawn a reviewer with `prompts/reviewer-brief.md`.

The game itself is not explained anywhere on purpose: learning it from the screen (and, if useful, from the game's own JavaScript, read-only) is the task.
