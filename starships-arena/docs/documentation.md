# Space Tactical Simulator — Game Design Documentation

File: `documentation.md` Document status: Design specification, revision 14 Platform: Single-page web application Distribution: GitHub Pages Technology stack: TBD

**Craft behaviour (the AI) is described in its own document, [`docs/ai/AI.md`](ai/AI.md).** That document has the highest authority on behaviour. Section 7 here gives only the general idea.

**Visuals:** `docs/reference/scaling_arena_v12.html` has higher authority than this document on everything visual, and none on simulation: its weapon statistics, hit rolls, speeds and timings are not the game's.

# 1. Project Overview

## 1.1. Game Concept

Space Tactical Simulator is a turn-free tactical battle game. Players prepare a fleet and then watch it fight.

Each craft is a hull (8 parts of this document call it a spacecraft or ship) with equipment and a **role**. Fleets are bought with a points budget. In battle every craft decides for itself what to do (section 7). Craft need **energy** to fire, to keep shields up and to move the larger hulls (8.11).

## 1.2. Core Gameplay Principles

- Decisions are made before the battle: hulls, equipment, roles, craft values and placement.
- The battle is autonomous. The only exception is **debug mode** (Settings, on by default), which lets a watcher give commands and change roles (3.6).
- Visuals show what the simulation calculated; they never decide it.
- The same seed and the same fleets give the same battle.

## 1.3. Game Mode

The initial implementation supports local multiplayer and AI opponents.

The game must support matches involving multiple players using the same local machine.

Each player independently configures and deploys their fleet.

Online multiplayer is not part of the initial implementation specification.

# 2. Technology Stack

The technology stack has not yet been defined.

Placeholder — To be completed later.

The application must operate as a single-page web application and be hosted through a GitHub repository using GitHub Pages.

The architecture should support:

- Running directly through a browser.
- Static hosting.
- No mandatory backend server.
- Local execution of game simulation logic.
- Separation of simulation logic and visual representation.
- Future expansion of game mechanics and content.

# 3. Application Structure

## 3.1. Main Menu

1. Launch Match.
2. Launch Demo: a ready-made battle (the scenario "Demo Candidate 2", `sts/js/data/demo-scenario.js`). It opens in the Tactical view from a set camera position (`STS.demo.CAMERA`, `sts/js/sim/demo.js`).
3. Play scenario (section 15).
4. Game Balance: edit, download, upload or reset the balance numbers. The screen has a header with the file actions, a list of items by category, and a details panel that edits every value of the selected item (ids and types are fixed). Edits take effect on Apply, which reloads the game.
5. Constructor: build ships, maps, scenarios and roles (sections 14 and 15).
6. Settings.
7. Glossary (placeholder).
8. 3D Testing Scene (placeholder).

Launch Match, Glossary and 3D Testing Scene are under construction: they are greyed out and cannot be chosen unless **Options under construction** is checked in Settings.

### 3.1.1. Settings

The Settings screen has a Back button, which returns to the Main Menu, and these options. A change applies at once and is remembered in the browser.

- **Options under construction** (checkbox, off by default). Enables the main menu options Launch Match, Glossary and 3D Testing Scene.

- **Debug** (checkbox, on by default). In debug mode the player can affect craft behaviour during a match: give commands and change roles (3.6).

- **Max FPS** (30, 45, 60 or no cap). The frame rate cap of every animated view. Until the player picks one: 45, or 30 on a touch device.
- **Display map grid** (checkbox, off by default). Shows the floor, border, grid and distance labels on the battle map (deployment and combat). When off, there is no floor and combat shows no deployment zones (deployment keeps them, as craft are placed inside). Each border line appears, half transparent, only while a craft is within 100 units of it or the camera is within 250 units of it, camera height included.
- **Ship circle opacity** (0 to 100%, 25% until changed). Every ship has a team-coloured circle lying flat, 22 units under the plane the craft move in (`view.ringDrop`). At 0% it is hidden; the white circle of the chosen ship stays.

**Team colours.** Each team has four colours: main, offset1, offset2 and secondary. Team 1 has the main colour `#4fb8ff`, team 2 `#26d99c`. The other three are derived from the main colour by the same differences in hue, saturation and lightness (limited to 0 to 100%) as `#46b99c`, `#07f88f` and `#15ea54` have from `#26d99c` (`teamShades` in `js/data/catalog.js`). Engine trails: when a match starts, a Supply: Generator or Supply: Delivery craft takes the secondary colour; every other craft takes main (50%), offset1 (25%) or offset2 (25%). The draw uses the battle's seed but not the simulation's random stream, so Restart keeps the colours. A later change of role does not change them.

## 3.2. Coming Soon Sections

The Glossary and the 3D Testing Scene open placeholder screens that say Coming Soon.

## 3.3. Match Configuration

The player chooses the opponent (**local multiplayer**, two players on one device, or **the computer**), the fleet budget (100 to 5,000 points in steps of 100, default 1,000) and a map.

## 3.4. Fleet Lobby

Each player in turn buys up to 10 craft within the budget, fits equipment into their slots and gives each craft a role and craft values (7). Unspent points are not carried over. The lobby warns when a craft lacks something its role needs (a weapon, a converter or a shield). It also has a role editor for each craft's role numbers.

The computer opponent builds its fleet from the same rules. It gives a craft a reactor and a battery when it can pay for them and a weapon, and draws roles for the most expensive craft and about a third of the others; the rest get Combat: Basic. Its authority values run from 1 (cheapest craft) to 3 (most expensive).

## 3.5. Match Deployment

Each player places their fleet inside their deployment zone. In local multiplayer the players do this one after the other. The computer places its own fleet.

## 3.6. Autonomous Combat

The battle runs on a fixed tick of 0.1 s and can be paused or sped up (0.5, 1, 2, 5×). The screen offers an inspector for each craft (its energy, state, actions and the trace of its decisions), a log and optional overlays.

The latest (or chosen past) decision is shown as three short lines: the goal, the task with its weapon group, and the target (or point, marker or parts). The tasks that were not chosen are folded under **not chosen**. Each row of the decision history is one line. A weapon's task queue is headed by its group and weapon, for example `G1 · C1 Small Cannon`. The log has its own tab.

A **fleet roster** over the left side of the map lists every craft of both fleets with its id, hull, condition and small energy and shield bars. Choosing a row chooses the craft, the same as the inspector list or a click on the map; pointing at a row (mouse or keyboard) rings the craft on the map. It starts folded.

On the battle screen only the chosen craft carries its label (name, shield, condition, energy).

**Camera readout.** A thin line in the top right corner of the header shows where the camera is and where it looks: X and Y on the map (scenario file units), H (height above the map), Yaw (0 = map north, positive turns left), Tilt (degrees below the horizon, 90 = straight down), Roll (always 0, the camera never rolls) and the vertical FOV. A click copies it as one line of JSON, with the name of the view. On narrow screens it wraps to two lines.

**Small screens** (up to 700 px wide or 520 px tall). The craft console and the inspector are one sheet with the tabs Vitals, Weapons, Build, Decision and Log, closed until asked for. It takes at most 45% of the battle area from the bottom; on a phone held sideways it stands at the right side with 45% of the width. It lies on the map, which keeps its size. The fleet roster is a drawer that starts closed and shuts when a craft is chosen. The header is shortened.

With debug mode on, a watcher can order actions on a craft (move, attack, transfer energy, switch parts, place a marker) and change its role.

A battle ends when at most one side has a craft that is not destroyed (that side wins; none is a draw), or in a stalemate draw when no surviving craft has both a weapon and working weapon systems. Shots in flight and Reactor Blooms are resolved first. A match that lasts 25 minutes is meant to be a draw. **Only the headless runner applies this limit today; the game screen has none.**

## 3.7. Menu and Game Navigation Flow

The following chart maps the menu and match progression described in this
specification. The Glossary and 3D Testing Scene remain placeholder
screens displaying `Coming Soon`. The chart does not introduce a post-match
results screen because one is not specified elsewhere in this document.

```mermaid
flowchart TD
    MAIN["Main Menu"]

    MAIN -->|Launch Match| CONFIG["Match Configuration"]
    MAIN -->|Launch Demo| DEMO["Demo battle"]
    MAIN -->|Glossary| GLOSSARY["Glossary — Coming Soon"]
    MAIN -->|3D Testing Scene| TEST["3D Testing Scene — Coming Soon"]
    MAIN -->|Settings| PREFS["Settings"]
    PREFS -->|Back| MAIN

    DEMO -->|Back| MAIN
    GLOSSARY -->|Back| MAIN
    TEST -->|Back| MAIN

    CONFIG --> MAP["Select Battlefield"]
    MAP --> OPP["Configure Opponents"]
    OPP --> BUDGET["Set Match Budget"]
    BUDGET --> LOBBY["Fleet Lobby"]

    LOBBY --> HULL["Purchase Spacecraft Hulls"]
    HULL --> EQUIP["Assign Equipment"]
    EQUIP --> SETTINGS["Choose Roles and Craft Values"]
    SETTINGS --> REVIEW["Review Fleet"]
    REVIEW -->|Continue editing| HULL
    REVIEW -->|Launch Match| DEPLOY["Match Deployment"]
    LOBBY -->|Exit| MAIN

    DEPLOY --> PLACE["Current Player Positions Fleet"]
    PLACE --> READY{"Player presses READY?"}
    READY -->|No| PLACE
    READY -->|Yes, players remain| NEXT["Next Local Player Deploys"]
    NEXT --> PLACE
    READY -->|Yes, all players ready| COMBAT["Autonomous Combat"]
    COMBAT --> OBSERVE["Observe Combat and Outcome"]
```

### Navigation notes

- The Main Menu provides the options listed in Section 3.1.
- Launch Match opens Match Configuration, where the battlefield, opponents,
  and budget are configured.
- Completing configuration leads to the Fleet Lobby.
- The Fleet Lobby supports purchasing hulls, assigning equipment,
  configuring spacecraft, reviewing the fleet, exiting to the Main Menu,
  and launching the match.
- Launching the match opens Match Deployment.
- In local multiplayer, players deploy in sequence. Each player presses
  READY before the next player deploys. Combat begins when every player is
  READY.
- Combat is autonomous. Players observe the simulation and its outcome;
  direct spacecraft commands are unavailable during combat, except for the
  controls of debug mode (3.1.1).
- The Glossary and 3D Testing Scene open placeholder screens. Play scenario,
  Game Balance and Constructor are reached from the Main Menu and are not in
  the chart.

# 4. Fleet Construction

## 4.1. General Rules

A hull has exterior and interior slots, a cost, hull integrity, basic visibility, an energy capacity, an upkeep for moving and a movement speed. Hulls generate no energy of their own.

## 4.2. Initial Hull Types

| Statistic | Firefly | Raptor | Bastion |
| --- | --- | --- | --- |
| Cost | 100 | 200 | 600 |
| Exterior / interior slots | 2 / 4 | 4 / 5 | 7 / 8 |
| Hull integrity (static, 8.10.2) | 100 | 200 | 300 |
| Basic visibility | 1,000 | 1,700 | 5,200 |
| Energy capacity | 100 | 130 | 140 |
| Energy per second while moving | 0 | 0.15 | 0.2 |
| Speed (units per second, the same on every map) | 16.7 | 13.9 | 12.5 |
| Jump range (share of the diagonal) | 0.2 | 0.3 | 0.4 |
| Jump preparation (s) | 45 | 80 | 120 |
| Hit location sizes: hull / reactor | 200 / 50 | 300 / 50 | 500 / 80 |
| Danger zone radius: small / large | 100 / 250 | 150 / 300 | 200 / 350 |

The Constructor can also define custom hulls for scenarios (sections 14 and 15).

# 5. Equipment System

## 5.1. Equipment Slots

Weapons and the Energy Converter may sit in exterior or interior slots. Shields, reactors and batteries need interior slots. One item is never split between the two. The game places items itself and refuses a set that does not fit.

## 5.2. Weapons

**Weapon codes.** The craft console tiles name a weapon by its class, a dash and the capital first letter of its subclass: `C1-S`, `C1-M`, `C1-L`, `C2-S`, `C2-M`, `C2-L`. If a new subclass starts with letters an earlier one (catalog order) already uses, it takes more letters in lower case (a `Siege` subclass would be `C1-Si`). The rule is `STS.rules.weaponCode`, so a new weapon needs no code of its own.

| Statistic | C1 Small Cannon | C1 Medium Cannon | C1 Large Cannon | C2 Small Cannon | C2 Medium Cannon | C2 Large Cannon |
| --- | --- | --- | --- | --- | --- | --- |
| Slots / cost | 1 / 30 | 1 / 60 | 1 / 50 | 1 / 60 | 1 / 80 | 1 / 120 |
| Impact | 25 | 90 | 110 | 100 | 560 | 1100 |
| Aim time (s, ±25%) | 10 | 10 | 20 | 3 | 20 | 25 |
| Cooldown (s) | 20 | 25 | 50 | 10 | 50 | 90 |
| Preferred / maximum range | 200 / 450 | 150 / 600 | 350 / 700 | 150 / 350 | 350 / 750 | 500 / 900 |
| Preferred target visibility | 2,000 | 3,400 | 3,400 | 3,100 | 8,700 | 10,000 |
| Visibility increase per shot | 20% | 40% | 60% | 20% | 40% | 60% |
| Energy per shot | 16 | 24 | 90 | 70 | 400 | 900 |
| Upkeep per second | 0.05 | 0.05 | 0.05 | 0.1 | 0.2 | 0.2 |

## 5.3. Shields

| Statistic | C1 Shield | C2 Shield |
| --- | --- | --- |
| Slots / cost | 2 / 40 | 5 / 300 |
| Strength | 40 | 250 |
| Integrity | 120 | 600 |
| Upkeep per second | 0.15 | 0.1 |
| Extra per second while recharging | 0.1 | 0.1 |

A craft may carry several shields (8.9.2).

## 5.4. Reactors, Batteries and Devices

| Item | Slots | Cost | Adds capacity | Generates per second |
| --- | --- | --- | --- | --- |
| C1 Reactor | 1 | 20 | 5 | 0.35 |
| C1 Battery | 1 | 20 | 100 | 0 |
| C2 Reactor | 4 | 800 | 10 | 4 |
| C2 Battery | 3 | 40 | 600 | 0 |

**Energy Converter:** 2 slots, cost 40. It gives this craft's energy to another craft (8.12).

# 6. Economy and Pricing

## 6.1. Player Budget

The default budget is 1,000 points; the match setup can change it (3.3). A fleet holds at most 10 craft.

## 6.2. Pricing

A craft costs its hull plus every installed part. The prices are in the tables of 4.2 and section 5 and can be changed on the Game Balance screen.

Each weapon has a projectile look and a shot speed (units per second): base 200 (C1 Medium Cannon 260), minimum 150, maximum 350. A shot that would fly under 0.6 s at base speed is slowed, not below the minimum; one that would fly over 3.5 s is sped up, not above the maximum. Whether they are well balanced is an open point (section 13).

# 7. Spacecraft Configuration and Behaviour

A craft is configured with its hull, equipment, one **role** and a few **craft values** such as authority, caution, aggression, opportunism, focus, responsiveness and energy independence.

In battle each craft acts on its own. From time to time it weighs what is going on around it and picks what matters most to it, then something to do about that. Its role decides what it cares about, so fleets behave differently depending on the roles chosen. Nothing is fully certain: several considerations add up, with a little chance. Allies coordinate through markers on the map.

How this works is described only in [`docs/ai/AI.md`](ai/AI.md).

# 8. Combat System

## 8.1. General Combat Principles

Combat is autonomous (section 7); debug mode is the exception (3.6). All results are calculated by the simulation, and the visuals show them: a projectile that hits connects with its target.

## 8.2. Weapon Targeting and Aiming

Each weapon aims and fires on its own, so one craft can fire at several targets. A weapon holds fire while the target is out of its maximum range, beyond an ordered holding distance, below an ordered hit chance, or while the craft has less energy than the shot costs. It does not work while its craft is Damaged, Disabled, offline or jumping, or while it is switched off or being switched.

### Initial Aiming

A new target needs an aiming period: the weapon's aim time (5.2), randomized by ±25%. Going offline loses the aim but keeps the target.

### Consecutive Shots

Once a weapon has aimed at a target:

- Consecutive shots at that target do not require additional aiming.
- The weapon can hold fire after completing its aiming process.
- The weapon must complete its cooldown after firing.

### Changing Targets

Selecting a new target requires a new aiming process.

Each weapon maintains its own targeting and aiming state.

## 8.3. Weapon Cooldown

After firing, a weapon waits for its cooldown (5.2). There is no ammunition, but every shot costs energy.

## 8.4. Weapon Effective Range

Each weapon has a preferred and a maximum range (5.2). It cannot fire beyond the maximum.

## 8.5. Distance-Based Weapon Accuracy

With D the distance, P the preferred range and M the maximum range:

- D ≤ P: Pd = 100%.
- P < D ≤ M: Pd = 100 × (M − D) / (M − P).
- D > M: Pd = 0%.

## 8.6. Visibility-Based Weapon Accuracy

Pv = 100 × MIN(1, V / Vp), where V is the target's visibility and Vp the weapon's preferred target visibility (5.2).

## 8.7. Final Weapon Accuracy

The hit chance is the **lower** of the distance accuracy (8.5) and the visibility accuracy (8.6).

## 8.8. Visibility System

### 8.8.1. Basic Visibility

Each hull has a basic visibility (4.2). Modifiers change it.

### 8.8.2. Visibility Increase from Weapon Fire

Firing a weapon increases the visibility of the firing spacecraft.

The size of the penalty is the weapon's visibility increase (5.2). It holds for 10 seconds and then decays over 20 seconds.

After firing:

1. Every shot adds its own penalty at once.
2. Each penalty holds at full strength for 10 seconds.
3. It then decays over 20 seconds and is gone 30 seconds after its shot.

Penalties stack per shot, not per weapon, and each runs on its own clock.

### 8.8.3. Multiplicative Visibility Stacking

Visibility penalties use multiplicative stacking.

Formula:

V = V0 × PRODUCT(1 + Di)

Where:

- V = Current visibility.
- V0 = Base visibility.
- Di = Individual active visibility debuff, expressed as a decimal.

Two simultaneous 20% debuffs produce:

1,000 × 1.2 × 1.2 = 1,440.

This represents a 44% increase in visibility.

Each active debuff multiplies the spacecraft's visibility independently.

## 8.9. Shield System

### 8.9.1. Shield Characteristics

Shields provide spacecraft with a chance to deflect incoming shots before they damage the hull.

Each shield has:

- Shield Strength.
- Shield Integrity.
- Deflection Degradation.

### 8.9.2. Shield Statistics and Several Shields

The statistics are in 5.3. The switched-on shields of a craft work as **one pool**. With n shields every statistic is multiplied by MAX(0, 1 − 0.2 × (n − 1)): integrity is the reduced sum, strength is the reduced strength of the strongest, and recharge is n times the reduced rate. A shield that is switched off leaves the pool and charge above the new capacity is lost.

### 8.9.3. Shield Deflection Probability

The initial design target is approximately 90% deflection probability when incoming weapon Impact equals Shield Strength, at a relatively safe distance.

Penetration probability is calculated using:

P = 10 + 100 × (I / S - 1) + Degradation Penalty

Where:

- I = Weapon Impact.
- S = Shield Strength.

Degradation penalties:

| Previous Successful Deflections | Penalty |
| --- | --- |
| 0 | 0 |
| 1 | 30 |
| 2 | 60 |
| 3 or more | 90 |

All values are expressed in percentage points.

### 8.9.4. Distance Influence

Shots from close range are harder to deflect. With D the distance and R the weapon's preferred range:

Distance Penalty = 30 × MAX(0, 1 − D / (0.75 × R))

### 8.9.5. Final Shield Penetration Formula

P = MIN(95, MAX(5, 10 + 100 × (I / S − 1) + Degradation Penalty) + Distance Penalty)

I is weapon impact and S shield strength.

### 8.9.6. Shield Penetration Examples

Fresh shield, no distance penalty:

| Weapon | C1 Shield (40) | C2 Shield (250) |
| --- | --- | --- |
| C1 Small Cannon (25) | 5% | 5% |
| C1 Medium Cannon (90) | 95% | 5% |
| C1 Large Cannon (110) | 95% | 5% |
| C2 Small Cannon (100) | 95% | 5% |
| C2 Medium Cannon (560) | 95% | 95% |
| C2 Large Cannon (1100) | 95% | 95% |

### 8.9.7. Shield Integrity Degradation

Every projectile that reaches a shield reduces its Integrity.

For a successful deflection:

Integrity Loss = Weapon Impact × 0.25 × (Weapon Impact / Shield Strength)

For a penetrating projectile:

Integrity Loss = Weapon Impact × 0.50 × (Weapon Impact / Shield Strength)

Integrity cannot fall below zero.

Larger weapons cause more shield degradation, even when successfully deflected.

### 8.9.8. Shield Depletion

When Integrity reaches zero:

- The shield becomes depleted.
- Further shots cannot be deflected.
- Subsequent projectiles proceed to hit location (8.10.8).

A shield that loses its final Integrity points after successfully deflecting a shot still deflects that particular shot.

It becomes depleted for subsequent shots.

The shield of a Damaged spacecraft keeps working. The shield of a Disabled spacecraft is offline (8.10.5): projectiles that hit a Disabled spacecraft do not meet a shield at all and proceed directly to hit location.

### 8.9.9. Shield Regeneration

Shields can regenerate lost Integrity over time, provided the spacecraft has not received any incoming hits for a specified period.

Regeneration rules:

- Shield regeneration begins after 30 consecutive seconds without receiving a hit.
- Shield Integrity regenerates at 1 unit per second per shield, reduced for several shields (8.9.2). Recharging costs energy (5.3); an offline craft's shield does not work or recharge.
- Regeneration continues until the shield reaches its maximum Shield Integrity.
- Any incoming hit immediately interrupts regeneration and resets the 30-second waiting period.
- Successfully deflected projectiles also count as incoming hits and reset the waiting period.
- Penetrating projectiles reset the waiting period as well.
- A depleted shield can fully regenerate using the same rules.
- A Damaged spacecraft's shield regenerates as usual. The shield of a Disabled spacecraft is offline for good: it does not regenerate and its Integrity and deflection counter stay as they were. A destroyed spacecraft does not regenerate.

Regeneration parameters:

| Parameter | Value |
| --- | --- |
| Time Without Incoming Hits | 30 seconds |
| Regeneration Rate | 1 Integrity / second |
| C1 Shield Maximum Integrity | 120 |
| C2 Shield Maximum Integrity | 600 |
| Regeneration While Under Fire | Disabled |
| Regeneration After Depletion | Enabled |

Regeneration must use the simulation clock rather than visual effects timing.

Important: Shield regeneration restores Shield Integrity only. The successful-deflection degradation counter remains unchanged, so a regenerated shield does not automatically regain its original deflection probability.

## 8.10. Hull Damage and Destruction

### 8.10.1. Hull and Weapon Statistics

Hull integrity is in 4.2 and weapon impact in 5.2.

### 8.10.2. Hull Integrity Is Static

Hull Integrity is a fixed statistic of the hull. It never decreases, whatever happens to the spacecraft. A hit does not subtract damage from it, and nothing in the game repairs it.

Hull Integrity has one purpose: it is compared with the Weapon Impact of a projectile that gets through the shield, to decide how likely each possible outcome is (8.10.4).

The condition of a spacecraft is tracked as a state (intact, Damaged, Disabled, Reactor Bloom countdown, Destroyed) and not as a number of hit points.

### 8.10.3. Impact Ratio

Impact Ratio = Weapon Impact / Hull Integrity

Both values are the nominal statistics. The ±10% Effective Impact randomization of the earlier draft no longer exists. The variation between identical hits comes from the outcome roll described in 8.10.4. The shield formulas of section 8.9 use Weapon Impact as before.

A ratio of 1 means the weapon's impact equals the hull's integrity. The higher the ratio, the more the weapon overpowers the hull.

### 8.10.4. Outcome Chances

When a projectile penetrates the shield, or the spacecraft has no working shield, it first has a **hit location** (8.10.8): the hull or the reactor. This table is used for **hull** hits only. A hit on the hull has exactly one of three outcomes: Damaged, Disabled or Destroyed. (A hit on the reactor needs no table: it always starts the Reactor Bloom, see 8.10.8.)

The chances depend only on the Impact Ratio. The higher the ratio, the more likely the spacecraft is put out of action (Disabled) or destroyed and the less likely it is merely Damaged.

Reference points:

| Impact Ratio | Damaged | Disabled | Destroyed | Source of the point |
| --- | --- | --- | --- | --- |
| 0.00 | 100% | 0% | 0% | Fixed reference point |
| 1.10 | 70% | 20% | 10% | Fixed reference point |
| 2.40 | 45% | 30% | 25% | Fixed reference point |
| 4.00 | 20% | 35% | 45% | Fixed reference point |

Calculation:

- Between two neighbouring reference points, each chance changes in a straight line with the Impact Ratio (linear interpolation).
- Above the last reference point, the chances of the last reference point apply.
- The three chances always add up to 100%.

Chances of a hull hit:

| Hull | Weapon | Impact Ratio | Damaged | Disabled | Destroyed |
| --- | --- | --- | --- | --- | --- |
| Firefly | C1 Small Cannon | 0.25 | 93.2% | 4.5% | 2.3% |
| Firefly | C1 Medium Cannon | 0.90 | 75.5% | 16.4% | 8.2% |
| Firefly | C1 Large Cannon | 1.10 | 70% | 20% | 10% |
| Firefly | C2 Small Cannon | 1.00 | 72.7% | 18.2% | 9.1% |
| Firefly | C2 Medium Cannon | 5.60 | 20% | 35% | 45% |
| Firefly | C2 Large Cannon | 11.00 | 20% | 35% | 45% |
| Raptor | C1 Small Cannon | 0.13 | 96.6% | 2.3% | 1.1% |
| Raptor | C1 Medium Cannon | 0.45 | 87.7% | 8.2% | 4.1% |
| Raptor | C1 Large Cannon | 0.55 | 85% | 10% | 5% |
| Raptor | C2 Small Cannon | 0.50 | 86.4% | 9.1% | 4.5% |
| Raptor | C2 Medium Cannon | 2.80 | 38.8% | 31.3% | 30% |
| Raptor | C2 Large Cannon | 5.50 | 20% | 35% | 45% |
| Bastion | C1 Small Cannon | 0.08 | 97.7% | 1.5% | 0.8% |
| Bastion | C1 Medium Cannon | 0.30 | 91.8% | 5.5% | 2.7% |
| Bastion | C1 Large Cannon | 0.37 | 90% | 6.7% | 3.3% |
| Bastion | C2 Small Cannon | 0.33 | 90.9% | 6.1% | 3% |
| Bastion | C2 Medium Cannon | 1.87 | 55.3% | 25.9% | 18.8% |
| Bastion | C2 Large Cannon | 3.67 | 25.2% | 34% | 40.8% |

The combined chances per penetrating hit (location and outcome together) are in 8.10.8.

If a weapon's Impact or a hull's Integrity is changed, the chances move along the reference points automatically.

Resolution:

- One random number between 0 (included) and 1 (excluded) is drawn for every penetrating projectile that lands on the hull of a spacecraft that is not in a Reactor Bloom countdown.
- If it is below the Damaged chance, the outcome is Damaged.
- Otherwise, if it is below the Damaged chance plus the Disabled chance, the outcome is Disabled.
- Otherwise the outcome is Destroyed.

### 8.10.5. Consequences of a Successful Hit

A spacecraft only ever gets worse: intact, then Damaged, then Disabled, then Reactor Bloom, then Destroyed. An outcome that would leave the spacecraft in the same or a better condition changes nothing.

Damaged

Characteristics:

- The spacecraft is immobilized.
- The spacecraft cannot aim or fire.
- Its shield remains operational: it deflects, wears down and regenerates as before.
- The spacecraft is not destroyed.
- Its Hull Integrity is unchanged.
- The spacecraft is drawn like a destroyed spacecraft.
- The spacecraft remains a valid enemy target.

Disabled

Characteristics:

- All systems of the spacecraft are off: engines, weapons and the shield.
- It is immobilized and cannot aim or fire.
- Its shield is offline for good: it takes no hits, does not deflect and does not regenerate (nothing repairs it). Every projectile that hits a Disabled spacecraft reaches its hit location.
- The spacecraft is not destroyed. Its Hull Integrity is unchanged.
- The spacecraft is drawn like a destroyed spacecraft.
- The spacecraft remains a valid enemy target.

Destroyed

Characteristics:

- The spacecraft is immediately destroyed.
- The spacecraft explodes.
- The explosion has a small and a large danger zone (8.10.9).
- An explosion and fire visual effect is generated.
- The spacecraft is considered destroyed by the simulation.

Reactor Bloom

Characteristics:

- The spacecraft suffers a critical reactor-related event. It is caused only by a hit on the reactor, with 100% probability (8.10.8).
- The spacecraft enters a delayed destruction state.
- A reactor explosion occurs after a predefined period. Nothing can prevent or delay it, except that the small danger zone of another Reactor Bloom explosion removes the spacecraft first, if the reactor has not consumed it yet (8.10.9).
- The explosion has a small and a large danger zone (8.10.9).
- The spacecraft keeps all its systems for the **active time** (25 s): it can move, it can still fire, and its shield stays operational.
- When the active time ends the reactor **consumes** the spacecraft: it is eliminated at that moment. It becomes Destroyed (everything off, it stops, forgets its destination, targets and aims, is no valid target), without an explosion of its own. What is left is a ball of energy that does nothing in the game until it explodes when the countdown ends (the Reactor Bloom explosion, 8.10.9, centred where the craft stopped).
- A spacecraft that was already Damaged or Disabled when the reactor was hit keeps the systems it had: they stay off. The bloom does not repair or restore anything, so such a spacecraft burns immobile and unarmed (and, if it was Disabled, without a shield) until the reactor consumes it.

Reactor Bloom parameters:

| Parameter | Value |
| --- | --- |
| Time Until Explosion | 40 seconds |
| Active Time (until the spacecraft is consumed and eliminated) | 25 seconds |

The last 15 seconds are the ball of energy alone (11 s of consumption, then 4 s of charge).

These times come from the Game Balance effects settings `bloom.bloomTime` (25 s), `consumeTime` (11 s) and `chargeTime` (4 s), taken as they are: the active time is `bloomTime`, the time until explosion is the sum of the three.

What the explosion does to its surroundings is defined in 8.10.9.

### 8.10.6. Repeated Hits

Every projectile that penetrates the shield, or finds no working shield, first rolls its hit location (8.10.8). The rolls are independent and the chances are the same whatever the spacecraft's condition.

- A hit on the **reactor** starts the Reactor Bloom countdown of an intact, Damaged or Disabled spacecraft (a Reactor Bloom is worse than both).
- A hit on the **hull** rolls the outcome table of 8.10.4:
  - An intact spacecraft becomes Damaged or Disabled, or is Destroyed.
  - A Damaged spacecraft rolls again. If the result is Damaged, nothing changes and the shot is effectively wasted. Disabled disables it. Destroyed destroys it.
  - A Disabled spacecraft rolls again. Only Destroyed changes anything.
- A spacecraft in a Reactor Bloom countdown receives no further outcome from hits and the countdown is neither shortened nor extended. Its hit location is still rolled, for the visual effects only. Once it has been consumed (25 s after the hit) it is destroyed and hits do nothing.
- A Damaged or Disabled spacecraft is not more vulnerable than an intact one at the hull stage. A Disabled spacecraft is more exposed overall, because its shield is offline and every hit reaches its hit location.

This means that a weapon that is weak against a hull usually leaves it Damaged and needs several hits before a final blow lands. A strong weapon is likely to finish the spacecraft with a single hit.

Combined chances per penetrating hit on an intact craft without shield (location and outcome together):

| Hull | Weapon | Damaged | Disabled | Destroyed | Reactor Bloom | Average penetrating hits until lost |
| --- | --- | --- | --- | --- | --- | --- |
| Firefly | C1 Small Cannon | 74.5% | 3.6% | 1.8% | 20% | 4.6 |
| Firefly | C1 Medium Cannon | 60.4% | 13.1% | 6.5% | 20% | 3.8 |
| Firefly | C1 Large Cannon | 56% | 16% | 8% | 20% | 3.6 |
| Firefly | C2 Small Cannon | 58.2% | 14.5% | 7.3% | 20% | 3.7 |
| Firefly | C2 Medium Cannon | 16% | 28% | 36% | 20% | 1.8 |
| Firefly | C2 Large Cannon | 16% | 28% | 36% | 20% | 1.8 |
| Raptor | C1 Small Cannon | 82.8% | 1.9% | 1% | 14.3% | 6.6 |
| Raptor | C1 Medium Cannon | 75.2% | 7% | 3.5% | 14.3% | 5.6 |
| Raptor | C1 Large Cannon | 72.9% | 8.6% | 4.3% | 14.3% | 5.4 |
| Raptor | C2 Small Cannon | 74% | 7.8% | 3.9% | 14.3% | 5.5 |
| Raptor | C2 Medium Cannon | 33.2% | 26.8% | 25.7% | 14.3% | 2.5 |
| Raptor | C2 Large Cannon | 17.1% | 30% | 38.6% | 14.3% | 1.9 |
| Bastion | C1 Small Cannon | 84.2% | 1.3% | 0.7% | 13.8% | 6.9 |
| Bastion | C1 Medium Cannon | 79.2% | 4.7% | 2.4% | 13.8% | 6.2 |
| Bastion | C1 Large Cannon | 77.6% | 5.7% | 2.9% | 13.8% | 6.0 |
| Bastion | C2 Small Cannon | 78.4% | 5.2% | 2.6% | 13.8% | 6.1 |
| Bastion | C2 Medium Cannon | 47.6% | 22.3% | 16.2% | 13.8% | 3.3 |
| Bastion | C2 Large Cannon | 21.7% | 29.3% | 35.2% | 13.8% | 2.0 |

"Lost" counts only Destroyed and Reactor Bloom.

### 8.10.7. Enemy Knowledge of Damaged and Disabled Targets

Enemy spacecraft must not automatically know the internal state of opposing spacecraft.

Damaged and Disabled spacecraft remain valid targets.

Enemy spacecraft continue targeting these ships because they cannot reliably determine that the target has already been immobilized.

Consequently:

- Enemy spacecraft may continue aiming at Damaged and Disabled targets.
- Enemy spacecraft may continue firing at Damaged and Disabled targets.
- Additional shots may be wasted on already immobilized spacecraft.
- Spacecraft in a Reactor Bloom countdown may continue receiving incoming fire until the reactor consumes them (25 s after the hit). (During that time a spacecraft in a Reactor Bloom countdown is not immobilized: it keeps all its systems.) After that it is destroyed and is no longer a target.

This behavior is intentional.

### 8.10.8. Hit Location (Craft Composition)

A projectile that penetrates the shield, or finds no working shield, lands on one part of the spacecraft before any outcome is decided. Each spacecraft has a composition: a list of parts, the hull first. The parts of the initial hulls are the hull and the reactor.

Each part has a **size**. Every part owns an interval of a number line: the first interval starts at 0, and each following interval starts where the previous one ends. The length of an interval is the size of its part, multiplied by the weapon's **aim multiplier** for that part (1 if the weapon has none). One random roll between 0 (excluded) and the total length (included) picks the interval, and so the part that was hit. A roll exactly on the boundary between two intervals belongs to the lower part. The chance of a part is the length of its interval divided by the total length.

Properties:

- Adding a part does not change the sizes of the others. It enlarges the total length, so the chance of every earlier part shrinks by the same factor and the new part takes the difference.
- A multiplier raises the chance of one part and lowers the chances of all the others. It scales the interval, not the percentage: a part with 20% and a multiplier of 1.75 goes to 30.43%, not to 35%.
- If all multipliers are 1, the weapon does not matter for the hit location.
- The aim multiplier affects only the hit location. It does not change the chance to hit the spacecraft, the shield stage or the outcome chances.

Example 1 (hull size 200, reactor size 50). The hull owns the interval (0, 200], the reactor owns (200, 250], the total is 250: hull 80%, reactor 20%. A roll of 200 hits the hull, a roll of 200.0001 hits the reactor.

Example 2 (the same spacecraft, a weapon with an aim multiplier of 2.5 on the reactor). The reactor has an effective size of 125: the hull owns (0, 200], the reactor (200, 325], the total is 325: hull 61.54%, reactor 38.46%.

Hit location chances. No weapon in the game has an aim multiplier at present.

| Hull | Hull interval | Reactor interval | Total | Hull chance | Reactor chance |
| --- | --- | --- | --- | --- | --- |
| Firefly | (0, 200] | (200, 250] | 250 | 80% | 20% |
| Raptor | (0, 300] | (300, 350] | 350 | 85.7% | 14.3% |
| Bastion | (0, 500] | (500, 580] | 580 | 86.2% | 13.8% |

Outcome by location:

- **Reactor hit:** always starts the Reactor Bloom, with a probability of 100%. No outcome roll is made, and neither the weapon's impact nor the hull's integrity plays any part: any penetrating hit that lands on the reactor starts the bloom, even from the weakest weapon. If the spacecraft is intact, Damaged or Disabled, the 40 second countdown starts. If it is already in a countdown, nothing changes (8.10.6).
- **Hull hit:** one outcome roll on the table of 8.10.4 (Damaged, Disabled or Destroyed), unless the spacecraft is already in a Reactor Bloom countdown.

The order of the random numbers for one arriving projectile is: shield roll (only if the shield is online and has Integrity left), hit location roll (always, also for a spacecraft in a countdown, so that the view knows where it landed), outcome roll (only for a hull hit on an intact, Damaged or Disabled spacecraft).

### 8.10.9. Danger Zones

A spacecraft explodes in one of two ways: an **ordinary explosion**, when a hull hit destroys it, or a **Reactor Bloom explosion**, when the countdown ends (the spacecraft itself was eliminated 15 s earlier; the explosion is that of its ball of energy, centred where it stopped). Either way the explosion has two danger zones, circles centred on the exploding spacecraft.

| Parameter | Value |
| --- | --- |
| Small / large zone radius, exploding Firefly | 100 / 250 units |
| Small / large zone radius, exploding Raptor | 150 / 300 units |
| Small / large zone radius, exploding Bastion | 200 / 350 units |
| Visibility Increase (large zone) | 50% |
| Visibility Debuff Duration | 15 seconds |
| Weapon Aiming Time Increase (large zone) | 25% |
| Aiming Debuff Duration | 10 seconds |

The radii depend only on the hull of the exploding spacecraft. An object is inside a zone when the distance from the centre of the explosion to the object's centre, minus the object's own radius (for a spacecraft, the radius of its model), is not larger than the zone radius: touching counts. Both zones act once, at the moment of the explosion, on spacecraft of every faction. The large zone includes the small one.

| | Ordinary explosion | Reactor Bloom explosion |
| --- | --- | --- |
| Small zone, spacecraft | Becomes Damaged | Removed from the game |
| Small zone, asteroids | No game effect (rock heats up, visual only) | Removed from the game |
| Large zone, spacecraft | Debuffs | Debuffs |
| Large zone, asteroids | No game effect (they are pushed, visual only) | No game effect (they are pushed, visual only) |

**Small zone of an ordinary explosion.** Every other spacecraft in it becomes Damaged (8.10.5), with or without a shield: the shield does not protect against an explosion and loses no Integrity. No roll is made. A spacecraft only ever gets worse, so a Damaged or Disabled spacecraft does not change, and a spacecraft in a Reactor Bloom countdown stays in it with the systems it has.

**Small zone of a Reactor Bloom explosion.** Every other spacecraft in it is removed from the game at once, whatever its condition. It counts as destroyed. It has no explosion of its own, so it has no danger zones and there is no chain reaction; a countdown it was in ends without an explosion. A spacecraft that the reactor has already consumed is destroyed and is not removed again; its ball still explodes when its own countdown ends. It disintegrates visually and then disappears. Every asteroid in the zone is removed for good.

**Large zone.** Every spacecraft in it that is not destroyed gets the debuffs. The visibility increase multiplies with the other visibility modifiers (8.8.3). Aims that are already in progress have their remaining time increased by the same 25% once; aims started during the debuff duration are rolled with the increase. The debuffs of several explosions stack multiplicatively.

**Asteroid fields.** Removing asteroids does not change the logical area of an asteroid field (9.4): its visibility modifiers and its cover stay as they were.

Danger zones also act on a spacecraft that is jumping (the protection of 9.2 is against shots); a jumping spacecraft that becomes Damaged stops where it is.

### 8.10.10. Overpenetration

Every hit that gets past the shield is checked: if Weapon Impact / Hull Integrity is greater than 0.12 (`rules.overpenetrationRatio`), the projectile passes through the spacecraft, leaves it on the far side and flies on. At 0.12 or less it stops inside: there is no exit effect or exit mark.

No roll is made. Overpenetration does not change the outcome of the hit (8.10.4), and the projectile cannot hit anything else after it leaves.

## 8.11. Energy

Capacity is the hull's capacity plus its batteries and reactors. Generation comes only from reactors. A craft starts full.

Once every second a craft gains its generation and pays its **upkeep**: every switched-on weapon and shield, the hull's moving cost while it has a destination, and the recharge cost of a shield that is recharging. A shot costs its energy at once, and a weapon waits until the craft can pay.

A craft that cannot pay its upkeep goes **offline** for 30 seconds. While offline it does not move, fire, think, transfer energy or use its shield, pays nothing and keeps generating. It keeps its destination and its weapons' targets.

**Switching parts** off (or on) takes 10 seconds. A part being switched does not work. A switched-off part pays no upkeep. No role switches idle parts off, because that task can never score high enough (a kept demo behaviour), so in practice parts are switched off only by a debug command. The one thing a role switches on by itself is a supply craft's converter.

## 8.12. Energy Converter

A converter moves energy from its craft to one other craft: it aims for 20 s, then moves 10 energy per second while the target is within 130 units. Nothing is lost on the way. It keeps **no reserve** for its own craft. It halts when the target is full, or leaves the range after the transfer has started. It does not work while its craft's weapons are off or the craft is offline.

A craft **draws power** by waiting in a marked area where a supply craft can feed it.

# 9. Map Design and Environmental Conditions

## 9.1. General Map Characteristics

All maps represent open space environments.

The battlefield is a two-dimensional flat plane where spacecraft operate using X-Y coordinates.

Maps do not implement line-of-sight mechanics or physical visibility obstruction.

All spacecraft can theoretically detect and target other spacecraft regardless of intervening objects or environmental features, subject to their visibility statistics and weapon accuracy calculations.

The following principles apply:

- There are no line-of-sight restrictions.
- Physical objects do not block weapon targeting.
- Asteroids and debris do not block projectiles.
- Environmental conditions can modify spacecraft statistics, primarily visibility.
- Missed projectiles may visually travel above or below the battlefield plane, but this has no effect on simulation logic.

The visual representation may introduce additional depth to spacecraft, environmental objects, and projectiles, but this depth must not influence movement, targeting, collision resolution, or combat calculations.

## 9.2. Coordinate System and Movement

The battlefield uses a two-dimensional coordinate system.

Each spacecraft has an X-Y position.

Spacecraft movement is calculated using these coordinates.

There is no gameplay-related vertical movement.

The visual representation may introduce additional depth to spacecraft, environmental objects, and projectiles, but this depth must not influence movement, targeting, collision resolution, or combat calculations.

Missed projectiles can visually deviate above or below their intended targets to create more dynamic combat effects.

A missed projectile looks for something to hit. Each weapon casts its `miss rays` in a cone (`miss spread cone`, half-angle) around the line to where the target will be, drops every ray that touches the target's hull or raised shield, and flies the one crossing the most asteroids and wreckage pieces. When no ray is left, or miss rays is 0, the projectile flies to the simulation's own miss point. A huge miss (jumping target) is not redirected. This is visual only. Each weapon also has a `K override` and a `K max` for the distance scale of its effects (0 = use the global settings). All four are in the Game Balance screen under Weapons.

These deviations are purely visual and do not represent an additional movement dimension.

### Direct Movement

Direct Movement is the standard movement mode. A craft accelerates (1.67 u/s², every hull) to its hull's speed (4.2; map units per second, the same on every map) and brakes to stop on its destination. While moving it can aim and fire. A hull with a moving upkeep pays it while it has a destination.

A craft flies along its heading and turns gradually. Each hull has a **turn time** (default 8 s, every hull): the seconds a 180° turn takes, at a constant turn rate. A craft cannot turn while standing: given a destination, it accelerates forwards and turns at the same time. While it is turning, not yet on a straight line to its destination, it slows (at its normal acceleration) to 50% of its top speed, and further where needed for its turning circle to reach a close destination. A turn that would leave the map slides along the edge.

### Jump

Jump is a long-range movement mode. A craft selects a destination point, stops, and remains idle during jump preparation. When preparation finishes, it rapidly travels towards the destination.

During both preparation and jump movement:

- The craft cannot target anything.
- The craft drops any existing target and aiming activity.
- The craft cannot aim or fire.
- Incoming enemy shots against a jumping craft are always considered huge misses.

After reaching its destination, the craft resumes normal operation. A jump can be initiated again after completion without a cooldown, provided the destination is valid and within range.

### Jump Statistics

Jump range and preparation time per hull are in 4.2. A jumping craft flies at 2,500 units per second. No craft can jump at present (see below).

### Choosing a Movement Type

**Jumping is not available in the game.** The rules above are implemented in the simulation (`sim/jump.js`), but no role orders a jump and the jump action is refused. All movement in a battle is Direct Movement.

## 9.3. Environmental Condition Types

The initial game version contains two environmental condition types:

1. Asteroid Fields.
2. Gas Clouds.

Environmental conditions are defined as logical areas using battlefield coordinates.

Each condition occupies a predefined region of the map and applies its associated effects to spacecraft operating within that region.

Environmental effects are calculated by the simulation rather than inferred from visual object collisions.

A spacecraft receives the applicable environmental modifiers based on its current coordinates.

## 9.4. Asteroid Fields

visibility x0.75 inside the circle; looks: heat glow, scorch, visual impulse, disintegration when a bloom removes rocks (view only). Also, ships push rocks as a look only (9.9); the shield flash is not implemented.

Asteroid fields are areas containing clusters of small asteroid objects.

These clusters visually indicate regions where environmental modifiers are active.

Asteroid fields can provide buffs and other tactical advantages, primarily affecting spacecraft visibility.

### Asteroid Field Characteristics

- Asteroid fields are defined by logical coordinate areas.
- Asteroid objects visually represent the affected area.
- Asteroid fields can contain multiple individual objects.
- Individual asteroids can be removed for good by a Reactor Bloom explosion (8.10.9); the logical area is unaffected.
- Asteroid clusters may have different sizes and densities.
- Asteroid fields can provide visibility-related buffs.
- Asteroid fields can provide environmental cover through their visibility modifiers.
- Asteroid fields do not block projectiles.
- An ice asteroid hit by a shot plays the disintegration effect and disappears for good (until a restart). It has no contact effect: no heating, smoke, vapour, shards or projectile contact effect. Visual only; the field's logical area is unaffected.
- Asteroid fields do not obstruct targeting or detection through physical occlusion.

### Vertical Placement

Asteroids can be positioned visually above or below the battlefield plane.

Their visual height does not affect the logical X-Y area occupied by the asteroid field.

Asteroid height is purely visual and must not introduce additional gameplay dimensions.

### Spacecraft Interaction

Spacecraft travelling through asteroid fields interact with nearby asteroid objects visually.

When a spacecraft approaches or passes through an asteroid:

- The asteroid is pushed away from the spacecraft.
- The asteroid receives a visual movement impulse.
- The asteroid can continue drifting after being displaced.

If the spacecraft is equipped with a shield, contact with an asteroid must generate a visual shield flash.

The shield flash is purely visual and does not consume Shield Integrity, affect Shield Strength, or trigger combat damage calculations.

Asteroid displacement must not affect the spacecraft's movement or combat calculations.

## 9.5. Gas Clouds

visibility x(1 - intensity x 0.5) inside the circle, stacking with other areas by multiplication; the cloud is drawn as puffs drifting with one shared wind.

Gas clouds are environmental areas that modify spacecraft visibility.

Most maps are expected to contain gas clouds covering either the entire battlefield or selected portions of it.

Gas clouds can have varying intensity.

Their intensity determines the strength of their visibility modification.

### Gas Cloud Characteristics

- Gas clouds are defined by logical coordinate areas.
- Each gas cloud has an intensity value.
- Different areas of a map can have different gas cloud intensities.
- Gas clouds modify the visibility of spacecraft operating within them.
- Gas clouds can cover the entire battlefield or only selected regions.
- Gas clouds are visually represented through environmental effects.

### Visibility Modification

Gas cloud intensity determines the visibility modifier applied to spacecraft.

The exact visibility modification formula and intensity ranges will be defined during environmental balancing.

The visibility modifier must integrate with the existing spacecraft visibility calculation and weapon accuracy formulas.

Gas clouds do not block projectiles or prevent targeting.

Their influence is limited to logical visibility modification and corresponding visual representation.

## 9.6. Environmental Effect Evaluation

The evaluation is `sim/environment.js`: the multipliers of all areas containing the craft's centre are passed to `rules.visibility` through the `visibilityMultipliers` hook of `weapons.js`; numbers are data (`rules.environment`).

Environmental effects are evaluated using spacecraft coordinates.

The simulation checks whether a spacecraft is currently located within an environmental condition area.

When a spacecraft enters or exits an affected area, the corresponding environmental modifiers must be updated.

Environmental modifiers must be applied independently of visual object positions and rendering.

The system must support multiple environmental conditions affecting the same spacecraft simultaneously.

The modifiers of overlapping areas multiply.

## 9.7. Background and Visual Environment

All maps use a completely black space background.

The background must be plain black.

There must be:

- No visible stars.
- No planets.
- No distant celestial objects.
- No background nebulae.
- No decorative space scenery.

The visual environment is intentionally minimal.

The primary visual elements are:

- Spacecraft.
- Projectiles.
- Explosions.
- Asteroid fields.
- Gas clouds.
- Combat-related visual effects.

Smoke looks as in the reference arena: ragged, turning puffs with swirling motion that stay twice their weapon's stated lifetime. Every smoke emitter is scaled by `view.smoke.scale` (1.6: puff sizes and distances), and puffs alone by `view.smoke.puffSize` (1.65). Its settings are `view.smoke` in the effects section of the Game Balance file. It is visual only.

**Tactical info** (UI effects; off): every craft that is not destroyed gets a ray 450 u high, which replaces its identification ray. Above its tip, in small text without a background (75% of the size of the arrows' distance text): hull name and total cost with components, current role, visibility and current energy. Where these blocks would cover each other, the higher one moves up.

**Targeting arrows** (UI effects and Settings; on, opacity 0.25): every craft of both sides has an arrow to its destination (blue; green on a resupply mission) with the arrival countdown above and the distance below, and one to the enemy it attacks (red) with the hit chance above and the distance below. With several weapons aimed, only the most expensive one has an arrow. The texts along an arrow have no dark backing. While a Combat: Detachment craft is inspected, all Take position markers of its side are shown.

**Ship circles** (UI effects, on). Switches the team circles off. The circle of the chosen ship stays.

**Status text** (UI effects, on). Thin, half-transparent grey, just under the hull of every craft, chosen or not: `Damaged` or `Disabled`, and `Energy X%` while energy is below 35% of capacity.

**Numbers on the map.** The energy percentage of the status text and the texts along the targeting arrows are renewed once a second of real time.

**Destroyed and consumed craft.** A destroyed craft, and a craft in a Reactor Bloom from its accumulation phase on (the reactor has consumed it), has no circle, label, status text, ring, arrow or candidate score. During the first phase of a bloom it keeps them.

**Status bars (deprecated).** The energy and shield bars under craft on the battlefield have been removed and are not to be used. The label of the chosen craft gives id, shield, condition, jump, energy (percent) and offline.

**Reactor Bloom ray.** When the reactor consumes the craft, the blue damage ray fades out over 3 seconds (`view.bloom.rayFade`) until fully transparent, and is then removed.

The absence of background scenery ensures that spacecraft and combat effects remain the primary focus of the battlefield.

## 9.8. Simulation and Visual Separation

Map geometry, environmental effects, and visual representations must remain logically separated.

The simulation uses coordinate-defined areas and numerical modifiers to determine environmental effects.

Visual objects only represent these areas and interactions.

For example:

- An asteroid field applies its visibility modifiers through its logical area definition, not through individual asteroid collisions.
- A gas cloud modifies visibility through its coordinate-defined intensity, not through visual particle density.
- An asteroid being pushed by a spacecraft does not modify the asteroid field's logical area.
- A shield flash caused by asteroid contact does not represent actual shield damage.
- Projectile trajectories and combat outcomes remain governed by the combat simulation rather than physical visual collisions.

Visual effects must never independently determine environmental or combat outcomes.

## 9.9. Asteroids and Ice Asteroids (looks)

Every battle draws its asteroid fields with rock and ice asteroids in four size classes (S, M, L, X: 2 to 4, 4 to 7, 7 to 11 and 11 to 16 map units). These are looks only: the rules of an area are those of 9.4, whatever its rocks do.

- A shot passing through a rock heats it, scorches it or both, depending on its size; ice gives off vapour and shards instead.
- An explosion throws nearby rocks outward. A Reactor Bloom explosion also disintegrates the rocks in its small danger zone (8.10.9).
- A ship passing through shoves rocks aside. They drift back, unless the field is set not to return them.

The built-in maps hold up to 2,713 rocks (Asteroid Field). Look settings are `view.asteroids` in the effects section of the Game Balance file. Rock counts are in the map data, not in that file.

A **square field** is drawn square, but its rules use the circle that fits inside it. A **flying field** appears after its delay and moves towards its destination, where it stops, or flies on and off the map. While it moves, the circle it covers gives the same visibility modifier as a fixed field.

# 10\. User Interface Specifications

Placeholder — To be completed later.

The exact user interface specifications have not yet been defined.

# 11\. Future Development

The following areas are intentionally left for future specification:

- Additional spacecraft hull types.
- Additional weapons.
- Additional shield types.
- The Combat: Advanced role.
- Craft switching other craft's roles.
- Additional environmental conditions.
- Map-specific balancing.
- Economy balancing.
- Detailed visual effects.
- Demo implementation.
- Glossary implementation.
- 3D testing scene implementation.

# 12\. Initial Balancing Parameters Summary

Hulls: 4.2. Equipment: section 5. Shield formulas: 8.9. Outcome chances: 8.10.

| Parameter | Value |
| --- | --- |
| Default budget | 1,000 |
| Maximum fleet size | 10 |
| Shield recharge delay | 30 s |
| Shield recharge rate | 1 per second per shield |
| Reactor Bloom: countdown / active time | 40 s / 25 s |
| Offline time | 30 s |
| Power switch time | 10 s |

# 13\. Outstanding Design Decisions

The owner's open questions are listed in `docs/ed/DECISIONS.md`, section C, with what the game does meanwhile. Balance findings and proposals are in `docs/ed/BALANCE-NOTES.md`. Main open points:

1. Balance: most computer against computer matches reach 25 minutes without a winner.
2. The time limit is not built into the game screen.
3. Craft switching other craft's roles.
4. Hull outcome chances above an impact ratio of 2.40 rest on a placeholder point at 4.00, which the c2 cannons now reach.
5. Whether Damaged craft should be more vulnerable, whether a bloom can be ended early by a hull hit, and whether enemies react to a bloom.
6. Whether Damaged and Disabled craft should look different from destroyed ones.
7. Exact user interface specification.

# 14\. Constructor File Formats

A Constructor file is JSON with `format: "sts-construct"`, `version: 2`, a `type` and a `name` (at most 60 characters). The screens refuse files over 1 MB. The reader is `js/sim/blueprint.js`: it checks every value and drops keys it does not know. There is no conversion of older loadout or scenario files (only version 1 ship files are still read).

| `type` | Contents |
|---|---|
| `ship`, `object` | `blocks`: 1 to 200 shapes (`shape`: cube, thruster or triangle; centre `x y z`; size `w h l`), optional `color`, and for cubes `overlap`, `light`, `opacity`. +Z is the nose, +Y is up. |
| `map` | `width`, `height` (500 to 20,000), `sides: 2`, two deployment `zones` (centre `x y`, size `w h`), up to 200 `items`. Origin bottom-left; `level` is the height above the map plane. |
| `loadout` | Hull numbers (`slots { exterior, interior }`, `cost`, `integrity`, `visibility`, `speed`, `energyMax`, `moveUpkeep`, `hullSize`, `reactorSize`, `dangerSmall`, `dangerLarge`), size class `cls`, `blocks`, `equipment` (component ids that fit the slots), `config { role }`. |
| `scenario` | A whole `map` file and up to 100 `ships`. |

A role file (`format: "sts-role"`) from the Constructor's Roles tab holds one edited role; `js/sim/mind/validate.js` checks it.

Map item kinds are `field` (asteroids, round or square, with their size, height and ice settings), `gas`, `object` (a single placed asteroid: rock, ice or glow), `flyby` (flying field), `explosion` (Reactor Bloom) and `wave` (force wave). The last three are timed: they start after `delay` seconds.

# 15\. Scenarios

A scenario is a battle set up by hand, on the Constructor's Scenario tab: a map (a default map, a blank one, or a file) and ships on two sides. There is no separate Maps tab: a switch at the top of the right panel chooses **Scenario settings** (name, ships) or **Map settings** (map name, size, objects, timed effects, map files). Only what the shown settings are about can be moved. A new or loaded map keeps the ships, moved inside its borders if needed. **Ctrl/Cmd+C** copies the selected ship and **Ctrl/Cmd+V** pastes a duplicate (hull, side, heading, equipment, role and constants) beside it. Equipment, here and on the Ship loadout tab, is shown with the tiles of the craft console: pressing an installed tile removes it, pressing a tile on the plate adds it. **Play scenario** (on the tab, or from the main menu with a file) starts the battle at once, without match setup, budget or deployment. `js/sim/scenario.js` turns the file into a battle.

- A ship is a Firefly, Raptor or Bastion, or `custom` with its `loadout` inside the scenario file. Each has `team` (0 = side A, 1 = side B), `x`, `y`, `heading` in degrees, `equipment` and `config { role }`. Equipment left out means a c1 cannon, shield, reactor and battery; a role left out means Scout.
- Each side needs at least one ship. A ship's or loadout's `config` may hold `authority`, `caution`, `aggression`, `opportunism`, `focus`, `responsiveness` and `energyIndependence` (each 0 to 3; left out, `focus` means 0 and the others mean 1).
- Only roles that are ready can be chosen. At present these are Scout, Combat: Basic, Skirmisher, Combat: Detachment, Combat: Screening, Supply: Generator, Supply: Delivery and Idle (does nothing by itself; command it in debug mode). Combat: Advanced is work in progress and is not being added for now.
- Fields, gas clouds and flying fields change visibility. Reactor Bloom and force wave items are looks only: no damage and no push on ships.
- Placed objects are left out of the battle.

End of document.
