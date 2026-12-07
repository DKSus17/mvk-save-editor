// Vehículos: Garaje, Taller 3D and Vehículos especiales (engine/garage.py through GET /api/garage and the garage edit).
import {S, L, Lv, esc, nf, toast, modal, closeModal, menu, data, dataReady, draft, garageDraft, bump, api, pill, exp, pills, wait, failed, errText} from './core.js';
import {attach, showCar, control, carInfo, paint, quality, setQuality} from './m3d.js';

const ART = () => window.SG_ART || {vehicles: {}};
const G = () => data('garage');
const cat = () => { const g = G(); return dataReady(g) && g.catalogue ? (g.__cat ||= new Map(g.catalogue.map(m => [m.model, m]))) : new Map(); };
const label = model => { const m = cat().get(model); return m?.label || m?.name || model; };
const carArt = model => { const m = cat().get(model), a = ART().vehicles; const x = m && (a[m.name] || a[model]); return x ? 'art/vehicles/' + x[1] : ''; };
const parked = () => { const g = G(); if (!dataReady(g) || !g.vehicles) return []; const rm = new Set(garageDraft().remove || []); return g.vehicles.filter(v => v.spot != null && !rm.has(v.key || v.spotId)); };
const spotLabel = v => { const g = G(); const sp = dataReady(g) && g.spots?.find(x => x.id === v.spotId); return sp?.label || L('Garaje', 'Garage'); };
const vid = v => v.key || v.spotId;                                   // a car with no record of its own is known by its spot
const props = () => { const g = G(); return dataReady(g) && g.properties ? g.properties : []; };
const gives = () => (garageDraft().properties?.give || []).map(x => String(x).toLowerCase());
const capOf = n => +String(n).slice(-1) || 1;                         // 'garage_03' -> 3 spots
const mainSpots = p => (p.garages || []).filter(x => !x.ambient).reduce((n, x) => n + capOf(x.garage), 0);
// the spots of the garages given in this edit: free at once, as the game lays them out (engine/garage.py _garages)
const plannedSpots = () => { const gv = new Set(gives()), out = [];
  for (const p of props()) if (!p.owned && gv.has(p.id.toLowerCase())) for (const gg of p.garages || []) for (let k = 0; k < capOf(gg.garage); k++)
    out.push({id: `${p.id}:${gg.ambient ? 'ambient:' : ''}${k}`, property: p.id, label: p.label, garage: gg.garage, ambient: gg.ambient, index: k, free: true, experimental: gg.ambient, planned: true});
  return out; };
const freeSpots = () => { const g = G(); if (!dataReady(g) || !g.spots) return []; const taken = new Set((garageDraft().add || []).map(a => a.spot).filter(Boolean));
  return [...g.spots, ...plannedSpots()].filter(x => x.free && !taken.has(x.id)).sort((a, b) => (+!!a.experimental - +!!b.experimental)); };
// what the engine only takes with the experimental switch (model_not_garageable, no_parts_record, experimental_only), as the classic page's gaNeedsExp
const needsExp = m => !!m && !m.special && (m.tag === 'garage_unseen' || !!m.noRecord || !!m.gameBuild);
const freeSpotExp = id => { const g = G(); return !!id && dataReady(g) && [...(g.spots || []), ...plannedSpots()].some(s => s.id === id && s.experimental); };
// a standout (a parked one the engine names in 'standout', or one queued from Special vehicles) shows its own capture and
// name; an ordinary car the catalogue's picture of its model, never a standout's
const standoutOf = (model, preset) => { const g = G(); return preset && dataReady(g) && g.standouts?.find(x => x.model === model && x.preset === preset) || null; };
const pic = v => { const s = standoutOf(v.model, v.standout); return s?.image ? 'art/standouts/' + s.image : carArt(v.model); };
const carName = v => standoutOf(v.model, v.standout)?.name || label(v.model) || v.label;
const total = () => { const g = G(); const gd = garageDraft(); return dataReady(g) && g.vehicles ? g.vehicles.length + (gd.add || []).length - (gd.remove || []).length : 0; };
function tidy() { const gd = garageDraft(); for (const k of Object.keys(gd)) if (Array.isArray(gd[k]) && !gd[k].length) delete gd[k]; if (gd.properties && !gd.properties.give?.length) delete gd.properties; const d = draft(); if (!Object.keys(gd).filter(k => k !== 'experimental').length) delete d.garage; }
// a car added without a plate of its own gets a funny one: 3 letters, the state emblem, 3 letters (the game takes 6)
const FUN_PLATES = 'ACE KID|BAD BOY|BAD LUK|BIG BOY|BIG DAD|BIG SIS|CAT MOM|DAD JOK|EZ WIN|FAT CAT|FLY HGH|FUN RUN|GET OUT|GOT CAR|HOT DOG|HOT ROD|ICE ICE|ICE MAN|LIL BRO|LOL OMG|MAD MAX|MVK ONE|MVK PRO|MVK TOP|MY WAY|NAP PRO|NEW JOB|NO WAY|NOT YOU|OLD MAN|OMG LOL|PIZ ZAZ|RED HOT|RUN RUN|SEA DOG|SIR LOL|SO FLY|THE GOD|THE KID|THE MAN|THE ONE|THE PRO|TOP DOG|VIP ONE|WHO DAT|WOW SUN|YES SIR|YOU WIN|ZOO MOM'.split('|');
const randomPlate = () => FUN_PLATES[Math.floor(Math.random() * FUN_PLATES.length)];
const plateShown = v => (garageDraft().plates || []).find(p => p.key === v.key)?.to ?? v.plate;
const TRACK = {integrated: ['Integrado', 'Built in'], aftermarket: ['Instalado', 'Fitted'], none: ['Ausente', 'None']};

const cantRead = () => `<div class="panel"><p class="lead">${L('El garaje de esta partida no se puede leer.', 'This save’s garage can’t be read.')}</p></div>`;
// ---- Garaje
const garaje = {
  needSave: true,
  view() {
    const g = G(); if (g === undefined) return wait(); if (g.failed) return failed(g); if (g.problem && !g.vehicles) return cantRead();
    if (g.problem) return `<div class="panel"><p class="lead">${L('El garaje de esta partida no se puede leer.', 'This save’s garage can’t be read.')}</p></div>`;
    const cars = parked(), adds = garageDraft().add || [];
    const u = S.ui.ga ||= {};
    if (!cars.some(v => vid(v) === u.sel)) u.sel = cars[0] && vid(cars[0]);
    const v = cars.find(x => vid(x) === u.sel);
    const hero = v ? `<div class="card photo car-hero" style="${pic(v) ? `background-image:url('${pic(v)}')` : ''}">${pill(`${L('PLAZA', 'SPOT')} ${String((v.spot ?? 0) + 1).padStart(2, '0')}`)}<h1 class="car-name">${esc(carName(v))}</h1></div>` : '';
    const tk = v?.trackerKind ? TRACK[v.trackerKind] || [v.trackerKind, v.trackerKind] : TRACK.none;
    const side = v ? `<div class="card side"><div class="eyebrow t">${L('VEHÍCULO APARCADO', 'PARKED VEHICLE')}</div><h2 class="hd">${esc(spotLabel(v))}</h2>
      <div class="kv"><span>${L('Matrícula', 'Plate')}</span><b class="t mono">${esc(plateShown(v) || '—')}</b></div>
      <div class="kv"><span>${L('Rastreador', 'Tracker')}</span><b class="t">${(garageDraft().untrack || []).includes(v.key) ? L('Se quitará', 'Will be removed') : L(...tk)}</b></div>
      <div class="kv"><span>${L('Vehículos totales', 'Total vehicles')}</span><b class="t">${total()} / ${g.maxVehicles}</b></div>
      <div class="row-acts sp"><button class="btn" data-a="to-shop">${L('Taller 3D', '3D shop')}</button><button class="btn" id="car-opts" data-a="opts">${L('Opciones', 'Options')} ⋯</button></div></div>` : '';
    // each car sits in its own garage's card, in its spot (garagesPanel); the strip only holds what no shown card does
    const panel = garagesPanel(g, cars, adds);
    const thumbs = panel.loose.cars.map(x => carTile(x, u.sel)).join('') + panel.loose.adds.map(a => addTile(a)).join('');
    return `${v ? `<div class="garage-grid">${hero}${side}</div>` : ''}${thumbs ? `<div class="thumbs">${thumbs}</div>` : ''}${panel.html}`;
  },
  bar() { return {extra: [{t: L('Añadir vehículo', 'Add vehicle'), a: 'add-car'}]}; },
  act: {
    car: b => { S.ui.ga.sel = b.dataset.k; bump(); },
    'give-garage': b => giveGarage(b.dataset.id),
    'give-all': () => { for (const p of props()) if (p.kind === 'garage' && !p.owned && !gives().includes(p.id.toLowerCase())) giveGarage(p.id, true); bump(); },
    'gar-more': () => { S.ui.ga.more = !S.ui.ga.more; bump(); },
    'to-shop': () => { S.ui.shop = {sel: S.ui.ga.sel}; window.dispatchEvent(new CustomEvent('mvk-go', {detail: 'taller'})); },
    opts: b => {
      const v = parked().find(x => vid(x) === S.ui.ga.sel); if (!v) return;
      const items = [{t: L('Ver en 3D', 'View in 3D'), k: '3d'}, {t: L('Cambiar matrícula', 'Change plate'), k: 'plate'}];
      if (v.trackerEdit) items.push({t: (garageDraft().untrack || []).includes(v.key) ? L('Mantener rastreador', 'Keep tracker') : L('Quitar rastreador', 'Remove tracker'), k: 'track'});
      items.push({t: L('Quitar vehículo', 'Remove vehicle'), k: 'rm', bad: true});
      menu(b, items, k => carAction(v, k), {align: 'right', head: label(v.model).toUpperCase()});
    },
    'add-car': addCarDialog,
    unadd: b => { const gd = garageDraft(); gd.add = (gd.add || []).filter(a => !(a.model === b.dataset.model && (a.spot || '') === b.dataset.spot)); tidy(); bump(); }
  }
};
function carAction(v, k) {
  const gd = garageDraft();
  if (k === '3d') { S.ui.shop = {sel: vid(v)}; window.dispatchEvent(new CustomEvent('mvk-go', {detail: 'taller'})); return; }
  if (k === 'track') { const s = new Set(gd.untrack || []); s.has(v.key) ? s.delete(v.key) : s.add(v.key); gd.untrack = [...s]; tidy(); bump(); return; }
  if (k === 'rm') {
    modal(`<div class="eyebrow c">${L('GARAJE', 'GARAGE')}</div><h3>${L('¿Quitar vehículo?', 'Remove vehicle?')}</h3><p>${esc(label(v.model))} · ${esc(spotLabel(v))}. ${L('Se quitará de la partida al guardar.', 'It is removed from the save when you save.')}</p>
      <div class="dlg-acts"><button class="btn" data-m="close" data-focus>${L('Cancelar', 'Cancel')}</button><button class="btn bad" data-m="go">${L('Quitar vehículo', 'Remove vehicle')}</button></div>`, a => {
      if (a !== 'go') return; gd.remove = [...new Set([...(gd.remove || []), v.key || v.spotId])]; tidy(); closeModal(); bump(); });
    return;
  }
  if (k === 'plate') {
    if (!v.plateEdit) { toast(L('La matrícula de este coche no se puede cambiar aquí.', 'This car’s plate can’t be changed here.')); return; }
    const P = G().plates || {length: 8};
    modal(`<div class="eyebrow t">${L('MATRÍCULA', 'PLATE')}</div><h3>${L('Cambiar matrícula', 'Change plate')}</h3><p>${L('Hasta 8 caracteres: letras y números.', 'Up to 8 characters: letters and numbers.')}</p>
      <input class="in plate-in" id="plate-in" maxlength="${P.length || 8}" value="${esc(plateShown(v) || '')}" data-focus>
      <div class="dlg-acts"><button class="btn" data-m="close">${L('Cancelar', 'Cancel')}</button><button class="btn pri" data-m="go">${L('Aplicar', 'Apply')}</button></div>`, a => {
      if (a !== 'go') return;
      const to = document.getElementById('plate-in').value.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, P.length || 8);
      const list = (gd.plates || []).filter(p => p.key !== v.key);
      if (to && to.trim() !== String(v.plate || '').trim()) list.push({key: v.key, from: v.plate, to});
      gd.plates = list; tidy(); closeModal(); bump();
    });
  }
}
function addCarDialog() {
  const g = G(); if (!dataReady(g)) return;
  const spots = freeSpots();
  const list = (g.catalogue || []).filter(m => !m.noRecord && !m.edition && m.label && shown(m)).sort((a, b) => a.label.localeCompare(b.label));
  const draw = q => `<div class="eyebrow t">${L('GARAJE', 'GARAGE')}</div><h3>${L('Añadir vehículo', 'Add vehicle')}</h3>
    <label class="fld"><span>${L('PLAZA DE DESTINO', 'TARGET SPOT')}</span><select class="in" id="add-spot">${spots.map(s => `<option value="${esc(s.id)}">${esc(s.label)} · ${L('Plaza', 'Spot')} ${s.index + 1}${s.experimental ? ' · exp.' : ''}</option>`).join('') || `<option value="">${L('Sin plazas libres', 'No free spots')}</option>`}</select></label>
    <input class="in" id="add-q" placeholder="${L('Buscar modelo', 'Search model')}" value="${esc(q)}" autocomplete="off">
    <div class="pick-list tall">${list.filter(m => !q || (m.label + ' ' + m.class).toLowerCase().includes(q.toLowerCase())).slice(0, 80).map(m => `<button class="pick-row" data-m="pick" data-model="${m.model}"><b>${esc(m.label)}</b><span>${esc(m.class || '')}${m.special ? ' · ' + L('especial', 'special') : ''}</span></button>`).join('')}</div>
    <div class="dlg-acts"><button class="btn" data-m="close">${L('Cerrar', 'Close')}</button></div>`;
  modal(draw(''), (a, b) => {
    if (a !== 'pick') return;
    const spot = document.getElementById('add-spot')?.value;
    if (!spot) { toast(L('No hay plazas libres.', 'No free spots.')); return; }
    const gd = garageDraft(); (gd.add ||= []).push({model: b.dataset.model, spot, plate: randomPlate()});   // record: the engine's own choice (auto)
    if (spots.find(s => s.id === spot)?.experimental || needsExp(cat().get(b.dataset.model))) gd.experimental = true;
    closeModal(); toast(L('Se añadirá al guardar.', 'It is added when you save.')); bump();
  }, 'dlg-wide');
  const q = document.getElementById('add-q');
  q.oninput = () => { const v = q.value, pos = q.selectionStart; document.querySelector('#modal .dlg').innerHTML = draw(v); const n = document.getElementById('add-q'); n.focus(); n.setSelectionRange(pos, pos); n.oninput = q.oninput; };
}

// ---- Tus garajes: give garages from here, so the save has room for more than the ones it owns (garage_01/02/03 hold 1/2/3 cars)
function giveGarage(id, quiet) {
  const gd = garageDraft(), key = id.toLowerCase(), p = props().find(x => x.id.toLowerCase() === key); if (!p || p.owned) return;
  const list = (gd.properties?.give || []).map(x => String(x).toLowerCase());
  if (list.includes(key)) {                                           // take it back out, and the cars that were headed to its spots
    gd.properties = {...(gd.properties || {}), give: list.filter(x => x !== key)};
    gd.add = (gd.add || []).filter(a => !String(a.spot || '').toLowerCase().startsWith(key + ':'));
  } else {
    gd.properties = {...(gd.properties || {}), give: [...list, key]};
    if (p.experimental) gd.experimental = true;                       // safehouses and the like need the experimental switch
  }
  tidy(); if (!quiet) bump();
}
const spotName = s => s.ambient ? `${L('Aparcamiento', 'Parking')} ${s.index + 1}` : `${L('Plaza', 'Spot')} ${s.index + 1}`;
const carTile = (x, sel, s) => `<button class="card photo car-thumb ${s ? 'slot' : ''} ${vid(x) === sel ? 'on' : ''}" style="${pic(x) ? `background-image:url('${pic(x)}')` : ''}" data-a="car" data-k="${esc(vid(x))}">${s ? `<span class="pill">${esc(spotName(s))}</span>` : ''}<b>${esc(carName(x))}</b></button>`;
const addTile = (a, s) => `<div class="card photo car-thumb add ${s ? 'slot' : ''}" style="${pic(a) ? `background-image:url('${pic(a)}')` : ''}"><span class="pill">${s ? esc(spotName(s)) + ' · ' : ''}${L('SE AÑADIRÁ', 'TO ADD')}</span><b>${esc(carName(a))}</b><button class="btn sm lnk x" data-a="unadd" data-model="${esc(a.model)}" data-spot="${esc(a.spot || '')}">${L('Quitar', 'Remove')}</button></div>`;
// returns the panel and the cars (and queued adds) that no card on show holds, for the strip above it
function garagesPanel(g, cars = [], adds = []) {
  const all = props().filter(p => p.kind !== 'impound'), u = S.ui.ga, gv = new Set(gives());
  const norm = all.filter(p => p.kind === 'garage'), more = all.filter(p => p.kind !== 'garage');
  const spots = [...(g.spots || []), ...plannedSpots()], placed = new Set();
  // the property's spots, each with the car parked in it (spotId is the engine's own spot id), the car queued for it, or free;
  // a parking spot (ambient) only when a car is in it
  const slots = p => { const key = p.id.toLowerCase();
    return spots.filter(s => String(s.property).toLowerCase() === key).map(s => {
      const car = cars.find(x => x.spotId === s.id), ad = adds.find(a => a.spot === s.id);
      if (car) { placed.add(car); return carTile(car, u.sel, s); }
      if (ad) { placed.add(ad); return addTile(ad, s); }
      return s.ambient ? '' : `<div class="slot-free">${esc(spotName(s))} · ${L('libre', 'free')}</div>`;
    }).join(''); };
  const card = p => { const on = gv.has(p.id.toLowerCase()), n = mainSpots(p), cls = p.owned ? 'own' : on ? 'on' : '', sl = slots(p);
    return `<div class="card gar-card ${cls}"><div class="gar-h"><b>${esc(p.label)}</b>${p.owned ? pill(L('TUYO', 'OWNED')) : on ? pill(L('SE DARÁ', 'TO GIVE'), 'pinkp') : ''}</div>
      <span class="note">${n ? Lv('{n} plaza(s)', '{n} spot(s)', {n}) : L('Solo aparcamiento', 'Parking only')}${p.experimental ? ' · ' + L('experimental', 'experimental') : ''}</span>
      ${sl ? `<div class="gar-slots">${sl}</div>` : ''}
      ${p.owned ? '' : `<button class="btn sm ${on ? 'pri' : ''}" data-a="give-garage" data-id="${esc(p.id)}">${on ? L('Quitar', 'Undo') : L('Dar garaje', 'Give garage')}</button>`}</div>`; };
  const left = norm.filter(p => !p.owned && !gv.has(p.id.toLowerCase())).length;
  const free = freeSpots().filter(s => !s.experimental).length;
  const html = `<div class="gar-head"><div><div class="eyebrow t">${L('TUS GARAJES', 'YOUR GARAGES')}</div><span class="note">${Lv('{n} plaza(s) libre(s)', '{n} free spot(s)', {n: free})}</span></div>
    <div class="row-acts">${left ? `<button class="btn sm" data-a="give-all">${L('Dar todos los garajes', 'Give all garages')}</button>` : ''}${more.length ? `<button class="btn sm lnk" data-a="gar-more">${u.more ? L('Ocultar experimentales', 'Hide experimental') : L('Más propiedades (experimental)', 'More properties (experimental)')}</button>` : ''}</div></div>
    <div class="gar-grid">${norm.map(card).join('')}</div>${u.more ? `<div class="gar-grid">${more.map(card).join('')}</div>` : ''}`;
  return {html, loose: {cars: cars.filter(x => !placed.has(x)), adds: adds.filter(a => !placed.has(a))}};
}

// ---- Taller 3D
const modsCache = {};
function slotsFor(model) {
  const g = G(); const own = dataReady(g) && g.mods?.models?.[model]; if (own) return own;
  if (modsCache[model]) return modsCache[model];
  modsCache[model] = 'wait';
  api('/api/garage/mods?model=' + model).then(r => { modsCache[model] = r?.models?.[model] || []; bump(); }).catch(() => { modsCache[model] = []; bump(); });
  return 'wait';
}
const SLOT_ES = {bumper_f: 'Parachoques delantero', bumper_r: 'Parachoques trasero', spoiler: 'Alerón', roof_attachments: 'Portaequipajes', rims: 'Llantas', livery: 'Decoración', skirts: 'Faldones', bonnet: 'Capó', exhaust: 'Escape', grill: 'Rejilla', intakes: 'Tomas de aire', splitter: 'Splitter', diffuser: 'Difusor', bullbars: 'Defensa', towing: 'Enganche', roof_spoiler: 'Alerón de techo', tyres: 'Neumáticos', skirt_splitter: 'Splitter lateral'};
const slotName = sl => L(SLOT_ES[sl.slot] || sl.label, sl.label || sl.slot);
const modPicks = v => (garageDraft().mods || []).find(m => m.key === v.key)?.set || {};
const modNow = (v, sl) => { const p = modPicks(v); return sl in p ? p[sl] : v.mods?.slots?.[sl]?.part ?? null; };
const taller = {
  needSave: true,
  view() {
    const g = G(); if (g === undefined) return wait(); if (g.failed) return failed(g); if (g.problem && !g.vehicles) return cantRead();
    const cars = parked(), u = S.ui.shop ||= {};
    if (!cars.some(v => vid(v) === u.sel)) u.sel = cars[0] && vid(cars[0]);
    const v = cars.find(x => vid(x) === u.sel);
    if (!v) return `<div class="panel"><p class="lead">${L('No hay coches aparcados para personalizar.', 'No parked cars to customise.')}</p></div>`;
    const sls = slotsFor(v.model), can = !!v.modEdit;
    const list = Array.isArray(sls) ? sls : [];
    const first = ['bumper_f', 'roof_attachments', 'rims', 'livery'];
    const main = [...list.filter(s => first.includes(s.slot)), ...list.filter(s => !first.includes(s.slot))];
    const shown = u.all ? main : main.slice(0, 4);
    const sel = sl => { const cur = modNow(v, sl.slot); return `<label class="fld"><span>${esc(slotName(sl).toUpperCase())}</span><select class="in" data-in="mod" data-slot="${sl.slot}" ${can ? '' : 'disabled'}>
      ${sl.nullable !== false ? `<option value="" ${cur == null ? 'selected' : ''}>${L('De serie', 'Stock')}</option>` : ''}${(sl.options || []).map((p, i) => `<option value="${p}" ${p === cur ? 'selected' : ''}>${L('Opción', 'Option')} ${i + 1}${(sl.stock || []).includes(p) ? ' · ' + L('de serie', 'stock') : ''}</option>`).join('')}</select></label>`; };
    const sw = u.info?.model === v.model ? u.info.swatches : [];
    return `<div class="shop-grid"><div class="card stage-card car"><div class="stage-head"><div><div class="eyebrow t">${L('VISTA 3D', '3D VIEW')} / ${L('VEHÍCULO APARCADO', 'PARKED VEHICLE')}</div><h2 class="hd">${esc(label(v.model))}</h2></div>
          <select class="in sm" data-in="car" aria-label="${L('Coche', 'Car')}">${cars.map(c => `<option value="${esc(vid(c))}" ${vid(c) === vid(v) ? 'selected' : ''}>${esc(label(c.model))}</option>`).join('')}</select></div>
        <div class="stage3d car" data-3d="car"><div class="stage-rings"></div></div><p class="stage-msg note"></p>
        <div class="stage-ctl"><button class="btn sm" data-a="v3" data-do="turn">${L('Girar', 'Turn')}</button><button class="btn sm" data-a="v3" data-do="in">Zoom +</button><button class="btn sm" data-a="v3" data-do="out">Zoom −</button><button class="btn sm" data-a="v3" data-do="reset">${L('Restablecer', 'Reset')}</button>
          <select class="in sm" data-in="q" aria-label="${L('Nivel de detalle', 'Detail level')}"><option value="hd" ${quality() === 'hd' ? 'selected' : ''}>${L('Alto detalle', 'High detail')}</option><option value="web" ${quality() === 'web' ? 'selected' : ''}>${L('Rápido', 'Fast')}</option></select></div></div>
      <div class="card side"><div class="side-h"><h2 class="hd">${L('Personalización', 'Customisation')}</h2>${exp()}</div>
        ${can ? '' : `<p class="note">${L('Las piezas de este coche no se pueden cambiar (no está aparcado con registro propio).', 'This car’s parts can’t be changed (it isn’t parked with its own record).')}</p>`}
        ${sls === 'wait' ? wait(L('Buscando piezas…', 'Looking up parts…')) : list.length ? shown.map(sel).join('') : `<p class="note">${L('El juego no tiene piezas para este modelo.', 'The game has no parts for this model.')}</p>`}
        ${sw.length ? `<div class="eyebrow">${L('PINTURA · PREVISUALIZACIÓN', 'PAINT · PREVIEW')}</div><div class="swatches">${sw.slice(0, 10).map(c => `<button class="sw ${u.paint === c ? 'on' : ''}" style="--sw:${c}" data-a="paint" data-c="${c}" aria-label="${c}"></button>`).join('')}</div>` : ''}
        ${main.length > 4 ? `<button class="btn lnk more" data-a="all">${u.all ? L('Menos piezas', 'Fewer parts') : L('Más piezas del modelo', 'More parts of the model')} ›</button>` : ''}</div></div>`;
  },
  mount() {
    const u = S.ui.shop, v = parked().find(x => vid(x) === u?.sel), host = document.querySelector('[data-3d="car"]');
    if (!v || !host) return;
    attach('car', host);
    showCar('car', {model: v.model, mods: {...Object.fromEntries(Object.entries(v.mods?.slots || {}).map(([k, x]) => [k, x?.part])), ...modPicks(v)}, words: v.mods?.words, paint: u.paint});
    if (u.info?.model !== v.model) carInfo(v.model, v.mods?.words).then(i => { if (i) { u.info = {model: v.model, ...i}; bump(); } });
  },
  bar() { const n = (garageDraft().mods || []).length; return {status: n ? Lv('Piezas modificadas · {n} coche(s) · experimental', 'Parts changed · {n} car(s) · experimental', {n}) : L('Piezas modificadas · experimental', 'Parts changed · experimental'), dot: 'pend', btns: [{t: L('Deshacer cambios', 'Undo changes'), a: 'mods-undo', dis: !n}, {t: L('Guardar cambios', 'Save changes'), a: 'save', pri: 1}]}; },
  act: {
    v3: b => control('car', b.dataset.do),
    paint: b => { S.ui.shop.paint = b.dataset.c; paint('car', b.dataset.c); bump(); },
    all: () => { S.ui.shop.all = !S.ui.shop.all; bump(); },
    'mods-undo': () => { const gd = garageDraft(); delete gd.mods; tidy(); bump(); }
  },
  input(el) {
    const u = S.ui.shop;
    if (el.dataset.in === 'car') { u.sel = el.value; u.paint = null; bump(); return; }
    if (el.dataset.in === 'q') { setQuality(el.value); bump(); return; }
    if (el.dataset.in === 'mod') {
      const v = parked().find(x => vid(x) === u.sel); if (!v) return;
      const gd = garageDraft(), sl = el.dataset.slot, part = el.value || null, rec = v.mods?.slots?.[sl]?.part ?? null;
      const list = gd.mods ||= []; let m = list.find(x => x.key === v.key); if (!m) list.push(m = {key: v.key, set: {}});
      if (part === rec) delete m.set[sl]; else m.set[sl] = part;
      gd.mods = list.filter(x => Object.keys(x.set).length); gd.experimental = true; tidy(); bump();
    }
  }
};

// ---- Vehículos especiales: standouts (experimental), edition cars, police and emergency looks
const especiales = {
  needSave: true,
  view() {
    const g = G(); if (g === undefined) return wait(); if (g.failed) return failed(g); if (g.problem && !g.vehicles) return cantRead();
    const u = S.ui.sp ||= {tab: 'stand', group: 'police'};
    const gd = garageDraft(), adds = gd.add || [], expOn = !!gd.experimental;
    const spots = freeSpots(), standouts = g.standouts || [], editionCars = g.editionCars || [], policeLooks = g.policeLooks || [];
    if (!spots.some(s => s.id === u.spot)) u.spot = spots[0]?.id;
    const head = `<h1 class="big">${L('Vehículos especiales', 'Special vehicles')}</h1>${pills([['stand', L('Destacados', 'Standouts')], ['ed', L('Edición', 'Edition')], ['pol', L('Policía y emergencias', 'Police and emergency')]], u.tab, 'sptab')}`;
    const target = `<div class="card dest"><div><div class="eyebrow">${L('PLAZA DE DESTINO', 'TARGET SPOT')}</div><select class="in" data-in="spot">${spots.map(s => `<option value="${esc(s.id)}" ${s.id === u.spot ? 'selected' : ''}>${esc(s.label)} · ${L('Plaza libre', 'Free spot')} ${s.index + 1}</option>`).join('') || `<option value="">${L('Sin plazas libres', 'No free spots')}</option>`}</select></div>
      <div class="dest-r">${exp()}<span class="note">${L('Las variantes destacadas se activan solas al añadirlas.', 'Standout variants turn this on by themselves when added.')}</span><label class="switch"><input type="checkbox" data-in="exp" ${expOn ? 'checked' : ''}><span></span></label></div></div>`;
    const inCls = x => { const m = cat().get(x.model); return shown(m) && inCat(m || {}, u.cls); };
    const spModels = tab => (tab === 'stand' ? standouts.filter(s => s.image) : editionCars).filter(x => shown(cat().get(x.model))).map(x => cat().get(x.model) || {});
    const catRow = tab => `<div class="cat-bar">${catBtn(spModels(tab), u.cls, 'spcls')}</div>`;
    if (u.tab === 'stand') {
      return head + catRow('stand') + `<div class="stand-row">${standouts.filter(s => s.image && inCls(s)).slice(0, 60).map(s => { const on = adds.some(a => a.standout === s.preset && a.model === s.model);
        return `<button class="card photo stand ${on ? 'on' : ''}" style="background-image:url('art/standouts/${esc(s.image)}')" data-a="stand" data-model="${s.model}" data-preset="${s.preset}"><b>${esc(s.name)}</b>${on ? pill(L('SE AÑADIRÁ', 'TO ADD')) : ''}</button>`; }).join('')}</div>` + target;
    }
    if (u.tab === 'ed') {
      return head + catRow('ed') + `<div class="ed-grid">${editionCars.filter(inCls).map(e => { const on = adds.some(a => a.edition && a.model === e.model);
        return `<div class="card ed"><div class="ed-pic" style="${carArt(e.model) ? `background-image:url('${carArt(e.model)}')` : ''}"></div><div class="eyebrow">${esc(e.edition || '')}</div><h3>${esc(e.label || e.name)}</h3>
          <p class="note">${esc(e.garageLabel || '')}${e.experimental ? ' · ' + L('experimental', 'experimental') : ''}</p>
          ${e.owned ? pill(L('EN TU GARAJE', 'IN YOUR GARAGE')) : `<button class="btn sm ${on ? 'pri' : ''}" data-a="ed" data-model="${e.model}">${on ? L('Se añadirá', 'Will be added') : L('Añadir', 'Add')}</button>`}</div>`; }).join('') || `<p class="note">${L('No hay coches de edición en esta partida.', 'No edition cars in this save.')}</p>`}</div>` + target;
    }
    const groups = [...new Set(policeLooks.map(x => x.group))];
    if (!groups.includes(u.group)) u.group = groups[0];
    const looks = policeLooks.filter(x => x.group === u.group);
    if (!looks.some(x => x.id === u.look)) u.look = looks[0]?.id;
    const look = looks.find(x => x.id === u.look);
    const GN = {police: ['Policía', 'Police'], fire: ['Bomberos', 'Fire'], ems: ['Emergencias', 'Ambulance'], ambulance: ['Ambulancia', 'Ambulance'], other: ['Otros', 'Other']};
    return `<div class="pol-grid"><div class="card stage-card police"><div class="eyebrow t">${L('POLICÍA Y EMERGENCIAS', 'POLICE AND EMERGENCY')}</div>
        <div class="stage3d car" data-3d="police"><div class="stage-rings"></div></div><p class="stage-msg note"></p><h1 class="car-name">${esc(look?.label || '')}</h1>
        <div class="pol-switch">${pills([['stand', L('Destacados', 'Standouts')], ['ed', L('Edición', 'Edition')], ['pol', L('Policía', 'Police')]], u.tab, 'sptab')}</div></div>
      <div class="card side"><h2 class="hd">${L('Configuraciones', 'Configurations')}</h2>
        <label class="fld"><span>${L('GRUPO', 'GROUP')}</span><select class="in" data-in="group">${groups.map(x => `<option value="${x}" ${x === u.group ? 'selected' : ''}>${esc(L(...(GN[x] || [x, x])))}</option>`).join('')}</select></label>
        <div class="looks">${looks.map(x => { const on = adds.some(a => a.police && a.model === x.model && (a.variant || null) === (x.variant || null));
          return `<button class="look ${x.id === u.look ? 'on' : ''}" data-a="look" data-id="${esc(x.id)}"><b>${esc(x.label)}</b><span>${x.roofBar?.length ? L('Barra luminosa', 'Light bar') : x.slicktop ? 'Slicktop' : L('Configuración', 'Configuration') + ' ' + (x.config ?? '')}</span>
            ${x.tested ? pill(L('PROBADO EN PS5', 'TESTED ON PS5')) : pill(L('SIN PROBAR', 'UNTESTED'), 'warn')}${on ? ' ' + pill(L('SE AÑADIRÁ', 'TO ADD'), 'pinkp') : ''}</button>`; }).join('')}</div>
        <label class="fld"><span>${L('PLAZA DE DESTINO', 'TARGET SPOT')}</span><select class="in" data-in="spot">${spots.map(s => `<option value="${esc(s.id)}" ${s.id === u.spot ? 'selected' : ''}>${esc(s.label)} · ${s.index + 1}</option>`).join('')}</select></label></div></div>`;
  },
  mount() {
    const u = S.ui.sp; if (u?.tab !== 'pol') return;
    const g = G(), host = document.querySelector('[data-3d="police"]'), look = dataReady(g) && g.policeLooks?.find(x => x.id === u.look);
    if (!host || !look) return; attach('police', host); showCar('police', {model: look.model, cfg: look.config});
  },
  bar() { return {extra: [{t: L('Añadir vehículo', 'Add vehicle'), a: 'sp-add'}]}; },
  act: {
    sptab: b => { S.ui.sp.tab = b.dataset.sptab; S.ui.sp.cls = ''; bump(); },
    spcls: b => { const g = G(), u = S.ui.sp; catOpen(b, (u.tab === 'stand' ? (g.standouts || []).filter(s => s.image) : g.editionCars || []).filter(x => shown(cat().get(x.model))).map(x => cat().get(x.model) || {}), u.cls, k => { u.cls = k; bump(); }); },
    stand: b => { const u = S.ui.sp; u.pick = {standout: b.dataset.preset, model: b.dataset.model}; addSpecial(); },
    ed: b => { const gd = garageDraft(), m = b.dataset.model; const on = (gd.add || []).some(a => a.edition && a.model === m);
      gd.add = on ? gd.add.filter(a => !(a.edition && a.model === m)) : [...(gd.add || []), {model: m, edition: true}];
      if (!on && (G().editionCars || []).find(e => e.model === m)?.experimental) gd.experimental = true; tidy(); bump(); },
    look: b => { S.ui.sp.look = b.dataset.id; bump(); },
    'sp-add': () => { const u = S.ui.sp; if (u.tab === 'pol') { const g = G(), x = (g.policeLooks || []).find(l => l.id === u.look); if (x) { u.pick = {police: true, model: x.model, variant: x.variant}; addSpecial(); } } else toast(L('Elige un vehículo de la lista.', 'Pick a vehicle from the list.')); }
  },
  input(el) {
    const u = S.ui.sp;
    if (el.dataset.in === 'spot') u.spot = el.value;
    if (el.dataset.in === 'group') { u.group = el.value; u.look = null; bump(); }
    if (el.dataset.in === 'exp') {
      const gd = garageDraft();
      if (el.checked) gd.experimental = true;
      else {
        gd.add = (gd.add || []).filter(a => !a.standout);
        // other picks that only save with it on keep it on (a model the engine takes only as experimental, a given safehouse, changed parts)
        const still = (gd.add || []).some(a => !a.edition && (needsExp(cat().get(a.model)) || /:ambient:/.test(a.spot || '') || freeSpotExp(a.spot)))
          || (gd.mods || []).length || props().some(p => p.experimental && gives().includes(p.id.toLowerCase()));
        if (still) { gd.experimental = true; toast(L('Sigue activado: otros cambios lo necesitan para guardarse.', 'It stays on: other edits need it to save.')); } else delete gd.experimental;
      }
      tidy(); bump();
    }
  }
};
function addSpecial() {
  const u = S.ui.sp, p = u.pick, gd = garageDraft();
  const same = a => a.model === p.model && (p.standout ? a.standout === p.standout : a.police && (a.variant || null) === (p.variant || null));
  if ((gd.add || []).some(same)) { gd.add = gd.add.filter(a => !same(a)); tidy(); bump(); return; }   // taking one back needs no free spot
  if (!u.spot) { toast(L('No hay plazas libres para añadirlo.', 'No free spot to add it to.')); return; }
  if (p.standout) gd.experimental = true;   // standouts need the experimental flag; it is turned on by itself
  (gd.add ||= []).push({model: p.model, spot: u.spot, record: 'donor', ...(p.standout ? {} : {plate: randomPlate()}), ...(p.standout ? {standout: p.standout} : {}), ...(p.police ? {police: true} : {}), ...(p.police && p.variant ? {variant: p.variant} : {})});
  toast(L('Se añadirá al guardar.', 'It is added when you save.')); bump();
}

// ---- category pills and the catalogue pictures (art/catalog from gta.wiki, tools/fetch_catalog_art.py)
let CI = null;
fetch('art/catalog/index.json').then(r => r.json()).then(j => { CI = j; bump(); }).catch(() => { CI = {}; });
const ICONS = {
  car: '<path d="M10 52h60M16 52v-9l8-14h32l8 14v9M24 29l-4 14h40l-4-14M22 52a6 6 0 1 0 12 0M46 52a6 6 0 1 0 12 0"/>',
  bike: '<circle cx="22" cy="46" r="11"/><circle cx="58" cy="46" r="11"/><path d="M22 46l12-18h14l10 18M34 28l-4-6h-8M48 28l-6 18"/>',
  boat: '<path d="M8 42h64l-10 14H18zM40 42V14l18 28M40 22l-14 20"/>',
  air: '<path d="M40 8l5 20 26 14v6L45 42l-2 14 8 6v4l-11-3-11 3v-4l8-6-2-14-26 8v-6l26-14z"/>',
  truck: '<path d="M6 52V24h38v28M44 34h14l10 12v6H44M18 52a6 6 0 1 0 12 0M50 52a6 6 0 1 0 12 0"/>',
  trailer: '<path d="M10 22h52v28H10zM62 44h10M22 50a7 7 0 1 0 14 0"/>',
  train: '<path d="M14 12h52v38H14zM14 30h52M26 22h8M46 22h8M22 50l-6 8M58 50l6 8M10 58h60"/>',
  tank: '<path d="M8 44h64l-6 12H14zM24 44V30h30l6 8h14M60 34h14"/>'
};
const ICON_OF = {Bikes: 'bike', Watercraft: 'boat', Aircraft: 'air', Trucks: 'truck', Industrial: 'truck', 'Transport Vehicles': 'truck', Trailers: 'trailer', Trains: 'train', Military: 'tank', Utility: 'truck'};
const iconArt = cls => { const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 64" fill="none" stroke="#BD9AFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[ICON_OF[cls] || 'car']}</svg>`; return 'data:image/svg+xml,' + encodeURIComponent(svg); };
const shown = m => !m || !CI || !!catArt(m);   // the models with no GTA VI picture are hidden everywhere
const catArt = m => { const h = m.model.replace(/^0x/, '').toLowerCase().padStart(8, '0'); const f = CI && (CI[h] || CI[m.model]); return f ? 'art/catalog/' + f : carArt(m.model); };
// cars first, then bikes, boats and aircraft, work vehicles, and the experimental ones (no record) at the end
const ORDER = ['Sedans', 'Coupes', 'Sports', 'Supercars', 'Muscle Cars', 'SUVs', 'Pickups', 'Vans', 'Off-Road Vehicles', 'Trucks', 'Emergency', 'Bikes', 'Watercraft', 'Aircraft', 'Military', 'Utility', 'Industrial', 'Transport Vehicles', 'Other land vehicles', 'Trailers', 'Trains', 'Unclassified'];
const EXP = '__exp';
const ordIx = c => { const i = ORDER.indexOf(c); return i < 0 ? ORDER.length : i; };
const catName = c => c === EXP ? L('Experimentales', 'Experimental') : c || L('Todas', 'All');
const catCounts = models => { const n = {}; for (const m of models) { if (m.class) n[m.class] = (n[m.class] || 0) + 1; if (m.noRecord) n[EXP] = (n[EXP] || 0) + 1; } return n; };
const inCat = (m, c) => !c || (c === EXP ? !!m.noRecord : m.class === c);
// the category dropdown: a button that opens a menu of the classes with their counts, experimental last
const catBtn = (models, cur, act) => `<button class="btn cat-btn" data-a="${act}" aria-haspopup="menu">${L('Categoría', 'Category')}: <b>${esc(catName(cur))}</b> ▾</button>`;
const catOpen = (b, models, cur, apply) => { const n = catCounts(models);
  const keys = Object.keys(n).filter(k => k !== EXP).sort((x, y) => ordIx(x) - ordIx(y) || x.localeCompare(y)); if (n[EXP]) keys.push(EXP);
  menu(b, [{t: `${L('Todas', 'All')} · ${models.length}`, k: '', sel: !cur}, ...keys.map(c => ({t: `${catName(c)} · ${n[c]}`, k: c, sel: c === cur}))], k => apply(k), {head: L('CATEGORÍA', 'CATEGORY')}); };

// ---- Vehículos: the whole catalogue (every model the game has), with pictures where we have them
const mkCat = (key, title, pred) => ({
  needSave: true,
  view() {
    const g = G(); if (g === undefined) return wait(); if (g.failed) return failed(g); if (g.problem && !g.vehicles) return cantRead();
    const u = S.ui[key] ||= {q: '', cls: ''};
    const gd = garageDraft(), adds = gd.add || [], spots = freeSpots();
    if (!spots.some(s => s.id === u.spot)) u.spot = spots[0]?.id;
    const all = (g.catalogue || []).filter(m => m.label && shown(m) && pred(m));
    const q = (u.q || '').toLowerCase();
    const list = all.filter(m => inCat(m, u.cls) && (!q || (m.label + ' ' + m.name + ' ' + m.class).toLowerCase().includes(q)))
      .sort((a, b) => (+!!a.noRecord - +!!b.noRecord) || ordIx(a.class) - ordIx(b.class) || a.label.localeCompare(b.label));
    const card = m => { const on = adds.some(a => a.model === m.model && !a.standout && !a.police), img = catArt(m) || (CI ? iconArt(m.class) : '');
      return `<button class="card photo cat-card ${on ? 'on' : ''} ${img.startsWith('data:') ? 'noimg' : ''}" style="${img ? `background-image:url('${img}')` : ''}" data-a="cat-add" data-model="${m.model}"><span class="cat-cls">${esc(m.class || '')}</span><b>${esc(m.label)}</b>${on ? pill(L('SE AÑADIRÁ', 'TO ADD')) : m.owned ? pill(L('EN TU GARAJE', 'IN YOUR GARAGE')) : m.noRecord ? pill(L('EXPERIMENTAL', 'EXPERIMENTAL'), 'warn') : ''}</button>`; };
    return `<h1 class="big">${L(...title)}</h1>
      <div class="card dest"><div><div class="eyebrow">${L('PLAZA DE DESTINO', 'TARGET SPOT')}</div><select class="in" data-in="cspot">${spots.map(s => `<option value="${esc(s.id)}" ${s.id === u.spot ? 'selected' : ''}>${esc(s.label)} · ${L('Plaza libre', 'Free spot')} ${s.index + 1}</option>`).join('') || `<option value="">${L('Sin plazas libres', 'No free spots')}</option>`}</select></div>
        <div class="dest-r"><input class="in" data-in="cq" placeholder="${L('Buscar vehículo', 'Search vehicle')}" value="${esc(u.q || '')}" autocomplete="off">
        ${catBtn(all, u.cls, 'ccls')}</div></div>
      <p class="note">${list.length} / ${all.length} ${L('vehículos. Pulsa uno para añadirlo (o quitarlo de la lista de añadidos).', 'vehicles. Click one to add it (or take it off the to-add list).')}</p>
      <div class="cat-grid">${list.map(card).join('')}</div>`;
  },
  act: {
    ccls: b => catOpen(b, (G().catalogue || []).filter(m => m.label && shown(m) && pred(m)), S.ui[key].cls, k => { S.ui[key].cls = k; bump(); }),
    'cat-add': b => {
      const g = G(), u = S.ui[key], gd = garageDraft(), model = b.dataset.model, m = cat().get(model);
      const same = a => a.model === model && !a.standout && !a.police;
      if ((gd.add || []).some(same)) { gd.add = gd.add.filter(a => !same(a)); tidy(); bump(); return; }
      if (!m) return;
      if (!u.spot && !m.edition) { toast(L('No hay plazas libres para añadirlo.', 'No free spot to add it to.')); return; }
      if (needsExp(m) || (!m.edition && freeSpots().find(s => s.id === u.spot)?.experimental)) gd.experimental = true;
      (gd.add ||= []).push(m.edition ? {model, edition: true} : {model, spot: u.spot, ...(m.noRecord ? {} : {plate: randomPlate()})});   // a car with no record has no plate
      toast(L('Se añadirá al guardar.', 'It is added when you save.')); bump();
    }
  },
  input(el) {
    const u = S.ui[key];
    if (el.dataset.in === 'cspot') u.spot = el.value;
    if (el.dataset.in === 'cq') { u.q = el.value; bump(); }
  }
});
const catalogo = mkCat('cat', ['Vehículos', 'Vehicles'], () => true);
// Limitados / Glitched: an empty tab for now (reserved for other vehicles)
const limitados = {
  view: () => `<h1 class="big">${L('Limitados / Glitched', 'Limited / Glitched')}</h1><div class="card"><p class="lead">${L('Aquí no hay vehículos todavía.', 'There are no vehicles here yet.')}</p></div>`
};

export const screens = {garaje, taller, catalogo, especiales, limitados};
