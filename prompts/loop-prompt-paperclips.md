# Recurring check prompt (the loop)

An agent only acts while a turn is running; between turns nothing watches the game. **Schedule this before the first click.** It is the one piece of setup the person watching cannot fix later in the dialogue: everything else they can point out, but without a loop the agent is not there to act on it.

- `CronCreate` with cron `* * * * *` (one minute is the smallest step; it fires only while the session is idle and can start up to half a period late; session-only; expires after 30 days), or the user types `/loop 1m <prompt>`.
- Confirm with `CronList`. At each stage change, `CronDelete` the job and create it again with that stage's section, so every wake-up carries the current rules.
- Every check starts with `__pcbot.beat()`: the userscript panel shows how long ago that was and turns red after 3 minutes.
- Replace `<TAB_ID>`. The strategy is `STRATEGY.md`; the generic rules behind this prompt are `RULES.md` (the same on the `generic-rules` branch).
- Keep a notes file from `NOTES-TEMPLATE.md` (one line per check, see step 3) and spawn the reviewer from `prompts/reviewer-brief.md` on schedule (step 6).

## Common part

```
Game check (Universal Paperclips, tab <TAB_ID>; if invalid call tabs_context_mcp). First: __pcbot.beat() and __helper.beat(). Calls under 30 s, no unbounded loops.
Speed run by the game clock, with short narration for the user (interesting choices and close alternatives, not every click). Strategy: STRATEGY.md.
Irreversible steps only through `await __pcbot.gate('<name>')` or `await __pcbot.ending()` (backup first): Release the HypnoDrones, Space Exploration,
Adversarial Cohesion, the Emperor messages, Reject, every Disassemble step, the last 100 clips. Never: Quantum Temporal Reversion, Accept. Only read the screen and press buttons.
0) What is new or changed on screen (__helper.report(): new, available, alerts, ended triggers; projects, buttons, messages): act or not.
1) Name the CURRENT GATE and its late resource; point flexible resources at it. Keep __pcbot.cfg.projects.prio to the next intended purchases; read __pcbot.logBuf for 'prio-near-miss'.
2) What is IDLE: money with nothing to buy, Yomi above the next need, creativity piling up, a module that should be on, a watcher that should be off? Spend or re-point it.
   Buying: payback = cost / gain per second, within the time you will benefit; something unknown: probe cheaply, measure, then decide, and never stop a working purchase stream for it; shared money: one priority order with reserves.
3) One line in the notes: HH:MM | Gate: ... | Late: ... | Idle: ... | Next: ...
4) Modules on for this stage, no repeating errors in __pcbot.logBuf. Only one owner per resource (no manual price changes while the price module runs, one slider controller at a time).
   Any new watcher or reflex: __helper.trigger / __helper.once (time limit, log, owner, pool + keep for shared money), never a bare setInterval in the console.
5) Stocks and rates, not only output: the stock that piles up or runs out names the limit. One change at a time, measure 10-15 s, keep or revert.
6) Reviewer due (first at ~5 min, then every 15 min, at each stage change, after every remark by the person)? Spawn it with prompts/reviewer-brief.md, pasting __helper.snapshot(), __pcbot.status() and the notes text; answer each point.
7) Narrate in 2-5 sentences. Abort/revert: output down >50% for >30 s, a stock running out, a repeating module error -> undo the last change, say so.
```

## Stage 1 additions

```
Modules: wire, compute, trust (prefer 'plan'), projects, price, clippers, marketing (holds the clippers' money while it pays back fast), tournaments (smartPick), investUp (Yomi reserve = next trust project), invest once the engine has a few levels.
While hand-clicking still matters (until MegaClippers), spend the rest of the call clicking btnMakePaperclip every 40 ms when wire > 50.
Chain: memory 10 -> Quantum Computing + chips; creativity trust projects -> Donkey Space -> Strategic Modeling -> continuous tournaments; Hypno Harmonics at once;
CEV -> Cure + Baldness -> World Peace, Global Warming; engine upgrades from the first Yomi; $10k deposit -> Hostile Takeover.
Money: investments are the main source; withdraw with `await __pcbot.withdrawTo(target)`. After Hostile Takeover/Full Monopoly raise the price at once and spend spare money on MegaClippers.
Release at trust 100 with HypnoDrones owned and Yomi > 86k; split 41 processors / 59 memory.
```

## Stage 2 additions

```
Modules: stage2 (spend; autoSwitch reads the wire stock), compute, trust (prefer 'auto', memTarget for the next big project), projects, tournaments.
The first factory comes before any drone. Momentum at 30 farms; power never short afterwards (check supply >= demand).
Memory only from gifts: the ladder needs 80k/85k/100k ops and Space Exploration 120k. Drones with slack (wire piling) -> __s3.sliderByWire(); drones the limit -> __s3.thinkUntil(mem).
Factories 10/20/50 (pause clip spending before the Supply Chain), drones 500/5k/50k; Adversarial Cohesion through the gate.
Space Exploration: __pcbot.seReady(); stop clip spending near the end of the matter; Disassemble All factories refunds their cost; pause tournaments for the 120k ops; then gate.
```

## Stage 3 additions

```
First minute: probe trust with the banked Yomi (max 20), Elliptic Hull, launch ~2M probes by clicking, allocation Speed 1 Nav 1 Haz 5 Rep 10 plus Factory 1 Harvester 1 Wire 1.
Run __s3.clipGuard() (slider vs clip stock) and keep the production points: the clip stock must never run out.
Gifts: memory to ~245 (Combat 150k, OODA 175k, Glory 200k, Monument 250k), then processors for creativity.
Combat after the first battles (2 is enough), OODA Loop with Speed 2. Honor from creativity: Name the battles -> Monument -> Threnodies -> Strategic Attachment -> Max Trust;
__s3.honorLoop() buys the new points and puts them into Replication. No more Threnodies after the Max Trust step.
Measure with __s3.breakdown(): births, hazards, drift, battles, explored growth and ETA. New points into Replication; Speed, Nav, Hazard stay.
At 100% explored: `await __pcbot.ending()` (repeat until it reports the last clips). Cancel this cron only after the last clip.
```

Limits: the smallest interval is one minute; jobs run only while the session is idle and can start up to half a period late; jobs live only in the session and expire after 30 days. Cancel with `CronDelete`.
