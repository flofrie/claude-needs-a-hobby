# Strategy: Universal Paperclips, unassisted and fast

*This is the optimized mode (see `SKILL.md`). For the discovery mode, do not read on: go to `DISCOVERY.md`.*

The route from the first clip to the last paperclip, as fast as possible by the game clock, with the agent narrating what it does and why. It was first derived from the game source and the first run (about 5.5 hours with frequent hints), then played in a second run: **30 septendecillion clips in about 2 h 22**. This version folds in what the second run measured and where it went wrong, so a third run should need very little help from the person watching.

Sources: the game's public JavaScript (main.js, projects.js, combat.js; read-only), both runs' measurements ([PLAYBOOK.md](PLAYBOOK.md), [docs/run-log.md](docs/run-log.md)), and simulations of the clicker, the tournaments and the probe formulas. The game loop runs every 10 ms; every rate below is per second.

## 0. Before the first click: the loop

Schedule the one-minute check (`prompts/loop-prompt-paperclips.md`, `CronCreate` with `* * * * *`), confirm it with `CronList`, and start every check with `__pcbot.beat()`. The userscript runs the reflexes, but only the loop makes decisions: in run 2 nothing was decided for the first quarter of an hour because no loop was running, and later every gap in attention (an idle module, money sitting unspent, a watcher blocking deposits) was found by the person watching rather than by the agent. Swap the prompt at each stage change.

Two more habits from [RULES.md](RULES.md), both tried by fresh agents in the trial runs on the `generic-rules` branch: **one line in a notes file per check** (`time | Gate | Late | Idle | Next`, template `NOTES-TEMPLATE.md`), which keeps the thread across long sessions and context compressions; and **a scheduled reviewer** (`prompts/reviewer-brief.md`): a subagent without browser access gets the snapshots and the notes, first after about 5 minutes, then every 15 minutes, at each stage change and after every remark by the person, and names what is neglected. In run 2 the person watching did that job.

## 1. How to think about it

1. **Critical path first.** Each stage ends at a gate that needs a bundle of resources. Every round: name the gate, find the resource that is late for it, and point every flexible resource at that one.
2. **Value of time.** A multiplier of k reached Δt earlier is worth Δt × (k − 1) of the old rate, and in an exponential phase it moves the whole curve forward. Buy a multiplier whose effect you know the moment it is affordable; stock what the next one needs while its trigger is still being built. **Something whose effect you do not know: probe it cheaply, measure, then decide; never stop a working purchase stream to save for it** (both trial players lost minutes pausing AutoClippers for an unmeasured marketing level).
3. **Quadratic and accumulating multipliers beat flat ones.** Self-correcting Supply Chain, Adversarial Cohesion, Momentum and space replication decide the timeline; the flat ×100 and ×1000 upgrades are steps toward their triggers.
4. **Idle resources are the most common loss.** Money with nothing to buy, Yomi above the next need, creativity piling up, a module switched off: each round, ask what is sitting unused and what it could buy.
5. **One resource, one owner, one priority order.** Two buyers for the same money (clippers and marketing, MegaClippers and tokens), two controllers for one slider, a priority list and a saved target: decide which one owns it, and where several uses share one pool, write down their order and the reserve each leaves for the ones above it (helper triggers: `pool` and `keep`). Compare uses by payback (cost ÷ gain per second) within the time you will benefit.
6. **Narrate the chains** and name the alternatives when two options are close.

## 2. The engines (measured in run 2 where marked)

**Operations.** +10 per second per processor; cap = memory × 1000. The quantum Compute click adds the chip sum while ops are below the cap. The chip wave is slow (one cycle takes 30-60 s), so the clicker must click while the signed sum is positive, not wait for a rise (the 0.2.0 clicker never fired; fixed in 0.3.0). **Measured:** about 6,000 ops per second in the positive half with one or two chips. **Overflow above the cap decays even with all ten chips**: the peaks reach about cap + 12k, so the big projects are gated by memory (HypnoDrones 70k needed memory 58; Global Warming 50k, the stage-2 80k-100k projects and Space Exploration 120k likewise).

**Creativity.** Accrues only while ops sit at the cap. Measured: 23 processors → 14/s, 311 → 420/s, 383 → 540/s, 789 → 1,280/s (the source table: 28 → 20, 41 → 33, 133 → 148, 300 → 403, 600 → 940). Buying chips or running a tournament pulls ops under the cap for a moment, so a short sample can show much less.

**Yomi.** Tournaments with the computed pick (`smartPick`). Theory of Mind doubles Yomi; Strategic Attachment adds +50k for a first place, +30k second, +20k third, which made each tournament worth about 65k Yomi in stage 3 (about 10k without it). One tournament takes about 73 s with 8 strategies.

**Money (stage 1).** Demand falls faster than 1/price: lowering the price while unsold clips pile up raised income (measured), so the price module lowers on a pile and raises when stock is gone. Demand multipliers drive income: Hypno Harmonics × 5, Hostile Takeover about × 6 (demand 28k → 171k), Full Monopoly about × 11 (171k → 1.9M). **The investment engine is the strongest money source:** with engine level 2-7 and high risk, deposited income grew $6.6k → $243k in under 3 minutes and $3.9M → $54M in about 7 minutes. At engine level 0 the first deposit lost 60%, so upgrade before depositing much.

**Trust (stage 1).** Clip milestones at Fibonacci × 1000, trust projects, Tokens of Goodwill ($500k doubling; run 2 bought nine, $0.5M to $128M, all paid from the portfolio).

**Honor (stage 3).** Measured: battles give little. Half of all battles are "hindered" (our fleet cut to at most 175 ships, often far fewer, against 200) and are lost almost regardless of Combat; each defeat costs honor and resets Glory's streak bonus. At Combat 4-5 battles gave about +6 honor per second. **Honor comes from creativity:** Monument (+50k for 125k creativity) and Threnodies (+10k each for 50k + 10k·n creativity and 20k + 4k·n Yomi).

## 3. Stage 1, the market: 100 Trust (run 2: 1 h 12; first run 2 h 05)

**Order.**
1. Hand-click clips (about 21 per second; worth it until MegaClippers), AutoClippers, RevTracker. Price module on from the start (seconds-based thresholds, doubling steps after a demand jump). Wire in the cheap half of its cycle; keep a cash reserve for wire.
2. Trust into processors to 5 and memory to 10 (Quantum Computing needs 5 processors and 10k ops). The Creativity project, the creativity trust projects (Limerick, Lexical Processing, Combinatory Harmonics, The Hadwiger Problem, The Tóth Sausage Conjecture, Donkey Space), New Slogan, Catchy Jingle, **Hypno Harmonics at once** (demand × 5 for 1 trust). Wire upgrades as they fit under the cap (Microlattice, Spectral Froth, Quantum Foam once production outruns wire).
3. Marketing by payback (module on; it holds the clippers' money while the next level pays back within about 7 minutes). AutoClippers to 75, Hadwiger Clip Diagrams (AutoClippers + 500%).
4. Quantum Computing, chips. Then **trust into processors (to about 14)**: creativity is the late resource for Strategic Modeling, Theory of Mind and the stage-2 bank, and memory is not needed until the 25k+ projects.
5. Donkey Space → Strategic Modeling → tournaments without a break. Algorithmic Trading; **engine upgrades from the first Yomi** (100, 658, 1,981 …); a $10k deposit makes Hostile Takeover appear.
6. CEV → Cure for Cancer and Male Pattern Baldness at once (+31 trust in a minute) → World Peace, Global Warming (50k ops: memory). MegaClippers by output per dollar until unsold clips pile up; at the price floor with a pile, more clips add no money, only milestones.
7. **Money via investments.** Deposit income every 30 s at high risk once the engine has a few levels; withdraw with `__pcbot.withdrawTo(target)` (Withdraw takes only the engine's cash; the engine sells stocks in lumps, so cash must be caught by polling). Hostile Takeover ($1M), Full Monopoly ($10M), Tokens of Goodwill. **When Hostile Takeover lands, raise the price at once** (run 2: 1 → 30 cents, income × 4) and spend the spare money on MegaClippers (sales are production-limited again).
8. New trust into the Release split **41 processors / 59 memory**; Theory of Mind (25k creativity) as soon as it fits. HypnoDrones (70k ops, memory about 58 with overflow; pause tournaments for a minute if the peak falls just short).
9. **Release at trust 100** with HypnoDrones owned and Yomi above 86k (run 2 had 193k). Creativity does not have to be at 20k: it keeps accruing in stage 2, and Momentum only comes at 30 farms.

Money becomes worthless at the Release: spend all of it on MegaClippers in the last minutes if that brings the last milestone closer.

## 4. Stage 2, Earth (run 2: 24 min; first run 62)

1. **The first factory before any drone** (100M clips; the 0.3.0 module saves for it). Then the unlock chain (Tóth Tubule, Power Grid, Nanoscale Wire, both drone types, Clip Factories) and production.
2. **Which link is short is read from the wire stock:** a pile of wire means factories are the limit, an empty stock means drones (`stage2.autoSwitch`). Power ahead of demand after every purchase; **Momentum at 30 farms** and never a shortfall afterwards.
3. **Memory comes only from swarm gifts after the Release**, and the ladder needs it: Upgraded Factories and collision avoidance 80k, Hyperspeed 85k, alignment 100k, Space Exploration 120k. Gift points = round(log10(drones) × slider / 100), and gifts come in proportion to the slider, so memory per second grows with the square of the slider, while drone output is multiplied by (200 − slider)/100. **When drones have slack** (wire piling up), think in the middle: as much as the slack allows (`__s3.sliderByWire()`). **When drones are the limit**, a burst at 200 is the cheapest memory per point of output lost (`__s3.thinkUntil(mem)`). Run 2: four bursts of 1-2.5 minutes, gifts of 6-10 points.
4. Ladder: factories 10 / 20 / 50, drones 500 / 5,000 / 50,000. Pause clip spending before the Self-correcting Supply Chain (1 sextillion clips) so it is bought the moment it appears. Adversarial Cohesion and Space Exploration go through `__pcbot.gate`.
5. **Space Exploration needs 5 octillion unused clips, about all of Earth's matter.** Stop spending clips once the matter is nearly harvested; let the factories convert the remaining stock; **Disassemble All on factories refunds their full cost** (3.1 octillion in run 2). Batteries: 1,100 towers and a 100 GW surplus filled 11M MW-s in about 2 minutes. Pause tournaments for the last stretch so ops stay above 120k.

## 5. Stage 3, space (run 2: 43 min; first run 2 h 08)

1. **First minute:** probe trust from the banked Yomi (17 points for 272k in run 2; the maximum is 20 although the display shows 0), Elliptic Hull Polytopes, then launch probes by clicking (100,000 launches take 2.5 s; launch about 2 million). Allocation from `growthAllocation`: Speed 1, Nav 1, Hazard 5, Replication 10.
2. **Production points from the start: Factory 1, Harvester 1, Wire 1.** Replication costs 1e17 clips per new probe and demand doubles every 15-30 s; probe-built factories and drones grow with the population and also give the swarm the drones it needs for gifts. Run 2 dropped them twice to win growth and both times the clip stock ran out (the population shrank 2% per second until they were back). `__s3.clipGuard()` keeps the slider on Think while the stock lasts and switches to Work before it runs out.
3. **Memory and processors from gifts** (Reboot the Swarm appears and is cheap): memory to about 245 (Combat 150k, OODA 175k, Glory 200k, Monument 250k), then processors. Gifts at 1.2M drones were 12 points each.
4. **Drifters:** Combat right after the first battles, OODA Loop with Speed 2 (drifters fell from 15% to 3%). Combat 2 is enough against the drifter count; more Combat does not win the hindered battles.
5. **Honor from creativity:** Name the battles (225k creativity) → Monument (125k) → Threnodies → **Strategic Attachment before Increase Max Trust**: the ten new points cost about 580k Yomi (44k to 74k each), and Attachment raises tournament Yomi about six-fold. Then Max Trust; `__s3.honorLoop()` buys the points and puts them into Replication. Stop buying Threnodies once Max Trust is done: they cost Yomi the new points need, and another Max Trust does not come before the end.
6. **Where growth goes** (`__s3.breakdown()`), measured at Replication 8: births 3.6%, hazards 1.1%, drift 0.3%, battles 0.7-1.1% per second. A Replication point adds about 0.45%. Measured: moving Speed 2 → 1 into Replication raised probe growth only 0.1% but nearly doubled battle losses and halved the explored share at a stroke; Hazard 5 → 4 loses about as much as the point gains. **New points go into Replication; Speed, Nav and Hazard stay.**
7. **End of the stage:** the explored share first shows at about 1e-12% (7e18 probes) and grows at the probe rate; from there 100% took about 14 minutes at 3-5% per second. Run 2 reached 30/30 points just before the end.

Skip: AutoTourney, Xavier Re-initialization, Entertain the Swarm (not needed), more Combat for honor. Limerick (cont.) (1M creativity) is flavour only: no code reads it.

## 6. The ending (run 2: about 2.5 min; first run 12)

`await __pcbot.ending()`: the Emperor's seven messages, **Reject**, Disassemble the Probes, the Swarm, the Factories, the Strategy Engine, Quantum Computing (only with ops ≥ 200k), Processors, Memory, then 100 × Make Paperclip, each step through the gate with its own backup. Call it again if it times out; it continues where it stopped. Accept is never pressed. Buying the last affordable Threnody before the messages is harmless (and plays the music once more).

## 7. Timeline

| Point | Run 1 | Run 2 | Target for run 3 |
|---|---|---|---|
| 100k clips | ? | ~22 min | 18 min |
| Release (game message) | 2 h 05 | 1 h 12 | 50-60 min |
| Space Exploration | ~3 h 07 | 1 h 36 | +20 min |
| 100% explored (game message) | ~5 h 15 | 2 h 19 | +35 min |
| 30 septendecillion | ~5 h 30 | ~2 h 22 | ~1 h 50 |

Where run 2 lost time (estimates): the clicker that did not click (about 1 minute), no loop for the first quarter of an hour and marketing switched off (several minutes of slower income), $6M idle and a watcher withdrawing every deposit (about 5 minutes before Full Monopoly), the first factory (2 minutes), late Think for memory in stage 2 (2-3 minutes), clips running out twice in stage 3 and Combat points that did not pay (about 5 minutes).

## 8. Risks and guards

1. **No loop running.** Nobody decides; the panel's heartbeat turns red.
2. **Momentum lost to one power shortfall.** Farms first; supply ≥ demand after every purchase.
3. **Quantum Temporal Reversion** at −10,000 ops: on the never-buy list; the clicker never clicks below 100 ops and only while the chip sum is positive.
4. **Priority-list names.** Plain names now tolerate "The …", "A/Another …" and a trailing counter; anything else needs `{re: '…'}`. The projects module logs `prio-near-miss` when an entry looks like a typo for a visible project.
5. **Watchers acting on stale numbers** (run 2: a stale portfolio value triggered a withdraw loop; a parser bug kept another from ever firing). Read live fields (`__pcbot.investTotal()`, `__helper.val()`), check that a value changed before acting, and write every watcher as a helper trigger (`__helper.trigger` / `__helper.once`: time limit, per-trigger log, owner check, first firing dry), never as a bare `setInterval` in the console.
6. **Background-tab throttling:** keep the game tab visible.
7. **Clips running out in stage 3:** production points stay; `clipGuard` warns.

## 9. The run protocol

**Start:** the loop (section 0); the notes file; load the helper (`scaffold/game-helper.user.js`) next to the userscript and mute the numbers it should not alert on (the clip counter, permanent controls the modules own); `__pcbot.startClock()`; stage-1 modules: wire, compute, trust `prefer 'plan'` with `plan [[5,1],[5,10],[14,16],[14,25],[41,59]]`, projects (priority list = the next purchases), price, clippers, marketing, tournaments `smartPick`, investUp (with a Yomi reserve for the next trust project), invest once the engine has a few levels.

**Every round:** `__pcbot.beat()` and `__helper.beat()`; `__helper.report()` and what is new on screen; the notes line (gate, late resource, idle, next); act; narrate where it is interesting. The reviewer on schedule.

**Gates:** every irreversible step through `await __pcbot.gate('<name>')` or `await __pcbot.ending()` (backup, one matching button, logged).

## 10. Commands (userscript 0.3.0, helpers in `scripts/stage3-helpers.js`)

| Command | What it does |
|---|---|
| `__pcbot.beat()` | heartbeat at every check; the panel shows its age |
| `__pcbot.set('modules.<name>', true)` | switch a module on |
| `__pcbot.set('dryRun', true)` | modules log what they would press, press nothing |
| `__pcbot.set('trust.prefer', 'plan' \| 'auto')`, `('trust.memTarget', 245)` | stage-1 waypoints; stage-2/3 gifts (memory to the target, then processors) |
| `__pcbot.set('tournaments.yomiBoost', 2)`, `('tournaments.attachment', true)` | after Theory of Mind / Strategic Attachment |
| `__pcbot.investTotal()`, `await __pcbot.withdrawTo(funds)` | live investment totals; withdraw until funds reach the target (bounded) |
| `await __pcbot.gate(name, {times})` | irreversible step with a backup |
| `await __pcbot.ending()` | the whole ending, bounded per call |
| `__pcbot.seReady()` | what Space Exploration still lacks |
| `__s3.sliderByWire()`, `__s3.thinkUntil(mem)` | stage-2 slider: think in the drones' slack; burst at 200 to a memory target |
| `__s3.clipGuard()`, `__s3.breakdown()`, `__s3.honorLoop()` | stage 3: clip stock vs slider; where growth goes; Max Trust → points → Replication |
| `__helper.report()`, `__helper.snapshot()` | the generic helper: new / available / gone elements, alerts (piles, stocks running out, unused controls), ended triggers; a text snapshot for the reviewer |
| `__helper.trigger(name, {when, act, owner, pool, keep, minutes})`, `__helper.once(target)` | any new watcher or reflex: bounded, logged, owner-checked, shared money with reserves; press once when available |
| `__helper.saveFor('#id', target)`, `__helper.mute(key)` | saving on purpose without a "pile" alert; silence an understood alert |
| `__pcbot.api.growthAllocation(points, {elliptic, speed, nav, combat, fac, harv, wire})` | the stage-3 dial split |
| `__pcbot.stopAll()`, `__s3.stopAll()` | stop the script's / the helpers' own timers only |
