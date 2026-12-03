# The loop prompt

Schedule this before the first click and keep it until the game is finished: `CronCreate` with cron `* * * * *` (one minute is the smallest step; it fires only while the session is idle and can start up to half a period late; session-only; expires after 30 days), or the person types `/loop 1m <prompt>`. Confirm with `CronList`. Replace `<TAB_ID>`; when the game enters a new phase, replace the job so the prompt carries what matters now.

```
Game check (browser game, tab <TAB_ID>; if invalid call tabs_context_mcp). Rules: RULES.md. Notes: the notes file.
Calls under 30 s, no unbounded loops. Short narration for the person watching.
1) __helper.beat(); r = __helper.report() (r.localTime for the notes). For every new, newly available or changed element: what is it, why is it there, what will I do with it? (Many at once: group them.)
2) Read every new alert (rising = a pile or idle resource; emptying = a stock running out; idle-control = something nobody uses). Act, or say why not; mute() alerts that are understood; saveFor() what you save on purpose.
3) Write one line in the notes: HH:MM | Gate: ... | Late: ... | Idle: ... | Next: ...
4) Act: point flexible resources at the late one; spend what is idle (payback = cost / gain per second, within the time you will benefit); something unknown: probe cheaply, measure, then decide; never stop a working purchase stream for it. One experiment at a time (measure per unit 10-15 s, keep or revert).
5) Triggers: r.triggersEnded and r.triggersEndingSoon renewed or replaced? still serving the current gate? shared pools with a keep for each? errors in r.errors? Anything faster than a minute or repeated hundreds of times -> a trigger.
6) Second opinion due (first at ~5 min, then every 15 min, a new screen section, a phase change, or the person had to point something out)? Spawn the reviewer (prompts/reviewer-brief.md), pasting __helper.snapshot() and the notes text.
7) Irreversible steps: never-list, explain, ask the person for a yes, then __helper.gate(label). Never reset or restart the game unasked.
8) Narrate 2-5 sentences: what you did, why, close alternatives.
```
