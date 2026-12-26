# Combat: Advanced (on hold)

**Do not implement until the owner asks** (DECISIONS D26). These are the notes kept for later. Behaviour rules are in `docs/ai/AI.md`; the formulas are DECISIONS D16.

## What is missing

- Goals: `engageAtRange`, `closeIn`, `huntDown`, `selfPreserveAdvanced`
- Tasks: `huntEngageRange`, `huntAttack`
- Planners: `moveToPreferredRange`, `attackGoalTarget` (check `sim/mind/catalogue.js` for what has been built since)
- Inputs: `obj.shipCostRatio`, `obj.reachOvershoot`, `obj.killChance`, `obj.danger`, `craft.shieldHigh`, `group.isArmed`, `group.orderedOnGoalTarget`, `group.slowerGroupNotOnTarget`

## Estimates

`sim/mind/estimates.js`: `expectedImpact(world, craftCfg, shooter, targetVisibility, distance, T)`, `killEstimate`, `dangerEstimate` exactly as D16; all numbers (`killEstimateSeconds` 60, `dangerEnergyFloor` 0.2, `dangerLow` 0.3, `dangerHigh` 3, the two score curves) come from the thinking craft's role constants. No random draws.
Tests: hand numbers for one cannon (T < aim = 0 shots; one and three shots); energy limit; kill ratio with and without target shield; danger 0 below `lo`, 1 above `hi`, more enemies never lowers it; changing `killEstimateSeconds` changes the result.

## Hunt down goal and tasks

`sim/mind/role-advanced.js`: register `obj.shipCostRatio`, `obj.reachOvershoot` (how far beyond the craft's longest weapon range, in half evaluation radii), `obj.killChance`, `obj.danger`, `craft.shieldHigh` (> 70 %), `group.isArmed`, `group.orderedOnGoalTarget`, `group.slowerGroupNotOnTarget`; planners `moveToPreferredRange` (point on the line to the goal target at preferred range; no order within 10 u; instant) and `attackGoalTarget` (instant; order the goal's `bestOf` target). With the estimates in place: `obj.killChance` returns the kill ratio, `obj.danger` the 0..1 share. `bestOf` factors with `huntDanger` are uncapped. The placeholder goals `engageAtRange`, `closeIn` stay inert (a known quirk). Ready flag true.
Tests: `shipCostRatio`; `huntDown` picks the weak, valuable, safe target in a three-enemy set; slower weapon groups are ordered first; a 2 v 4 advanced battle runs cleanly.
**R1:** every number named above is a default: read it through `STS.mind.num` / `defOf` and keep it in `STS.mind.schema`.
