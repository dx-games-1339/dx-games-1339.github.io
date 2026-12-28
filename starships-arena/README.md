# ALL FILES OUTDATED, only the STS is up-to-date. This is a running version, source codes are here: https://github.com/dx-games-1339/starships-arena 

# Space Tactical Simulator

A tactical space combat game that runs in the browser. Build a fleet within a points budget, give each craft a role, deploy the fleet on a map, then watch the two sides fight on their own. Plain HTML, CSS and JavaScript: no build step, no install. The 3D view uses [three.js](https://threejs.org/) r128, loaded from a CDN.

## Play

- **Online:** once GitHub Pages is set up (see below) the game is at `https://<your-user>.github.io/<repository>/`.
- **Locally:** open `sts/index.html` in a browser (it works from `file://`), or serve the folder: `npm run serve` and open <http://localhost:8080>.
- The first screen is the menu. **Launch Demo** starts a ready-made battle at once. **Play scenario** loads a scenario file and fights it. **Launch Match** takes you through match setup, building each fleet, deploying it, and the battle (under construction: enable **Options under construction** in Settings). **Game Balance** edits the numbers the game runs on (pick a category and an item, change its values, Apply), and downloads, uploads or resets them. **Constructor** builds ships from blocks, asteroid objects, ship loadouts, and maps and scenarios, and saves or reopens them as JSON files. A scenario places ships on a map (both are edited on the Scenario tab; Ctrl/Cmd+C and Ctrl/Cmd+V duplicate the selected ship). A ship's **Weapon groups** list in Scenario settings puts weapons in the same group (pick a group in the dropdown, or **New group**): they share one target and order, and carry the group's colour in the editor and in battle. **Play scenario** fights it, from the Scenario tab or from the menu. Matches cannot load Constructor files yet, and the Projectiles and Other tabs are not available. Unsaved work stays on its tab until the page is reloaded.

A browser with WebGL is needed for the 3D view (any current Chrome, Edge, Firefox or Safari; phones and tablets included). Without WebGL, or if three.js cannot be loaded, the screens that need it say so, and fleet building and placement still work with their fields and buttons.

### Controls

| | Mouse and keyboard | Touch |
|---|---|---|
| Look around | drag; Shift-drag or right-drag slides the map | drag |
| Zoom | mouse wheel, `+` / `-`, `0` fits the whole map | pinch |
| Fly (free camera) | `W A S D` (slide), `Q E` | |
| Select a craft | click it, its row in the **Fleets** list (folded at first), or the inspector list | tap it, or the inspector list |
| Deployment | drag a craft; with one selected the arrow keys move it (Shift: five times as far) | drag a craft; drag empty space to pan |
| Decisions | with a craft chosen: point at a sample point or candidate score to preview its factors, click to keep it open, `Esc` closes; open **Mind** in the inspector for the ranked lists (`Tab`, `Enter`); point at or focus a factor line to see why | tap a point or score to open it; tap a factor line to see why |
| Battle | Pause, time scale 0.5x to 5x, Restart, camera views, **Overlays** (markers, converter beams, offline rings; with a craft chosen: its team's markers, evaluation radius and move line), inspector and combat log; with a craft chosen, **Mind** shows when it decides next and its last decisions (hover one to see why it won, click to pin that and see it again, **Back to live** to return) | same; tap a past decision to see it |

**Settings** (main menu) holds these options, remembered in the browser: **Debug** (on by default), **Max FPS** (30, 45, 60 or no cap) **Idle engine trail fade** (5x faster by default) **Display map grid** (off by default: the grid and distance labels of the map) and **Ship circle opacity** (the flat circle around each ship). In debug mode, choosing a craft in a battle's **Inspector** also shows a **Role** dropdown: the new role takes over at that craft's next thinking cycle. Restart goes back to the roles the craft started with. It also lists the craft's **tasks and actions**, with a **Cancel** button on each task and each manual action; a craft that still thinks may place a new task at its next cycle.

## Performance

Animated views draw at most the **Max FPS** set in Settings: until you pick one, 45 frames a second (30 on a touch screen, to spare battery). If the average frame time stays well above that for about two seconds, the **quality governor** (`sts/js/view/perf.js`, numbers in `view.perf` of `js/data/catalog.js`) lowers the quality by one level: lower drawing resolution, fewer particles, lens distortion off from "low". It never raises the quality by itself. Damage textures are built when first needed, and the particle pools, projectile slots, wreckage and blast counts are fixed at start, so a long battle does not grow in memory.

## When something goes wrong

- An uncaught error, a rejected promise or a screen that fails to open shows a banner or an error screen with **Back to menu** and **Reload**; nothing fails silently (`STS.guard.log.entries()` in the browser console lists them).
- If the browser takes the graphics away (a GPU reset, a phone switching apps), the battle pauses with a notice and continues when the graphics return.
- If drawing itself keeps failing, the battle stops with the error text instead of spinning.
- If a game script cannot be loaded, the page says which one.

## Energy

Craft need energy to fire, to keep shields up and, for the larger hulls, to move. Capacity comes from the hull, batteries and reactors; only reactors make more. A craft that cannot pay its upkeep goes offline for 30 seconds. An **Energy Converter** passes energy to an ally.

## Craft behaviour

Each craft acts on its own, according to the role you give it. It weighs what is going on around it and picks what to do, so different roles make a fleet behave differently. The roles are Scout, Combat: Basic, Skirmisher, Combat: Detachment, Combat: Screening, Supply: Generator and Supply: Delivery (the supply roles need an Energy Converter). There is also **Idle**, for ships you command in debug mode; **Combat: Advanced** is unfinished and cannot be chosen.

The behaviour system is described in [`docs/ai/AI.md`](docs/ai/AI.md).

## Project layout

```
sts/        the game (this folder is what GitHub Pages serves)
  index.html, tests.html, css/, favicon.svg
  js/core   namespace, router, error guard        js/data  frozen game data (hulls, weapons, maps, balance)
  js/sim    the simulation: pure, seeded, no DOM  js/view  three.js drawing and effects
  js/ui     the screens                           js/tests the test suite
tools/      test.js (npm test), balance.js (headless battles), role-lab.js (role situations), load.js, browser-check.py
docs/       documentation.md (the game design spec), TESTING.md, balance/, reference/ (visual reference)
docs/ai/    AI.md (craft behaviour), NEW-ROLE.md, ROLE-LAB.md, HANDOFF-ROLES.md, roles/ (role cards)
sts/roles/  role files (.json)
docs/ed/    owner decisions and notes on actions, roles, energy and balance
HANDOFF.md  notes for whoever continues the work
```

The simulation never touches the DOM, three.js, `Math.random` or the clock; every roll comes from the seeded world, so a battle with the same seed always plays out the same way. The drawing only reads the world and its events.

## Tests and tools

- `npm test` runs the test suite in Node (under a minute). The same file runs in the browser at `sts/tests.html`.
- `node tools/balance.js --help` simulates many battles without drawing (AI against AI, fleet against fleet, price checks) and can apply a Game Balance file.
- `npm run role-lab` scores the hand-described situations in `tools/situations/` and checks what is expected of them (`docs/ai/ROLE-LAB.md`).
- `python3 tools/browser-check.py --three <path to node_modules/three>` drives real Chromium through the menu, a battle, the craft console with its tooltips and target highlight, the error paths, lost graphics, and a phone-sized touch screen held upright and sideways. A full run takes several minutes with software rendering. It needs Playwright for Python and `npm install three@0.128.0` somewhere; it answers the CDN requests from that local copy.

## Publish on GitHub Pages

1. Push the repository to GitHub (the branch must be `main`, or edit `.github/workflows/pages.yml`).
2. In the repository: **Settings > Pages > Build and deployment > Source: GitHub Actions**.
3. Push to `main`. The workflow in `.github/workflows/pages.yml` runs `npm test` and, if it passes, publishes the `sts/` folder. The address appears in the workflow run and under Settings > Pages.

All paths in the game are relative, so it works from a project address (`/<repository>/`) as well as from a custom domain. `sts/.nojekyll` is there so Pages serves the files as they are. The three.js files come from `cdnjs.cloudflare.com` and `cdn.jsdelivr.net`; to run without internet, copy `three.min.js` and the post-processing scripts (`examples/js/...` of the `three@0.128.0` package) into `sts/` and change the script tags in `sts/index.html`.

## Known limits

- Most computer against computer matches reach the 25-minute mark without a winner (19 of 20 in the last check); see `docs/ed/BALANCE-NOTES.md`.
- The headless runner counts 25 minutes as a draw. The game screen has no time limit.
- Frame times on a real GPU or phone have not been measured.
- The Glossary and 3D Testing Scene menu entries are placeholders.

## License

No license file is included. Add one before making the repository public.
