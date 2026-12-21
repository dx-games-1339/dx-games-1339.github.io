/* A Constructor scenario (parsed by STS.blueprint) as a game map and a battle for the combat screen. Pure: no DOM. */
(function (root) {
  'use strict';
  const STS = root.STS = root.STS || {};

  function toMap(doc) {
    const m = doc.map, areas = [], effects = [];
    m.items.forEach((o, i) => {
      if (o.kind === 'field') areas.push(STS.mapdef.fieldArea(o, i));
      else if (o.kind === 'gas') areas.push({ id: 'gas-' + i, type: 'gas', x: o.x, y: o.y, r: o.size / 2, intensity: o.intensity, seed: i + 41 });
      else if (o.kind !== 'object') effects.push(o);
    });
    const depth = Math.max(0.05, Math.min(0.4, m.zones[0].w / Math.max(m.width, m.height)));
    return { id: 'scenario', name: doc.name, description: 'A Constructor scenario.', width: m.width, height: m.height, deployDepthFrac: depth, areas, effects };
  }

  /** Make custom ships known to the game as hulls. They are non-enumerable, so shop lists and AI fleets never offer them. -> hull id of each ship */
  function register(ships) {
    const hulls = Object.assign({}, STS.data.hulls);
    const ids = ships.map(s => {
      const l = s.loadout;
      if (!l) return s.hull;
      const id = 'custom-' + STS.shipModel.hashSeed(JSON.stringify(l));
      Object.defineProperty(hulls, id, { configurable: true, value: { id, name: l.name, slots: l.slots, cost: l.cost, integrity: l.integrity, visibility: l.visibility, crossingTime: l.crossingTime,
        jump: { rangeFrac: l.jumpRange, prepTime: l.jumpPrep }, model: { formula: 1, cls: l.cls, N: l.blocks.length, seed: 1, blocks: l.blocks },
        composition: { hull: l.hullSize, internals: l.reactorSize ? [{ id: 'reactor', size: l.reactorSize }] : [] }, dangerZone: { small: l.dangerSmall, large: l.dangerLarge } } });
      return id;
    });
    STS.data = Object.freeze(Object.assign({}, STS.data, { hulls: Object.freeze(hulls) }));
    return ids;
  }

  /** -> the battle object of STS.deploy.buildBattle, and publishes its map as maps.byId.scenario. Throws when a side has no ship. */
  function createBattle(doc) {
    if ([0, 1].some(team => !doc.ships.some(s => s.team === team))) throw new Error('A battle needs at least one ship on side A and one on side B.');
    const map = toMap(doc), D = STS.data;
    STS.data = Object.freeze(Object.assign({}, D, { maps: Object.freeze(Object.assign({}, D.maps, { byId: Object.freeze(Object.assign({}, D.maps.byId, { scenario: map })) })) }));
    const players = [0, 1].map(team => ({ id: 'p' + (team + 1), name: 'Side ' + 'AB'[team], kind: 'ai', budget: D.rules.budget, team }));
    const count = [0, 0], hullIds = register(doc.ships);
    const crafts = doc.ships.map((s, n) => {
      const i = count[s.team]++, owner = players[s.team].id;
      return { id: owner + '-s' + (i + 1), craftId: 's' + (i + 1), owner, team: s.team, rosterIndex: i, authority: i + 1, hull: hullIds[n],
        equipment: s.equipment.slice(), config: Object.assign({}, s.config), x: s.x, y: s.y, heading: s.heading * Math.PI / 180, placeholder: false };
    });
    return { mapId: map.id, width: map.width, height: map.height, diagonal: Math.hypot(map.width, map.height), players, crafts, demo: true };
  }
  STS.scenario = { toMap, createBattle };
})(typeof globalThis !== 'undefined' ? globalThis : window);
