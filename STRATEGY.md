# Strategy: Universal Paperclips, unassisted and fast

The plan for the next run: from the first clip to the last paperclip, unassisted, as fast as possible by the game clock, with the agent narrating what it does and why. The first run took about 5.5 hours of play with frequent human hints; the target here is **2 h 10 to 2 h 55**.

Sources: the game's public JavaScript (main.js, projects.js, globals.js, combat.js; read-only), the first run's measurements and timeline ([PLAYBOOK.md](PLAYBOOK.md), [docs/run-log.md](docs/run-log.md)), and simulations of the clicker, the tournaments and the probe formulas. The game loop runs every 10 ms (100 ticks per second); every rate below is per second. Numbers marked **measure** must be confirmed early in the run.

## 1. How to think about it

1. **Critical path first.** Each stage ends at a gate that needs a bundle of resources. Every round: name the gate, find the resource that is late for it, and point every flexible resource at that one.
2. **Value of time.** A multiplier of k reached Δt earlier is worth Δt × (k − 1) of the old rate in output, and in an exponential phase it moves the whole curve forward: reaching it a minute earlier saves about a minute at the end. So multipliers are bought the moment they are affordable, and the resource the next multiplier needs is stocked while its trigger is still being built.
3. **Quadratic and accumulating multipliers beat flat ones.** Self-correcting Supply Chain (factory output × 1000·F), Adversarial Cohesion (drone output × 2·N), Momentum (+0.05 per second on all stage-2 output for as long as power never runs short) and space replication (exponential) decide the timeline; the flat ×100 and ×1000 upgrades are steps toward their triggers.
4. **One-time allocations are decided from budgets, not habit.** At the Release, Trust drops to 0; the processors and memory held at that moment are all there is until swarm gifts arrive.
5. **The bottleneck per stage** (from the source; confirm in the run): stage 1 operations until the Compute engine runs (about minute 20), then clips and money for the last 33 trust; stage 2 the memory cap, creativity and keeping power ahead; stage 3 the growth rate first, then Yomi and creativity for honor and probe trust.
6. **Narrate the chains.** When a choice follows from a chain ("Hostile Takeover multiplies income by five, and income is what the last eight trust points wait for, so it comes before the next MegaClipper"), say so. When several options are close, name them and why one wins.

## 2. The engines (what produces what)

**Operations.** +10 per second per processor; cap = memory × 1000. **Quantum Compute adds the whole click value (up to 3,600) while ops are below the cap.** A clicker that fires every 15 ms whenever the chip sum is positive yields about 7,700 ops per second with 1 chip, 12,700 with 5 and 15,200 with 10, the equivalent of 770 to 1,500 processors (the first run measured about 460 per click). **With 8 or more chips, ops above the cap stop decaying**, because no negative stretch of the chip sum lasts the 8 seconds the decay needs, so overflow banks up: about 40k after 6 minutes, 100k after 28. Project prices count the overflow. Consequence: **memory plus banked overflow gates the big projects; processors matter for creativity.** Chips cost 10k and then 5k more each (325k for all ten). **Measure:** clicks per second reached, overflow after 5 minutes.

**Creativity.** Accrues only while ops sit at the cap. Per second by processors: 28 → 20, 33 → 25, 41 → 33, 56 to 96 → 50, 97 → 100, 133 → 148, 300 → 403, 600 → 940, 964 → 1,670. It rises in steps, so 28 to 32 processors all give 20 per second and 41 gives 33. Creativity carries over the Release.

**Yomi.** Yomi per tournament = score of the pick × yomiBoost × the number of strategies ranked below it (at least 1); ties rank the earlier-listed strategy first. With 8 strategies a tournament takes about 64 s (**measure**; the first run saw about 30 s). Theory of Mind doubles it (yomiBoost 2); Strategic Attachment adds +50k for a first place, +30k second, +20k third. The payoff matrix is on screen from the moment a tournament is created and the game reads the pick only at the end, so the winner can be computed: the userscript simulates the round robin exactly (`tourneyBestPick`). Measured on 400 random matrices with the implemented simulator: **+24% Yomi over the best fixed pick (Beat Last), +35% with Strategic Attachment**, at about 1.5 ms per decision. A tournament costs 8k to 16k ops per minute, which the Compute engine refills in under a second, so **tournaments run continuously from Strategic Modeling to the end.**

**Trust (stage 1).** Clip milestones at Fibonacci × 1000 (3k, 5k, 8k … #22 at 75M, #23 at 121M, #25 at 318M), trust projects, Tokens of Goodwill. **Honor (stage 3).** Battle wins (+the enemy ship count, +10 per consecutive win with Glory), Monument +50k, Threnody +10k each.

## 3. Stage 1, the market: 100 Trust and 70,000 ops (target 60-75 min; first run 2 h 05)

**Trust budget.** Fixed sources give 67: start 2; six creativity projects +6 (Limerick 10, Lexical Processing 50, Combinatory Harmonics 100, Hadwiger Problem 150, Tóth Sausage 200, Donkey Space 250 creativity); the CEV chain +58 (Coherent Extrapolated Volition 1, Cure for Cancer 10, Male Pattern Baldness 20, World Peace 12, Global Warming 15); Hostile Takeover +1; Full Monopoly +1; Hypno Harmonics −1. The other 33 come from clip milestones plus Tokens of Goodwill (only at trust ≥ 85 and ≥ 101M clips; $500k, then $1M doubling). Feasible mixes: 25 milestones (318M clips) + 8 tokens ($127.5M); 26 (514M) + 7 ($63.5M); 24 (196M) + 9 ($255.5M). **Aim for 25 + 8.**

**Money.** At the price where sales just keep up with production, revenue ≈ 4.35 × M × R^0.13, where M is all demand multipliers × 1.1^(marketing level − 1) and R is clips per second. **Demand multipliers raise income one for one; doubling production adds only about 9%.** So Hypno Harmonics (× 5), Hostile Takeover (× 5) and Full Monopoly (× 10) come first for money; production matters for the milestone count. When a MegaClipper and a token compete for the same money, buy what shortens the slower of the two clocks: clips to the next milestone, or money to the next token.

**The critical chain.** Creativity to 250 (Strategic Modeling appears only after Donkey Space) and the Compute engine (Quantum Computing + 8 chips) → Strategic Modeling → continuous tournaments with the computed winner → CEV (3k Yomi) → Cure for Cancer and Male Pattern Baldness in the same minute (+30 trust, ops only) → Global Warming, World Peace, Full Monopoly (25.5k Yomi in total, about 3.5 minutes of tournaments). From about minute 20 operations stop being a constraint; what remains is clips and money for the last 33 trust.

**Order.**
1. Hand-make clips to $5, buy AutoClippers; price by sell-through (the highest price at which unsold stock stays near zero); buy wire in the cheap half of its price cycle (the price follows base + 6 sin(n), and each purchase raises the base by 0.05 for good).
2. Processors to 5 (Quantum Computing needs 5) and memory to 10. The Creativity project, then the six creativity trust projects as they become affordable (760 creativity in all). Creativity only accrues while ops sit at the cap, so keep memory low until the chips need more. New Slogan appears after Lexical Processing, Catchy Jingle after Combinatory Harmonics, **Hypno Harmonics after Catchy Jingle: buy it at once** (demand × 5 for 1 trust). The Tóth Sausage Conjecture (200 creativity) is also the trigger for the first stage-2 project, so it must be owned before the Release.
3. Quantum Computing, then chips; memory to about 35 so chips 1 to 8 fit under the cap. The clicker runs from the first chip.
4. Donkey Space, Strategic Modeling, then tournaments without a break; buy the strategies as operations allow (they raise Yomi per tournament).
5. Algorithmic Trading at trust 8. Deposit $10k (this makes Hostile Takeover appear), buy Hostile Takeover. Buy the cheap engine upgrades early (100, 658, 1,981 Yomi; each adds 0.01 to the gain probability, which compounds). High risk. Never deposit the money wire needs.
6. The CEV chain as above. AutoClippers to 75 (the MegaClippers trigger), then MegaClippers (100 to 120 with all upgrades) by clips per dollar.
7. New trust into the **Release split: processors 41, memory 59** (41 processors give 33 creativity per second; memory 59 plus banked overflow covers every stage-2 project up to 100k). Fallback if overflow does not bank: 33 / 67. Theory of Mind (all 8 strategies + 25k creativity) as soon as possible: it doubles Yomi for the rest of the game.
8. HypnoDrones (70k ops) once memory + overflow reach 70k. Tokens to 100 trust.
9. **Hold the Release until three things are true:** 20k creativity banked (Momentum), about 86k Yomi banked (Swarm Computing 36k + Adversarial Cohesion 50k), HypnoDrones owned. Do not wait for more trust: one more point would need milestone 26 (about 25 more minutes), and stage 2 gives 7 to 11 gift points per minute.
10. **Release the HypnoDrones** through the gate runner.

Skip in stage 1: AutoTourney (50k creativity; the script runs tournaments), Xavier Re-initialization (it resets processors and memory), Strategic Attachment (only if stage 3 runs short of Yomi).

## 4. Stage 2, Earth (6e27 g of matter): quadratic multipliers and Momentum (target 25-35 min; first run 62)

1. **Unlock chain, pure operations (205k; minutes with the Compute engine):** Tóth Tubule Enfolding 45k, Power Grid 40k, Nanoscale Wire Production 35k, Harvester Drones 25k, Wire Drones 25k, Clip Factories 35k. Nothing else costs operations before production runs.
2. **Production:** the first factory, harvesters and wire drones in step, farms ahead of demand (power supply = farms × 0.5, demand = drones × 0.01 + factories × 2 per tick). **Momentum the moment there are 30 farms** (20k creativity from the bank), and from then on **power must never fall short**: farms ahead with a margin and a battery buffer, supply ≥ demand checked after every purchase. One uncovered deficit resets everything Momentum has accumulated.
3. **Factory ladder:** 10 (Upgraded Factories, 80k ops, × 100), 20 (Hyperspeed Factories, 85k, × 1000), **50 (Self-correcting Supply Chain, 1e21 clips: output × 1000·F)**.
4. **Drone ladder:** 200 (Swarm Computing, 36k Yomi: gifts begin), 500 (collision avoidance, 80k ops, × 100), 5,000 (alignment, 100k ops, × 1000), **50,000 (Adversarial Cohesion, 50k Yomi: output × 2·N)**. Stock the Yomi while the drone count climbs.
5. **Swarm:** keep the harvester/wire count ratio at or below 1.5; above it the swarm drifts toward Disorganized and gifts stop (Synchronize costs 5k Yomi). Harvesters work φ times faster than wire drones, so count balance and rate balance differ. Each gift point buys +1 processor or +1 memory (not trust). Gifts per minute at slider 200: 4 at 1e3 drones, 7 at 1e4, 11 at 1e5, 16 at 1e6, 36 at 1e9. Drone output is multiplied by (200 − slider)/100: slider 0 doubles it, factories are unaffected. **Points gained per percent of output lost rise with the slider, so use short bursts at 200**, and only when drones are not the limit (then any setting is free; compare output per drone at two settings). Goal: memory 100 to 125 before Space Exploration, about 4 to 6 minutes of bursts at 1e4 to 1e5 drones.
6. **Prepare Space Exploration before the matter runs out:** 1,000+ batteries charged to 10,000,000 MW-seconds (this needs a power surplus), 120k ops (memory + overflow), 5e27 unused clips. If clips are short when matter reaches 0, press Disassemble All on factories (full refund). Space Exploration refunds every building afterwards, so spend freely until then. The quadratic and flocking multipliers carry into stage 3; the power multiplier resets to 1.

## 5. Stage 3, space: growth rate from the first second, then honor (target 40-60 min; first run 2 h 08)

**First minutes.** Reboot the Swarm (100k ops; without it there are no gifts in space) and Elliptic Hull Polytopes (125k ops, halves hazard losses) at once, from the memory built in stage 2. Buy Probe Trust with the banked Yomi (cost floor((t + 1)^1.47 × 500): 20 points ≈ 352k). Launch probes in bulk from the refunded clips. Entertain the Swarm (10k creativity) and use slider-200 bursts to reach 300 to 600 processors (400 to 940 creativity per second), so that Name the battles takes minutes instead of over an hour.

**Allocation from the formulas.** Net growth per second ≈ 0.005 × Replication − hazard loss − 0.0001 × T^1.2 (drift; T = trust points bought: 0.36% at 20, 0.59% at 30, 0.84% at 40) − battle losses. Hazard loss per second = 1/(3·Hazard^1.6 + 1), halved after Elliptic Hull. A Hazard point pays while it removes more than the 0.5% a Replication point adds: **Hazard 6 before Elliptic Hull, 5 after.** The userscript's `growthAllocation` computes this. Growth-maximizing allocations after Elliptic Hull and OODA:

| Points | Speed | Nav | Combat | Hazard | Replication | Growth |
|---|---|---|---|---|---|---|
| 20 | 2 | 1 | 2 | 5 | 10 | 3.4%/s (2.3% before Elliptic Hull, with Hazard 6) |
| 30 | 2 | 1 | 3 | 5 | 19 | 7.7%/s |
| 40 | 2 | 2 | 3 | 5 | 28 | 11.9%/s |

The first run ended at 7.7% per second with 39 points; Speed 2, Nav 2, Rep 30, Hazard 5 would have given 13%. Matter discovery exceeds what replication needs about 350,000 times even at Speed 1 × Nav 1. Replication costs 1e17 clips per new probe (5e14 × Replication × probes per second), paid by the quadratic stage-2 boosts: keep wire drones ≥ 1.25 × √(Replication × probes) and harvesters ≥ √(Replication × probes) with one-point bursts on Harvester and Wire (equal, so the swarm stays organized), and a guarded Factory point when wire piles up (`scripts/factory-boost.js`).

**The honor chain (the critical path of stage 3).** Drift creates drifters → battles (once drifters exceed 1e6) → Combat (150k ops; buy it after the first battle) → 10M combat losses → OODA Loop (175k ops + 45k Yomi; with Speed ≥ 2 probes no longer die at equal numbers) and **Name the battles (225k creativity), which switches honor on** → Glory (200k ops + 30k Yomi; +10 honor per consecutive win) → **Monument to the Driftwar Fallen (+50k honor) before any Threnody** → Threnody repeated (+10k honor each; creativity 50k + 10k·n, Yomi 20k + 4k·n; **it only appears while all probe trust up to the maximum is bought and allocated**, so after each Max Trust step it vanishes until the 10 new points are bought with Yomi) → **Increase Max Trust (+10 points for 91,118 honor, a fixed price)**, then buy the new points with Yomi and allocate them at once. A clean win streak of n wins pays 200n + 5n(n − 1): one Max Trust in about 110 wins, about 9 minutes at one battle every 5 s. So while honor is the bottleneck, wins in a row are worth more than Combat points elsewhere. Each +10 points roughly halves the remaining stage-3 time.

**Combat.** Measure the win rate at Combat 4, 6 and 8; use the lowest setting that wins about 98% while honor is the bottleneck; drop to 0 to 2 in the final sprint once drifters are below 3% of probes. Keep drifters below 10% of probes at all times: if they outnumber the probes, one lost battle can destroy twice the probe count.

**End of the stage.** Exploration reaches 100% when found matter equals the universe (3e55). Time ≈ ln(final probes, about 3e33 / probes now) / growth: from 1e4 probes about 33 minutes at 3.4%, 16 at 7%, 10 at 11%. In the last minutes move points into Replication.

## 6. The ending (target 3-5 min; first run 12)

The Emperor's messages (1 op each), **Reject**, then Disassemble the Probes, the Swarm, the Factories, the Strategy Engine, Quantum Computing (100k ops each; each appears a few seconds after the previous), Processors (100k), Memory (free), then 100 clicks of Make Paperclip. **Keep ops at 200k or more before Disassemble Quantum Computing**, because afterwards only processors refill them. The gate runner does each step with a backup.

## 7. The milestone ladder

The table to check every round. "Pre-stock" is what to have ready before the trigger fires.

| Milestone | Trigger | Cost | Unlocks | Pre-stock / rule |
|---|---|---|---|---|
| Processors 5 | trust | trust | Quantum Computing | first trust points |
| Creativity + 6 trust projects | ops at cap | 1k ops; 10-250 creat | +6 trust | buy on sight |
| Hypno Harmonics | Catchy Jingle done (after Combinatory Harmonics) | 7.5k ops, 1 trust | demand × 5 | at once |
| Quantum Computing + 8 chips | 5 processors | 10k + 10k..45k ops | ~13-15k ops/s; overflow banks | memory ~35 |
| Strategic Modeling | Donkey Space done (250 creat) | 12k ops | tournaments | creativity is on the critical path early |
| Algorithmic Trading, Hostile Takeover | trust 8; $10k deposited | 10k ops; $1M | investments; demand × 5 | wire money floor |
| CEV → Cure, Baldness, Global Warming, World Peace | 1 Yomi | 3k-15k Yomi, 20k-50k ops | +58 trust | continuous tournaments |
| MegaClippers | 75 AutoClippers | 12k ops | 500 clips/s each | AutoClippers to 75 |
| Full Monopoly | Hostile Takeover | 3k Yomi, $10M | demand × 10 | money |
| Theory of Mind | 8 strategies | 25k creat | Yomi × 2 | creativity after the trust projects |
| Tokens of Goodwill | trust 85, 101M clips | $500k, $1M doubling | trust to 100 | shorter-clock rule |
| HypnoDrones | Hypno Harmonics | 70k ops | Release button | memory + overflow 70k |
| **Release** | 100 trust | 100 trust | stage 2 | 20k creat, 86k Yomi banked; split 41/59 |
| Stage-2 unlock chain | Release | 205k ops | production | nothing else costs ops |
| Momentum | 30 farms | 20k creat | +0.05/s output, uncapped | never short of power |
| Factories 10 / 20 / 50 | factory count | 80k, 85k ops; 1e21 clips | × 100, × 1000, × 1000·F | drones to feed them |
| Drones 200 / 500 / 5k / 50k | drone count | 36k Yomi; 80k, 100k ops; 50k Yomi | gifts; × 100; × 1000; × 2·N | Yomi banked |
| **Space Exploration** | matter 0 | 120k ops, 10M MW-s, 5e27 clips | stage 3, full refund | 1,000+ batteries charged |
| Reboot the Swarm, Elliptic Hull | space | 100k, 125k ops | gifts in space; hazards × 0.5 | memory ≥ 125 |
| Probe Trust 20 | space | ~352k Yomi | allocation table | Yomi banked in stages 1-2 |
| Combat, OODA Loop | first battle; 10M combat losses | 150k ops; 175k ops + 45k Yomi | drifters can die; Speed defends | |
| **Name the battles** | 10M combat losses | 225k creat | honor | processors via bursts |
| Glory, Monument, Threnody | Name the battles (Threnody: trust used = max) | see section 5 | honor | Monument first; all trust bought |
| **Increase Max Trust** | honor 91,118 | honor | +10 points | buy + allocate at once |
| 100% explored | found matter = 3e55 | | the ending | Replication in the sprint |
| Reject → Disassemble chain → 100 clips | messages | 1 op; 100k × 6 | the end | ops ≥ 200k before Quantum |

## 8. Sacrifices worth making, things to skip, risks

**Sacrifices that pay:** 1 trust for Hypno Harmonics; Combat points for win streaks while honor is the bottleneck; slider-200 bursts that idle the drones when the drones are not the limit; creativity for Theory of Mind and the Momentum bank before anything optional; in stage 3 creativity goes to Entertain the Swarm, Name the battles, Monument, then Threnody.

**Skip:** AutoTourney, Xavier Re-initialization, Limerick (cont.), Strategic Attachment unless Yomi runs short, Battery Towers beyond what Space Exploration needs, the probe launcher once Replication runs.

**Risks and guards:**
1. **Momentum lost to one power shortfall.** Farms first; supply ≥ demand after every purchase; a battery buffer.
2. **Quantum Temporal Reversion.** Clicks with a negative chip sum subtract ops; at −10,000 ops this project appears, and it restarts the whole game behind a confirm() dialog that freezes the page. It is on the never-buy list, and the clicker never clicks while ops are below 2,000.
3. **Background-tab throttling** slows the clicker, the tournaments and the game itself: keep the game tab visible.
4. **Drifters outnumbering probes.** Combat right after the first battle; drifters below 10% of probes.
5. **Standing orders spending saved resources** (a cheap project eating the overflow saved for HypnoDrones or Space Exploration; a Threnody bought before Monument). Priority lists hold only the next intended purchase.

## 9. The run protocol

**Start.** Load the current userscript; `__pcbot.startClock()` at the first clip; enable the stage-1 modules (wire `mode 'cycle'`, compute, trust `prefer 'plan'`, projects with the ladder's next item, price, clippers, marketing, tournaments with `smartPick`, investUp, invest once Algorithmic Trading is bought); schedule the recurring check from `scripts/check-prompt.md` with the current gate filled in. New modules run one cycle with `__pcbot.set('dryRun', true)` and their decisions are compared with mine before they go live.

**Every round.** `__pcbot.inventory()`; name the current gate and the late resource; act; narrate where it is interesting: the chain behind a decision, the numbers, and the alternatives when several options are close. A fuller note at each milestone, with the game-clock time from `__pcbot.milestones()`.

**Gates.** Every pre-approved irreversible step through `await __pcbot.gate('<exact name>')` (backup, exact label check, one click, logged). The last 100 clips: `await __pcbot.gate('Make Paperclip', { times: 100 })`.

**Abort and revert.** Output down by more than 50% for more than 30 s, a stock running out, or a module error repeating: undo the last change, say what happened, then continue.

**Measure early and write down:** clicks per second and overflow after 5 minutes of chips; tournament length; investment return after the upgrades; time to 100 MegaClippers; battle frequency and win rate against Combat and Speed. Update this file and the playbook after the run, with the milestone log next to the first run's timeline.

## 10. Commands (userscript 0.2.0)

| Command | What it does |
|---|---|
| `__pcbot.set('modules.<name>', true)` | switch a module on (wire, compute, trust, projects, price, clippers, marketing, investUp, tournaments, invest, stage2, swarmBalance, milestones) |
| `__pcbot.set('dryRun', true)` | modules log what they would press, press nothing |
| `__pcbot.set('trust.prefer', 'plan' \| 'auto' \| 'processor' \| 'memory')` | stage-1 waypoints; stage-2/3 gifts (memory to `memTarget`, then processors) |
| `__pcbot.set('tournaments.yomiBoost', 2)`, `('tournaments.attachment', true)` | after Theory of Mind / Strategic Attachment |
| `await __pcbot.gate(name, {times})` | pre-approved irreversible step with a backup |
| `await __pcbot.burst(seconds)` | slider-200 burst, bounded to 180 s, restores the slider |
| `__pcbot.seReady()` | what Space Exploration still lacks |
| `__pcbot.startClock()`, `__pcbot.mark(text)`, `__pcbot.milestones()` | the run's game-clock log |
| `__pcbot.inventory()` | what is new, gone or changed on screen |
| `__pcbot.api.growthAllocation(points, {elliptic, speed, nav, combat})` | the stage-3 dial split |
| `__pcbot.stopAll()` | stop the script's own timers only |
