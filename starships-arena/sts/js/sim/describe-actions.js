/* What a craft is doing, as plain rows for the inspector (docs/ed/ACTIONS.md, D32): every task of its queues, each followed
   by the actions it owns, then the manual actions. describeActions only reads. cancelListed is the Cancel button of a row. */
(function (root) {
  'use strict';
  const STS = root.STS = root.STS || {}, sim = STS.sim = STS.sim || {};

  const TYPES = { move: 'Move', jump: 'Jump', shoot: 'Shoot', shootAtDistance: 'Shoot at distance', shootAtHitChance: 'Shoot at hit chance',
    shootTimes: 'Shoot N times', shootUntilHits: 'Shoot until N hits', transfer: 'Transfer', transferAmount: 'Transfer amount',
    switchOn: 'Switch on', switchOff: 'Switch off', placeMarker: 'Place marker', clearMarker: 'Clear marker', modifyMarker: 'Change marker' };
  const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  const point = (x, y) => 'point ' + Math.round(x) + ', ' + Math.round(y);
  const markerName = type => { const m = STS.mind.data().markerTypes[type]; return m ? m.name : type; };

  /** slot -> the name of the component in it. */
  function slotNames(world, craft) {
    const names = { move: 'Engines', power: 'Power', marker: 'Marker' };
    for (const type of ['shoot', 'transfer']) for (const r of sim.actions.assignees(world, craft, type)) names[r.slot] = r.label;
    return names;
  }

  function partNames(craft, names, ids) {
    const shields = sim.powerParts(craft).filter(p => p.kind === 'shield').map(p => p.id);
    return ids.map(id => names['weapon:' + id] || names['converter:' + id] || (shields.includes(id) ? 'Shield ' + (shields.indexOf(id) + 1) : id)).join(', ');
  }

  /** The assignee of a task's component. */
  function componentName(craft, names, component) {
    if (component === 'hull') return names.move;
    const g = component.startsWith('weaponGroup:') && STS.mind.groupsOf(craft).find(x => 'weaponGroup:' + x.id === component);
    return g ? g.devices.map(d => names[g.kind + ':' + d.id]).join(', ') : names[component] || component;
  }

  function taskTarget(craft, names, p) {
    if (p.targetId != null && p.kind !== 'marker') return p.targetId;
    if (p.kind === 'power') return partNames(craft, names, p.componentIds);
    if (p.kind === 'marker') return markerName(p.markerType) + ' at ' + point(p.point[0], p.point[1]);
    return p.point ? point(p.point[0], p.point[1]) : '';
  }

  function taskRow(craft, names, inst, head) {
    const def = STS.mind.data().tasks[inst.taskId], hits = inst.cancelWhen.find(c => c.id === 'hitsByGroup');
    return { key: 'task:' + inst.uid, kind: 'task', uid: inst.uid, owner: null, type: def && def.name || inst.taskId,
      assignee: componentName(craft, names, inst.component), target: taskTarget(craft, names, inst.payload),
      state: !head ? 'queued' : inst.started ? 'running' : 'waiting', progress: hits ? inst.hits + '/' + hits.n + ' hits' : '' };
  }

  function actionRow(craft, names, a) {
    const p = a.params, got = a.progress;
    let target = p.targetId != null && a.type !== 'placeMarker' ? p.targetId : '', progress = '';
    if (a.type === 'move' || a.type === 'jump') target = point(p.x, p.y);
    else if (p.partIds) target = partNames(craft, names, p.partIds);
    else if (a.type === 'placeMarker') target = markerName(p.markerType) + ' at ' + point(p.x, p.y);
    else if (p.markerId != null) target = p.markerId;
    else if (a.type === 'shootTimes') progress = got.shots + '/' + p.times + ' shots';
    else if (a.type === 'shootUntilHits') progress = got.hits + '/' + p.hits + ' hits';
    else if (a.type === 'transferAmount') progress = Math.round(got.given) + '/' + Math.round(p.amount) + ' energy';
    else if (a.type === 'transfer') progress = Math.round(got.given) + ' energy given';
    else progress = count(got.shots, 'shot') + ', ' + count(got.hits, 'hit');
    const limit = a.type === 'shootAtDistance' ? ' ' + Math.round(p.distance) : a.type === 'shootAtHitChance' ? ' ' + Math.round(p.hitChance) + '%' : '';
    return { key: 'action:' + a.uid, kind: 'action', uid: a.uid, owner: a.owner, type: (TYPES[a.type] || a.type) + limit,
      assignee: names[a.slot] || names[a.slot.split(':')[0] === 'markerEdit' ? 'marker' : a.slot] || a.slot, target, state: a.state, progress };
  }

  /** The rows of a craft, or null when there is no list (debug mode off, or no craft). A row is
      { key, kind: 'task' | 'action', uid, owner, type, assignee, target, state, progress, cancel }.
      owner is the task of an action (null: manual); cancel says whether the row has a Cancel button (tasks and manual actions). */
  function describeActions(world, craft, debug) {
    if (!debug || !craft) return null;
    if (craft.condition === 'destroyed') return [];
    const names = slotNames(world, craft), actions = craft.actions, rows = [];
    for (const queue of Object.values(craft.mind ? craft.mind.tasks : {})) queue.forEach((inst, i) => {
      rows.push(taskRow(craft, names, inst, i === 0), ...actions.filter(a => a.owner === inst.uid).map(a => actionRow(craft, names, a)));
    });
    rows.push(...actions.filter(a => a.owner == null).map(a => actionRow(craft, names, a)));
    return rows.map(r => Object.assign(r, { cancel: r.kind === 'task' || r.owner == null }));
  }

  /** Cancel the task or manual action of a row. A task takes its actions with it and the next queued one may start. Returns { ok, reason? }. */
  function cancelListed(world, craftId, kind, uid) {
    if (kind === 'action') return sim.actions.cancel(world, craftId, uid);
    const craft = world.byId.get(craftId);
    const inst = craft && craft.mind && Object.values(craft.mind.tasks).flat().find(x => x.uid === uid);
    if (!inst) return { ok: false, reason: craft ? 'unknown task' : 'unknown craft' };
    STS.mind.endTask(world, craft, inst, 'cancelled');
    return { ok: true };
  }

  // ---------- the command table on a target ship (D30) ----------
  const COLUMNS = ['shoot', 'shootAtDistance', 'shootAtHitChance', 'shootTimes', 'shootUntilHits', 'transfer', 'transferAmount'];
  const COLUMN_NAMES = { transferAmount: 'Transfer N energy' };       // else the name the task list uses
  // The columns that ask for a number: the param, what the field is called, and its default now. Distance is rounded up and hit chance
  // down, so that the default does not make the weapon wait at once.
  const FIELDS = {
    shootAtDistance: { param: 'distance', label: 'Distance', value: i => Math.max(1, Math.ceil(i.distance)) },
    shootAtHitChance: { param: 'hitChance', label: 'Hit chance %', value: i => Math.floor(i.chance) },
    shootTimes: { param: 'times', label: 'Shots', value: () => 1 },
    shootUntilHits: { param: 'hits', label: 'Hits', value: () => 1 },
    transferAmount: { param: 'amount', label: 'Energy', value: (i, t) => Math.max(1, Math.ceil(t.energyMax - t.energy)) },
  };

  /** What a cell tells about the component in `slot` and the target. */
  function cellInfo(world, craft, target, slot) {
    const distance = Math.hypot(target.x - craft.x, target.y - craft.y);
    const w = craft.weapons.find(x => 'weapon:' + x.id === slot), v = craft.converters.find(x => 'converter:' + x.id === slot);
    if (w) { const o = sim.shotOdds(world, craft, w, target); return { distance, chance: o.chance, inRange: o.inRange }; }
    if (!v) return { distance };
    const range = STS.data.devices[v.type].range;
    return { distance, range, inRange: distance <= range, energy: target.energyMax > 0 ? 100 * target.energy / target.energyMax : 0 };
  }

  /** The weapon groups that hold several weapons: [{ slot: 'group:G1', id, slots: [weapon slots] }]. */
  const sharedGroups = craft => STS.mind.groupsOf(craft).filter(g => g.kind === 'weapon' && g.devices.length > 1)
    .map(g => ({ slot: 'group:' + g.id, id: g.id, slots: g.devices.map(d => 'weapon:' + d.id) }));

  /** Such a group is one row of the command table. A cell is open when any of its weapons can take the order,
      and shows the weapon with the best chance. */
  function mergeGroups(craft, rows, cells) {
    let out = [...rows.values()];
    for (const g of sharedGroups(craft)) {
      const members = g.slots.filter(s => cells[s]);
      if (!members.length) continue;
      const row = { slot: g.slot, label: g.id + ': ' + members.map(s => rows.get(s).label).join(', ') };
      cells[g.slot] = {};
      for (const type of new Set(members.flatMap(s => Object.keys(cells[s])))) {
        const all = members.map(s => cells[s][type]).filter(Boolean);
        const open = all.filter(x => x.available);
        cells[g.slot][type] = (open.length ? open : all).reduce((a, b) => (b.info.chance > a.info.chance ? b : a));
      }
      const at = out.findIndex(r => members.includes(r.slot));
      out.splice(at, 0, row);
      out = out.filter(r => !members.includes(r.slot));
      for (const s of members) delete cells[s];
    }
    return out;
  }

  /** The table for ordering `craftId` against `targetId`, or null when there is none (debug mode off, the same craft, either destroyed).
      { columns: [{ type, label, field }], rows: [{ slot, label }], cells: { slot: { type: cell } } }. A cell that does not apply is missing;
      else { available, reason, info, value } where value is the default of the column's number. Only reads. */
  function targetMenu(world, craftId, targetId, debug) {
    const craft = world.byId.get(craftId), target = world.byId.get(targetId);
    if (!debug || !craft || !target || craft === target || craft.condition === 'destroyed' || target.condition === 'destroyed') return null;
    const rows = new Map(), cells = {};
    const columns = COLUMNS.map(type => {
      const field = FIELDS[type];
      for (const r of sim.actions.assignees(world, craft, type)) {
        if (!rows.has(r.slot)) { rows.set(r.slot, { slot: r.slot, label: r.label }); cells[r.slot] = {}; }
        const info = cellInfo(world, craft, target, r.slot);
        cells[r.slot][type] = { available: r.available, reason: r.reason, info, value: field ? field.value(info, target) : null };
      }
      return { type, label: COLUMN_NAMES[type] || TYPES[type], field: field ? field.label : null };
    });
    return { columns, rows: mergeGroups(craft, rows, cells), cells };
  }

  /** A cell was chosen: the manual action of that type on that component only. Returns { ok, action?, reason? }. */
  function chooseTarget(world, craftId, targetId, slot, type, value, debug) {
    const menu = targetMenu(world, craftId, targetId, debug), cell = menu && menu.cells[slot] && menu.cells[slot][type];
    if (!cell) return { ok: false, reason: 'not possible' };
    if (!cell.available) return { ok: false, reason: cell.reason };
    const params = { targetId };
    if (FIELDS[type]) params[FIELDS[type].param] = value;
    const group = sharedGroups(world.byId.get(craftId)).find(g => g.slot === slot);
    if (!group) return sim.actions.set(world, craftId, { type, slot, params });
    const results = group.slots.map(s => sim.actions.set(world, craftId, { type, slot: s, params: Object.assign({}, params) }));
    return results.find(r => r.ok) || results[0];
  }

  // ---------- the menus on empty space and on the own ship (D34) ----------
  // Same table shape as targetMenu, plus title (the corner cell) and name (the dialog's label). A cell may give its own `lines`.
  const commanded = (world, craftId, debug) => {
    const c = debug && world.byId.get(craftId);
    return c && c.condition !== 'destroyed' ? c : null;
  };
  const clamp = (v, max) => Math.max(0, Math.min(max, v));

  /** The table for a point of the map, or null when there is none (debug mode off, no craft, destroyed, no point). One row, the craft:
      Move here, Jump here, Place marker (its column lists the implemented marker types). `point` is the clicked point, clamped to the map. */
  function spaceMenu(world, craftId, at, debug) {
    const craft = commanded(world, craftId, debug);
    if (!craft || !at || !Number.isFinite(at.x) || !Number.isFinite(at.y)) return null;
    const spot = { x: clamp(at.x, world.width), y: clamp(at.y, world.height) };
    const info = { distance: Math.hypot(spot.x - craft.x, spot.y - craft.y) };
    const options = Object.entries(STS.mind.data().markerTypes).filter(([, m]) => m.implemented).map(([value, m]) => ({ value, label: m.name }));
    const columns = [{ type: 'move', label: 'Move here', field: null }, { type: 'jump', label: 'Jump here', field: null },
      { type: 'placeMarker', label: 'Place marker', field: 'Marker', options }];
    const cells = { space: {} };
    for (const { type } of columns) {
      const r = sim.actions.assignees(world, craft, type)[0];
      const lines = r.available ? [type === 'move' ? Math.round(info.distance) + ' away' : 'choose a type'] : null;
      cells.space[type] = { available: r.available, reason: r.reason, info, value: null, lines };
    }
    const where = Math.round(spot.x) + ', ' + Math.round(spot.y);
    return { title: craft.id + ' \u2192 ' + where, name: 'Orders for ' + craft.id + ' at ' + where, point: spot, columns,
      rows: [{ slot: 'space', label: craft.id }], cells };
  }

  /** A cell of spaceMenu was chosen (value: the marker type). Returns { ok, action?, reason? }. */
  function chooseSpace(world, craftId, at, type, value, debug) {
    const menu = spaceMenu(world, craftId, at, debug), cell = menu && menu.cells.space[type];
    if (!cell) return { ok: false, reason: 'not possible' };
    if (!cell.available) return { ok: false, reason: cell.reason };
    const params = { x: menu.point.x, y: menu.point.y };
    if (type === 'placeMarker') params.markerType = value;
    return sim.actions.set(world, craftId, { type, params });
  }

  /** The power table of a craft, or null as above: one row per switchable part (the row's slot is the part id), Switch on and Switch off.
      A cell shows the state and upkeep of the part. While a switch runs every cell is disabled, "busy". */
  function selfMenu(world, craftId, debug) {
    const craft = commanded(world, craftId, debug);
    if (!craft) return null;
    const names = slotNames(world, craft), parts = sim.powerParts(craft), rows = [], cells = {};
    const columns = ['switchOn', 'switchOff'].map(type => ({ type, label: TYPES[type], field: null }));
    for (const part of parts) {
      rows.push({ slot: part.id, label: partNames(craft, names, [part.id]) });
      cells[part.id] = {};
      const state = part.busy ? 'switching' : part.off ? 'off' : 'on';
      const upkeep = 'upkeep ' + Math.round(part.upkeep * 100) / 100 + '/s';
      for (const { type } of columns) {
        const same = part.off === (type === 'switchOff');
        const reason = craft.power ? 'busy' : same ? 'already ' + state : null;
        const first = reason === 'busy' ? 'busy, ' + state : reason || 'now ' + state;
        cells[part.id][type] = { available: !reason, reason, info: null, value: null, lines: [first, upkeep] };
      }
    }
    // the hull row: debug commands, not actions of the craft
    columns.push({ type: 'explode', label: 'Explode', field: null }, { type: 'bloom', label: 'Bloom', field: null });
    const blooming = craft.condition === 'bloom';
    rows.push({ slot: 'hull', label: 'Hull' });
    cells.hull = {
      explode: { available: true, reason: null, info: null, value: null, lines: ['destroy now'] },
      bloom: { available: !blooming, reason: blooming ? 'already in bloom' : null, info: null, value: null, lines: [blooming ? 'already in bloom' : 'reactor bloom'] }
    };
    return { title: craft.id + ' power', name: 'Power of ' + craft.id, empty: 'This craft has no part to switch.', columns, rows, cells };
  }

  /** A cell of selfMenu was chosen: switch that part only. Returns { ok, action?, reason? }. */
  function chooseSelf(world, craftId, partId, type, debug) {
    const menu = selfMenu(world, craftId, debug), cell = menu && menu.cells[partId] && menu.cells[partId][type];
    if (!cell) return { ok: false, reason: 'not possible' };
    if (!cell.available) return { ok: false, reason: cell.reason };
    if (partId === 'hull') return { ok: sim.debugHull(world, world.byId.get(craftId), type) };
    return sim.actions.set(world, craftId, { type, params: { partIds: [partId] } });
  }

  Object.assign(sim, { describeActions, cancelListed, targetMenu, chooseTarget, spaceMenu, chooseSpace, selfMenu, chooseSelf });
})(typeof globalThis !== 'undefined' ? globalThis : window);
