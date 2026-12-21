/* Play scenario (menu): pick a scenario JSON, then go to the combat screen. */
(function () {
  'use strict';
  const { h } = STS.ui;
  STS.registerScreen('scenario', {
    title: 'Play scenario',
    className: 'ctor',
    mount(el) {
      STS.resetSession();
      let alive = true;
      this.unmount = () => { alive = false; };
      const msg = h('p', { class: 'ctor-msg bad', role: 'alert' });
      const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: () => {
        const f = file.files[0]; file.value = '';
        if (!f) return;
        if (f.size > 1024 * 1024) { msg.textContent = 'The file is too large (limit 1 MB).'; return; }
        f.text().then(text => {
          if (!alive) return;
          const r = STS.blueprint.parse(text);
          if (!r.ok || r.doc.type !== 'scenario') { msg.textContent = r.ok ? 'This is not a scenario file. Download one from the Scenario tab of the Constructor.' : r.error; return; }
          try { STS.state.battle = STS.scenario.createBattle(r.doc); } catch (e) { msg.textContent = e.message; return; }
          STS.navigate('/combat');
        }, () => { msg.textContent = 'The file could not be read.'; });
      } });
      el.append(h('div', { class: 'ctor-panel ctor-pick' }, h('h1', null, 'Play scenario'),
        h('button', { type: 'button', class: 'btn btn-primary', onclick: () => file.click() }, 'Load scenario JSON'), file, msg,
        h('a', { class: 'btn btn-link', href: '#/menu' }, 'Back to menu')));
    }
  });
})();
