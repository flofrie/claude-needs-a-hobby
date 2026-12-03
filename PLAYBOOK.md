# Playbook: Universal Paperclips

What worked, what did not, and the numbers behind it, from the first complete run (start to the final paperclips, about 5.5 hours) played through browser tools with a person watching and suggesting; section 12 adds what the second run (about 2 h 22) changed. Numbers depend on scale and on the choices made, so treat them as starting points and re-measure. The order in which things were learned, with every wrong turn, is in [docs/run-log.md](docs/run-log.md). **For the next run, start with [STRATEGY.md](STRATEGY.md)** (the speed strategy derived from the game source and this playbook). General rules for any game are in [AGENT_BRIEFING.md](AGENT_BRIEFING.md). The causal map is [docs/dynamics.md](docs/dynamics.md); how to choose script parameters and stop points is [docs/script-parameters.md](docs/script-parameters.md).

## 0. The route on one page

| Phase | What you do | What gates the next phase | Irreversible step |
|---|---|---|---|
| Stage 1 (market) | Make clips, set the price, buy wire and clippers, spend Trust on Processors and Memory, run projects, quantum Compute, tournaments, investments. | Project "HypnoDrones" (70,000 ops), then "Release the HypnoDrones" (100 Trust). | The release. |
| Stage 2 (Earth) | Build solar farms, factories, harvester and wire drones. Unused clips are the currency. About 6e27 g of matter. | Project "Space Exploration": 120,000 ops, 10,000,000 MW-seconds of stored power, 5 octillion clips. | Space Exploration. |
| Stage 3 (space) | Von Neumann probes: a design panel with Probe Trust points, drifters (value drift), combat, honor. | 100% of the universe explored. | The Emperor of Drift choice. |
| Ending | Message chain, then "Accept" (new universe) or "Reject" (eliminate drift), then a chain of "Disassemble ..." steps, then the last paperclips by hand. | Total reaches exactly 30 septendecillion (3.0e55). | Every step. |

Clip rate during stage 3 in this run: about 3e33 per second (factory-capped) -> 1.9e36 (Navigation and Speed) -> 1e38 -> 2e39 -> 1e44 (factory fix) -> 4e44, then 100% explored in about three minutes of exponential growth.

## 1. Rules that held in every stage

1. **Find what the output is capped by.** A flat result across a parameter sweep means a hidden cap, not "this lever is free". Twice, a pile of material (matter, then wire: 1.6e37 inches) meant the next stage (factories) was the cap and I kept feeding the wrong end.
2. **The limit rotates.** After you fix one stage, test every other stage again. In stage 3 it went harvesters -> wire -> factories -> discovery (Speed x Navigation) -> factories again, several times. A stock at 0 with output matching its feed rate means the feed is the limit; a stock piling with output below the feed rate means the stage after it is the limit.
3. **Read stocks, not only rates.** Output can look fine while a stock runs down (the matter that was about to run out in two minutes with nothing coming in).
4. **Compare per-unit metrics when growth is exponential.** Clips per second hides every change under 1.5 percent per second growth. Use clips per probe, or the log-growth rate (ln(b/a)/dt), over 8 to 15 second windows.
5. **One change at a time, with a revert rule.** Never combine two risky moves (Navigation to 0 and a Factory point halted production to zero). Move one point, wait 250 ms between lowering and raising (the game updates button states on its own tick; raising too fast leaves a point unallocated), measure for 10 to 15 seconds, keep or revert.
6. **Never zero a feed dial** (Speed or Navigation for discovery, Wire for wire drones) without a plan and a way back.
7. **Priority lists are standing orders.** An old entry (Strategic Attachment, 175,000 creativity) was bought automatically and spent the creativity saved for something better. After every goal change, re-read the list and keep only what you want bought now. Names change after each purchase ("Threnody for the Heroes of Acre 1", then "... of The Nile 1"), so use patterns such as `{re:'^Threnody for the Heroes of'}`.
8. **Milestones are worth far more than efficiency.** One Max Trust purchase gave about 10 times the output at once and raised the growth exponent. Spend effort on whatever gates the next project (creativity, Yomi, honor, operations), not on shaving a few percent.
9. **Re-measure costs when scale changes by 10x.** Think (the swarm's Work/Think slider) cost 100% of production with a small swarm and nothing with a huge one, and then cost real production again when wire was the only buffer.
10. **Look at the whole screen every round.** `__pcbot.inventory()` lists new, gone and changed elements and the project list. Most missed gains (affordable projects, a new design dial, "Entertain the Swarm", the Combat dial, the Synchronize button) were visible for minutes.
11. **Bulk loops need a stop condition and a target count.** A battery loop without one bought 5,300 towers (about 3e20 clips). A single tool call must stay under about 30 seconds; start long work in the background and read it in short calls.
12. **Irreversible steps are separate, announced, backed up.** Back up the save, state what the step does, press exactly one button, read the result before the next.

## 2. Stage 1 (market): what I know (early part of the run, less measured)

- Price and demand: demand is elastic (above 1), so a lower price raises revenue up to a point. Use the RevTracker's average revenue rate, not your own estimates.
- AutoClippers versus MegaClippers: compare output per dollar. Costs rise about 8% per unit. Do not buy AutoClippers when MegaClippers deliver more per dollar. A ratio rule ("buy when cost x ratio <= wealth") beat a fixed timer.
- Trust is spent on Processors and Memory (Memory raises the operations cap by 1,000 each). Sources: clip milestones and money/creativity projects (Goodwill, Hostile Takeover, Full Monopoly, Global Warming).
- Operations are spent on projects and tournaments; creativity accrues only while operations sit at the cap.
- Yomi comes from strategic-modeling tournaments (cost operations; newer strategies paid more). The investment engine (risk Low/Medium/High, all-or-nothing deposit and withdraw) turned idle money into more clips; engine upgrades cost Yomi.
- Quantum Compute: clicks add operations above the cap (positive when a qChip's opacity is rising); the overflow decays back to the cap in about 8 seconds, so spend it quickly. A script clicking at 15 ms reached 50,000 operations.
- Projects: match by exact name. A loose pattern matched "Release the HypnoDrones" and released it by accident; the game was recovered from a save. The script now has a never-buy list.
- The stage-one modules (wire, price, units, invest) are ports of scripts that ran before the userscript existed and have not been tested live.

## 3. Stage 2 (Earth)

- Output was wire-limited long before factories mattered: +10 wire drones tripled clips per second; +100 of each kind of drone gave 2.9x. Drone cost roughly doubles per 100 units, so compare gain per round with cost.
- Power: factory 200 MW, drone 1 MW, farm about 50 MW. Performance is production divided by consumption; when power-limited only farms help. Battery Towers (10,000 each) only buffer a surplus.
- The spend controller (`stage2Spend`): power first, then harvesters and wire drones in step, largest affordable batch whose power need is covered, then factories. Once matter is gone, `factoriesFirst`.
- Projects that gave the big jumps: Spectral Froth (+200% wire), Momentum, Upgraded Factories (80,000 ops, 100x factories), Swarm Computing (36,000 Yomi), Drone flocking: collision avoidance (80,000 ops, drones 100x), Hyperspeed Factories (1000x), Drone flocking: alignment (1000x), Adversarial Cohesion (each drone doubles the flock: matter 5.9e27 -> 0 in about two minutes).
- Operations above the cap come only from Compute spikes, so ops-priced projects were caught by a 50 ms project loop.
- Gate to stage 3: Space Exploration needs 5 octillion unused clips. The clips came from letting factories convert the remaining wire, then pressing "Disassemble All" on the factories (its tooltip showed the refund: +3.4 octillion clips). Stored power (10,000,000 MW-seconds) needs the Battery Towers; about 1,100 were enough (I bought 5,300 by mistake).

## 4. Stage 3 (probes)

### 4.1 The design panel (a budget of Probe Trust points over eight dials)

- Probe Trust is bought with Yomi (500 for the first, about 26,800 for the 14th, then roughly +3,700 each). Max trust starts at 20.
- Dials: **Speed** and **Exploration (Navigation)** set how fast matter is discovered (discovery is proportional to probes x Speed x Navigation; both must be above 0). **Self-Replication** drives births. **Hazard Remediation** reduces losses to hazards. **Factory / Harvester / Wire Production** make the probes build those drone types. **Combat** (after the Combat project) fights drifters. Speed also counts in combat after the OODA Loop project.
- Starting from 0 on Factory, Harvester and Wire, clips are frozen; one point each started production.
- **Growth dials** (measured as log growth of probes): Hazard 5 to 6 gave +0.39% per second, then +0.14, +0.17, +0.11 and 0.0 at 10, so Hazard saturates near 9. **Replication gave the most** and more per point as it rose (+0.86 at Replication 10, then +0.4 to +0.6 per point up to 18; growth 2.9% -> 6.5% per second). A Navigation point is only a flat 12 to 20% of discovery.
- Allocations that were good at each size (not universal): early (20 points) Speed 4, Nav 1 to 3, Replication 7 to 8, Hazard 3 to 4, Combat 4 to 6, one swing point on Harvester/Wire; at 38 points Speed 8, Nav 10, Rep 8, Hazard 5, Combat 6; the final sprint to 100% exploration Speed 6, Nav 5, Rep 18, Hazard 9, Combat 0.
- Do not use Factory dial points casually: it converts all available matter into factories (see 4.3).

### 4.2 Drifters, combat and honor

- Value drift turns a fixed share of the probe population (about 0.36% per second per probe) into drifters, independent of the launcher, Replication or the Think slider. Only killing them or outgrowing them helps. Launching probes by hand is irrelevant once Replication runs (40 per second against millions).
- With Combat 0 to 2 drifters outnumbered probes and the population collapsed (262M to 19M in under a minute). Combat 3 to 5 reversed it; at 100x more probes the same Combat is enough again. Check kills against new drifters whenever the population grows by 10x.
- Honor is a currency. Name the battles (225,000 creativity) makes battles named and enables it. A victory pays +200 and more with a streak (Glory); a defeat costs honor. "Increase Max Trust" costs 91,118 honor and gives +10 points (twice in this run: 20 -> 30 -> 40).
- Honor sources: battles (about +20 to +70 per second at Combat 4 to 6) and projects: Monument to the Driftwar Fallen (+50,000 honor for 125,000 creativity, 250,000 ops, 50 nonillion clips), Glory (200,000 ops, 30,000 Yomi), and the Threnody series (+10,000 each, price rising by about 10,000 creativity and 4,000 Yomi each time). After "Pancorbo 2" no further Threnody appeared.
- Ops cost exceeded the cap for Monument and Glory: send gifts to Memory (`trust.prefer 'memory'`) until the cap is high enough.

### 4.3 The regimes (what to look at and what to move)

| You see | Meaning | Lever |
|---|---|---|
| Available and acquired matter 0, clips match the discovery rate | Discovery-limited | Speed and Navigation (linear gain per point) |
| Acquired matter piling, clips flat | Processing limit | Wire (then Harvester) |
| Wire stock building, clips per probe lower than before | **Factories are the cap** | One free point on Factory with a guard loop (`scripts/factory-boost.js`): factories 7.3e11 -> 5.0e17 in under a second, clips x20 |
| Available matter at 0 and discovery 0 | Speed or Navigation at 0, or matter eaten by factories | Restore Navigation first |
| Swarm Disorganized, gift timer gone | Harvester and Wire drone counts badly out of balance | Balance the dials (`swarmBalance`), then press "Synchronize the Swarm" (5,000 Yomi) |

### 4.4 Swarm, Think, Processors, creativity

- The swarm is the drones the probes build. "Entertain the Swarm" (10,000 to 20,000 creativity) turns Bored to Active. Gifts give **gift points** (a separate counter, not Trust; the first run's notes called them Trust), each spent as +1 processor or +1 memory through the same buttons; the script chooses by `trust.prefer` (`'processor'`, `'memory'`, or `'auto'`: memory to a target, then processors). A typo once silently bought Memory.
- Creativity per second rises with Processors in steps, not a ceiling: 32 -> 20, 43 -> 33, 57 to 86 -> 50 (a plateau), 101 -> 105, 133 -> 141, 584 -> 910, 964 -> 1,625. The game source explains the steps: below ~97 processors creativity comes as +1 every ceil(400/speed) ticks (so the rate jumps when the ceiling changes); above that it adds speed/400 per tick. Rule out other causes (Compute, operations overflow, AutoTourney) before calling a plateau a cap: none of them mattered.
- Think costs production only when the drones working are fewer than discovery can use. Measure clips per probe at slider 0 and at the target: with about 1e15 drones of each kind, 0 to 180 all gave the same value (ratios 0.99 to 1.00); with a small swarm or no wire stock, Think stopped production. Never put the slider at 200 (zero work). While Think runs, factories burn the wire stockpile; with stocks at 0 and drones in excess, nothing is lost.
- Processors only matter while creativity-priced projects exist. After the last Threnody the list was empty and 2 to 9 million creativity sat unused. Limerick (cont.), 1,000,000 creativity, was the one thing it bought (no visible effect).

### 4.5 Yomi, tournaments and AutoTourney

- Yomi becomes the bottleneck for honor projects and Probe Trust (about 500 per second from tournaments with a fixed pick, against 2.5 creativity needed per Yomi).
- Tournament bonus by placing (Strategic Attachment, 175,000 creativity): win +50,000 Yomi, second +30,000, third +20,000, plus score x 2 x strategies beaten. The payoff matrix is visible on screen before and during a tournament (ids `aaPayoffH`... `bbPayoffV`, labels `hLabela`...), and standings list all eight strategies' scores whichever you pick. `scripts/tournament-log.js` records them. In this run the fixed pick (Beat Last) won only sometimes and the matrix-aware pick was set up but not finished.
- AutoTourney (50,000 creativity) starts tournaments by itself and does not slow creativity. Its toggle is `btnToggleAutoTourney`.

### 4.6 Exploration and the end of the stage

- The exploration percentage is the integral of discovery, so its growth exponent equals the probe growth rate. Time to 100% = ln(100 / explored) / growth. From 0.0004% at 4.6% per second the estimate was 270 seconds; pushing Replication to 18 (taking Combat and some Speed) raised growth to about 6.5% and it finished in about 3 minutes (growth reached 30% per second at the end).
- Stop the drone-balancing, probe-dial and tuner modules once matter is gone: factories kept converting unused clips into drones for no purpose.

## 5. The ending

1. At 100% a project "Message from the Emperor of Drift" appears. Reading it is one click per visible project (six parts), free. Then two options: **Accept** ("Start over again in a new universe") or **Reject** ("Eliminate value drift permanently"). Both are irreversible. This run chose Reject (the person wanted to see where it went; Accept is the same game again, to be played later with what was learned). What Accept leads to was not tested.
2. After Reject: probes total 0, the swarm turns Disorganized (Synchronize, then Entertain, changed nothing else), then a chain of "Disassemble ..." projects, each 100,000 ops and visible only after the previous: Probes, Swarm, Factories, Strategy Engine, Quantum Computing, Processors, and **Memory (171,000 ops, exactly what remains once operations stop regenerating)**. Keep operations at the cap until the Processors step.
3. After Memory: no operations, no creativity, no projects; only "Make Paperclip" and "Wire: 100 inches". 100 clicks make the total exactly 30,000,000,000,000,000,000,000,000,000,000,000,000,000,000,000,000,000,000 (30 septendecillion). The button then disables and the screen is empty.
4. Cancel any scheduled loop before the endgame (a routine check that buys affordable projects would press these). Back up before each step (`pc_backup_before_*` in localStorage).

## 6. Recipes (also as files in `scripts/`)

- **Move one design point safely:** lower X, wait 250 ms, raise Y; retry the press for a second or two if the button is disabled; verify the used total afterwards; measure 10 to 15 s. (`scripts/stage3-helpers.js`: `movePoint`.)
- **Growth and per-unit measures:** `ln(b/a)/dt` of the probe total; clips per second divided by the probe total. (`measure`.)
- **Honor to Max Trust:** when honor >= the cost, press `btnIncreaseMaxTrust` once, buy Probe Trust with Yomi (`btnIncreaseProbeTrust`) as far as it goes, allocate each point one at a time with a measurement (Navigation and Speed first while discovery-limited, Replication and Hazard for growth, Combat to keep drifters under ~10% and victories dominant). Points still unbought for lack of Yomi are not "unallocated": the panel shows total/max.
- **Factory boost:** `scripts/factory-boost.js`.
- **Think test:** `scripts/swarm-slider.js` (`thinkTest`).
- **Exploration ETA:** `ln(100/explored)/growth`.
- **Recurring check:** `prompts/loop-prompt-paperclips.md`.

## 7. Mistakes, with what they cost

| Mistake | Cost | Prevention |
|---|---|---|
| Loose pattern matched "Release the HypnoDrones" | Stage released early; recovered from a save | Exact names, never-buy list |
| Cleared all timers to stop my own | Game froze until reload | Timer registry |
| Left idle operations and affordable projects unbought | Many minutes of the biggest multipliers | Inventory every round |
| Priority list kept Strategic Attachment | About 170,000 creativity (19 min) | Re-read the list after each goal change |
| Battery loop without a stop | 5,300 towers, 3e20 clips | Target count in every bulk loop |
| Zeroed Speed and Navigation to "save" points | Discovery 0 for a while | Floors on feed dials |
| Fed the wire/harvester end while factories were the cap | A 10x output gap for tens of minutes | Rule 1 and 2 above |
| Drone imbalance (333:1) | Swarm disorganized, no gifts | Balance module, Synchronize |
| Combined Navigation 0 with a Factory point | Production halted | One change at a time |
| Typo `'processors'` for `trust.prefer` | All gifts went to Memory | Accept both spellings; read the log message |
| Tool calls over about 40 s | Timeouts, lost results | Background loops, short reads |
| Declared "ceiling at 50/s" from a plateau | Wrong advice for a while | Test beyond the plateau |
| Judged Think "free" from a short sample while a stockpile buffered it | Brief production loss | Compare per-unit metrics, check what buffers |

## 8. If playing again, faster

- Do the Replication/Hazard trade early and measure growth, not clips. Navigation only when discovery is the limit.
- Keep Harvester and Wire drone counts in step from the first probe; use the swarm balance module.
- Put one free point on Factory (with the guard) as soon as a wire stock builds.
- Start Think early and moderate while drones exceed need; check clips per probe each round. Get Processors only as far as creativity-priced projects exist.
- Plan honor and Yomi together: both gate Max Trust and the Threnode series; win tournaments (matrix-aware pick) instead of placing second.
- Keep a loop running (`prompts/loop-prompt-paperclips.md`) so nothing waits for a prompt, and cancel it before the ending.
- Take a backup before every irreversible step.

## 9. Not verified

- What Accept does and what a new universe keeps.
- The `units` module (withdraw, buy, redeposit) in a live run; run 2 used `PC.withdrawTo` by hand instead.
- The 0.3.0 changes in a live run: the seconds-based price thresholds with doubling steps, the marketing hold, `stage2.autoSwitch`, `PC.ending()` and the helper controllers were written from what run 2 did by hand, and are unit-tested but not yet played.
- (Verified in run 2: the stage-one wire, price, clippers, marketing, investUp and invest modules; the computed tournament pick; the Threnody series continues while all probe trust is allocated.)

## 10. Next run: what to develop (set by the person watching)

The overall strategy is now known, so the next run is for learning the early stages properly and for two skills that decide everything else:

1. **Setting parameters and stop points for scripts.** Derive each number from a measurement, give each loop a count/time cap and a metric guard, test with a dry run, and re-check when the scale changes by 10x. The method and the table of every module are in [docs/script-parameters.md](docs/script-parameters.md).
2. **Making the dynamics explicit: what hangs together and what causes what.** Before changing anything, find its chain in [docs/dynamics.md](docs/dynamics.md), name the upstream stock and the downstream stage, and judge the change on the metric one step downstream. The stage-1 hypotheses were replaced by source-derived formulas in STRATEGY.md section 2-3.

Stage-1 questions to answer with measurements: the revenue-maximizing price and how the controller should track it; when AutoClippers stop being worth it; Processors versus Memory by what a named project needs; investment return per risk level against the wire floor; which resource (operations or Trust) is late for the HypnoDrones gate; live tests of the stage-one modules. Also decide, with the person, whether to try **Accept** (a new universe) once the early stages have been relearned.

## 11. Corrections from the game source (read after the first run)

- Swarm gifts are gift points spent on processors or memory, not Trust.
- Quantum Compute adds the whole click value while below the cap; in the first run Compute was treated as a minor helper, but it is the operations engine. (Run 2 corrected the rest of this line: overflow above the cap does decay even with ten chips; the peaks reach about cap + 12k.)
- Strategic Modeling appears after Donkey Space (250 creativity); Hypno Harmonics after Catchy Jingle; the first stage-2 project (Tóth Tubule Enfolding) needs the stage-1 Tóth Sausage Conjecture.
- Name the battles does not add max trust directly; it switches honor on, and Increase Max Trust (91,118 honor, fixed) adds +10 points.
- Threnody is repeatable without a cap (creativity +10k and Yomi +4k per purchase). The first run's "no further Threnody after Pancorbo 2" was probably its trigger: it needs all probe trust allocated (used = max). (Run 2 confirmed it; its "Threnody for the Heroes of …" names change with each battle.)
- Total clips at the end are 3.0e55 (30 septendecillion), not 3.0e64.
- The tournament pick can be computed exactly from the matrix on screen; the userscript does it (+24% Yomi over the best fixed pick, +35% with Strategic Attachment).

## 12. The second run (about 2 h 22): what changed

The full route is now [STRATEGY.md](STRATEGY.md); the chronological notes are at the end of [docs/run-log.md](docs/run-log.md). The points that overturned earlier beliefs:

- **The loop comes first.** For the first quarter of an hour no recurring check was scheduled and no decision was made between messages. The userscript now has a heartbeat (`__pcbot.beat()`, shown in its panel).
- **The investment engine is the stage-1 money source**, not a side line: deposited income grew from thousands to $54M in minutes once the engine had a few upgrades, and paid for Hostile Takeover, Full Monopoly and nine Tokens of Goodwill. Withdraw catches only the engine's cash; the stocks come out in lumps.
- **Demand reacts more than proportionally to price**: lowering the price while clips pile up raised income. After a demand jump the price has to go up in big steps.
- **Overflow ops decay even with ten chips** (peaks about cap + 12k): memory gates the big projects in every stage, and after the Release only swarm gifts add memory.
- **Swarm slider:** memory per second grows with the square of the slider. Think in the middle while drones have slack, burst at 200 when drones are the limit.
- **The first factory must come before any drone** at the start of stage 2, and the wire stock tells whether factories or drones are short.
- **Space Exploration needs about all of Earth's matter as unused clips**; Disassemble All on factories refunds their full cost.
- **Stage 3 needs production points from the start** (Factory, Harvester and Wire 1 each): replication costs 1e17 clips per new probe and the stock ran out twice when they were removed.
- **Honor comes from creativity, not battles.** Half the battles are hindered and lost regardless of Combat; Monument and Threnodies give the honor. Strategic Attachment before Max Trust, because the ten new points cost about 580k Yomi.
- **Speed, Nav and Hazard stay where the formula puts them**; measured, moving a Speed point to Replication gained 0.1% growth and nearly doubled battle losses.
- **The person watching found most of the time losses** (a module switched off, money idle, a watcher blocking deposits, Think for memory). The fixes for each are in userscript 0.3.0 and the helpers.
