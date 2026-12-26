# docs/COMBAT-UI-PLAN.md is finished. No next step: wait for the owner to name the next task.

## Done
Step 1
- `sim.holdReason(c, w, def, odds)`: 'range', 'orderRange', 'chance', 'energy' or null.
- `weapon.aimTotal`: full length of the current aim; meaningful only while `state === 'aiming'`.

Step 2
- `sts/js/sim/combat-view.js`: `sim.combatView.vitals(world, c)` and `.components(world, c)`; shapes are in the file header.
- `energy.use` and `secondsToEmpty` count upkeep only, not shot energy. Owner's decision: in step 6 label the net rate
  and time to empty "without firing"; do not estimate firing drain.
- `components` also returns used and total slots per zone, for the empty outlines of step 7.

Step 3 (1385 tests, 0 failed)
- `.weaponRows(world, c)` and `.orderGroups(world, c)`, converters included; shapes are in the file header.
- For steps 8 to 10: a group has no letter (assign by position). `source` is `{ manual, tasks }`, because one box can hold
  orders from several tasks and manual ones. A group's `effectiveDistance` is null when weapon types differ; read it per member.
- For step 9: besides the plan's phases there is 'ready' (aim done, nothing holds it, not yet fired). A damaged or
  destroyed craft's devices are 'lost' (label from `vitals.hull.condition`).

Files changed by step 3: `sts/js/sim/combat-view.js`, `sts/js/tests/tests.js`, `NEXT-STEP.md`.

Step 4 (1385 tests, 0 failed)
- Layout: `.combat-body` holds `.combat-main` (map over `.dock`) and the 380 px `.obs` panel.
- Panel: craft picker, Follow and chosen marker stay above the Decision and Log tabs.
- Dock: `.dock-body` (`#dock-body`) is where steps 6 to 8 go. `syncDock()` in `combat.js` runs when the craft changes.
  It starts collapsed on phones and landscape phones (bottom sheet: step 16).
- Files changed: `sts/js/ui/combat.js`, `sts/js/ui/explain.js`, `sts/css/main.css`, `NEXT-STEP.md`.
- Not yet run: `tools/browser-check.py` and a look at the real 3D view (three.js was not available).

Step 5 (1385 tests, 0 failed)
- `sts/js/ui/tooltip.js`: `STS.ui.tooltip.attach(button, content)` returns `detach()`; `refresh(button)` redraws an open one
  (for live state); `hide()`. Text only, nothing to press inside. Call `detach()` when a trigger is thrown away for good.
- Checked in Chromium (without three.js): mouse, keyboard and emulated touch at 1280x720, 390x844, 844x390 and 320x480.
- Dock has a "Test tooltip" button in debug mode. Remove it, and `.tip-test`, in step 7.
- Files changed: `sts/js/ui/tooltip.js` (new), `sts/js/ui/combat.js`, `sts/index.html`, `sts/css/main.css`, `NEXT-STEP.md`.
- Not yet run: `tools/browser-check.py`, the real 3D view, a real touch device.

Step 6 (1385 tests, 0 failed)
- `sts/js/ui/craftConsole.js`: `STS.ui.createCraftConsole()` returns `{ el, update(world, c) }`; `.vitals` sits in `#dock-body`
  and is updated in place from `inspect()`. It replaces the panel's State, Shield, Energy and Offline lines.
- Gross generation and upkeep are no longer shown, only the net rate.
- Checked in Chromium with three.js at 1280x720, 390x844, 844x390 and 320x480: values equal the model running, paused and offline.
- For step 16: the dock body shows about 86 px on a landscape phone and 70 px at 320x480, so the vitals scroll there.
- Files changed: `sts/js/ui/craftConsole.js` (new), `sts/js/ui/combat.js`, `sts/index.html`, `sts/css/main.css`, `NEXT-STEP.md`.

Step 7 (1385 tests, 0 failed)
- `sts/js/ui/componentGrid.js`: `STS.ui.createComponentGrid()` returns `{ el, update(world, c) }`; `.build` sits in `#dock-body`
  after `.vitals`. The debug "Test tooltip" button and `.tip-test` are gone.
- Checked in Chromium with three.js at 1440x900, 1280x720, 390x844, 844x390 and 320x480: all 10 and 15 parts of two Bastions
  reached by Tab, each with its tooltip; off, switching and lost states.
- `tools/browser-check.py`: 143 passed, 4 failed, the same 4 as on the step 7 starting archive (two "while it switches every
  cell is busy", two "Escape releases it..."). "a click on the target ship still chooses that craft" failed in one of two runs.
- For step 8: the plan's hover link between a weapon tile and its row is still to do, as there are no rows yet. Tiles carry
  `data-part` (the weapon or converter id, the same as `id` in `weaponRows`). The boxes go between `.vitals` and `.build`.
- For step 16: on a landscape phone the dock body still shows little, so the build scrolls there.
- Files changed: `sts/js/ui/componentGrid.js` (new), `sts/js/ui/combat.js`, `sts/index.html`, `sts/css/main.css`, `NEXT-STEP.md`.

Step 8 (1385 tests, 0 failed)
- `sts/js/ui/weaponPanel.js`: `STS.ui.createWeaponPanel({ debug, cancel })` returns `{ el, update(world, c) }`; `.weapons` sits in
  `#dock-body` between `.vitals` and `.build`. `STS.ui.linkParts(container)` does the tile and row hover link.
- Boxes with an order are lettered by position, "No order" has no letter. Debug Cancel is on each manually ordered row.
- The panel's weapon text lines are gone, so state and hit chance are not printed anywhere until step 9.
- Vitals and build columns were narrowed so that all three fit side by side at 1280x720.
- Checked in Chromium without three.js (renderer and overlays stubbed; real screen, simulation and right-click table) at
  1440x900 and 1280x720: regrouping, merging, Cancel; layout only at 390x844 and 844x390.
- Not yet run: `tools/browser-check.py`, the real 3D view, a real touch device, a converter order in the browser.

Step 9 (1385 tests, 0 failed)
- `weaponPanel.js`: each row has a phase word, countdown, hit chance and bar from `weaponRows`. `update(world, c, alpha)` builds
  the rows; `tick(world, c, alpha)` runs every frame from `frame()` in `combat.js`. No view model change.
- Checked in Chromium without three.js (renderer and overlays stubbed): aiming bars advance on every frame at 0.5x and 5x,
  cooling bars at 5x, nothing changes when paused. Holds for chance, order distance and range, and damaged and offline, seen on screen.
- Not yet run: `tools/browser-check.py`, the real 3D view, a real touch device; in the browser: converter rows, the switching,
  off, jumping, ready and no-energy states, the cooling bar at 0.5x.
- For step 16: at 1280x720 the dock shows about two weapon rows before scrolling, and the stats line wraps.

Step 11 (1385 tests, 0 failed), done before step 10
- `overlays.highlight({ from, to } | null)`; `weaponPanel.js` takes `highlight` and has `clear()` and `dispose()`. Rows and box
  headings are now focusable.
- Checked in Chromium with three.js: hover, keyboard focus, emulated touch, deselect, Restart, dock collapse, reduced motion,
  edge marker. `tools/browser-check.py`: 143 passed, 4 failed (the same 4 as noted for step 7).
- Not yet run: a real touch device, a converter target.
- Files changed: `sts/js/ui/overlays.js`, `sts/js/ui/weaponPanel.js`, `sts/js/ui/combat.js`, `sts/css/main.css`, `NEXT-STEP.md`.

Step 12 (1388 tests, 0 failed), done before step 10
- `sts/js/ui/craftBars.js`: `STS.ui.craftBars.state(world, c)` and `.draw(...)`, called from `overlays.draw`. Setting `statusBars`
  (on; in UI effects only, not on the Settings screen). The bars do not depend on the "Overlays" box.
- With bars on, the 3D label drops shield, energy and offline. The numbers beside the bars are amounts (the old label gave energy
  in percent).
- Checked in Chromium with three.js: all camera views, hover, the toggle, 390x844; low, offline and empty states by overriding `vitals`.
- Not yet run: a real GPU or phone, frame time with 20 craft, shield-down seen on its own.
- Close craft can cover each other's bars and labels. (Obsolete: the bars are removed.)
- Files changed: `sts/js/ui/craftBars.js` (new), `sts/js/ui/overlays.js`, `sts/js/ui/combat.js`, `sts/js/core/settings.js`,
  `sts/index.html`, `sts/tests.html`, `sts/js/tests/tests.js`, `docs/documentation.md`, `NEXT-STEP.md`.

Step 13 (1388 tests, 0 failed), complete
- Owner's scope: remove the dark backing behind the arrow texts; the arrows stay as they are. No fading, no out-of-range limit.
- Marker and evaluation texts and the status bar plates are unchanged.
- `tools/browser-check.py`: 140 passed, 7 failed. Six are the same as before this change (141 passed, 6 failed). Two of those
  (popup follows pan and zoom) are because the check starts its drag on the craft console; they passed with the drag on the map.
  The seventh, "a click on the target ship still chooses that craft", also failed now and then at step 7.
- Files changed: `sts/js/ui/overlays.js`, `docs/COMBAT-UI-PLAN.md`, `docs/documentation.md`, `NEXT-STEP.md`.

Browser check fixes (only `tools/browser-check.py` changed; the game is unchanged)
- "a click on the target ship still chooses that craft": a candidate score label could lie over the ship, and clicking a label
  opens its popup. `screen_point` now leaves such points out. Reproduced 1 in 10 with the CPU throttled; after the fix 11 of 11 passed.
- "the popup follows a pan / zoom": the drag now starts and ends on the map, not on the craft console. Both pass.
- Only the sections holding these checks were run. Not fixed: the two "every cell is busy" and two "Escape releases it" failures.

Full test suite (supersedes the failures noted above): `npm test` 1388 tests, 0 failed; `tools/browser-check.py` 147 passed, 0 failed
- Game bug fixed in `sts/js/ui/explain.js`: closing a popup opened with "Show on map" now returns focus to that button.
- Outdated check updated: during a power switch every part cell is busy; the hull row's debug commands stay enabled.

Step 10, complete (owner's decision)
- No range gauge was built and no code changed. No changes to ranges for now.

Owner's fixes after step 13
- Weapon group G3: pink replaced with emerald green.
- Step 12 is deprecated: the status bars, their setting and `ui/craftBars.js` are removed; craft labels show shield, energy and offline again.
- Craft console energy rate reads "Change: ...".
- The blue Reactor Bloom ray fades out over 3 s from consumption.
- Ice asteroids disintegrate when hit, with no contact effect.

Step 14, complete (1392 tests, 0 failed; `tools/browser-check.py` 155 passed, 0 failed)
- `sts/js/ui/roster.js`: `STS.ui.createRoster(...)` returns `{ el, update(world, pickedId), tint(colourOf) }`. `.fleets` lies over
  the map's left side (not a column: the 3D canvas keeps its size). Hidden at widths up to 700 px or heights up to 520 px.
- `overlays.point(id | null)` rings a craft; the new `beside()` option keeps the ring and the group line clear of the roster.
- The check can stop in "Menus on empty space and on the own ship, touch" when the console covers the craft (random start);
  seen once in two full runs, at phone size, where the roster is hidden. Not fixed.
- Not yet run: a real GPU or touch tablet, a battle with 20 craft.
- For step 16: the drawer for phones; the roster and the craft console leave little map in a short window.
- Files changed: `sts/js/ui/roster.js` (new), `sts/js/ui/combat.js`, `sts/js/ui/overlays.js`, `sts/css/main.css`,
  `sts/index.html`, `tools/browser-check.py`, `README.md`, `HANDOFF.md`, `docs/documentation.md`, `docs/COMBAT-UI-PLAN.md`,
  `NEXT-STEP.md`.

Step 15, complete (1394 tests, 0 failed)
- Decision card: goal, task with weapon group, target; "not chosen (n)" folded and remembered until Restart. History rows are
  one line. Queues are headed `G1 · C1 Cannon` and their words no longer break. The log tab was already there (step 4).
- `STS.mind.decisionLine` now returns the parts of a decision and a short `text`; `STS.mind.groupLabel(craft, id)` is new.
- `tools/browser-check.py` as it is stops in "Menus on empty space and on the own ship, mouse": the craft console covers the
  craft (`screen_point` returns null). The starting archive stops at the same place. With a temporary copy that unchecks
  "Display" in that case: 155 passed, 0 failed. Fix in step 17.
- Files changed: `sts/js/sim/mind/describe.js`, `sts/js/ui/combat.js`, `sts/css/main.css`, `sts/js/tests/ed-tests.js`,
  `docs/documentation.md`, `docs/COMBAT-UI-PLAN.md`, `HANDOFF.md`, `NEXT-STEP.md`.

Step 16, complete (1394 tests, 0 failed; `tools/browser-check.py` 155 passed, 0 failed, run in four parts)
- Small screens (up to 700 px wide or 520 px tall): the inspector is a sheet with Vitals, Weapons, Build, Decision, Log; at the
  right side when held sideways. Roster drawer, shorter header, 44 px targets.
- Checked in Chromium with three.js at 390x844, 844x390, 320x568, 1024x768 (touch) and 1280x720: no sideways scroll, sheet 45%,
  text contrast at least 4.5:1 in the page (not the canvas), rotation, keyboard.
- The 155 includes the temporary "Display" workaround from step 15; the script as committed still stops there. Fix in step 17.
- For step 17: add checks for the sheet, drawer, tooltip and group highlight.
- At 320 px wide the header takes three rows and the sheet shows little at once.
- Not yet run: a real phone or touch tablet, a notched screen.
- Files changed: `sts/js/ui/combat.js`, `sts/js/ui/overlays.js`, `sts/js/ui/roster.js` (comment), `sts/css/main.css`,
  `tools/browser-check.py`, `docs/documentation.md`, `docs/COMBAT-UI-PLAN.md`, `HANDOFF.md`, `NEXT-STEP.md`.

Step 17, complete (1394 tests, 0 failed; `tools/browser-check.py` 222 passed, 0 failed, run in five parts)
- New checks: console, tooltip and group highlight at 1280x720; sheet, tabs, drawer and rotation at 390x844 and 844x390.
- Fixed the stop in "Menus on empty space and on the own ship": the check now puts the console and roster away first (desktop).
- No game code changed.
- Found, not fixed (also in `HANDOFF.md`, Open): on a small screen the highlight line to a target under the sheet cannot be
  seen; the pinned tooltip can cover the sheet's tabs.
- Still not run: a real GPU, phone or touch tablet, a notched screen, a battle with 20 craft in the browser.
- Files changed: `tools/browser-check.py`, `README.md`, `HANDOFF.md`, `docs/COMBAT-UI-PLAN.md`, `NEXT-STEP.md`.

Owner's changes after step 17 (1397 tests, 0 failed; `tools/browser-check.py` 230 passed, 0 failed, run in five parts)
- Fleet list starts folded; only the chosen craft has a label; flat ship circles with an opacity setting; four colours per team
  (team 2 is now green, the old amber moved to third place) and trail colours by role.
- Choices made: "Combat or Scout" was read as every non-supply role (Skirmisher and Idle too). Engine glow follows the trail colour.
  Blue's offset2 and secondary reach 100% saturation, so its offset2 is close to its main colour.
- Files changed: `sts/js/data/catalog.js`, `core/settings.js`, `ui/settings.js`, `ui/combat.js`, `ui/roster.js`,
  `view/shipLook.js`, `view/shipFx.js`, `view/battlefield.js`, `view/fxMath.js`, `tests/tests.js`, `tools/browser-check.py`,
  `README.md`, `docs/documentation.md`, `NEXT-STEP.md`.

Owner's changes: circles and status text (1398 tests, 0 failed; `tools/browser-check.py` 237 passed, 0 failed, run in five parts)
- UI effects has "Ship circles" and "Status text". Circles lie 11 units under the ships. Destroyed and consumed craft lose all
  marks. Status energy and arrow texts are renewed once a second. Fixed: the circle came back on a consumed craft.
- Choices made: "Accumulation phase" is the consumption phase; a hull-hit destruction removes the marks at once. The chosen
  ship's circle stays when circles are off. The chosen ship's label still updates live.
- Files changed: `sts/js/core/settings.js`, `data/catalog.js`, `ui/combat.js`, `ui/overlays.js`, `view/shipLook.js`,
  `view/battlefield.js`, `view/fxMath.js`, `tests/tests.js`, `tools/browser-check.py`, `docs/documentation.md`, `NEXT-STEP.md`.

## Not in this archive
`docs/reference`, `docs/balance`, `.github` and local config. Keep your full project; copy changed files back into it.

Camera readout and weapon codes (26 December 2026; 1411 tests, 0 failed; browser check 237 passed, 0 failed)
- Combat header, top right: camera X, Y, H, yaw, tilt, roll, FOV; a click copies JSON (`bf.cameraPose()`).
- Weapon tiles show `C1-S` style codes (`STS.rules.weaponCode`). `C1 Cannon` is now `C1 Small Cannon`; its id stays `c1_cannon`.
- Next, when the owner sends a copied camera line: apply it at the start of the demo battle. `rig.setPose` exists in `view/camera.js`,
  but it switches to free flight at that view's FOV (45), so the line's `view` and `fov` have to be honoured (a tactical
  line has FOV 40). The demo now starts on the whole-map view.

