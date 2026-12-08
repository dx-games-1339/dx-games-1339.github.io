/* Placeholder screens: Coming Soon (spec 3.2) and a stub for Match Deployment (built in step 6). */
(function () {
  'use strict';
  const { h } = STS.ui;
  const back = () => h('a', { class: 'btn btn-link', href: '#/menu' }, 'Back to menu');

  const COMING = {
    demo: 'Demo',
    glossary: 'Glossary',
    test3d: '3D Testing Scene'
  };

  STS.registerScreen('coming', {
    className: 'stub',
    mount(el, [key]) {
      const name = COMING[key];
      if (!name) { STS.navigate('/menu'); return; }
      el.append(h('h1', null, name), h('p', { class: 'soon' }, 'Coming Soon'), back());
      return name;
    }
  });

  // Match deployment: a stub until step 6. It already reads the launched fleets from STS.state.fleets.
  STS.registerScreen('deploy', {
    title: 'Deployment',
    className: 'stub',
    mount(el) {
      const m = STS.state.match, f = STS.state.fleets;
      if (!m || !f) { STS.navigate('/lobby'); return; }     // nothing launched yet
      const map = STS.data.maps.byId[m.mapId];
      el.append(
        h('h1', null, 'Deployment'),
        h('p', null, 'Placing fleets on the battlefield arrives in step 6.'),
        h('p', null, map.name + '. ' + m.players.map(p => p.name + ': ' + (p.kind === 'ai' ? 'fleet built automatically (step 15)' : f[p.id].length + ' craft')).join('. ') + '.'),
        h('a', { class: 'btn btn-link', href: '#/lobby' }, 'Back to fleet lobby'),
        back());
    }
  });
})();
