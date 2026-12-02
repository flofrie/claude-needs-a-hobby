# Recurring check prompt (for CronCreate or /loop)

An agent only acts while a turn is running; between turns nothing watches the game. Schedule a recurring check that re-invokes you:
`CronCreate` with cron `*/3 * * * *` (smallest step one minute; fires only when you are idle; session-only; expires after 30 days), or the user types `/loop 3m <prompt>`.
Replace `<TAB_ID>`, keep only the stage section that applies, and edit the "pending decisions" line. Put the irreversible-step rules in the prompt itself: every wake-up starts with little memory.
**Cancel the loop before the ending** (see PLAYBOOK.md section 5): a routine that buys affordable projects would press the endgame choices.

## Common part

```
Game check (Universal Paperclips, tab <TAB_ID>; if invalid call tabs_context_mcp). Calls under 30 s, no unbounded loops. The user may be away: act on what you learned, keep things in balance.
0) FIRST run __pcbot.inventory() (or read the whole page) and write one line for every NEW or CHANGED element and every project: what it is, what it might do, act or not. Dial flicker from a balancing module is normal.
   Read every project's cost (creativity, ops, Yomi, honor, clips) and plan which resource gates the next one. Re-read __pcbot.cfg.projects.prio: only things you want bought NOW (names change after each purchase: use regex entries; never leave a cheap project that spends a resource saved for a better one).
1) Alive check (two clip readings a few seconds apart), __pcbot exists, swarm status Active.
2) Read the stocks and the rates (available matter, acquired matter, wire, drone and factory counts). Stock at 0 with output matching its feed = feed-limited. Stock piling with flat output = the stage after it is the limit (factories before drones).
3) One change at a time, wait 250 ms between lowering and raising a design point, measure 10-15 s, keep if the per-unit metric (clips per probe) rises, revert if not. Never zero Speed, Navigation or Wire. Allocation used = total.
4) Pending decisions: <e.g. "the Emperor of Drift choice and every Disassemble step need the user's explicit yes">.
5) Write learnings to PLAYBOOK.md and commit. Report only what changed or needs the user, in 3 lines or fewer.
```

## Stage 2 additions
```
Spend controller (stage2.mode 'spend'): power first, then harvesters and wire drones in step, then factories; factoriesFirst once matter is gone. Space Exploration needs 120,000 ops, 10,000,000 MW-seconds of stored power and 5 octillion unused clips.
```

## Stage 3 additions
```
Discovery = probes x Speed x Navigation (both above 0). Replication is the strongest growth dial, Hazard saturates near 9, Combat keeps drifters under ~10% of probes and victories dominant (honor). Keep Harvester and Wire drone counts within ~1.5x (swarmBalance module) or the swarm disorganizes (press Synchronize the Swarm, 5,000 Yomi).
Wire stock building with clips per probe falling = factories are the cap: one free design point on Factory with a guard loop (scripts/factory-boost.js).
Think slider: measure clips per probe at 0 and at the current slider every round (scripts/stage3-helpers.js thinkTest); lower it if the ratio is below 0.9; never 200.
Honor -> Max Trust: when honor >= the cost (91,118), press btnIncreaseMaxTrust once, buy Probe Trust with Yomi, allocate each point one at a time and measure. Yomi gates honor projects and trust points: win tournaments (scripts/tournament-log.js records matrices and standings).
Exploration: log the % each round; time to 100% = ln(100/explored)/growth. Stop balancing/tuning modules when matter is gone.
```
