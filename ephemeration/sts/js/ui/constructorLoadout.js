/* Constructor, Ship loadout tab: a complete ship type (hull geometry, size class, stats, equipment, orders). STS.ui.loadoutTab -> unmount. */
(function () {
  'use strict';
  const { h } = STS.ui;

  STS.ui.loadoutTab = (body, state, open, geometry) => {
    const B = STS.blueprint, D = STS.data, L = D.behaviour, classes = D.view.classes;
    const preset = id => {
      const u = D.hulls[id];
      return B.make('loadout', u.name, { slots: u.slots, cost: u.cost, integrity: u.integrity, visibility: u.visibility, crossingTime: u.crossingTime, jumpRange: u.jump.rangeFrac, jumpPrep: u.jump.prepTime,
        hullSize: u.composition.hull, reactorSize: u.composition.internals[0].size, dangerSmall: u.dangerZone.small, dangerLarge: u.dangerZone.large,
        cls: u.model.cls, blocks: B.fromSpec(u.name, STS.shipModel.shipSpec(id)).blocks, equipment: ['small_cannon'], config: {} });
    };
    let doc = state.doc || preset('firefly'), history = state.history || [], closePreview = null, message = '';
    const panel = h('div', { class: 'ctor-panel ctor-pick' });
    body.append(panel);
    const change = fn => { history.push(JSON.stringify(doc)); if (history.length > 100) history.shift(); message = ''; fn(); draw(); };
    const fail = text => { message = text; draw(); };
    const btn = (label, onclick, cls) => h('button', { type: 'button', class: 'btn btn-sm ' + (cls || ''), onclick }, label);
    const choice = (label, value, options, set) => {
      const s = h('select', { onchange: () => change(() => set(s.value)) }, options.map(([v, t]) => h('option', { value: v }, t)));
      s.value = value;
      return h('label', null, label, s);
    };
    const number = (label, value, lo, hi, set) => {
      const input = h('input', { type: 'number', step: 'any', min: String(lo), max: String(hi), value, onchange: () => {
        const v = input.valueAsNumber;
        if (!(v >= lo && v <= hi)) return fail(label + ' must be from ' + lo + ' to ' + hi + '.');
        set(v);
      } });
      return h('label', null, label, input);
    };
    const picker = read => {
      const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: () => {
        const f = file.files[0]; file.value = '';
        if (!f) return;
        if (f.size > 1024 * 1024) return fail('The file is too large (limit 1 MB).');
        f.text().then(text => { const r = B.parse(text); if (r.ok) read(r.doc); else fail(r.error); }, () => fail('The file could not be read.'));
      } });
      return file;
    };
    const loadoutFile = picker(d => d.type === 'loadout' ? change(() => { doc = d; }) : open(d));
    const hullFile = picker(d => d.type === 'ship' ? change(() => { doc.blocks = d.blocks; }) : fail('This is not a hull geometry file.'));
    const download = () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2) + '\n'], { type: 'application/json' }));
      const a = h('a', { href: url, download: (doc.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'loadout') + '.json' }); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    };
    function draw() {
      const name = h('input', { type: 'text', maxlength: '60', value: doc.name, onchange: () => change(() => { doc.name = name.value.slice(0, 60) || 'Ship'; }) });
      const jumps = h('input', { type: 'checkbox', onchange: () => change(() => { doc.config.jumps = jumps.checked; }) });
      jumps.checked = doc.config.jumps;
      const fits = Object.keys(D.equipment).filter(id => B.gearOk(doc.slots, doc.equipment.concat(id)));
      const undo = btn('Undo', () => { doc = JSON.parse(history.pop()); message = ''; draw(); });
      undo.disabled = !history.length;
      const stat = ([k, [lo, hi, label]]) => number(label, doc[k], lo, hi, v => {
        if (k === 'slots' && !(Number.isInteger(v) && B.gearOk(v, doc.equipment))) return fail('Slots must be a whole number that holds the equipment. Remove equipment first.');
        change(() => { doc[k] = v; });
      });
      panel.replaceChildren(h('label', null, 'Ship name', name),
        h('div', { class: 'ctor-row' }, btn('Download JSON', download, 'btn-primary'), btn('Load JSON', () => loadoutFile.click()), loadoutFile, undo),
        h('p', { class: 'ctor-msg bad', role: 'status' }, message),
        choice('Start from', '', [['', 'Choose…'], ['firefly', 'Firefly'], ['mole', 'Mole']], v => { if (v) doc = preset(v); }),
        h('p', { class: 'ctor-label' }, 'Hull geometry: ' + doc.blocks.length + ' shapes'),
        h('div', { class: 'ctor-row' }, btn('Load hull JSON', () => hullFile.click()), hullFile,
          btn('Use Hull geometry tab', () => { const g = geometry(); if (g) change(() => { doc.blocks = JSON.parse(JSON.stringify(g.blocks)); }); else fail('Nothing is built on the Hull geometry tab yet.'); }),
          btn('Preview', () => { closePreview = STS.ui.shipPreview(doc); })),
        choice('Size class', String(doc.cls), classes.names.map((n, i) => [String(i), n + ' (diameter ' + classes.od[i] + ')']), v => { doc.cls = Number(v); }),
        h('div', { class: 'ctor-add' }, Object.entries(B.STATS).map(stat)),
        h('p', { class: 'ctor-label' }, 'Default equipment (click to remove)'),
        h('div', { class: 'ctor-row' }, doc.equipment.map((id, i) => btn(D.equipment[id].name + ' ×', () => change(() => { doc.equipment.splice(i, 1); })))),
        fits.length ? choice('Add default equipment', '', [['', 'Choose…']].concat(fits.map(id => [id, D.equipment[id].name])), v => { if (v) doc.equipment.push(v); }) : '',
        ...['targeting', 'firing', 'movement', 'commands'].map(k => choice(L.labels[k].title, doc.config[k], L[k].map(v => [v, L.labels[k].options[v].label]), v => { doc.config[k] = v; })),
        number('Hit chance X %', doc.config.fireThreshold, 1, 100, v => change(() => { doc.config.fireThreshold = v; })),
        h('label', { class: 'ctor-check' }, jumps, L.jumpsLabel.title));
    }
    draw();
    return () => { state.doc = doc; state.history = history; if (closePreview) closePreview(); };
  };
})();
