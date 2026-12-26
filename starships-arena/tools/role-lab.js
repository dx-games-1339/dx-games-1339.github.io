#!/usr/bin/env node
/* role-lab: score hand-described situations and check expectations. Format: docs/ai/ROLE-LAB.md.
     node tools/role-lab.js [files...] [--runs N] [--seed N] [--lines]
   No files: every tools/situations/*.situation.json.
   By default impulsiveness is 0 and the seed fixed, so scores are exact and only these decide the exit code.
   --runs N   also run N seeds with the role's own impulsiveness and report how often things happen
   --seed N   the first seed (1)
   --lines    print the factor lines behind every goal and task score
   Exit code: 0 all expectations met, 1 one or more not met, 2 a file or option cannot be used. */
'use strict';
const fs = require('fs');
const path = require('path');
const { load } = require('./load.js');
const STS = load(), mind = STS.mind, sim = STS.sim;

const ROOT = path.join(__dirname, '..');
const DIR = path.join(__dirname, 'situations');
const START_TICK = 36000;                                  // an hour in, so that "seconds ago" has room

class Bad extends Error {}
const bad = m => { throw new Bad(m); };
const isObject = o => !!o && typeof o === 'object' && !Array.isArray(o);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** Unknown fields are refused, so that a typing mistake cannot pass silently. */
function fields(o, at, allowed, required = []) {
  if (!isObject(o)) bad(at + ': must be an object');
  for (const k of Object.keys(o)) if (!allowed.includes(k)) bad(at + ': unknown field "' + k + '"');
  for (const k of required) if (!has(o, k)) bad(at + ': no "' + k + '"');
}
const list = (v, at) => (v === undefined ? [] : Array.isArray(v) ? v : bad(at + ': must be a list'));
const number = (v, at, min = -Infinity, max = Infinity) =>
  (Number.isFinite(v) && v >= min && v <= max ? v : bad(at + ': must be a number' + (min > -Infinity ? ' from ' + min : '') + (max < Infinity ? ' to ' + max : '')));
const pair = (v, at) => (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) ? v : bad(at + ': must be [x, y]'));

const SHIP = ['hull', 'equipment', 'energy', 'shield'];
const CRAFT = SHIP.concat('stats', 'recharging', 'const', 'at', 'lastMarkAgo');

function merge(base = {}, over = {}) {
  const out = Object.assign({}, base, over);
  for (const k of ['stats', 'const']) if (base[k] || over[k]) out[k] = Object.assign({}, base[k], over[k]);
  return out;
}

/** The situations of a file with defaults and variants applied: one case each. */
function casesOf(doc) {
  fields(doc, 'file', ['format', 'version', 'role', 'roleFile', 'defaults', 'situations'], ['format', 'version', 'role', 'situations']);
  if (doc.format !== 'sts-role-situations' || doc.version !== 1) bad('file: not an sts-role-situations file of version 1');
  const defaults = doc.defaults || {};
  fields(defaults, 'defaults', ['map', 'craft']);
  fields(defaults.craft || {}, 'defaults.craft', CRAFT);
  const out = [];
  list(doc.situations, 'situations').forEach((s, i) => {
    fields(s, 'situation ' + (i + 1), ['name', 'map', 'craft', 'ships', 'markers', 'shots', 'tasks', 'lastContact', 'expect', 'variants'], ['name']);
    const at = '"' + s.name + '"';
    fields(s.craft || {}, at + ' craft', CRAFT);
    const base = Object.assign({}, s, { map: s.map || defaults.map, craft: merge(defaults.craft, s.craft), ships: list(s.ships, at + ' ships'), expect: list(s.expect, at + ' expect') });
    out.push(base);
    list(s.variants, at + ' variants').forEach(v => {
      fields(v, at + ' variant', ['name', 'craft', 'without', 'expect'], ['name']);
      fields(v.craft || {}, at + ' variant craft', CRAFT);
      const without = list(v.without, at + ' without');
      for (const id of without) if (!base.ships.some(x => x.id === id)) bad(at + ' without: no ship "' + id + '"');
      out.push(Object.assign({}, base, { name: s.name + ' / ' + v.name, craft: merge(base.craft, v.craft),
        ships: base.ships.filter(x => !without.includes(x.id)), expect: v.expect === undefined ? base.expect : list(v.expect, at + ' variant expect'), without }));
    });
  });
  if (!out.length) bad('situations: the file has none');
  return out;
}

/** A fresh world holding one case. `exact` sets the craft's impulsiveness to 0. */
function build(role, s, seed, exact) {
  const at = '"' + s.name + '"', c = s.craft;
  const map = STS.data.maps.byId[s.map || STS.data.maps.defaultId] || bad(at + ': unknown map ' + s.map);
  const origin = c.at ? pair(c.at, at + ' craft.at') : [map.width / 2, map.height / 2];
  const rel = (v, what) => {
    const p = pair(v, what).map((x, i) => x + origin[i]);
    if (p[0] < 0 || p[1] < 0 || p[0] > map.width || p[1] > map.height) bad(what + ': outside the map');
    return p;
  };
  const stats = c.stats || {}, constants = Object.assign({}, c.const, exact ? { 'c:impulsive': 0 } : {});
  fields(stats, at + ' stats', Object.keys(STS.data.decisions.craftValues));
  for (const [k, v] of Object.entries(stats)) {
    const d = STS.data.decisions.craftValues[k];
    number(v, at + ' stats.' + k, d.min, d.max);
  }
  const wrong = mind.validateOverrides(role, constants);
  if (wrong.length) bad(at + ' const: ' + wrong.join('; '));

  const ids = new Set(['self']);
  const craftOf = (spec, id, team, pos, config) => {
    const hull = spec.hull || 'firefly', equipment = list(spec.equipment, at + ' ' + id + ' equipment');
    if (!has(STS.data.hulls, hull)) bad(at + ' ' + id + ': unknown hull ' + hull);
    for (const e of equipment) if (!has(STS.data.equipment, e)) bad(at + ' ' + id + ': unknown equipment ' + e);
    return { id, craftId: id, owner: team ? 'p2' : 'p1', team, hull, equipment, config, x: pos[0], y: pos[1], heading: 0 };
  };
  const crafts = [craftOf(c, 'self', 0, origin, Object.assign({ role, roleConst: { [role]: constants } }, stats))];
  for (const x of s.ships) {
    fields(x, at + ' ship', SHIP.concat('id', 'side', 'at', 'feeding'), ['id', 'side', 'at']);
    if (ids.has(x.id)) bad(at + ': two ships with the id ' + x.id);
    ids.add(x.id);
    if (x.side !== 'ally' && x.side !== 'enemy') bad(at + ' ' + x.id + ': side must be "ally" or "enemy"');
    // ships other than the one under test do not think; they get the idle role
    crafts.push(craftOf(x, x.id, x.side === 'ally' ? 0 : 1, rel(x.at, at + ' ' + x.id + '.at'), { role: 'idle' }));
  }
  const world = sim.createWorld({ mapId: map.id, width: map.width, height: map.height, diagonal: Math.hypot(map.width, map.height),
    players: [{ id: 'p1', team: 0 }, { id: 'p2', team: 1 }], crafts }, seed, { autonomy: true });
  world.tick = START_TICK;
  world.time = START_TICK * world.dt;
  const me = world.byId.get('self');
  const ship = (id, what) => world.byId.get(id) || ((s.without || []).includes(id) ? null : bad(what + ': no ship "' + id + '"'));
  const ago = (sec, what) => world.tick - Math.round(number(sec, what, 0) / world.dt);

  for (const spec of [Object.assign({ id: 'self' }, c)].concat(s.ships)) {
    const o = world.byId.get(spec.id);
    if (spec.energy !== undefined) o.energy = number(spec.energy, at + ' ' + spec.id + '.energy', 0, 1) * o.energyMax;
    if (spec.shield !== undefined) {
      if (!o.shield) bad(at + ' ' + spec.id + ': has no shield to set');
      o.shield.integrity = number(spec.shield, at + ' ' + spec.id + '.shield', 0, 1) * o.shield.max;
    }
  }
  if (c.recharging !== undefined) me.mind.recharging = !!c.recharging;
  if (c.lastMarkAgo !== undefined) me.mind.lastMarkAt = ago(c.lastMarkAgo, at + ' craft.lastMarkAgo');
  if (s.lastContact !== undefined) {
    const l = s.lastContact;
    fields(l, at + ' lastContact', ['at', 'ago', 'odds'], ['at', 'ago', 'odds']);
    me.mind.lastContact = { tick: ago(l.ago, at + ' lastContact.ago'), pos: rel(l.at, at + ' lastContact.at'), odds: number(l.odds, at + ' lastContact.odds', 0, 1) };
  }
  for (const m of list(s.markers, at + ' markers')) {
    fields(m, at + ' marker', ['type', 'at', 'by', 'assigned', 'range', 'value', 'lifetime', 'target'], ['type', 'at']);
    const by = ship(m.by || 'self', at + ' marker.by');
    if (!by) continue;
    const assignees = list(m.assigned, at + ' marker.assigned').filter(id => ship(id, at + ' marker.assigned'));
    const targetId = m.target !== undefined && ship(m.target, at + ' marker.target') ? m.target : undefined;
    mind.addMarker(world, by, m.type, rel(m.at, at + ' marker.at'), { range: m.range, value: m.value, lifetime: m.lifetime, assignees, targetId });
  }
  for (const h of list(s.shots, at + ' shots')) {
    fields(h, at + ' shot', ['from', 'to', 'ago'], ['from', 'to']);
    const from = ship(h.from, at + ' shot.from'), to = ship(h.to, at + ' shot.to');
    if (from && to) world.shotLog.push({ tick: ago(h.ago || 0, at + ' shot.ago'), shooterId: from.id, targetId: to.id, shooterTeam: from.team });
  }
  for (const x of s.ships) if (x.feeding !== undefined && ship(x.feeding, at + ' feeding')) {
    const giver = world.byId.get(x.id), conv = giver.converters[0] || bad(at + ' ' + x.id + ': has no converter');
    const r = sim.actions.set(world, x.id, { type: 'transfer', slot: 'converter:' + conv.id, params: { targetId: x.feeding } });
    if (!r.ok) bad(at + ' ' + x.id + ' cannot feed ' + x.feeding + ': ' + r.reason);
  }
  const d = mind.data(), roleTasks = new Set(d.roleGoals[role].flatMap(g => d.goals[g].tasks));
  for (const t of list(s.tasks, at + ' tasks')) {
    fields(t, at + ' running task', ['task', 'point', 'target', 'group', 'parts'], ['task']);
    if (!roleTasks.has(t.task)) bad(at + ': the role has no task ' + t.task);
    const def = Object.assign({ id: t.task }, mind.defOf(me, 't', t.task));
    let component = def.component, payload;
    if (component === 'weaponGroup') {
      const group = mind.groupsOf(me).find(g => g.id === (t.group || 'G1')) || bad(at + ' ' + t.task + ': the craft has no group ' + (t.group || 'G1'));
      if (!ship(t.target, at + ' ' + t.task + '.target')) continue;
      component = 'weaponGroup:' + group.id;
      payload = { kind: 'attack', groupId: group.id, targetId: t.target, range: mind.taskRange(me) };
    } else if (component === 'hull') {
      payload = def.action.type === 'holdPosition' ? { kind: 'hold' } : { kind: 'move', point: rel(t.point, at + ' ' + t.task + '.point') };
    } else if (component === 'power') {
      payload = { kind: 'power', mode: def.action.mode || 'on', componentIds: list(t.parts, at + ' ' + t.task + '.parts') };
    } else bad(at + ' ' + t.task + ': marker tasks act at once and cannot be running; describe the marker instead');
    const { inst } = mind.placeTask(world, me, def, component, payload);
    if (!me.mind.tasks[component].includes(inst)) bad(at + ': the craft cannot carry out ' + t.task);
  }
  if (sim.isOffline(world, me) || !sim.canThink(me)) bad(at + ': the craft cannot think in this state');
  return { world, me };
}

// ---------- expectations ----------
function checkExpectation(role, e, at) {
  fields(e, at + ' expect', ['goal', 'task', 'beats', 'by', 'above', 'below', 'winner', 'placed']);
  const d = mind.data(), goals = d.roleGoals[role], tasks = new Set(goals.flatMap(g => d.goals[g].tasks));
  const goal = id => (goals.includes(id) ? id : bad(at + ': the role has no goal ' + id));
  const task = id => (typeof id === 'string' && tasks.has(id.split(':')[0]) ? id : bad(at + ': the role has no task ' + id));
  const forms = ['goal', 'task', 'winner', 'placed'].filter(k => has(e, k));
  if (forms.length !== 1) bad(at + ': an expectation names exactly one of goal, task, winner, placed');
  const tests = ['beats', 'above', 'below'].filter(k => has(e, k));
  if (forms[0] === 'winner' || forms[0] === 'placed') {
    if (tests.length || has(e, 'by')) bad(at + ': ' + forms[0] + ' takes no other field');
    if (e[forms[0]] !== null) (forms[0] === 'winner' ? goal : task)(e[forms[0]]);
    return;
  }
  const name = forms[0] === 'goal' ? goal : task;
  name(e[forms[0]]);
  if (tests.length !== 1) bad(at + ': give one of beats, above, below');
  if (tests[0] === 'beats') name(e.beats); else number(e[tests[0]], at + ' ' + tests[0]);
  if (has(e, 'by')) { if (tests[0] !== 'beats') bad(at + ': "by" goes with "beats"'); number(e.by, at + ' by', 0); }
}

/** A task's score; without a group suffix the best of its weapon groups. */
function taskScore(trace, id) {
  const found = trace.tasks.filter(t => t.key === id || t.id === id);
  return found.length ? Math.max(...found.map(t => t.score)) : null;
}
const placedKey = t => t.taskId + (t.groupId ? ':' + t.groupId : '');

function judge(e, trace) {
  if (has(e, 'winner')) return { ok: trace.winnerGoalId === e.winner, text: 'winner is ' + e.winner, got: 'winner ' + trace.winnerGoalId };
  if (has(e, 'placed')) {
    const p = trace.placed, ok = p ? e.placed === p.taskId || e.placed === placedKey(p) : e.placed === null;
    return { ok, text: 'placed task is ' + e.placed, got: 'placed ' + (p ? placedKey(p) : null) };
  }
  const kind = has(e, 'goal') ? 'goal' : 'task', id = e[kind];
  const score = x => (kind === 'goal' ? trace.goals.find(g => g.id === x).total : taskScore(trace, x));
  const by = e.by || 0;
  const text = kind + ' ' + id + (has(e, 'beats') ? ' beats ' + e.beats + ' by more than ' + by : has(e, 'above') ? ' is above ' + e.above : ' is below ' + e.below);
  const names = has(e, 'beats') ? [id, e.beats] : [id], values = names.map(score);
  const missing = names.filter((n, i) => values[i] === null);
  if (missing.length) return { ok: false, text, got: missing.join(', ') + ' not scored: only the tasks of the winning goal (' + trace.winnerGoalId + ') are' };
  if (has(e, 'beats')) {
    const margin = values[0] - values[1];
    return { ok: margin > by, margin, text, got: fmt(values[0]) + ' vs ' + fmt(values[1]) + ', margin ' + fmt(margin) };
  }
  return { ok: has(e, 'above') ? values[0] > e.above : values[0] < e.below, text, got: fmt(values[0]) };
}

// ---------- running and printing ----------
const fmt = n => String(Math.round(n * 10) / 10);
const think = (role, s, seed, exact) => {
  const { world, me } = build(role, s, seed, exact);
  return { trace: mind.think(world, me), me };
};
const lineText = lines => lines.filter(l => l.value !== 0).map(l => '          ' + fmt(l.value).padStart(6) + '  ' + l.label + (l.objectId ? ' [' + l.objectId + ']' : ''));

function report(role, s, opts, out) {
  const { trace, me } = think(role, s, opts.seed, true);
  // two impulses can differ by twice the range the role uses
  const impulsive = mind.num({ config: { role, roleConst: { [role]: s.craft.const || {} } } }, 'c:impulsive');
  const swing = 2 * impulsive;
  out.push('', s.name);
  out.push('  goals:');
  for (const g of trace.goals.slice().sort((a, b) => b.total - a.total)) {
    const chance = impulsive > 0 && g.total > -impulsive && g.total <= impulsive ? '  (randomness decides whether it is eligible)' : '';
    out.push('    ' + g.id.padEnd(24) + fmt(g.total).padStart(7) + (g.id === trace.winnerGoalId ? '  wins' : '') + chance);
    if (opts.lines) out.push(...lineText(g.lines));
  }
  if (trace.winnerGoalId) out.push('  tasks of ' + trace.winnerGoalId + ':');
  for (const t of trace.tasks.slice().sort((a, b) => b.score - a.score)) {
    out.push('    ' + t.key.padEnd(24) + fmt(t.score).padStart(7) + '  ' + t.status + (t.status !== 'placed' && t.reason ? ': ' + t.reason : ''));
    if (opts.lines) out.push(...lineText(t.lines));
  }
  for (const e of trace.events) if (e.type === 'TieDraw') out.push('  note: tie between ' + e.ids.join(', ') + '; the seed picked ' + e.picked);

  let failed = 0;
  for (const e of s.expect) {
    const r = judge(e, trace);
    if (!r.ok) failed++;
    const close = r.ok && r.margin !== undefined && r.margin <= swing ? '  (randomness can flip this in the game)' : '';
    out.push('  ' + (r.ok ? 'PASS  ' : 'FAIL  ') + r.text + '  (' + r.got + ')' + close);
  }

  if (opts.runs) {
    const winners = {}, placed = {}, met = s.expect.map(() => 0);
    const count = (o, k) => { o[k] = (o[k] || 0) + 1; };
    for (let i = 0; i < opts.runs; i++) {
      const t = think(role, s, opts.seed + i, false).trace;
      count(winners, t.winnerGoalId || 'none');
      count(placed, t.placed ? placedKey(t.placed) : 'none');
      s.expect.forEach((e, k) => { if (judge(e, t).ok) met[k]++; });
    }
    const share = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + fmt(100 * n / opts.runs) + '%').join(', ');
    out.push('  over ' + opts.runs + ' seeds with impulsiveness:', '    winner: ' + share(winners), '    placed: ' + share(placed));
    s.expect.forEach((e, k) => out.push('    met in ' + met[k] + '/' + opts.runs + ': ' + judge(e, trace).text));
  }
  return { expectations: s.expect.length, failed };
}

/** Load the role the file is about: a shipped one, or a role file (named, else sts/roles/<role>.json). */
function loadRole(doc, file) {
  if (typeof doc.role !== 'string' || !/^\w+$/.test(doc.role)) bad('role: must be a role id');
  const id = doc.role, shipped = has(STS.data.decisions.roles, id);
  if (shipped && doc.roleFile !== undefined) bad('roleFile: ' + id + ' is a role of the game');
  if (!shipped) {
    const source = doc.roleFile !== undefined ? path.resolve(path.dirname(file), String(doc.roleFile)) : path.join(ROOT, 'sts', 'roles', id + '.json');
    if (!fs.existsSync(source)) bad('role ' + id + ': not a role of the game, and there is no file ' + source);
    const read = mind.library.parse(fs.readFileSync(source, 'utf8'));
    if (!read.ok) bad(source + ': ' + read.errors.join('; '));
    if (read.doc.role.id !== id) bad(source + ': holds the role ' + read.doc.role.id + ', not ' + id);
    const added = mind.library.add(read.doc);
    if (!added.ok) bad(source + ': ' + added.error);
  }
  if (!mind.roleStatus(id).ready) bad('role ' + id + ': not ready (code is missing)');
  return id;
}

function runFile(file, opts, out) {
  mind.library.clear();
  let doc;
  try { doc = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { bad('cannot be read: ' + e.message); }
  const cases = casesOf(doc), role = loadRole(doc, file);
  for (const s of cases) for (const e of s.expect) checkExpectation(role, e, '"' + s.name + '"');
  out.push('', '== ' + path.relative(process.cwd(), file) + ' (role ' + role + ')');
  const total = { cases: cases.length, expectations: 0, failed: 0 };
  for (const s of cases) {
    const r = report(role, s, opts, out);
    total.expectations += r.expectations;
    total.failed += r.failed;
  }
  return total;
}

function main(argv) {
  const opts = { seed: 1, runs: 0, lines: false }, files = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help') { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].split('/* ')[1]); return 0; }
    if (a === '--lines') opts.lines = true;
    else if (a === '--runs' || a === '--seed') {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n < 1) { console.error(a + ' needs a whole number of at least 1.'); return 2; }
      opts[a.slice(2)] = n;
    } else if (a.startsWith('--')) { console.error('Unknown option ' + a); return 2; }
    else files.push(a);
  }
  if (!files.length && fs.existsSync(DIR)) files.push(...fs.readdirSync(DIR).filter(f => f.endsWith('.situation.json')).sort().map(f => path.join(DIR, f)));
  if (!files.length) { console.error('No situation files.'); return 2; }
  const total = { cases: 0, expectations: 0, failed: 0 };
  let broken = false;
  for (const file of files) {
    const out = [];
    try {
      const r = runFile(file, opts, out);
      for (const k of Object.keys(total)) total[k] += r[k];
      console.log(out.join('\n'));
    } catch (e) {
      broken = true;
      console.error(file + ': ' + (e instanceof Bad ? e.message : e.stack));
    }
  }
  console.log('\n' + total.cases + ' situations, ' + total.expectations + ' expectations, ' + total.failed + ' failed');
  return broken ? 2 : total.failed ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
