#!/usr/bin/env python3
"""Browser check of the release build (step 17). Real three.js r128 and Chromium; needs Playwright for Python.

  cd <project root>; (cd /some/dir && npm install three@0.128.0)
  python3 tools/browser-check.py --three /some/dir/node_modules/three [--shots out_dir]

Serves sts/ on a local port and answers the two CDN hosts from the local copy of three (build/three.min.js and examples/js/...), so no network is needed.
Chromium runs with the software renderer (swiftshader), so frame rates are far below a real GPU: the numbers printed are for orientation only.
Checks: no page errors; menu, demo battle (desktop and phone); the error banner; a screen that fails to mount; a missing core script; lazy damage textures;
graphics lost and restored; decision popups and explanations (mouse, touch, keyboard); decision history (paused and running); a frame loop that keeps failing;
the craft console, its tooltips and the weapon group highlight (mouse, keyboard, touch); the sheet and the roster drawer on a phone, upright and sideways, and turning the screen; phone layout (no sideways scroll, tap targets, 30 fps start). Exit code 1 if a check fails."""
import argparse, functools, http.server, os, re, sys, threading, time
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('--three', required=True, help='path of node_modules/three (r128)')
ap.add_argument('--site', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sts'))
ap.add_argument('--shots', default=None, help='folder for screenshots')
args = ap.parse_args()
SITE = os.path.abspath(args.site)
if args.shots: os.makedirs(args.shots, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=SITE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]

fails, passes = [], 0
def check(name, ok, detail=''):
    global passes
    if ok: passes += 1; print('  ok   ' + name)
    else: fails.append(name); print('  FAIL ' + name + ('  [' + str(detail) + ']' if detail != '' else ''))

def route_three(ctx, block=None):
    def handler(route):
        url = route.request.url
        if block and any(b in url for b in block): return route.abort()
        if 'cdnjs.cloudflare.com' in url and 'three' in url: return route.fulfill(path=os.path.join(args.three, 'build', 'three.min.js'), content_type='application/javascript')
        m = re.search(r'three@0\.128\.0/(examples/js/.+)$', url)
        if m: return route.fulfill(path=os.path.join(args.three, m.group(1)), content_type='application/javascript')
        return route.continue_()
    ctx.route('**/*', handler)

def new_page(browser, block=None, **kw):
    ctx = browser.new_context(**kw); route_three(ctx, block)
    page = ctx.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.errs = errs
    return page

def shot(page, name):
    if args.shots: page.screenshot(path=os.path.join(args.shots, name + '.png'))

def start_demo(page, wait=2500):
    page.goto(BASE + '#/demo'); page.wait_for_selector('canvas.bf-canvas'); page.wait_for_timeout(wait)

def decision_tab(page):
    # on a small screen the open sheet starts on Vitals
    if page.is_visible('#obs-tab-vitals'): page.click('#obs-tab-decision')

def start_space_menus(page):
    # keeps the battlefield object, so that the check can find the screen position of a ship and of empty space
    page.goto(BASE + '#/menu'); page.wait_for_timeout(300)
    page.evaluate("(() => { const make = STS.view.createBattlefield; STS.view.createBattlefield = (...a) => (window.__bf = make(...a)); location.hash = '#/demo'; })()")
    page.wait_for_selector('canvas.bf-canvas'); page.wait_for_timeout(1500)
    page.click('.sim-controls button:has-text("Pause")')
    if not page.evaluate("document.querySelector('.obs').open"): page.click('.obs > summary')
    decision_tab(page)
    craft = page.eval_on_selector('select[aria-label="Inspect craft"]', 'e => e.options[1].value')
    page.select_option('select[aria-label="Inspect craft"]', craft); page.wait_for_timeout(400)
    if page.viewport_size['width'] < 600: page.click('.obs > summary'); page.wait_for_timeout(400)
    return craft

def screen_point(page, ship, radius=26):
    # a page point of the canvas, not covered by anything, where pick() gives `ship` (None: empty map); the middle of the hits.
    # A score label or sample point drawn there takes the click (the ship may have moved under it), so such points are left out
    return page.evaluate("""([id, radius]) => { const c = window.__bf.canvas, r = c.getBoundingClientRect(), hits = [];
      for (let y = 20; y < r.height - 20; y += 4) for (let x = 20; x < r.width - 20; x += 4)
        if (window.__bf.pick(x, y, radius) === id && !(window.__ov && window.__ov.hit(x, y, false, true)) && window.__bf.groundAt(x, y) && document.elementFromPoint(r.left + x, r.top + y) === c) hits.push({ x: r.left + x, y: r.top + y });
      return hits[Math.floor(hits.length / 2)] || null; }""", [ship, radius])

def start_explanations(page):
    # S46b: the demo, paused once a craft's decision has sample points; keeps the battlefield and overlay objects
    page.goto(BASE + '#/menu'); page.wait_for_timeout(300)
    page.evaluate("""(() => { const make = STS.view.createBattlefield; STS.view.createBattlefield = (...a) => (window.__bf = make(...a));
      const over = STS.ui.createOverlays; STS.ui.createOverlays = (...a) => (window.__ov = over(...a)); location.hash = '#/demo'; })()""")
    page.wait_for_selector('canvas.bf-canvas'); page.wait_for_timeout(1000)
    page.click('button[aria-label="Time scale 5 times"]'); page.wait_for_timeout(5000)
    page.click('.sim-controls button:has-text("Pause")')
    if not page.evaluate("document.querySelector('.obs').open"): page.click('.obs > summary')
    decision_tab(page)
    ids = page.eval_on_selector('select[aria-label="Inspect craft"]', 'e => [...e.options].slice(1).map(o => o.value)')
    for attempt in range(8):                  # the seed differs from run to run: run on until a latest decision has sample points
        for craft in ids:
            page.select_option('select[aria-label="Inspect craft"]', craft); page.wait_for_timeout(350)
            page.eval_on_selector('.obs-mind', 'e => e.open = true')
            if 'sample points (' in page.inner_text('.obs-mind'):
                if page.viewport_size['width'] < 600: page.click('.obs > summary'); page.wait_for_timeout(300)
                return craft
        page.click('.sim-controls button:has-text("Resume")'); page.wait_for_timeout(1500); page.click('.sim-controls button:has-text("Pause")')
    return None

def start_close(page):
    # the demo fleets moved within reach of each other, all Combat: Basic, so that targets are ranked and weapons ordered at once
    page.goto(BASE + '#/menu'); page.wait_for_timeout(300)
    page.evaluate("""(() => { const make = STS.view.createBattlefield; STS.view.createBattlefield = (...a) => (window.__bf = make(...a));
      const over = STS.ui.createOverlays; STS.ui.createOverlays = (...a) => (window.__ov = over(...a));
      const b = STS.demo.createBattle();
      b.crafts.forEach((c, i) => { c.x = b.width / 2 + (c.team ? 350 : -350); c.y = b.height / 2 + (i % 4 - 2) * 250; c.config = Object.assign({}, c.config, { role: 'frontline' }); });
      STS.state.battle = b; location.hash = '#/combat'; })()""")
    page.wait_for_selector('canvas.bf-canvas'); page.wait_for_timeout(1000)

AIMED_CARD = '.wg:has(.wg-head:has-text("\u2192"))'                # a weapon group that is after somebody

def find_aiming_craft(page):
    # leaves the battle paused with a craft chosen whose console has a group with a target; None if none turns up
    ids = page.eval_on_selector('select[aria-label="Inspect craft"]', 'e => [...e.options].slice(1).map(o => o.value)')
    page.click('button[aria-label="Time scale 5 times"]')
    for attempt in range(30):
        page.wait_for_timeout(1500); page.click('.sim-controls button:has-text("Pause")')
        for craft in ids:
            page.select_option('select[aria-label="Inspect craft"]', craft); page.wait_for_timeout(300)
            if page.locator(AIMED_CARD).count(): return craft
        page.click('.sim-controls button:has-text("Resume")')
    return None

def linked(page):
    # is the line from a weapon group to its target drawn
    page.wait_for_timeout(500)
    return page.evaluate("getComputedStyle(document.querySelector('.bf-link')).display !== 'none'")

def tab_to(page, sel):
    # focus as the keyboard gives it: one step back and forward again, so that :focus-visible holds
    page.focus(sel + ' >> nth=0'); page.keyboard.press('Shift+Tab'); page.keyboard.press('Tab'); page.wait_for_timeout(300)

def tip_state(page):
    # the open tooltip against the window and against what it describes
    return page.evaluate("""(() => { const t = document.querySelector('#sts-tip'); if (!t || t.hidden) return null;
      const r = t.getBoundingClientRect(), trigger = document.querySelector('[aria-describedby~="sts-tip"]'), a = trigger.getBoundingClientRect();
      return { inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5,
        clear: r.right <= a.left + 0.5 || r.left >= a.right - 0.5 || r.bottom <= a.top + 0.5 || r.top >= a.bottom - 0.5,
        stats: t.querySelectorAll('.tip-stats dt').length, pinned: t.classList.contains('tip-pinned') }; })()""")

def canvas_size(page): return page.evaluate('[window.__bf.canvas.clientWidth, window.__bf.canvas.clientHeight]')
def no_sideways_scroll(page): return page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')

# a page point of a clickable map object on the uncovered canvas, preferably a sample point
FIND_OBJECT = """() => { const c = window.__bf.canvas, r = c.getBoundingClientRect(); let other = null;
  for (let y = 8; y < r.height - 8; y += 3) for (let x = 8; x < r.width - 8; x += 3) {
    const k = window.__ov.hit(x, y, false, true);
    if (!k || document.elementFromPoint(r.left + x, r.top + y) !== c) continue;
    const at = { x: r.left + x, y: r.top + y, key: k }; if (/\\|P\\d+$/.test(k)) return at; other = other || at; }
  return other; }"""
# where an element lies against the picture
BOX = """(sel) => { const r = document.querySelector(sel).getBoundingClientRect(), s = document.querySelector('.bf').getBoundingClientRect();
  return { inside: r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 1 && r.bottom <= s.bottom + 1, h: r.height / s.height, x: r.left, y: r.top }; }"""

def sim_clock(page): return page.inner_text('.sim-clock')

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])

    print('Desktop 1280 x 800')
    page = new_page(browser, viewport={'width': 1280, 'height': 800})
    page.add_init_script("""window.__rayTex = 0; const g = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...r) { if (t === '2d' && this.width === 64 && this.height === 128) window.__rayTex++; return g.call(this, t, ...r); };""")
    page.goto(BASE); page.wait_for_selector('.menu-list')
    check('menu opens, version shows 1.1.0', '1.1.0' in page.inner_text('.version'))
    check('the guard is installed and quiet', page.evaluate('STS.guard.log.count()') == 0)
    page.evaluate("setTimeout(() => { throw new Error('probe error') }, 0)"); page.wait_for_selector('#sts-guard')
    check('an uncaught error shows the banner with its text', 'probe error' in page.inner_text('#sts-guard'))
    page.evaluate("setTimeout(() => { throw new Error('probe error') }, 0)"); page.wait_for_timeout(200)
    check('the same error again is counted, not stacked', page.locator('#sts-guard').count() == 1 and '(2 times)' in page.inner_text('#sts-guard'), page.inner_text('#sts-guard'))
    page.evaluate("setTimeout(() => { Promise.reject(new Error('probe rejection')) }, 0)"); page.wait_for_timeout(200)
    check('an unhandled promise rejection is reported too', 'probe rejection' in page.inner_text('#sts-guard'))
    page.click('#sts-guard >> text=Dismiss'); check('Dismiss removes the banner', page.locator('#sts-guard').count() == 0)
    page.evaluate("STS.registerScreen('boom', { mount() { throw new Error('mount probe'); } }); STS.navigate('/boom')"); page.wait_for_selector('.screen-error')
    check('a screen that fails to mount shows a way back instead of a blank page', 'could not be opened' in page.inner_text('.screen-error') and page.locator('.screen-error a[href="#/menu"]').count() == 1)
    page.click('.screen-error a'); page.wait_for_selector('.menu-list'); check('Back to menu works after it', True)
    page.evaluate("document.getElementById('sts-guard') && document.getElementById('sts-guard').remove()")

    page.errs.clear()
    start_demo(page)
    check('demo battle draws a canvas', page.locator('canvas.bf-canvas').count() == 1)
    check('the simulation clock runs', sim_clock(page) != '00:00', sim_clock(page))
    check('no ray texture before anything was hit on a hull', page.evaluate('window.__rayTex') == 0)
    check('the header has no statistics, camera panel or quality selector', not any(page.locator(s).count() for s in ['.sim-stats', '.cam-panel', 'select[aria-label="Graphics quality"]']))
    check('the header has no Advanced box and no fps selector', page.locator('text=Advanced').count() == 0 and page.locator('select[aria-label="Frame rate cap"]').count() == 0)
    page.click('button[aria-label="Time scale 5 times"]'); page.wait_for_timeout(9000)
    shot(page, 'desktop-combat')
    check('a battle at 5x for a while raised no errors', not page.errs, page.errs[:3])
    check('the first hull hit made the ray texture (once)', page.evaluate('window.__rayTex') in (0, 1), page.evaluate('window.__rayTex'))
    # graphics lost and restored
    t0 = sim_clock(page)
    page.evaluate("window.__ext = document.querySelector('canvas.bf-canvas').getContext('webgl2').getExtension('WEBGL_lose_context'); window.__ext.loseContext()")
    page.wait_for_selector('.bf-error'); t1 = sim_clock(page); page.wait_for_timeout(1500); t2 = sim_clock(page)
    check('graphics lost: a notice shows and the battle waits', 'interrupted' in page.inner_text('.bf-error') and t1 == t2, (t1, t2))
    page.evaluate('window.__ext.restoreContext()'); page.wait_for_timeout(2500)
    check('graphics restored: the notice goes and the battle goes on', page.locator('.bf-error').count() == 0 and sim_clock(page) != t2, (page.locator('.bf-error').count(), t2, sim_clock(page)))
    shot(page, 'desktop-after-restore')

    # a frame loop that keeps failing
    page.errs.clear()
    page.evaluate("(() => { THREE.Scene.prototype.updateMatrixWorld = function () { throw new Error('render probe'); }; })()"); page.wait_for_selector('.bf-error', timeout=8000)
    check('five failing frames stop the loop with a message', 'stopped because of an error' in page.inner_text('.bf-error') and 'render probe' in page.inner_text('.bf-error'), page.inner_text('.bf-error'))
    check('the error was reported once in the banner', page.locator('#sts-guard').count() == 1 and 'render probe' in page.inner_text('#sts-guard'))
    page.goto(BASE + '#/menu'); page.wait_for_selector('.menu-list'); check('the menu is reachable afterwards', True)
    page.close()

    print('Settings')
    page = new_page(browser, viewport={'width': 1280, 'height': 800})
    page.add_init_script("""addEventListener('DOMContentLoaded', () => { const make = STS.view.createBattlefield; STS.view.createBattlefield = (...a) => (window.__bf = make(...a)); });""")
    grid = lambda: page.evaluate('window.__bf.options.showGrid')
    drawn = lambda: page.evaluate('new Promise(r => { const i = window.__bf.three.renderer.info.render, a = i.frame; setTimeout(() => r(i.frame - a), 2000); })')
    page.goto(BASE); page.click('.menu-list >> text=Settings'); page.wait_for_selector('#set-debug')
    check('defaults: debug on, map grid off, 45 fps', page.is_checked('#set-debug') and not page.is_checked('#set-mapGrid') and page.input_value('#set-maxFps') == '45')
    shot(page, 'settings')
    page.click('text=Back'); page.wait_for_selector('.menu-list'); check('Back returns to the main menu', page.url.endswith('#/menu'))
    start_demo(page); check('default: the battle has no grid and no distance labels', grid() is False); shot(page, 'combat-no-grid')
    page.goto(BASE + '#/settings'); page.check('#set-mapGrid'); page.uncheck('#set-debug'); page.select_option('#set-maxFps', '30'); page.reload(); page.wait_for_selector('#set-debug')
    check('choices survive a reload', not page.is_checked('#set-debug') and page.is_checked('#set-mapGrid') and page.input_value('#set-maxFps') == '30')
    start_demo(page)
    check('grid switched on: the battle has it', grid() is True); shot(page, 'combat-grid-no-debug')
    n = drawn(); check('a 30 fps cap draws at most about 60 frames in 2 s', 0 < n <= 64, n)
    page.goto(BASE + '#/battlefield'); page.wait_for_selector('canvas.bf-canvas'); page.wait_for_timeout(500)
    check('the cap and grid hold on another scene too', grid() is True and drawn() <= 64)
    page.close()

    print('Role dropdown (debug mode)')
    page = new_page(browser, viewport={'width': 1280, 'height': 800})
    start_demo(page, 1000)
    check('no Role dropdown until a craft is chosen', not page.is_visible('#obs-role'))
    craft = page.eval_on_selector('select[aria-label="Inspect craft"]', 'e => e.options[1].value')
    page.select_option('select[aria-label="Inspect craft"]', craft)
    check('a chosen craft has a Role dropdown with every playable role', page.is_visible('#obs-role') and page.locator('#obs-role option').count() == page.evaluate('STS.fleet.readyRoles().length'), page.locator('#obs-role option').count())
    page.click('button:has-text("Pause")'); page.wait_for_timeout(300)
    old = page.input_value('#obs-role'); new = 'frontline' if old != 'frontline' else 'scout'
    page.select_option('#obs-role', new); page.wait_for_timeout(500)
    check('the choice is shown while it waits for the next thinking cycle', page.input_value('#obs-role') == new and 'next thinking cycle' in page.inner_text('#obs-role-note'), page.inner_text('.obs-role'))
    shot(page, 'role-pending')
    page.click('button[aria-label="Time scale 5 times"]'); page.click('button:has-text("Resume")')
    page.wait_for_function('document.querySelector(".obs-log").textContent.includes("changes role to")', timeout=60000)
    page.wait_for_timeout(400)
    check('the role takes over: it is in the combat log and the note goes', page.input_value('#obs-role') == new and 'next thinking cycle' not in page.inner_text('#obs-role-note'))
    shot(page, 'role-applied')
    check('the role switch raised no errors', not page.errs, page.errs[:3])
    page.click('button:has-text("Pause")'); page.wait_for_timeout(400)
    page.eval_on_selector('.obs-mind', 'e => e.open = true')              # the list is inside the Mind block
    check('debug mode: tasks and actions are listed with Cancel', page.locator('.obs-tasks li button').count() > 0, page.inner_text('.obs-tasks'))
    n = page.locator('.obs-tasks li').count()
    page.evaluate("window.__btn = document.querySelector('.obs-tasks button')"); page.wait_for_timeout(600)
    check('a Cancel button is not replaced while nothing changes', page.evaluate('window.__btn === document.querySelector(".obs-tasks button")'))
    shot(page, 'tasks')
    page.click('.obs-tasks button >> nth=0'); page.wait_for_timeout(400)
    check('Cancel removes the row it belongs to', page.evaluate('!window.__btn.isConnected'), (n, page.locator('.obs-tasks li').count()))
    check('cancelling raised no errors', not page.errs, page.errs[:3])
    page.goto(BASE + '#/settings'); page.uncheck('#set-debug'); start_demo(page, 1000)
    page.select_option('select[aria-label="Inspect craft"]', craft); page.wait_for_timeout(500)
    check('debug mode off: no Role dropdown', page.locator('#obs-role').count() == 0)
    check('debug mode off: no task list and no Cancel', page.locator('.obs-tasks').count() == 0)
    page.close()

    for phone in [False, True]:
        how = 'touch' if phone else 'mouse'
        print('Menus on empty space and on the own ship, ' + how)
        kw = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True) if phone else dict(viewport={'width': 1280, 'height': 800})
        page = new_page(browser, **kw)
        craft = start_space_menus(page)
        # the console and the roster lie over the map and may cover the craft that is to be pressed: both are put away
        if not phone: page.uncheck('.dock-head input'); page.wait_for_timeout(300)
        cdp = page.context.new_cdp_session(page) if phone else None
        def open_at(ship):
            p = screen_point(page, ship, 26 if phone or ship is None else 18)   # the radius the press itself uses
            if phone:
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [dict(p, id=1)]}); page.wait_for_timeout(900)
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            else: page.mouse.click(p['x'], p['y'], button='right')
            page.wait_for_selector('.target-menu')
        def press(sel):
            if phone: page.tap(sel)
            else: page.click(sel)
            page.wait_for_timeout(400)
        def inside(): return page.evaluate("(() => { const r = document.querySelector('.target-menu').getBoundingClientRect(), s = document.querySelector('.bf').getBoundingClientRect(); return r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 1 && r.bottom <= s.bottom + 1; })()")
        def listed(): return page.text_content('.obs-tasks')
        open_at(None)
        check(how + ': empty space opens one row, inside the screen', page.locator('.target-menu tbody tr').count() == 1 and inside(), page.inner_text('.target-menu'))
        check(how + ': Jump here is disabled, not implemented', page.locator('.tm-cell[aria-label*="Jump here"][aria-disabled="true"][aria-label*="not implemented"]').count() == 1)
        shot(page, how + '-space')
        where = page.inner_text('.target-menu thead th >> nth=0').split('\u2192')[1].strip()
        press('.tm-cell[aria-label*="Move here"]')
        check(how + ': Move here orders a move to the clicked point and closes the table', page.locator('.target-menu').count() == 0 and 'point ' + where in listed(), (where, listed()))
        open_at(None); press('.tm-cell[aria-label*="Place marker"]')
        check(how + ': Place marker lists the marker types, inside the screen', page.locator('.tm-field button').count() > 3 and inside(), page.locator('.tm-field button').count())
        shot(page, how + '-markers')
        if phone: check('touch: marker buttons are at least 44 px tall', page.evaluate("[...document.querySelectorAll('.tm-field button')].every(b => b.getBoundingClientRect().height >= 43.5)"))
        page.evaluate("window.__n = 0"); press('.tm-field button >> nth=0')
        check(how + ': a marker type places it and closes the table', page.locator('.target-menu').count() == 0)
        open_at(craft)
        check(how + ': the own ship opens its power table, inside the screen', 'power' in page.inner_text('.target-menu thead') and inside(), page.inner_text('.target-menu'))
        shot(page, how + '-power')
        press('.tm-cell[aria-label*="Switch off"][aria-disabled="false"] >> nth=0')
        check(how + ': Switch off orders a power action', page.locator('.target-menu').count() == 0 and 'Switch off' in listed(), listed())
        open_at(craft)
        # the hull row is left out: its two cells are debug commands, which stay available during a switch
        on = page.eval_on_selector_all('.tm-cell[aria-disabled="false"]', 'all => all.map(e => e.getAttribute("aria-label"))')
        check(how + ': while it switches every part cell is busy', len(on) == 2 and 'destroy now' in on[0] and 'reactor bloom' in on[1] and 'busy' in page.inner_text('.target-menu'), (on, page.inner_text('.target-menu')))
        shot(page, how + '-busy')
        check(how + ': the menus raised no errors', not page.errs, page.errs[:3])
        page.close()

    for phone in [False, True]:
        how = 'touch' if phone else 'mouse'
        print('Decision history, ' + how)
        kw = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True) if phone else dict(viewport={'width': 1280, 'height': 800})
        page = new_page(browser, **kw)
        craft = start_explanations(page)
        if phone: page.click('.obs > summary'); page.wait_for_timeout(300)      # open the inspector again
        press = lambda sel: page.tap(sel) if phone else page.click(sel)
        page.click('.sim-controls button:has-text("Resume")')
        rows = '.obs-hist button'
        page.wait_for_function('document.querySelectorAll(".obs-hist button").length > 1', timeout=90000)
        check(how + ': the countdown says when the craft thinks next', 'next think in' in page.inner_text('.obs-next') or 'thinking' in page.inner_text('.obs-next') or 'No next decision' in page.inner_text('.obs-next'), page.inner_text('.obs-next'))
        head = lambda: page.inner_text('.obs-mind .obs-card')
        tick = lambda: page.inner_text('.obs-past:not(.obs-past-map)')
        for state in ['paused', 'running']:
            if state == 'paused': page.click('.sim-controls button:has-text("Pause")')
            else:
                page.click('.sim-controls button:has-text("Resume")')
                page.click('button[aria-label="Time scale 1 times"]')
            page.wait_for_timeout(400)
            if not phone:
                page.hover(rows + ' >> nth=1'); page.wait_for_timeout(100)
                check(how + ', ' + state + ': hovering previews why it won', page.is_visible('.dec-pop') and len(page.inner_text('.dec-pop')) > 20)
                shot(page, 'history-preview-' + state)
            press(rows + ' >> nth=1'); page.wait_for_timeout(500)
            check(how + ', ' + state + ': the past decision is marked in the panel and on the map', 'HISTORICAL decision, tick' in tick() and page.is_visible('.obs-past-map') == True)
            shown = (tick(), head())
            if state == 'running':
                page.click('button[aria-label="Time scale 5 times"]')
                n = page.locator(rows + ' >> nth=0').inner_text()
                page.wait_for_function('n => document.querySelector(".obs-hist button").innerText !== n', arg=n, timeout=90000)
                page.wait_for_timeout(300)
                check(how + ': it stays put while new decisions arrive', (tick(), head()) == shown, (shown, tick(), head()))
                page.click('button[aria-label="Time scale 1 times"]')
            check(how + ', ' + state + ': no enemy labels on a historical map', not page.evaluate('''(() => { const c = window.__bf.canvas;
              for (let y = 4; y < c.clientHeight; y += 4) for (let x = 4; x < c.clientWidth; x += 4) { const k = window.__ov.hit(x, y, false, true); if (k && !/\\|P\\d+$/.test(k)) return true; } return false; })()'''))
            shot(page, 'history-' + how + '-' + state)
            press('.obs-past:not(.obs-past-map) button'); page.wait_for_timeout(400)
            check(how + ', ' + state + ': Back to live releases it', not page.is_visible('.obs-past-map') and page.locator(rows + ' >> nth=0').get_attribute('aria-pressed') == 'true')
        page.click('.sim-controls button:has-text("Pause")')
        press(rows + ' >> nth=1'); page.wait_for_timeout(300)
        other = page.eval_on_selector('select[aria-label="Inspect craft"]', 'e => [...e.options].map(o => o.value).find(v => v && v !== e.value)')
        page.select_option('select[aria-label="Inspect craft"]', other); page.wait_for_timeout(300)
        check(how + ': another craft releases it', not page.is_visible('.obs-past-map'))
        page.select_option('select[aria-label="Inspect craft"]', craft); page.wait_for_timeout(300)
        press(rows + ' >> nth=1'); page.wait_for_timeout(300)
        page.click('.sim-controls button:has-text("Restart")'); page.wait_for_timeout(500)
        check(how + ': Restart releases it', not page.is_visible('.obs-past-map'))
        check(how + ': history raised no errors', not page.errs, page.errs[:3])
        if not phone:
            page.select_option('#obs-role', 'supplyDelivery')
            page.click('.sim-controls button:has-text("Resume")')
            page.wait_for_function("document.querySelector('.obs-mind').textContent.includes('Supply: Marking')", timeout=60000)
            page.click('.sim-controls button:has-text("Pause")'); page.wait_for_timeout(300)
            page.click('.goal-head:has-text("Supply: Marking")'); page.wait_for_timeout(400)
            text = page.inner_text('.obs-mind')
            check('an expanded supply goal lists its ship clusters as rows', 'Evaluated ship clusters' in text and '[object' not in text, text[:600])
            shot(page, 'supply-goal')
            for goal in ['Supply: Marking', 'Power management']:
                if goal != 'Supply: Marking': page.click('.goal-head:has-text("%s")' % goal); page.wait_for_timeout(300)
                items = page.locator('.goal:has(.goal-head:has-text("%s")) .goal-actions > li' % goal)
                sizes = []
                for i in range(items.count()):
                    items.nth(i).locator('.actname').hover(); page.wait_for_timeout(150)
                    sizes.append(items.nth(i).evaluate("e => [e.querySelector('.crit').getBoundingClientRect().width, e.closest('.goal').getBoundingClientRect().width]"))
                check(goal + ': every candidate action shows its criteria at a readable width', sizes and all(w > 0.85 * full for w, full in sizes), sizes)
            shot(page, 'supply-action')
        page.close()

    for phone in [False, True]:
        how = 'touch' if phone else 'mouse'
        print('Decision explanations, ' + how)
        kw = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True) if phone else dict(viewport={'width': 1280, 'height': 800})
        page = new_page(browser, **kw)
        craft = start_explanations(page)
        check(how + ': a chosen craft has sample points on the map', craft is not None)
        box = lambda sel: page.evaluate(BOX, sel)
        picked = lambda: page.input_value('select[aria-label="Inspect craft"]')
        p = page.evaluate(FIND_OBJECT)
        check(how + ': a map object can be pointed at', p is not None)
        if phone:
            page.touchscreen.tap(p['x'], p['y'])
        else:
            page.mouse.move(p['x'], p['y']); page.wait_for_selector('.poi-pop', state='visible')
            check('mouse: hovering previews the factors, not frozen', page.locator('.poi-pop.ex-frozen').count() == 0 and page.locator('.poi-pop .ex-line').count() > 0)
            check('mouse: the preview has no stray null', 'null' not in page.inner_text('.poi-pop'), page.inner_text('.poi-pop'))
            page.mouse.click(p['x'], p['y'])
        page.wait_for_selector('.poi-pop.ex-frozen'); page.wait_for_timeout(300)
        b, text = box('.poi-pop'), page.inner_text('.poi-pop')
        check(how + ': the frozen popup has a close button, task and goal scores and stays inside the picture', page.locator('.poi-pop .ex-close').count() == 1 and 'Task score' in text and 'Goal score' in text and b['inside'], b)
        check(how + ': the popup leaves the craft chosen', picked() == craft)
        if phone: check('touch: the popup takes at most about half the picture', b['h'] <= 0.52, b)
        shot(page, how + '-popup')
        if phone: page.tap('.poi-pop button.ex-ask >> nth=0')
        else: page.hover('.poi-pop button.ex-ask >> nth=0')
        page.wait_for_selector('.why-pop', state='visible')
        words = page.inner_text('.why-pop') + page.inner_text('.poi-pop')
        check(how + ': a factor line explains itself, inside the picture', len(page.inner_text('.why-pop')) > 40 and box('.why-pop')['inside'], page.inner_text('.why-pop'))
        check(how + ': no stray null or undefined in the text', not re.search(r'null|undefined|NaN', words), words)
        shot(page, how + '-why')
        def curve_shown():
            for i in range(page.locator('.poi-pop button.ex-ask').count()):
                page.focus('.poi-pop button.ex-ask >> nth=%d' % i); page.wait_for_timeout(60)
                if page.locator('.why-pop svg.ex-curve').count(): return True
            return False
        check(how + ': a curve factor draws its curve', curve_shown())
        shot(page, how + '-curve')
        page.keyboard.press('Escape'); page.wait_for_timeout(200)
        check(how + ': Escape closes the explanation first', not page.is_visible('.why-pop') and page.locator('.poi-pop.ex-frozen').count() == 1)
        if phone: page.tap('.poi-pop .ex-close')
        else:
            page.click('.poi-pop .ex-close'); page.wait_for_timeout(200)
            page.mouse.click(p['x'], p['y']); page.wait_for_selector('.poi-pop.ex-frozen'); page.wait_for_timeout(200)
            before = box('.poi-pop')   # the drag must start and end on bare picture: the craft console lies over the bottom of the map
            c = page.evaluate("""() => { const el = window.__bf.canvas, r = el.getBoundingClientRect(), bare = (x, y) => document.elementFromPoint(x, y) === el;
              for (let y = r.top + 80; y < r.bottom; y += 20) for (let x = r.left + 20; x < r.right - 170; x += 40) if (bare(x, y) && bare(x + 150, y - 40)) return { x, y };
              return null; }""")
            page.mouse.move(c['x'], c['y']); page.mouse.down(button='right'); page.mouse.move(c['x'] + 150, c['y'] - 40, steps=5); page.mouse.up(button='right'); page.wait_for_timeout(500); after = box('.poi-pop')
            check('mouse: the popup follows a pan of the map', (before['x'], before['y']) != (after['x'], after['y']), (before, after))
            page.mouse.wheel(0, -500); page.wait_for_timeout(600); zoomed = box('.poi-pop')
            check('mouse: the popup follows zoom', (after['x'], after['y']) != (zoomed['x'], zoomed['y']), (after, zoomed))
            page.click('.poi-pop .ex-close')
        page.wait_for_timeout(200)
        check(how + ': the close button releases it', not page.is_visible('.poi-pop'))
        # keyboard: the ranked lists of the Mind block
        if phone and not page.evaluate("document.querySelector('.obs').open"): page.click('.obs > summary')
        page.eval_on_selector('.obs-mind', 'e => e.open = true'); page.wait_for_timeout(300)
        rows = page.locator('.obs-mind .ex-row')
        check(how + ': the Mind block lists sample points', rows.count() > 0 and 'sample points (' in page.inner_text('.obs-mind'))
        rows.first.focus(); page.keyboard.press('Enter'); page.wait_for_timeout(300)
        check(how + ': Enter opens a row to its factors and keeps the focus', page.evaluate("document.activeElement.classList.contains('ex-row') && document.activeElement.getAttribute('aria-expanded') === 'true'") and page.locator('.obs-mind .ex-open button.ex-ask').count() > 0)
        page.keyboard.press('Tab'); page.wait_for_timeout(200)
        check(how + ': a focused factor line explains itself, inside the picture', page.is_visible('.why-pop') and box('.why-pop')['inside'])
        page.evaluate("document.querySelector('.obs-mind').scrollTop += 12"); page.wait_for_timeout(300)
        check(how + ': the explanation of a focused line stays while the panel scrolls', page.is_visible('.why-pop') and box('.why-pop')['inside'])
        shot(page, how + '-list')
        page.keyboard.press('Escape')
        page.focus('.obs-mind .ex-open button.btn'); page.keyboard.press('Enter'); page.wait_for_selector('.poi-pop.ex-frozen')
        check(how + ': Show on map opens the popup by keyboard, focus on Close', page.evaluate("document.activeElement.classList.contains('ex-close')"))
        shot(page, how + '-from-list')
        page.keyboard.press('Escape'); page.wait_for_timeout(200)
        check(how + ': Escape releases it, focus goes back, the craft stays chosen', not page.is_visible('.poi-pop') and page.evaluate("document.activeElement.textContent") == 'Show on map' and picked() == craft)
        more = page.locator('.obs-mind button:has-text("Show all")')
        if more.count():
            n = rows.count(); more.first.click(); page.wait_for_timeout(200)
            check(how + ': show all lengthens the list', rows.count() > n, (n, rows.count()))
        check(how + ': the explanations raised no errors', not page.errs, page.errs[:3])
        page.close()

    print('Decision explanations, candidate targets')
    page = new_page(browser, viewport={'width': 1280, 'height': 800})
    start_close(page)
    craft = page.eval_on_selector('select[aria-label="Inspect craft"]', 'e => e.options[1].value')
    page.select_option('select[aria-label="Inspect craft"]', craft); page.eval_on_selector('.obs-mind', 'e => e.open = true')
    page.wait_for_function('document.querySelector(".obs-mind").textContent.includes("candidate targets")', timeout=90000)
    page.click('.sim-controls button:has-text("Pause")'); page.wait_for_timeout(400)
    label = page.evaluate("""() => { const c = window.__bf.canvas, r = c.getBoundingClientRect();
      for (let y = 8; y < r.height - 8; y += 3) for (let x = 8; x < r.width - 8; x += 3) { const k = window.__ov.hit(x, y, false, true);
        if (k && !/\\|P\\d+$/.test(k) && document.elementFromPoint(r.left + x, r.top + y) === c) return { x: r.left + x, y: r.top + y, key: k }; }
      return null; }""")
    check('a candidate label can be pointed at', label is not None)
    page.mouse.click(label['x'], label['y']); page.wait_for_selector('.poi-pop.ex-frozen'); page.wait_for_timeout(300)
    target = label['key'].split('|')[1]
    check('clicking it opens the popup of that target and keeps the chosen craft', ('Target ' + target) in page.inner_text('.poi-pop') and page.input_value('select[aria-label="Inspect craft"]') == craft, page.inner_text('.poi-pop'))
    shot(page, 'candidate-popup')
    page.click('.sim-controls button:has-text("Resume")'); page.click('button[aria-label="Time scale 5 times"]')
    page.wait_for_function('document.querySelector(".poi-pop").textContent.includes("an earlier decision")', timeout=90000)
    check('a frozen popup stays on its decision while the battle goes on', page.is_visible('.poi-pop.ex-frozen') and ('Target ' + target) in page.inner_text('.poi-pop'))
    page.click('.sim-controls button:has-text("Pause")'); page.click('.poi-pop .ex-close'); page.wait_for_timeout(400)
    ship = screen_point(page, target, 18)
    page.mouse.click(ship['x'], ship['y']); page.wait_for_timeout(500)
    check('a click on the target ship still chooses that craft', page.input_value('select[aria-label="Inspect craft"]') == target, (target, page.input_value('select[aria-label="Inspect craft"]')))
    check('candidates raised no errors', not page.errs, page.errs[:3])
    page.close()

    print('A core script that fails to load')
    page = new_page(browser, block=['js/ui/lobby.js'], viewport={'width': 1280, 'height': 800})
    page.goto(BASE); page.wait_for_selector('.guard-fatal')
    check('the page says what is missing and offers Reload', 'lobby.js' in page.inner_text('.guard-fatal') and page.locator('.guard-fatal button').count() == 1, page.inner_text('.guard-fatal'))
    page.close()

    print('The optional post-processing scripts blocked')
    page = new_page(browser, block=['UnrealBloomPass'], viewport={'width': 1280, 'height': 800})
    start_demo(page); check('the battle still runs without them, no banner', sim_clock(page) != '00:00' and page.locator('#sts-guard').count() == 0)
    page.close()

    print('three.js missing')
    page = new_page(browser, block=['three.min.js'], viewport={'width': 1280, 'height': 800})
    page.goto(BASE + '#/demo'); page.wait_for_selector('.bf-error')
    check('the combat screen explains it and the banner stays away', 'cannot be drawn' in page.inner_text('.bf-error') and page.locator('#sts-guard').count() == 0)
    page.errs[:] = [e for e in page.errs if 'ERR_FAILED' not in e and 'Failed to load' not in e]; before = len(page.errs)
    if not page.evaluate("document.querySelector('.obs').open"): page.click('.obs > summary')
    page.select_option('select[aria-label="Inspect craft"]', index=1); page.wait_for_timeout(400)
    check('without a picture a craft can still be inspected', page.locator('.obs-mind').is_visible() and len(page.errs) == before and page.locator('#sts-guard').count() == 0, page.errs[before:][:3])
    page.close()

    print('Phone 390 x 844, touch, 3x')
    page = new_page(browser, viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
    for route in ['#/menu', '#/match']:
        page.goto(BASE + route); page.wait_for_timeout(600)
        check(route + ': no sideways scroll', page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), page.evaluate('document.documentElement.scrollWidth'))
        small = page.evaluate("[...document.querySelectorAll('.btn, select, input[type=text], input[type=number]')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.className + ':' + Math.round(e.getBoundingClientRect().height))")
        check(route + ': every button and field is at least 44 px tall', not small, small[:4])
    shot(page, 'phone-menu')
    start_demo(page)
    page.click('.obs > summary'); decision_tab(page); page.select_option('select[aria-label="Inspect craft"]', index=1); page.wait_for_timeout(500)
    check('phone: the Role dropdown is at least 44 px tall and inside the screen', page.evaluate("(() => { const r = document.querySelector('#obs-role').getBoundingClientRect(); return r.height >= 43.5 && r.left >= 0 && r.right <= innerWidth; })()"), page.evaluate("JSON.stringify(document.querySelector('#obs-role').getBoundingClientRect())"))
    shot(page, 'phone-role')
    page.wait_for_function('document.querySelector(".obs-tasks button")', timeout=60000)
    page.eval_on_selector('.obs-mind', 'e => e.open = true')
    check('phone: Cancel is at least 44 px tall and inside the screen', page.evaluate("(() => { const r = document.querySelector('.obs-tasks button').getBoundingClientRect(); return r.height >= 43.5 && r.left >= 0 && r.right <= innerWidth; })()"))
    shot(page, 'phone-tasks')
    page.click('.obs > summary')
    check('phone: the touch screen matches (pointer: coarse)', page.evaluate("matchMedia('(pointer: coarse)').matches"))
    check('phone: the frame rate cap starts at 30', page.evaluate("STS.settings.get('maxFps')") == 30)
    check('phone: combat, no sideways scroll, page does not scroll', page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1 && document.documentElement.scrollHeight <= innerHeight + 1'), page.evaluate('[document.documentElement.scrollWidth, document.documentElement.scrollHeight]'))
    small = page.evaluate("[...document.querySelectorAll('.bf-bar .btn, .bf-bar select')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => (e.getAttribute('aria-label') || e.textContent) + ':' + Math.round(e.getBoundingClientRect().height))")
    check('phone: the battle controls are at least 44 px tall', not small, small[:6])
    page.wait_for_timeout(4000); shot(page, 'phone-combat')
    # one real touch: a tap on the canvas must not raise errors; a two finger pinch must zoom
    page.errs.clear()
    page.click('.sim-controls button:has-text("Pause")'); page.wait_for_timeout(600)
    cdp = page.context.new_cdp_session(page)
    def touch(kind, pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': pts})
    z0 = page.screenshot()
    a, b = {'x': 150, 'y': 450, 'id': 1}, {'x': 240, 'y': 450, 'id': 2}
    touch('touchStart', [a, b])
    for i in range(1, 8):
        touch('touchMove', [dict(a, x=150 - i * 8), dict(b, x=240 + i * 8)]); page.wait_for_timeout(30)
    touch('touchEnd', []); page.wait_for_timeout(300)
    z1 = page.screenshot()
    check('phone: a pinch changes the camera', z0 != z1)
    touch('touchStart', [{'x': 200, 'y': 400, 'id': 1}]); touch('touchEnd', []); page.wait_for_timeout(200)
    check('phone: touch input raised no errors', not page.errs, page.errs[:3])
    page.close()

    print('Phone, landscape 844 x 390')
    page = new_page(browser, viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True)
    start_demo(page); page.wait_for_timeout(1500); shot(page, 'phone-landscape-combat')
    h = page.evaluate("document.querySelector('.bf-bar').getBoundingClientRect().height")
    check('landscape: the header leaves most of the screen to the picture', h < 390 * 0.4, h)
    check('landscape: the inspector starts closed, so it does not cover the map', page.evaluate("!document.querySelector('.obs').open"))
    check('landscape: nothing scrolls', page.evaluate('document.documentElement.scrollHeight <= innerHeight + 1'))
    check('landscape: the fleet roster is a closed drawer', page.is_visible('.fleets > summary') and not page.is_visible('.fl-row'))
    page.close()

    print('Fleet roster 1280 x 720')
    page = new_page(browser, viewport={'width': 1280, 'height': 720})
    start_space_menus(page)
    state = """() => ({ sel: document.querySelector('select[aria-label="Inspect craft"]').value, width: window.__bf.canvas.clientWidth,
      pressed: [...document.querySelectorAll('.fl-row[aria-pressed="true"]')].map(e => e.dataset.craft).join() })"""
    ids = page.eval_on_selector('select[aria-label="Inspect craft"]', 'e => [...e.options].slice(1).map(o => o.value)')
    listed = page.eval_on_selector_all('.fl-row', 'e => e.map(x => x.dataset.craft)')
    check('roster: a row for every craft', sorted(listed) == sorted(ids), listed)
    check('roster: starts folded', not page.is_visible('.fl-row'))
    page.click('.fleets > summary'); page.wait_for_timeout(300)
    width = page.evaluate(state)['width']
    page.click('.fl-row[data-craft="%s"]' % ids[-1]); page.wait_for_timeout(400); s = page.evaluate(state)
    check('roster: a click on a row chooses the craft', s['sel'] == ids[-1] and s['pressed'] == ids[-1], s)
    page.select_option('select[aria-label="Inspect craft"]', ids[1]); page.wait_for_timeout(400); s = page.evaluate(state)
    check('roster: follows the dropdown', s['pressed'] == ids[1], s)
    page.click('.ui-fx .btn'); page.uncheck('#obs-evaluation'); page.click('.ui-fx-panel .btn'); page.wait_for_timeout(300)   # no score label over the ship
    # any craft in sight will do: where they start differs from run to run, and the console or the roster may lie over some
    other, at = next(((i, p) for i in ids if i != ids[1] for p in [screen_point(page, i, radius=4)] if p), (None, None))
    if at: page.mouse.click(at['x'], at['y']); page.wait_for_timeout(400)
    s = page.evaluate(state)
    check('roster: follows a click on the map', bool(at) and s['pressed'] == other and s['sel'] == other, s)
    page.click('.fleets > summary'); page.wait_for_timeout(300)
    check('roster: folds away without resizing the map', not page.is_visible('.fl-row') and page.evaluate(state)['width'] == width)
    shot(page, 'roster')
    check('roster: no page errors', not page.errs, page.errs)
    page.close()

    page = new_page(browser, viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    start_demo(page)
    check('phone: the fleet roster is a closed drawer', page.is_visible('.fleets > summary') and not page.is_visible('.fl-row'))
    page.close()
    print('Craft console, tooltip and group highlight, 1280 x 720')
    page = new_page(browser, viewport={'width': 1280, 'height': 720})
    start_close(page)
    check('console: folded until a craft is chosen', not page.is_visible('.dock-body'))
    size = canvas_size(page)
    craft = find_aiming_craft(page)
    check('console: a craft has a weapon group with a target', craft is not None)
    check('console: it shows vitals, weapons and build, without the small screen tabs', all(page.is_visible('.dock ' + s) for s in ['.vitals', '.weapons', '.build']) and not page.is_visible('#obs-tab-vitals'))
    check('console: it lies over the map and does not resize it', canvas_size(page) == size, (size, canvas_size(page)))
    page.uncheck('.dock-head input'); page.wait_for_timeout(300)
    check('console: Display folds it, the map keeps its size', not page.is_visible('.dock-body') and canvas_size(page) == size, canvas_size(page))
    page.check('.dock-head input'); page.wait_for_timeout(300)
    check('console: Display brings it back', page.is_visible('.build'))
    shot(page, 'console')
    for what, sel in [('part', '.build .part'), ('weapon group', AIMED_CARD)]:
        page.hover(sel + ' >> nth=0'); page.wait_for_timeout(500); t = tip_state(page)
        check('tooltip, %s: hover opens it with stats, inside the window, beside its trigger' % what, t and t['inside'] and t['clear'] and t['stats'] > 0 and not t['pinned'], t)
        page.hover('#sts-tip'); page.wait_for_timeout(500)
        check('tooltip, %s: it stays under the pointer' % what, tip_state(page) is not None)
        page.mouse.move(2, 2); page.wait_for_timeout(500)
        check('tooltip, %s: it closes when the pointer leaves' % what, tip_state(page) is None)
        page.click(sel + ' >> nth=0'); page.mouse.move(2, 2); page.wait_for_timeout(500); t = tip_state(page)
        check('tooltip, %s: a click pins it' % what, t and t['pinned'], t)
        page.keyboard.press('Escape'); page.wait_for_timeout(200)
        check('tooltip, %s: Escape closes it and the craft stays chosen' % what, tip_state(page) is None and page.input_value('select[aria-label="Inspect craft"]') == craft)
        page.evaluate('document.activeElement.blur()'); tab_to(page, sel)
        check('tooltip, %s: keyboard focus opens it' % what, tip_state(page) is not None)
        page.keyboard.press('Escape'); page.evaluate('document.activeElement.blur()'); page.wait_for_timeout(200)
    check('highlight: no line while nothing is pointed at', not linked(page))
    page.hover(AIMED_CARD + ' >> nth=0')
    check('highlight: pointing at a group draws the line and marks the card', linked(page) and page.locator('.wg.aimed').count() == 1)
    shot(page, 'highlight')
    page.mouse.move(2, 2)
    check('highlight: it goes when the pointer leaves', not linked(page) and page.locator('.wg.aimed').count() == 0)
    tab_to(page, AIMED_CARD)
    check('highlight: keyboard focus draws it', linked(page))
    page.select_option('select[aria-label="Inspect craft"]', '')
    check('highlight: it goes with the craft', not linked(page))
    page.select_option('select[aria-label="Inspect craft"]', craft); page.wait_for_timeout(400)
    tab_to(page, AIMED_CARD); page.click('.sim-controls button:has-text("Restart")')
    check('highlight: Restart clears it', not linked(page))
    check('console checks raised no errors', not page.errs, page.errs[:3])
    page.close()

    for width, height in [(390, 844), (844, 390)]:
        side = width > height
        how = 'sheet %d x %d' % (width, height)
        print('Sheet and drawer, touch, %d x %d' % (width, height))
        page = new_page(browser, viewport={'width': width, 'height': height}, device_scale_factor=2, is_mobile=True, has_touch=True)
        start_close(page)
        size = canvas_size(page)
        page.tap('.obs > summary'); page.wait_for_timeout(400)
        check(how + ': opened before a craft is chosen, it asks for one', 'Choose a craft' in page.inner_text('#obs-panel-vitals'))
        craft = find_aiming_craft(page)
        check(how + ': a craft has a weapon group with a target', craft is not None)
        tabs = page.eval_on_selector_all('.obs-tab', 'all => all.filter(b => b.offsetParent).map(b => [b.id, b.getBoundingClientRect().height])')
        check(how + ': five tabs, each at least 44 px tall', [t[0][8:] for t in tabs] == ['vitals', 'weapons', 'build', 'decision', 'log'] and all(t[1] >= 43.5 for t in tabs), tabs)
        sheet, area = [page.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; }", s) for s in ['.obs', '.combat-body']]
        if side: check(how + ': the sheet stands at the right side, about 45% wide', abs(sheet['right'] - area['right']) <= 1 and 0.4 <= sheet['w'] / area['w'] <= 0.47, (sheet, area))
        else: check(how + ': the sheet lies at the bottom, at most about 45% tall', abs(sheet['bottom'] - area['bottom']) <= 1 and sheet['h'] / area['h'] <= 0.47, (sheet, area))
        check(how + ': the sheet does not resize the map, nothing scrolls sideways', canvas_size(page) == size and no_sideways_scroll(page), (size, canvas_size(page)))
        check(how + ': the console under the map is not used', not page.is_visible('.dock'))
        for tab, sel in [('vitals', '.vitals'), ('weapons', '.weapons'), ('build', '.build')]:
            page.tap('#obs-tab-' + tab); page.wait_for_timeout(300)
            check(how + ': the %s tab shows its view alone' % tab, page.is_visible('#obs-panel-%s %s' % (tab, sel)) and page.locator('.obs-panel:visible').count() == 1 and no_sideways_scroll(page))
            shot(page, 'sheet-%d-%s' % (width, tab))
        page.tap('.build .part >> nth=0'); page.wait_for_timeout(400); t = tip_state(page)
        check(how + ': a tap pins the tooltip of a part, inside the window', t and t['pinned'] and t['inside'] and t['stats'] > 0, t)
        page.tap('.build .part >> nth=0'); page.wait_for_timeout(300)
        check(how + ': a second tap closes it', tip_state(page) is None)
        # the tooltip may lie over the tabs, so the press elsewhere is on the header
        page.tap('.build .part >> nth=0'); page.wait_for_timeout(400)
        if not side: shot(page, 'sheet-%d-tooltip' % width)
        page.tap('.sim-clock'); page.wait_for_timeout(300)
        check(how + ': a tap elsewhere closes it', tip_state(page) is None)
        page.tap('#obs-tab-weapons'); page.wait_for_timeout(300)
        page.tap(AIMED_CARD + ' .wg-head >> nth=0')
        check(how + ': a tap on a weapon group turns its highlight on', linked(page) and page.locator('.wg.aimed').count() == 1)
        shot(page, 'sheet-%d-highlight' % width)
        page.keyboard.press('Escape'); page.tap('#obs-tab-vitals')            # the pinned tooltip may lie over the tabs
        check(how + ': another tab clears the line', not linked(page))
        page.tap('.obs > summary'); page.wait_for_timeout(400)
        check(how + ': the close button shuts the sheet', not page.evaluate("document.querySelector('.obs').open"))

        check(how + ': the roster drawer starts shut', page.is_visible('.fleets > summary') and not page.is_visible('.fl-row'))
        page.tap('.fleets > summary'); page.wait_for_timeout(300)
        check(how + ': the drawer opens, rows at least 44 px tall', page.is_visible('.fl-row >> nth=0') and page.evaluate("[...document.querySelectorAll('.fl-row')].every(b => b.getBoundingClientRect().height >= 43.5)") and no_sideways_scroll(page))
        shot(page, 'drawer-%d' % width)
        other = page.eval_on_selector('select[aria-label="Inspect craft"]', 'e => [...e.options].map(o => o.value).find(v => v && v !== e.value)')
        page.tap('.fl-row[data-craft="%s"]' % other); page.wait_for_timeout(400)
        check(how + ': a row chooses its craft and shuts the drawer', page.input_value('select[aria-label="Inspect craft"]') == other and not page.is_visible('.fl-row'))
        page.tap('.fleets > summary'); page.focus('.fl-row >> nth=0'); page.keyboard.press('Escape'); page.wait_for_timeout(300)
        check(how + ': Escape shuts the drawer, focus on its button', not page.is_visible('.fl-row') and page.evaluate("document.activeElement.matches('.fleets > summary')"))

        if not side:                                          # turning the screen, or a window resized across the limit
            page.set_viewport_size({'width': 1280, 'height': 720}); page.wait_for_timeout(600)
            check('turned large: the views are back in the console', all(page.is_visible('.dock ' + s) for s in ['.vitals', '.weapons', '.build']) and not page.is_visible('#obs-tab-vitals'))
            page.set_viewport_size({'width': width, 'height': height}); page.wait_for_timeout(600); page.tap('.obs > summary'); page.wait_for_timeout(300)
            check('turned small again: the views are back in the sheet', page.is_visible('#obs-panel-vitals .vitals') and not page.is_visible('.dock'))
        check(how + ': no errors', not page.errs, page.errs[:3])
        page.close()

    print('Ship circles, labels and trail colours')
    page = new_page(browser, viewport={'width': 1280, 'height': 720})
    page.goto(BASE + '#/settings'); page.fill('#set-ringOpacity', '0.3')
    start_close(page)
    look = """() => { let rings = [], labels = 0; window.__bf.three.scene.traverse(o => {
        if (o.userData.ringOf) rings.push({ visible: o.visible, y: o.getWorldPosition(new THREE.Vector3()).y, flat: Math.abs(o.rotation.x + Math.PI / 2) < 1e-6, opacity: o.material.opacity, id: o.userData.ringOf });
        if (o.isSprite && o.userData.h === 48 && o.visible) labels++; });
      return { rings, labels, trails: rings.map(r => [r.id, window.__bf.getShip(r.id).trailColor]) }; }"""
    s = page.evaluate(look)
    check('every ship has a flat circle at the chosen opacity', s['rings'] and all(r['flat'] and abs(r['opacity'] - 0.3) < 1e-6 for r in s['rings']), s['rings'][:2])
    check('no ship labels without a chosen ship', s['labels'] == 0, s['labels'])
    page.select_option('select[aria-label="Inspect craft"]', s['rings'][0]['id']); page.wait_for_timeout(500)
    check('only the chosen ship has its label', page.evaluate(look)['labels'] == 1)
    allowed = page.evaluate("STS.data.teamColors.slice(0, 2).flatMap(c => Object.values(STS.view.fxMath.teamPalette(c)))")
    check('every ship has a trail colour of a team palette', all(t[1] in allowed for t in s['trails']), s['trails'])
    page.click('.sim-controls button:has-text("Restart")'); page.wait_for_timeout(500)
    check('Restart keeps the trail colours', page.evaluate(look)['trails'] == s['trails'])
    page.click('button[aria-label="Time scale 5 times"]'); page.wait_for_timeout(5000); shot(page, 'rings-trails')
    page.select_option('select[aria-label="Inspect craft"]', ''); page.wait_for_timeout(500)
    check('choosing none hides the label again', page.evaluate(look)['labels'] == 0)
    check('circles lie 22 units under the ships', all(abs(r['y'] - (page.evaluate('STS.data.view.hover') - 22)) < 1e-6 for r in s['rings']), [r['y'] for r in s['rings']])
    def fx(box, on):
        page.click('.ui-fx .btn'); page.set_checked(box, on); page.click('.ui-fx-panel .btn'); page.wait_for_timeout(500)
    fx('#obs-rings', False)
    check('UI effects: ship circles can be switched off', not any(r['visible'] for r in page.evaluate(look)['rings']))
    fx('#obs-rings', True)
    check('UI effects: and on again', all(r['visible'] for r in page.evaluate(look)['rings']))
    # the texts the overlay writes, recorded from its canvas
    page.evaluate("""(() => { window.__texts = []; const fill = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { if (this.canvas.classList.contains('bf-overlay')) window.__texts.push([performance.now(), String(t)]); return fill.call(this, t, ...r); }; })()""")
    said = lambda word: page.evaluate("async w => { window.__texts = []; await new Promise(r => setTimeout(r, 1300)); return window.__texts.filter(x => x[1].includes(w)).map(x => x[1]); }", word)
    page.evaluate("""(() => { const step = STS.sim.step; STS.sim.step = w => { window.__world = w; return step(w); }; })()""")
    page.click('.sim-controls button:has-text("Resume")') if page.is_visible('.sim-controls button:has-text("Resume")') else None
    page.wait_for_function('window.__world')
    first = s['rings'][0]['id']
    page.evaluate("id => { const c = window.__world.byId.get(id); c.energy = c.energyMax * 0.2; }", first)
    page.click('.sim-controls button:has-text("Pause")'); page.wait_for_timeout(1200)
    low = said('Energy ')
    check('status text: low energy shows for a craft that is not chosen', low and all(t.endswith('%') for t in low), low[:3])
    fx('#obs-status', False)
    check('UI effects: status text can be switched off', not said('Energy '))
    fx('#obs-status', True)
    page.evaluate("id => window.__bf.fx.event({ type: 'ConditionChanged', craftId: id, from: 'bloom', to: 'destroyed', cause: 'consumed', time: 0 })", first)
    page.click('.sim-controls button:has-text("Resume")'); page.wait_for_timeout(1200)
    gone = [r for r in page.evaluate(look)['rings'] if r['id'] == first]
    check('a consumed craft loses its circle', gone and not gone[0]['visible'] and page.evaluate('id => window.__bf.drawn(id).stripped', first), gone)
    # an arrow's number must not change more than once a second while the craft move
    # arrows come, go and change target at any time (a new one is numbered at once); what counts is how often most of the numbers change
    changes = page.evaluate("""async () => { const clear = CanvasRenderingContext2D.prototype.clearRect, frames = [];
      CanvasRenderingContext2D.prototype.clearRect = function (...r) { if (this.canvas.classList.contains('bf-overlay')) frames.push(window.__texts.splice(0).map(x => x[1]).filter(t => /^\\d+ u$/.test(t))); return clear.apply(this, r); };
      const t0 = performance.now(); await new Promise(r => setTimeout(r, 4000)); CanvasRenderingContext2D.prototype.clearRect = clear;
      let renewals = 0;
      for (let i = 2; i < frames.length; i++) { const left = frames[i - 1].slice(); let fresh = 0;
        for (const v of frames[i]) { const at = left.indexOf(v); if (at < 0) fresh++; else left.splice(at, 1); }
        if (fresh > frames[i].length / 2) renewals++; }
      return { renewals, frames: frames.length, seconds: (performance.now() - t0) / 1000 }; }""")
    check('arrow distances are renewed about once a second, not every tick', changes['frames'] > 8 and changes['renewals'] <= changes['seconds'] + 1, changes)
    check('no errors', not page.errs, page.errs[:3])
    page.close()

    browser.close()

print('\n%d passed, %d failed' % (passes, len(fails)))
if fails: print('Failed: ' + '; '.join(fails)); sys.exit(1)
