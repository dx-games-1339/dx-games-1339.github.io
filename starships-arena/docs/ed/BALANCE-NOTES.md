# Balance notes (24 December 2026)

No balance numbers or battle rules were changed. A battle that reaches 25 minutes is a draw (DECISIONS D37).

Command: `node tools/balance.js random --matches 60 --seed 1` (AI against AI, 1000 points, open_space).

## Targets

| Target | Result | |
|---|---|---|
| Time cap <= 15 % | **95 %** (57 of 60) | missed |
| Wasted think cycles <= 40 % | **57.3 %** | missed |
| 30 simulated minutes of 10 v 10 under 20 s of Node | about 2.3 to 2.9 s (3 seeds) | met, no hot spot work |

The 15 % target predates D37. A draw is an acceptable result, but at 95 % a winner is the rare case. The owner may want to set a new figure.

Other maps: asteroid_field 95 % cap, 58.1 % wasted; close_quarters 93 %, 57.4 %.

## Measurements (open_space)

* Hits: 273 reached a craft, 51 deflected, 222 penetrating. Of the penetrating hits: 65.8 % rolled Damaged, 9.0 % Disabled, 3.6 % Destroyed, 20.3 % Reactor Bloom. Of all hits: 53.5 / 7.3 / 2.9 / 16.5 %.
* About 9.5 shots per side per match. 6 of 60 battles had no shot; the median first shot is at about 263 s.
* Offline at least once: 7.2 % of craft.
* Converters: 31 energy delivered per match (1.3 per simulated minute), which is very little.
* Computing: 0.018 s per simulated minute (average AI fleet, about 3 craft a side).

Craft at the end of the battle (share of starting craft). `score` is the craft's team result (win 1, draw 0.5); with 95 % draws it says almost nothing.

| Hull | craft | intact | damaged | disabled | destroyed | ever offline | score |
|---|---|---|---|---|---|---|---|
| firefly | 277 | 73.3 | 11.6 | 2.9 | 12.3 | 3.2 | 51.3 |
| raptor | 108 | 61.1 | 13.9 | 5.6 | 19.4 | 17.6 | 49.5 |
| bastion | 6 | 50.0 | 0.0 | 16.7 | 33.3 | 0.0 | 41.7 |

| Role | craft | intact | damaged | disabled | destroyed | ever offline | score |
|---|---|---|---|---|---|---|---|
| frontline | 214 | 76.2 | 10.3 | 1.4 | 12.1 | 6.1 | 50.9 |
| skirmisher | 59 | 45.8 | 20.3 | 10.2 | 23.7 | 15.3 | 50.0 |
| combatScreening | 32 | 84.4 | 6.3 | 3.1 | 6.3 | 3.1 | 50.0 |
| combatDetachment | 31 | 58.1 | 12.9 | 12.9 | 16.1 | 6.5 | 54.8 |
| scout | 24 | 41.7 | 20.8 | 4.2 | 33.3 | 12.5 | 47.9 |
| supplyDelivery | 17 | 82.4 | 11.8 | 0.0 | 5.9 | 0.0 | 47.1 |
| supplyGenerator | 14 | 92.9 | 0.0 | 0.0 | 7.1 | 0.0 | 50.0 |

Bastion (6 craft) is too small a sample to judge.

## Why battles do not end

1. **Energy.** Hulls generate nothing. The AI fits one reactor and one battery on every craft that can pay for them and a weapon (646 and 647 of 647 craft in 200 sampled fleets); only the generator role takes extra reactors. A C1 cannon shot costs 16.
2. **Distance.** In samples of armed craft, the nearest enemy was beyond their longest weapon range 77 % of the time (mean distance about 1,290; C1 cannon range 450; default evaluation radius 1,000).
3. **Win rule.** A side with no craft able to shoot has not lost until every craft is destroyed. 8 of the 57 capped battles ended with exactly one side in that state.

## Experiments (scratch copies, same 60 seeds)

| Change | Cap | Shots / side | Wasted | Ever offline |
|---|---|---|---|---|
| today | 95 % | 9.5 | 57.3 % | 7.2 % |
| shots cost no energy (diagnosis only) | 78 % | 15.0 | 53.0 % | 5.6 % |
| every hull generates 0.5/s | 90 % | 14.1 | 51.2 % | 0 % |
| every hull generates 1/s | 83 % | 14.2 | 50.0 % | 0 % |
| evaluation radius 2500 | 92 % | 12.2 | 48.4 % | 8.2 % |
| 1/s and radius 2500 | 70 % | 18.8 | 39.3 % | 0 % |
| same, close_quarters | 72 % | 20.6 | 40.3 % | 0 % |
| 2/s and radius 2500 | 68 % | 19.1 | 38.4 % | 0 % |
| 2/s and radius 5000 | 72 % | 17.9 | 36.6 % | 0 % |

## Proposals (need the owner's yes)

1. **Every hull generates 1 energy per second.** A new hull value; `rules.energyStats` must add it. Changes `ENERGY-BUDGET.md`.
2. **Default evaluation radius 1000 -> 2500** (`decisions.craftValues.evaluationRadius.def`).
3. **Rule: a side with no craft able to shoot loses** (today only when neither side can). With 1 and 2, 12 of the 42 capped battles are in that state, so the cap share would be about 50 % by that count (not run as a rule change).

With 1 and 2 wasted cycles just meet 40 % on open_space. Number changes alone levelled off near 70 % draws.

## Wasted cycles

A wasted cycle is a craft's first decision of a thinking cycle that places no task: 3.3 % had no goal above the minimum, 54.0 % had a winning goal with no placeable task.

| Goal | times won | wasted | main reason |
|---|---|---|---|
| powerManagement | 5826 | 89.7 % | task scores too low; drawEnergy vetoed |
| stayTogether | 8475 | 54.6 % | moveWithGroup score too low |
| engage | 7875 | 38.6 % | task scores too low |
| supplyMarking | 1128 | 98.7 % | nothing to mark |
| intercept | 895 | 99.9 % | score too low, or nothing to act on |
| screenMarking | 851 | 100 % | placeCoverMarker never finds anything |
| supplyRestock | 32 | 100 % | not looked into |

**Possible defects, not investigated:** screenMarking, intercept, supplyMarking and supplyRestock win and almost never do anything. Their goal factors probably need softer copies of the tasks' blocking factors, or a planner is at fault. Check this before tuning numbers for these roles.

## Limits

AI fleets only, one seed series of 60, fleets of about 3 craft. Changes to AI fleet building were not tested.
