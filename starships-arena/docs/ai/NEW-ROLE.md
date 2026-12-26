# Designing a new role

Read `AI.md` first. The owner designs the role; Claude asks, records and builds.

## Rules

* Ask **one to three questions at a time**, as open questions.
* Give **no recommended answer**, examples of answers or option lists.
* Don't move to the next stage until the current one is agreed.
* Go from general to narrow. If a later stage changes an earlier one, say so and agree it again.
* The owner chooses importance words (`AI.md` 9.4); Claude takes the numbers.
* Write no role file or code before stage 6 is approved.

## Start of every new role

Before stage 1, ask the owner, every time:

* What is the role for?
* Is new code allowed for this role?

Don't carry either answer over from another role. If new code is allowed, stage 6 still needs approval for each item. If it isn't, build from what `sim/mind/catalogue.js` already has, and say during the stages when an answer can't be built that way.

## Stages

1. **Battlefield job.** What is lost if this craft is absent? What does it fly with, and which allies does it depend on?
2. **Situations.** What should it do when alone, outnumbered, low on energy, or missing the ally it serves? Which wins over which?
3. **Goals.** Name them and rank their importance.
4. **Tasks, one goal at a time.** What does it do, when does it stop, may it replace a running task?
5. **Choices, one task at a time.** What makes a good destination or target?
6. **Feasibility.** Check each need against `sim/mind/catalogue.js`. List what needs new code and get approval.
7. **Build and verify.** Write the role file, then check the situations of stage 2 and show the results.

## Energy

Energy behaviour is defined separately for each role, because roles and ship builds relate to energy differently. Don't assume it or copy it from another role. Ask the owner what the role flies with, how energy affects its job, and what it should do about it. Cover this in stages 1 and 2 and carry the answers into the goals and tasks.


Stages 1 to 5 produce a one-page role card in words. A role file can't hold reasons (unknown fields are refused), so later changes are checked against the card. Save the card as `docs/ai/roles/<roleId>.md` and the role file as `sts/roles/<roleId>.json`.

```
Role: <name>
Job:
Depends on:
Build and energy:
Craft stats (what opportunism, aggression, caution and focus change):
Situations (what it does, what wins over what):
Goals, by importance:
  <goal>: <importance> - why above zero, why below
    <task>: when, ends when, replaces?, chooses where/whom by
New code needed:
```

## Checks before delivery

* Each goal has a clear reason to be above or below zero (`AI.md` 5).
* Shut-offs are considered for each goal and can't be outweighed by its positives (`AI.md` 9.4, 9.5).
* A goal that can win always has a task it can place in that situation (`AI.md` 6.2).
* Replacing tasks don't keep restarting themselves (`AI.md` 6.3).
* Behaviour is checked with and without the allies the role depends on.
* Craft stats change decisions as `AI.md` 3.4 describes. Check them at 0.3 and 2.5, not at the limits 0 and 3, which leave room for extreme tuning.
* The file passes `STS.mind.library.parse`, and `npm test` passes.

Write the situations of stage 2 to `tools/situations/<roleId>.situation.json` and check them with `role-lab` (`ROLE-LAB.md`). It scores only the winning goal's tasks, so check the third point above by making each goal win in some situation.
