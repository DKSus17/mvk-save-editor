// Partida (Inicio, Resumen) and Personaje (Dinero, Personajes, Vestuario).
import {S, L, Lv, dt, esc, nf, money, who, api, toast, modal, closeModal, slot, slots, slotName, platform, data, dataReady, draft, setValue, kMoney, shownMoney,
  bump, refresh, art, pill, exp, pills, wait, failed, ring, errText, hasSave, fetchOnce, copyDialog} from './core.js';
import {openPC} from './pcsave.js';
import {attach, showChar, control, assets, thumbUrl} from './m3d.js';

const statusSave = () => { const s = slot(); return s ? `${L('Guardado', 'Save')} ${slotName(s).toLowerCase().startsWith('manual') ? slotName(s).toLowerCase() : slotName(s)} · ${platform()}` : ''; };
export {statusSave};
const itemsOf = () => slot()?.items || [];
const cashOf = w => itemsOf().find(x => x.kind === 'cash' && x.inv === (w === 'jason' ? 1 : 0));
const featured = (id, file) => { const d = data('slot', file); return dataReady(d) ? d.featured?.find(f => f.id === id) : null; };
export const playtime = () => {
  const f = featured('time_played'); const e = f && (f.entries.find(x => x.owner === 0) || f.entries[0]);
  if (!e) return ''; const m = Math.floor(e.value / 60000); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};
export const overallPct = () => { const c = data('comp'); const v = dataReady(c) ? c.checklist?.overall?.stored : featured('overall_pct')?.entries?.[0]?.value; return v == null ? null : Math.round(v); };

// ---- Inicio
const inicio = {
  live: true,
  view() {
    return `<div class="card photo hero" style="${art('hero.webp')}"><div class="eyebrow c">${L('GTA VI / MODO HISTORIA', 'GTA VI / STORY MODE')}</div><h1>MVK</h1><h2>SAVE EDITOR</h2><p>${L('Abre una partida en este equipo o tráela desde la consola.', 'Open a save on this computer or bring it from the console.')}</p></div>
      <div class="grid2"><button class="tile" type="button" data-a="go:xfer"><div class="eyebrow c">${L('CONSOLA', 'CONSOLE')}</div><h3>PS5 Save</h3><p>${L('Descarga tu partida de la PS5 y envíala de vuelta.', 'Download your save from the PS5 and send it back.')}</p></button>
      <button class="tile" type="button" data-a="open-pc"><div class="eyebrow t">VICTORY BY BOGDY</div><h3>PC Save</h3><p>${L('Un ZIP de tu partida local.', 'A ZIP of your local save.')}</p></button></div>
      <div class="grid2"><button class="tile" type="button" data-a="open-file"><div class="eyebrow">${L('ARCHIVO LOCAL', 'LOCAL FILE')}</div><h3>${L('Abrir carpeta', 'Open folder')}</h3><p>${L('Guardados descifrados compatibles', 'Compatible decrypted saves')}</p></button>
      <button class="tile" type="button" data-a="open-prev"><div class="eyebrow t">${L('EN ESTE EQUIPO', 'ON THIS COMPUTER')}</div><h3>${L('Descargas anteriores', 'Previous downloads')}</h3><p>${L('Selecciona una copia local para continuar.', 'Pick a local copy to continue.')}</p></button></div>
      <input type="file" id="file-in" hidden>`;
  },
  fill: true,
  bar() { return {status: hasSave(S.st) ? statusSave() : L('Sin partida cargada', 'No save loaded'), dot: hasSave(S.st) ? 'ok' : '', btns: [{t: 'PS5 Save', a: 'go:xfer'}, {t: 'PC Save', a: 'open-pc', pri: 1}]}; },
  act: {'open-file': openFile, 'open-prev': openPrev, 'open-pc': openPC}
};
export function openFile() {
  const inp = document.getElementById('file-in') || Object.assign(document.body.appendChild(document.createElement('input')), {type: 'file', id: 'file-in', hidden: true});
  inp.value = '';
  inp.onchange = async () => {
    const f = inp.files?.[0]; if (!f) return;
    try { const buf = await f.arrayBuffer(); S.st = await api('/api/local-open?name=' + encodeURIComponent(f.name), buf, true); S.file = null; toast(L('Partida abierta: ', 'Save opened: ') + f.name); window.dispatchEvent(new Event('mvk-opened')); }
    catch (e) { toast(errText(e)); }
  };
  inp.click();
}
const stamp = s => { const m = String(s || '').match(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/); if (!m) return String(s || ''); const d = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]); return dt(d); };
export {stamp};
export async function openPrev() {
  modal(`<div class="eyebrow t">${L('EN ESTE EQUIPO', 'ON THIS COMPUTER')}</div><h3>${L('Descargas anteriores', 'Previous downloads')}</h3>${wait(L('Buscando copias…', 'Looking for copies…'))}<div class="dlg-acts"><button class="btn" data-m="close">${L('Cerrar', 'Close')}</button></div>`, null, 'dlg-wide');
  let lib = {files: []}, hist = {sessions: []};
  try { [lib, hist] = await Promise.all([api('/api/local-library'), api('/api/local-history').catch(() => ({sessions: []}))]); } catch { /* none */ }
  const rows = [...(lib.files || []).map(f => ({k: 'f:' + f.id, t: f.name, s: (f.platform ? f.platform.toUpperCase() + ' · ' : 'PC · ') + dt(f.modified * 1000, {})})),
    ...(hist.sessions || []).map(x => ({k: 'h:' + x, t: L('Descarga de PS5', 'PS5 download'), s: stamp(x)}))];
  modal(`<div class="eyebrow t">${L('EN ESTE EQUIPO', 'ON THIS COMPUTER')}</div><h3>${L('Descargas anteriores', 'Previous downloads')}</h3>
    ${rows.length ? `<div class="pick-list">${rows.map(r => `<button class="pick-row" data-m="open" data-k="${esc(r.k)}"><b>${esc(r.t)}</b><span>${esc(r.s)}</span></button>`).join('')}</div>` : `<p>${L('No hay copias locales todavía. Descarga una partida de tu PS5 o abre un archivo.', 'No local copies yet. Download a save from your PS5 or open a file.')}</p>`}
    <div class="dlg-acts"><button class="btn" data-m="close">${L('Cerrar', 'Close')}</button><button class="btn pri" data-m="file">${L('Abrir archivo', 'Open file')}</button></div>`, async (a, b) => {
    if (a === 'file') { closeModal(); openFile(); return; }
    if (a !== 'open') return;
    const k = b.dataset.k;
    try { S.st = k.startsWith('f:') ? await api('/api/local-reopen', {id: k.slice(2)}) : await api('/api/open-history', {session: k.slice(2)}); closeModal(); S.file = null; window.dispatchEvent(new Event('mvk-opened')); }
    catch (e) { toast(errText(e)); }
  }, 'dlg-wide');
}

// ---- Resumen
const charCard = (w, extra = '') => {
  const c = cashOf(w);
  return `<div class="card photo portrait" style="${art(w + '-portrait-1200.webp')}"><div class="pc-foot"><h3>${w === 'jason' ? 'Jason Duval' : 'Lucía Caminos'}</h3>
    <div class="eyebrow ${w === 'jason' ? 't' : ''}">${L('EFECTIVO', 'CASH')}</div><div class="cash">${c ? money(shownMoney(c)) : '—'}</div>${extra}</div></div>`;
};
const resumen = {
  needSave: true,
  view() {
    const s = slot(), items = itemsOf(), bank = items.find(x => x.kind === 'bank'), sav = items.find(x => x.kind === 'savings');
    const n = slotName(s), num = (n.match(/\d+/) || [''])[0], pct = overallPct();
    return `<h1 class="big">${L('Resumen de la partida', 'Save summary')}</h1>
      <div class="card photo banner" style="${art('texture-night-city-1600.webp')}"><div class="eyebrow">${num ? L('GUARDADO MANUAL', 'MANUAL SAVE') : L('PARTIDA', 'SAVE')}</div>
        <div class="banner-row"><span class="banner-n">${esc(num || n)}</span><span class="banner-t">${esc(playtime())}</span></div></div>
      <div class="sum-grid">${charCard('lucia')}${charCard('jason')}
        <div class="card bank"><div class="eyebrow c">${L('CUENTA BUCKME', 'BUCKME ACCOUNT')}</div><div class="bal">${bank ? money(shownMoney(bank)) : '—'}</div>
          <div class="kv"><span>Family Savings</span><b class="c">${sav ? money(shownMoney(sav)) : '—'}</b></div>
          <div class="kv"><span>${L('Progreso total', 'Total progress')}</span><b class="t">${pct == null ? '…' : pct + ' %'}</b></div></div></div>`;
  },
  bar() { return {extra: [{t: L('Copiar a otras partidas', 'Copy to other saves'), a: 'copy', dis: slots().length < 2}]}; }
};

// ---- Dinero
const FUND = {bank: ['Cuenta BuckMe', 'BuckMe account'], savings: ['Family Savings', 'Family Savings'], stash: ['Alijo (experimental)', 'Stash (experimental)'], pending: ['Pagos pendientes (experimental)', 'Pending payments (experimental)']};
const fundName = x => x.kind === 'cash' ? L('Efectivo · ', 'Cash · ') + who(x.inv === 1 ? 'jason' : 'lucia') : L(...(FUND[x.kind] || [x.kind, x.kind]));
const dinero = {
  needSave: true,
  view() {
    const items = itemsOf(), u = S.ui.money ||= {}, showExp = !!u.exp;
    const list = items.filter(x => showExp || !x.experimental);
    const cur = list.find(x => kMoney(x) === u.sel) || list.find(x => x.kind === 'bank') || list[0];
    if (!cur) return `<div class="panel"><p class="lead">${L('Esta partida no tiene fondos editables.', 'This save has no editable funds.')}</p></div>`;
    u.sel = kMoney(cur);
    const bank = items.find(x => x.kind === 'bank'), sav = items.find(x => x.kind === 'savings');
    const mini = (x, label, cls) => x ? `<button class="card mini ${kMoney(x) === u.sel ? 'on' : ''}" data-a="fund" data-k="${kMoney(x)}"><div class="eyebrow ${cls}">${label}</div><b>${money(shownMoney(x))}</b></button>` : '';
    const nv = shownMoney(cur), diff = nv - cur.value;
    return `<div class="money-grid"><div class="money-l">
        <button class="card photo bank-big ${kMoney(bank || {}) === u.sel ? 'on' : ''}" style="${art('texture-night-city-1600.webp')}" ${bank ? `data-a="fund" data-k="${kMoney(bank)}"` : ''}><div class="eyebrow c">BUCKME</div><div class="bal xl">${bank ? money(shownMoney(bank)) : '—'}</div><div class="sub">${L('Saldo actual', 'Current balance')}</div></button>
        <div class="mini-row">${mini(sav, 'FAMILY SAVINGS', 'c')}${mini(cashOf('lucia'), L('EFECTIVO · LUCÍA', 'CASH · LUCÍA'), '')}${mini(cashOf('jason'), L('EFECTIVO · JASON', 'CASH · JASON'), 't')}</div></div>
      <div class="card side"><h2 class="hd">${L('Editar saldo', 'Edit balance')}</h2>
        <label class="fld"><span>${L('FONDO', 'FUND')}</span><select class="in" data-in="fund">${list.map(x => `<option value="${kMoney(x)}" ${kMoney(x) === u.sel ? 'selected' : ''}>${esc(fundName(x))}</option>`).join('')}</select></label>
        <label class="fld"><span>${L('NUEVO SALDO', 'NEW BALANCE')}</span><div class="in-row"><input class="in" type="number" min="0" max="${cur.max}" step="1" value="${nv}" data-in="amount"><button class="btn" data-a="max">${L('Máximo', 'Max')}</button></div></label>
        <div class="kv"><span>${L('Diferencia', 'Difference')}</span><b class="${diff >= 0 ? 't' : 'c'}" id="m-diff">${diff >= 0 ? '+' : '−'}${money(Math.abs(diff))}</b></div>
        <p class="note">${L('Límite de este fondo: ', 'This fund’s limit: ')}${money(cur.max)}</p>
        <button class="btn lnk more" data-a="exp" aria-expanded="${showExp}">${L('Opciones experimentales', 'Experimental options')} ›</button>
        ${showExp ? `<p class="note">${exp()} ${L('Alijo y pagos pendientes: el juego puede tratarlos de forma distinta. Haz copia antes.', 'Stash and pending payments: the game may treat them differently. Back up first.')}</p>` : ''}</div></div>`;
  },
  bar() { return null; },
  act: {
    fund: b => { S.ui.money.sel = b.dataset.k; bump(); },
    max: () => { const x = itemsOf().find(i => kMoney(i) === S.ui.money.sel); if (x) { setValue('money', kMoney, {inv: x.inv, idx: x.idx, value: x.value, newValue: x.max, label: fundName(x)}); } },
    exp: () => { S.ui.money.exp = !S.ui.money.exp; bump(); }
  },
  input(el) {
    if (el.dataset.in === 'fund') { S.ui.money.sel = el.value; bump(); return; }
    const x = itemsOf().find(i => kMoney(i) === S.ui.money.sel); if (!x) return;
    const v = Math.max(0, Math.min(x.max, Math.round(Number(el.value) || 0)));
    setValue('money', kMoney, {inv: x.inv, idx: x.idx, value: x.value, newValue: v, label: fundName(x)});
  },
  keepFocus: true
};

// ---- Personajes
const LV = [['muscle', 'Fuerza', 'Strength'], ['cardio', 'Cardio', 'Cardio'], ['focus', 'Concentración', 'Focus']];
const levelsOf = w => { const W = data('world'); return dataReady(W) ? W.levels?.characters?.find(c => c.key === w) : null; };
const lvNow = (w, k) => draft().world?.levels?.[w]?.[k] ?? levelsOf(w)?.levels?.[k]?.value;
const lvMax = (w, k) => { const W = data('world'); return W?.levels?.charMax?.[w]?.[k] ?? W?.levels?.max?.[k] ?? levelsOf(w)?.levels?.[k]?.max ?? 5; };
function setLevel(w, k, v) {
  const d = draft(), base = levelsOf(w)?.levels?.[k]?.value, wd = d.world ||= {};
  const lv = wd.levels ||= {}; const c = lv[w] ||= {};
  if (v === base) delete c[k]; else c[k] = v;
  if (!Object.keys(c).length) delete lv[w]; if (!Object.keys(lv).length) delete wd.levels;
  bump();
}
const personajes = {
  needSave: true,
  view() {
    const W = data('world');
    const attrs = w => {
      const col = w === 'jason' ? 'var(--teal)' : 'var(--pink)';
      const L1 = levelsOf(w);
      return `<div class="attrs"><div class="eyebrow ${w === 'jason' ? 't' : ''}">${L('ATRIBUTOS', 'ATTRIBUTES')}</div><div class="rings">${LV.map(([k, es, en]) => {
        const v = lvNow(w, k), m = lvMax(w, k);
        return `<div class="rg">${ring(L1 ? v / m : 0, col, 92, 7, L1 ? `${v}/${m}` : '…')}<span>${L(es, en)}</span></div>`;
      }).join('')}</div></div>`;
    };
    const card = w => `<div class="pcol">${charCard(w, '')}<div class="card attr-card">${W === undefined ? wait() : W?.failed ? esc(errText(W.failed)) : attrs(w)}
      <div class="attr-foot"><div><div class="eyebrow ${w === 'jason' ? 't' : ''}">${L('EFECTIVO', 'CASH')}</div><b>${cashOf(w) ? money(shownMoney(cashOf(w))) : '—'}</b></div><button class="btn lnk" data-a="levels" data-w="${w}">${L('Editar niveles', 'Edit levels')} ›</button></div></div></div>`;
    return `<div class="char-grid">${card('lucia')}${card('jason')}</div>`;
  },
  bar() { return null; },
  act: {
    levels: b => {
      const w = b.dataset.w; if (!levelsOf(w)) return;
      const draw = () => `<div class="eyebrow ${w === 'jason' ? 't' : ''}">${L('NIVELES', 'LEVELS')} · ${who(w).toUpperCase()}</div><h3>${L('Editar niveles', 'Edit levels')}</h3>
        <div class="steppers">${LV.map(([k, es, en]) => { const v = lvNow(w, k), m = lvMax(w, k); return `<div class="stp"><span>${L(es, en)}</span><div class="stp-c"><button class="btn sm" data-m="dn" data-k="${k}" ${v <= 0 ? 'disabled' : ''}>−</button><b>${v} / ${m}</b><button class="btn sm" data-m="up" data-k="${k}" ${v >= m ? 'disabled' : ''}>+</button></div></div>`; }).join('')}</div>
        <p class="note">${exp()} ${L('Los niveles se escriben como los escribe el juego.', 'Levels are written the way the game writes them.')}</p>
        <div class="dlg-acts"><button class="btn" data-m="maxall">${L('Todo al máximo', 'All to max')}</button><button class="btn pri" data-m="close">${L('Hecho', 'Done')}</button></div>`;
      const h = (a, el, m) => {
        if (a === 'up' || a === 'dn') { const k = el.dataset.k; setLevel(w, k, Math.max(0, Math.min(lvMax(w, k), lvNow(w, k) + (a === 'up' ? 1 : -1)))); }
        if (a === 'maxall') for (const [k] of LV) setLevel(w, k, lvMax(w, k));
        m.querySelector('.dlg').innerHTML = draw();
      };
      modal(draw(), h);
    }
  }
};

// ---- Vestuario: the fitting room and the outfit editor (engine/outfiteditor.py)
const CAT = [['tops', 'Torso', 'Tops'], ['bottoms', 'Pantalones', 'Bottoms'], ['shoes', 'Calzado', 'Shoes'], ['more', 'Más', 'More']];
const CAMS = [['front', 'Cuerpo', 'Body'], ['face', 'Cara', 'Face'], ['torso', 'Torso', 'Torso'], ['legs', 'Piernas', 'Legs'], ['feet', 'Calzado', 'Shoes']];
const BASE_STATE = '44e21c90';
const oeChar = w => { const o = data('oe'); return dataReady(o) ? o.characters?.find(c => c.key === w) : null; };
const gmIndex = () => { const g = data('garments'); if (!dataReady(g)) return null; return (g.__by ||= new Map(g.garments.map(x => [x.id, x]))); };
const GNS = {};   // garment names per language (GET /api/garment-names, display only; the game ships no text in Arabic, so English stays there)
const GN_API = {es: 'es', fr: 'fr', de: 'de', ru: 'ru', ja: 'ja', zh: 'zh-CN'};
function loadGN() { const l = S.lang, a = GN_API[l]; if (a && GNS[l] === undefined) { GNS[l] = false; api('/api/garment-names?lang=' + a).then(r => { GNS[l] = r?.names || {}; bump(); }).catch(() => {}); } }
const enName = id => { const g = gmIndex()?.get(id); return g?.readable || g?.label || id; };
const gName = id => (GNS[S.lang] && GNS[S.lang][id]) || enName(id);
const oeOrig = (c, slotId) => { const x = c.slots.find(z => z.slot === slotId); return !x || x.empty ? null : {kits: x.kits.map(k => [k.id, k.state]), label: x.label, flag: x.flag}; };
const oeNow = (w, c, slotId) => { const u = S.ui.wd; const st = u.stage?.[w]?.[slotId]; if (st !== undefined) return st; const d = draft().outfitEditor?.[w]?.slots || {}; return slotId in d ? d[slotId] : oeOrig(c, slotId); };
function catOf(id) { const c = gmIndex()?.get(id)?.cat; return c === 'tops' || c === 'bottoms' || c === 'shoes' ? c : 'more'; }
const vestuario = {
  needSave: true,
  view() {
    const u = S.ui.wd ||= {who: 'lucia', cat: 'tops', cam: 'front', stage: {}, tried: null, sel: null};
    const w = u.who, O = data('oe'), G = data('garments'), c = oeChar(w);
    data('models3d');
    if (O === undefined || G === undefined) return wait();
    if (O?.failed) return failed(O);
    if (!c || c.problem) return `<div class="panel"><p class="lead">${L('El editor de conjuntos no puede leer esta partida.', 'The outfit editor can’t read this save.')}</p></div>`;
    const editable = c.slots.filter(x => x.listed !== false && x.slot !== c.current?.slot);
    if (!editable.some(x => x.slot === u.slot)) u.slot = editable.find(x => !x.empty)?.slot || editable[0]?.slot;
    const n = editable.findIndex(x => x.slot === u.slot) + 1;
    const t = oeNow(w, c, u.slot), kits = t?.kits || [];
    const worn = (c.current?.kits || []).map(k => k.id);
    const show = [...kits.map(k => k[0])]; if (u.tried && !show.includes(u.tried)) show.push(u.tried);
    u.show = (show.length ? show : worn);
    loadGN();
    const owned = new Set(c.owned || []), srch = u.q ? window.SGSearch?.compile(u.q) : null, hit = id => !srch || srch.test([gName(id), enName(id), catOf(id)]);
    const inCat = id => srch ? hit(id) : catOf(id) === u.cat;
    const list = [...kits.map(k => k[0]).filter(inCat).map(id => ({id, on: true})), ...[...owned].filter(id => inCat(id) && !kits.some(k => k[0] === id) && gmIndex()?.get(id)?.who !== (w === 'lucia' ? 'jason' : 'lucia')).slice(0, 60).map(id => ({id, on: false}))];
    const A = S.ui.m3dA;
    const card = x => { const th = thumbUrl(A, w, x.id); return `<button class="gcard ${u.sel === x.id ? 'on' : ''}" data-a="g-sel" data-id="${x.id}"><span class="gth">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : ''}</span><span class="gnm">${esc(gName(x.id))}</span><span class="gst ${x.on ? 'worn' : ''}">${x.on ? L('Puesto', 'Worn') : u.tried === x.id ? L('Probando', 'Trying') : L('Probar', 'Try on')}</span></button>`; };
    const sel = u.sel && (kits.some(k => k[0] === u.sel) || owned.has(u.sel)) ? u.sel : null;
    const staged = u.stage?.[w]?.[u.slot] !== undefined;
    return wdcNote() + `<div class="wd-grid"><div class="card stage-card"><div class="stage-head"><div class="eyebrow">${L('PROBADOR 3D', '3D FITTING ROOM')}</div>${pills([['lucia', 'Lucía'], ['jason', 'Jason']], w, 'who')}</div>
        <h2 class="hd xl">${who(w)}</h2>
        <div class="stage3d char" data-3d="char"><div class="stage-rings"></div></div><p class="stage-msg note"></p>
        <div class="stage-cams">${pills(CAMS.map(([k, es, en]) => [k, L(es, en)]), u.cam, 'cam')}</div></div>
      <div class="card side wd-side"><div class="eyebrow">${L('EDITOR DE CONJUNTOS', 'OUTFIT EDITOR')}</div>
        <div class="oe-head"><h2 class="hd xl">${L('Conjunto', 'Outfit')} ${String(n).padStart(2, '0')}</h2><select class="in sm" data-in="oe-slot" aria-label="${L('Conjunto', 'Outfit')}">${editable.map((x, i) => `<option value="${x.slot}" ${x.slot === u.slot ? 'selected' : ''}>${L('Conjunto', 'Outfit')} ${String(i + 1).padStart(2, '0')}${x.empty ? ' · ' + L('vacío', 'empty') : ''}</option>`).join('')}</select></div>
        ${pills(CAT.map(([k, es, en]) => [k, L(es, en)]), u.cat, 'cat')}
        <input class="in search" type="search" placeholder="${L('Buscar prenda', 'Search garments')}" value="${esc(u.q || '')}" data-in="oe-q" aria-label="${L('Buscar prenda', 'Search garments')}">
        <div class="gcards">${list.length ? list.map(card).join('') : `<p class="note">${L('Sin prendas de este tipo.', 'No garments of this kind.')}</p>`}</div>
        <div class="gsel"><div><div class="eyebrow">${L('PRENDA SELECCIONADA', 'SELECTED GARMENT')}</div><b>${sel ? esc(gName(sel)) : '—'}</b></div>
          <div class="row-acts"><button class="btn sm" data-a="g-colors" ${sel ? '' : 'disabled'}>${L('Colores', 'Colours')}</button>
          ${sel && kits.some(k => k[0] === sel) ? `<button class="btn sm" data-a="g-off">${L('Quitar prenda', 'Remove garment')}</button>` : `<button class="btn sm" data-a="g-on" ${sel ? '' : 'disabled'}>${L('Añadir al conjunto', 'Add to outfit')}</button>`}</div></div>
        <div class="row-acts osh-row"><button class="btn sm" data-a="osh-copy" ${shareCur() ? '' : 'disabled'}>${L('Copiar código', 'Copy code')}</button><button class="btn sm" data-a="osh-file" ${shareCur() ? '' : 'disabled'}>${L('Descargar archivo', 'Download file')}</button><button class="btn sm" data-a="osh-import">${L('Importar conjunto', 'Import outfit')}</button></div>
        ${clothesRow()}
        <button class="btn lnk more" data-a="g-adv">${L('Opciones avanzadas', 'Advanced options')} ›</button>${staged ? `<p class="note pink">${L('Conjunto modificado: pulsa Guardar conjunto.', 'Outfit changed: press Save outfit.')}</p>` : ''}</div></div>`;
  },
  mount() {
    const u = S.ui.wd; const host = document.querySelector('[data-3d="char"]'); if (!host || !u) return;
    attach('char', host);
    if (!S.ui.m3dA) assets().then(A => { S.ui.m3dA = A; bump(); }).catch(() => {});
    showChar('char', u.who, u.show || []);
  },
  bar() {
    const u = S.ui.wd || {}; const staged = !!(u.stage?.[u.who] && Object.keys(u.stage[u.who]).length);
    return {status: L('Editor de conjuntos · experimental', 'Outfit editor · experimental'), dot: 'pend', btns: [{t: L('Deshacer', 'Undo'), a: 'oe-undo', dis: !staged && !draft().outfitEditor}, {t: L('Guardar conjunto', 'Save outfit'), a: 'oe-commit', dis: !staged}, {t: L('Guardar cambios', 'Save changes'), a: 'save', pri: 1}]};
  },
  act: {
    who: b => { const u = S.ui.wd; u.who = b.dataset.who; u.slot = null; u.sel = null; u.tried = null; bump(); },
    cat: b => { S.ui.wd.cat = b.dataset.cat; bump(); },
    cam: b => { S.ui.wd.cam = b.dataset.cam; control('char', b.dataset.cam); bump(); },
    'g-sel': b => { const u = S.ui.wd, id = b.dataset.id, c = oeChar(u.who), t = oeNow(u.who, c, u.slot); u.sel = id; u.tried = (t?.kits || []).some(k => k[0] === id) ? null : (u.tried === id ? null : id); bump(); },
    'g-on': () => stageEdit(t => { const u = S.ui.wd; const kits = (t?.kits || []).filter(k => catOf(k[0]) !== catOf(u.sel) || u.cat === 'more'); return {kits: [...kits, [u.sel, BASE_STATE]], label: t?.label || '00000000', flag: t?.flag || 0}; }),
    'g-off': () => stageEdit(t => { const kits = (t?.kits || []).filter(k => k[0] !== S.ui.wd.sel); return kits.length ? {...t, kits} : null; }),
    'wdc-hide': () => { S.ui.wdc.hidden = S.ui.wdc.sig; bump(); },
    'g-colors': colorsDialog,
    'osh-copy': () => { const t = shareCur(); if (!t) return; const code = SH().encode(S.ui.wd.who, t.kits, t.label, t.flag || 0);
      const done = () => toast(L('Código copiado. Pégalo en un chat o en «Importar conjunto».', 'Code copied. Paste it in a chat or in “Import outfit”.'));
      const fb = () => { const ta = document.createElement('textarea'); ta.value = code; document.body.append(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* none */ } ta.remove(); ok ? done() : toast(L('No se pudo copiar. Usa «Descargar archivo».', 'Couldn’t copy. Use “Download file”.')); };
      navigator.clipboard?.writeText ? navigator.clipboard.writeText(code).then(done, fb) : fb(); },
    'osh-file': () => { const t = shareCur(), u = S.ui.wd; if (!t) return; const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([SH().buildFile([{character: u.who, label: t.label, flag: t.flag || 0, kits: t.kits.map(k => [k[0], k[1]]), name: 'Outfit'}])], {type: 'application/json'}));
      a.download = SH().fileName('mvk-' + u.who + '-outfit'); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
    'osh-import': importDialog,
    'all-clothes': allClothesDialog,
    'all-clothes-undo': undoAllClothes,
    'g-adv': () => modal(`<div class="eyebrow">${L('EDITOR DE CONJUNTOS', 'OUTFIT EDITOR')}</div><h3>${L('Opciones avanzadas', 'Advanced options')}</h3><p>${L('Cada conjunto guarda una lista de prendas, un nombre y un indicador. MVK escribe solo prendas que el juego ya ha escrito para este personaje; el motor rechaza el resto y explica el motivo al guardar.', 'Each outfit holds a list of garments, a name and a flag. MVK writes only garments the game has written for this character; the engine refuses the rest and says why when saving.')}</p><div class="dlg-acts"><button class="btn pri" data-m="close">${L('Entendido', 'Got it')}</button></div>`),
    'oe-commit': () => { const u = S.ui.wd, st = u.stage[u.who] || {}, d = draft(); const oe = d.outfitEditor ||= {}; const cw = oe[u.who] ||= {slots: {}}; const c = oeChar(u.who);
      for (const [sl, t] of Object.entries(st)) { if (JSON.stringify(t) === JSON.stringify(oeOrig(c, sl))) delete cw.slots[sl]; else cw.slots[sl] = t; }
      if (!Object.keys(cw.slots).length) delete oe[u.who]; if (!Object.keys(oe).length) delete d.outfitEditor;
      u.stage[u.who] = {}; u.tried = null; toast(L('Conjunto listo. Guarda los cambios para escribirlo.', 'Outfit ready. Save changes to write it.')); bump(); },
    'oe-undo': () => { const u = S.ui.wd; if (u.stage[u.who] && Object.keys(u.stage[u.who]).length) u.stage[u.who] = {}; else { delete draft().outfitEditor; } u.tried = null; bump(); }
  },
  input(el) { if (el.dataset.in === 'oe-q') { S.ui.wd.q = el.value; bump(); return; } if (el.dataset.in === 'oe-slot') { const u = S.ui.wd; u.slot = el.value; u.sel = null; u.tried = null; bump(); } }
};
// ---- Dar toda la ropa: every garment of the catalogue each character doesn't own (engine items.apply {add: [{owner, item}]}),
// picked as the classic page's "Unlock all clothing for both" picks them: clothing (level 4) in the clothing categories and
// piercings, for that character, not owned yet; story items and luxury watches only when their switch is on (owning a
// mission's outfit early can stop that mission; a hideout's watch may not be picked up). Picks stop where the inventory
// would pass the catalogue's itemLimit, so a nearly full save gets what fits instead of the whole edit being refused.
// The picks this button made are remembered here (per save) so Undo takes back only those; the draft keeps the engine's shape.
const CLOTH_CATS = new Set(['tops', 'bottoms', 'shoes', 'hats', 'glasses', 'jewellery', 'underwear', 'bags', 'other', 'piercings']);
const ALL_CLOTHES = {};
const akey = a => a.owner + ':' + a.item;
const allMine = () => ALL_CLOTHES[slot()?.file] || new Set();
const allAdds = () => { const m = allMine(); return (draft().items?.add || []).filter(a => !a.gun && m.has(akey(a))); };
function clothesPlan(story, watch) {
  const C = data('catalog'), I = data('items'); if (!dataReady(C) || !dataReady(I)) return null;
  const m = allMine(), cur = (draft().items?.add || []).filter(a => !m.has(akey(a))), out = [], per = {lucia: 0, jason: 0}, left = {lucia: 0, jason: 0};
  for (const w of ['lucia', 'jason']) {
    const c = (I.characters || []).find(x => x.key === w);
    if (!c || c.problem) continue;
    const code = w === 'jason' ? 'J' : 'L', have = new Set(c.have || []), mine = cur.filter(a => a.owner === w);
    const picked = new Set(mine.map(a => a.item));
    let room = (C.itemLimit ?? I.itemLimit ?? 4095) - (c.items || 0) - mine.length;
    for (const e of C.items || []) {
      if (e.l !== 4 || !CLOTH_CATS.has(e.cat) || !String(e.c || '').includes(code) || have.has(e.id) || picked.has(e.id)) continue;
      if ((e.tg || []).includes('story') && !story) continue;
      if ((e.tg || []).includes('watch') && !watch) continue;
      if (room <= 0) { left[w]++; continue; }
      out.push({owner: w, item: e.id}); picked.add(e.id); room--; per[w]++;
    }
  }
  return {out, per, left, keep: cur};
}
function clothesRow() {
  const n = allAdds().length;
  return `<div class="row-acts osh-row">${n ? `<span class="note pink">${Lv('{n} prendas se darán al guardar.', '{n} garments are given when you save.', {n: nf(n)})}</span><button class="btn sm" data-a="all-clothes-undo">${L('Deshacer', 'Undo')}</button>`
    : `<button class="btn sm" data-a="all-clothes">${L('Dar toda la ropa', 'Give all clothing')}</button>`}</div>`;
}
function undoAllClothes() {
  const d = draft(), m = allMine();
  if (d.items?.add) { d.items.add = d.items.add.filter(a => a.gun || !m.has(akey(a))); if (!d.items.add.length) delete d.items; }
  delete ALL_CLOTHES[slot()?.file]; bump();
}
function allClothesDialog() {
  data('catalog'); data('items');
  const st = {story: false, watch: false};
  const draw = () => { const p = clothesPlan(st.story, st.watch);
    const body = !p ? `<p class="note">${L('Cargando el catálogo…', 'Loading the catalogue…')}</p>`
      : `<p>${Lv('Lucía recibirá {l} prendas y Jason {j}.', 'Lucia gets {l} garments and Jason {j}.', {l: nf(p.per.lucia), j: nf(p.per.jason)})}</p>${p.left.lucia + p.left.jason ? `<p class="note">${Lv('{n} no caben: el inventario está casi lleno, así que se añaden las que caben.', '{n} don’t fit: the inventory is nearly full, so only what fits is added.', {n: nf(p.left.lucia + p.left.jason)})}</p>` : ''}`;
    return `<div class="eyebrow">${L('VESTUARIO', 'WARDROBE')}</div><h3>${L('Dar toda la ropa', 'Give all clothing')}</h3>
      <p>${L('Da a Lucía y a Jason todas las prendas del catálogo que aún no tienen. No incluye peinados, maquillaje ni tatuajes (los gestionan las tiendas del juego).', 'Gives Lucia and Jason every garment of the catalogue they don’t own yet. Hairstyles, make-up and tattoos stay out (the game’s shops manage those).')}</p>
      <div class="row-fld"><b>${L('Incluir objetos de la historia', 'Include story items')}</b><label class="switch"><input type="checkbox" id="ac-story" ${st.story ? 'checked' : ''}><span></span></label></div>
      ${st.story ? `<p class="note pink">${L('Solo si ya has acabado la historia: tener antes la ropa de una misión puede bloquearla.', 'Only if you’ve finished the story: owning a mission’s outfit early can stop that mission.')}</p>` : ''}
      <div class="row-fld"><b>${L('Incluir relojes de lujo', 'Include luxury watches')}</b><label class="switch"><input type="checkbox" id="ac-watch" ${st.watch ? 'checked' : ''}><span></span></label></div>
      ${st.watch ? `<p class="note pink">${L('Solo si ya has saqueado los relojes de los escondites de bandas.', 'Only if you’ve looted the gang hideouts’ watches.')}</p>` : ''}
      ${body}<div class="dlg-acts"><button class="btn" data-m="close">${L('Cancelar', 'Cancel')}</button><button class="btn pri" data-m="go" ${p && p.out.length ? '' : 'disabled'}>${L('Dar la ropa', 'Give clothing')}</button></div>`; };
  const wire = () => { for (const [id, k] of [['ac-story', 'story'], ['ac-watch', 'watch']]) { const el = document.getElementById(id); if (el) el.onchange = () => { st[k] = el.checked; redraw(); }; } };
  const redraw = () => { const box = document.querySelector('#modal .dlg'); if (!box) return; box.innerHTML = draw(); wire(); };
  modal(draw(), a => {
    if (a !== 'go') return;
    const p = clothesPlan(st.story, st.watch); if (!p || !p.out.length) return;
    const d = draft();
    d.items = {...(d.items || {}), add: [...p.keep, ...p.out]};
    ALL_CLOTHES[slot()?.file] = new Set(p.out.map(akey));
    closeModal(); toast(L('La ropa se dará al guardar.', 'The clothing is given when you save.')); bump();
  }, 'dlg-wide');
  wire();
  if (!dataReady(data('catalog')) || !dataReady(data('items'))) {
    const t0 = Date.now(), iv = setInterval(() => {
      if (!document.getElementById('ac-story') || Date.now() - t0 > 30000) { clearInterval(iv); return; }
      if (dataReady(data('catalog')) && dataReady(data('items'))) { clearInterval(iv); redraw(); }
    }, 400);
  }
}

// ---- share codes and outfit files (engine/outfitshare.py, ui/outfitshare.js): read strictly, shown first, then staged like a hand-made outfit
const SH = () => window.SGOutfitShare;
const shareCur = () => { const u = S.ui.wd, c = u && oeChar(u.who), t = c && u.slot ? oeNow(u.who, c, u.slot) : null; return t && t.kits?.length && t.label && t.label !== '00000000' ? t : null; };
const SHERR = {share_empty: ['Pega un código primero o abre un archivo de conjunto.', 'Paste a code first, or open an outfit file.'],
  share_too_long: ['Eso es demasiado largo para ser un código de conjunto.', 'That is too long to be an outfit code.'],
  share_not_code: ['No es un código de conjunto. Empiezan por SG1-L- (Lucía) o SG1-J- (Jason).', 'That isn’t an outfit code. They start with SG1-L- (Lucia) or SG1-J- (Jason).'],
  share_version: ['Hecho con una versión más nueva. Actualiza e inténtalo de nuevo.', 'Made by a newer version. Update and try again.'],
  share_checksum: ['El código no cuadra: copia el código entero otra vez.', 'This code doesn’t add up: copy the whole code again.'],
  share_bad_code: ['El código es correcto pero no contiene un conjunto válido.', 'The code adds up, but it isn’t a valid outfit.'],
  share_bad_file: ['Ese archivo no es un archivo de conjuntos válido.', 'That file isn’t a valid outfit file.'],
  share_too_big: ['El archivo es demasiado grande para ser de conjuntos.', 'That file is too big for an outfit file.']};
// an earlier clothing edit that is missing from this download (GET /api/wardrobe-check, engine/wardrobecheck.py)
function wdcNote() {
  const W = S.ui.wdc ||= {sig: '', report: null, hidden: ''};
  if (!S.st?.hasSession || S.st.localEdit) return '';
  const sig = JSON.stringify([S.st.selectionId, (S.st.slots || []).length]);
  if (W.sig !== sig) { W.sig = sig; W.report = null; api('/api/wardrobe-check').then(r => { if (W.sig === sig) { W.report = r; bump(); } }).catch(() => {}); return ''; }
  const r = W.report; if (!r || !['missing', 'elsewhere'].includes(r.status) || W.hidden === sig) return '';
  const missing = r.status === 'missing';
  return `<div class="card wd-check" role="alert"><div class="eyebrow">${L('AVISO', 'NOTICE')}</div><h3>${missing ? L('Tu edición de ropa anterior no está en estas partidas', 'Your earlier clothing edit isn’t in these saves') : L('Tu edición de ropa anterior está en otra partida', 'Your earlier clothing edit is in another save')}</h3>
    <p class="note">${missing ? L('MVK dio ropa a una partida en una descarga anterior, pero ninguna de las que ha enviado la PS5 ahora la tiene. Suele deberse a que el envío no terminó o a que la sincronización automática de PS Plus devolvió una copia antigua. Abre esa descarga en «Descargas anteriores» y vuelve a enviarla, o repite la edición, y carga la partida desde Cargar partida, no Continuar.', 'MVK gave clothes to a save in an earlier download, but none of the saves the PS5 sent this time has them. Usually the send-back didn’t finish or PS Plus auto-sync put an older copy back. Open that download under Earlier downloads and send it back, or repeat the edit, and load the save from Load Game, not Continue.') : L('Otra partida sí tiene la ropa: cárgala desde Cargar partida en el juego.', 'Another save does have the clothes: load it from Load Game in the game.')}</p>
    <div class="row-acts"><button class="btn sm" data-a="wdc-hide">${L('Ocultar', 'Hide')}</button></div></div>`;
}
function importDialog() {

  const u = S.ui.wd, c = oeChar(u.who); if (!c) return;
  const slotsOk = c.slots.filter(x => x.listed !== false && x.slot !== c.current?.slot);
  let list = null, pick = 0, err = '';
  const draw = () => `<div class="eyebrow">${L('EDITOR DE CONJUNTOS', 'OUTFIT EDITOR')}</div><h3>${L('Importar conjunto', 'Import outfit')}</h3>
    <p class="note">${L('Pega un código (SG1-…) o abre un archivo .sgoutfit.json. Se lee con comprobaciones estrictas y el conjunto queda preparado en la ranura que elijas; tú decides si lo guardas.', 'Paste a code (SG1-…) or open a .sgoutfit.json file. It is read strictly and the outfit is staged in the slot you pick; you decide whether to save it.')}</p>
    <textarea id="osh-text" class="in" rows="3" placeholder="SG1-L-…" spellcheck="false"></textarea>
    <div class="row-acts"><button class="btn sm" data-m="read">${L('Leer código', 'Read code')}</button><label class="btn sm">${L('Abrir archivo', 'Open file')}<input id="osh-file" type="file" accept=".json,application/json" hidden></label></div>
    ${err ? `<p class="note pink" role="alert">${esc(err)}</p>` : ''}
    ${list ? `<div class="osh-list"><label>${L('Conjunto', 'Outfit')} <select class="in sm" id="osh-pick">${list.map((o, i) => `<option value="${i}" ${i === pick ? 'selected' : ''}>${esc(o.name || 'Outfit ' + (i + 1))} · ${o.character === 'jason' ? 'Jason' : 'Lucía'} · ${o.kits.length} ${L('prendas', 'garments')}</option>`).join('')}</select></label>
      <p class="note">${list[pick].kits.map(k => esc(gName(k[0]))).join(', ') || '—'}</p>
      ${list[pick].character !== u.who ? `<p class="note pink">${L('Este conjunto es de ', 'This outfit is for ')}${list[pick].character === 'jason' ? 'Jason' : 'Lucía'}${L(': cambia de personaje en el probador para usarlo.', ': switch character in the fitting room to use it.')}</p>` : `<label>${L('Ranura', 'Slot')} <select class="in sm" id="osh-slot">${slotsOk.map((x, i) => `<option value="${x.slot}" ${x.slot === u.slot ? 'selected' : ''}>${L('Conjunto', 'Outfit')} ${String(i + 1).padStart(2, '0')}${x.empty ? ' · ' + L('vacío', 'empty') : ''}</option>`).join('')}</select></label>`}</div>` : ''}
    <div class="dlg-acts"><button class="btn" data-m="close">${L('Cerrar', 'Close')}</button>${list && list[pick].character === u.who ? `<button class="btn pri" data-m="use">${L('Preparar en la ranura', 'Stage in slot')}</button>` : ''}</div>`;
  const redraw = text => { const m = document.querySelector('#modal .dlg'); m.innerHTML = draw(); if (text != null) m.querySelector('#osh-text').value = text; wire(); };
  const read = async (kind, text) => {
    err = ''; list = null; pick = 0;
    try { kind === 'code' ? SH().decode(text) : SH().parseFile(text); } catch (e) { const x = SHERR[e.code] || SHERR.share_bad_file; err = L(x[0], x[1]); redraw(kind === 'code' ? text : ''); return; }
    let r; try { r = await api('/api/outfit-editor/import', kind === 'code' ? {code: text} : {file: text}); } catch (e) { r = {refused: e.code || 'request_failed'}; }
    if (r.refused || !Array.isArray(r.outfits) || !r.outfits.length) { const x = SHERR[r.refused] || SHERR.share_bad_file; err = L(x[0], x[1]); }
    else { list = r.outfits; pick = Math.max(0, list.findIndex(o => o.character === u.who)); }
    redraw(kind === 'code' ? text : '');
  };
  const wire = () => {
    const m = document.querySelector('#modal');
    m.querySelector('#osh-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > SH().MAX_FILE) { err = L(...SHERR.share_too_big); redraw(''); return; } read('file', await f.text()); };
    m.querySelector('#osh-pick')?.addEventListener('change', e => { pick = +e.target.value; redraw(m.querySelector('#osh-text').value); });
  };
  modal(draw(), async (a, b, m) => {
    if (a === 'read') read('code', m.querySelector('#osh-text').value);
    if (a === 'use') { const o = list[pick], sl = m.querySelector('#osh-slot')?.value; if (!sl) return;
      (u.stage[u.who] ||= {})[sl] = {kits: o.kits.map(k => [k[0], k[1]]), label: o.label, flag: o.flag || 0}; u.slot = sl; u.sel = null; u.tried = null; closeModal(); bump();
      toast(L('Conjunto preparado. Pulsa Guardar conjunto.', 'Outfit staged. Press Save outfit.')); }
  });
  wire();
}
function stageEdit(fn) {
  const u = S.ui.wd, c = oeChar(u.who); if (!u.sel || !c) return;
  const t = oeNow(u.who, c, u.slot); (u.stage[u.who] ||= {})[u.slot] = fn(t ? JSON.parse(JSON.stringify(t)) : null); u.tried = null; bump();
}
// a garment's other colours: the garments with the same name before its colour in brackets
function colorsDialog() {
  const u = S.ui.wd, c = oeChar(u.who), idx = gmIndex(); if (!u.sel || !c || !idx) return;
  const base = s => String(s || '').replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase();
  const me = idx.get(u.sel), name = base(me?.readable || me?.label), owned = new Set(c.owned || []);
  const sibs = [...owned].filter(id => { const g = idx.get(id); return g && base(g.readable || g.label) === name && catOf(id) === catOf(u.sel); }).slice(0, 16);
  const colour = id => { const m = String(idx.get(id)?.readable || idx.get(id)?.label || '').match(/\(([^)]*)\)\s*$/); return m ? m[1] : gName(id); };
  const sw = id => { const t = colour(id).toLowerCase(); const tbl = [['black|negro', '#26232b'], ['white|blanco', '#ece7e4'], ['grey|gray|gris', '#7c7a82'], ['blue|azul|indigo|añil|denim', '#8fa6c4'], ['red|rojo', '#c4505a'], ['green|verde', '#6f9a6a'], ['brown|marr|tan', '#8a6a4f'], ['pink|rosa', '#ff86bf'], ['yellow|amar', '#e6c65a'], ['purple|violet|morad', '#9b7bd8'], ['orange|naranja', '#ffa18f'], ['beige|cream|crema', '#d9c7a8']].find(([re]) => new RegExp(re).test(t)); return tbl ? tbl[1] : '#a39aa8'; };
  const A = S.ui.m3dA, th = thumbUrl(A, u.who, u.sel);
  const draw = cur => `<div class="eyebrow">${L('CATÁLOGO', 'CATALOGUE')} / ${esc(L(...({tops: ['PARTES SUPERIORES', 'TOPS'], bottoms: ['PARTES INFERIORES', 'BOTTOMS'], shoes: ['CALZADO', 'SHOES']}[catOf(u.sel)] || ['OTRAS', 'OTHER'])))}</div>
    <h3>${esc(String(me?.readable || me?.label || u.sel).replace(/\s*\([^)]*\)\s*$/, ''))}</h3>
    <div class="col-grid"><div class="col-th">${th ? `<img src="${esc(th)}" alt="">` : ''}</div><div><div class="eyebrow">${L('COLORES DE LA PRENDA', 'GARMENT COLOURS')}</div>
      <div class="swatches">${sibs.map(id => `<button class="sw ${id === cur ? 'on' : ''}" data-m="sw" data-id="${id}" style="--sw:${sw(id)}" title="${esc(colour(id))}" aria-label="${esc(colour(id))}"></button>`).join('')}</div>
      <b class="col-name">${esc(colour(cur))}</b><div class="dlg-acts start"><button class="btn pri" data-m="try">${L('Probar prenda', 'Try garment')}</button></div></div></div>`;
  let cur = u.sel;
  modal(draw(cur), (a, b, m) => {
    if (a === 'sw') { cur = b.dataset.id; m.querySelector('.dlg').innerHTML = draw(cur); return; }
    if (a === 'try') { const t = oeNow(u.who, c, u.slot); const wornNow = (t?.kits || []).some(k => k[0] === u.sel);
      if (wornNow && cur !== u.sel) { const old = u.sel; (u.stage[u.who] ||= {})[u.slot] = {...t, kits: t.kits.map(k => k[0] === old ? [cur, BASE_STATE] : k)}; }
      else u.tried = cur;
      u.sel = cur; closeModal(); bump(); }
  }, 'dlg-wide');
}

export const screens = {inicio, resumen, dinero, personajes, vestuario};
export {copyDialog, fetchOnce};
