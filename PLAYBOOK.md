# Playbook: Universal Paperclips, notes from a live run

Facts below were measured in play, not assumed. Numbers are from one run; treat them as starting points and re-test.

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
