/* Weapons, visibility and projectiles (spec 8.2 to 8.8). Pure: no DOM, no three.js, no Math.random, no Date.
   Adds functions to STS.sim; world.js calls stepProjectiles and stepWeapons from step().
   An arriving projectile is handed to sim.resolveArrival (damage.js), which rolls the shield and the hull. Nothing else in this file changes a target.

   Weapon life cycle (weapon.state):
     idle      no target, or a target and nothing started yet
     aiming    aimRemaining runs down by one tick at a time; the aim time is rolled once, when the aim starts.
               aimTotal is the full length of that aim (for progress displays; only meaningful while aiming)
     ready     the aim is finished; the weapon waits until the target is in range and the firing rule allows the shot
     cooldown  after a shot; at the end of it the weapon is ready again, without a new aim, if it kept the aim (weapon.aimed), else idle
   weapon.aimed (spec 8.2, consecutive shots): set by a shot, cleared by everything that loses the aim (another target or none,
   offline, switched off, disarmed).
   Per tick, per weapon, in this order: drop a dead target, count down cooldown or aim, start an aim, try to fire. */
(function (root) {
  'use strict';
  const STS = root.STS = root.STS || {};
  const sim = STS.sim = STS.sim || {};
  const EPS = 1e-9;
  const TWO_PI = Math.PI * 2;
  /** A craft that can aim and fire: its weapons system is on (intact, or in a Reactor Bloom countdown that started on an intact craft), it is not destroyed
      and it is not offline for lack of energy (spec 8.11).
      Reads the flag, not the condition name: bloom changes no system (spec 8.10.5). */
  const canAct = (world, c) => c.systems.weapons && c.condition !== 'destroyed' && !sim.isOffline(world, c);

  /** Extra visibility multipliers on a craft: the x1.5 marks of nearby Reactor Bloom explosions (damage.js) and the
      asteroid / gas areas the craft is inside (environment.js). They stack by multiplication. */
  const visibilityMultipliers = (world, craft) => sim.blastVisibility(world, craft).concat(sim.environmentVisibility(world, craft));
  /** Multiplier on a new aim time: the +25% marks of nearby Reactor Bloom explosions. Aims already running are stretched once, at the explosion. */
  const aimMultiplier = (world, craft) => sim.blastAim(world, craft);

  /** Visibility of a craft right now: base x every live per-shot stack x the extra multipliers (8.8). */
  const visibilityOf = (world, craft) => STS.rules.visibility(craft.baseVisibility, craft.debuffs, world.time, visibilityMultipliers(world, craft));

  /** What a shot from `shooter` with weapon entity `w` at `target` would have right now: { dist, visibility, chance (percent), inRange }. */
  function shotOdds(world, shooter, w, target) {
    const def = STS.data.weapons[w.type], dist = Math.hypot(target.x - shooter.x, target.y - shooter.y), visibility = visibilityOf(world, target);
    return { dist, visibility, chance: STS.rules.hitChance(dist, visibility, def), inRange: STS.rules.inRange(dist, def) };
  }

  /** Forget everything a weapon was doing. Used when a craft is Damaged, Disabled or destroyed (it can never act again). */
  function disarm(craft) {
    for (const w of craft.weapons) { w.state = 'idle'; w.target = null; w.aimRemaining = 0; w.cooldown = 0; w.holdRange = null; w.minChance = null; w.aimed = false; }
  }

  /** Give weapon number `weaponIndex` of a craft a target. Returns { ok, reason? }.
      Valid: the craft can act (its weapons are on), the target is a living craft other than itself (allies can be shot, D30). Choosing a different target throws away an aim in
      progress (a new one is rolled); the cooldown is kept. Choosing the same target keeps the aim.
      opts.range (an attack order's range): hold fire while the target is farther than this; every call sets it anew.
      opts.minChance (percent): hold fire while the hit chance is below this; every call sets it anew too. */
  function assignTarget(world, craftId, weaponIndex, targetId, opts) {
    const c = world.byId.get(craftId), t = world.byId.get(targetId);
    if (!c) return { ok: false, reason: 'unknown craft' };
    if (!Number.isInteger(weaponIndex) || weaponIndex < 0 || weaponIndex >= c.weapons.length) return { ok: false, reason: 'no such weapon' };
    if (sim.isOffline(world, c)) return { ok: false, reason: 'offline' };
    if (!canAct(world, c)) return { ok: false, reason: 'its weapons are off (craft is ' + c.condition + ')' };
    if (c.jump) return { ok: false, reason: 'it is jumping' };                       // 9.2: a jumping craft cannot target anything
    if (!t) return { ok: false, reason: 'unknown target' };
    if (t === c) return { ok: false, reason: 'it cannot target itself' };
    if (t.condition === 'destroyed') return { ok: false, reason: 'target is destroyed' };
    const w = c.weapons[weaponIndex];
    w.holdRange = (opts && opts.range) || null;
    w.minChance = opts && opts.minChance != null ? opts.minChance : null;
    if (w.target === targetId) return { ok: true };
    w.target = targetId; w.aimRemaining = 0; w.aimed = false;
    if (w.state === 'aiming' || w.state === 'ready') w.state = 'idle';
    return { ok: true };
  }
  /** Stop a weapon aiming at anything. Keeps its cooldown. */
  function clearTarget(world, craftId, weaponIndex) {
    const c = world.byId.get(craftId), w = c && c.weapons[weaponIndex];
    if (!w) return false;
    w.target = null; w.aimRemaining = 0; w.aimed = false; w.holdRange = null; w.minChance = null;
    if (w.state === 'aiming' || w.state === 'ready') w.state = 'idle';
    return true;
  }

  function startAim(world, c, w, def) {
    const aimTime = STS.rules.aimTime(def, world.random(), aimMultiplier(world, c));   // rolled once per aim
    w.aimRemaining = aimTime; w.aimTotal = aimTime; w.state = 'aiming';
    world.events.emit('AimStarted', { shooterId: c.id, weaponId: w.id, targetId: w.target, aimTime });
  }

  /** Why a ready weapon does not fire, or null when nothing holds it: 'range' (beyond the maximum range: wait, do not re-aim),
      'orderRange' or 'chance' (the order's limits), 'energy' (spec 8.11: aim kept, cooldown not started). The first that applies, in this order.
      Test-fixture weapons have no shot energy. */
  function holdReason(c, w, def, odds) {
    if (!odds.inRange) return 'range';
    if (w.holdRange && odds.dist > Math.min(w.holdRange, def.maxRange)) return 'orderRange';
    if (w.minChance != null && odds.chance < w.minChance - EPS) return 'chance';
    if (c.energy < (def.shotEnergy || 0) - EPS) return 'energy';
    return null;
  }
  const holdsFire = (c, w, def, odds) => holdReason(c, w, def, odds) !== null;

  /** The weapon's target when it is an enemy, else null: shooting an ally on command is not being engaged (tests: shoot actions). */
  function enemyTarget(world, c, w) {
    const t = w.target != null && world.byId.get(w.target);
    return t && t.team === c.team ? null : w.target;
  }

  function tryFire(world, c, w, def) {
    const t = world.byId.get(w.target), odds = shotOdds(world, c, w, t);
    if (holdsFire(c, w, def, odds)) return;
    const cost = def.shotEnergy || 0;
    const huge = !!t.jump;                                                           // 9.2: a shot at a jumping craft is a huge miss; no hit roll is drawn
    const hit = huge ? false : STS.rules.rollHits(odds.chance, 100 * world.random());   // rolled now, applied on arrival
    let tx = t.x, ty = t.y;
    if (!hit) {                                                                      // a miss flies to a point near where the target was
      const m = huge ? STS.data.rules.projectile.hugeMiss : STS.data.rules.projectile.miss, angle = TWO_PI * world.random(), r = m.min + (m.max - m.min) * world.random();
      tx += Math.cos(angle) * r; ty += Math.sin(angle) * r;
    }
    const range = Math.hypot(tx - c.x, ty - c.y), speed = STS.rules.shotSpeed(def, range), flight = range / speed;
    const p = {
      id: 'pr' + (++world.projectileCount), shooterId: c.id, weaponId: w.id, weaponType: w.type, targetId: t.id,
      from: { x: c.x, y: c.y }, to: { x: tx, y: ty }, speed, firedAt: world.time, arrivesAt: world.time + flight, hit, chance: odds.chance, huge,
      // fixed at fire time for the shield and hull rolls on arrival: the weapon's impact and preferred range, and the distance
      // between shooter and target as they were when the shot left (never recomputed from later positions)
      impact: def.impact, prefRange: def.preferredRange, dist: odds.dist
    };
    world.projectiles.push(p);
    c.energy = Math.max(0, c.energy - cost);
    world.shotLog.push({ tick: world.tick, shooterId: c.id, targetId: t.id, shooterTeam: c.team });
    c.debuffs = STS.rules.addShotDebuff(c.debuffs, def, world.time);                // this shot's own visibility stack on the shooter (8.8.2)
    w.cooldown = def.cooldown; w.state = 'cooldown'; w.aimed = true;
    world.events.emit('ShotFired', {
      projectileId: p.id, shooterId: c.id, weaponId: w.id, weaponType: w.type, targetId: t.id, hit, chance: odds.chance,
      visibility: odds.visibility, dist: odds.dist, from: p.from, to: p.to, arrivesAt: p.arrivesAt, hugeMiss: huge
    });
  }

  /** Pre-step: the shot log keeps the last rules.energy.shotLogSeconds (DECISIONS D15). Records are in the order of firing. */
  function pruneShotLog(world) {
    const keep = Math.round(STS.data.rules.energy.shotLogSeconds / world.dt);
    while (world.shotLog.length && world.tick - world.shotLog[0].tick > keep) world.shotLog.shift();
  }
  sim.preSteps.push(pruneShotLog);

  /** One tick for every weapon, in craft order and then weapon order. */
  function stepWeapons(world) {
    const dt = world.dt;
    for (const c of world.crafts) {
      if (c.debuffs.length) { const kept = STS.rules.pruneDebuffs(c.debuffs, world.time); if (kept.length !== c.debuffs.length) c.debuffs = kept; }
      if (!canAct(world, c) || c.jump) continue;                                           // a jumping craft cannot aim or fire (9.2); jump is not part of canAct
      for (const w of c.weapons) {
        const def = STS.data.weapons[w.type];
        if (w.target) {
          const t = world.byId.get(w.target);
          if (!t || t.condition === 'destroyed') {                                  // a damaged target stays valid; only destroyed ones are dropped
            world.events.emit('TargetLost', { shooterId: c.id, weaponId: w.id, targetId: w.target });
            w.target = null; w.aimRemaining = 0; w.aimed = false;
            if (w.state === 'aiming' || w.state === 'ready') w.state = 'idle';
          }
        }
        const usable = sim.weaponUsable(c, w);                                      // switched off or being switched (energy.js)
        if (!usable && (w.state === 'aiming' || w.state === 'ready')) { w.state = 'idle'; w.aimRemaining = 0; }   // the aim is lost, the target kept
        if (!usable) w.aimed = false;                                               // also during a cooldown
        if (w.state === 'cooldown') { w.cooldown -= dt; if (w.cooldown <= EPS) { w.cooldown = 0; w.state = w.aimed ? 'ready' : 'idle'; } }
        else if (w.state === 'aiming') { w.aimRemaining -= dt; if (w.aimRemaining <= EPS) { w.aimRemaining = 0; w.state = 'ready'; } }
        if (!usable) continue;                                                      // its cooldown still ran
        if (w.state === 'idle' && w.target) startAim(world, c, w, def);
        if (w.state === 'ready') tryFire(world, c, w, def);
      }
    }
  }

  /** Projectiles that reach their end point by now arrive, in the order they were fired. Shots in flight are unaffected by the death of
      their shooter or target (they were fired); the event says whether the target was still alive. */
  function stepProjectiles(world) {
    if (!world.projectiles.length) return;
    const flying = [];
    for (const p of world.projectiles) {
      if (p.arrivesAt <= world.time + EPS) {
        const t = world.byId.get(p.targetId);
        world.events.emit('ProjectileArrived', { projectileId: p.id, shooterId: p.shooterId, weaponId: p.weaponId, targetId: p.targetId, hit: p.hit, x: p.to.x, y: p.to.y, targetAlive: t.condition !== 'destroyed' });
        sim.resolveArrival(world, p);                                              // shield roll, then hull roll (damage.js)
      } else flying.push(p);
    }
    world.projectiles = flying;
  }

  /** Where a projectile is at simulated time `time` (clamped to its flight). The view uses it to draw. */
  function projectilePosition(p, time) {
    const f = p.arrivesAt > p.firedAt ? Math.min(1, Math.max(0, (time - p.firedAt) / (p.arrivesAt - p.firedAt))) : 1;
    return { x: p.from.x + (p.to.x - p.from.x) * f, y: p.from.y + (p.to.y - p.from.y) * f };
  }

  Object.assign(sim, { visibilityOf, shotOdds, disarm, holdReason, holdsFire, enemyTarget, assignTarget, clearTarget, stepWeapons, stepProjectiles, projectilePosition });
})(typeof globalThis !== 'undefined' ? globalThis : window);
