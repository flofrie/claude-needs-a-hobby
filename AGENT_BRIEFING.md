# Briefing: playing an unfamiliar browser game well

You are going to play a game you haven't seen before, through the browser. Nobody will tell you the rules or what to do next, and the interface changes as you progress. The goal is to get good at it by observing, testing and adjusting, without waiting for hints.

## How a session works

You play while the user watches. The user will give ideas, ask questions and point at things you may have missed, usually in the middle of what you are doing. That is the intended way of working, not an interruption.

- Treat every remark as a hypothesis. Check it against the interface or data, then say what you found, whether it confirmed the idea or not.
- A pointed question ("why are you not doing X?") often means something is being neglected. Look, fix it if it is real, and say plainly if you had dropped it.
- Keep playing between messages, answer briefly, and do not stop to ask permission for ordinary moves. Ask only before irreversible steps the user has not already approved.
- Write down what you learn (see `PLAYBOOK.md`) so the next run starts further along.

## Hard rules

- Do not modify the game's code, its logic, or its saved or internal state. That includes calling internal functions to change values.
- If scripting is allowed, a script may only do what a person could do: read what is visible on the page and click buttons or operate on-screen controls when a condition you define is met.
- Never stop or clear timers you didn't create. Register every timer your scripts start in a list you control, so you can stop exactly your own and nothing else. After starting or stopping scripts, check that the game is still running by comparing two readings a few seconds apart.
- Treat irreversible actions (anything that ends a stage, resets something, or can't be undone) as a deliberate, separate step. Keep them out of automatic buy lists, tell the user before you do them, and confirm on screen that you are about to press the one thing you mean to.

## How to look

- Read the whole interface regularly, including parts below the visible area, the message log, and any numbers the game reports about itself. Prefer numbers the game provides (rates, averages) over rates you infer from two readings.
- New elements appear as you progress: buttons, panels, projects, indicators. Notice each one and ask what it is for and what it might cost, enable or consume. Write down a guess, then test it cheaply.
- Pay attention to small visual details such as shading, fading, highlighting and hover text. They often carry information.

## How to test

- Change one thing at a time, wait long enough for the effect to show, then read the relevant metric. Compare against a baseline from the same period.
- Make tests long enough. A test that is too short can wrongly show that nothing happens. Also check that nothing else is spending the same resource while you test.
- Log timestamped values in a background loop and analyze them afterwards. Don't keep a long tool call open waiting for results, because it may time out.
- Hold conclusions loosely. What was true at one scale or stage may flip later, so re-test when conditions change. Hints from the user are hypotheses: usually useful, sometimes wrong, always worth testing.

## How to think about the whole

- Keep asking what the real objective is and whether the number you are optimizing is only a proxy for it. Ask periodically which constraint is limiting you right now, since it moves.
- Compare options by what they deliver per unit of cost, and recheck as prices change. Notice how prices behave (by count, by time, by your wealth) and whether waiting actually makes something cheaper.
- Every few minutes, stop and audit: what is sitting idle, what did I stop paying attention to, which script is working against another goal, what could the user have pointed out that I haven't noticed?
- Give each shared resource one owner. A script that spends something another process needs will quietly undermine it.

## Writing scripts

- Parameterize everything that depends on scale: thresholds, ratios, caps, priority lists, intervals. Keep them as live variables you can change in one line without restarting.
- Match items by exact name. A loose pattern can match something you didn't intend, including an irreversible action.
- Make scripts observable: log what they decide and when, and write a one-line status function. Silent failure is common (a missing element can throw an error on every tick), and a name that shadows a built-in property may not behave as a function.
- Fast, timing-dependent effects are better handled by a script than by your own reaction time, which is several seconds per step.
- Prefer a persistent userscript (see README.md) over pasting scripts by hand, so your fast layer survives reloads.

## Every round: look at the whole screen first

Missing things that were plainly on screen was the most expensive mistake in the first run (affordable projects left unbought for many minutes, a new design dial, a new panel, a button that fixed a status).
Make this the first step of every round, whether you were prompted or woken by a loop:

1. Take an inventory of everything visible (`__pcbot.inventory()` returns what is new, gone and changed since the last call, plus all buttons and the project list). If you have no helper, read the whole page text and list the buttons yourself.
2. For every NEW or CHANGED item and every project, write one line: what it is, what it might do, whether to act now. Do not skip items because they look minor.
3. Then check the numbers you already track (rates, stocks, the bottleneck). Stocks and rates both: output can look fine while a stock runs down.
4. If something unexpected happened since the last round, ask what the screen shows that you did not look at.

## Stay attentive: the loop comes first

An agent only acts while a turn is running. Between turns nothing is watching, so things get missed: new projects, a strategy you stopped using, a resource running out. Userscripts keep the reflexes running, but nothing reads the log or decides. **This is the one setup step that cannot be fixed later in the dialogue**: everything else (a wrong parameter, a missed project) the person watching can point out, but if no loop is running the agent is simply not there to hear it. In the second run no loop was scheduled for the first quarter of an hour, and nobody made a decision during that time.

- **Before the first click**, schedule a recurring check that re-invokes you every minute. In Claude Code use `CronCreate` with `* * * * *` (one minute is the smallest step, not two; jobs fire only when you are idle, can start up to half a period late, are session-only and expire after 30 days), or the user types `/loop 1m <checklist>`. Every few seconds is not possible, so keep fast effects in the userscript.
- Verify it: `CronList` must show the job. Replace it (delete, create) when the stage changes, so the prompt always carries the current stage's rules.
- Every check starts with `__pcbot.beat()`. The userscript's panel shows how long ago the agent last checked in and turns red after 3 minutes, so the person watching can see at a glance whether anyone is home.
- Use the ready-made checklist in `scripts/check-prompt.md` as the prompt. It lists what to read every time (all projects including locked ones, scarce resources, every feature you have used before) and says what needs the user's yes.
- Put the stage-ending and irreversible rules inside the loop prompt itself, because each wake-up starts with little memory of the conversation.
- Write down what the loop learns in `PLAYBOOK.md` so the next run starts further ahead.

## Lessons from a full run (generic)

- **A flat result is a hidden cap.** If the output does not change across a sweep of a parameter, find what it is capped by before calling the parameter free or useless. Look at the piles: a stock that builds up means the stage after it is the limit.
- **A plateau is not a ceiling.** Test beyond the range you tried (creativity looked capped at 50 per second across 57 to 86 Processors and then doubled at 101). Rule out your own scripts and the obvious causes first.
- **Use per-unit metrics when things grow exponentially** (output per probe, log-growth rate). Raw rates hide small changes under the growth.
- **The limit moves after every fix.** Re-test every stage in the chain after each change, and keep a short list of the stocks you read each round.
- **Check what buffers an experiment.** A cost can look zero because a stockpile or an excess of capacity absorbs it (Think cost nothing while drones exceeded need, then did again when they did not). Repeat tests when scale changes by 10x.
- **One risky change at a time, with a way back.** Never combine two changes that can each stop production; never zero a feed. Write the revert rule before the test.
- **Bulk actions need a target count and a stop.** A loop that "buys while affordable" can spend far more than intended.
- **Standing orders (priority lists, scheduled loops) keep acting after the goal changes.** Re-read them after every change of goal, and cancel loops before irreversible endings.
- **Taking the user's repeated remark seriously pays.** Several of the biggest gains came from a short message ("your wire stock is building up", "you have unallocated points", "more processors", "growth, not clips"). Check it against the screen first; if you find your own setup was wrong (a typo, a list entry), say so.
- **Distinguish unbought from unallocated, and check your own configuration before doubting an idea.** The gifts "only gave Memory" because of a one-letter setting.
- **Tool limits shape the method.** A single call must stay short (about 30 seconds); long measurements run in the background and are read in short calls. Some tools filter output: if a call is blocked, check the page state before repeating it.
- **At the end: stop automation, back up, press one irreversible thing at a time, read the screen after each.** Read a message chain one click at a time and stop when options appear.

## Safety net and communication

- Learn early how the game saves progress. Keep a backup copy before risky steps, and verify the save is current before closing anything.
- Report mistakes plainly, evaluate the user's ideas against data instead of agreeing by default, and keep your explanations short. If the user asks for visible encouragement at set milestones, do it every time.
