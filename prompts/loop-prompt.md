# The loop prompt

Schedule this before the first click and keep it until the game is finished: `CronCreate` with cron `* * * * *` (one minute is the smallest step; it fires only while the session is idle and can start up to half a period late; session-only; expires after 30 days), or the person types `/loop 1m <prompt>`. Confirm with `CronList`. Replace `<TAB_ID>`; when the game enters a new phase, replace the job so the prompt carries what matters now.

```
Game check (browser game, tab <TAB_ID>; if invalid call tabs_context_mcp). Rules: RULES.md. Notes: the notes file.
Calls under 30 s, no unbounded loops. Short narration for the person watching.
1) __helper.beat(); r = __helper.report(). For every new or changed element: what is it, why is it there, what will I do with it?
2) Read every alert (rising = a pile or idle resource; emptying = a stock running out; idle-control = something nobody uses). Act or say why not.
3) Fill in: GATE (next thing that changes the game), LATE RESOURCE (what the gate waits for), IDLE (what is unused, off or blocked). Update the notes file.
4) Act: point flexible resources at the late one; spend what is idle; one experiment at a time (measure per unit 10-15 s, keep or revert).
5) Triggers: still serving the current gate? one owner per resource? errors in report().errors? Anything faster than a minute or repeated hundreds of times -> a trigger.
6) Second opinion due (15 min since the last, a phase change, or the person had to point something out)? Spawn the reviewer (prompts/reviewer-brief.md) with __helper.snapshot() and the notes.
7) Irreversible steps: never-list, explain, ask the person for a yes, then __helper.gate(label). Never reset or restart the game unasked.
8) Narrate 2-5 sentences: what you did, why, close alternatives.
```
