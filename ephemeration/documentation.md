# Space Tactical Simulator — Game Design Documentation

File: `documentation.md` Document status: Initial design specification Platform: Single-page web application Distribution: GitHub Pages Technology stack: TBD

# 1. Project Overview

## 1.1. Game Concept

The project is a tactical space combat simulator in which players design spacecraft fleets, configure their equipment and combat behavior, deploy their fleets onto a battlefield, and observe autonomous combat.

The game focuses on preparation, strategic decisions, fleet composition, equipment allocation, and configuration of spacecraft behavior.

Players do not directly control spacecraft during combat.

Instead, they configure their spacecraft before the match, including their equipment, tactical configurations, orders, and priorities.

Once combat begins, all spacecraft execute their predefined behavior autonomously.

The outcome of a match depends on the quality of the player's fleet construction, equipment allocation, configuration, and deployment decisions.

## 1.2. Core Gameplay Principles

- Players construct fleets consisting of up to 10 spacecraft.
- Players purchase spacecraft hulls and equipment using a limited budget.
- Each spacecraft has a limited number of equipment slots.
- Players configure spacecraft before the match.
- Players deploy their spacecraft onto the battlefield.
- Combat is fully autonomous after deployment.
- Players cannot issue direct commands during combat.
- Players can observe combat and its outcomes.
- Combat calculations are determined by simulation logic rather than visual effects.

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

The application must provide a main menu with the following options:

1. Launch Match.
2. Launch Demo.
3. Glossary.
4. 3D Testing Scene.

## 3.2. Coming Soon Sections

The following sections must initially open placeholder screens displaying:

Coming Soon

- Demo.
- Glossary.
- 3D Testing Scene.

These features will be implemented later.

## 3.3. Match Configuration

Selecting Launch Match redirects the player to the match configuration screen.

The player must be able to configure:

- Battlefield map.
- Opponent configuration.
- Match budget.

### Opponent Configuration

The player must be able to select between:

- Player 2.
- AI opponent.

The architecture must support multiple local players.

### Budget Configuration

Players receive a predefined number of points that determine how many spacecraft and equipment items they can purchase.

Initial budget:

1,000 points per player.

## 3.4. Fleet Lobby

After completing match configuration, players enter the fleet lobby.

The lobby allows players to:

- Purchase spacecraft hulls.
- Add equipment to spacecraft.
- Configure spacecraft.
- Configure combat orders and priorities.
- Review their fleet.
- Exit to the main menu.
- Launch the match.

Each player must have a separate fleet roster.

The maximum fleet size is 10 spacecraft per player.

## 3.5. Match Deployment

After launching the match from the lobby, the application loads the selected battlefield and enters the deployment stage.

Each player deploys their spacecraft onto the map.

Players must be able to position their spacecraft before confirming deployment.

When a player finishes deployment, they press the READY button.

### Local Multiplayer Deployment

If multiple players participate using the same machine:

1. The first player deploys their fleet.
2. The first player presses READY.
3. The next player receives the opportunity to deploy.
4. The process repeats until every player is READY.
5. The match begins automatically.

If the last unready player presses READY, combat begins.

## 3.6. Autonomous Combat

When deployment is complete, all spacecraft are loaded into the active battlefield simulation.

Spacecraft begin executing their predefined configurations and orders.

Players cannot directly control spacecraft after combat begins.

The player can observe the match and its results.

## 3.7. Menu and Game Navigation Flow

The following chart maps the menu and match progression described in this
specification. The Demo, Glossary, and 3D Testing Scene remain placeholder
screens displaying `Coming Soon`. The chart does not introduce a post-match
results screen because one is not specified elsewhere in this document.

```mermaid
flowchart TD
    MAIN["Main Menu"]

    MAIN -->|Launch Match| CONFIG["Match Configuration"]
    MAIN -->|Launch Demo| DEMO["Demo — Coming Soon"]
    MAIN -->|Glossary| GLOSSARY["Glossary — Coming Soon"]
    MAIN -->|3D Testing Scene| TEST["3D Testing Scene — Coming Soon"]

    DEMO -->|Back| MAIN
    GLOSSARY -->|Back| MAIN
    TEST -->|Back| MAIN

    CONFIG --> MAP["Select Battlefield"]
    MAP --> OPP["Configure Opponents"]
    OPP --> BUDGET["Set Match Budget"]
    BUDGET --> LOBBY["Fleet Lobby"]

    LOBBY --> HULL["Purchase Spacecraft Hulls"]
    HULL --> EQUIP["Assign Equipment"]
    EQUIP --> SETTINGS["Configure Orders, Priorities and Tactics"]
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

- The Main Menu provides the four options listed in Section 3.1.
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
  direct spacecraft commands are unavailable during combat.
- The Demo, Glossary, and 3D Testing Scene open their specified placeholder
  screens.

# 4. Fleet Construction

## 4.1. General Rules

Each player can construct a fleet containing up to 10 spacecraft.

A spacecraft consists of:

- Hull.
- Equipment.
- Configuration.

Purchasing a hull consumes budget points.

Purchasing equipment also consumes budget points.

Equipment must be assigned to an individual spacecraft.

## 4.2. Initial Hull Types

Two spacecraft hull types are available initially.

### Firefly

A small spacecraft hull.

| Attribute | Value |
| --- | --- |
| Equipment Slots | 2 |
| Basic Visibility | 1,000 |
| Hull Integrity | 100 |
| Hull Cost | 100 |

### Mole

A slightly larger spacecraft hull, but still considered small compared to future spacecraft types.

| Attribute | Value |
| --- | --- |
| Equipment Slots | 4 |
| Basic Visibility | 1,700 |
| Hull Integrity | 180 |
| Hull Cost | 200 |

# 5. Equipment System

## 5.1. Equipment Slots

Every spacecraft has a limited number of equipment slots.

Equipment occupies a predefined number of slots.

A spacecraft cannot exceed its available slot capacity.

## 5.2. Weapons

Two weapon types are available initially.

### Small Cannon

| Attribute | Value |
| --- | --- |
| Equipment Slots | 1 |
| Equipment Cost | 20 |
| Weapon Impact | 110 |
| Base Aiming Time | 8 seconds |
| Aiming Variation | ±25% |
| Preferred Effective Range | 500 |
| Maximum Effective Range | 2,000 |
| Preferred Target Visibility | 2,000 |
| Cooldown | 3 seconds |
| Visibility Increase per Shot | 20% |

### Medium Cannon

| Attribute | Value |
| --- | --- |
| Equipment Slots | 2 |
| Equipment Cost | 40 |
| Weapon Impact | 240 |
| Base Aiming Time | 12 seconds |
| Aiming Variation | ±25% |
| Preferred Effective Range | 750 |
| Maximum Effective Range | 3,000 |
| Preferred Target Visibility | 3,400 |
| Cooldown | 6 seconds |
| Visibility Increase per Shot | 40% |

The Medium Cannon has higher destructive impact and shield penetration capability but requires higher target visibility and has a less favorable accuracy curve at longer distances.

## 5.3. Shields

Two shield types are available initially.

### Small Shield

| Attribute | Value |
| --- | --- |
| Equipment Slots | 1 |
| Equipment Cost | 20 |
| Shield Strength | 110 |
| Shield Integrity | 100 |

### Medium Shield

| Attribute | Value |
| --- | --- |
| Equipment Slots | 3 |
| Equipment Cost | 60 |
| Shield Strength | 200 |
| Shield Integrity | 180 |

# 6. Economy and Pricing

## 6.1. Player Budget

Each player receives 1,000 points.

Points are used to purchase:

- Spacecraft hulls.
- Equipment.

The maximum fleet size is 10 spacecraft.

## 6.2. Pricing Objectives

The initial pricing model must satisfy the following criteria:

- 10 fully equipped Fireflies should cost 1,200 points.
- 5 fully equipped Moles should cost 1,200 points.
- Equipment should account for approximately 50% of the total cost of a fully equipped fleet.
- Players must make compromises when constructing their fleets because the starting budget is only 1,000 points.

## 6.3. Initial Pricing Model

| Item | Cost |
| --- | --- |
| Firefly Hull | 100 |
| Mole Hull | 200 |
| Small Cannon | 20 |
| Medium Cannon | 40 |
| Small Shield | 20 |
| Medium Shield | 60 |

### Fully Equipped Firefly

A Firefly has 2 equipment slots.

Example configuration:

- 1 Small Cannon.
- 1 Small Shield.

Total:

100 + 20 + 20 = 140 points.

Ten fully equipped Fireflies using this configuration cost 1,400 points.

### Fully Equipped Mole

A Mole has 4 equipment slots.

Example configuration:

- 1 Medium Cannon.
- 1 Medium Shield.

Total:

200 + 40 + 60 = 300 points.

Five fully equipped Moles using this configuration cost 1,500 points.

Economy balancing note: These example equipment configurations do not yet satisfy the original 1,200-point fleet targets. Equipment prices and the definition of fully equipped fleets must be reconciled during the next balancing pass. The original 1,200-point targets remain design requirements.

# 7. Spacecraft Configuration

Spacecraft must be configurable before combat.

The configuration system allows players to define how their spacecraft behave during autonomous combat.

The initial configuration system uses three manually configured behavioural categories:

- Targeting.
- Movement.
- Commands.

Players configure these behaviours in the Fleet Lobby. Each craft retains its selected configuration unchanged until the end of the match. Thinking cycles determine when a craft selects new tasks; they do not change its configured behaviour.

### Targeting

Target selection options:

- **Random:** Selects a random enemy craft from the opposing fleet.
- **Closest:** Prioritizes the closest enemy craft.
- **Highest Hit Chance:** Prioritizes the enemy craft against which it currently has the highest hit chance.
- **Respond to Commands:** Prioritizes targets highlighted by allied crafts.

Targeting also has a firing criterion. This is not a separate thinking category:

- **Fire at Will:** Fires as soon as the selected target can be engaged, subject to weapon availability and combat restrictions.
- **Fire at Hit Chance X:** Fires only when the hit chance against the selected target reaches or exceeds the player-defined threshold X. If the hit chance is below X, the craft aims at the target and waits.

### Movement Behaviour

Movement behaviour options:

- **Random:** Selects a random movement destination.
- **Charge:** Moves towards the target selected by the targeting configuration, attempting to improve hit chance.
- **Take Cover:** Prioritizes an available cover position.
- **Respond to Commands:** Prioritizes movement instructions assigned by allied crafts.

### Commands

Command options:

- **None:** Never assigns commands.
- **Highlight Target:** When the craft selects a target, it highlights that enemy for allies to focus on.
- **Highlight Cover:** Assigns a cover position for allies. It selects the cover point closest to itself. If no cover points are available, it assigns a random map position closest to itself.
- **Highlight Aggression:** When an enemy craft targets this craft, it highlights that enemy as a target for allies.

### Command Authority

Every craft has an authority rank determined by its position in the Fleet Lobby roster when selected. The left-most craft has the highest authority; authority decreases from left to right. There is always one highest-authority craft.

Commands from higher-authority crafts take precedence over commands from lower-authority crafts. If the highest-authority craft has not issued an applicable command, existing applicable commands from lower-authority crafts become available. The highest-authority craft that has issued an applicable command therefore supplies the command used by crafts configured to respond to commands.

Lower-authority commands are retained as fallback commands rather than discarded when a higher-authority command becomes available. Cover assignments follow the same authority rule.

Commands persist for 3 minutes after issuance. Expired commands are no longer available.

If a craft configured to Respond to Commands has no applicable command available, it stands idle.

### Thinking Cycles

Each craft makes behavioural decisions through its own thinking cycle. The normal cycle duration is 15 seconds.

At the beginning of an available thinking cycle, the craft evaluates the battlefield and selects tasks for its configured behavioural categories:

1. Selects a target and applies its firing criterion.
2. Selects a movement task or destination.
3. Determines whether to issue a command to allies.

The craft then executes the selected tasks until its next thinking cycle. It does not continuously re-evaluate its behaviour during execution.

If a selected target becomes invalid, the craft does not immediately select a replacement. It waits until its next thinking cycle.

The behavioural configuration remains fixed for the entire match; only the tasks selected during thinking cycles are reconsidered.

# 8. Combat System

## 8.1. General Combat Principles

Combat is fully autonomous.

Once combat begins, players cannot issue direct commands.

Spacecraft execute their predefined configurations and orders.

Combat calculations are entirely logic-based.

Visual effects must represent the results of the simulation rather than determine them.

For example, if a projectile is calculated to hit its target, the visual projectile must connect with that target.

## 8.2. Weapon Targeting and Aiming

Weapons require aiming before firing.

Each weapon operates independently.

Different weapons on the same spacecraft can aim at different targets simultaneously.

### Initial Aiming

When a weapon selects a target for the first time, it requires a randomized aiming period.

Initial aiming times:

| Weapon | Base Aiming Time | Variation |
| --- | --- | --- |
| Small Cannon | 8 seconds | ±25% |
| Medium Cannon | 12 seconds | ±25% |

The actual aiming time is randomized within the specified variation.

For example, a Small Cannon with an 8-second base aiming time can require between 6 and 10 seconds.

### Consecutive Shots

Once a weapon has aimed at a target:

- Consecutive shots at that target do not require additional aiming.
- The weapon can hold fire after completing its aiming process.
- The weapon must complete its cooldown after firing.

### Changing Targets

Selecting a new target requires a new aiming process.

Each weapon maintains its own targeting and aiming state.

## 8.3. Weapon Cooldown

After firing, each weapon must complete its cooldown period before firing again.

| Weapon | Cooldown |
| --- | --- |
| Small Cannon | 3 seconds |
| Medium Cannon | 6 seconds |

There is currently no ammunition limitation.

Weapon firing frequency is determined by aiming and cooldown.

## 8.4. Weapon Effective Range

Each weapon has:

- Preferred effective range.
- Maximum effective range.

Accuracy decreases as distance increases.

Weapons may fire at targets beyond their preferred effective range, but their hit probability decreases.

The exact maximum firing restrictions will be defined during balancing.

## 8.5. Distance-Based Weapon Accuracy

Every weapon has its own preferred effective firing distance.

Let:

- D = Current distance to target.
- R = Preferred Effective Range.
- Pd = Distance-based hit probability.

The formula is:

If D is less than or equal to 0.5 × R:

Pd = 100%

If D is greater than 0.5 × R and less than or equal to 2 × R:

Pd = 100 - 60 × (D / R - 0.5)

If D is greater than 2 × R:

Pd = 10%

All values are expressed as percentages.

This formula allows every weapon to achieve 100% distance-based accuracy at sufficiently close range.

## 8.6. Visibility-Based Weapon Accuracy

Each weapon has a preferred target visibility value.

Weapons require targets to have sufficient visibility to achieve their maximum accuracy.

Initial requirements:

| Weapon | Preferred Target Visibility |
| --- | --- |
| Small Cannon | 2,000 |
| Medium Cannon | 3,400 |

Let:

- V = Current target visibility.
- Vp = Weapon's preferred target visibility.
- Pv = Visibility-based hit probability.

Formula:

Pv = 100 × MIN(1, V / Vp)

The result is expressed as a percentage.

When target visibility reaches or exceeds the weapon's preferred visibility, visibility-based accuracy reaches 100%.

## 8.7. Final Weapon Accuracy

The final probability of hitting a target is determined by taking the minimum of:

1. Distance-based hit probability.
2. Visibility-based hit probability.

Formula:

Final Hit Probability = MIN(Pd, Pv)

Where:

- Pd = Distance-based hit probability.
- Pv = Visibility-based hit probability.

A weapon cannot compensate for poor visibility with close distance, or for excessive distance with high target visibility.

All weapons can achieve 100% hit probability when both distance and visibility requirements are satisfied.

## 8.8. Visibility System

### 8.8.1. Basic Visibility

Every spacecraft hull has a Basic Visibility statistic.

| Hull | Basic Visibility |
| --- | --- |
| Firefly | 1,000 |
| Mole | 1,700 |

Basic Visibility determines the initial visibility of a spacecraft before additional visibility modifiers are applied.

### 8.8.2. Visibility Increase from Weapon Fire

Firing a weapon increases the visibility of the firing spacecraft.

Initial visibility penalties:

| Weapon | Visibility Increase | Initial Duration | Decay Duration |
| --- | --- | --- | --- |
| Small Cannon | 20% | 10 seconds | 20 seconds |
| Medium Cannon | 40% | 10 seconds | 20 seconds |

After firing:

1. The visibility penalty is immediately applied.
2. The penalty remains at full strength for 10 seconds.
3. After 10 seconds without another shot from that weapon, the penalty begins to decay.
4. The penalty gradually decreases over the following 20 seconds.
5. The penalty disappears completely after 30 seconds.

Each weapon generates a separate visibility debuff.

Debuffs stack and expire independently.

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

### 8.9.2. Initial Shield Statistics

| Attribute | Small Shield | Medium Shield |
| --- | --- | --- |
| Equipment Slots | 1 | 3 |
| Equipment Cost | 20 | 60 |
| Shield Strength | 110 | 200 |
| Shield Integrity | 100 | 180 |

Shield Strength determines how effectively a shield resists incoming weapon impact.

Shield Integrity determines how much damage the shield can absorb before becoming depleted.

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

Shots fired at closer distances are harder to deflect.

Let:

- D = Distance between attacker and defender.
- R = Preferred Effective Range of the incoming weapon.

Distance Penalty:

Distance Penalty = 30 × MAX(0, 1 - D / (0.75 × R))

The penalty is expressed in percentage points.

At distances equal to or greater than 75% of preferred effective range, there is no distance penalty.

At point-blank range, the full 30-percentage-point penalty applies.

### 8.9.5. Final Shield Penetration Formula

Final Penetration Probability:

MIN(95, MAX(5, P) + Distance Penalty)

Where:

P = 10 + 100 × (Weapon Impact / Shield Strength - 1) + Degradation Penalty.

Final Deflection Probability:

100 - Final Penetration Probability.

### 8.9.6. Shield Penetration Examples

At preferred effective range, with no previous successful deflections:

| Weapon | Shield | Impact | Strength | Penetration |
| --- | --- | --- | --- | --- |
| Small Cannon | Small Shield | 110 | 110 | 10% |
| Small Cannon | Medium Shield | 110 | 200 | 5% |
| Medium Cannon | Small Shield | 240 | 110 | 95% |
| Medium Cannon | Medium Shield | 240 | 200 | 30% |

The Medium Cannon has a 30% chance of penetrating a Medium Shield on its first shot at preferred range.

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
- Subsequent projectiles proceed directly to hull damage resolution.

A shield that loses its final Integrity points after successfully deflecting a shot still deflects that particular shot.

It becomes depleted for subsequent shots.

### 8.9.9. Shield Regeneration

Shields can regenerate lost Integrity over time, provided the spacecraft has not received any incoming hits for a specified period.

Regeneration rules:

- Shield regeneration begins after 30 consecutive seconds without receiving a hit.
- Shield Integrity regenerates at a rate of 1 unit per second.
- Regeneration continues until the shield reaches its maximum Shield Integrity.
- Any incoming hit immediately interrupts regeneration and resets the 30-second waiting period.
- Successfully deflected projectiles also count as incoming hits and reset the waiting period.
- Penetrating projectiles reset the waiting period as well.
- A depleted shield can fully regenerate using the same rules.

Regeneration parameters:

| Parameter | Value |
| --- | --- |
| Time Without Incoming Hits | 30 seconds |
| Regeneration Rate | 1 Integrity / second |
| Small Shield Maximum Integrity | 100 |
| Medium Shield Maximum Integrity | 180 |
| Regeneration While Under Fire | Disabled |
| Regeneration After Depletion | Enabled |

Regeneration must use the simulation clock rather than visual effects timing.

Important: Shield regeneration restores Shield Integrity only. The successful-deflection degradation counter remains unchanged, so a regenerated shield does not automatically regain its original deflection probability.

## 8.10. Hull Damage and Destruction

### 8.10.1. Hull and Weapon Statistics

| Component | Statistic | Value |
| --- | --- | --- |
| Small Cannon | Impact | 110 |
| Medium Cannon | Impact | 240 |
| Firefly Hull | Hull Integrity | 100 |
| Mole Hull | Hull Integrity | 180 |

### 8.10.2. Effective Impact

To introduce limited variation between otherwise identical hits, effective projectile impact is randomized by ±10%.

Formula:

Effective Impact = Weapon Impact × Random(0.90, 1.10)

The random value is generated independently for every projectile.

### 8.10.3. Hull Damage Calculation

When a projectile penetrates the shield:

Hull Damage = Effective Impact

Remaining Hull Integrity = Current Hull Integrity - Hull Damage

If Remaining Hull Integrity is greater than zero, the spacecraft enters the Damaged state.

If Remaining Hull Integrity reaches zero or below, the spacecraft enters a destruction state.

### 8.10.4. Impact-to-Integrity Ratio

The severity of a hull hit is determined by:

Impact Ratio = Effective Impact / Current Hull Integrity

This ratio represents the relationship between the projectile's destructive force and the remaining resistance of the hull.

### 8.10.5. Consequences of a Successful Hull Hit

Damaged

Condition:

Impact Ratio is below 1.0.

Characteristics:

- The spacecraft is immobilized.
- The spacecraft is not destroyed.
- Remaining Hull Integrity is retained by the simulation.
- The spacecraft remains a valid enemy target.

Destroyed

Condition:

Impact Ratio is between 1.0 and 1.25.

Characteristics:

- The spacecraft is immediately destroyed.
- The spacecraft explodes.
- An explosion and fire visual effect is generated.
- The spacecraft is considered destroyed by the simulation.

Disassembled

Condition:

Impact Ratio is greater than 1.25 and less than or equal to 1.75.

Characteristics:

- The spacecraft begins physically falling apart.
- The spacecraft enters a disassembling state.
- Its destruction is gradual rather than immediate.
- The visual representation communicates the ongoing disassembly.
- The spacecraft eventually reaches a destroyed state.

Initial Disassembly Duration: 8 seconds.

Reactor Bloom

Condition:

Impact Ratio is greater than 1.75.

Characteristics:

- The spacecraft suffers a critical reactor-related event.
- The spacecraft enters a delayed destruction state.
- A reactor explosion occurs after a predefined period.
- The explosion applies debuffs to nearby spacecraft.
- The spacecraft cannot escape its impending destruction through normal movement.

Initial Reactor Bloom parameters:

| Parameter | Value |
| --- | --- |
| Time Until Explosion | 5 seconds |
| Explosion Radius | 300 |
| Nearby Visibility Increase | 50% |
| Visibility Debuff Duration | 15 seconds |
| Nearby Weapon Aiming Time Increase | 25% |
| Aiming Debuff Duration | 10 seconds |

The debuffs affect all spacecraft within the explosion radius, regardless of faction.

### 8.10.6. Cumulative Hull Damage

Hull Integrity must be persistent throughout the match.

Multiple successful hull hits accumulate damage against the same spacecraft.

For example:

A Firefly has 100 Hull Integrity.

- First Small Cannon hit deals 60 damage.
- Remaining Hull Integrity: 40.
- Second Small Cannon hit deals 65 damage.
- Remaining Hull Integrity: -25.

The second hit destroys the spacecraft.

The Impact Ratio for destruction-state classification must be calculated using the hull's remaining Integrity immediately before the current projectile is applied.

This means that a weapon that cannot destroy a fully intact spacecraft in one hit can still destroy a previously damaged spacecraft.

### 8.10.7. Enemy Knowledge of Damaged Targets

Enemy spacecraft must not automatically know the internal damage state of opposing spacecraft.

Damaged and disassembling spacecraft remain valid targets.

Enemy spacecraft continue targeting these ships because they cannot reliably determine that the target has already been immobilized or is in the process of disassembly.

Consequently:

- Enemy spacecraft may continue aiming at damaged targets.
- Enemy spacecraft may continue firing at damaged targets.
- Additional shots may be wasted on already immobilized spacecraft.
- Disassembling spacecraft may continue receiving incoming fire until they are destroyed.

This behavior is intentional.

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

These deviations are purely visual and do not represent an additional movement dimension.

### Direct Movement

Direct Movement is the standard movement mode. A craft accelerates towards its direct movement speed and travels in the desired direction towards its selected destination.

While moving directly, a craft can operate normally: it can target, aim, fire, receive commands, and issue commands.

The fastest craft, the Firefly, must take 5 minutes (300 seconds) to cross the full map diagonal at maximum direct movement speed.

Let D be the battlefield diagonal:

- Firefly direct movement speed: D / 300 per second.
- Mole direct movement speed: D / 600 per second.

The Mole's direct movement speed is half the Firefly's speed.

### Jump

Jump is a long-range movement mode. A craft selects a destination point, stops, and remains idle during jump preparation. When preparation finishes, it rapidly travels towards the destination.

During both preparation and jump movement:

- The craft cannot target anything.
- The craft drops any existing target and aiming activity.
- The craft cannot aim or fire.
- Incoming enemy shots against a jumping craft are always considered huge misses.

After reaching its destination, the craft resumes normal operation. A jump can be initiated again after completion without a cooldown, provided the destination is valid and within range.

### Initial Jump Statistics

Jump range is hardcoded in this version. A future version may derive it from the craft's energy statistics.

| Statistic | Firefly | Mole |
| --- | ---: | ---: |
| Maximum jump range | 0.20D | 0.40D |
| Jump preparation time | 45 seconds | 120 seconds |
| Jump movement speed | 0.5D per second | 0.5D per second |
| Jump cooldown | None | None |

Jump movement speed is the same for both craft types. The maximum jump distance is measured as a straight-line distance between the craft's current position and its selected destination.

Total jump travel time is:

Tj = Tw + d / Vj

Where:
- Tj is total jump time.
- Tw is jump preparation time.
- d is the distance to the selected destination.
- Vj is jump movement speed.

A craft cannot jump if the destination is beyond its maximum jump range.

### Choosing a Movement Type

The movement behaviour selects a destination. The movement system then determines whether Direct Movement or Jump is the faster valid way to reach it.

Direct Movement time:

Td = d / Vd

Jump is selected when the destination is within maximum jump range and jump travel time is shorter than direct movement time. Otherwise, the craft uses Direct Movement.

With the current statistics, the approximate distance at which jumping becomes faster is:

- Firefly: 0.152D (about 15.2% of the map diagonal).
- Mole: 0.201D (about 20.1% of the map diagonal).

This makes Fireflies use Direct Movement for most short and medium journeys, while Moles retain a reason to use Direct Movement but benefit from jumping for longer journeys.

The movement task is committed for the duration of the current execution phase. The craft does not continuously reconsider its destination or movement type; it evaluates movement again during its next thinking cycle.

## 9.3. Environmental Condition Types

The initial game version contains two environmental condition types:

1. Asteroid Fields.
2. Gas Clouds.

Environmental conditions are defined as logical areas using battlefield coordinates.

Each condition occupies a predefined region of the map and applies its associated effects to spacecraft operating within that region.

Environmental effects are calculated by the simulation rather than inferred from visual object collisions.

A spacecraft receives the applicable environmental modifiers based on its current coordinates.

## 9.4. Asteroid Fields

Asteroid fields are areas containing clusters of small asteroid objects.

These clusters visually indicate regions where environmental modifiers are active.

Asteroid fields can provide buffs and other tactical advantages, primarily affecting spacecraft visibility.

### Asteroid Field Characteristics

- Asteroid fields are defined by logical coordinate areas.
- Asteroid objects visually represent the affected area.
- Asteroid fields can contain multiple individual objects.
- Asteroid clusters may have different sizes and densities.
- Asteroid fields can provide visibility-related buffs.
- Asteroid fields can provide environmental cover through their visibility modifiers.
- Asteroid fields do not block projectiles.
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

Environmental effects are evaluated using spacecraft coordinates.

The simulation checks whether a spacecraft is currently located within an environmental condition area.

When a spacecraft enters or exits an affected area, the corresponding environmental modifiers must be updated.

Environmental modifiers must be applied independently of visual object positions and rendering.

The system must support multiple environmental conditions affecting the same spacecraft simultaneously.

The exact stacking rules for environmental visibility modifiers will be defined during environmental balancing.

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

# 10\. User Interface Specifications

Placeholder — To be completed later.

The exact user interface specifications have not yet been defined.

# 11\. Future Development

The following areas are intentionally left for future specification:

- Additional spacecraft hull types.
- Additional weapons.
- Additional shield types.
- Detailed spacecraft behavior configurations.
- Exact combat orders and priorities.
- AI behavior.
- Additional environmental conditions.
- Map-specific balancing.
- Economy balancing.
- Detailed visual effects.
- Demo implementation.
- Glossary implementation.
- 3D testing scene implementation.

# 12\. Initial Balancing Parameters Summary

| Parameter | Initial Value |
| --- | --- |
| Player Budget | 1,000 |
| Maximum Fleet Size | 10 |
| Firefly Equipment Slots | 2 |
| Mole Equipment Slots | 4 |
| Firefly Basic Visibility | 1,000 |
| Mole Basic Visibility | 1,700 |
| Firefly Hull Integrity | 100 |
| Mole Hull Integrity | 180 |
| Small Cannon Impact | 110 |
| Medium Cannon Impact | 240 |
| Small Shield Strength | 110 |
| Medium Shield Strength | 200 |
| Small Shield Integrity | 100 |
| Medium Shield Integrity | 180 |
| Shield Regeneration Delay | 30 seconds |
| Shield Regeneration Rate | 1 unit/second |
| Small Cannon Cooldown | 3 seconds |
| Medium Cannon Cooldown | 6 seconds |
| Small Cannon Visibility Increase | 20% |
| Medium Cannon Visibility Increase | 40% |
| Small Cannon Preferred Visibility | 2,000 |
| Medium Cannon Preferred Visibility | 3,400 |
| Firefly Direct Movement Full-Map Crossing Time | 300 seconds |
| Mole Direct Movement Full-Map Crossing Time | 600 seconds |
| Firefly Maximum Jump Range | 0.20 × map diagonal |
| Mole Maximum Jump Range | 0.40 × map diagonal |
| Firefly Jump Preparation Time | 45 seconds |
| Mole Jump Preparation Time | 120 seconds |
| Jump Movement Speed | 0.5 × map diagonal per second |
| Thinking Cycle Duration | 15 seconds |
| Command Persistence | 3 minutes |

# 13\. Outstanding Design Decisions

The following items require further definition before the initial game implementation is considered fully specified.

1. Final economy balancing to satisfy the 1,200-point fully equipped fleet targets.
2. Exact weapon maximum firing range behavior.
3. Exact gas cloud visibility modification formula.
4. Exact asteroid field visibility modifiers.
5. Environmental visibility modifier stacking.
6. Additional spacecraft configurations and orders.
7. Exact AI behavior.
8. Additional map definitions.
9. Final user interface specifications.
10. Detailed visual effects specifications.

End of document.
