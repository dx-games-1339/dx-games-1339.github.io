/* Loads the simulation (no screens, no three.js) into Node and returns the STS namespace.
   Same order as sts/index.html. load({ balance }) applies a balance file (the JSON of the Game Balance screen) the way the browser does:
   it is offered to balance.js as the stored file, so it is validated first and a bad file stops the run with the reason.
   One balance per process (Node caches modules). */
'use strict';
const path = require('path');
const SRC = path.join(__dirname, '..', 'sts', 'js');

function load(opts) {
  const o = opts || {};
  if (globalThis.STS && globalThis.STS.runner) {
    if (o.balance) throw new Error('The simulation is already loaded; one balance file per process.');
    return globalThis.STS;
  }
  if (o.balance) {
    const text = JSON.stringify(o.balance);
    globalThis.localStorage = { getItem: k => k === 'sts.balance' ? text : null, setItem() {}, removeItem() {} };
  }
  const req = f => require(path.join(SRC, f));
  req('data/catalog.js'); req('data/maps.js'); req('data/balance.js'); req('data/decisions.js'); req('data/demo-scenario.js');
  if (o.balance && STS.balance.loadError) throw new Error('The balance file was refused: ' + STS.balance.loadError);
  for (const f of ['sim/rules.js', 'sim/match.js', 'sim/fleet.js', 'sim/mapdef.js', 'view/shipModel.js', 'sim/blueprint.js', 'sim/scenario.js', 'sim/deploy.js', 'sim/ai.js', 'sim/demo.js', 'sim/world.js', 'sim/weapons.js',
    'sim/environment.js', 'sim/damage.js', 'sim/energy.js', 'sim/converter.js', 'sim/actions.js', 'sim/jump.js', 'sim/think-clock.js', 'sim/mind/core.js', 'sim/mind/config.js', 'sim/mind/state.js', 'sim/mind/markers.js', 'sim/mind/inputs-craft.js', 'sim/mind/inputs-spatial.js', 'sim/mind/think.js', 'sim/mind/tasks.js', 'sim/mind/plans-move.js', 'sim/mind/plans-attack.js', 'sim/mind/plans-marker.js', 'sim/mind/role-frontline.js', 'sim/mind/role-skirmisher.js', 'sim/mind/role-detachment.js', 'sim/mind/role-supply.js', 'sim/mind/role-screening.js', 'sim/mind/run.js', 'sim/mind/orders.js', 'sim/mind/catalogue.js', 'sim/mind/validate.js', 'sim/role-library.js', 'sim/role-draft.js', 'sim/observe.js', 'sim/describe-actions.js', 'sim/mind/describe.js', 'sim/combat-view.js', 'sim/clock.js', 'sim/runner.js']) req(f);
  delete globalThis.localStorage;
  return globalThis.STS;
}
module.exports = { load };
