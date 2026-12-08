/* Rules tests: every worked example and boundary from the spec. Runs in the browser (tests.html) or in Node.
   Each test is a statement the spec makes. "Spec notes" at the bottom record places where the spec contradicts itself. */
(function (root) {
  'use strict';
  const STS = root.STS, R = () => STS.rules, DATA = () => STS.data;
  const results = [];
  let group = '';
  const record = (ok, name, detail) => results.push({ group, ok, name, detail: ok ? '' : detail });
  const t = (name, fn) => { try { const d = fn(); record(d === undefined || d === true, name, String(d)); } catch (e) { record(false, name, e.message); } };
  const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol || ('expected ' + b + ', got ' + a);
  const eq = (a, b) => a === b || ('expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a));
  const g = name => { group = name; };

  // In Node, load the step 3 modules too, so the documented test command keeps working unchanged.
  if (typeof require === 'function' && typeof module !== 'undefined') {
    if (!root.STS.data.maps) require('../data/maps.js');
    if (!root.STS.matchConfig) require('../sim/match.js');
    if (!root.STS.fleet) require('../sim/fleet.js');
  }

  function run() {
    results.length = 0;
    const H = DATA().hulls, W = DATA().weapons, S = DATA().shields, r = R();
    const sc = W.small_cannon, mc = W.medium_cannon;

    g('8.5 Distance accuracy');
    t('100% up to half the preferred range', () => near(r.distanceAccuracy(250, 500), 100));
    t('at the preferred range: 100 - 60 x 0.5 = 70%', () => near(r.distanceAccuracy(500, 500), 70));
    t('at twice the preferred range: 10%', () => near(r.distanceAccuracy(1000, 500), 10));
    t('beyond twice the range: 10%', () => near(r.distanceAccuracy(3000, 500), 10));
    t('continuous just above half range', () => near(r.distanceAccuracy(250.001, 500), 100, 0.01));

    g('8.6 Visibility accuracy');
    t('Firefly (1000) vs Small Cannon: 50%', () => near(r.visibilityAccuracy(1000, sc.preferredVisibility), 50));
    t('Mole (1700) vs Medium Cannon: 50%', () => near(r.visibilityAccuracy(1700, mc.preferredVisibility), 50));
    t('at or above the preferred value: 100%', () => near(r.visibilityAccuracy(5000, 2000), 100));

    g('8.7 Final hit probability');
    t('is the lower of distance and visibility', () => near(r.hitChance(250, 1000, sc), 50));
    t('close range cannot fix poor visibility; distance cannot be fixed by visibility', () => near(r.hitChance(1000, 9999, sc), 10));
    t('100% when both are satisfied', () => near(r.hitChance(250, 2500, sc), 100));
    t('hit roll: a roll below the chance hits', () => r.rollHits(70, 69.9) && !r.rollHits(70, 70));
    t('range limit: Small Cannon cannot fire past 2000', () => r.inRange(2000, sc) && !r.inRange(2000.1, sc));

    g('8.2 Aiming');
    t('Small Cannon: 6 to 10 s', () => near(r.aimTime(sc, 0), 6) && near(r.aimTime(sc, 1), 10) && near(r.aimTime(sc, 0.5), 8));
    t('Medium Cannon: 9 to 15 s', () => near(r.aimTime(mc, 0), 9) && near(r.aimTime(mc, 1), 15));
    t('Reactor Bloom +25% multiplies the time', () => near(r.aimTime(sc, 0.5, 1.25), 10));

    g('8.8 Visibility');
    t('two 20% debuffs: 1000 x 1.2 x 1.2 = 1440', () => near(r.visibility(1000, [{ amount: .2, firedAt: 0 }, { amount: .2, firedAt: 0 }], 0), 1440));
    t('full strength for 10 s', () => near(r.debuffStrength(.4, 10), .4));
    t('halfway through the 20 s decay (t = 20 s): half', () => near(r.debuffStrength(.4, 20), .2));
    t('gone after 30 s', () => near(r.debuffStrength(.4, 30), 0) && near(r.debuffStrength(.4, 99), 0));
    t('debuffs expire independently', () => near(r.visibility(1000, [{ amount: .2, firedAt: 0 }, { amount: .4, firedAt: 25 }], 30), 1000 * 1 * 1.4));
    t('every shot adds its own stack: 10 Small Cannon shots = 1000 x 1.2^10', () => {
      let d = []; for (let i = 0; i < 10; i++) d = r.addShotDebuff(d, sc, i * 0.5);
      return eq(d.length, 10) === true && near(r.visibility(1000, d, 4.5), 1000 * Math.pow(1.2, 10), 1e-6);
    });
    t('a repeated shot never refreshes an older stack', () => {
      let d = r.addShotDebuff([], sc, 0); d = r.addShotDebuff(d, sc, 25);
      return near(r.visibility(1000, d, 25), 1000 * 1.2 * (1 + 0.2 * 0.25), 1e-6);   // first stack at 15 s old = 25% left
    });
    t('stacks of different weapons compound too (Small + Medium: 1.2 x 1.4)', () => near(r.visibility(1000, r.addShotDebuff(r.addShotDebuff([], sc, 0), mc, 0), 0), 1680));
    t('pruning removes only stacks older than 30 s', () => eq(r.pruneDebuffs([{ amount: .2, firedAt: 0 }, { amount: .2, firedAt: 10 }], 35).length, 1));
    t('extra multipliers (Reactor Bloom +50%)', () => near(r.visibility(1000, [], 0, [1.5]), 1500));

    g('8.9.6 Shield penetration at preferred range, no deflections');
    const pen = (w, s) => r.penetrationChance(w.impact, s.strength, 0, w.preferredRange, w.preferredRange);
    t('Small Cannon vs Small Shield: 10%', () => near(pen(sc, S.small_shield), 10));
    t('Small Cannon vs Medium Shield: 5%', () => near(pen(sc, S.medium_shield), 5));
    t('Medium Cannon vs Small Shield: 95%', () => near(pen(mc, S.small_shield), 95));
    t('Medium Cannon vs Medium Shield: 30%', () => near(pen(mc, S.medium_shield), 30));

    g('8.9.3 and 8.9.4 Degradation and distance');
    t('degradation penalties 0, 30, 60, 90, then capped', () => [0, 1, 2, 3, 7].map(r.degradationPenalty).join() === '0,30,60,90,90');
    t('Medium Cannon vs Medium Shield after 1 deflection: 60%', () => near(r.penetrationChance(240, 200, 1, 750, 750), 60));
    t('no distance penalty from 75% of the preferred range outward', () => near(r.distancePenalty(562.5, 750), 0) && near(r.distancePenalty(900, 750), 0));
    t('full 30-point penalty at point blank', () => near(r.distancePenalty(0, 750), 30));
    t('halfway to 75% range: 15 points', () => near(r.distancePenalty(281.25, 750), 15));
    t('point blank adds 30 after the 5% floor: Small vs Medium shield = 35%', () => near(r.penetrationChance(110, 200, 0, 0, 500), 35));
    t('capped at 95%', () => near(r.penetrationChance(240, 110, 3, 0, 750), 95));

    g('8.9.7 Shield integrity loss');
    t('Small vs Small, deflected: 110 x 0.25 x 1 = 27.5', () => near(r.shieldIntegrityLoss(110, 110, false), 27.5));
    t('Small vs Small, penetrated: 55', () => near(r.shieldIntegrityLoss(110, 110, true), 55));
    t('Medium vs Medium, deflected: 240 x 0.25 x 1.2 = 72', () => near(r.shieldIntegrityLoss(240, 200, false), 72));
    t('Medium vs Medium, penetrated: 144', () => near(r.shieldIntegrityLoss(240, 200, true), 144));

    g('8.9.8 Depletion and resolution');
    t('a deflection that takes the last integrity still deflects, then the shield is depleted', () => {
      let sh = { ...r.newShieldState(S.small_shield), integrity: 10 };
      const a = r.resolveShieldHit(sh, { impact: 110, dist: 500, prefRange: 500, roll: 99 });
      if (a.result !== 'deflected' || a.shield.integrity !== 0) return 'first shot: ' + a.result + ' ' + a.shield.integrity;
      const b = r.resolveShieldHit(a.shield, { impact: 110, dist: 500, prefRange: 500, roll: 99 });
      return eq(b.result, 'bypass');
    });
    t('a deflection counts towards degradation; a penetration does not', () => {
      const s0 = r.newShieldState(S.medium_shield);
      const d = r.resolveShieldHit(s0, { impact: 240, dist: 750, prefRange: 750, roll: 99 });   // chance 30, roll 99: deflected
      const p = r.resolveShieldHit(s0, { impact: 240, dist: 750, prefRange: 750, roll: 0 });    // roll 0: penetrated
      return d.result === 'deflected' && d.shield.deflections === 1 && p.result === 'penetrated' && p.shield.deflections === 0 || 'wrong counters';
    });
    t('resolveShieldHit does not change its input', () => {
      const s0 = r.newShieldState(S.small_shield); r.resolveShieldHit(s0, { impact: 110, dist: 500, prefRange: 500, roll: 0 });
      return s0.integrity === 100 && s0.deflections === 0 || 'input changed';
    });

    g('8.9.9 Shield regeneration');
    const dmg = { ...r.newShieldState(S.small_shield), integrity: 50, deflections: 2 };
    t('nothing before 30 s without hits', () => near(r.stepShieldRegen(dmg, 10, 1).integrity, 50));
    t('1 per second after 30 s', () => near(r.stepShieldRegen(dmg, 30, 1).integrity, 51));
    t('a step crossing the 30 s mark regenerates only its later part', () => near(r.stepShieldRegen(dmg, 29.5, 1).integrity, 50.5));
    t('never above maximum; the deflection counter is unchanged', () => {
      const x = r.stepShieldRegen(dmg, 100, 500);
      return x.integrity === 100 && x.deflections === 2 || 'got ' + JSON.stringify(x);
    });
    t('a depleted shield regenerates too', () => near(r.stepShieldRegen({ ...dmg, integrity: 0 }, 40, 5).integrity, 5));

    g('8.10 Hull outcomes (Disassembled is deprecated: that band gives Damaged)');
    const c = (imp, hp) => r.classifyHullHit(imp, hp);
    t('effective impact range is +-10%', () => near(r.effectiveImpact(110, 0), 99) && near(r.effectiveImpact(110, 1), 121) && near(r.effectiveImpact(110, .5), 110));
    t('ratio below 1: Damaged, integrity kept', () => { const x = c(60, 100); return x.outcome === 'damaged' && x.remaining === 40 && x.band === 'normal' || JSON.stringify(x); });
    t('ratio exactly 1.0: Destroyed', () => eq(c(100, 100).outcome, 'destroyed'));
    t('ratio exactly 1.25: Destroyed', () => eq(c(125, 100).outcome, 'destroyed'));
    t('ratio just above 1.25: Damaged (former Disassembled band)', () => { const x = c(125.01, 100); return x.outcome === 'damaged' && x.band === 'former_disassembled' && x.remaining === 0 || JSON.stringify(x); });
    t('ratio exactly 1.75: Damaged', () => eq(c(175, 100).outcome, 'damaged'));
    t('ratio just above 1.75: Reactor Bloom', () => eq(c(175.01, 100).outcome, 'reactor_bloom'));
    t('Medium Cannon on a fresh Firefly (216 to 264 vs 100): Reactor Bloom', () => eq(c(240 * .9, 100).outcome, 'reactor_bloom') === true && eq(c(240 * 1.1, 100).outcome, 'reactor_bloom'));
    t('Small Cannon on a fresh Firefly: Damaged (99) or Destroyed (100 to 121)', () => eq(c(99, 100).outcome, 'damaged') === true && eq(c(121, 100).outcome, 'destroyed'));
    t('Medium Cannon on a fresh Mole: 216 to 264 vs 180 = 1.2 to 1.47: Destroyed, then Damaged above 1.25', () =>
      eq(c(216, 180).outcome, 'destroyed') === true && eq(c(264, 180).outcome, 'damaged'));
    t('a craft with no integrity left is destroyed by the next hit to the hull', () => eq(c(50, 0).outcome, 'destroyed'));
    t('the ratio uses the integrity BEFORE the hit', () => near(c(40, 80).ratio, 0.5));

    g('9.2 Movement');
    const Dg = 5000;
    t('Firefly crosses the diagonal in 300 s, Mole in 600 s', () => near(r.directSpeed(H.firefly, Dg) * 300, Dg) && near(r.directSpeed(H.mole, Dg) * 600, Dg));
    t('Mole direct speed is half the Firefly', () => near(r.directSpeed(H.mole, Dg), r.directSpeed(H.firefly, Dg) / 2));
    t('jump speed is 0.5 D per second', () => near(r.jumpSpeed(Dg), 2500));
    t('jump ranges: Firefly 0.20 D, Mole 0.40 D', () => near(r.jumpRange(H.firefly, Dg), 1000) && near(r.jumpRange(H.mole, Dg), 2000));
    t('crossover: Firefly 0.152 D, Mole 0.201 D', () => near(r.jumpCrossoverFrac(H.firefly), 0.1510, 0.001) && near(r.jumpCrossoverFrac(H.mole), 0.2007, 0.001));
    t('Firefly: 0.10 D is direct, 0.16 D is jump, 0.25 D is out of jump range', () => {
      const m = d => r.chooseMovement(H.firefly, d * Dg, Dg).mode;
      return m(0.10) === 'direct' && m(0.16) === 'jump' && m(0.25) === 'direct' || [m(.1), m(.16), m(.25)].join();
    });
    t('Mole: 0.15 D is direct, 0.30 D is jump, 0.45 D is out of range', () => {
      const m = d => r.chooseMovement(H.mole, d * Dg, Dg).mode;
      return m(0.15) === 'direct' && m(0.30) === 'jump' && m(0.45) === 'direct' || [m(.15), m(.3), m(.45)].join();
    });
    t('total jump time Tj = Tw + d / Vj', () => near(r.jumpTime(H.firefly, 1000, Dg), 45 + 1000 / 2500));

    g('4 to 6 Fleet building');
    const ff = { hull: 'firefly', equipment: ['small_cannon', 'small_shield'] };
    t('Firefly with Small Cannon + Small Shield: 2 slots, 140 points', () => { const v = r.validateCraft(ff); return v.ok && v.slotsUsed === 2 && v.cost === 140 || JSON.stringify(v); });
    t('ten of them cost 1400 (6.3)', () => eq(r.validateFleet(Array(10).fill(ff), 99999).cost, 1400));
    t('a Medium Shield (3 slots) does not fit a Firefly', () => !r.validateCraft({ hull: 'firefly', equipment: ['medium_shield'] }).ok);
    t('a Mole takes 2 Medium Cannons (4 slots)', () => eq(r.validateCraft({ hull: 'mole', equipment: ['medium_cannon', 'medium_cannon'] }).ok, true));
    t('two shields on one craft are refused (default #5)', () => !r.validateCraft({ hull: 'mole', equipment: ['small_shield', 'small_shield'] }).ok);
    t('more than 10 craft are refused', () => !r.validateFleet(Array(11).fill({ hull: 'firefly', equipment: [] }), 99999).ok);
    t('the 1000 point budget is enforced', () => !r.validateFleet(Array(8).fill(ff)).ok && r.validateFleet(Array(7).fill(ff)).ok);
    t('unknown ids are reported', () => !r.validateCraft({ hull: 'nope', equipment: [] }).ok && !r.validateCraft({ hull: 'mole', equipment: ['laser'] }).ok);

    g('Data sanity (section 12)');
    t('hull and equipment numbers match the balancing summary', () =>
      H.firefly.integrity === 100 && H.mole.integrity === 180 && H.firefly.visibility === 1000 && H.mole.visibility === 1700 &&
      sc.impact === 110 && mc.impact === 240 && sc.cooldown === 3 && mc.cooldown === 6 && S.small_shield.strength === 110 && S.medium_shield.strength === 200 &&
      DATA().rules.thinkCycle === 15 && DATA().rules.commandLifetime === 180 || 'a value differs from section 12');
    t('catalog is frozen', () => Object.isFrozen(DATA().hulls.firefly) || 'not frozen');

    g('3.3 Match configuration');
    const MC = STS.matchConfig, M = DATA().maps, B = DATA().rules.matchBudget;
    t('there is an open-space map of 4000 x 3000 with diagonal 5000', () => { const m = M.byId.open_space; return (m && m.width === 4000 && m.height === 3000 && near(MC.mapDiagonal(m), 5000)) || 'missing or wrong'; });
    t('map ids are unique, sizes positive, default map exists', () => new Set(M.list.map(m => m.id)).size === M.list.length && M.list.every(m => m.width > 0 && m.height > 0 && m.deployDepthFrac > 0 && m.deployDepthFrac < 0.5) && !!M.byId[M.defaultId] || 'bad map data');
    t('maps and opponents are frozen', () => Object.isFrozen(M.list[0]) && Object.isFrozen(DATA().opponents.ai) || 'not frozen');
    t('defaults: open space, Player 2, 1000 points, and they are valid', () => { const d = MC.defaultConfig(); return (d.mapId === 'open_space' && d.opponent === 'human' && d.budget === 1000 && MC.validateMatchConfig(d).ok) || JSON.stringify(d); });
    t('budget: the limits themselves are accepted', () => MC.validateBudget(B.min).ok && MC.validateBudget(B.max).ok || 'limit refused');
    t('budget: just outside the limits is refused', () => !MC.validateBudget(B.min - 1).ok && !MC.validateBudget(B.max + 1).ok || 'accepted');
    t('budget: text is trimmed and parsed', () => eq(MC.validateBudget(' 1500 ').value, 1500));
    t('budget: empty, words, decimals, exponents and negatives are refused', () => ['', '   ', 'abc', '12.5', '1e3', '-500', '0x10', null, undefined, NaN, Infinity].every(v => !MC.validateBudget(v).ok) || 'accepted');
    t('budget: every refusal explains itself', () => ['', 'abc', String(B.min - 1), String(B.max + 1)].every(v => MC.validateBudget(v).error.length > 10) || 'no message');
    t('a valid form builds two players with the same budget', () => {
      const v = MC.validateMatchConfig({ mapId: 'open_space', opponent: 'ai', budget: '1200' });
      return (v.ok && v.match.players.length === 2 && v.match.players[1].kind === 'ai' && v.match.players[0].kind === 'human' &&
        v.match.players.every(p => p.budget === 1200) && v.match.mapId === 'open_space') || JSON.stringify(v);
    });
    t('player 2 as a person is a human player', () => eq(MC.validateMatchConfig({ mapId: 'open_space', opponent: 'human', budget: 1000 }).match.players[1].kind, 'human'));
    t('player ids are unique', () => { const p = MC.validateMatchConfig(MC.defaultConfig()).match.players; return new Set(p.map(x => x.id)).size === p.length || 'duplicate id'; });
    t('unknown map or opponent (including "toString") is refused with a message per field', () => {
      const v = MC.validateMatchConfig({ mapId: 'nowhere', opponent: 'toString', budget: 1000 });
      return (!v.ok && v.errors.mapId && v.errors.opponent && !v.errors.budget && v.match === null) || JSON.stringify(v);
    });
    t('an empty or missing config is refused, not thrown on', () => !MC.validateMatchConfig().ok && !MC.validateMatchConfig({}).ok);
    t('a stored match refills the form with the same values', () => { const c = { mapId: 'close_quarters', opponent: 'ai', budget: 750 }; return JSON.stringify(MC.configFromMatch(MC.validateMatchConfig(c).match)) === JSON.stringify(c) || 'mismatch'; });
    t('no stored match gives the defaults', () => JSON.stringify(MC.configFromMatch(null)) === JSON.stringify(MC.defaultConfig()));
    t('the default budget lies inside the configured limits and matches validateFleet', () => B.min <= DATA().rules.budget && DATA().rules.budget <= B.max || 'outside');

    g('3.4 Fleet lobby: buying and equipping');
    const FL = STS.fleet;
    const buy = (cs, hull, budget, id) => { const r = FL.buyHull(cs, hull, budget, id); if (!r.ok) throw new Error(r.reason); return r.crafts; };
    t('buying a hull adds a craft with default orders and costs its price', () => { const cs = buy([], 'firefly', 1000, 'a'); return (cs.length === 1 && cs[0].hull === 'firefly' && cs[0].equipment.length === 0 && FL.fleetState(cs, 1000).cost === 100 && JSON.stringify(cs[0].config) === JSON.stringify(DATA().behaviour.defaults)) || JSON.stringify(cs); });
    t('functions never change their input', () => { const cs = Object.freeze([Object.freeze({ id: 'a', hull: 'mole', equipment: Object.freeze([]), config: Object.freeze(FL.defaultConfig()) })]); FL.buyHull(cs, 'firefly', 1000, 'b'); FL.addEquipment(cs, 'a', 'small_cannon', 1000); FL.moveCraft(cs, 'a', 1); FL.setBehaviour(cs, 'a', { movement: 'random' }); FL.cloneCraft(cs, 'a', 1000, 'z'); return true; });
    t('a hull the budget cannot cover is refused with a reason', () => { const r = FL.buyHull([], 'mole', 150, 'a'); return (!r.ok && /150/.test(r.reason) && r.crafts.length === 0) || JSON.stringify(r); });
    t('a hull that exactly uses the remaining points is accepted', () => FL.buyHull([], 'mole', 200, 'a').ok);
    t('the 11th craft is refused', () => { let cs = []; for (let i = 0; i < 10; i++) cs = buy(cs, 'firefly', 9999, 'c' + i); const r = FL.buyHull(cs, 'firefly', 9999, 'x'); return (!r.ok && /full/.test(r.reason)) || JSON.stringify(r); });
    t('unknown hull ("toString" included) and duplicate id are refused', () => !FL.buyHull([], 'nope', 1000, 'a').ok && !FL.buyHull([], 'toString', 1000, 'a').ok && !FL.buyHull(buy([], 'firefly', 1000, 'a'), 'firefly', 1000, 'a').ok);
    const c1 = buy([], 'firefly', 1000, 'a');
    t('a Small Cannon and a Small Shield fit a Firefly: 140 points', () => { let cs = FL.addEquipment(c1, 'a', 'small_cannon', 1000).crafts; cs = FL.addEquipment(cs, 'a', 'small_shield', 1000).crafts; return (FL.fleetState(cs, 1000).cost === 140 && RV(cs)) || 'wrong'; });
    function RV(cs) { return r.validateFleet(cs, 1000).ok; }
    t('equipment past the slot limit is refused with the free slot count', () => { const cs = FL.addEquipment(c1, 'a', 'small_cannon', 1000).crafts; const x = FL.canAddEquipment(cs, 'a', 'medium_cannon', 1000); return (!x.ok && /2 slots, 1 free/.test(x.reason)) || JSON.stringify(x); });
    t('a Medium Shield (3 slots) never fits a Firefly', () => !FL.canAddEquipment(c1, 'a', 'medium_shield', 1000).ok);
    t('a second shield is refused', () => { const m = buy([], 'mole', 1000, 'm'); const cs = FL.addEquipment(m, 'm', 'small_shield', 1000).crafts; return !FL.canAddEquipment(cs, 'm', 'small_shield', 1000).ok && !FL.canAddEquipment(cs, 'm', 'medium_shield', 1000).ok; });
    t('equipment the budget cannot cover is refused', () => { const x = FL.canAddEquipment(c1, 'a', 'small_cannon', 110); return !x.ok && /Not enough points/.test(x.reason) || JSON.stringify(x); });
    t('unknown craft or equipment is refused', () => !FL.canAddEquipment(c1, 'zzz', 'small_cannon', 1000).ok && !FL.canAddEquipment(c1, 'a', 'laser', 1000).ok && !FL.canAddEquipment(c1, 'a', 'constructor', 1000).ok);
    t('removing equipment refunds it and frees the slot', () => { let cs = FL.addEquipment(c1, 'a', 'small_cannon', 1000).crafts; cs = FL.removeEquipment(cs, 'a', 0).crafts; return (cs[0].equipment.length === 0 && FL.fleetState(cs, 1000).cost === 100) || 'not removed'; });
    t('removing from a bad index is refused', () => !FL.removeEquipment(c1, 'a', 0).ok && !FL.removeEquipment(c1, 'a', -1).ok && !FL.removeEquipment(c1, 'a', 0.5).ok);
    t('selling a craft refunds hull and equipment', () => { let cs = FL.addEquipment(c1, 'a', 'small_cannon', 1000).crafts; cs = FL.sellCraft(cs, 'a').crafts; return (cs.length === 0 && FL.fleetState(cs, 1000).remaining === 1000) || 'not refunded'; });
    t('a copy keeps equipment and orders, sits behind the original, and is independent of it', () => {
      let cs = FL.addEquipment(buy([], 'firefly', 1000, 'a'), 'a', 'small_cannon', 1000).crafts; cs = buy(cs, 'mole', 1000, 'b');
      cs = FL.setBehaviour(cs, 'a', { movement: 'random' }).crafts;
      const r = FL.cloneCraft(cs, 'a', 1000, 'c'); if (!r.ok) return r.reason;
      const ids = r.crafts.map(x => x.id).join(''), cp = r.crafts[1];
      return (ids === 'acb' && cp.equipment[0] === 'small_cannon' && cp.config.movement === 'random' && cp.equipment !== cs[0].equipment && cp.config !== cs[0].config && FL.fleetState(r.crafts, 1000).cost === 120 + 120 + 200) || ids;
    });
    t('a copy is refused when it does not fit the budget or the fleet', () => !FL.cloneCraft(buy([], 'mole', 250, 'a'), 'a', 250, 'b').ok && !FL.cloneCraft(buy([], 'firefly', 1000, 'a'), 'zzz', 1000, 'b').ok);

    g('7 Command authority: roster order');
    const three = buy(buy(buy([], 'firefly', 1000, 'a'), 'mole', 1000, 'b'), 'firefly', 1000, 'c');
    t('the first craft has authority rank 1; new craft join at the end', () => FL.authorityRank(0) === 1 && three.map(x => x.id).join('') === 'abc');
    t('moving a craft left raises its authority', () => eq(FL.moveCraft(three, 'c', -1).crafts.map(x => x.id).join(''), 'acb'));
    t('moving a craft right lowers its authority', () => eq(FL.moveCraft(three, 'a', 1).crafts.map(x => x.id).join(''), 'bac'));
    t('moving past either end is refused and changes nothing', () => { const l = FL.moveCraft(three, 'a', -1), rr = FL.moveCraft(three, 'c', 1); return (!l.ok && !rr.ok && l.crafts === three) || 'moved'; });

    g('7 Orders');
    t('every default is a valid option', () => FL.validateBehaviour(FL.defaultConfig()).ok);
    t('every listed option is accepted and every option has lobby text', () => ['targeting', 'firing', 'movement', 'commands'].every(k => DATA().behaviour[k].every(o => FL.validateBehaviour(Object.assign(FL.defaultConfig(), { [k]: o })).ok && DATA().behaviour.labels[k].options[o].label && DATA().behaviour.labels[k].options[o].hint)) || 'missing');
    t('setting valid orders changes only those orders', () => { const r = FL.setBehaviour(three, 'b', { targeting: 'random', commands: 'highlight_target' }); const b = r.crafts[1]; return (r.ok && b.config.targeting === 'random' && b.config.commands === 'highlight_target' && b.config.movement === 'charge' && r.crafts[0] === three[0]) || JSON.stringify(r); });
    t('an unknown option is refused and nothing changes', () => { const r = FL.setBehaviour(three, 'b', { targeting: 'toString' }); return (!r.ok && r.crafts === three && !!r.errors.targeting) || JSON.stringify(r); });
    t('unknown keys cannot be smuggled into a craft', () => { const r = FL.setBehaviour(three, 'b', { hull: 'mole', id: 'zzz', evil: 1 }); return r.ok && r.crafts[1].id === 'b' && r.crafts[1].hull === 'mole' && !('evil' in r.crafts[1].config) && !('evil' in r.crafts[1]); });
    t('threshold: 1 and 100 are accepted, 0 and 101 are not', () => FL.parseThreshold(1).ok && FL.parseThreshold('100').ok && !FL.parseThreshold(0).ok && !FL.parseThreshold(101).ok);
    t('threshold: text, decimals, exponents, empty and negatives are refused with a message', () => ['', ' ', 'abc', '12.5', '1e1', '-5', null, NaN].every(v => { const x = FL.parseThreshold(v); return !x.ok && x.error.length > 10; }) || 'accepted');
    t('threshold: " 70 " parses to 70', () => eq(FL.parseThreshold(' 70 ').value, 70));
    t('an invalid threshold is refused and the old value stays', () => { const r = FL.setBehaviour(three, 'a', { fireThreshold: 150 }); return (!r.ok && !!r.errors.fireThreshold && three[0].config.fireThreshold === 50) || JSON.stringify(r); });
    t('a numeric threshold in orders is stored as a number', () => eq(FL.setBehaviour(three, 'a', { firing: 'fire_at_hit_chance', fireThreshold: 65 }).crafts[0].config.fireThreshold, 65));

    g('3.4 Fleet review');
    t('an unarmed craft is flagged', () => FL.fleetWarnings(three).some(w => w.craftId === 'a' && /no weapon/.test(w.text)));
    t('an armed craft is not flagged for weapons', () => !FL.fleetWarnings(FL.addEquipment(c1, 'a', 'small_cannon', 1000).crafts).some(w => /no weapon/.test(w.text)));
    t('responding to target commands with no ally giving them is flagged; adding one clears it', () => {
      let cs = FL.setBehaviour(three, 'b', { targeting: 'respond_to_commands' }).crafts;
      const before = FL.fleetWarnings(cs).some(w => w.craftId === 'b' && /target commands/.test(w.text));
      cs = FL.setBehaviour(cs, 'a', { commands: 'highlight_aggression' }).crafts;
      return (before && !FL.fleetWarnings(cs).some(w => w.craftId === 'b' && /target commands/.test(w.text))) || 'wrong';
    });
    t('a craft cannot satisfy its own command needs', () => { const cs = FL.setBehaviour(FL.setBehaviour(c1, 'a', { targeting: 'respond_to_commands' }).crafts, 'a', { commands: 'highlight_target' }).crafts; return FL.fleetWarnings(cs).some(w => /target commands/.test(w.text)); });
    t('movement commands need an ally with Highlight Cover', () => {
      let cs = FL.setBehaviour(three, 'b', { movement: 'respond_to_commands' }).crafts;
      const before = FL.fleetWarnings(cs).some(w => /movement commands/.test(w.text));
      cs = FL.setBehaviour(cs, 'c', { commands: 'highlight_cover' }).crafts;
      return (before && !FL.fleetWarnings(cs).some(w => /movement commands/.test(w.text))) || 'wrong';
    });
    t('an empty fleet cannot launch; a valid one can', () => !FL.canLaunch([], 1000).ok && FL.canLaunch(c1, 1000).ok);
    t('a fleet over budget cannot launch', () => !FL.canLaunch(three, 300).ok);

    g('3.4 Lobby flow (hot-seat)');
    const mHuman = MC.validateMatchConfig({ mapId: 'open_space', opponent: 'human', budget: 1000 }).match, mAi = MC.validateMatchConfig({ mapId: 'open_space', opponent: 'ai', budget: 1000 }).match;
    t('each player gets a separate empty roster', () => { const l = FL.createLobby(mHuman); return (Object.keys(l.rosters).join() === 'p1,p2' && l.rosters.p1 !== l.rosters.p2 && l.rosters.p1.length === 0 && l.stage === 'build') || JSON.stringify(l); });
    t('against the AI only the human uses the lobby', () => eq(FL.createLobby(mAi).humans.join(), 'p1'));
    t('two humans: confirming player 1 hands over, then player 2 builds, then the match can launch', () => {
      let l = FL.createLobby(mHuman); const a = FL.confirmFleet(l);
      if (a.done || a.lobby.stage !== 'handoff') return 'no handoff';
      l = FL.startNextPlayer(a.lobby); if (l.active !== 1 || l.stage !== 'build') return 'player 2 not building';
      return FL.confirmFleet(l).done || 'not done';
    });
    t('against the AI, confirming goes straight to launch', () => FL.confirmFleet(FL.createLobby(mAi)).done);
    t('startNextPlayer does nothing outside a handoff', () => { const l = FL.createLobby(mHuman); return FL.startNextPlayer(l) === l; });
    t('the lobby key changes when the match changes (a changed match starts a fresh lobby)', () => FL.createLobby(mHuman).key !== FL.createLobby(mAi).key);

    // Spec notes: the spec contradicts itself here. These are findings, not failures; they stay visible so we decide on them.
    g('Spec notes (open findings)');
    const note = (name, text) => results.push({ group, ok: true, note: true, name, detail: text });
    const moleExample = r.validateCraft({ hull: 'mole', equipment: ['medium_cannon', 'medium_shield'] });
    note('6.3 Mole example does not fit', 'Medium Cannon (2) + Medium Shield (3) = ' + moleExample.slotsUsed + ' slots; the Mole has 4. The 300 point example cannot be built.');
    note('6.2 economy targets are unreachable', 'Ten fully equipped Fireflies cost ' + r.validateFleet(Array(10).fill(ff), 1e9).cost + ' (target 1200) and a hull alone costs 100 each. Prices need rebalancing (plan step 15).');
    const second = r.classifyHullHit(65, 40);
    note('8.10.6 example changes with the Disassembled deprecation', 'The spec says the second hit (65 on 40 remaining, ratio ' + second.ratio.toFixed(3) + ') destroys the craft. With the correction that band gives ' + second.outcome + ' with 0 integrity left.');
    return results.slice();
  }

  STS.tests = { run };
})(typeof globalThis !== 'undefined' ? globalThis : window);
