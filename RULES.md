# Rules for an agent playing a browser game

These rules are for an agent that plays a browser game it does not know, through browser tools, with as little help as possible from the person watching. They come from two full playthroughs of such a game and two short trial runs by agents that knew nothing about it, where most of the time lost, and most of the person's interventions, came from the same few habits: not watching between messages, not noticing what had appeared on screen, leaving resources idle, and automation that worked against itself.

Read them once before starting. Sections 0 and 1 are what you do at the start and in every round; the rest explains how.

## 0. Before the first click

1. **Schedule the loop.** You only act while you are being invoked; between messages nothing is watching. Create a recurring check every minute (Claude Code: `CronCreate` with `* * * * *`, prompt from `prompts/loop-prompt.md`), confirm it with `CronList`, and keep it until the game is finished. One minute is the smallest interval. This is the one setup step the person cannot repair later in the dialogue: anything else they can point out, but without the loop you are not there to hear it.
2. **Load the helper** (`scaffold/game-helper.user.js`, via Tampermonkey or a script tag). It notices what changes on screen, tracks every number, raises alerts and runs the triggers you write. Call `__helper.beat()` at every check: its panel shows the person how long ago you last looked, and turns red after 3 minutes.
3. **Start the notes file** from `NOTES-TEMPLATE.md`. It is your memory across a long session: goals, the current gate, hypotheses, open questions, what you automated and why. Rewrite it whenever something changes.
4. **Find the overall goal.** What does the game reward, and how does it end? If the page does not say, the first hypothesis is "make the main number grow as fast as possible", to be revised as you learn.

If you cannot schedule a loop (for example when you run as a subagent), work in rounds yourself and give every trigger a lifetime that covers the whole session. **Early on, when a lot happens per minute, make rounds shorter (20-30 s) or hand the fast decisions to triggers**; slow down once the game settles.

## 1. Every round (every check, every message)

Keep it short and the same every time:

1. `__helper.beat()`, then `__helper.report()`: what is new, gone or changed since the last round, what became available for the first time, new alerts, triggers that ended, and the local time (use it for the notes). The first report lists the whole screen; `snapshot()` gives the same picture as compact text at any time.
2. **For every new or changed element, answer in writing:** What is it? Why might it be there? What will I do with it (now, later, never, and why)? In games like this, everything on screen is there to be used: a new button is an invitation, a disabled one shows what comes next, a number that appears is something to watch. When many elements appear at once (a new section), group them: one line for the section, then the ones you act on first; the rest go to the open questions in the notes.
3. **Write one line** into the notes file (and say it in your narration):

   `HH:MM | Gate: … | Late: … | Idle: … | Next: …`

   - **Gate:** the next thing that changes the game (an unlock, a phase, a big multiplier).
   - **Late:** the resource the gate is waiting for.
   - **Idle:** what is piling up unused, which control nobody presses, which automation is off, blocked or has ended.
   - **Next:** what you do about it this round.

   If a field cannot be filled, that is the signal to look closer. A line that stays the same for several rounds is a signal too.
4. **Act:** point every flexible resource at the late one; spend or re-point what is idle; one experiment at a time.
5. **Narrate** in a few sentences: what you did, why, and the alternatives when two options are close.

## 2. Goals and value

- **Critical path.** Name the gate, find the resource that is late for it, and point everything flexible at that one. The limit moves after every fix, so check again each time.
- **Value of time.** A multiplier of k reached a minute earlier is worth (k − 1) minutes of the old rate, and in an exponential phase it moves the whole curve forward. Buy a multiplier **whose effect you know** the moment it is affordable; prepare what the next one needs while its trigger is still being built.
- **Payback before buying.** For anything that costs a resource and returns one, estimate cost ÷ gain per second. Compare options by it, prefer the shortest payback that moves the gate, and re-check when prices or rates change by a lot. **Horizon:** a purchase is worth it when its payback is well inside the time you expect to keep benefiting from it (the rest of the session or the current phase); late in a phase, prefer short paybacks.
- **Unknown effects: probe cheaply, then decide.** When you do not know what something does, buy it first only when it is cheap compared with your income, measure the effect, then decide whether to buy more. **Never interrupt a purchase stream that you know works to save up for something you have not measured.**
- **One pool, a priority order.** When several uses draw on the same resource, decide their order and what each must leave for the ones above it (a reserve), and write it in the notes. Without an order the cheapest or fastest use takes everything, and something essential runs dry.
- **Compounding beats flat.** Anything that grows in proportion to its own size, or faster, matters more than a flat upgrade of the same price. Find such things early and feed them.
- **When the game changes phase, money or resources of the old phase may become worthless.** Spend them on whatever still helps before the change.

## 3. Noticing

Noticing is the hardest part, so let code do it and use your attention for explaining.

- **Read the helper's report every round, and every alert.** `rising` means a pile: something downstream is the limit, or the resource is idle. `emptying` means a stock is falling steadily and runs out soon. `idle-control` means something has been available for minutes and nobody pressed it. Each alert is reported once while it lasts; `snapshot()` shows all current ones. Controls and pools that a running trigger owns raise no idle or emptying alerts; enabled/disabled flicker is not reported, only the first time something becomes available.
- **Say when you save on purpose.** `__helper.saveFor('#id', target)` keeps the rising alert quiet while a number climbs toward something you are saving for; the report says when the target is reached. Saving without telling the helper looks exactly like an idle pile.
- **Know which numbers are the score.** The main counter, or anything that is meant to grow forever, rises all the time; that is not a pile. Decide which numbers are the score, the stocks and the prices, write it in the notes, and `__helper.mute()` alerts that you have understood and that carry no information (the score rising, a control you use only now and then). Un-mute when the situation changes.
- **A pile of your own product is a signal too:** you make more than can be used, so the limit is on the side that consumes it, or there is a cap.
- **Stocks, not only rates.** Output can look fine while a stock runs down. A stock at 0 can mean "fully used" or "never produced": read the rate beside it.
- **A flat result means a hidden cap.** When a change does nothing, look for what else limits the output.
- **Look at the whole screen, including disabled and greyed-out elements.** They are previews of what is coming and what it will cost.
- **Ask what the designer intended.** "Why would the game show me this now?" can be answered even when "what is the best strategy?" cannot.
- **Read live values.** Displays can be stale (a table row that stays after its object is gone). When a value matters, read it from the element that is updated, and check that it changed before you act on it. Rates in the helper are measured since the last drop of the number (a spend) over at most a minute: they lag behind a change, so measure yourself before a decision that depends on a rate.

## 4. Learning by experiment

- **Change one thing, measure, decide by a rule written beforehand.** Measure per unit (output per producer, not total output) over 10-15 s, compare with a baseline, keep or revert.
- **Calculate before you try** when you can. Reading the game's own JavaScript (the files the page loads, read-only) to understand a formula is allowed and often faster than experiments. If the browser tool blocks reading them in the page, download the same files from the command line into a scratch folder and read them there. Do not use guides, wikis, or speedrun material.
- **Treat surprising numbers as questions.** An implausible measurement (a growth rate of 300%) is usually a measuring error or a hidden effect; check before acting on it.
- **Write down what you measured** in the notes file: the number, the conditions, what you concluded.
- **Measuring while triggers run:** triggers spend and produce during your measurement window. Either note which triggers were active, or pause the ones that touch the measured numbers for the window.

## 5. Automate the reflexes, keep the judgement

**If something has to react faster than a minute, or happens hundreds of times, write a trigger for it** instead of deciding it yourself each time: keeping a stock topped up, pressing a button whenever it is worth it, a setting that has to follow another number, catching a value the moment it appears. Decisions that weigh one goal against another stay with you.

Pressing on-screen controls from a trigger, even many times a second, is within the rules: it is still pressing the game's own buttons. For "press this once as soon as it becomes available", use `__helper.once(target)`.

Rules for triggers (`__helper.trigger(name, {when, act, everyMs, maxPerMin, maxTotal, minutes, owner, pool, keep, dryFirst})`):

- **Bounded and logged:** a time limit, a rate limit, a count limit where it makes sense. The helper enforces these and logs each trigger. `report()` lists triggers that have ended and those ending within 2 minutes: renew or replace them, or say why not. A trigger that ends silently leaves its job undone.
- **One owner per job** (`owner`, a name or a list of the controls the trigger presses, e.g. `['#lower', '#raise']`): one trigger per control or task; you and a trigger must not move the same control. The helper refuses a trigger whose owner list overlaps another's.
- **Shared pools need reserves** (`pool`, `keep`): triggers that spend the same resource name it as `pool` (the number's `#id`) and each gets a `keep`, what it must leave for the uses above it in the priority order. The helper only lets a trigger act while the pool is above its `keep`. Without this, the trigger that fires most often starves the others.
- **Live values and a change check:** read numbers with `__helper.val('#id')` inside `when` and `act`, act on a change, not on a state that may be stale.
- **Dry run first, built in:** a new trigger's first firing only logs that its conditions are met (`dryFirst`, on by default) and it acts from the next firing on. Read that log line once. For a bigger change, `__helper.set('dryRun', true)` for a cycle. `__helper.triggerLog(name)` shows a trigger's last 30 actions.
- **Standing orders keep acting after the goal changes.** Re-read your triggers every round (`report().triggers`) and stop the ones that no longer serve the current gate.
- **Names:** match labels exactly or by whole-word prefix; labels that change (counters, variants) need a pattern. Check that a trigger still finds its target after the screen changes.

Also: never stop timers you did not create (that can stop the game itself), keep each tool call under about 30 s, and run longer measurements in the page in the background with their results stored on `window`.

## 6. Idle resources and ownership

Every few rounds, audit on purpose:

- What resource has grown for minutes without being spent?
- What is the cheapest thing it could buy that moves the gate?
- Which automation is switched off, blocked, or fighting another one?
- What would the person watching point out right now?

In the playthroughs behind these rules, idle resources were the single most common loss: money with nothing assigned to it, a secondary currency far above its next use, a feature never switched on.

## 7. Irreversible steps

Some actions cannot be undone: a phase or stage change, an ending choice, a reset, giving up or dismantling something, anything that warns before it acts. If unsure, treat it as irreversible. An ordinary purchase that only adds something (an upgrade, more of a unit) is not meant here, even though it cannot be returned; what matters is whether it closes options or takes something away.

1. Add its label to the helper's never-list (`__helper.set('never', [...])`) so no trigger can press it.
2. Explain to the person what it does, what you know and don't know, and why now.
3. **Ask for a yes in chat, every time,** unless the person has pre-approved that step in their own message.
4. Then `await __helper.gate('<label>')`: it backs up the page's saved data, checks that exactly one enabled control matches, presses it once and logs it.
5. Read the result before doing anything else.

Never press anything that resets the game or starts it over unless the person asked for exactly that.

## 8. A second opinion, on a schedule

You cannot see what you have stopped looking at. A reviewer without your history can. This is not optional and not left to your judgement of whether it is useful:

- **When:** the first time about 5 minutes in, then every 15 minutes, whenever a new section of the screen appears, at every phase change, and every time the person watching had to point something out.
- **How:** spawn a subagent with the brief in `prompts/reviewer-brief.md`, pasting `__helper.snapshot()` and the text of your notes file into it (not a file path). It gets no browser tools and plays nothing; it only answers "what is being neglected or idle here?", with at most five points and the evidence for each.
- **Then:** answer each point in your narration: act on it, or say why not.

If spawning is not possible, schedule the reviewer as a separate recurring job, or ask the person to take a look.

## 9. Working with the person watching

- Treat every remark as a hypothesis: test it against the screen and answer honestly, including when you disagree or when it shows your own mistake.
- **Each intervention marks a missing rule or a missing alarm.** Ask what check would have caught it, add it (a trigger, an alert, a line in the loop prompt), and note it.
- Narrate what is interesting, not every click. When something is lost (a mistake, a bad bet), say so plainly with the cost.

## 10. Technical notes

- **Keep the game tab visible.** Browsers slow timers in background tabs, which slows the game and every trigger.
- **The browser connection can drop.** After a lost call, read the state before repeating anything that changes it; the action may already have happened.
- **Reload carefully.** Reloading the page restarts the helper (settings persist) and may lose a few seconds of game progress; triggers have to be set again.
- **Do not change the game's state directly.** Read the screen, press its controls, set its inputs, as a person would. No calling the game's functions, no editing its variables or saved data.

## 11. After the game

Write down what you learned in the notes file: the timeline, what worked, what cost time and why, which interventions the person had to make and which rule or alarm would have caught each. The next run starts from there.
