# Recurring check prompt (for CronCreate or /loop)

An agent only acts while a turn is running; between turns nothing watches the game. Schedule a recurring check that re-invokes you:
`CronCreate` with cron `*/2 * * * *` (smallest step one minute; fires only when you are idle; session-only; expires after 30 days), or the user types `/loop 2m <prompt>`.
Replace `<TAB_ID>`, keep the stage section that applies (update it at each stage change), and fill in the current gate. Every wake-up starts with little memory of the conversation, so the rules that matter are in the prompt itself. The strategy is in `STRATEGY.md`; the ladder table there is the reference for "the current gate".

## Common part

```
Game check (Universal Paperclips, tab <TAB_ID>; if invalid call tabs_context_mcp). Calls under 30 s, no unbounded loops. Unassisted speed run by the game clock, with narration.
Pre-approved irreversible steps (do them via `await __pcbot.gate('<exact name>')`, which backs up first): Release the HypnoDrones, Space Exploration,
Adversarial Cohesion, the Emperor messages, Reject, every Disassemble step, Make Paperclip x100. Never: Quantum Temporal Reversion, Accept.
0) __pcbot.inventory(): one line for every NEW or CHANGED element and every project (what it is, what it might do, act or not).
1) Name the CURRENT GATE from STRATEGY.md section 7 and the resource that is late for it. Point every flexible resource at it.
   Re-read __pcbot.cfg.projects.prio: only the next intended purchase(s); names that change after each purchase need regex entries.
2) Alive check (two readings), __pcbot exists, swarm Active (stage 2/3), no module errors in __pcbot.logBuf.
3) Stocks and rates, not only output: the stock that piles up or runs out names the limit. One change at a time, measure 10-15 s, keep or revert.
4) Narrate: what you did and why, the chain behind it ("X multiplies Y by k, so ..."), and the alternatives when two options are close. A fuller note at each milestone with __pcbot.milestones().
5) Abort/revert: output down >50% for >30 s, a stock running out, a repeating module error -> undo the last change, say so.
6) Write new measurements to PLAYBOOK.md / STRATEGY.md and commit. Keep the report short.
```

## Stage 1 additions
```
Modules: wire (mode 'cycle'), compute, trust (prefer 'plan': [[5,1],[5,10],[5,35],[41,59]]), projects, price, clippers, marketing, tournaments (smartPick), investUp, invest after Algorithmic Trading.
Chain: creativity to 250 (Donkey Space -> Strategic Modeling) and the Compute engine (8 chips) -> continuous tournaments -> CEV -> Cure + Baldness -> Global Warming, World Peace, Full Monopoly.
Money: demand multipliers first (Hypno Harmonics, Hostile Takeover, Full Monopoly); MegaClipper vs token: the shorter of the two clocks. Aim: 25 milestones + 8 tokens.
Release only when: trust 100, HypnoDrones owned, 20k creativity and ~86k Yomi banked, Tóth Sausage Conjecture owned, split 41 processors / 59 memory.
```

## Stage 2 additions
```
Modules: stage2 (mode 'spend', factoryTargets [10,20,50]), trust (prefer 'auto', memTarget 125), tournaments, compute, projects.
Unlock chain first (Tóth Tubule, Power Grid, Nanoscale Wire, both drones, Clip Factories). Momentum at 30 farms; power must never fall short (check supply >= demand after purchases).
Factories 10/20/50, drones 200/500/5k/50k; Adversarial Cohesion (50k Yomi) and Supply Chain (1e21 clips) are the quadratic steps. Harvester/wire count ratio <= 1.5.
Gifts: `await __pcbot.burst(60)` only when drones are not the limit. Space Exploration: `__pcbot.seReady()`; Disassemble All factories only if unused clips are short.
```

## Stage 3 additions
```
First: Reboot the Swarm, Elliptic Hull, Probe Trust with banked Yomi, Entertain the Swarm, bursts to 300-600 processors.
Allocation: target = __pcbot.api.growthAllocation(points, {elliptic, speed: 2, nav: 1, combat: 2..3}); apply with __s3.applyAllocation(target) (scripts/stage3-helpers.js).
Keep wire drones >= 1.25*sqrt(Rep*probes), harvesters >= sqrt(Rep*probes) with one-point bursts; guarded Factory point when wire piles up.
Honor: Combat after the first battle; OODA Loop and Name the battles at 10M combat losses; __s3.winRate() at Combat 4/6/8; __s3.honorStep() (Max Trust when affordable, Monument before Threnody).
Drifters < 10% of probes. Log exploration %; ETA = ln(100/explored)/growth. Before the ending: ops >= 200k before Disassemble Quantum Computing; cancel this loop only after the last clip.
```

Limits: the smallest interval is one minute; jobs run only while the session is idle and can start up to half a period late; jobs live only in the session and expire after 30 days. Cancel with `CronDelete`.
