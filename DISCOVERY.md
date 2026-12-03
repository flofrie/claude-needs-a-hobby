# Discovery mode

In this mode the agent learns Universal Paperclips from scratch: it gets rules for how to learn, notice, decide and automate, plus a helper script that knows nothing about the game, and discovers everything else by playing. It is the same setup as the `generic-rules` branch, which tried it with two fresh agents (Sonnet and Fable).

## Spoiler fence

Everything an agent in this mode may read:

- `DISCOVERY.md` (this file), `RULES.md`, `NOTES-TEMPLATE.md`
- `prompts/loop-prompt.md`, `prompts/reviewer-brief.md`
- `scaffold/game-helper.user.js`, `tests/helper-test.js`, `tools/serve.sh`
- the game's own JavaScript files, served with the page (read-only)

**Do not open anything else in this repository**: not the README beyond its first section, not `STRATEGY.md`, `PLAYBOOK.md`, `AGENT_BRIEFING.md`, `docs/`, `scripts/`, `paperclips.user.js`, `tests/test.js`, `prompts/loop-prompt-paperclips.md`, and not the git history. They contain the full solution from earlier runs. No guides, wikis or speedrun material from the web either.

## What the agent is told about the game

Only the technicalities:

- It is a browser game at https://www.decisionproblem.com/paperclips/index2.html, played through browser tools (Claude in Chrome).
- Elements appear on the page over time: buttons, numbers, sliders, panels, messages. Most of them are not there at the start.
- The page keeps its progress in the browser's local storage; reloading continues where it was.
- Tampermonkey is installed, so the agent can run its own userscripts in the page, and a starter helper is provided.

## Setting up a run

1. Install the [Claude in Chrome](https://claude.ai/chrome) extension and Tampermonkey in Chrome (recent Chrome versions may need "Allow User Scripts" for Tampermonkey on `chrome://extensions`).
2. **Disable the Paperclips userscript** (`paperclips.user.js`, "Paperclips helper") in Tampermonkey if it is installed: it knows the game and would play along.
3. Start the local file server: `tools/serve.sh` (serves this folder at http://127.0.0.1:8765/).
4. Install the helper: open http://127.0.0.1:8765/scaffold/game-helper.user.js and let Tampermonkey install it (or let the agent load it with a script tag).
5. Start from a fresh game: a fresh browser profile, or clear the game's saved data (back it up first if you want to keep it).
6. Tell the agent, for example: *"Play Universal Paperclips in the browser to the end, as well and as fast as you can, with as little help from me as possible. Use the discovery mode of the claude-needs-a-hobby skill."*

## How a run works

The agent plays and narrates what it does and why; the person watches and can ask or suggest anything at any time. The goal is that the person hardly needs to. `RULES.md` puts a few things first:

1. **A one-minute check loop, scheduled before the first click** (`prompts/loop-prompt.md`). A heartbeat in the helper's panel shows how long ago the agent last checked in (red after 3 minutes).
2. **Code notices, the agent explains.** The helper lists what is new, gone or changed on screen and raises alerts (a number piling up, a stock about to run out, a control nobody has pressed). For each, the agent writes down what it is, why it might be there and what it will do with it.
3. **One notes line every round:** the next gate, the resource that is late for it, what is idle, what comes next (`NOTES-TEMPLATE.md`).
4. **Reflexes in triggers, judgement with the agent.** Anything that must react faster than a minute or repeat hundreds of times becomes a bounded, logged trigger with one owner, and shared resources get a priority order with reserves.
5. **Irreversible steps are asked for**, every time, and then pressed once through a gate that backs up the save first.
6. **A scheduled second opinion.** About 5 minutes in, then every 15 minutes, at every new screen section and phase change, and after every intervention, a reviewer subagent with no browser access reads a text snapshot and the notes, and names what is being neglected (`prompts/reviewer-brief.md`).

The helper's calls are listed at the top of `scaffold/game-helper.user.js` and in `RULES.md`.
