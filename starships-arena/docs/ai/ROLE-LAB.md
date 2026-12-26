# role-lab

Scores hand-described situations for a role and checks expectations. One thinking cycle of one craft; the battle never advances.

```
node tools/role-lab.js [files...] [--runs N] [--seed N] [--lines]
npm run role-lab
```

No files: every `tools/situations/*.situation.json`. Exit code 0: all met. 1: one or more not met. 2: a file or option can't be used.

## Decisions

The owner's: compact JSON; the tool and file location; exact scores with seeded runs as an option; only the winner's tasks are scored (no engine change).

Claude's, **subject to change**: the expectation forms, variants, and that `npm test` does not run the situation files (`TESTING.md`: no balance checks in the suite). It does test the tool.

## File

`tools/situations/<roleId>.situation.json`. Unknown fields are refused. `frontline.situation.json` is an example.

| Field | Meaning |
|---|---|
| `format`, `version` | `"sts-role-situations"`, `1` |
| `role` | Role id. A role that isn't in the game is read from `sts/roles/<role>.json`, or from `roleFile` (path relative to the situation file) |
| `defaults` | `map` and `craft` for every situation |
| `situations` | List, each with a `name` |

A situation:

| Field | Meaning |
|---|---|
| `map` | Map id. Default: the game's default |
| `craft` | The craft under test: `hull` (firefly), `equipment` (none), `energy` and `shield` (fractions 0 to 1, default full), `stats`, `recharging`, `const` (role numbers, as `roleConst`), `at` (map position; default the middle), `lastMarkAgo` (s) |
| `ships` | Others: `id`, `side` (`enemy` or `ally`), `at`, `hull`, `equipment`, `energy`, `shield`, `feeding` (id its converter feeds). They don't think |
| `markers` | `type`, `at`, `by` (default `self`), `assigned` (ids), `range`, `value`, `lifetime`, `target` |
| `shots` | Recent shots: `from`, `to`, `ago` (s) |
| `tasks` | Already running on the craft: `task`, then `point` (movement), `target` and `group` (weapons, default G1) or `parts` (power) |
| `lastContact` | `at`, `ago` (s), `odds` |
| `expect`, `variants` | See below |

Positions other than `craft.at` are `[x, y]` **relative to the craft**. The craft under test is `self`.

`recharging` has hysteresis: between the two energy thresholds it keeps its earlier value, so set it when you mean it.

## Expectations

| Form | Met when |
|---|---|
| `{"goal": "withdraw", "beats": "engage", "by": 10}` | The difference is more than `by` (default 0) |
| `{"task": "fallBack", "beats": "engageTarget", "by": 10}` | Same, for tasks |
| `{"goal": "engage", "above": 0}`, `below` | The score is above or below the number; also for `task` |
| `{"winner": "engage"}` | That goal wins; `null`: none |
| `{"placed": "fallBack"}` | That task is placed; `null`: none |

Ids, not names: "Fall back" is both the goal `withdraw` and the task `fallBack`. A task id without `:G2` means the best of the weapon groups. A task whose goal didn't win has no score, so the expectation fails and says so.

A variant has a `name` and any of `craft` (laid over the situation's craft), `without` (ship ids to remove) and `expect` (otherwise the situation's). Use them for stats at 0.3 and 2.5, and with and without an ally:

```json
"variants": [
  { "name": "timid", "craft": { "stats": { "aggression": 0.3 } } },
  { "name": "alone", "without": ["a1"], "expect": [{ "winner": "withdraw" }] }
]
```

## Randomness

The default run sets `c:impulsive` to 0 and uses seed 1. Goals at exactly 0 then never win, although in the game they are eligible about half the time; the output marks every goal whose eligibility randomness decides. A lead of more than twice `c:impulsive` (10 by default) always holds in the game; a smaller one is marked.

`--runs N` adds N seeds with the role's impulsiveness and reports the winner, the placed task and how often each expectation held. It doesn't affect the exit code.

## Not covered

Damaged craft, parts already switched off, jumps, projectiles in flight, and anything that needs several thinking cycles.
