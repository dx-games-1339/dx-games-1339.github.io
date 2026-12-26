# Handoff: making Claude work well with AI roles

Updated 25 December 2026.

## Goal

Most future work will be constructing new roles. The aim is to make that fast and faithful to the general design.

## Owner decisions

* `docs/ai/AI.md` is the main document on behaviour and has the highest authority. Other documents only point to it.
* New roles are separate `sts-role` files, not additions to `decisions.js`.
* In the new-role procedure, Claude gives no recommended answers.
* Role cards are `docs/ai/roles/<roleId>.md`; role files are `sts/roles/<roleId>.json`.
* Craft stats (opportunism, aggression, caution, focus) are the main way for a user to tune a craft without changing its role (`AI.md` 3.4).
* Focus defaults to 0, unlike the other stats. Its goal bonus also applies to goals that were positive only by chance. How it favours tasks is decided task by task.

## State

| Item | State |
|---|---|
| `AI.md` (with the motivation scale, section 9.4, and user inputs, section 3.4), `NEW-ROLE.md`, `CLAUDE.md` | In the project |
| Craft stats acting on decisions as `AI.md` 3.4 describes | Mostly not in the code |
| `role-lab`: score hand-described situations and check expectations such as "Fall back beats Engage by more than 10" | Done (`ROLE-LAB.md`). Expectation forms are subject to change |
| Role files can reuse shared goals (Self preserving, Power management). Needed before the first new role | Not started |
| `role-show` (one role printed compactly), `role-report` (which goals win in headless battles), validator warnings | Not started |

**Next:** shared goals.

## Open questions for the owner

* Should file roles be loaded with the game automatically, and used by AI fleets? The game also runs from `file://`, where a page can't fetch JSON files, so automatic loading needs a way around that.

## Observations so far

Small probe on an earlier build (8 headless battles per role); leads, not balance findings. Screening with no ally costly enough to guard placed a task in 24 of 1,178 decisions; with a Bastion on each side, 423 of 857. Supply: Generator charged an ally once. See also `docs/ed/BALANCE-NOTES.md`, "Wasted cycles".
