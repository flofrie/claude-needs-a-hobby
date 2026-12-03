# Game notes

Copy this file at the start of a run and rewrite it as things change. It is the agent's memory across a long session and what a reviewer reads.

## Goal
What the game rewards and how it ends, as far as known. (Hypothesis until confirmed.)

## Now
One line per round, newest at the top:

`HH:MM | Gate: … | Late: … | Idle: … | Next: …`

**Phase:** which part of the game this is, and what changed at the last phase change.

## Numbers
Which numbers are the score, which are stocks (things that are made and used), which are prices or rates. Which are muted in the helper, and why.

## Priority order for shared resources
For each resource several uses draw on: the order, and what each use must leave for those above it (the `keep` of its trigger). What you are saving for, and the target (`saveFor`).

## What I know
One line per fact, with how I know it (measured, read in the game's source, seen on screen) and the number.

## Hypotheses and open questions
What I think but have not tested; what I do not understand yet (an element I cannot explain, a number that behaves oddly).

## Automation
Each trigger: name, what it does, which job it owns, which pool it spends and its keep, its limits and end time, why it exists.

## Irreversible steps
Each one seen: label, what it does as far as known, whether the person approved it, the backup key.

## Log of decisions and lessons
Time, what I did or learned, why. Interventions by the person: what they pointed out, which rule or alarm would have caught it, what I added.
