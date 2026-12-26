#!/usr/bin/env node
/* Headless balancing runner. Plays many battles with no screen and prints what happened.
     node tools/balance.js random  [options]            AI fleet against AI fleet, random every match (is the game fair? how long does a fight last? what wins?)
     node tools/balance.js duel --a "<fleet>" --b "<fleet>" [options]   two fixed fleets, sides swapped between matches
     node tools/balance.js economy [options]            price table against the spec targets, then every standard fleet type against every other
     node tools/balance.js budget [--json]               energy budget of reference loadouts (standing still, not hit)
   Options: --matches N (200)  --map ID (open_space)  --budget N (1000)  --seed N (1)  --max-minutes N (25: a draw)  --balance FILE (a Game Balance JSON, e.g. other prices)
            --csv FILE (one row per match)  --json (the summary as JSON)  --quiet
   A fleet: "7 firefly c1_cannon c1_shield ; 2 raptor c1_medium_cannon c1_cannon c1_shield role=scout"
   (groups split by ';': count, hull, equipment, then optional role=). */
'use strict';
const fs = require('fs');
const { load } = require('./load.js');

function parseArgs(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); if (['json', 'quiet', 'help'].includes(k)) o[k] = true; else o[k] = argv[++i]; } else o._.push(a);
  }
  return o;
}
const pct = x => (x * 100).toFixed(1) + '%';
const mmss = s => { const t = Math.round(s); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const f1 = x => x.toFixed(1);

function main() {
  const args = parseArgs(process.argv.slice(2)), cmd = args._[0];
  if (!cmd || args.help || cmd === 'help') { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace('#!/usr/bin/env node\n', '').replace('/* ', '')); return; }
  let balance = null;
  if (args.balance) { try { balance = JSON.parse(fs.readFileSync(args.balance, 'utf8')); } catch (e) { fail('Cannot read the balance file: ' + e.message); } }
  let STS; try { STS = load({ balance }); } catch (e) { fail(e.message); }
  const num = (v, d, name, min) => { if (v === undefined) return d; const n = Number(v); if (!Number.isFinite(n) || n < min) fail('--' + name + ' needs a number of at least ' + min + '.'); return n; };
  const opt = {
    matches: Math.floor(num(args.matches, 200, 'matches', 1)), seed: Math.floor(num(args.seed, 1, 'seed', 0)), budget: Math.floor(num(args.budget, STS.data.rules.budget, 'budget', 1)),
    mapId: args.map || STS.data.maps.defaultId, maxSeconds: num(args['max-minutes'], STS.runner.DEFAULT_MAX_SECONDS / 60, 'max-minutes', 0.1) * 60
  };
  if (!STS.data.maps.byId[opt.mapId]) fail('Unknown map "' + opt.mapId + '". Maps: ' + STS.data.maps.list.map(m => m.id).join(', '));
  if (balance && !args.quiet) console.log('Balance file: ' + (STS.balance.active ? STS.balance.active.name + ' (' + STS.balance.active.changed + ' values changed)' : 'none'));
  if (cmd === 'budget') return budget(STS, args);
  if (cmd === 'random') return random(STS, opt, args);
  if (cmd === 'duel') return duel(STS, opt, args);
  if (cmd === 'economy') return economy(STS, opt, args);
  fail('Unknown command "' + cmd + '". Use random, duel or economy (see --help).');
}
function fail(msg) { console.error(msg); process.exit(1); }

function run(STS, opt, sides, args, label) {
  const t0 = Date.now();
  const out = STS.runner.batch({ mapId: opt.mapId, budget: opt.budget, matches: opt.matches, seed: opt.seed, maxSeconds: opt.maxSeconds, sides });
  out.wall = (Date.now() - t0) / 1000;
  if (args.csv && label !== false) writeCsv(args.csv, out);
  return out;
}
function writeCsv(file, out) {
  const rows = ['match,seed,winner_side,winner_team,reason,seconds,a_craft,a_cost,a_alive,a_value_left,b_craft,b_cost,b_alive,b_value_left'];
  for (const r of out.results) rows.push([r.match, r.seed, r.winnerSide === null ? '' : 'AB'[r.winnerSide], r.winner === null ? '' : r.winner, r.reason, r.time.toFixed(1),
    r.sides[0].craft, r.sides[0].cost, r.sides[0].alive, r.sides[0].valueLeft, r.sides[1].craft, r.sides[1].cost, r.sides[1].alive, r.sides[1].valueLeft].join(','));
  fs.writeFileSync(file, rows.join('\n') + '\n');
  console.log('Wrote ' + out.results.length + ' rows to ' + file);
}

function printSummary(STS, out, names) {
  const s = out.summary, n = s.matches, A = names[0], B = names[1];
  console.log('Matches ' + n + ' on ' + out.spec.mapId + ', budget ' + out.spec.budget + ', seed ' + out.spec.seed + ' (' + out.wall.toFixed(1) + ' s of computing, ' + (out.wall / n * 1000).toFixed(0) + ' ms per match)');
  console.log('Result      ' + A + ' wins ' + s.a + ' | ' + B + ' wins ' + s.b + ' | draws ' + s.draws + ' | stalemates ' + s.stalemates + ' | time cap (draw) ' + s.timeouts);
  console.log('Score       ' + A + ' ' + pct(s.scoreA) + ' (95% ' + pct(s.ciA[0]) + ' to ' + pct(s.ciA[1]) + ')');
  console.log('Zone bias   first zone (team 0) wins ' + s.team0 + ', second zone wins ' + s.team1 + ', score of the first zone ' + pct(s.scoreTeam0) + ' (95% ' + pct(s.ciTeam0[0]) + ' to ' + pct(s.ciTeam0[1]) + ')');
  console.log('Duration    mean ' + mmss(s.time.mean) + ', median ' + mmss(s.time.median) + ', 10% ' + mmss(s.time.p10) + ', 90% ' + mmss(s.time.p90) + ', longest ' + mmss(s.time.max));
  for (const [k, side] of [[A, s.sideA], [B, s.sideB]]) {
    const mix = Object.keys(side.byHull).map(h => f1(side.byHull[h].start) + ' ' + h + ' (' + f1(side.byHull[h].alive) + ' left)').join(', ');
    console.log(k.padEnd(11) + ' ' + f1(side.craft) + ' craft, ' + f1(side.cost) + ' points; ' + mix + '; at the end ' + f1(side.alive) + ' alive, ' + f1(side.armed) + ' armed, ' + f1(side.valueLeft) + ' points left');
    console.log(''.padEnd(11) + ' ' + f1(side.shots) + ' shots, ' + pct(side.hitRate) + ' on target; taken: shield ' + f1(side.shieldHits.deflected) + ' deflected / ' + f1(side.shieldHits.penetrated) + ' penetrated / ' + f1(side.shieldHits.bypass) + ' bypassed, hull hits ' + f1(side.hullHits) + ', reactor hits ' + f1(side.reactorHits) +
      '; outcomes damaged ' + f1(side.outcomes.damaged) + ', disabled ' + f1(side.outcomes.disabled) + ', destroyed ' + f1(side.outcomes.destroyed) + ', bloom ' + f1(side.outcomes.reactor_bloom));
  }
  console.log('Events      per match ' + f1(s.counts.explosions) + ' explosions (' + f1(s.counts.blooms) + ' reactor blooms)');
}

function random(STS, opt, args) {
  const out = run(STS, opt, ['ai', 'ai'], args);
  const report = STS.runner.report(out.results);
  report.wallSecondsPerSimMinute = report.simMinutes ? out.wall / report.simMinutes : 0;       // measured here: the runner has no clock
  if (args.json) { console.log(JSON.stringify({ spec: out.spec, summary: out.summary, report, analysis: STS.runner.analyse(out.results) }, null, 2)); return; }
  printSummary(STS, out, ['AI 1', 'AI 2']);
  printReport(report);
  console.log('\nWhat wins (score of a fleet by the value of one feature; 50% = no effect, draws count half):');
  for (const a of STS.runner.analyse(out.results, 3)) {
    console.log('  ' + a.feature.padEnd(34) + a.buckets.map(b => (+b.lo.toFixed(2)) + '-' + (+b.hi.toFixed(2)) + ': ' + (b.score === null ? 'n/a' : pct(b.score)) + ' (' + b.n + ')').join('   '));
  }
}

function printReport(r) {
  const h = r.hits, c = r.cycles;
  const hit = (name, x) => name + ' ' + pct(x.ofPenetrating) + ' (' + pct(x.ofAll) + ')';
  console.log('\nTime cap    ' + pct(r.capShare) + ' of battles');
  console.log('Hits        ' + h.reached + ' reached a craft, ' + h.deflected + ' deflected, ' + h.penetrating + ' penetrating');
  console.log('            share of penetrating (of all): ' + [hit('damage', h.damaged), hit('disable', h.disabled), hit('destroy', h.destroyed), hit('bloom', h.bloom)].join(', '));
  console.log('Offline     ' + pct(r.offlineShare) + ' of craft were offline at least once');
  console.log('Thinking    ' + c.total + ' cycles, wasted ' + pct(c.wastedShare) + ' (no goal ' + pct(c.noGoalShare) + ', goal with no task ' + pct(c.noTaskShare) + ')');
  for (const [id, g] of Object.entries(c.byGoal).sort((a, b) => b[1].wasted - a[1].wasted)) console.log('            ' + id.padEnd(32) + ' won ' + String(g.won).padStart(7) + ', wasted ' + pct(g.wasted / g.won));
  console.log('Converters  ' + Math.round(r.energyDelivered.perMatch) + ' energy per match, ' + f1(r.energyDelivered.perMinute) + ' per simulated minute');
  console.log('Speed       ' + r.wallSecondsPerSimMinute.toFixed(3) + ' s of computing per simulated minute (all matches, ' + r.simMinutes.toFixed(0) + ' simulated minutes)');
  for (const [title, map] of [['By hull', r.byHull], ['By role', r.byRole]]) {
    console.log('\n' + title.padEnd(20) + ['craft', 'intact', 'damaged', 'disabled', 'destroyed', 'offline', 'score'].map(x => x.padStart(10)).join(''));
    for (const [id, g] of Object.entries(map).sort()) console.log(id.padEnd(20) + String(g.craft).padStart(10) + ['intact', 'damaged', 'disabled', 'destroyed', 'offline', 'score'].map(k => pct(g[k]).padStart(10)).join(''));
  }
}

function duel(STS, opt, args) {
  if (!args.a || !args.b) fail('duel needs --a and --b (see --help).');
  const A = STS.runner.parseFleet(args.a, 'a'), B = STS.runner.parseFleet(args.b, 'b');
  if (!A.ok) fail('--a: ' + A.errors.join(' ')); if (!B.ok) fail('--b: ' + B.errors.join(' '));
  const out = run(STS, opt, [A.roster, B.roster], args);
  if (args.json) { console.log(JSON.stringify({ spec: out.spec, summary: out.summary }, null, 2)); return; }
  console.log('A: ' + STS.runner.describeFleet(A.roster) + ' = ' + STS.runner.rosterCost(A.roster) + ' points');
  console.log('B: ' + STS.runner.describeFleet(B.roster) + ' = ' + STS.runner.rosterCost(B.roster) + ' points');
  printSummary(STS, out, ['A', 'B']);
}

/** The standard fleet types of the economy report: as many identical craft as the budget pays for (at most 10). */
function archetypes(STS, budget) {
  const defs = [
    ['Firefly C1+SH', 'firefly', ['c1_cannon', 'c1_shield']], ['Firefly 2xC1+SH', 'firefly', ['c1_cannon', 'c1_cannon', 'c1_shield']],
    ['Firefly C1M+SH', 'firefly', ['c1_medium_cannon', 'c1_shield']], ['Firefly C1L+SH', 'firefly', ['c1_large_cannon', 'c1_shield']],
    ['Raptor C1M+C1+SH', 'raptor', ['c1_medium_cannon', 'c1_cannon', 'c1_shield']], ['Raptor 4xC1+SH', 'raptor', ['c1_cannon', 'c1_cannon', 'c1_cannon', 'c1_cannon', 'c1_shield']],
    ['Raptor C2M+SH', 'raptor', ['c2_medium_cannon', 'c1_shield']], ['Bastion 2xC1+SH', 'bastion', ['c1_cannon', 'c1_cannon', 'c1_shield']]
  ];
  return defs.map(([name, hull, eq]) => {
    const one = { id: 'x', hull, equipment: eq, config: STS.fleet.defaultConfig() }, unit = STS.rules.validateCraft(one).cost, n = Math.max(1, Math.min(STS.data.rules.maxFleet, Math.floor(budget / unit)));
    return { name, unit, n, roster: Array.from({ length: n }, (_, i) => Object.assign({}, one, { id: 'f' + (i + 1), equipment: eq.slice(), config: STS.fleet.defaultConfig() })) };
  });
}

function economy(STS, opt, args) {
  const H = STS.data.hulls, E = STS.data.equipment;
  console.log('Prices: ' + Object.values(H).map(h => h.name + ' ' + h.cost).concat(Object.values(E).map(e => e.name + ' ' + e.cost)).join(', '));
  const types = archetypes(STS, opt.budget), N = types.length, score = types.map(() => types.map(() => null)), t0 = Date.now();
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const out = STS.runner.batch({ mapId: opt.mapId, budget: opt.budget, matches: opt.matches, seed: STS.runner.mixSeed(opt.seed, i, j), maxSeconds: opt.maxSeconds, sides: [types[i].roster, types[j].roster] });
    score[i][j] = out.summary.scoreA; score[j][i] = 1 - out.summary.scoreA;
  }
  console.log('\nBudget ' + opt.budget + ' on ' + opt.mapId + ', ' + opt.matches + ' matches per pairing, seed ' + opt.seed + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s). Score of the row fleet against the column fleet (draws count half):');
  const short = types.map((t, i) => String.fromCharCode(65 + i));
  console.log(''.padEnd(34) + short.map(s => s.padStart(7)).join('') + '    mean');
  types.forEach((t, i) => {
    const row = score[i].filter(x => x !== null);
    console.log((short[i] + '  ' + t.n + ' x ' + t.name + ' (' + t.n * t.unit + ')').padEnd(34) + score[i].map(x => (x === null ? '-' : Math.round(x * 100) + '%').padStart(7)).join('') + (Math.round(row.reduce((a, b) => a + b, 0) / row.length * 100) + '%').padStart(8));
  });
  if (args.json) console.log(JSON.stringify({ types: types.map(t => ({ name: t.name, count: t.n, unit: t.unit })), score }));
}
function budget(STS, args) {
  const rows = STS.data.sheetLoadouts.map(l => Object.assign({ hull: l.hull, equipment: l.equipment }, STS.rules.energySheet(l.hull, l.equipment)));
  if (args.json) { console.log(JSON.stringify(rows)); return; }
  const n = x => String(Math.round(x * 100) / 100), s = x => x === null ? 'never' : Math.round(x) + ' s';
  console.log('| Hull and equipment | Capacity | Gen /s | Upkeep still / moving | Shots/min paid (full fire) | Full fire to 30% | 30% to 65% |\n|---|---|---|---|---|---|---|');
  for (const r of rows) console.log('| ' + [r.hull + ': ' + r.equipment.join(', ') + (r.cannotFire ? ' (**' + r.cannotFire + ' weapon cannot fire**)' : ''), n(r.energyMax), n(r.generation),
    n(r.upkeepStill) + ' / ' + n(r.upkeepMoving), n(r.paidShotsPerMinute) + ' (' + n(r.fullShotsPerMinute) + ')', s(r.secondsToLow), s(r.rechargeSeconds)].join(' | ') + ' |');
}
main();
