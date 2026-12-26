# Combat UI: analysis, recommendations and implementation plan

Scope: the battle screen (`sts/js/ui/combat.js`, `ui/overlays.js`, `ui/explain.js`, `css/main.css`). Findings come from reading the code and running a seeded demo battle in Chromium with software rendering, at 1440×900, 1280×720 and 390×844. `npm test` passed before any change (1354 tests, 0 failed). No project file was modified.

---

## 0. Decide these first

| # | Question | Default used in this plan |
|---|---|---|
| Q1 | **What is a "weapon group"?** In the simulation every weapon is its own group (`G1`, `G2`…, DECISIONS D4), and orders are given per weapon. There is no multi-weapon group today. | **Order groups, UI only:** weapons with the same order type, target and limit are drawn together in one outline. Behaviour does not change. |
| Q2 | Where do weapons go? | A new **bottom dock**. The right panel keeps decisions and the log. |
| Q3 | Bars on the battlefield for every craft, or only the selected one? | Every craft, with a toggle. Numbers only for the selected and hovered craft. |

If Q1 should instead mean **real groups** (assigned in the loadout, ordered as one, scored by the AI as one), that changes D4, `docs/ai/AI.md`, the planners and the role data. It is a separate project and is not in this plan. The UI is built around one function, `orderGroups(craft)`, so real groups could replace it later without redrawing anything.

---

## 1. Current state

### What works
- The decision panel explains *why*: goal scores, factor lines, history, hover popups, past decisions on the map. Keep it.
- Arrows with hit chance and distance, the evaluation radius and sample points are informative.
- Keyboard focus, screen reader announcements and reduced motion are already handled.

### Problems

| # | Finding | Effect on the player | Severity |
|---|---|---|---|
| P1 | The right panel holds everything in one scroll. In the test it was **3582 px of content in an 830 px window**. | Task queue, evaluated objects and log are far below the fold. | High |
| P2 | Weapons are plain text lines: `c1 cannon: aiming at p2-c2, hit chance 39%`. Six identical lines cannot be told apart. | No progress, no countdown, no grouping, no order, no distance, no weapon stats. | High |
| P3 | A weapon that does not fire does not say why. `ready … 0% (out of range)` is the only hint; energy and order limits are silent. | "Why is it not shooting?" cannot be answered. | High |
| P4 | In the demo the AI orders `shootAtDistance 500` to C1 Cannons whose maximum range is 450. | The order alone misleads. The UI must show the **effective** fire distance, `min(order, max range)`. | High |
| P5 | Components are not shown anywhere in battle. | The build cannot be inspected. | High |
| P6 | Speed is never shown. Shield and energy are text (`Energy 82/100 (+0/s, use 0.35/s)`). | No at-a-glance state, no sense of running out. | High |
| P7 | On the battlefield, shield and energy are label text: `p1-c2  S120  E82`. | Comparing craft means reading numbers one by one. Labels overlap when craft are close. | High |
| P8 | Out-of-range arrows carry `0% (out of range)` in faint red text, many at once, across labels. | The most visible clutter is the least useful information. | Medium |
| P9 | The craft is chosen from a dropdown or by clicking a small dot. There is no overview of the fleets. | Finding the craft that is in trouble is slow. | Medium |
| P10 | The latest decision is one long sentence with every rejected option, repeated in the history row below it. | The chosen action is buried. | Medium |
| P11 | The task queue breaks words (`runn / ing`). Some text is 11 px. | Readability. | Low |
| P12 | On a phone the open inspector covers the whole map. | Cannot watch and inspect together. | Medium |

---

## 2. Design principles applied

| Principle | Source | How it is used here |
|---|---|---|
| Overview first, details on demand (progressive disclosure) | Shneiderman's information-seeking mantra | Roster → console for one craft → tooltip for one part. |
| Keep vital information out of tooltips; tooltips work on keyboard focus, stay consistent and do not cover what they describe | [NN/g tooltip guidelines](https://nngroup.com/articles/tooltip-guidelines) | Live weapon state is always printed. Tooltips hold only full static stats. |
| Hover content must be dismissible, hoverable and persistent | [WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus) | One shared tooltip component; tap pins it on touch. |
| Never colour alone; minimum target size | WCAG 1.4.1 and [2.5.8](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) | Every phase has a word and a bar pattern; tiles are at least 32 px, 44 px on touch. |
| 4.5:1 contrast for gameplay text, 3:1 for large elements, measured against the worst background | [Xbox Accessibility Guideline 102](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102) | Text over the 3D view gets a dark backing plate, except the arrow texts (step 13, owner's decision). |
| Clarity over novelty; every state must be readable | [Into the Breach developers on UI](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-) | Each non-firing weapon states one reason. |
| Put state next to the object it belongs to | Common game HUD practice (spatial UI) | Bars travel with the craft. |

---

## 3. Recommended design

### 3.1 Layout

```
┌ Combat 00:51  ⏸ 0.5 1 2 5  Restart  View ▾  UI effects ─────────────────────────┐
│ FLEETS      │                                            │ [Decision] [Log]   │
│ Alpha       │                                            │ Mind               │
│ ▸p1-c1 ▮▮▮▯ │              BATTLEFIELD                   │ chosen action      │
│  p1-c2 ▮▮▮▮ │        (bars under every craft)            │ goals, queue,      │
│ Bravo       │                                            │ history …          │
│  p2-c1 ▮▮▯▯ │                                            │ (scrolls alone)    │
├─────────────┴────────────────────────────────────────────┤                    │
│ VITALS        │ WEAPONS (order groups)      │ BUILD      │                    │
│ p1-c2 Firefly │ ┌A → p2-c2 ──┐ ┌No order ─┐ │ [▪][▪][▪]  │                    │
│ Shield Energy │ │ G1 … G4    │ │ G2  G3   │ │ [▪][▪][ ]  │                    │
│ Hull  Speed   │ └────────────┘ └──────────┘ │            │                    │
└───────────────┴─────────────────────────────┴────────────┴────────────────────┘
```

- Roster about 180 px (collapsible), right panel 380 px (now 440), dock about 240 px (collapsible, scrolls vertically inside).
- A Bastion can carry 15 one-slot weapons. Weapon rows are two compact lines and group boxes flow into columns, so 15 fit at 1440 px wide with little or no scrolling. Check this at 1280×720 in step 16.
- With nothing selected, the dock shows one line asking to pick a craft.

### 3.2 Vitals

| Stat | Display | Source |
|---|---|---|
| **Energy** (largest) | Bar, `82 / 100`, net rate labelled "Change:" (e.g. `Change: −0.35/s`; it counts upkeep, not shot energy); offline countdown when offline | `c.energy`, `energyMax`, `generation`, `sim.energyUse` |
| Shield | Bar, `120 / 120`, strength, "regen in 12 s" or "regenerating", "off" | `c.shield`, `c.lastHitTick` |
| Hull | **State ladder**: Intact → Damaged → Disabled → Bloom (countdown) → Destroyed, plus the integrity rating | `c.condition`, `c.integrity` |
| Speed | `12.4 / 16.7 u/s` with a bar; note "turning", "offline", "engines off", "jump" | `c.speed`, `c.maxSpeed` |

The game has **no hit points** (D3) and hull integrity never goes down, so a draining hull health bar would be false. Show the condition instead.

### 3.3 Weapons

**Group box** (one outline, one colour stripe and a letter):

```
┌─ A  → p2-c2 · FIRE AT DISTANCE ≤ 500 (fires ≤ 450, weapon max) ───────────┐
│ now 351 u   |····pref 200·····▲351····max 450┊order 500|                  │
│ G1 C1 Cannon   AIMING   ▓▓▓▓░░░░  6.2 s                            39 %  │
│    impact 25 · range 200/450 · aim 10 s · cool 20 s · 16 energy           │
│ G4 C1 Cannon   COOLING  ▓▓▓▓▓▓░░  4.8 s                            39 %  │
│    impact 25 · range 200/450 · aim 10 s · cool 20 s · 16 energy           │
└───────────────────────────────────────────────────────────────────────────┘
```

Order headline by type:

| Action | Headline |
|---|---|
| `shoot` | Fire when able |
| `shootAtDistance` | Fire at distance ≤ N |
| `shootAtHitChance` | Fire at hit chance ≥ N % |
| `shootTimes` | Fire N times (k/N) |
| `shootUntilHits` | Fire until N hits (k/N) |
| no action | No order |

The header also names who ordered it: the task name (for example "Attack at preferred range") or "manual". In debug mode a manual order keeps its Cancel button.

Weapon phases, one word each plus a bar:

| Phase | Bar | Countdown |
|---|---|---|
| AIMING | fills | seconds of aim left |
| COOLING | drains, striped | seconds of cooldown left |
| HOLD: out of range / beyond order distance / hit chance low / no energy | full, dashed | none |
| IDLE | empty | none |
| OFF / SWITCHING / OFFLINE / DAMAGED / JUMPING | greyed | where one exists |

Rules:
- Rows are named `G1…Gn`, matching the decision panel and the docs. Order groups use letters, so the two cannot be confused.
- A row keeps its `G` number when it moves between boxes. Do not rearrange boxes while the pointer or keyboard focus is inside the panel.
- Energy converters appear the same way (aiming → transferring).
- Countdowns are **simulated** seconds, so they freeze on pause and run faster at 5×.

**Hover, focus or tap a group:** a reticle pulses on its target, a highlighted line joins the two craft, and other arrows dim. If the target is off screen, a marker sits on the edge. With reduced motion the reticle does not pulse. Hovering one row highlights the same way.

### 3.4 Build grid

- One tile per installed part, laid out in **Exterior** and **Interior** rows from `STS.rules.placeSlots`; a part taking 2 to 5 slots is that wide. Free slots show as empty outlines.
- Tile: a short code (`CAN`, `MED`, `LRG`, `SHD`, `RCT`, `BAT`, `CNV`) plus tier `1`/`2`. Icons can replace the codes later.
- State overlay: off, switching, or lost because the craft is damaged.
- Tooltip: every stat of that part from `STS.data.equipment` (so Game Balance edits show), plus its live state and slot kind.
- Hovering a weapon tile highlights its weapon row, and the reverse.

### 3.5 Battlefield

The status bar points below are **deprecated**: the bars were removed by the owner's decision. The arrow text point still applies.

- Under each craft, about 44 px wide: **energy bar, 5 px** (yellow-green), and **shield bar, 3 px** (white, segmented). Neither uses the team blue or amber.
- Energy below 30 % changes pattern as well as colour. Offline shows a striped bar with its countdown.
- No shield means no shield bar. Destroyed craft have no bars.
- Remove `S120 E82` from the 3D label when bars are on; keep the id and condition.
- Arrow texts have no dark backing (step 13, owner's decision). The arrows are not faded by the selection.

### 3.6 Decision panel (small changes only)

- Show the chosen action as three short lines (goal, task and weapon, target) with "not chosen (6)" collapsed.
- History rows become one line each.
- Fix the word breaking in the queue table.
- Label queues `G1 · C1 Cannon` in place of `weapon group G1`.
- Move the combat log to its own tab.

---

## 4. Implementation plan

17 steps, each sized for about 4 minutes of Claude's work. Each leaves the game runnable and ends with `npm test`.

**Rules for all steps** (from `HANDOFF.md`):
- `js/sim` stays pure.
- New scripts go in `sts/index.html`; sim files also in `tools/load.js` and, if tests need them, in `tests.html` and the guard in `tests.js`.
- Update DOM rows in place, keyed by id. The current `info.replaceChildren` every 200 ms would close tooltips and drop focus.
- Keep the hooks `tools/browser-check.py` uses (`.obs`, `.obs summary`, `.obs-mind`, `.obs-tasks`, `select[aria-label="Inspect craft"]`) or update the script in the same step.

### Phase A: data for the UI

**Step 1. Explain holds and aim progress**
- Files: `sim/weapons.js`, `sim/world.js`, `sim/damage.js`, tests.
- Add `sim.holdReason(c, w, def, odds)` returning `range`, `orderRange`, `chance`, `energy` or `null`; `holdsFire` uses it.
- Store `w.aimTotal` when an aim starts. A nearby explosion that stretches `aimRemaining` adds the same amount to `aimTotal`.
- Done: tests for each reason and for the stretched aim.

**Step 2. View model: vitals and build**
- File: new `sim/combat-view.js`.
- `vitals(world, c)` and `components(world, c)` (part, slot kind, width, state).
- Done: tests for offline, no shield, a switched-off part and a loadout-file hull (`c.hullDef`).

**Step 3. View model: weapons and order groups**
- File: `sim/combat-view.js`.
- `weaponRows(world, c)` (phase, fraction, seconds, chance, distance, reason) and `orderGroups(world, c)` (key, target, order type, limit, effective distance, source, members). Include converters.
- Done: tests for same order merging, different limits splitting, and weapons with no order.

### Phase B: layout and craft console

**Step 4. New layout shell**
- Files: `combat.js`, `main.css`.
- Add the empty dock and a collapse button; split the right panel into Decision and Log tabs; narrow it to 380 px.
- Done: the old content works and the map resizes with the dock.

**Step 5. Shared tooltip**
- File: new `ui/tooltip.js`.
- Opens on hover and focus, pins on tap, closes on Escape, stays while the pointer is over it, stays inside the window.
- Done: a test button works with mouse, keyboard and touch.

**Step 6. Vitals block**
- Files: new `ui/craftConsole.js`, CSS.
- Energy, shield, hull ladder and speed as in 3.2. Remove the replaced text lines.
- Done: values match the model while running, paused and offline.

**Step 7. Build grid**
- Files: new `ui/componentGrid.js`, CSS.
- Tiles, slot rows, state overlays, tooltips.
- Done: every part of a Bastion can be reached by Tab and inspected.

**Step 8. Weapon group boxes**
- Files: new `ui/weaponPanel.js`, CSS.
- Boxes, headlines, rows with names and static stats, keyed updates, debug Cancel. Remove the old weapon text lines.
- Done: orders given from the right-click menu regroup the rows correctly.

**Step 9. Weapon phases and countdowns**
- Files: `ui/weaponPanel.js`, CSS.
- Phase words, bars, countdowns, hit chance, hold reasons. Update bars every frame using `clock.alpha()` and text only when it changes.
- Done: bars are smooth at 0.5× and 5× and still when paused.

**Step 10. Range gauge** (marked complete by the owner; no gauge built, no range changes for now)
- Files: `ui/weaponPanel.js`, CSS.
- Ruler with preferred, maximum, order and current distance, plus a text equivalent. With mixed weapon types, draw one marker per type.
- Done: the 500-versus-450 case reads clearly.

### Phase C: battlefield

**Step 11. Target highlight**
- Files: `ui/overlays.js`, `ui/weaponPanel.js`.
- `overlays.highlight({ from, to })` with reticle, line, dimming and off-screen marker.
- Done: works by hover, focus and tap; clears on leave, craft change and Restart.

**Step 12. Energy and shield bars** (**deprecated**: implemented, then removed by the owner; do not rebuild)
- Files: new `ui/craftBars.js` drawing on the overlay canvas, `combat.js`.
- Bars as in 3.5, a "Status bars" box in **UI effects**, shortened 3D labels.
- Done: bars follow craft in every camera view.

**Step 13. Arrow declutter** (complete; scope changed by the owner)
- File: `ui/overlays.js`.
- Only change: no dark backing behind the arrow texts. The arrows themselves stay as they were.
- Dropped: fading unrelated arrows, limiting the out-of-range text, adding backing plates.

### Phase D: overview, decisions, polish

**Step 14. Fleet roster** (complete)
- Files: new `ui/roster.js`, CSS.
- Both fleets with id, hull, mini energy and shield bars and condition; click selects, hover highlights on the map. Keep the dropdown for phones and screen readers.
- Done: selection stays in step between map, roster and dropdown.
- As built: the roster lies over the left side of the map above the craft console, so folding it does not resize the map.
  Phones hide it; step 16 may add the drawer.

**Step 15. Decision panel tidy** (complete)
- Files: `combat.js`, `sim/mind/describe.js` if the data needs splitting, CSS.
- The changes in 3.6.
- Done: history, pinned popups and "Back to live" still work.
- As built: the log already had its own tab (step 4). A history row that does not fit is cut off with an ellipsis; clicking it shows the whole decision.

**Step 16. Small screens and accessibility** (complete)
- Files: `main.css`, `combat.js`.
- Phone: the dock becomes a bottom sheet of at most 45 % height with tabs Vitals, Weapons, Build, Decision; roster in a drawer. Check 1280×720, 390×844, landscape, contrast, 44 px targets and reduced motion.
- Done: no sideways scrolling, and the map stays visible while inspecting.
- As built: the inspector is the sheet; the console's views move into it as tabs, and Log stays as a fifth tab. A phone held sideways has the sheet at the right side (45% of the width), as 45% of its height left too little to read.

**Step 17. Verify and hand over** (complete)
- Files: `tools/browser-check.py`, `README.md`, `HANDOFF.md`.
- Add checks for the tooltip, group highlight and dock at both sizes; run everything; package the project and list changed files.
- Done: `npm test` and the browser check pass.
- As built: the checks cover the console, tooltip and highlight at 1280×720, and the sheet and drawer at 390×844 and 844×390. They check that the highlight is switched on, not that its line can be seen: on a small screen a target under the sheet is hidden (`HANDOFF.md`, Open).

---

## 5. How to tell it worked

Ask someone who has not seen the screen to answer these while the battle runs:

1. What is this craft carrying?
2. Which weapons fire together, at what, and under which condition?
3. Why is this weapon not firing?
4. Which craft is about to run out of energy?
5. What did this craft just decide?

Each should take a few seconds, with no scrolling for 2 to 4. Real GPU and phone frame times have not been measured.
