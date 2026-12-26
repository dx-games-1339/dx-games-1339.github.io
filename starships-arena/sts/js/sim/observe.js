/* Pure observer logic (win detection, combat log text). Reads the world, never changes it. */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const STS = root.STS = root.STS || {}, sim = STS.sim = STS.sim || {};

  /** null while undecided, else { winner: team | null (draw), reason: 'eliminated' | 'stalemate' }. */
  sim.outcome = function (world) {
    // shots and Reactor Blooms still under way can change the result
    if (world.projectiles.length || world.crafts.some(c => c.condition === 'bloom' || (c.bloom && c.bloom.consumed && !c.bloom.exploded))) return null;
    const alive = world.crafts.filter(c => c.condition !== 'destroyed');
    const teams = [...new Set(alive.map(c => c.team))];
    if (teams.length < 2) return { winner: teams.length ? teams[0] : null, reason: 'eliminated' };
    if (!alive.some(c => c.systems.weapons && c.weapons.length)) return { winner: null, reason: 'stalemate' };
    return null;
  };

  /** One combat log line for a simulation event, or null when the event is not logged. */
  sim.logLine = function (ev) {
    switch (ev.type) {
      case 'ShieldHit': return ev.shooterId + ' \u2192 ' + ev.targetId + ': shield ' + ev.result;
      case 'ComponentHit': return ev.shooterId + ' \u2192 ' + ev.targetId + ': ' + ev.component + ' hit' + (ev.outcome ? ', ' + ev.outcome.replace('_', ' ') : '');
      case 'ConditionChanged': return ev.craftId + (ev.cause === 'consumed' ? ' consumed by its reactor' : ' is now ' + ev.to);
      case 'CraftExploded': return ev.craftId + (ev.kind === 'bloom' ? ' reactor explosion' : ' explodes') + (ev.removed.length ? ', removes ' + ev.removed.join(', ') : '');
      case 'CraftOffline': return ev.craftId + ' is offline: out of energy';
      case 'CraftOnline': return ev.craftId + ' is back online';
      case 'ConverterBeamStarted': return ev.craftId + ' \u2192 ' + ev.targetId + ': energy transfer started';
      case 'MarkerPlaced': return ev.craftId + ': marker ' + STS.data.decisions.markerTypes[ev.markerType].name;
      case 'MarkerModified': return ev.craftId + ': marker ' + STS.data.decisions.markerTypes[ev.markerType].name + ' changed';
      case 'ConverterHalted': return ev.craftId + ' \u2192 ' + ev.targetId + ': energy transfer stopped, ' + (ev.reason === 'full' ? 'receiver full' : 'out of range');
      case 'PowerSwitched': return ev.craftId + ' switched ' + ev.ids.length + (ev.ids.length === 1 ? ' part ' : ' parts ') + ev.mode;
      case 'ActionSet': return ev.craftId + ': action ' + ev.actionType + ' set';
      case 'ActionEnded': return ev.craftId + ': action ' + ev.actionType + ' ' + ev.reason;
      case 'RoleChanged': return ev.craftId + ' changes role to ' + STS.mind.data().roles[ev.to].name;
      case 'JumpStarted': return ev.craftId + ' starts a jump';
      default: return null;
    }
  };
})();
