---
name: claude-needs-a-hobby
description: Play an unfamiliar browser game well through browser tools. Covers how to observe a changing interface, test hypotheses, write safe click-only userscripts (Tampermonkey) for fast reflexes, and stay inside rules such as not touching game code or state. Includes a worked userscript for Universal Paperclips. Use when asked to play, automate or optimize a browser game, or to run a look-test-adjust loop on any live web UI.
---

# Claude needs a hobby

The session is a collaboration: the user watches you play and gives ideas and suggestions, which you test as hypotheses. Read `AGENT_BRIEFING.md` first. It holds the working rules: what you may and may not touch, how to look at the interface, how to test, how to think about the whole system, and how to write scripts.

For a persistent fast layer, install the userscript described in `README.md` (`paperclips.user.js`, a Tampermonkey script that only reads visible UI and clicks on-screen buttons). Use it as a template for other games: parameterized thresholds, exact-name matching, timers kept in a registry, logged decisions, and irreversible actions kept out of automatic lists.

Two layers: the script is the fast reflex layer, you are the slow judgment layer that reads the log, explores new elements and changes parameters.
