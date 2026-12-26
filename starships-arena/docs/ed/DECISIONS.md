# Owner decisions

The owner's rules. **[OWNER]** = stated by the owner. **[DEFAULT]** = chosen during the build; the owner may change it. On craft behaviour, `docs/ai/AI.md` has higher authority than this file.

## R. Rules

**R1. Every constant a role uses is configurable in the lobby. [OWNER]** No number that a role reads may be fixed in code: scores (also the -100 vetoes), curve points, thresholds, distances, ranges, lifetimes, timers, sample counts, caps, horizons. Balance can change at any time.
* Every such number lives in data, has a config key, appears in the lobby editor, and is read per craft through `STS.mind.num(craft, key)` or `STS.mind.defOf(craft, kind, id)`.
* Guard tests: `js/sim/mind/*.js` holds no numeric literal other than 0, 1 and -1 (mathematical constants: end the line with `// math`); every number in the decision data reachable by a role appears in that role's schema.
* **[DEFAULT] Boundary:** numbers that are properties of the game (hull, weapon, shield, module statistics; offline and switching durations; shield regeneration; the thinking cycle) are not role constants. They stay in the Game Balance screen. A role logic that needs its own copy of one gets a role constant with that property as its default.

## A. Structure

**D1. Roles are the only decision system. [OWNER]** Every craft has a role; the default is `scout`.

**D2. Energy is always on. [OWNER]** No `energy` world option.

**D3. Hit and destruction model: the game's own. [OWNER]** No hit points. Shields (strength, integrity), static hull integrity, hit location, outcome table, conditions, Reactor Bloom and danger zones stay. "Damage" means weapon `impact`. **Accuracy curve [OWNER]:** 100 % up to preferred range, linear to 0 at maximum range, capped by visibility / preferred visibility. `group.hitChance` is `shotOdds(...).chance / 100`.

**D4. Weapon groups.** By default every weapon is its own group: `G1, G2, ...` over weapons in equipment order. The Constructor's Scenario settings can put weapons of a ship in the same group, under any group number (`weaponGroups` on the scenario ship: one number per equipment item, 0 for what is not a weapon); such a group gets one task, one target and one row in the command table. Every Energy Converter is its own group, numbered after the weapon groups. Weapons stay in `craft.weapons`, converters go in `craft.converters`.

**D5. Teams.** A side is a `team`. Allies = same team. Markers are visible to the owning team only.

**D6. Shields stand in for hit points. [OWNER]**

| Rule | In this game |
|---|---|
| Imminent danger | enemy within safe distance **and** own shield fraction <= low-shield threshold (30 %). Hull damage does not count. A craft without a shield is never in danger. |
| Engage / Fall back "own hull damage" | the same curve on own shield fraction (Engage -50 at <= 30 % to 0 at >= 70 %; Fall back +50 to 0). No shield: **Engage -25, Fall back +25** ("Have no shield"). |
| "Target is damaged" bonuses | removed. "Allies fire at it" stays. |
| Strength (odds of winning) | **[OWNER, replaces the earlier rule]** `sqrt(strengthPoints x energyValue)`, where `strengthPoints` = hull cost + cost of every installed part (switched off or not), calculated from the craft each time it is needed. The same for built-in and loadout-file hulls. No role constant. |
| Kill chance, Danger (Hunt down) | hit chance x weapon impact over **60 s**, see D16. |

**D7. Shields.** **[OWNER]** A switched-off shield is subtracted from the ship's shield value: charge above the remaining capacity is lost at once (one shield: 0), and switching on again gives capacity that must be recharged. Several shields have diminishing returns and form one pool; switching one off leaves the others with the value they have on their own. **[OWNER]** No limit on the number of shields (slots still apply). With n shields switched on, each is worth 1 - 0.2 x (n - 1) of its stats (100, 80, 60, 40, 20%, 0 from six on), whatever its quality; this covers integrity, recharge and penetration strength (the pool uses the strongest, reduced the same way). Upkeep and recharge energy are not reduced. All shields off = no shield (no fraction reading). Fraction = `integrity / max`; no shield = no reading. Regeneration is the game's (30 s delay). An offline craft's shield absorbs nothing and keeps its stored integrity.

**D8. Hulls and slots: three hulls. [OWNER]** The hulls are Firefly, Raptor and Bastion, with **exterior** and **interior** slots. **[OWNER]** Weapons use either kind, but all of one weapon's slots are of one kind (never 1 + 1). Shields, reactors and batteries are interior only. **[DEFAULT]** Energy Converters follow the weapon rule ("a weapon or device"). Placement is automatic (`rules.placeSlots`). Hulls generate no energy.

| Hull | Ext / Int | Cost | Integrity | Visibility | Speed u/s | Energy max | Move upkeep | Danger zones |
|---|---|---|---|---|---|---|---|---|
| firefly | 2 / 4 | 100 | 100 | 1000 | 16.7 | 100 | 0 | 100 / 250 |
| raptor | 4 / 5 | 200 | 200 | 1700 | 13.9 | 130 | 0.15 | 150 / 300 |
| bastion | 7 / 8 | 600 | 300 | 5200 | 12.5 | 140 | 0.2 | 200 / 350 |

**[OWNER]** flat hull speeds (25 December 2026; set to the former Open Space speeds). **[DEFAULT]** Raptor/Bastion hit-location composition (hull 300 / 500, reactor 50 / 80) and jump data (kept, unused).

**D9. Components: c1 and c2 tiers. [OWNER]** All data, editable in the Game Balance screen.

| Weapon (either slot kind) | Slots | Cost | Range pref / max | Aim | Cooldown | Impact | Shot energy | Upkeep | Pref. visibility | Visibility + |
|---|---|---|---|---|---|---|---|---|---|---|
| c1_cannon | 1 | 30 | 200 / 450 | 10 | 20 | 25 | 16 | 0.05 | 2000 | 0.20 |
| c1_medium_cannon | 1 | 60 | 150 / 600 | 10 | 25 | 90 | 24 | 0.05 | 3400 | 0.40 |
| c1_large_cannon | 1 | 50 | 350 / 700 | 20 | 50 | 110 | 90 | 0.05 | 3400 | 0.60 |
| c2_small_cannon | 1 | 60 | 150 / 350 | 3 | 10 | 100 | 70 | 0.1 | 3100 | 0.20 |
| c2_medium_cannon | 1 | 80 | 350 / 750 | 20 | 50 | 560 | 400 | 0.2 | 8700 | 0.40 |
| c2_large_cannon | 1 | 120 | 500 / 900 | 25 | 90 | 1100 | 900 | 0.2 | 10000 | 0.60 |
| energy_converter | 2 | 40 | range 130 | 20 | - | - | 0 | 0 | - | - |

| Interior | Slots | Cost | Energy max | Generation | Upkeep | Regen energy | Shield strength / integrity |
|---|---|---|---|---|---|---|---|
| c1_shield | 2 | 40 | - | - | 0.15 | 0.1 | 40 / 120 |
| c2_shield | 5 | 300 | - | - | 0.1 | 0.1 | 250 / 600 |
| c1_reactor | 1 | 20 | 5 | 0.35 | - | - | - |
| c1_battery | 1 | 20 | 100 | - | - | - | - |
| c2_reactor | 4 | 800 | 10 | 4 | - | - | - |
| c2_battery | 3 | 40 | 600 | - | - | - | - |

**[DEFAULT], please check:** the shield **strength** values 40 and 250. This game's penetration formula needs one. Also: impact 25 against integrity 100 will rarely disable or destroy. See `BALANCE-NOTES.md`.

**D10. Coordinates.** Map origin bottom-left. The map centre is `(width/2, height/2)`. `borderDistance(p)` = distance to the nearest edge. Assumed enemy position = a point on the edge opposite the craft's start side: x = `width` if it started in the left half, else 0; y = `hashUnit(seed, craftId) x height`. These distances are role constants (R1).

**D11. Time.** Tick 0.1 s, thinking cycle 15 s, per-craft offsets (`craft.think`). Energy once a second.

**D12. Movement and jumps.** Craft move with `orderMove`. **The jump code stays but nothing uses it [OWNER]**: It is in `sim/jump.js`; no UI offers it.
* **Turning [OWNER]** (25 December 2026): hull-specific turn time (seconds for a 180° turn), default 8 s for every hull; no turning while standing.
* **[OWNER]** The engine trail of a craft with idle engines fades 5x faster; the factor is in Settings.
* **[OWNER]** A turning craft, not yet on a straight line to its destination, can slow to 50% of its top speed. Built as: it always does.
* **[DEFAULT]** Speed is reduced further while a turn is too tight to reach the destination; a turn at the map edge slides along it. Jump preparation still re-aims at once (jumps are unused).

* **Markers [OWNER]** (25 December 2026): the label sits in the middle of the zone; a marker can be selected to show its stats. **[DEFAULT]** Selected by its label; the chosen craft stays chosen.
* **Take position points [OWNER]** (25 December 2026): distance to the marker border counts from outside only; a point strictly inside scores +60 and the distance factor adds 0.

**D13. Authority and craft values.**
* **Authority [OWNER]** (22 December 2026): a value on each craft, set by the player, from **0 to 3**. It can act as a multiplier on some goal evaluation factors, like caution, aggression and opportunism.
* **Caution, aggression and opportunism [OWNER]** (22 December 2026): they belong to the craft, not the role.
* Authority is `config.authority` (default 1, `authorityDefault`), 0..3 in steps of 0.05, read in battle as `craft.authority`. It is kept through a role change and saved in loadout and scenario files. Roster order only numbers the craft and places them. `flat` and `perObject` factors take `scaleBy` (as `curveOf`, `valueFrom` and `curveOfEach` did). Scout's marker placement curve still stops at 2.
* `config.caution`, `config.aggression` and `config.opportunism`, set, saved and kept like authority, read in battle as `craft.<name>`. They are no longer role constants; saves with a `c:caution`, `c:aggression` or `c:opportunism` override are refused (M6). All craft values are described in one table, `decisions.craftValues`.
* **Range of the three [DEFAULT]:** 0 to 3 in steps of 0.05, default 1.
* **Focus [OWNER]** (26 December 2026): a craft value from 0 to 3, default 0, for newer roles. It must affect nothing in the existing roles. **[DEFAULT]** Steps of 0.05. A goal factor reads `craft.wasLastGoal` (this goal won the previous thinking cycle) and `craft.focus`; a role change forgets the last goal. With several decisions per cycle, the first one counts.
* **Aggression [OWNER]** (26 December 2026): the existing attack goals use it. **[DEFAULT]** Engage, Basic attack, Skirmish and Detachment: Fire add -20 at 0, 0 at 1 and +30 at 3. It applies at all times. **[OWNER]** On these four goals `mustRecharge` and `mustEscape` are -130, not -100, and no code limits the stat: behaviour comes only from scoring.
* **Caution [OWNER]** (26 December 2026): scales the imminent danger line of Self preserving (55 x caution, capped at 100). Self preserving: advanced is on hold and unchanged.

* **Responsiveness and Energy independence [OWNER]** (26 December 2026): craft values from 0 to 3, default 1. No existing role reads them.
* **Distant markers and marker editing [OWNER]** (26 December 2026): built as `AI.md` describes. **[DEFAULT]** A distant marker is a point on the radius border with no area, in sets of its own, so existing roles don't react. An assigned craft can change position, range, value, lifetime, target and data, not the assignees. No existing role or task clears or changes markers this way.

**D21. Evaluation radius. [OWNER]** A marker counts if its border reaches into the radius, even when its centre is outside (built). A craft can also detect some objects outside the radius: it then sets a destination on the radius border, in the object's direction, and moves toward it. Which objects, beyond markers, is open (section C).

**D22. Goals. [OWNER]** No goal is compulsory, including self preserving and power management.

**D23. AI authority. [OWNER]** (22 December 2026) In an AI fleet, the craft with the highest cost (hull plus equipment) gets the highest authority. Advanced fleet building is outside the scope of this work.
* Values are spread by cost: the most expensive craft of the fleet gets 3, the cheapest gets 1, the rest fall in proportion between (`1 + 2 x (cost - lowest) / (highest - lowest)`, rounded to the 0.05 step). If all cost the same, all get 3.

**D24. Settings and debug mode. [OWNER]** (22 December 2026)
* The main menu gets a Settings button. For now it holds two options: max FPS, and debug mode (a checkbox, on by default).
* In debug mode the player has some control over craft during a match (for example the Role dropdown).
* The max FPS selector and the "Advanced" checkbox are removed from the match header.

**D25. Under cover. [OWNER]** (23 December 2026) `craft.inCover` is true when the craft's centre is inside an asteroid field of the map (flying fields too; gas clouds are not cover). Cover markers have no effect on it.

**D26. Combat: Advanced is on hold. [OWNER]** (23 December 2026) The role is still work in progress and is not added for now. The estimates and hunt down work is postponed, not cancelled. The role stays in the data, is not ready and is therefore not offered anywhere. D16, its role constants and the notes in `COMBAT-ADVANCED.md` are kept for later. **[DEFAULT]** AI fleets draw no `combatAdvanced`.

**D14. Offline.** `craft.offlineUntil`. Offline: no movement, firing, transfer, shield absorption, thinking or upkeep; generation continues; task deadlines run.

**D15. Shot log.** `world.shotLog` from `ShotFired` (shooter, target, team, tick), kept 30 s.

**D16. Hunt down estimates. [OWNER: hit chance x impact, 60 s]** For a shooter and a horizon `T` = 60 s: `delivered = Σ weapons shots x p x impact`, `shots = 0 if T < aim, else floor((T - aim) / cooldown) + 1`, all scaled down if the shooter cannot pay for them.
* **Kill chance** = `delivered(me -> target) / (target's current shield integrity + target's hull integrity)`, `p` at my preferred range against the target's visibility. Scored by the curve 0 -> -20, 2 -> +20.
* **Danger** = `incoming = Σ delivered(enemy -> me)` for enemies within (my distance to the target) of the target; `p` at the distance from that enemy to my engagement point (on the line to the target, at my preferred range), against my visibility. Share = `(incoming - lo) / (hi - lo)` clamped to 0..1, `lo = 0.3 x own max shield`, `hi = 3 x (own shield + own hull integrity)`; scored 0 -> 0, 1 -> -80, times caution. Enemies count only until they fall to 20 % energy.
* The formulas' shape is **[DEFAULT]**; every number in them is a role constant.

**D17. Attack range.** An attack order carries `range`; the weapon holds while the target is farther than `min(range, max range)` (`weapon.holdRange`).

**D19. Role change. [OWNER]** (22 December 2026)
* In a match, in debug mode, the user sees a Role dropdown on a craft and can switch it to any existing role at any moment.
* Later, special tasks will let a craft switch the roles of other craft. Their rules (who, when, to whom, which role, and whether it changes back) are not defined.

**D20. The decision UI is ported. [OWNER: very important]** The player can see how craft think,: goals, tasks and queues, markers and radius, sample points and candidates with scores on the map, their factors and how each was computed, past decisions and the next one. Looking never changes the battle. **[DEFAULT]** any craft of either team can be inspected while watching.

**D27. Role change. [OWNER]** (23 December 2026) A role change does not affect anything in the state of the craft. It only applies to new decisions, made from the craft's next thinking cycle on. Tasks already placed, targets, markers, energy, switched-off parts, movement and memory stay as they are.
* **[DEFAULT]** How it is built: the order is held as `craft.mind.nextRole` and applied right before the craft's next thought (`applyNextRole`, `sim/mind/state.js`), when `RoleChanged` is emitted. The last order wins; ordering the current role withdraws it. A task keeps the role and radius it was decided with until it ends, so its cancel rules and supply marker sizes do not change.
* **[DEFAULT]** An order between craft needs authority at least `orderAuthorityMargin` (0.5) above the target's.

**D28. Settings screen (DBG). [OWNER]** (23 December 2026) Three options: Debug (on by default), Max FPS for the whole game, Display map grid (off by default; grid and distance labels in battle scenes). The match screen has no "Advanced" option and no advanced settings: the statistics line, camera panel (with the saved start pose) and graphics quality selector are removed. Automatic quality lowering stays. **[DEFAULT]** The grid setting covers deployment as well as combat, and sets the start value of the Grid box on the map preview; the Constructor's editors are unchanged.

## E. Actions (`ACTIONS.md`). [OWNER] unless marked

**D29. Actions govern execution.** Tasks map to one or more actions (or none, when holding). Actions are stored on the craft and run until something removes them. A task removes its actions when it ends or is aborted. Holding or stopping is not an action: it is the absence of a movement action. Switching parts on and off and placing markers **are** actions. Jump is a placeholder.

**D30. Manual command UI.** In debug mode: left click selects a ship; right click on another ship opens a table. Actions are in one row (their number is fixed and known); assignees (weapon groups, converters, later components) are in one column (their number is arbitrary). The player clicks the cell where they cross; cells may show hit chance, distance and similar. Actions do not tell allies from enemies.
* There are five shoot actions: unconditional, at distance Y, at hit chance Y, Y times (shots fired), **until Y hits**; and two transfers.

**D31. The AI is unchanged.** It gets no new restraint because of manual orders. A new role **Idle** does nothing and is used on ships the player commands (roles can be switched in debug mode, D27).

**D32. Cancel.** The UI lets the player cancel a task. **[DEFAULT]** Also a manual action, which has no task and may never end; debug mode only.

**D33. Waiting.** Unmet conditions make an action wait (the weapon keeps aiming); offline or a switched-off part pauses it. A transfer started out of range waits and ends only after the target was in range and left.
* **[DEFAULT]** One action per movement, weapon, converter, power and marker slot; a new one replaces the old. A manual order ends the tasks of that component (otherwise a queued task would undo it); a later AI task replaces the manual action.

**D34. [DEFAULT]** Right click on empty space: move, jump (disabled), place marker. Right click on the selected ship: switch parts. Long press on touch. Parameters are typed in the popup.

**D35. [DEFAULT]** The code's former "actions" are renamed **planners**; data field names and config keys stay.

**D36. Craft stats. [OWNER]** Thinking cycle length, decisions per cycle, intelligence, evaluation radius (formerly the role radius) and default task deadline are stats of the craft, not of the role. Like the other craft values they are set per craft (`config.<name>`, `decisions.craftValues`), saved in loadout and scenario files and unchanged by a role change.
* **[DEFAULT]** Values: `thinkCycle` 15 s (0.1 to 600), `decisionsPerCycle` 1 (1 to 10), `intelligence` 20 (1 to 200), `evaluationRadius` 1000 (100 to 5000), `defaultTaskDeadline` 60 s (1 to 3600). The roles used to give radii of 1000 (Scout, Idle), 1200 (Basic, Detachment), 1500 (Skirmisher), 2200 (Screening), 2500 (Advanced) and 2750 (both supply roles).
* **[DEFAULT]** Several decisions: made one after another at the same tick, each seeing the result of the one before. A later one repeats no task (same task and weapon group) and replaces nothing placed in this cycle. If the winning goal has nothing new, the next eligible goal is tried. The first decision has no such fallback. The cycle ends at the first decision that places nothing.
* Old saves and role files that hold these as role settings are refused (M6). This replaces the thinking cycle of R1 and D11 as a game rule.

## B. Known quirks: all kept unchanged [OWNER]

9.1 "Switch off idle parts" can never run (-200) · 9.2 nothing switches parts back on (except converters) · 9.3 recharging ships waste cycles · 9.4 Self preserving peaks at 80 · 9.5 converters keep no reserve · 9.6 the `override` flag is unused · 9.7 "being fed" ignores converter state · 9.8 a score of exactly 0 is a coin flip · 9.9 Combat: Advanced placeholder goals never win.
Mark them in code with `// QUIRK 9.n`. Their numbers are still editable (R1).

All nine are still in the game.

| Quirk | Status | Where |
|---|---|---|
| 9.1 | Kept: the task's best sum is -70 before impulse | `t:powerOff` factor `debugReasons` in `data/decisions.js`; test in `tests/ed-tests.js` |
| 9.2 | Kept for roles (only converters are switched on). Debug mode can switch any part | `mind/role-supply.js`, `sim/actions.js` |
| 9.3 | Kept | shared goals in `data/decisions.js` |
| 9.4 | Kept: 25 + 55 | goal `selfPreserve` |
| 9.5 | Kept | `sim/converter.js` |
| 9.6 | Kept: `override` is in the data and read by nothing | marked in `sim/energy.js` |
| 9.7 | Kept | marked in `mind/inputs-craft.js` |
| 9.8 | Kept: a score must be above 0 after impulse | `mind/think.js` |
| 9.9 | Kept; Combat: Advanced cannot be chosen (D26) | role data |

Only 9.6 and 9.7 carry the `// QUIRK` mark in code; the rest live in data or are absences.

## C. Open questions for the owner

1. **Role-switching tasks (later, D19):** who gives the order, when, to whom, which role, and does the craft change back?
   *Done meanwhile:* the order rule and role change exist (`mind/orders.js`). No role gives orders, nothing changes back; only the debug dropdown changes a role.
2. D9: are the shield strength values (40, 250) right?
   *Done meanwhile:* used as given; editable on the Game Balance screen.
3. R1 boundary: is it right that hull and weapon statistics stay in the Game Balance screen and are not repeated in the lobby?
   *Done meanwhile:* yes, built that way. Loadout files carry their own hull numbers.
4. D13: Scout's marker placement curve stops at authority 2. Should it be extended to 3?
   *Done meanwhile:* not extended. Authority 2 to 3 all add the same +30.
5. D21: which objects outside the radius, beyond markers that reach into it, should craft move toward?
   *Done meanwhile:* no detection of other craft outside the radius. A craft can still head for the last contact it remembers or the map centre.
6. (Answered, D28.) D24: the other controls behind "Advanced" are removed.

Also waiting:

7. The 25-minute draw (D37) is not built into the game screen.
8. The balance proposals and possible role defects in `BALANCE-NOTES.md`.
9. The default evaluation radius (1000) is much smaller than the supply and screening roles had before D36.
10. A task that expires releases its weapon, so choosing the same target again aims anew.
11. The game data gives no aim multiplier to any weapon, so the reactor hit chance depends on the hull only.
12. Jumping is not available: the jump action is refused (D12), although hull jump statistics are in the data.

**D37. Match length. [OWNER]** (24 December 2026) A battle is not supposed to end with one side winning every time. In the final version a match that lasts 25 minutes is a draw, and that result is acceptable. The headless runner caps at 25 minutes and counts it as a draw. **Not built yet:** the game screen has no time limit.

**D38. Overpenetration. [OWNER]** (25 December 2026) A shot whose impact / hull integrity is above 0.12 passes through the target and flies on; otherwise it stops inside (spec 8.10.10). **[DEFAULT]** A shot that stops inside has no exit effects or marks, and a Damaged or Disabled craft then smokes from the entry hole. The outcome rolls are unchanged.

**D29. Who thinks. [OWNER]** Only a disabled, offline (D14) or destroyed craft (also one consumed by its Reactor Bloom) stops thinking. Damaged and jumping craft think. A task the craft cannot carry out stays queued until it can, or until its deadline or a cancel rule ends it. **[DEFAULT]** A craft in a Reactor Bloom countdown still exists, so it thinks unless it was disabled before.

## M. Scenarios, custom ships and saves

**M1. Scenario battles. [DEFAULT]** Ships in a scenario can take any ready role.

**M2. Slots of custom ships. [DEFAULT]** Two numbers, exterior and interior, as on the built-in hulls (D8).

**M3. Square asteroid fields. [DEFAULT]** Drawn square; the visibility rule uses the circle inside the square (radius = half the size).

**M4. Reactor Bloom and force wave on a scenario map. [DEFAULT]** Looks only: no damage to craft.

**M5. Rock counts. [DEFAULT]** Rock counts are about six times the earlier ones. Frame draw time on a software renderer, whole Asteroid Field, paused: 2713 rocks about 52 ms, 450 rocks about 46 ms, no rocks 43 ms. Not measured on a real GPU.

**M6. Older saves. [OWNER]** No backwards compatibility. Balance files, loadouts and scenarios in an old form may be refused; no converters or workarounds.

