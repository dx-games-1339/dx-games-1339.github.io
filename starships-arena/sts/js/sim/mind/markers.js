/* Markers: the team-shared points on the map. Pure. */
(function (root) {
  'use strict';
  const STS = root.STS = root.STS || {}, mind = STS.mind, sim = STS.sim;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  /** opts: { range, value, lifetime (s), assignees, targetId }. The defaults are the decision data's constants. */
  function addMarker(world, craft, type, pos, opts = {}) {
    const d = mind.data(), c = d.constants, def = d.markerTypes[type];
    if (!def) throw new Error('unknown marker type ' + type);
    if (!def.implemented) throw new Error('marker type not implemented: ' + type);
    const or = (v, fallback) => (v != null ? v : fallback);
    const m = { id: 'mk' + (++world.markerSeq), type, pos: pos.slice(), range: or(opts.range, c.markerRange), value: or(opts.value, c.markerSafeValue),
      side: craft.team, craftId: craft.id, creatorAuthority: craft.mind.settings.authority, assignees: (opts.assignees || []).slice(),
      placedTick: world.tick, deadlineTick: world.tick + Math.round(or(opts.lifetime, c.markerLifetimeSeconds) / world.dt) };
    if (opts.targetId != null) m.targetId = opts.targetId;
    world.markers.push(m);
    world.events.emit('MarkerPlaced', { markerId: m.id, markerType: type, craftId: craft.id, team: m.side, x: m.pos[0], y: m.pos[1], range: m.range });
    return m;
  }

  /** The own side's live markers whose area reaches into the radius, even by a single point. */
  const knownMarkers = (world, craft, radius) => world.markers.filter(m => m.side === craft.team && world.tick < m.deadlineTick && dist([craft.x, craft.y], m.pos) <= radius + m.range);

  /** The own side's live markers whose area does not reach the radius. Only the direction is sensed: each is a point on
      the radius border toward the marker, with no area. */
  const distantMarkers = (world, craft, radius) => world.markers.filter(m => m.side === craft.team && world.tick < m.deadlineTick && dist([craft.x, craft.y], m.pos) > radius + m.range)
    .map(m => {
      const k = radius / dist([craft.x, craft.y], m.pos);
      return { id: m.id, type: m.type, side: m.side, craftId: m.craftId, value: m.value, assignees: m.assignees.slice(), targetId: m.targetId,
        pos: [craft.x + (m.pos[0] - craft.x) * k, craft.y + (m.pos[1] - craft.y) * k], range: 0, distant: true };
    });

  /** The live marker this craft may change: only an assigned craft may, and being its creator gives nothing. */
  const editableMarker = (world, craft, id) => world.markers.find(m => m.id === id && m.side === craft.team && world.tick < m.deadlineTick && m.assignees.includes(craft.id)) || null;

  /** changes: any of x, y, range, value, lifetime (s, from now), targetId, data. Assignees stay as the placer set them. */
  function modifyMarker(world, craft, id, changes) {
    const m = editableMarker(world, craft, id), given = k => changes[k] != null;
    if (!m) return false;
    if (given('x')) m.pos[0] = changes.x;
    if (given('y')) m.pos[1] = changes.y;
    for (const k of ['range', 'value', 'targetId']) if (given(k)) m[k] = changes[k];
    if (given('lifetime')) m.deadlineTick = world.tick + Math.round(changes.lifetime / world.dt);
    if (given('data')) m.data = Object.assign({}, m.data, changes.data);
    world.events.emit('MarkerModified', { markerId: m.id, markerType: m.type, craftId: craft.id, team: m.side });
    return true;
  }

  function clearMarker(world, craft, id) {
    const m = editableMarker(world, craft, id);
    if (m) removeMarker(world, m);
    return !!m;
  }

  /** A marker its craft is done with leaves the map at once; it is reported like an expired one. */
  function removeMarker(world, marker) {
    world.markers = world.markers.filter(m => m !== marker);
    world.events.emit('MarkerExpired', { markerId: marker.id, markerType: marker.type, team: marker.side });
  }

  function expireMarkers(world) {
    const gone = world.markers.filter(m => world.tick >= m.deadlineTick);
    if (!gone.length) return;
    world.markers = world.markers.filter(m => world.tick < m.deadlineTick);
    for (const m of gone) world.events.emit('MarkerExpired', { markerId: m.id, markerType: m.type, team: m.side });
  }
  sim.preSteps.push(expireMarkers);

  const ofType = type => ctx => ctx.markers.filter(m => m.type === type);
  const distantOfType = type => ctx => ctx.distantMarkers.filter(m => m.type === type);
  mind.registerSets({ distantMarkers: ctx => ctx.distantMarkers, distantSafeMarkers: distantOfType('scoutedSafe'),
    distantPositionMarkers: distantOfType('takePosition'), distantPowerDrawMarkers: distantOfType('powerDraw') });
  mind.registerSets({ safeMarkers: ofType('scoutedSafe'), positionMarkers: ofType('takePosition'), knownPowerDrawMarkers: ofType('powerDraw'),
    powerDrawMarkers: ctx => ctx.markers.filter(m => m.type === 'powerDraw' && m.assignees.includes(ctx.craft.id)) });
  Object.assign(mind, { addMarker, removeMarker, knownMarkers, distantMarkers, editableMarker, modifyMarker, clearMarker, expireMarkers });
})(typeof globalThis !== 'undefined' ? globalThis : window);
