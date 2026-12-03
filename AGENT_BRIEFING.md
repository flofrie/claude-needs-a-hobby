# Briefing: lessons with examples

The rules for playing an unfamiliar browser game are in [RULES.md](RULES.md): the loop before the first click, the routine of every round, goals, noticing, experiments, automation, idle audits, irreversible steps, the scheduled reviewer. That file is the same on the `main` and `generic-rules` branches. This briefing adds what RULES.md states in general terms, with the concrete cases from the two Universal Paperclips runs and the two short trial runs, plus a few habits that did not fit there.

## How to look

- Read the whole interface regularly, including parts below the visible area, the message log, and any numbers the game reports about itself. Prefer numbers the game provides (rates, averages) over rates you infer from two readings.
- Pay attention to small visual details such as shading, fading, highlighting and hover text. They often carry information (the quantum chips' brightness was the signal for when to click).
- Learn early how the game saves progress, keep a backup copy before risky steps, and verify the save is current before closing anything.

## How to test

- Make tests long enough. A test that is too short can wrongly show that nothing happens. Check that nothing else (a module, a trigger) spends the same resource while you test.
- Hold conclusions loosely. What was true at one scale or stage may flip later, so re-test when conditions change. Hints from the person watching are hypotheses: usually useful, sometimes wrong, always worth testing.
- Notice how prices behave (by count, by time, by your wealth) and whether waiting actually makes something cheaper.

## Lessons, with the case behind each

- **A flat result is a hidden cap.** If the output does not change across a sweep of a parameter, find what it is capped by before calling the parameter useless. A stock that builds up means the stage after it is the limit (wire piling up meant the factories were short).
- **A plateau is not a ceiling.** Creativity looked capped at 50 per second across 57 to 86 processors and then doubled at 101. Test beyond the range you tried, and rule out your own scripts first.
- **Use per-unit metrics when things grow exponentially** (output per probe, log-growth rate). Raw rates hide small changes under the growth.
- **Check what buffers an experiment.** A cost can look zero because a stockpile or spare capacity absorbs it: thinking instead of working cost nothing while drones exceeded need, and a lot once they did not.
- **One risky change at a time, with a way back.** Never combine two changes that can each stop production; never zero a feed. Write the revert rule before the test.
- **Bulk actions need a target count and a stop.** A loop that "buys while affordable" spent all the clips left at a stage change on drones and none on the first factory, so production stopped.
- **Idle resources are the most common loss.** Run 2: the marketing module switched off, $6M with nothing assigned, creativity and Yomi far above their next use. Each was found by the person watching, not by the agent.
- **Watchers need live values, a change check and a time limit.** A watcher read a stale portfolio value and then withdrew every later deposit within 50 ms; another stripped letters out of a number word while parsing and never fired. Use the helper's `trigger()`/`once()` instead of a bare `setInterval`.
- **Probe unknown effects cheaply; never stop a working purchase stream for them.** Both trial players paused buying a proven unit to save for a marketing level they had not measured; it raised demand by only 10%.
- **Standing orders keep acting after the goal changes.** A priority list bought an irreversible stage change without the gate's backup; another spent saved creativity. Re-read lists, triggers and scheduled loops after every change of goal, and cancel loops before the ending.
- **Names change.** Exact names missed "The OODA Loop" and "Another Token of Goodwill"; a loose pattern once matched an irreversible project. Match exactly or by a whole-word pattern, and watch for near misses.
- **Distinguish unbought from unallocated, and check your own configuration before doubting an idea.** The gifts "only gave Memory" because of a one-letter setting.
- **Taking the person's repeated remark seriously pays.** Several of the biggest gains came from a short message ("your wire stock is building up", "you have unallocated points", "growth, not clips", "what about investing?"). Check it against the screen; if your own setup was wrong, say so.
- **Tool limits shape the method.** A single call must stay short (about 30 seconds); long measurements run in the background and are read in short calls. Some tools filter output (reading the game's source in the page was blocked; downloading it from the command line worked). After a lost call, read the state before repeating it.
- **At the end: stop automation, back up, press one irreversible thing at a time, read the screen after each.** Read a message chain one click at a time and stop when options appear.

## Communication

Report mistakes plainly, evaluate the person's ideas against data instead of agreeing by default, and keep explanations short. If the person asks for visible encouragement at set milestones, do it every time.
