/* Settings (#/settings, main menu): debug mode, frame rate cap, map grid. A change applies and is saved at once (js/core/settings.js). */
(function () {
  'use strict';
  const { h } = STS.ui;

  STS.registerScreen('settings', {
    title: 'Settings',
    className: 'ctor',
    mount(el) {
      const S = STS.settings;
      const hint = (id, text) => h('p', { class: 'hint', id }, text);
      const check = (key, label) => h('label', { class: 'chk' },
        h('input', { type: 'checkbox', id: 'set-' + key, checked: S.get(key), 'aria-describedby': 'set-' + key + '-hint', onchange: e => S.set(key, e.target.checked) }), label);
      const trail = h('select', { id: 'set-idleTrailFade', 'aria-describedby': 'set-idleTrailFade-hint', onchange: e => S.set('idleTrailFade', +e.target.value) },
        STS.TRAIL_FADE_CHOICES.map(v => h('option', { value: v, selected: v === S.get('idleTrailFade') }, v === 1 ? 'Normal' : v + 'x faster')));
      const fps = h('select', { id: 'set-maxFps', 'aria-describedby': 'set-maxFps-hint', onchange: e => S.set('maxFps', +e.target.value) },
        STS.FPS_CHOICES.map(v => h('option', { value: v, selected: v === S.get('maxFps') }, v ? v + ' fps' : 'No cap')));

      const percent = v => Math.round(v * 100) + '%';
      const opacityOut = h('output', { for: 'set-targetArrowOpacity' }, percent(S.get('targetArrowOpacity')));
      const opacity = h('input', { type: 'range', id: 'set-targetArrowOpacity', min: 0, max: 1, step: 0.05, 'aria-describedby': 'set-targetArrows-hint',
        oninput: e => { S.set('targetArrowOpacity', +e.target.value); opacityOut.textContent = percent(+e.target.value); } });
      opacity.value = S.get('targetArrowOpacity');

      const ringOut = h('output', { for: 'set-ringOpacity' }, percent(S.get('ringOpacity')));
      const ring = h('input', { type: 'range', id: 'set-ringOpacity', min: 0, max: 1, step: 0.05, 'aria-describedby': 'set-ringOpacity-hint',
        oninput: e => { S.set('ringOpacity', +e.target.value); ringOut.textContent = percent(+e.target.value); } });
      ring.value = S.get('ringOpacity');

      // ray and ship outline controls, as in the arena; saved as they change
      const tuneGroup = (title, list, reset) => {
        const tune = () => Object.assign({}, S.get('fxTune'));
        const store = (key, value) => { const next = tune(); if (value === null) delete next[key]; else next[key] = value; S.set('fxTune', next); };
        const rows = list.map(([key, label, def, max, top, step]) => {
          const range = h('input', { type: 'range', min: 0, max, step, 'aria-label': label });
          const num = h('input', { type: 'number', min: 0, max: top, step: 'any', 'aria-label': label });
          const show = () => { const saved = tune()[key]; range.value = num.value = saved === undefined ? def : saved; };
          range.addEventListener('input', () => { num.value = range.value; store(key, +range.value); });
          num.addEventListener('input', () => { const v = parseFloat(num.value); if (Number.isFinite(v) && v >= 0) { range.value = Math.min(v, top); store(key, Math.min(v, top)); } });
          show();
          return { key, show, el: h('div', { class: 'ui-fx-row' }, h('span', null, label), range, num) };
        });
        return h('details', null, h('summary', null, title), rows.map(r => r.el),
          h('button', { type: 'button', class: 'btn', onclick: () => rows.forEach(r => { store(r.key, null); r.show(); }) }, reset));
      };

      el.append(h('header', { class: 'ctor-head' }, h('a', { class: 'btn btn-link', href: '#/menu' }, 'Back'), h('h1', null, 'Settings')),
        h('div', { class: 'ctor-body' }, h('div', { class: 'ctor-panel settings-list' },
          h('div', null, check('underConstruction', 'Options under construction'), hint('set-underConstruction-hint', 'Enables the unfinished main menu options: Launch Match, Glossary and 3D Testing Scene.')),
          h('div', null, check('debug', 'Debug'), hint('set-debug-hint', 'Lets you affect craft behaviour during a match. No such controls exist yet.')),
          h('div', null, h('div', { class: 'ctl' }, h('label', { for: 'set-maxFps' }, 'Max FPS'), fps), hint('set-maxFps-hint', 'The highest frame rate of every animated view in the game.')),
          h('div', null, h('div', { class: 'ctl' }, h('label', { for: 'set-idleTrailFade' }, 'Idle engine trail fade'), trail), hint('set-idleTrailFade-hint', 'How fast the trail disappears behind a craft that is standing, damaged, disabled or destroyed.')),
          h('div', null, check('mapGrid', 'Display map grid'), hint('set-mapGrid-hint', 'Floor, border, grid and distance labels on the battle map. When off, craft are shown on black, and the border appears only near a craft or the camera.')),
          h('div', null, check('targetArrows', 'Targeting arrows'), hint('set-targetArrows-hint', 'Arrows on the battle map from each craft to where it is moving and to the enemy it is attacking.')),
          h('div', null, h('div', { class: 'ctl' }, h('label', { for: 'set-targetArrowOpacity' }, 'Targeting arrows opacity'), h('div', null, opacity, ' ', opacityOut))),
          h('div', null, h('div', { class: 'ctl' }, h('label', { for: 'set-ringOpacity' }, 'Ship circle opacity'), h('div', null, ring, ' ', ringOut)), hint('set-ringOpacity-hint', 'The flat circle around every ship. 0% hides it; the circle of the chosen ship stays.')),
          h('div', null, check('idRays', 'Show identification rays'), hint('set-idRays-hint', 'A vertical team-coloured ray on every craft.')),
          h('div', null, check('halos', 'Show ship halos'), hint('set-halos-hint', 'A soft team-coloured glow around every craft.'))),
          tuneGroup('Identification ray settings', STS.view.fxControls.rays, 'Reset ray settings'),
          tuneGroup('Ship outline settings', STS.view.fxControls.halos, 'Reset outline settings')));
    }
  });
})();
