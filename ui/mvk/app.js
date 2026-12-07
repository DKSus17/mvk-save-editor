// MVK Save Editor V3: the shell (top bar, six-area sidebar, section tabs, action bar, legal footer) and the router over
// the native screens. Every screen is an object {view, bar, act, input, mount, needSave, live, fill} in its area's module.
import {afterSave} from './pcsave.js';
import {S, $, $$, L, LANGS, RTL, esc, nf, api, toast, modal, closeModal, menu, closeMenu, slot, slots, slotName, platform, hasSave, setLang, dirty, pending, saveNow,
  copyDialog, afterWrite, dropDraft, draft, onRefresh, refresh, bump, forget, errText} from './core.js';
import {screens as A} from './partida.js';
import {screens as B} from './vehiculos.js';
import {screens as Cq} from './equipo.js';
import {screens as D} from './mundo.js';
import {screens as E, FLOW_ACTS, flow, mustSignIn} from './sistema.js';
import {statusSave} from './partida.js';

const SC = {...A, ...B, ...Cq, ...D, ...E};
const IC = {
  partida: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  personaje: 'M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM5 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2',
  vehiculos: 'M3 16h18M5 16l1-5a3 3 0 0 1 3-2h6a3 3 0 0 1 3 2l1 5M7 16v2M17 16v2',
  equipo: 'M3 4h18v4H3zM5 8v11h14V8M10 12h4',
  mundo: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  sistema: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4'
};
const AREAS = [
  ['partida', ['Partida', 'Game'], [['inicio', 'Inicio', 'Home'], ['resumen', 'Resumen', 'Summary']]],
  ['personaje', ['Personaje', 'Character'], [['dinero', 'Dinero', 'Money'], ['personajes', 'Personajes', 'Characters'], ['vestuario', 'Vestuario', 'Wardrobe']]],
  ['vehiculos', ['Vehículos', 'Vehicles'], [['garaje', 'Garaje', 'Garage'], ['taller', 'Taller 3D', '3D shop'], ['catalogo', 'Vehículos', 'Vehicles'], ['especiales', 'Vehículos especiales', 'Special vehicles'], ['limitados', 'Limitados/Glitched', 'Limited/Glitched']]],
  ['equipo', ['Equipo', 'Gear'], [['armas', 'Armas y accesorios', 'Weapons and attachments'], ['municion', 'Munición', 'Ammo'], ['inventario', 'Inventario', 'Inventory']]],
  ['mundo', ['Mundo', 'World'], [['coleccionables', 'Coleccionables', 'Collectibles'], ['progreso', 'Progreso y misiones', 'Progress and missions'], ['mundo', 'Mundo y teletransporte', 'World and teleport'], ['estadisticas', 'Estadísticas', 'Stats'], ['trucos', 'Trucos', 'Cheats']]],
  ['sistema', ['Sistema', 'System'], [['datos', 'Datos del guardado', 'Save data'], ['xfer', 'Transferencias PS5', 'PS5 transfers'], ['config', 'Configuración', 'Settings'], ['copias', 'Copias de seguridad', 'Backups'], ['creditos', 'Créditos', 'Credits']]]
];
const areaOf = tab => AREAS.find(a => a[2].some(t => t[0] === tab));
const tabName = tab => { const t = areaOf(tab)[2].find(x => x[0] === tab); return L(t[1], t[2]); };
const set = (el, h) => { if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } };

function chrome() {
  const st = S.st, ar = areaOf(S.tab);
  document.documentElement.lang = S.lang; document.documentElement.dir = RTL.includes(S.lang) ? 'rtl' : 'ltr';
  set($('#nav'), AREAS.map(([id, n]) => `<button class="nav-item" type="button" data-area="${id}" ${id === ar[0] ? 'aria-current="true"' : ''}><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[id]}"/></svg><span>${L(...n)}</span></button>`).join('') + '<div class="nav-ver">MVK / V3</div>');
  set($('#tabs'), ar[2].map(([id, es, en]) => `<button class="tab" type="button" data-tab="${id}" ${id === S.tab ? 'aria-current="true"' : ''}>${L(es, en)}</button>`).join(''));
  $('#app').className = 'app area-' + ar[0];
  $('#crumb-a').textContent = L(...ar[1]); $('#crumb-b').textContent = tabName(S.tab);
  const s = slot();
  $('#slot-t').innerHTML = hasSave(st) && s ? `<b>${platform()}</b> · ${esc(slotName(s))}` : esc(L('Sin partida', 'No save'));
  $('#slot').disabled = !hasSave(st);
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === S.lang))); const ls = $('#langsel'); if (ls && ls.value !== S.lang) ls.value = S.lang;
  $('#mod').textContent = L('Versión modificada no oficial', 'Unofficial modified version');
}

// the action bar: the screen's own, or the default (pending edits + Save changes)
function actionBar() {
  const sc = SC[S.tab], s = slot();
  let b = sc.needSave && !hasSave(S.st) ? {status: L('Sin partida cargada', 'No save loaded'), dot: '', btns: [{t: 'PC Save', a: 'open-pc'}, {t: 'PS5 Save', a: 'go:xfer', pri: 1}]} : (sc.bar?.() || {});
  const n = hasSave(S.st) && s ? pending(s.file) : 0;
  const saving = S.st?.job?.status === 'running' && ['patch', 'restore'].includes(S.st.job.kind);
  if (b.status === undefined || b.status === null) b.status = saving ? L('Guardando…', 'Saving…') : n ? (n === 1 ? L('1 cambio pendiente', '1 pending change') : nf(n) + L(' cambios pendientes', ' pending changes')) : statusSave();
  if (b.dot === undefined) b.dot = n ? 'pend' : '';
  if (!b.btns) b.btns = [...(b.extra || []), ...(sc.needSave ? [{t: L('Guardar cambios', 'Save changes'), a: 'save', pri: 1, dis: saving || (!n && !s?.modified)}] : [])];
  const h = `<span class="st"><i class="dot ${b.dot || ''}" ${b.status ? '' : 'hidden'}></i><span>${esc(b.status || '')}</span></span><span class="acts">${b.btns.map((x, i) => `<button class="btn ${x.pri ? 'pri' : ''}" type="button" data-bar="${i}" ${x.dis ? 'disabled' : ''}>${esc(x.t)}</button>`).join('')}</span>`;
  S.btns = b.btns; set($('#actionbar'), h);
}

// the view: drawn again when the screen, the language, the save, the drafts or the data change (S.ver), or a live
// screen's slice of the engine state; the focused field and its caret are put back
function view() {
  const sc = SC[S.tab], st = S.st;
  const key = JSON.stringify([S.tab, S.lang, S.file, S.ver, hasSave(st), st?.selectionId, (st?.slots || []).map(x => [x.file, x.modified, x.changes?.length]), typeof sc.live === 'function' ? sc.live(st) : '']);
  if (key === S.vkey) return;
  S.vkey = key;
  const v = $('#view'), a = document.activeElement, keep = a && v.contains(a) && a.dataset?.in ? {sel: `[data-in="${a.dataset.in}"]${a.dataset.k ? `[data-k="${CSS.escape(a.dataset.k)}"]` : ''}${a.dataset.key ? `[data-key="${CSS.escape(a.dataset.key)}"]` : ''}`, s: a.selectionStart, e: a.selectionEnd} : null;
  const scroll = v.scrollTop, page = document.scrollingElement, pageY = page?.scrollTop || 0, inner = keepScroll(v), tall = v.scrollHeight;
  const gated = sc.needSave && !hasSave(st);
  const cls = (sc.fill && !gated ? 'fill ' : '') + 'v-' + S.tab, same = v.className === cls;
  v.className = cls;
  v.innerHTML = gated ? gate() : sc.view();
  // the same screen drawn again keeps its place: pictures and lists drawn anew start with no height, so the view is held
  // at its old height until they have loaded (otherwise the browser pulls the scroll up and it stays there)
  if (same && !sc.fill && (scroll || pageY)) holdHeight(v, tall);
  v.scrollTop = scroll;
  if (page) page.scrollTop = pageY;
  if (same) inner();                                  // its lists stay where they were
  if (keep) { const n = v.querySelector(keep.sel); if (n) { n.focus({preventScroll: true}); try { if (keep.s != null) n.setSelectionRange(keep.s, keep.e); } catch { /* number inputs */ } } }
  if (!gated) sc.mount?.();
}
// the scrolled lists inside the view (thumbnails, the arsenal, the catalogue, checklists…), found again in the new drawing
// by their tag and classes and their place among the elements with the same ones
function keepScroll(v) {
  const sig = el => el.tagName + '.' + [...el.classList].filter(c => c !== 'on').sort().join('.');
  const saved = [], seen = {};
  for (const el of v.querySelectorAll('*')) {
    const k = sig(el), i = seen[k] = (seen[k] ?? -1) + 1;
    if (el.scrollTop || el.scrollLeft) saved.push([k, i, el.scrollTop, el.scrollLeft]);
  }
  return () => {
    if (!saved.length) return;
    const now = {};
    for (const el of v.querySelectorAll('*')) { const k = sig(el); (now[k] ||= []).push(el); }
    for (const [k, i, t, l] of saved) { const el = now[k]?.[i]; if (el) { el.scrollTop = t; el.scrollLeft = l; } }
  };
}
let holdT = 0;
function holdHeight(v, tall) {
  v.querySelector(':scope > .scroll-hold')?.remove();
  const gap = tall - v.scrollHeight; if (gap <= 0) return;
  const h = document.createElement('div'); h.className = 'scroll-hold'; h.setAttribute('aria-hidden', 'true'); h.style.cssText = `height:${gap}px;pointer-events:none`;
  v.append(h);
  const imgs = [...v.querySelectorAll('img')].filter(i => !i.complete);
  clearTimeout(holdT);
  const done = () => { clearTimeout(holdT); if (h.isConnected) h.remove(); };
  if (!imgs.length) { holdT = setTimeout(done, 120); return; }
  let left = imgs.length; for (const i of imgs) { const f = () => { if (--left <= 0) done(); }; i.addEventListener('load', f, {once: true}); i.addEventListener('error', f, {once: true}); }
  holdT = setTimeout(done, 1500);
}
function gate() {
  return `<div class="card photo gate" style="background-image:url('art/texture-night-city-1600.webp')"><div class="eyebrow c">${L('SIN PARTIDA', 'NO SAVE')}</div><h1 class="big">${L('Primero necesitas una partida', 'You need a save first')}</h1>
    <p class="lead">${L('Descarga una partida de tu PS5 o abre un archivo local para editarla aquí.', 'Download a save from your PS5 or open a local file to edit it here.')}</p>
    <div class="row-acts"><button class="btn pri" data-a="go:xfer">PS5 Save</button><button class="btn pri" data-a="open-pc">PC Save</button><button class="btn" data-a="open-file">${L('Abrir archivo', 'Open file')}</button><button class="btn" data-a="open-prev">${L('Descargas anteriores', 'Previous downloads')}</button></div></div>`;
}
function render() { if (!S.st) return; if (!slots().some(x => x.file === S.file)) S.file = slots()[0]?.file || null; chrome(); view(); actionBar(); }
onRefresh(render);

function go(tab) {
  if (!SC[tab]) return;
  closeMenu();
  S.tab = tab; S.area = areaOf(tab)[0]; S.err = null; if (tab !== 'xfer') S.step = null;
  SC[tab].enter?.(); S.vkey = ''; render(); $('#view').scrollTop = 0;
  if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
}
if (SC[location.hash.slice(1)]) { S.tab = location.hash.slice(1); S.area = areaOf(S.tab)[0]; }
window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (SC[t] && t !== S.tab) go(t); });
{ const ls = $('#langsel'); ls.innerHTML = LANGS.map(([c, n]) => `<option value="${c}">${n}</option>`).join(''); ls.value = S.lang; ls.onchange = () => setLang(ls.value).then(() => { S.vkey = ''; render(); }); }
window.addEventListener('mvk-go', e => go(e.detail));
window.addEventListener('mvk-opened', () => { forget(); S.ui = {}; go('resumen'); });

// ---- polling: the engine's state; a finished save or restore reads the data again
let lastSel = null, lastJob = null;
async function poll() {
  try {
    const st = await api('/api/state');
    const j = st.job || {}, was = lastJob;
    S.st = st;
    if (lastSel !== null && st.selectionId !== lastSel) { forget(); S.ui = {}; for (const x of st.slots || []) dropDraft(x.file); S.ver++; }
    lastSel = st.selectionId;
    // a save or restore this page started (S.saving) is over, however quick it was; a download seen running is over
    const mine = S.saving && j.status !== 'running' && ['patch', 'restore'].includes(j.kind);
    if (mine || (was && was.status === 'running' && j.status !== 'running' && ['patch', 'restore', 'download'].includes(was.kind))) {
      const kind = mine ? j.kind : was.kind;
      const files = (st.slots || []).map(x => x.file);
      // a failed write keeps the unsaved edits: only the data is read again
      if (j.error) { for (const f of files) forget(f); bump(); } else afterWrite(files);
      if (j.error) { const e = j.error; toast(L('No se pudo completar: ', 'Couldn’t finish: ') + errText(e) + (e.part ? ` (${e.part}${e.field ? ' · ' + e.field : ''})` : '')); }
      else toast(kind === 'patch' ? L('Cambios guardados.', 'Edits saved.') : kind === 'restore' ? L('Originales restaurados.', 'Originals restored.') : L('Partida descargada.', 'Save downloaded.'));
      S.saving = null;
      if (kind === 'patch' && !j.error && mine) afterSave(st);
    }
    lastJob = {kind: j.kind, status: j.status};
    $('#app').classList.remove('offline');
    render();
  } catch { $('#app').classList.add('offline'); }
  setTimeout(poll, 1000);
}

// ---- slot selector (state 06)
function slotMenu(btn) {
  const list = slots(); if (!list.length) return;
  menu(btn, list.map(x => ({t: slotName(x) + (x.modified ? ' ·' : ''), k: x.file, sel: x.file === S.file})), f => { S.file = f; S.vkey = ''; S.ver++; render(); }, {head: L('PARTIDAS DISPONIBLES', 'AVAILABLE SAVES')});
}

// ---- events
const GLOBAL = {
  save: () => saveNow(), copy: () => copyDialog(),
  undo: () => { const s = slot(); if (s) { dropDraft(s.file); bump(); } },
  'open-pc': () => A.inicio.act['open-pc'](), 'open-file': () => A.inicio.act['open-file'](), 'open-prev': () => A.inicio.act['open-prev'](),
  ...FLOW_ACTS
};
function doAct(a, el) {
  if (a.startsWith('go:')) { go(a.slice(3)); return; }
  const sc = SC[S.tab];
  const fn = sc.act?.[a] || GLOBAL[a];
  if (fn) fn(el); else console.warn('MVK: no action', a);
}
document.addEventListener('click', e => {
  const lg = e.target.closest('[data-lang]');
  if (lg) { setLang(lg.dataset.lang).then(() => { S.vkey = ''; render(); }); return; }
  const ar = e.target.closest('[data-area]'); if (ar) { go(AREAS.find(x => x[0] === ar.dataset.area)[2][0][0]); return; }
  const tb = e.target.closest('.tab[data-tab]'); if (tb) { go(tb.dataset.tab); return; }
  if (e.target.closest('#slot')) { slotMenu($('#slot')); return; }
  const bb = e.target.closest('[data-bar]'); if (bb && S.btns) { const x = S.btns[+bb.dataset.bar]; if (x && !bb.disabled) doAct(x.a, bb); return; }
  if (e.target.closest('#modal')) return;
  const b = e.target.closest('[data-a]');
  if (b && !b.disabled) { doAct(b.dataset.a, b); return; }
  // the pill groups: data-<name> attributes on .pl buttons are their screen's actions
  const pl = e.target.closest('.pl'); if (pl && !pl.disabled) { const k = Object.keys(pl.dataset).find(k => k !== 'lang'); if (k) doAct(k, pl); }
});
const onIn = e => {
  const el = e.target.closest('[data-in]'); if (!el || e.target.closest('#modal')) return;
  const live = el.type === 'search' || el.type === 'checkbox' || el.tagName === 'SELECT';
  if (e.type === 'input' && !live) return;
  if (e.type === 'change' && el.type === 'search') return;
  if (e.type === 'input' && (el.type === 'checkbox' || el.tagName === 'SELECT')) return;
  SC[S.tab].input?.(el, e);
};
document.addEventListener('input', onIn);
document.addEventListener('change', onIn);
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'host') { e.preventDefault(); doAct('use-host', e.target); }
  if (e.key === 'Enter' && e.target.matches?.('input[data-in]:not([type="checkbox"])')) e.target.dispatchEvent(new Event('change', {bubbles: true}));
});

// ---- command palette (Ctrl K)
let palIdx = 0, palItems = [];
const commands = () => {
  const out = [];
  for (const [a, n, ts] of AREAS) for (const [id, es, en] of ts) out.push({label: L(...n) + ' / ' + L(es, en), run: () => go(id)});
  out.push({label: L('Buscar mi PS5', 'Find my PS5'), run: () => { go('xfer'); FLOW_ACTS.discover(); }});
  if (hasSave(S.st)) out.push({label: L('Guardar cambios', 'Save changes'), run: () => saveNow()});
  if (S.st?.canQuit) out.push({label: L('Salir de MVK Save Editor', 'Quit MVK Save Editor'), run: () => modal(`<h3>${L('¿Salir?', 'Quit?')}</h3><p>${L('Se pierden los cambios sin guardar.', 'Edits you haven’t saved are lost.')}</p><div class="dlg-acts"><button class="btn" data-m="close">${L('Cancelar', 'Cancel')}</button><button class="btn bad" data-m="q">${L('Salir', 'Quit')}</button></div>`,
    a => { if (a === 'q') api('/api/quit', {}).finally(() => { document.body.innerHTML = `<p style="padding:32px">${L('MVK Save Editor se ha cerrado. Puedes cerrar esta pestaña.', 'MVK Save Editor has closed. You can close this tab.')}</p>`; }); })});
  return out;
};
function drawPal() {
  const q = $('#pal-q').value.trim().toLowerCase();
  palItems = commands().filter(c => !q || c.label.toLowerCase().includes(q));
  palIdx = Math.min(palIdx, Math.max(0, palItems.length - 1));
  $('#pal-list').innerHTML = palItems.map((c, i) => `<li role="option" data-i="${i}" aria-selected="${i === palIdx}">${esc(c.label)}</li>`).join('');
}
const openPal = () => { $('#pal').hidden = false; $('#pal-q').value = ''; $('#pal-q').placeholder = L('Ir a una pantalla o ejecutar una orden', 'Go to a screen or run a command'); palIdx = 0; drawPal(); $('#pal-q').focus(); };
const closePal = () => { $('#pal').hidden = true; };
const runPal = () => { const c = palItems[palIdx]; closePal(); c?.run(); };
$('#pal').addEventListener('mousedown', e => { if (e.target.id === 'pal') closePal(); const li = e.target.closest('li[data-i]'); if (li) { palIdx = +li.dataset.i; runPal(); } });
$('#pal-q').addEventListener('input', () => { palIdx = 0; drawPal(); });
$('#pal-q').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { palIdx = Math.min(palIdx + 1, palItems.length - 1); drawPal(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { palIdx = Math.max(palIdx - 1, 0); drawPal(); e.preventDefault(); }
  else if (e.key === 'Enter') { runPal(); e.preventDefault(); } else if (e.key === 'Escape') closePal();
});
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#pal').hidden ? openPal() : closePal(); } });
window.addEventListener('beforeunload', e => { if (hasSave(S.st) && slots().some(x => dirty(x.file))) { e.preventDefault(); e.returnValue = ''; } });

poll();
