# Recurring check prompt (for CronCreate or /loop)

Replace the tab id, then schedule it, for example `CronCreate` with cron `*/2 * * * *` and this text as the prompt.
Edit the "pending decisions" line to match the session before scheduling.

```
Game check (Universal Paperclips, tab <TAB_ID>; if the tab id is invalid call tabs_context_mcp). Keep it short, use calls under 30 s.
0) FIRST run __pcbot.inventory() (or read the whole page) and write one line for every NEW or CHANGED element and every project. Only then continue.
1) Confirm the game is alive (two clip readings a few seconds apart) and __pcbot exists.
2) Read ALL projects including locked ones; buy any affordable one that is not on the avoid list unless it is irreversible or
   stage-ending (Release-type projects and anything that ends a stage need the user's explicit yes). Add new useful ones to
   projects.prio by exact name.
3) Matter: compute acquisition rate and years left from availableMatterDisplay / acquiredMatterDisplay; if under ~0.2 years left,
   tell the user clearly before anything else.
4) Strategic modeling: confirm tournaments are running or AutoTourney is bought; buy it when affordable. Record matrix and
   standings (see scripts/tournament-collector.js) and note learnings in PLAYBOOK.md.
5) Check swarm gifts and slider, power (production above consumption), operations vs cap.
Pending decisions: <e.g. spend controller is OFF pending the user's decision about ending the stage; do not turn it on without asking.>
Report only what changed or needs the user, in 3 lines or fewer.
```

Limits: smallest interval is one minute, jobs run only while the session is idle and can start up to half a period late,
jobs live only in the session and expire after 30 days. Cancel with `CronDelete`.


## Stage 3 variant
Check each time: available matter and acquired matter with their per-second change (discovery needs Speed AND Navigation above 0), wire drone count against harvesters and factories,
probes against Drifters and Drifters Killed, and that Probe Trust is fully allocated. Do not leave the hill-climbing tuner on unattended.
