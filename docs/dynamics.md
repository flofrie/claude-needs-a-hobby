# Dynamics: what depends on what

A causal map of the game, so that parameters and stop points can be reasoned about instead of guessed. Arrows mean "raises" unless stated. Everything marked (measured) was observed in the first run with numbers in [../PLAYBOOK.md](../PLAYBOOK.md); everything marked (hypothesis) is my reading and should be tested in the next run. The exact formulas from the game's source (operations, creativity, tournaments, trust, swarm, probes) are in [../STRATEGY.md](../STRATEGY.md) sections 2-5; where they differ from this map, the source wins.

How to use it: before changing a parameter or writing a controller, find the chain it sits in, name the stock upstream and the stage downstream, and decide which metric would move first and which would move last. A change is judged on the metric one step downstream of it, not on the final output.

## Stage 1: market

```
price ──(elasticity > 1)──> demand ──> sales ──> funds ──> wire, AutoClippers, MegaClippers, Marketing
Marketing ───────────────> demand
wire ──────────────────────────────────────────────────> clips (no wire = no clips)
clips (milestones) ──> Trust ──> Processors (ops/creativity rate) and Memory (ops cap, +1,000 each)
Processors + Memory ──> operations ──> projects, tournaments
operations at the cap ──> creativity (accrues only at the cap)
tournaments ──> Yomi ──> investment-engine upgrades (and later Swarm Computing, Probe Trust)
investments ──> funds (risk level trades variance for expected return)
quantum Compute ──> operations above the cap (decays to the cap in ~8 s: spend it fast)
```

- (measured) A price controller needs three numbers: stock of unsold clips, whether what is made is sold, and the revenue rate. Raise only when stock is gone and everything made sells; lower when unsold stock piles up.
- (measured) Unit purchases: price escalates about 8% per unit; compare output per dollar between unit types and use a ratio rule (buy while cost x ratio <= wealth).
- (measured) Wire is a consumable input: a stock near zero stops production; a controller must keep a floor, and depositing all funds into investments can starve it.
- (measured, run 2) Quantum Compute refills ops within seconds, but overflow above the cap decays even with ten chips (peaks about cap + 12k), so memory gates every big project. Strategic Modeling waits for Donkey Space (250 creativity), so early creativity is on the critical path. Demand falls faster than 1/price (lowering the price raised income), and demand multipliers dominate income. The investment engine, once upgraded with Yomi, outgrows income by far and pays for Hostile Takeover, Full Monopoly and the Tokens of Goodwill.

## Stage 2: Earth (about 6e27 g of matter)

```
matter ──> harvester drones ──> acquired matter ──> wire drones ──> wire ──> factories ──> clips (unused clips = currency)
unused clips ──> buy drones / factories / solar farms / Battery Towers
solar farms ──> power ──> performance = production / consumption   (factory 200 MW, drone 1 MW, farm ~50 MW)
projects (x100, x1000 on drones and factories) multiply the rates above
Swarm Computing ──> Work/Think slider ──> gifts (gift points) ──> Processors or Memory   (after the Release the only source of memory)
```

- (measured) Output is the minimum over the chain; the limiting link was wire first, then factories, then matter. After each purchase the limit moves.
- (measured) When power-limited, total output is proportional to power, so only farms help; drones add power draw (1 MW each), so buying drones without farms lowers performance.
- (measured) Matter is finite: the stage ends the matter, not the clips. A project that multiplies drones (alignment, adversarial cohesion) turns "years" of matter into minutes.
- (measured) The gate to stage 3 (Space Exploration) needs operations, stored power and unused clips together; the stored power comes from a surplus, so the Battery Towers need farms built first. The 5 octillion unused clips are about all of Earth's matter: stop spending clips near the end, and Disassemble All on factories refunds their cost.
- (source + measured, run 2) Slider: gift size and gift rate are both proportional to the slider, so memory per second grows with its square; drone output is multiplied by (200 − slider)/100. With drones in surplus think in the middle up to their slack; with drones the limit, short bursts at 200 cost the least output per point.

## Stage 3: probes

```
births (Replication) ─┐
                      ├─> probe population ──(x Speed x Navigation)──> matter discovery ──> available matter ──> harvest ──> wire ──> factories ──> clips
losses: hazards (Hazard dial), drift (fixed share), combat (Combat dial, Speed via OODA)     └─> exploration %  (integral of discovery)
drift ──> Drifters ──(fight)──> combat losses and honor (victory +200 and streak bonus, defeat -; half the battles are hindered and lost)
creativity ──> Monument (+50k), Threnody (+10k each) ──> honor   (run 2: the main honor source)
honor ──> Increase Max Trust (91,118 each) ──> more design points (bought with Yomi) ──> every dial above
Factory/Harvester/Wire points ──> probe-built factories and drones ──> clips (1e17 per new probe) and swarm drones (gifts)
Yomi ──> Probe Trust points, honor projects (Threnody series), swarm sync
creativity (Processors) ──> honor projects, Monument, Limerick
swarm drones ──(Think)──> gifts (Trust) ──> Processors / Memory ──> creativity rate (in steps), ops cap
Harvester/Wire drone balance ──> swarm Organized/Disorganized ──> gifts on/off
```

- (measured) Discovery per probe is proportional to Speed x Navigation (each point is a flat 12-20% at those levels); growth of the population is the exponent, so Replication and Hazard dominate in the long run.
- (measured) Drift takes a fixed share of the population per second (about 0.36%), independent of the launcher, Replication and Think. It is controlled only by killing drifters (Combat, Speed after OODA) or by outgrowing them.
- (measured) The Factory dial converts available matter into factories and can drain the stocks and halt production; a wire pile with falling clips per probe means factories are the cap.
- (measured) Think costs production only when working drones fall below what discovery can use.
- (measured) Exploration percentage grows with the same exponent as the probes; time to 100% is ln(100/explored)/growth.

## Endgame

```
100% explored ──> Emperor of Drift message chain ──> Accept (new universe) | Reject (eliminate drift)
Reject ──> probes 0 ──> Disassemble Probes -> Swarm -> Factories -> Strategy Engine -> Quantum Computing -> Processors -> Memory (171,000 ops = exactly what is left) ──> Make Paperclip x100 ──> 30 septendecillion
```

Operations must stay at the cap until the Processors step; after it nothing regenerates.

## Where the dynamics bite (things that surprised me)

- A stock at 0 can mean "fully used" (feed-limited) or "never produced" (feed broken): read the feed rate next to it.
- A lever that looks free (Think, Hazard 10, a Navigation point) is free only while something else is the limit or buffers it.
- Gifts give gift points, spent as processors or memory; a configuration value decided which (the first run's notes wrongly called them Trust).
- Two controllers can fight over one resource (a project list and a saved creativity target; a balancing module and a manual allocation).
