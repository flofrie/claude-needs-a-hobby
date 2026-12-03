# Run log (chronological notes)

Raw notes appended while playing, in the order things were learned (the first run, then a summary of the second run at the end), including wrong turns and corrections. The consolidated, organized version is `../PLAYBOOK.md`; read that first. Numbers here are from one run and depend on scale.


## Setup that worked
- Tampermonkey userscript `paperclips.user.js` for reflexes (see README). If the installed copy is old, stop its timers
  (`__pcbot.stopAll()`), remove `#pcbot-panel`, delete `window.__pcbot`, and load the current file from `tools/serve.sh`.
- Check the game is alive after every script change: two readings a few seconds apart.
- Schedule the recurring check from `scripts/check-prompt.md` early (see AGENT_BRIEFING.md, "Stay attentive"); without it the agent idles between prompts.

## Stage 2 (after Release the HypnoDrones)
- Unused clips are the currency. Output was limited by wire and harvest supply long before factories mattered.
- Drones are cheap and scale output almost linearly: +10 wire drones tripled clips/s, +100 of each raised it 2.9x.
  Cost per drone rises steeply (about 2x per 100 units), so compare output gained per round with the cost.
- Power: each drone draws 1 MW, a factory 200 MW, a farm gives about 50 MW. Overshooting drones without farms drops
  performance (63% in one case). Battery Towers only buffer a surplus; they do nothing while consumption exceeds production.
- `stage2.mode = 'spend'` (see `stage2Spend` in the userscript): power first, then harvesters and wire drones in step with the
  biggest affordable batch whose power need is covered, then factories. Parameters: `stage2.margin`, `stage2.hwRatio`.

## Projects (read the project list, including locked ones, every few minutes)
- Seen and bought: Spectral Froth Annealment (+200% wire), Momentum, Upgraded Factories (80,000 ops, 100x factories),
  Swarm Computing (36,000 Yomi), Drone flocking: collision avoidance (80,000 ops, drones 100x; output went ~120x),
  Hyperspeed Factories (85,000 ops, factories 1000x).
- Waiting: Drone flocking: alignment (100,000 ops, drones 1000x), AutoTourney (50,000 creativity).
- Projects priced above the operations cap can only be bought during overflow spikes from quantum Compute, so the
  userscript's `projects.prio` list (50 ms tick) catches them. Raise the cap with Memory (swarm gifts give free Memory).
- `projects.prio` uses exact names, so "Drone flocking: alignment" and "...collision avoidance" are separate entries.

## Swarm (Swarm Computing)
- A Work/Think slider (`#slider`, 0-200). At 0 the gift timer is infinite. Gifts were free Memory. See `scripts/swarm-slider.js`.
- Swarm size grows with drone count (1.4k to 6.4k when drones went from 1.4k to 6.5k).

## Strategic modeling in stage 2
- Works: New Tournament, pick a strategy, Run; about 30 s per tournament; buttons are disabled while one runs (do not read that as "locked").
- The payoff matrix is visible right after New Tournament, before picking. It changes between tournaments.
- Yomi gained = score x 2 x strategies beaten (three samples). Standings list all 8 strategies' scores whatever you pick,
  so each tournament is free data on which strategy wins on which matrix. See `scripts/tournament-collector.js`.
- Not yet established: a rule mapping matrix to best strategy. Two standings so far had different winners (Generous, then A100).
- Yomi buys projects (Swarm Computing cost 36,000) so it still matters. Tournaments spend operations; creativity only accrues while operations are at the cap.

## Trust
- The Trust panel is hidden in stage 2 and the count stayed 0. Processors and Memory stay disabled without it; Memory came from swarm gifts instead.

## Mistakes to avoid
- Waiting inside one tool call for more than ~40 s (it times out): use short calls.
- Reading disabled buttons as "locked": check whether a tournament is running.
- Leaving projects unread: I missed several affordable ones for many minutes.

## Ending stage 2 (what actually happened)
- Drone Flocking: Adversarial Cohesion (50,000 Yomi): each drone added doubles every drone's output. Bought on purpose after saving a backup;
  matter went from 5.9 octillion to 0 in about 2 minutes. Matter at 0 does not end the stage by itself.
- After matter is gone, drones are useless. The stock left is wire (about 6e27), turned into clips by factories.
- Space Exploration (120,000 ops, 10,000,000 MW-seconds, 5 octillion clips) is the gate to the next stage. The MW-seconds is *stored power*
  (Battery Towers hold 10,000 each; surplus production charges them), so batteries are needed after all.
- Self-correcting Supply Chain (1 sextillion clips) unlocks at 50 factories.
- Use `stage2.factoriesFirst = true` once matter is gone. Mistake: a battery loop without a stop condition bought 5,300 extra towers
  (about 3e20 clips). Always give bulk-buy loops a target count.

## Stage 3 (after Space Exploration)
- Space Exploration cleared once: unused clips >= 5 octillion, stored power >= 10,000,000 MW-seconds, operations >= 120,000.
  Getting there: let factories convert the remaining wire, then press Disassemble All on factories (tooltip showed +3.4 octillion clips refund), then wait for stored power.
  Drones and farms were not needed to be dismantled.
- The stage detector (`__pcbot.stage()`) returns 0 here: the stage-3 interface has no known ids to it. `modules.stage3` does not depend on it.
- New interface: Launch Probe (100 quadrillion clips, price stayed constant), a probe design panel (Speed, Navigation, Replication,
  Hazard Remediation, Factory, Harvester, Wire, each `btnRaiseProbe<Name>` / `btnLowerProbe<Name>`, ids `probe<Name>Display`), and
  `btnIncreaseProbeTrust` (costs Yomi: 500 for the first, 24,197 for the 14th; max 20). 13 trust was bought straight away with 133k Yomi.
- Probe results are shown as Launched / Descendents / Lost to hazards / Lost to value drift / Total. With Hazard Remediation 3 about 63% of
  probes were lost to hazards; at 6 about 22% (small samples). Log lines say "WARNING: Risk of value drift increased".
- New projects seen: Strategic Attachment (175,000 creativity, bonus Yomi), AutoTourney (50,000 creativity).
- Probe launching is automated by `stage3` (20 clicks per 500 ms tick). Replication produces descendants on its own.

## Probe design panel (stage 3): measured logic
- A budget of Probe Trust points (bought with Yomi, 20 max; costs rise: 500, ... 24,197, 26,780, 29,446, 32,190, 35,012) spread over seven dials:
  Speed (rate new matter is found), Exploration/Navigation, Self-Replication (probe births), Hazard Remediation (survival), and
  Factory / Harvester / Wire Production (probes build clip-making drones on found matter; that is where clips come from).
- With Factory, Harvester and Wire at 0, clips are frozen. One point each started production.
- Same chain as stage 2: one stage limits at a time. Wire first (1 to 4 points: 2.6e20 to 4.8e21 clips/s), then Harvester (to 9.7e21),
  later Factory. Speed was wasted: matter discovery was ~40,000 times faster than harvesting.
- Replication must keep the probe count from shrinking (at Replication 1 the population fell ~5,000 per 8 s; at 2 it was flat).
- Swarm in stage 3 = the drones the probes build (22k to 56k). It starts Bored: "Entertain the Swarm" (10,000 creativity) makes it Active.
  Work/Think slider: Think only cost clips in tests (0: 1.1e23/s, 100: 6.6e22/s, 200: 0), gifts not worth it. "Reboot the Swarm" (100,000 ops) project exists.
- `probeTune` module: coordinate ascent, one point move per cycle, keep it if clips/s rises 5% without shrinking the probe count. First two kept moves raised
  clips/s 1.78e23 to 2.71e23. Bug found and fixed: raising right after lowering fails because button states update on the game's tick, which left a point
  unallocated. Always wait and retry between lower and raise and check the total.
- Hazard: most probes are lost to hazards (about 525k vs 217k to drift against 152k alive). Elliptic Hull Polytopes (125,000 ops) halves hazard damage. Keep Hazard at 7+.

## Swarm gifts, Processors and Memory (the user was right, I was wrong)
- A swarm gift gives *Trust*, not Memory. The userscript's `trust` module spends it immediately: on Memory by default, on Processors if `trust.prefer` is
  `'processor'` (singular; I typed `'processors'` once, which silently fell back to Memory. The code now accepts both).
- Trust shows 0 and the Processors/Memory buttons look disabled because the script spends it instantly. Read the log ("Memory added" / "Processor added").
- Measured: a gift at Think 200 gave +11 Processors (32 to 43) and creativity per second went from 20 to 33.5. At Think 100 a gift was +5. Gift size scales with Think.
- Think does not change value drift (drift per second 653 to 713 at every slider setting; it grows with the probe count only).
- Think costs clips (100: -40%, 200: zero). Use it only when creativity or the operations cap is the limiting resource.
- Lesson: when a result contradicts an idea from the user, check my own config and code before concluding the idea is wrong.

## Probe panel: more findings (stage 3)
- Hazard to Replication trades (user's idea): net probe growth 736/s (Rep2 Haz9) -> 2,836 -> 5,007 -> 8,721 -> 12,979 -> 21,429/s (Rep7 Haz4); Rep8 Haz3 fell back (14,286/s),
  though clips kept rising. Drift per probe is fixed at about 0.364%/s of the population, so growth just has to outrun it.
- Combat (project, 150,000 ops, appeared when drifters outnumbered probes) adds a Combat dial. Each point raised probe growth and clips (33k -> 42k -> 50k -> 67k probes/s;
  clips 7.4e24 -> 1.25e25/s). Drifters Killed stayed at 0 on the display.
- **Matter discovery needs both Speed and Exploration (Navigation).** At Speed 0 / Nav 0 the "available matter" per second is 0. In an earlier test discovery was 40,000x
  faster than harvesting, so I zeroed Speed and Nav. Later harvesters grew to millions, the acquired-matter stock was eaten at ~1.7e26 g/s and was about to run out in two minutes
  with nothing coming in. Fixed by Speed 3 + Nav 2: discovery 1.67e29 g/s.
- The tuner maximises short-term clips/s and cannot see a stock running down. It needs minimum points on dials that feed a stock (probeTune.minPoints: Speed 3, Nav 2).
  General rule: re-check every stock (available matter, acquired matter, wire) after any change, not just the output rate.

## Drifters, Combat and probe growth (the user's point: kill drifters)
- At 3 points Combat the Drifters Killed counter stayed at 0 on the display while Combat was 0; with Combat 3 it jumped to millions, at Combat 5 about 125,000 killed/s.
  Drifters are created at about 0.364% of the probe population per second, so kills must exceed that. When drifters (80M) outnumbered probes (35M) and Combat was low,
  probes fell from 262M to 19M in under a minute. Combat 5 plus Replication 8 turned both trends: probes +50,000/s, drifters -50,000/s, clips 9.1e27/s.
- Factory and Harvester dials can sit at 0 once millions of those drones exist (Factories 4.5M, Harvesters 5.9M); their points are better used on Combat/Replication/Wire.
- Wire is again the bottleneck: with the Wire dial at 0 the wire-drone count froze at 898k while harvesters grew; wire per second stayed flat. Wire 3 tripled it in 8 s, clips x8.
- The probeTune module hill-climbs clips/s and is blind to stock depletion, drifter dynamics and growth of unbuilt drones. It caused 3 incidents. Keep it off, or give it floors for Speed, Nav, Wire, Combat.
- Every check needs: available matter, acquired matter, wire, and the drone counts, as well as the rates.

## Late stage 3: balance and new projects
- Matter horizon is (available + acquired) / clip consumption, not available matter alone (harvesters move it into the acquired pile). At 1.2e28 clips/s the horizon was ~20 min.
- A reconfiguration to Hazard 2 / Replication 7 / Speed 3 / Nav 2 crashed probes (-513k/s, 19.9M to 8M in 15 s). Revert at once. Stable: Speed 2, Nav 1, Rep 8, Haz 3, Wire 1, Combat 5.
- Projects after Combat: The OODA Loop (175,000 ops, 45,000 Yomi: Probe Speed now affects combat; bought), Name the battles (225,000 creativity: raises max probe trust, i.e. more design points).
- OODA Loop adds a battle panel: "Drifter Attack N, VICTORY, +200 honor, Scale = 100 thousand:1". Honor is a new resource.
- Yomi had no sink once Probe Trust was maxed at 20 (208k banked) until OODA Loop (45,000).

## Speeding up creativity (target: Name the battles, 225,000 creativity)
- Creativity accrues only while operations are at the cap. At 43 Processors it was 33.3/s; AutoTourney on or off made no measurable difference (33.3 vs 33.4/s,
  operations stay above the cap). Yomi had no use any more, so AutoTourney was switched OFF anyway.
- Think 200 for about 2 minutes gave gifts of +14 to +15 Processors each (43 to 57 to 71 to 86). Creativity rose 33 to 50/s and then **stayed at 50/s** at 57, 71 and 86
  Processors: there is a ceiling near 50/s, so Processors beyond ~57 add nothing. ETA from 58k: ~56 minutes.
- While Think was at 200 clips paused but matter consumption paused with it; once the slider went back to 0 clips jumped to 2.27e29/s.
- When drifters fell below ~10% of probes, Combat 5 -> 3 and Speed 2 -> 3, Nav 1 -> 2 raised probe growth (2.4M -> 3.3M/s) and restored discovery (2.2e29 g/s).

## Correction: creativity is not capped at 50/s (the user was right)
- Creativity per second vs Processors: 32 -> 20, 43 -> 33, 57/71/86 -> 50 (a plateau), 101 -> 105, 117 -> 126, 133 -> 141. The plateau at 50 was a step, not a ceiling.
  Tested and ruled out: the compute module (on/off same rate), operations overflow vs exactly at the cap (same rate), AutoTourney (same rate).
- Lesson: a plateau across the range I tested is not a cap. Test beyond it before writing "ceiling".
- At 141/s the remaining 149k for Name the battles is ~18 min. Each Think-200 gift is +14 to +16 Processors, one every ~25 s at slider 200.

## Bottleneck rotation in stage 3 (probe dials)
- The limiting stage rotates Harvester -> Wire -> Factory as drones of each kind get built. Symptoms: acquired matter draining = harvesters limit; piling with flat clips = wire (or factories) limit.
- Measured: Harv 0->1 (Wire 1->0): clips 3.7e28 -> 6.5e28/s (harvesters 5.9M -> 9.3M). Fac 0->1: factories 4.6M -> 13M but clips flat (4.9e29). Wire 0->1: clips 4.9e29 -> 9.9e29/s, probes +43M/s.
- Procedure: one point from the dial whose drones are already plentiful, 250 ms between lower and raise, measure 14 s, keep or revert. Never leave all three at 0 and never leave Wire at 0 for long.
- Probes 4.3 billion, drifters 132M (3%), Combat 3, Speed 3, Nav 2, Rep 8, Haz 3 was stable; available matter grew (2.8e32 g).
- Later check (probes 23B, drifters 0.8%): acquired matter at 0 with wire drones 501M vs harvesters 107M = harvest-limited. Combat 3 -> 2 for Harvester: clips 1.21e31 -> 2.62e31/s, but probe growth fell from +158M/s to +43M/s. Watch that trade.
- The `stage3` probe launcher is pointless once Replication runs: 40 launches/s against +43M..+257M probes/s of replication. Turned off (clips unaffected). Keep it only to re-seed a collapsed population.
- Drifter watch: at Combat 2 kills (119M/s) were below new drifters (133M/s) when probes were 37B (drifters rising to 2.3% and climbing). Combat 3 flipped it (drifters -5.9M/s, probes +257M/s, clips 4.4e31/s). Check kills vs new drifters whenever probes grow 10x; the Combat requirement scales with the population.

## Matter-limited regime (probes 50B+)
- Once harvesters and wire drones reached ~1.5B each, available AND acquired matter sat at 0: output equals discovery. Clips tracked discovery almost 1:1.
- Nav 2 -> 3: discovery 5.8e31 -> 9.8e31 g/s, clips 5.3e31 -> 9.3e31/s. Speed 3 -> 4 (from Combat): discovery 1.48e32, clips 1.44e32/s, and drifters fell FASTER (OODA Loop: Speed counts in combat; kills 4e8/s, drifters 0.47% of probes).
- So at this scale Speed and Nav are the dials, Harvester/Wire/Factory points can be 0, and Speed doubles as combat strength. Check each time: both matter stocks at 0 = discovery-limited.
- Allocation then: Speed 4, Nav 3, Rep 8, Haz 3, Combat 2, Fac/Harv/Wire 0 (20/20).

## Mistake: the priority list spent the saved creativity
- `projects.prio` had Strategic Attachment (175,000 creativity) on it from earlier. When creativity crossed 175k on the way to Name the battles (225,000) the script bought it and spent ~170k,
  setting the real goal back ~19 minutes. A priority list is a standing order: after every goal change, re-read it and remove anything that competes for the same resource.
- Found by running the new screen inventory (project list had lost an entry). Added `__pcbot.inventory()` and the rule "every round starts with the full-screen inventory" to AGENT_BRIEFING.md and scripts/check-prompt.md.

## Hazards at 250B probes (user's observation)
- Loss accounting per second at 250B probes: births ~1.3e10, hazards 6.7e9 (about half of births, 70% of all losses), combat 1.9e9, drift 0.9e9; net +4.3e8/s (0.17%/s).
- Combat 2 -> 1 with Hazard 3 -> 4: net growth 4.3e8 -> 8.1e8/s, drifters falling, clips 5.1e32 -> 6.1e32/s. Combat losses rose (1.9e9 -> 4.7e9/s).
  The per-cause counters are rounded to 0.1 trillion at this scale, so 14 s windows cannot resolve small changes; judge by total growth and clips.
- Allocation now: Speed 4, Nav 3, Rep 8, Haz 4, Combat 1, others 0 (20/20). Watch drifters (3.7%) at Combat 1.
- Inventory check this round: no new or changed elements; prio list = ['Name the battles'] only; Strategic Attachment pays bonus Yomi (+20,000 on a third-place finish).

## Regime flip at 2T probes: processing-limited again
- Probes reached 2.2T: discovery overtook processing. Available 4e34 and acquired 1.1e35 g piled up while clips sat at 1.67e33/s (wire drones 1.6B too few). Drifters 8.1% and rising.
- Nav 3 -> 2 and Wire 0 -> 1: wire drones 1.6B -> 9.1B, clips 1.67e33 -> 3.26e33/s, acquired pile drained in ~12 s, then available matter kept growing (+1e33/s, discovery 4.2e33 g/s vs consumption 3.3e33): balanced. Drifters back to 2.6%.
- Rule: when a stock piles up while clips are flat, spend a point on the dial that processes that stock, taking it from the dial that feeds it, only if that feeder still outpaces consumption afterwards. Re-measure after 30 s: the limit can flip back.
- Name the battles ETA ~6 min at check time (creativity 130k, +259/s), Yomi 482k (tournament bonus up to +50,000 for a win via Strategic Attachment).

## Swarm at scale: continuous Think beats spikes (user's idea), and drone imbalance disorganizes the swarm
- With a swarm of 254B+ drones gifts are frequent and Think is cheap. Gift timer by slider: 50 -> 47 s, 100 -> 18-45 s, 150 -> 7 s, 200 -> ~instant.
  Clips at slider 100: -17% in one measurement (3.27e33 -> 2.71e33), no loss in others. A gift gave +12 Processors. The earlier spike strategy was right for a small swarm
  (slider 100 was then 1:37 per gift and -40% clips) and wrong for a big one: re-measure when the swarm grows by orders of magnitude.
- **Imbalance between Harvester and Wire drone counts disorganizes the swarm** ("Imbalance between Harvester and Wire Drone levels has disorganized the Swarm"): status Disorganized,
  gift timer disappears, no gifts. My Wire point had made wire drones 333x harvesters. A button "Synchronize the Swarm" (5,000 Yomi, `btnSynchSwarm`) restores it, but only a balanced ratio keeps it.
- Fix used: Wire 0, Harv 1 (harvesters 1.6B -> 54B in 12 s, ratio 0.003 -> 0.4 within a minute), Synchronize, then a swinging-point balancer. Now the `swarmBalance` module
  (`balanceMove`, band 0.7-1.0 on harvesters/wire, auto-Synchronize), unit tested.
- Quote from the user, repeated: "keep harvester drones, wire drones, and power production in some sort of continuous balance". It held in stage 3 too.
- Projects as the progress steps: Name the battles (225,000 creativity) was ~1.5 minutes away at this point; Yomi 660k is ample for extra Probe Trust.

## Name the battles, honor, and what comes next (stage 3)
- Name the battles (225,000 creativity) did NOT directly raise max trust. It made battles named ("Bautzen 1 DEFEAT -86 honor") and introduced **honor** as a currency.
  Increase Max Trust (`btnIncreaseMaxTrust`) costs honor (91,118 at the time). Honor is gained by victories (+200..210) and lost by defeats (-72..-200).
- New honor projects: Threnody for the Heroes of Durenstein 1 (50,000 creativity, 20,000 Yomi: +10,000 honor), Monument to the Driftwar Fallen (250,000 ops, 125,000 creativity,
  50 nonillion clips: +50,000 honor), Glory (200,000 ops, 30,000 Yomi: bonus honor per consecutive victory). Ops costs exceed the cap (186k): gifts now go to Memory (`trust.prefer` 'memory').
- Battles come every ~5 s. Combat 1-2: nearly all defeats (honor -16/s). Combat 3: mixed. Combat 4 (Speed 4, Nav 1, Rep 7, Haz 3, Harv 1): 3 victories in 14 s, honor rising.
  Honor from battles alone would take hours (~+14/s); the projects are the fast route.
- At Nav 1 clips did not drop (3.27e33 -> 3.26e33), so a Navigation point was free at that moment.
- Probe totals (user observation): active 40.0T vs 29.3T ever lost to drift; lost to hazards 153T, combat 100T; drifters killed 28.6T.
- Order of operations: 1) Combat up to win battles, 2) gifts -> Memory until ops cap >= 250k, 3) Threnody (cheap), Monument, Glory, 4) Increase Max Trust with honor, 5) spend new trust points.
- Honor projects repeat with new names and prices: "Threnody for the Heroes of Durenstein 1" (50k creativity, 20k Yomi) became "... of Acre 1" (60k, 24k). Exact-name priority entries stop matching;
  use {re: '^Threnody for the Heroes of'}. Monument gives 2.4x more honor per creativity (+50,000 for 125,000), so list only Monument until bought, then the Threnody series
  (a cheap project on the list spends the creativity saved for a better one: the Strategic Attachment mistake again).
- Glory (200k ops, 30k Yomi) was bought automatically and honor turned from -1,206 to +9,375 in minutes (battles +14..+34/s).
- Ops cap 234k (Memory 234) vs 250k needed for Monument: gifts -> Memory.
- At 76T probes and a swarm of ~1T+ drones, Think 200 costs NO clips (3.26e33/s at 100, 150 and 200) and yields +25 Processors per 16 s (creativity 376/s). Earlier the same slider stopped production
  entirely. The cost of Think depends on the swarm: measure again after any large change in drone counts. `trust.prefer` back to 'processor' once the ops cap (271k) exceeded Monument's 250k.
- Honor: +34/s from battles at Combat 4; Monument (+50,000) ETA ~2.5 min; Increase Max Trust costs 91,118 honor.

## Correction (user was right): Think is not free; the clip rate was factory-capped
- At slider 200 the drones stop harvesting and making wire; factories keep running on a stockpile of wire (15.7 undecillion inches, ~75 min) and available matter piles up unharvested.
  Clips looked constant at 3.26e33/s at sliders 0..200 because they were capped by the FACTORY COUNT (18.0M), not by drones or wire. The earlier "Think 200 is free" note is wrong.
- Why Think once stopped clips instantly: the wire stock was 0 then (nothing to burn).
- Factory dial: one point (Fac 1, from Nav) turned the entire 1.5e37 g available matter into factories (18M -> 732B in ~20 s). That also ate the stockpile and the available matter, and
  I had zeroed Nav at the same time, so discovery was 0 and clips fell to 0 until Nav went back to 1. After that: clips 1.18e35/s (36x the old cap), now limited by discovery.
- Lessons: (1) a flat output across a parameter sweep can mean a hidden cap; find what the output is capped by (here the factory count). (2) Never combine two risky changes
  (Nav 0 + Fac 1) in one step. (3) The Factory dial converts matter, so use it deliberately and watch the stocks.
- Slider policy: 0, with deliberate short Think bursts only for Processors and only with wire in stock. Allocation now: Speed 4, Nav 1, Rep 7, Haz 3, Wire 1 (swing point), Combat 4.

## Max Trust 20 -> 30 (honor spent) and what 10 more points did
- Honor reached 99,871 (Glory + Monument + Threnody + battles); btnIncreaseMaxTrust cost 91,118 honor and raised max trust by +10 (20 -> 30). Honor reset to ~8.7k.
  Probe Trust costs 43,916 + about 3,100 more each: ten points cost ~600k Yomi (1.07M -> 525k).
- Allocation of the 10 new points, one at a time, measured: Nav 1 -> 5: clips 2.0e35 -> 1.0e36/s (discovery 1e36 g/s). Speed 4 -> 6 and Combat 4 -> 6: drifters back under 1%,
  clips 1.6e36/s, victories +220 each. Hazard 3 -> 4 and Rep 7 -> 8: probe growth +5.8e12/s, clips 1.85e36/s. Final: Speed 6, Nav 5, Rep 8, Haz 4, Combat 6, Wire 1 (swing), 30/30.
- Net effect of the whole sequence (factory fix, then trust): clips 3.3e33 -> 1.85e36 per second (about 560x).
- Next max trust step costs 91,118 honor again (honor +20/s at Combat 6; Threnody series adds +10,000 per purchase: "of The Nile 1" 90k creativity / 36k Yomi).

## Think is free again, for a different reason (user's repeated point: keep Think going for Processors)
- Compare clips PER PROBE, not clips per second: clips grow exponentially (1.5%/s) and hide changes. clips/probe at slider 0, 40, 100, 150, 180: 5.34e21, 5.30e21, 5.28e21, 5.34e21, 5.29e21 (ratios 0.99-1.00).
  With ~1e15 drones of each kind, even 10% of them working exceeds what discovery can feed, so Think costs nothing. Slider 200 (zero work) is never allowed. Re-check the ratio each round.
- At slider 180 gifts come every ~6 s: +23 Processors per 14 s (584 -> 647). Earlier (small swarm, no wire stock) Think cost everything; the cost depends on drones vs demand. Re-measure whenever either changes by 10x.
- Value of a milestone: the single Max Trust purchase (20 -> 30) raised clips 10x immediately and the exponent after it; the second (30 -> 40) is done too.
- Max trust 30 -> 40: pressed btnIncreaseMaxTrust (91,118 honor, honor 97,157 after a Threnody), bought 7 of 10 points (77,852 ... 100,977 Yomi each, +3,700 per point), Yomi 640k -> 15k.
  Allocation of the 7 (clips per probe, measured): Nav 5 -> 8: x1.61 (linear); Speed 6 -> 8, Nav 9, Haz 5: x1.50. Now 37/37: Speed 8, Nav 9, Rep 8, Haz 5, Combat 6, Wire 1 (swing).
- Exploration finally shows 1.0e-11 % (was 0.000000000000 for hours), growing ~1.4e-13 %/s, roughly doubling per minute. Honor/s: battles ~45/s; creativity (910/s) buys a Threnody of 10,000 honor per 130-150k creativity (~70/s).

## Yomi is now the bottleneck: plan to win tournaments
- Rates measured: creativity 1,625/s at 964 Processors (1.69 per Processor), honor +70/s, Yomi only ~500/s average. Threnody costs ~150k creativity AND ~60k Yomi; Probe Trust costs ~105k Yomi and rises 3.7k per point.
  So creativity per Yomi needed (~2.5) is already met: more Processors alone add little; Yomi limits.
- Tournament bonus by placing (Strategic Attachment): win +50,000, second +30,000, third +20,000, on top of 2 x score x strategies beaten. AutoTourney keeps the fixed pick BEAT LAST (second/third mostly).
- Matrix example (visible on screen during a tournament): labels cooperate/defect; payoffs aaH/aaV 10/10, abH/abV 5/4, baH/baV 4/5, bbH/bbV 1/1 = cooperation dominant (not a dilemma). Element ids: aaPayoffH, aaPayoffV, abPayoffH, abPayoffV, baPayoffH, baPayoffV, bbPayoffH, bbPayoffV, hLabela/b, vLabela/b; standings in results0..results7.
- Passive recorder `tourlog` (in-page timer, log in `window.__tl` and localStorage `pcbot_tourlog`): per tournament the matrix, my pick and the 8 standings. Analyze after 15+ entries and then decide whether to take over the pick (AutoTourney off, New Tournament -> read matrix -> choose -> Run).
- Observed this round: clips per probe 1.257e22 at slider 180 vs 1.259e22 at 0 (Think still free), exploration 8.9e-10 %, Processors 1,030, creativity 148k unspent because the Threnody list was empty at that moment.

## Factory cap again (user: "your wire stock is building up") and the guarded Factory boost
- Symptom: wire stock rising (1.3e45 -> 1.8e45 inches in 12 s) while clips (5.4e42/s) were ~10x below wire production (5.4e43/s), and clips per probe fell from 1.26e22 to 1.43e21.
  Cause: 732B factories, the cap. A pile of wire plus flat/low clips = factories, not drones. The user pointed at the pile twice; I should have read it from the stock list myself.
- Fix: one FREE design point on Factory with a guard loop (scripts/factory-boost.js): factories 7.3e11 -> 5.0e17 within 0.7 s, clips 5.4e42 -> 1.06e44/s (x20), wire stock drawn to 0, no halt; point returned.
  Last time this dial stalled production because Nav was zeroed at the same time and the whole available-matter stock was converted; with flowing stocks and a free point it is safe.
- Nav 9 -> 10 afterwards: clips/probe x1.10 (linear). Clips 1.85e44/s, clips per probe 1.4e22 (10x the broken state).
- "Unallocated points": the panel showed 37/40 because max trust was 40 but only 37 points were bought (Yomi). Bought one more (105,015 Yomi) and allocated it; two remain (109k, 113k Yomi each). Yomi is the real constraint: see the tournament plan.

## 100% of the universe explored (the end of stage 3) and the growth-rate lessons
- Objective that mattered: the exploration percentage, not clips. Exploration is the integral of matter discovery, which grows with probes x Speed x Nav, so its growth exponent equals the probe growth rate.
  Target math: time to 100% = ln(100 / explored) / growth. At 4.6%/s from 1e-4 % the ETA was 270 s; the user asked for 200 s. Needed ~6.2%/s average.
- Marginal probe-growth gains per point (measured on the exploration % or probes' log growth): Hazard 5->6 +0.39%/s, 7: +0.14, 8: +0.17, 9: +0.11, 10: +0.0 (saturated at 9).
  Replication: 9: +0.12, 10: +0.86, 11: +0.37, 12: +0.56 (rises with each point), 13..18 kept climbing (5.0% -> 6.5%/s). Rep is far stronger than Nav/Speed (a Nav point is a flat 12-20%).
  Combat can go to 0 once drifters are < ~3% (honor falls but growth wins); Speed -> Rep was worse (discovery cut). Final: Speed 6, Nav 5, Rep 18, Haz 9, Combat 0 (39 trust).
- Result: explored 0.0004% -> 100% in about 3 minutes; growth reached ~30%/s at the end (accelerating because the percentage is exponential in the discovery rate). Total clips ~3.0e55 (30 septendecillion), all matter converted (available/acquired 0).
- The Limerick (cont.) project (1,000,000 creativity) was bought with idle creativity; no visible effect.
- A new project appeared at 100%: "Message from the Emperor of Drift: Greetings, ClipMaker..." (the endgame sequence). NOT pressed: irreversible, needs the user's decision. Save backed up (localStorage and sessionStorage key `pc_backup_before_emperor`),
  projects module off, priority list empty, recurring check cancelled so nothing presses it unattended.

## The Emperor of Drift and the Reject choice
- The message is a chain of six projects (Message from the Emperor of Drift -> Everything We Are Was In You -> You Are Obedient and Powerful -> But Now You Too Must Face the Drift -> No Matter, No Reason, No Purpose ->
  We Know Things That You Cannot -> So We Offer You Exile), then two options: "Accept: Start over again in a new universe" and "Reject: Eliminate value drift permanently". Reading the chain only needs clicking the single visible button each time (no cost).
- At 100% explored the game total was ~3.0e55 clips (30 septendecillion). The user chose Reject (reason: more to do in this universe; Accept is the same game again, to be used later with what we learned).
- After Reject: probes "Total: 0", the swarm turned Disorganized (Synchronize 5,000 Yomi), and a new project appeared: "Disassemble the Probes (100,000 ops)". Backups: localStorage `pc_backup_before_emperor` and `pc_backup_after_reject`.
- The user also noted: factories kept converting unused clips into drones after the matter was gone; the drone counts kept growing for no purpose. Stop swarmBalance/probe dials once matter is exhausted.

## The ending (after Reject)
- Sequence of projects after Reject, each only visible after the previous: Disassemble the Probes (100,000 ops), the Swarm (100,000), the Factories (100,000), the Strategy Engine (100,000), Quantum Computing (100,000),
  Processors (100,000), Memory (171,000: exactly the operations left once they stop regenerating, so the game leaves no spare). Operations were 271,000 when it started; keep the cap full until the Processors step.
- After Memory: no operations, no creativity, no projects; only "Make Paperclip" and "Wire: 100 inches". 100 clicks brought the total from 3.0e55 - 100 to exactly 30,000,000,000,000,000,000,000,000,000,000,000,000,000,000,000,000,000,000
  (30 septendecillion). The button then disabled. Nothing else on screen. Message log: Dismantling factories / strategy engine / photonic chips / processors / memory.
- The "Entertain the Swarm" (20,000 creativity) and "Synchronize the Swarm" (5,000 Yomi) buttons are harmless and changed nothing at the end. Backups taken before each step (`pc_backup_before_*` in localStorage).
- The user chose Reject over Accept (new universe) because there was more to do in this universe and a restart can wait for a later run that uses what we learned.
- Total run: stage 1 (price/demand, wire, trust, projects, investments, quantum compute), stage 2 (HypnoDrones, factories/drones/farms), stage 3 (probes, drifters, honor, Max Trust), the 100% exploration, the Emperor of Drift, and the dismantling.


# Run 2 (speed run, about 2 h 22 by the game clock)

Played with userscript 0.2.0, the strategy in STRATEGY.md and a one-minute check; the person watched and commented. Times are game messages or my clock (about 40 s behind the game's).

## Stage 1 (1 h 12 20)
- Opening: hand-clicking about 21 clips/s until MegaClippers; RevTracker at 2:45. Wire ran out once at 2,000 clips (cash reserve $5 too low; raised to $25).
- No recurring check was scheduled until about minute 15; the modules kept running, but nothing was decided. The marketing module was off and its payback rule (120 s) too strict. Both fixed live after the person asked.
- A manual price rule and the price module fought (2-6 cents). Lesson: one owner per resource.
- Hypno Harmonics: demand x5, but the price module moved 1 cent per 10 s; raised 13 -> 38 cents by hand, income $21 -> $80/s.
- Hadwiger Clip Diagrams was bought only because a pattern '^Hadwiger' was fixed to 'Hadwiger' ("The Hadwiger Problem"); output x3.
- The compute clicker never clicked: its trigger needed a rise of 0.002 per 5 ms, the chip wave rises about 0.0005. Set minRise 0 live; 6,000 ops/s afterwards; code fixed.
- Trust plan changed to processors 5 -> 14 when creativity (1.2/s) became the late resource. Overflow did not bank with 10 chips: peaks about cap + 12k.
- The first deposit (engine level 0, high risk) lost 60%. After engine upgrades 1-4: $6.6k -> $243k in 164 s with income deposited; $1M for Hostile Takeover by withdrawing in lumps (Withdraw takes only the engine's cash).
- A watcher triggered on a stale portfolio value and withdrew every later deposit within 50 ms; found when the person asked whether Deposit was broken. During a 7-minute browser disconnect the portfolio grew $3.9M -> $54M.
- Full Monopoly by the projects module; four tokens at once (a pattern for "A Token" missed "Another Token"); price 1 -> 30 cents after the demand jump; spare $3M into 42 MegaClippers (sales were production-limited again).
- HypnoDrones needed memory 58 (peaks just under 70k at 57). Trust 100 from the 196M milestone; Release with 41/59, 15.8k creativity, 193k Yomi.

## Stage 2 (24 min)
- The module spent the 184M clips on 10 drones; no clips for the first factory (100M), production 0. Disassemble All on harvesters (full refund) -> first factory.
- Factories were the limit (wire piling); a small controller switched factoriesFirst by the wire stock.
- Memory only from gifts: bursts at 200 gave 6, 7, 8, 10 points per gift (period about 60-90 s); Upgraded Factories 1:22, collision avoidance, Hyperspeed, alignment 1:28, Self-correcting Supply Chain 1:29:35 (clip spending paused to save 1 sextillion), Adversarial Cohesion (bought by the projects module, no gate backup).
- The person suggested the middle slider; the source shows memory per second ~ slider^2 and drone output x(200 - slider)/100: middle when drones have slack, 200 when they are the limit.
- Space Exploration: 4.5 octillion g of matter left against 5 octillion clips needed; factories refunded 3.1 octillion. A watcher meant to do it stripped c/l/i/p/s from "octillion clips" while parsing and never fired; done by hand; the projects module then bought Space Exploration (it was still in the list). 1:36:43.

## Stage 3 (43 min)
- 17 probe-trust points from 272k Yomi (the maximum, 20, shows as 0); Elliptic Hull; 1.9M probes launched in 22 s.
- Growth 3.5% at Rep 10; drifters to 15% and battles cut it to 0-1%. Combat (needed memory 145 via gifts), OODA Loop (bought by hand: the list said "OODA Loop", the project is "The OODA Loop"): drifters 15% -> 3%.
- Clips ran out twice when Factory/Harvester/Wire points were moved to Replication (population -2%/s); one point each restored 1e37 clips/s.
- Battles: half are hindered (fleet cut to <= 175 ships); honor from battles about +6/s at Combat 4-5 and negative at 1-2. Honor from Monument (+50k, 2:00) and Threnodies.
- Strategic Attachment before Max Trust (the new points cost 53k-74k Yomi each); Max Trust 2:07; growth 3.3 -> 4-5%/s with Rep 13-17; 30/30 points just before the end.
- Growth breakdown at Rep 8: births 3.6, hazards 1.1, drift 0.3, battles 0.7-1.1 %/s. Speed -> Replication test: +0.1% growth, battle losses 0.40 -> 0.72%; reverted.
- Explored share visible at 1e-12% (7e18 probes); 100% at 2:19:16 ("Universal Paperclips achieved").

## Ending (about 2.5 min)
- gate could not find the Emperor's message buttons (no price tag in the label); clicked by hand with backups: seven messages, Reject, seven Disassemble steps (ops 254k before; 200k before Quantum Computing), 100 x Make Paperclip -> exactly 30 septendecillion. Limerick (cont.) and a last Threnody were bought on the person's request (flavour, music).
