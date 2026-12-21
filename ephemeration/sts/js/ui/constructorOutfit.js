/* Constructor, Loadouts tab: equip an existing ship. Its stats are read only; equipment and orders are chosen here. STS.ui.outfitTab -> unmount. */
(function () {
  'use strict';
  const { h } = STS.ui;

  STS.ui.outfitTab = (body, state, open, custom) => {
    const B = STS.blueprint, D = STS.data, L = D.behaviour;
    /** A loadout for a ship, with every slot empty. */
    const empty = (base, ship) => B.make('outfit', (ship ? ship.name : D.hulls[base].name) + ' loadout', Object.assign({ base, equipment: [], config: {} }, ship ? { ship } : {}));
    let doc = state.doc || empty('firefly'), history = state.history || [], message = '';
    const stage = h('div', { class: 'ctor-stage' }), panel = h('div', { class: 'ctor-panel ctor-side' });
    body.append(stage, panel);
    const stats = () => {
      if (doc.ship) return doc.ship;
      const u = D.hulls[doc.base];
      return { slots: u.slots, cost: u.cost, integrity: u.integrity, visibility: u.visibility, crossingTime: u.crossingTime, jumpRange: u.jump.rangeFrac, jumpPrep: u.jump.prepTime,
        hullSize: u.composition.hull, reactorSize: u.composition.internals[0].size, dangerSmall: u.dangerZone.small, dangerLarge: u.dangerZone.large, cls: u.model.cls };
    };
    const shape = () => ({ blocks: doc.ship ? doc.ship.blocks : B.fromSpec(doc.base, STS.shipModel.shipSpec(doc.base)).blocks });
    let shown = shape();
    const view = STS.ui.shipView(stage, { readOnly: true, doc: () => shown, selected: () => null, mode: () => 'move', sym: () => false, select() {}, remove() {}, showSizes() {}, finish() {} });

    const change = fn => { history.push(JSON.stringify(doc)); if (history.length > 100) history.shift(); message = ''; fn(); draw(); };
    const show = () => { shown = shape(); view.fit(); };
    const fail = text => { message = text; draw(); };
    const btn = (label, onclick, cls) => h('button', { type: 'button', class: 'btn btn-sm ' + (cls || ''), onclick }, label);
    const choice = (label, value, options, set) => {
      const s = h('select', { onchange: () => set(s.value) }, options.map(([v, t]) => h('option', { value: v }, t)));
      s.value = value;
      return h('label', null, label, s);
    };
    const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: () => {
      const f = file.files[0]; file.value = '';
      if (!f) return;
      if (f.size > 1024 * 1024) return fail('The file is too large (limit 1 MB).');
      f.text().then(text => {
        const r = B.parse(text);
        if (!r.ok) return fail(r.error);
        if (r.doc.type === 'outfit') change(() => { doc = r.doc; });
        else if (r.doc.type === 'loadout') change(() => { doc = empty('custom', r.doc); });
        else return open(r.doc);
        show();
      }, () => fail('The file could not be read.'));
    } });
    const download = () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2) + '\n'], { type: 'application/json' }));
      const a = h('a', { href: url, download: (doc.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'loadout') + '.json' }); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    };
    const pickShip = v => {
      if (!v) return;
      let next;
      if (v === 'tab') {
        const d = custom(), r = d && B.parse(JSON.stringify(d));
        if (!r || !r.ok) return fail('Set up a ship on the Custom ships tab first.');
        next = empty('custom', r.doc);
      } else next = empty(v);
      change(() => { doc = next; }); show();
    };
    /** The slot rack (one row per slot, an item is as tall as the slots it takes) and everything that could go into it. */
    function slotViews(total, used) {
      const free = total - used, plural = n => n + (n === 1 ? ' slot' : ' slots');
      const rack = doc.equipment.map((id, i) => {
        const e = D.equipment[id];
        return h('button', { type: 'button', class: 'ctor-slot ' + e.type, style: 'min-height:' + (e.slots * 2.6 + (e.slots - 1) * 0.25) + 'rem',
          'aria-label': 'Remove ' + e.name, onclick: () => change(() => { doc.equipment.splice(i, 1); }) },
          h('span', null, e.name, h('small', null, plural(e.slots))), h('span', { 'aria-hidden': 'true' }, '×'));
      }).concat(Array.from({ length: free }, () => h('div', { class: 'ctor-slot empty' }, 'Empty slot')));
      const shop = (title, type) => [h('p', { class: 'ctor-label' }, title), Object.entries(D.equipment).filter(([, e]) => e.type === type).map(([id, e]) => {
        const fits = B.gearOk(total, doc.equipment.concat(id));
        const why = fits ? '' : e.slots > free ? 'Needs ' + plural(e.slots) + ', ' + free + ' free' : 'Shield limit reached';
        const b = h('button', { type: 'button', class: 'ctor-item ' + type, onclick: () => change(() => { doc.equipment.push(id); }) },
          h('span', null, e.name, h('small', null, why || 'Cost ' + e.cost)),
          h('span', { class: 'ctor-pips', role: 'img', 'aria-label': plural(e.slots) }, Array.from({ length: e.slots }, () => h('i'))));
        b.disabled = !fits;
        return b;
      })];
      return [h('p', { class: 'ctor-slothead' }, h('strong', null, 'Slots'), h('span', null, used + ' of ' + total + ' used')),
        h('div', { class: 'ctor-rack' }, rack), ...shop('Add a weapon', 'weapon'), ...shop('Add a shield', 'shield')].flat();
    }

    function draw() {
      const s = stats(), used = doc.equipment.reduce((n, id) => n + D.equipment[id].slots, 0);
      const name = h('input', { type: 'text', maxlength: '60', value: doc.name, onchange: () => change(() => { doc.name = name.value.slice(0, 60) || 'Loadout'; }) });
      const jumps = h('input', { type: 'checkbox', onchange: () => change(() => { doc.config.jumps = jumps.checked; }) });
      jumps.checked = doc.config.jumps;
      const undo = btn('Undo', () => { doc = JSON.parse(history.pop()); message = ''; draw(); show(); });
      undo.disabled = !history.length;
      panel.replaceChildren(h('label', null, 'Loadout name', name),
        h('div', { class: 'ctor-row' }, btn('Download JSON', download, 'btn-primary'), btn('Load ship or loadout JSON', () => file.click()), file, undo),
        h('p', { class: 'ctor-msg bad', role: 'status' }, message),
        choice('Change ship (empties the slots)', '', [['', 'Choose…'], ['firefly', 'Firefly'], ['mole', 'Mole'], ['tab', 'From Custom ships tab']], pickShip),
        h('p', { class: 'ctor-label' }, 'Ship: ' + (doc.ship ? doc.ship.name : D.hulls[doc.base].name) + ', ' + D.view.classes.names[s.cls]),
        h('ul', { class: 'ctor-label' }, Object.entries(B.STATS).map(([k, [, , label]]) => h('li', null, label + ': ' + s[k]))),
        ...slotViews(s.slots, used),
        ...['targeting', 'firing', 'movement', 'commands'].map(k => choice(L.labels[k].title, doc.config[k], L[k].map(v => [v, L.labels[k].options[v].label]), v => change(() => { doc.config[k] = v; }))),
        (() => {
          const x = h('input', { type: 'number', min: '1', max: '100', value: doc.config.fireThreshold, onchange: () => {
            const v = x.valueAsNumber;
            if (v >= 1 && v <= 100) change(() => { doc.config.fireThreshold = v; }); else fail('Hit chance X must be from 1 to 100.');
          } });
          return h('label', null, 'Hit chance X %', x);
        })(),
        h('label', { class: 'ctor-check' }, jumps, L.jumpsLabel.title));
    }
    draw(); view.fit();
    return () => { state.doc = doc; state.history = history; view.dispose(); };
  };
})();
