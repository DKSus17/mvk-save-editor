// Equipo: Armas y accesorios (guns), Munición (ammo and missing ammo types) and Inventario (consumables).
import {S, L, esc, nf, toast, data, dataReady, draft, setValue, kMoney, shownAmmo, togglePick, picked, bump, slot, pill, exp, pills, wait, failed, ring, who} from './core.js';

const ART = () => window.SG_ART || {weapons: {}};
let byName = null;
const gunArt = (spec, label) => { const W = ART().weapons; byName ||= Object.fromEntries(Object.values(W).map(w => [w[0].toLowerCase(), w])); const x = W[spec] || byName[String(label || '').toLowerCase()]; return x ? 'art/weapons/' + x[1] : ''; };
const whoPills = (cur, attr = 'who') => pills([['lucia', 'Lucía'], ['jason', 'Jason']], cur, attr);
const u0 = k => (S.ui[k] ||= {who: 'lucia'});

// ---- Armas y accesorios
const gunsOf = w => { const d = data('slot'); return dataReady(d) ? d.guns?.characters?.find(c => c.key === w) : null; };
const armOn = (k, w) => { const g = draft().guns?.[k]; return k === 'variants' || k === 'mods' ? g?.[w] === 'all' : !!g; };
function setArm(k, w, on) {
  const d = draft(), g = d.guns ||= {};
  if (k === 'variants' || k === 'mods') { const o = g[k] ||= {}; if (on) o[w] = 'all'; else delete o[w]; if (!Object.keys(o).length) delete g[k]; }
  else if (on) g[k] = true; else delete g[k];
  if (!Object.keys(g).length) delete d.guns; bump();
}
function toggleGun(w, id, expl) {
  const d = draft(), g = d.guns ||= {};
  const box = expl ? (g.experimental ||= {}) : g, cur = new Set(Array.isArray(box[w]) ? box[w] : []);
  cur.has(id) ? cur.delete(id) : cur.add(id);
  if (cur.size) box[w] = [...cur]; else delete box[w];
  if (expl && !Object.keys(g.experimental).length) delete g.experimental;
  if (!Object.keys(g).length) delete d.guns; bump();
}
const gunPicked = (w, id, expl) => { const g = draft().guns; const v = expl ? g?.experimental?.[w] : g?.[w]; return v === 'all' || (Array.isArray(v) && v.includes(id)); };
const armas = {
  needSave: true,
  view() {
    const u = u0('wp'), d = data('slot'); if (d === undefined) return wait(); if (d.failed) return failed(d);
    const c = gunsOf(u.who); if (!c) return `<div class="panel"><p class="lead">${L('Las armas de esta partida no se pueden leer.', 'This save’s weapons can’t be read.')}</p></div>`;
    const owned = [...(c.owned || []), ...(c.experimentalOwned || [])];
    if (!owned.some(x => x.id === u.sel)) u.sel = owned.find(x => gunArt(x.name, x.label))?.id || owned[0]?.id;
    const g = owned.find(x => x.id === u.sel), view = u.view || 'base';
    const fin = c.finishes || {};
    const add = [...(c.offered || []).map(x => ({...x, e: false})), ...(c.experimental || []).map(x => ({...x, e: true})), ...(c.left || []).map(x => ({...x, e: false}))];
    const leftBody = view === 'base' ? `<div class="kv"><span>${L('Tipo', 'Kind')}</span><b>${esc(g?.kind || L('Cuerpo a cuerpo', 'Melee'))}</b></div><div class="kv"><span>${L('Filas en el inventario', 'Inventory rows')}</span><b>${nf(g?.rows || 0)}</b></div>`
      : view === 'fin' ? `<label class="tgl"><span><b>${L('Todos los acabados', 'Every finish')}</b><small>${nf(fin.variants || 0)} ${L('variantes', 'variants')} · ${nf(fin.named || 0)} ${L('con nombre', 'named')}</small></span><span class="switch"><input type="checkbox" data-in="arm" data-k="variants" ${armOn('variants', u.who) ? 'checked' : ''}><span></span></span></label>
          <label class="tgl"><span><b>${L('Acabados con nombre', 'Named finishes')}</b><small>${exp()}</small></span><span class="switch"><input type="checkbox" data-in="arm" data-k="named" ${armOn('named') ? 'checked' : ''}><span></span></span></label>`
      : `<label class="tgl"><span><b>${L('Todas las piezas', 'Every part')}</b><small>${nf(fin.mods || 0)} ${L('piezas para tus armas', 'parts for your guns')}</small></span><span class="switch"><input type="checkbox" data-in="arm" data-k="mods" ${armOn('mods', u.who) ? 'checked' : ''}><span></span></span></label>
          <label class="tgl"><span><b>${L('Descubrir armas', 'Discover guns')}</b><small>${nf(d.guns?.discover?.missing || 0)} ${L('sin descubrir', 'undiscovered')}</small></span><span class="switch"><input type="checkbox" data-in="arm" data-k="discover" ${armOn('discover') ? 'checked' : ''}><span></span></span></label>`;
    return `<div class="wp-grid"><div class="card stage-card wp"><div class="eyebrow">${L('ARMAS QUE LLEVA', 'GUNS CARRIED BY')} ${esc(who(u.who).toUpperCase())}</div><h2 class="hd xl">${esc(g?.label || '—')}</h2>
        <div class="wp-pic">${g && gunArt(g.name, g.label) ? `<img src="${gunArt(g.name, g.label)}" alt="">` : ''}</div>
        ${pills([['base', L('Arma base', 'Base gun')], ['fin', L('Acabados', 'Finishes')], ['parts', L('Piezas', 'Parts')]], view, 'wview')}<div class="wp-body">${leftBody}</div></div>
      <div class="card side wp-side"><div class="side-h"><h2 class="hd">${L('Arsenal', 'Arsenal')}</h2>${whoPills(u.who)}</div>
        <div class="wlist">${owned.map(x => `<button class="witem ${x.id === u.sel ? 'on' : ''}" data-a="wsel" data-id="${x.id}"><span class="wimg">${gunArt(x.name, x.label) ? `<img src="${gunArt(x.name, x.label)}" alt="" loading="lazy">` : ''}</span><span><b>${esc(x.label)}</b><small>${/default$/.test(x.name) ? L('Arma del catálogo', 'Catalogue gun') : L('Acabado', 'Finish')}</small></span></button>`).join('')}</div>
        ${add.length ? `<div class="eyebrow">${L('PARA AÑADIR', 'TO ADD')}</div><div class="wlist">${add.map(x => `<label class="witem chk"><input type="checkbox" data-in="gun" data-id="${x.id}" data-e="${x.e ? 1 : ''}" ${gunPicked(u.who, x.id, x.e) ? 'checked' : ''}><span class="box"></span><span><b>${esc(x.label)}</b><small>${x.e ? L('Experimental', 'Experimental') : esc(x.kind || '')}</small></span></label>`).join('')}</div>` : ''}</div></div>`;
  },
  bar() { const c = gunsOf(u0('wp').who); const n = c ? (c.offered || []).length + (c.left || []).length : 0; return {extra: [{t: L('Añadir armas', 'Add guns'), a: 'add-guns', dis: !n}]}; },
  act: {
    who: b => { const u = u0('wp'); u.who = b.dataset.who; u.sel = null; bump(); },
    wview: b => { u0('wp').view = b.dataset.wview; bump(); },
    wsel: b => { u0('wp').sel = b.dataset.id; bump(); },
    'add-guns': () => { const u = u0('wp'), c = gunsOf(u.who); if (!c) return; for (const x of [...(c.offered || []), ...(c.left || [])]) if (!gunPicked(u.who, x.id, false)) toggleGun(u.who, x.id, false); toast(L('Armas marcadas para añadir.', 'Guns marked to add.')); }
  },
  input(el) {
    const u = u0('wp');
    if (el.dataset.in === 'arm') setArm(el.dataset.k, u.who, el.checked);
    if (el.dataset.in === 'gun') toggleGun(u.who, el.dataset.id, !!el.dataset.e);
  }
};

// ---- Munición
const AMMO_COL = ['var(--pink)', 'var(--coral)', 'var(--teal)', 'var(--violet)'];
const AMMO_ES = {pistol: 'Pistola', smg: 'Subfusil', rifle: 'Fusil', shotgun: 'Escopeta', sniper: 'Francotirador', marksman: 'Fusil táctico', mg: 'Ametralladora', minigun: 'Minigun', rpg: 'Lanzacohetes', grenadelauncher: 'Lanzagranadas'};
const ammoOf = w => (slot()?.ammo || []).filter(x => x.inv === (w === 'jason' ? 1 : 0));
const ammoLabel = x => L(AMMO_ES[x.type] ? AMMO_ES[x.type] : x.label, x.label);
const segs = (v, m, col) => { const n = 12, on = Math.round((m ? v / m : 0) * n); return `<span class="segs">${Array.from({length: n}, (_, i) => `<i style="${i < on ? `background:${col}` : ''}"></i>`).join('')}</span>`; };
const setAmmo = (x, v) => setValue('ammo', kMoney, {inv: x.inv, idx: x.idx, value: x.value, newValue: Math.max(0, Math.min(x.max, Math.round(v))), label: x.label});
const municion = {
  needSave: true,
  view() {
    const u = u0('am'), list = ammoOf(u.who);
    if (!list.length) return `<div class="panel"><p class="lead">${L('Este personaje no tiene munición en la partida.', 'This character has no ammo in the save.')}</p></div>`;
    if (!list.some(x => kMoney(x) === u.sel)) u.sel = kMoney(list[0]);
    const cur = list.find(x => kMoney(x) === u.sel), nv = shownAmmo(cur), diff = nv - cur.value;
    const d = data('slot'), miss = dataReady(d) ? d.missingAmmo?.characters?.find(c => c.key === u.who)?.missing || [] : [];
    return `<div class="am-grid"><div><div class="side-h"><h1 class="big">${L('Reserva de munición', 'Ammo reserve')}</h1>${whoPills(u.who)}</div>
        <div class="am-cards">${list.map((x, i) => { const col = AMMO_COL[i % 4], v = shownAmmo(x); return `<button class="card am ${kMoney(x) === u.sel ? 'on' : ''}" data-a="asel" data-k="${kMoney(x)}" style="--ac:${col}">
          <div class="eyebrow" style="color:${col}">${esc(ammoLabel(x).toUpperCase())}</div><div class="am-v"><b>${nf(v)}</b> <span>${L('cartuchos', 'rounds')}</span></div>${segs(v, x.max, col)}<div class="note">${L('Guardado', 'Saved')} ${nf(x.value)} · ${L('máx.', 'max')} ${nf(x.max)}</div></button>`; }).join('')}</div></div>
      <div class="card side"><h2 class="hd">${L('Ajustar carga', 'Adjust load')}</h2><div class="eyebrow">${esc(ammoLabel(cur).toUpperCase())}</div>
        <label class="fld"><span>${L('CARTUCHOS', 'ROUNDS')}</span><input class="in" type="number" min="0" max="${cur.max}" value="${nv}" data-in="ammo"></label>
        <div class="kv"><span>${L('Diferencia', 'Difference')}</span><b class="${diff >= 0 ? 't' : 'c'}">${diff >= 0 ? '+' : '−'}${nf(Math.abs(diff))}</b></div>
        <button class="btn wide" data-a="afull">${L('Carga completa', 'Full load')}</button>
        ${miss.length ? `<div class="eyebrow mt">${L('AÑADIR TIPOS AUSENTES', 'ADD MISSING TYPES')} · ${exp()}</div>${miss.map(m => `<label class="tgl"><span><b>${esc(m.label)}</b><small>${nf(m.full)} ${L('cartuchos', 'rounds')}</small></span><span class="switch"><input type="checkbox" data-in="miss" data-id="${m.id}" ${picked('missingAmmo', u.who, m.id) ? 'checked' : ''}><span></span></span></label>`).join('')}`
          : `<p class="note">${L('Añadir tipos ausentes · experimental: no falta ningún tipo.', 'Add missing types · experimental: no type is missing.')}</p>`}</div></div>`;
  },
  bar() { const u = u0('am'), n = (draft().ammo || []).filter(x => x.inv === (u.who === 'jason' ? 1 : 0)).length; return {status: !n ? undefined : `${who(u.who)} · ${n === 1 ? L('1 cambio pendiente', '1 pending change') : nf(n) + L(' cambios pendientes', ' pending changes')}`, dot: n ? 'pend' : '', extra: [{t: L('Reponer todo', 'Refill all'), a: 'arefill'}]}; },
  act: {
    who: b => { const u = u0('am'); u.who = b.dataset.who; u.sel = null; bump(); },
    asel: b => { u0('am').sel = b.dataset.k; bump(); },
    afull: () => { const x = ammoOf(u0('am').who).find(a => kMoney(a) === u0('am').sel); if (x) setAmmo(x, x.full || x.max); },
    arefill: () => { for (const x of ammoOf(u0('am').who)) if (shownAmmo(x) < (x.full || x.max)) setAmmo(x, x.full || x.max); }
  },
  input(el) {
    const u = u0('am');
    if (el.dataset.in === 'ammo') { const x = ammoOf(u.who).find(a => kMoney(a) === u.sel); if (x) setAmmo(x, Number(el.value) || 0); }
    if (el.dataset.in === 'miss') togglePick('missingAmmo', u.who, el.dataset.id, el.checked);
  },
  keepFocus: true
};

// ---- Inventario
const consOf = w => { const d = data('slot'); return dataReady(d) ? d.consumables?.characters?.find(c => c.key === w) : null; };
const CONS_ES = {adrenaline: 'Adrenalina', cigarettes: 'Cigarrillos', cigar: 'Puro'};
const inventario = {
  needSave: true,
  view() {
    const u = u0('inv'), d = data('slot'); if (d === undefined) return wait(); if (d.failed) return failed(d);
    const c = consOf(u.who); if (!c || c.problem) return `<div class="panel"><p class="lead">${L('El inventario de este personaje no se puede leer.', 'This character’s inventory can’t be read.')}</p></div>`;
    return `<div class="side-h"><h1 class="big">${L('Inventario', 'Inventory')}</h1>${whoPills(u.who)}</div>
      <div class="inv-grid">${(c.consumables || []).map((x, i) => { const on = picked('consumables', u.who, x.id), v = on ? x.max : x.value, col = AMMO_COL[i % 4];
        return `<div class="card inv"><div class="eyebrow">${L('CONSUMIBLE', 'CONSUMABLE')}</div><h3>${esc(L(CONS_ES[x.key] || x.label, x.label))}</h3>${ring(x.max ? v / x.max : 0, col, 110, 8, nf(v))}
          <div class="inv-f"><span class="note">${L('Capacidad', 'Capacity')} ${nf(x.max)}</span><button class="btn sm ${on ? 'pri' : ''}" data-a="cmax" data-id="${x.id}" ${x.state === 'full' && !on ? 'disabled' : ''}>${x.state === 'full' && !on ? L('Lleno', 'Full') : on ? L('Al máximo', 'Maxed') : L('Máximo', 'Max')}</button></div></div>`; }).join('')}</div>`;
  },
  bar() { return {extra: [{t: L('Maximizar consumibles', 'Max consumables'), a: 'call'}]}; },
  act: {
    who: b => { u0('inv').who = b.dataset.who; bump(); },
    cmax: b => { const w = u0('inv').who; togglePick('consumables', w, b.dataset.id, !picked('consumables', w, b.dataset.id)); },
    call: () => { for (const w of ['lucia', 'jason']) { const c = consOf(w); if (!c || c.problem) continue; for (const x of c.consumables || []) if (x.state !== 'full' && !picked('consumables', w, x.id)) togglePick('consumables', w, x.id, true); } }
  }
};

export const screens = {armas, municion, inventario};
