# Handoff: Space Tactical Simulator 1.1.0

The game is built; the combat screen plan (`docs/COMBAT-UI-PLAN.md`) is finished (step 17; notes in `NEXT-STEP.md`). AI role tooling is open (`docs/ai/HANDOFF-ROLES.md`). **Wait for the owner to name the next task.**

## Read
- `docs/ai/AI.md`: **the dedicated document for craft behaviour (the AI).** Highest authority on behaviour. Read it before any work on roles or behaviour; for a new role also `docs/ai/NEW-ROLE.md`. Current AI work: `docs/ai/HANDOFF-ROLES.md`.
- `docs/documentation.md`: the game design spec, for everything except behaviour. Where code and spec differ, report it.
- `docs/ed/DECISIONS.md`: owner rules, known quirks (B) and open questions (C).
- `docs/TESTING.md`: test rules agreed with the owner.
- `docs/ed/ACTIONS.md`, `ROLE-BUILDER.md`, `BALANCE-NOTES.md`, `ENERGY-BUDGET.md`, `COMBAT-ADVANCED.md` (on hold): as needed.

## Check your work
    npm test
    node tools/balance.js random --matches 20
    python3 tools/browser-check.py --three <node_modules/three>    # npm install three@0.128.0

## Code
- One global namespace `STS`. Every file starts with `const STS = root.STS = root.STS || {}` (inside an IIFE) and adds to it. Scripts load in order from `sts/index.html`; **new files must be added there, and to `tests.html` if tests need them, and to the Node guard at the top of `js/tests/tests.js`**. The load order is in `sts/index.html`. When editing it, never drop the `main.js` tag.
- Folders: `js/core` (namespace, router), `js/data` (frozen data), `js/sim` (pure simulation, no DOM, no three.js), `js/view` (three.js and view data), `js/ui` (screens), `js/tests`.
- Simulation functions are pure and take rolls as arguments (reproducible). **No `Math.random`, no `Date`, no DOM in `js/sim`** (a test stubs both to throw during a run). All randomness comes from `world.random()`. Data changes go in `js/data/catalog.js` or `js/data/maps.js`, never inside rules.
- Screens: `STS.registerScreen(name, { title, className, mount(el, params), unmount?() })`. Hash routes: `#/menu`, `#/match`, `#/lobby`, `#/deploy`, `#/combat`, `#/battlefield[/<mapId>]`, `#/coming/<key>`. Build DOM with `STS.ui.h(tag, attrs, ...children)`; innerHTML only for static trusted markup. Use `STS.navigate('/path')`.
- Styles live in `css/main.css` (variables `--bg --panel --line --line-hi --ink --dim --hot --blue`; buttons `.btn`, `.btn-primary`, `.btn-link`, `.btn-sm`; `.sr-only`). Keep the dark, amber look. Keyboard focus must stay visible; respect `prefers-reduced-motion`; responsive down to phones. Buttons that cannot act use `aria-disabled` plus a visible reason (see `act()` in `js/ui/lobby.js` and `js/ui/deploy.js`).
- `sts/js/data/decisions.js` is edited by hand.
- New tunable data must stay inside the Game Balance sections or be added to `SECTIONS` (`data/balance.js`).
- A new script goes in `sts/index.html`, in `tools/load.js` if the simulation needs it, and in `tests.html` if tests need it.
- A new animation loop uses `STS.createFrameGate()` with `STS.settings.get('maxFps')`; a new debug panel checks `get('debug')`.

The simulation:
- One tick: expire markers and old shots; per craft energy, converters, power switches, actions, task deadlines and cancel rules, then movement; then shields, projectiles, bloom and weapons; then role changes and thinking. With `createWorld(..., { autonomy: false })` craft do not think.
- Never let the order of drawing random numbers depend on object insertion order: use arrays in craft order.
- Add every new event name to `sim.events` in `world.js` (unknown names throw) and, if worth logging, to `sim.logLine` in `observe.js`.
- Code in `js/sim/mind/` has no numeric literals other than 0, 1 and -1 (end a mathematical constant's line with `// math`).

Things that are easy to get wrong:
- A scenario brings its own map (`battle.map`, `world.map`) and custom hulls (`hullDef` on the craft). Neither is in `STS.data`. For a craft in the world, read `c.hullDef`, never `STS.data.hulls[c.hull]`.
- The file reader rebuilds `config` as `{ role }`. A new config key, such as `roleConst`, is lost on load until the loadout and scenario readers keep it.
- The two buttons named "Load ship JSON" take different files: on the Ship loadout tab a `ship` file (model only), on the Scenario tab a `loadout` file.
- Damage rays (orange and bloom blue) and the thrown pieces of a blast are scaled by the effect K (`view.kappa.power`, `ref`, `min`, `max`) every frame. A ray's size at K = 1 is `view.destruction.damageRay`, the same on every hull; a thrown piece's follows its blast.
- `explosionScaling` has no upper limit: `RANGES` max is only the slider end for keys in `OPEN_MAX` (`data/balance.js`).
- The page scale is frozen (`js/core/app.js`): Ctrl / Cmd + wheel or + - 0, and pinch zoom, never reach a screen.
- On small screens (`ui/combat.js`, `layout()`) the console's three views are moved into the inspector, which is the sheet; the media queries there are the only definition of "small", and CSS uses the classes `is-phone` and `is-side`.
- The craft console lies over the bottom of the map. Do not let it resize the 3D canvas: that changes the camera's zoom.
- Weapon groups can hold several weapons (`weaponGroups` on a scenario ship, D4); use `group.devices`, not one weapon per group.
- Group colours are the `[data-stripe]` rules in `main.css`, chosen with `STS.ui.groupStripe(number)`.
- Launch Demo plays `js/data/demo-scenario.js`.
- Weapon panel: one card per weapon or converter, in group order; stats in its tooltip; pointing at a card draws a red line to its target.

## Visual reference
`docs/reference/scaling_arena_v12.html` governs looks only. Read its first 92 lines (a file map), then only the range you need. Never edit it.
**Authority:** it beats the spec on visuals only. It has **no authority over simulation**: do not copy its weapon stats, hit rolls, speeds, ranges or timings (it lets damaged ships keep moving and hides a blooming hull at 12 s; our rules do neither).

## Open
Questions for the owner are in `DECISIONS.md` section C. Also:
- Small screens: a highlighted target under the sheet cannot be seen (the line lies behind the sheet, which is above it),
  and the pinned tooltip of a tapped weapon card or part can cover the sheet's tabs and part of the map.
- Placed objects and the damage and push of timed effects have no rules in a battle.
- Frame times on a real GPU or phone are unmeasured. There is no license file.
- The role library is lost on reload.
- The ally cluster breakdown behind the supply need factor is recorded in the trace but not shown.
- A weapon that keeps its target does not aim again after a shot (spec 8.2). It still does after an attack task's deadline: the ending
  task releases the weapon, even if the same target is then chosen again. Balance figures in `BALANCE-NOTES.md` predate this fix.

## How to deliver
The complete project as one archive with the same layout, the list of changed files, how to test, a test run and browser check, updated docs. Then stop.
