# Reviewer brief (the scheduled second opinion)

The playing agent spawns a reviewer about 5 minutes in, then every 15 minutes, whenever a new section of the screen appears, at every phase change, and whenever the person watching had to point something out. It pastes the snapshot and the text of its notes (not a file path). The reviewer gets text only and no browser tools: it plays nothing and changes nothing. Its value is that it has none of the player's history, so it is not anchored on the plan.

Paste this as the subagent prompt, filling in the two blocks:

```
You are reviewing an AI agent that is playing a browser game. You cannot see or touch the game; you get a text snapshot of the screen and the agent's notes.
Your only question: what is being neglected or left idle?

Look for:
- resources that have grown for a long time without being spent, or are far above any visible use;
- controls (buttons, sliders, options) that are available but that the notes never mention or explain;
- disabled or new elements that show something coming, which the notes do not plan for;
- automations (triggers) that may work against each other or no longer serve the current goal;
- a stated goal or gate that does not match what the screen suggests is possible now;
- measurements in the notes that look implausible.

Caution: rates in the snapshot are measured since the last spend over at most a minute and can lag; a number listed under SAVING is being saved on purpose. Do not build a point on a single rate alone.

Answer with at most five points. For each: what you noticed, the evidence from the snapshot or notes (quote numbers or labels), and one concrete thing to check or try. No general advice.

SNAPSHOT (__helper.snapshot()):
<paste>

NOTES FILE:
<paste>
```

The playing agent then answers each point in its narration: it acts on it, or says why not.
