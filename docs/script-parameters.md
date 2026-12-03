# Setting parameters and stop points for scripts

Scripts in this repo (userscript modules and console loops) cost real resources when they are wrong. This guide is the method for choosing their parameters and, most importantly, their **stop conditions**. The next run should treat it as a checklist.

## The method

For every automatic action write down, before running it:

1. **Purpose and metric.** What should rise, measured one step downstream of the action (per-unit where growth is exponential).
2. **Parameters and where each comes from.** A number you cannot derive from a measurement is a guess: mark it and test it.
3. **A stop condition and a revert rule.** Time cap, count cap, and a metric guard ("stop if clips fall by 60%"). Bulk loops need a target count.
4. **A kill switch you control.** Every timer is registered (`__pcbot.timers`, `__pcbot.stopAll()`); scripts you start in the console get a `window.__stop` flag checked each iteration.
5. **Logs.** One line per decision (what, why, before/after value). A status function that returns one line.
6. **A dry run.** Run the decision function with the real readings but without pressing, compare against what you would have done, then enable.
7. **A re-check trigger.** The scale at which the parameter stops being valid (10x change in drones, probes, wealth).

Run each script for one full cycle while watching the metric, then leave it on only if the metric improved and no stock or other metric got worse.

## Modules and what to set

| Module | Parameters (defaults) | Where the value comes from | Stop / guard | Failure seen |
|---|---|---|---|---|
| wire (stage 1) | `lowInches 12000`, `spoolInches 5000`, `maxPerTick 2` | wire use per second x time to refill; spool size | per-tick cap; floor so funds are never all spent | depositing all funds starved wire |
| price (stage 1) | `unsoldLow`, `unsoldHigh`, `raiseIfSoldAtLeast 0.97`, `lowerIfSoldBelow 0.9`, 10 s tick | the unsold stock the sales rate can clear; elasticity | do not move twice within the settling time of the demand reading | referenced a nonexistent element for a while |
| units (stage 1) | `ratio 15` | output per dollar of each unit type; escalation ~8% per unit | withdraw-buy-redeposit with timeouts; verify the cost before clicking | clicked before checking the cost |
| invest | risk level, `depositEveryMs`, `minFunds` | variance you can afford against expected return | keep a funds floor for wire | (not tested live) |
| compute | `fastGapMs 15`, `probeGapMs 250`, `minRise 0.002` | the qChip opacity cycle; overflow decays in ~8 s | probe slowly when the last result was negative | none after the trigger was fixed |
| trust | `prefer` `'processor'` or `'memory'` | what is limiting: creativity rate (Processors) or the operations cap (Memory) for a project you can name | accepts both spellings; check the log line ("Processor added" / "Memory added") | a typo silently bought Memory |
| projects | `prio` list, `avoid` list | only what you want bought now; regex when names change | hard never-buy list (release, endgame choice, Accept/Reject, every Disassemble) | a loose pattern released the stage; an old entry spent saved creativity |
| tournaments | `minOps 16000..92000`, `stopAtYomi` | operations spent per tournament against the cap; what Yomi is for | pause when a project needs the operations; AutoTourney can replace it | tournament spending paused creativity (only when operations dipped below the cap) |
| stage2 (`stage2Spend`) | `margin 0.05`, `hwRatio 1`, `factoriesFirst`, `droneMW 1`, `factoryMW 200` | power per unit; headroom so purchases never push performance below 100% | switch to `factoriesFirst` when matter is gone; stop buying drones then | overshooting drones without farms (63% performance) |
| stage3 launcher | `perTick 20` | none: it was irrelevant once Replication ran | off | n/a |
| probeTune | `settleMs`, `measureMs`, `gain 0.05`, floors via `minPoints` | clips per second over 8 s | **do not run unattended**: it is blind to stocks, drifters and unbuilt drones | caused three incidents (zeroed Speed/Nav, Wire, Combat) |
| swarmBalance | band `lo 0.7`, `hi 1.0`, 2 s tick, `sync true` | the point where the swarm disorganized (333:1); a band well inside | switch off when matter is gone | drone counts kept growing for no purpose after the matter ended |
| tourlog | 500 ms tick | none (passive) | `clearInterval(window.__tlTimer)` | none |
| factory boost (console) | guard: factories x10 or clips -60%, 28 s cap | measured: x680,000 in 0.7 s | needs one FREE point and flowing stocks; point returned at the end | earlier uncontrolled use halted production |
| Think test (console) | ratio >= 0.9 against slider 0 | per-unit output | restore the slider; never 200 | misread a stockpile-buffered result as "free" |

## Userscript 0.2.0 additions

All modules press buttons through one `click()` that honours `__pcbot.set('dryRun', true)`: in dry-run they log what they would press and press nothing. Run every new module one cycle in dry-run on the fresh game before switching it on.

| Module / tool | Parameters (defaults) | Where the value comes from | Stop / guard |
|---|---|---|---|
| tournaments (`smartPick`) | `sims 200`, `yomiBoost 1` (2 after Theory of Mind), `attachment false` (true after Strategic Attachment), `minOps 16000` | the game's tournament code, simulated exactly (`tourneyBestPick`); +24% Yomi over the best fixed pick, +35% with Attachment | pick computed once per matrix; RANDOM handled as a Monte Carlo average; ~1.5 ms per decision |
| compute | `minOpsToClick 2000` (new), 15 ms fast gap | negative clicks subtract ops; −10,000 offers Quantum Temporal Reversion (a reset) | no clicks below 2,000 ops; QTR on the never-buy list; `stats.peakOverflow` shows banked ops |
| wire (`mode 'cycle'`) | `emergencyInches 1500`, `targetInches 20000`, `cheapFraction 0.5`, `history 300` | the price follows base + 6·sin(n); every purchase raises the base by .05 | buys only in the cheap half of the observed range unless nearly out; per-tick cap |
| trust (`prefer 'plan'`) | `plan [[5,1],[5,10],[5,35],[41,59]]` | Quantum needs 5 processors; chips 1-8 need ~35k cap; the Release split 41/59 (41 processors = 33 creativity/s) | only spends free trust; fallback split 33/67 if overflow does not bank |
| trust (`prefer 'auto'`) | `memTarget 125` | stage-3 projects of 100k-125k ops (Reboot the Swarm, Elliptic Hull) | memory to the target, then processors |
| clippers | `autoTarget 75`, `reserve 50` | MegaClippers unlock at 75 AutoClippers; Mega 500 clips/s per unit | buys only above the cash reserve; waits for the better unit |
| marketing | `maxPaybackSec 120`, `reserve 50` | +10% demand per level; revenue ≈ demand multipliers × clips/s^0.13 | payback rule; reserve |
| investUp | `maxCost 5000`, `yomiReserve 0` | each upgrade +.01 gain probability; cheap ones compound early | never below the Yomi reserve (set it to what CEV/World Peace need) |
| stage2 (`factoryTargets`) | `[10, 20, 50]`, `minDronesPerFactory 2` | Upgraded / Hyperspeed / Supply Chain triggers | factories only with drones to feed them; power margin check after each purchase |
| milestones | 1 s tick | game-clock comparison with the first run | passive |
| `gate(name, {times})` | exact label | pre-approved irreversible steps | backup first; exactly one matching enabled button; refuses Quantum Temporal Reversion |
| `burst(seconds)` | ≤ 180 s at slider 200 | gift points per percent of output lost rise with the slider | bounded; restores the slider; use only when drones are not the limit |
| `seReady()` | — | Space Exploration bundle | read-only |

## Userscript 0.3.0 changes (from run 2)

| Module / tool | Parameters (defaults) | Where the value comes from | Stop / guard |
|---|---|---|---|
| compute | `minSum 0.05`, `minOpsToClick 100` | the chip wave takes 30-60 s per cycle; a per-tick rise threshold never fired | clicks only while the signed chip sum is positive |
| price | `lowSec 2`, `highSec 30`, `maxSteps 16` | thresholds in seconds of production scale with the game; demand jumps x5-x11 | step doubles while the direction repeats, back to 1 on a change |
| clippers + marketing | `marketing.holdPaybackSec 400`, `maxPaybackSec 700`, `reserve 15` | +10% income beat ~1% more clips several times | clippers keep the money the next marketing level needs |
| projects | plain names tolerate "The/A/An/Another" and a trailing number | three missed purchases from exact names | logs `prio-near-miss` once per likely typo |
| HARD_NEVER | + Space Exploration, Adversarial Cohesion, the seven Emperor messages | both were bought by the list without the gate's backup | only `gate` / `ending` press them |
| stage2 | `autoSwitch true`, `wirePileSec 5`, `wireShortSec 1`; first factory first | the 184M clips at the Release went to drones; wire piles named the limit | no drone before the first factory; matter 0 -> factories only |
| invest | `depositEveryMs 30000`, `minFunds 3000`; `PC.investTotal()`, `PC.withdrawTo(target, maxMs)` | Deposit moves all funds; Withdraw only the engine's cash | `PC.hold` pauses deposits while withdrawing; 28 s cap |
| ending | `PC.ending(maxMs, minOps 200000)` | the gate could not see labels without a price tag | one step per gate call, ops guard before Quantum Computing, never Accept |
| heartbeat | `PC.beat()`, `heartbeat.warnMs 180000` | no loop for the first quarter of an hour | panel shows the age of the last check, red after 3 min |
| helpers (`scripts/stage3-helpers.js`) | `sliderByWire(3, 20)`, `thinkUntil(mem)`, `clipGuard()`, `breakdown(ms)`, `honorLoop('Rep')` | the controllers written live in run 2 | each is a registered interval with a time limit and a log; `__s3.stopAll()` |
| generic helper (`scaffold/game-helper.user.js`) | `trigger(name, {when, act, everyMs, maxPerMin, maxTotal, minutes 120, owner, pool, keep, dryFirst true})`, `once(target)`, `saveFor(key, target)`, `mute(key)` | the console watchers of run 2 (three of them buggy) and two trial runs | time and count limits, first firing dry, per-trigger log, owner lists may not overlap, shared pools act only above their keep |

## Stop points that earned their place

- **Count and time caps on every loop** (battery purchases, factory boost, balancer).
- **Per-unit metric guards** (clips per probe, not clips per second).
- **Floors on feed dials** (Speed, Navigation, Wire never 0) and on stocks (wire).
- **Ceilings that saturate**: Hazard stopped helping at 9; do not keep spending points past the measured saturation.
- **Resource ownership**: one resource, one owner. The project list owns creativity; the trust module owns gifts; the design panel is changed by one controller at a time.
- **Phase switches**: when matter is gone, stop drone, balancing and tuning modules; before the ending, cancel loops.

## Experiment protocol (use it for any parameter you cannot derive)

```
hypothesis:   "raising X by one step raises metric M by about d"
metric:       M, per-unit, measured over a window w (8-15 s; 3-5x the settling time)
baseline:     two windows before the change; note drift between them
change:       one step on one dial; wait for the game's tick (250 ms) between lower and raise
measure:      window w after the change
decision:     keep if M improved by more than the baseline noise; otherwise revert and record it
record:       the numbers in the run log: before, after, noise, scale (so it can be re-checked later)
```

## For the next run

Answered in run 2: the price controller lowers on a pile (demand falls faster than 1/price) and raises in doubling steps after a demand jump; processors before memory early in stage 1 (creativity was late); investments at high risk pay hugely once the engine has a few upgrades, and lose at level 0; the HypnoDrones gate was late on memory, not trust.

Still guesses, to measure in run 3:

- The 0.3.0 defaults that were written from run 2 by hand and not yet played: `price.lowSec/highSec/maxSteps`, `marketing.holdPaybackSec`, `stage2.wirePileSec/wireShortSec`, `sliderByWire(3, 20)`, `clipGuard` thresholds.
- Investment risk level against return at each engine level (run 2 used high risk throughout).
- When to switch the invest module on (engine level, size of the first deposit), and whether `units` (withdraw, buy, redeposit) beats `withdrawTo` by hand.
- Whether Combat 2 stays enough against drifters at 30+ points, and whether Nav 2 pays once the explored share is visible.
