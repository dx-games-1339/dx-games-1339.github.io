/* Skirmisher: fights from its standoff distance.
   Also needs role-frontline.js, which registers the inputs the two roles share. Pure. */
(function (root) {
  'use strict';
  const STS = root.STS = root.STS || {}, mind = STS.mind, dist = mind.dist;
  const hasStandoff = craft => mind.data().roleParams.some(p => p.k === 'standoffFraction' && craft.config.role in p.byRole);

  /** The role's share of the shortest maximum range among the mounted weapons, so that every weapon bears. Converters are not weapons.
      A craft without a weapon takes the share of its preferred range, so that it still has a distance to keep. */
  function standoffOf(craft) {
    const ranges = craft.weapons.map(w => STS.data.weapons[w.type].maxRange);
    return mind.num(craft, 'p:standoffFraction') * (ranges.length ? Math.min(...ranges) : craft.mind.settings.preferredRange);
  }
  /** The range an attack order carries, read when the order is given: the standoff distance for a role that has one, else the preferred range. */
  const taskRange = craft => hasStandoff(craft) ? standoffOf(craft) : craft.mind.settings.preferredRange;

  const number = read => ({ type: 'number', read });
  /** The smallest of of(enemy), in standoff distances of the thinking craft; null without an enemy. */
  const inStandoffs = (ctx, of) => ctx.enemies.length ? Math.min(...ctx.enemies.map(of)) / standoffOf(ctx.world.byId.get(ctx.craft.id)) : null;

  mind.registerInputs({
    'craft.nearestEnemyStandoff': number(ctx => inStandoffs(ctx, e => dist(ctx.craft.pos, e.pos))),
    'point.nearestEnemyStandoff': number(ctx => inStandoffs(ctx, e => dist(ctx.point, e.pos))),
    'point.pathEnemyStandoff': number(ctx => inStandoffs(ctx, e => mind.segmentDist(ctx.craft.pos, ctx.point, e.pos))),
    'obj.standoffRange': number(ctx => ctx.distToCandidate / standoffOf(ctx.world.byId.get(ctx.craft.id))),
  });
  Object.assign(mind, { standoffOf, taskRange });
})(typeof globalThis !== 'undefined' ? globalThis : window);
