// MVK Save Editor V3: shared state, texts, the engine API, the edit drafts (in the engine's own patch shape), data
// loading, modals, menus and toasts. Every screen imports from here.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const LANG_KEY = 'save-garage-language';
// the interface languages: Spanish and English are written in the code (L(es, en)); the others are looked up by the English text
// in lang/<code>.js (lang/keys.js lists the English texts in the same order) and fall back to English where one is missing
export const LANGS = [['es', 'Español'], ['en', 'English'], ['fr', 'Français'], ['de', 'Deutsch'], ['ru', 'Русский'], ['zh', '中文'], ['ja', '日本語'], ['ar', 'العربية']];
const LOCALE = {es: 'es-ES', en: 'en-US', fr: 'fr-FR', de: 'de-DE', ru: 'ru-RU', zh: 'zh-CN', ja: 'ja-JP', ar: 'ar-EG-u-nu-latn'};
export const RTL = ['ar'];
export const S = {
  st: null, area: 'partida', tab: 'inicio', file: null, lang: 'es', ver: 0, vkey: '', ui: {}, err: null,
  consoles: [], searching: false, step: null, saving: null
};
const pickLang = l => (LANGS.some(x => x[0] === l) ? l : 'es');
try { S.lang = pickLang(localStorage.getItem(LANG_KEY)); } catch { /* private mode */ }
const TR = {};
export async function loadLang(l) {
  if (l === 'es' || l === 'en' || TR[l]) return;
  try {
    const [k, d] = await Promise.all([import('./lang/keys.js'), import('./lang/' + l + '.js')]);
    const m = new Map(); k.default.forEach((en, i) => { if (d.default[i]) m.set(en, d.default[i]); });
    TR[l] = m;
  } catch { TR[l] = new Map(); }
}
export const setLang = async l => { l = pickLang(l); await loadLang(l); S.lang = l; try { localStorage.setItem(LANG_KEY, l); } catch { /* private mode */ } };
export const locale = () => LOCALE[S.lang];
export const dt = (v, o = {day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'}) => new Date(v).toLocaleString(locale(), o);
// a text in the current language: Spanish and English are given, any other is found by its English text (and falls back to it)
export const MISS = new Set();   // English texts shown untranslated in the current language (for checking: window.__miss)
window.__miss = MISS;
export const L = (es, en) => { if (S.lang === 'es') return es; if (S.lang === 'en') return en; const t = TR[S.lang]?.get(en); if (t === undefined && /[A-Za-z]{3}/.test(en)) MISS.add(en); return t ?? en; };
// the same with {name} placeholders filled in
export const Lv = (es, en, v) => L(es, en).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
const nfs = {};
export const nf = (n, d = 0) => (nfs[S.lang + d] ||= new Intl.NumberFormat(locale(), {minimumFractionDigits: d, maximumFractionDigits: d})).format(Number(n) || 0);
export const money = n => ['es', 'fr', 'de', 'ru'].includes(S.lang) ? nf(n) + ' $' : '$' + nf(n);
export const who = k => (k === 'jason' ? 'Jason' : 'Lucía');
// ---- the engine
export async function api(path, body, raw) {
  const post = body !== undefined;
  const init = post ? {method: 'POST', headers: {'Content-Type': raw ? 'application/octet-stream' : 'application/json'}, body: raw ? body : JSON.stringify(body), signal: AbortSignal.timeout(120000)}
    : {cache: 'no-store', signal: AbortSignal.timeout(60000)};
  const r = await fetch(path, init);
  let d = null; try { d = await r.json(); } catch { /* empty */ }
  if (!r.ok) { const e = new Error((d && d.error) || 'request_failed'); e.code = e.message; e.detail = d && d.detail; throw e; }
  return d;
}
const ERR = {
  busy: ['Otra tarea está en curso. Espera a que termine.', 'Another task is running. Wait for it to finish.'],
  selection_changed: ['La partida abierta ha cambiado. Vuelve a intentarlo.', 'The open save changed. Try again.'],
  not_signed_in: ['Inicia sesión en GarlicSaves primero.', 'Sign in to GarlicSaves first.'],
  bad_slot: ['Esa partida ya no está disponible.', 'That save is no longer available.'],
  invalid_recovery_file: ['Ese archivo no es una partida descifrada compatible.', 'That file isn’t a compatible decrypted save.'],
  no_console: ['Primero elige una consola.', 'Pick a console first.'],
  save_bad_spot: ['Un coche va a una plaza que ya no existe o no admite coches. Quítalo en Garaje, vuelve a añadirlo y guarda otra vez.',
    'A car is headed to a spot that no longer exists or can’t take cars. Remove it in Garage, add it again and save once more.'],
  save_spot_taken: ['Esa plaza ya está ocupada. Quita el coche en Garaje y añádelo a otra plaza libre.', 'That spot is taken. Remove the car in Garage and add it to another free spot.'],
  save_no_free_spot: ['No quedan plazas libres. Da otro garaje en «Tus garajes» y vuelve a guardar.', 'No free spots left. Give another garage in “Your garages” and save again.'],
  request_failed: ['La solicitud falló.', 'The request failed.'], internal: ['Algo falló en el servicio local.', 'Something went wrong in the local service.']
};
export const errText = e => { const c = e?.code || e; const x = ERR[c]; return x ? L(x[0], x[1]) : L('Error: ', 'Error: ') + c + (e?.detail ? ' · ' + e.detail : ''); };

// ---- toast, modal, menu
export function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3800); }
let opener = null, onM = null;
export function modal(html, handler, cls = '') {
  closeMenu();
  const m = $('#modal'); opener = document.activeElement;
  m.innerHTML = `<div class="dlg ${cls}" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; onM = handler || null;
  document.body.classList.add('has-modal');
  (m.querySelector('[data-focus]') || m.querySelector('button, input, select'))?.focus({preventScroll: true});
}
export function closeModal() { const m = $('#modal'); if (m.hidden) return; m.hidden = true; m.innerHTML = ''; onM = null; document.body.classList.remove('has-modal'); opener?.isConnected && opener.focus?.({preventScroll: true}); }
export const modalOpen = () => !$('#modal').hidden;
document.addEventListener('click', e => {
  const m = $('#modal'); if (m.hidden) return;
  if (e.target === m) { closeModal(); return; }
  const b = e.target.closest('[data-m]'); if (!b || !m.contains(b)) return;
  if (b.dataset.m === 'close') { closeModal(); return; }
  onM?.(b.dataset.m, b, m);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else closeMenu(); } });
// a small menu under (or next to) an element: items [{t, k, sel, bad, head}]
let menuEl = null;
export function closeMenu() { menuEl?.remove(); menuEl = null; }
export function menu(anchor, items, onPick, {align = 'left', head = ''} = {}) {
  if (menuEl && menuEl.dataset.for === anchor.id && anchor.id) { closeMenu(); return; }
  closeMenu();
  const r = anchor.getBoundingClientRect(), m = menuEl = document.createElement('div');
  m.className = 'menu'; m.dataset.for = anchor.id || ''; m.setAttribute('role', 'menu');
  m.innerHTML = (head ? `<div class="menu-h">${esc(head)}</div>` : '') + items.map((x, i) => `<button type="button" role="menuitem" data-i="${i}" class="${x.bad ? 'bad' : ''}" aria-checked="${!!x.sel}">${esc(x.t)}${x.sel ? '<svg class="i ck" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>' : ''}</button>`).join('');
  document.body.append(m);
  const w = m.offsetWidth;
  m.style.top = Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 8) + 'px';
  m.style.left = Math.max(8, align === 'right' ? r.right - w : r.left) + 'px';
  m.querySelector('button')?.focus({preventScroll: true});
  m.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; closeMenu(); onPick(items[+b.dataset.i].k); };
  setTimeout(() => document.addEventListener('pointerdown', function h(e) { if (!m.contains(e.target) && e.target !== anchor) { if (menuEl === m) closeMenu(); document.removeEventListener('pointerdown', h); } }), 0);
}

// ---- the saves
export const hasSave = st => !!(st && (st.hasSession || st.localEdit));
export const slots = () => S.st?.slots || [];
export const slot = () => slots().find(x => x.file === S.file) || slots()[0] || null;
export function slotName(x) {
  if (!x) return L('Sin partida', 'No save');
  const t = String(x.subtitle || x.title || x.inner || x.file || '');
  if (/^\(Autosave\)/i.test(t) || /autosave/i.test(x.title || '')) return L('Autoguardado', 'Autosave');
  const m = t.match(/manual\s*(\d+)/i);
  return m ? 'Manual ' + m[1].padStart(2, '0') : t.replace(/^\(Autosave\)\s*/, '');
}
// where a save is from: a file opened here is a PS5 save (a decrypted SARC/memory.dat or an encrypted PS5 image) unless
// it came through PC Save, which names its source (state.platform.source); VIctory and Whiplash are the PC ports
export const platformName = src => src === 'xbox' ? 'Xbox' : src === 'victory' || src === 'whiplash' ? 'PC' : 'PS5';
export const platform = () => platformName(S.st?.platform?.source);

// ---- data loaded per save (cached until the save changes)
const DATA = {};
const URLS = {
  slot: f => '/api/slot?file=' + encodeURIComponent(f), world: f => '/api/world?file=' + encodeURIComponent(f), garage: f => '/api/garage?file=' + encodeURIComponent(f),
  comp: f => '/api/completion?file=' + encodeURIComponent(f), trophies: f => '/api/trophies?file=' + encodeURIComponent(f), items: f => '/api/items?file=' + encodeURIComponent(f),
  oe: f => '/api/outfit-editor?file=' + encodeURIComponent(f), savedata: f => '/api/savedata?file=' + encodeURIComponent(f),
  garments: () => '/api/garments', models3d: () => '/api/models3d', catalog: () => '/api/items/catalog'
};
const GLOBAL = new Set(['garments', 'models3d', 'catalog']);
// data(kind): the cached answer, or undefined while it loads (the screen is drawn again when it comes); {failed} on error
export function data(kind, file = slot()?.file) {
  const k = GLOBAL.has(kind) ? '*' : file; if (!k) return undefined;
  const box = DATA[k] ||= {};
  if (kind in box) return box[kind];
  box[kind] = undefined;
  api(URLS[kind](file)).then(d => { box[kind] = d || {}; }).catch(e => { box[kind] = {failed: e.code || 'request_failed'}; }).finally(() => { S.ver++; refresh(); });
  return undefined;
}
export const dataReady = v => v && !v.failed;
export function forget(file) { if (file) delete DATA[file]; else for (const k of Object.keys(DATA)) if (k !== '*') delete DATA[k]; }
export async function fetchOnce(key, fn) { const box = DATA['*'] ||= {}; if (key in box) return box[key]; box[key] = await fn(); return box[key]; }

// ---- drafts: per save, the whole edit in the engine's patch shape, seeded from what the save already has applied
const D = {};
const clone = v => JSON.parse(JSON.stringify(v ?? null));
export function draft(file = slot()?.file) {
  if (!file) return {};
  if (!D[file]) { const s = slots().find(x => x.file === file); D[file] = clone(s?.applied || {}) || {}; D[file].__base = JSON.stringify(cleanBody(clone(s?.applied || {}) || {})); }
  return D[file];
}
export const dropDraft = file => { delete D[file]; };
// the patch body without empty parts
export function cleanBody(d) {
  const out = {};
  for (const [k, v] of Object.entries(d || {})) {
    if (k.startsWith('__') || v == null) continue;
    if (Array.isArray(v)) { if (v.length) out[k] = v; continue; }
    if (typeof v === 'object') { const c = cleanDeep(v); if (c !== undefined) out[k] = c; continue; }
    if (v !== false) out[k] = v;
  }
  return out;
}
function cleanDeep(v) {
  if (Array.isArray(v)) return v.length ? v : undefined;
  if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) { const c = cleanDeep(x); if (c !== undefined) o[k] = c; } return Object.keys(o).length ? o : undefined; }
  return v === undefined || v === null ? undefined : v;
}
export const body = (file = slot()?.file) => cleanBody(draft(file));
export const dirty = (file = slot()?.file) => { const d = draft(file); return JSON.stringify(cleanBody(d)) !== d.__base; };
// a rough count of the edits not saved yet
export function pending(file = slot()?.file) {
  if (!file || !dirty(file)) return 0;
  const n = x => x == null ? 0 : Array.isArray(x) ? x.length : typeof x === 'object' ? Object.values(x).reduce((a, v) => a + Math.max(1, n(v)), 0) : 1;
  const a = cleanBody(draft(file)), b = JSON.parse(draft(file).__base);
  let c = 0; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) c += Math.max(1, Math.abs(n(a[k]) - n(b[k])) || 1);
  return c;
}
// a value edit (money, ammo, stats, raw) by its key; dropped again when it goes back to the save's value
export function setValue(part, keyOf, entry) {
  const d = draft(); const list = d[part] ||= [];
  const k = keyOf(entry), i = list.findIndex(x => keyOf(x) === k);
  if (entry.newValue === entry.value && !entry.repair) { if (i >= 0) list.splice(i, 1); }
  else if (i >= 0) list[i] = entry; else list.push(entry);
  bump();
}
export const kMoney = x => x.inv + ':' + x.idx;
export const kStat = x => x.group + ':' + x.row;
export const kRaw = x => x.section + ':' + JSON.stringify(x.path);
export const editOf = (part, keyOf, k) => (draft()[part] || []).find(x => keyOf(x) === k);
// the value shown for an item: the draft's when there is one
export const shownMoney = x => editOf('money', kMoney, kMoney(x))?.newValue ?? x.value;
export const shownAmmo = x => editOf('ammo', kMoney, kMoney(x))?.newValue ?? x.value;
// a list pick ({who: [ids]}) on or off
export function togglePick(part, w, id, on) {
  const d = draft(); const p = d[part] ||= {}; const cur = new Set(Array.isArray(p[w]) ? p[w] : []);
  if (on) cur.add(id); else cur.delete(id);
  if (cur.size) p[w] = [...cur]; else delete p[w];
  bump();
}
export const picked = (part, w, id) => { const p = draft()[part]?.[w]; return p === 'all' || (Array.isArray(p) && p.includes(id)); };
// the garage edit (engine shape)
export const garageDraft = () => { const d = draft(); return d.garage ||= {}; };
export function bump() { S.ver++; refresh(); }

// ---- save, restore, copy
export async function saveNow() {
  const s = slot(); if (!s) return;
  const b = body(s.file);
  if (!Object.keys(b).length) {
    if (!s.modified) { toast(L('No hay cambios que guardar.', 'There are no edits to save.')); return; }
    confirmRestore(s.file, true); return;
  }
  try { await api('/api/patch', {slot: s.file, selectionId: S.st.selectionId, ...b}); S.saving = s.file; toast(L('Guardando cambios…', 'Saving edits…')); }
  catch (e) { toast(errText(e)); }
  refresh();
}
export function confirmRestore(file, empty) {
  modal(`<div class="eyebrow c">${L('COPIAS DE SEGURIDAD', 'BACKUPS')}</div><h3>${L('¿Restaurar originales?', 'Restore the originals?')}</h3>
    <p>${empty ? L('Has quitado todos los cambios de esta partida. Se volverá a poner su original.', 'You removed every edit for this save. Its original will be put back.') : L('Se desharán los cambios guardados en esta descarga. Después de restaurar, tendrás que enviar de nuevo la partida para llevar el original a la consola.', 'The edits saved in this download will be undone. After restoring, send the save again to put the original back on the console.')}</p>
    <div class="dlg-acts"><button class="btn" data-m="close" data-focus>${L('Cancelar', 'Cancel')}</button><button class="btn bad" data-m="go">${L('Restaurar originales', 'Restore originals')}</button></div>`,
  async a => {
    if (a !== 'go') return;
    closeModal();
    try {
      const r = await api('/api/restore', {selectionId: S.st.selectionId, ...(file ? {slot: file} : {})});
      if (r?.slots) { S.st = r; afterWrite(r.slots.map(x => x.file)); toast(L('Originales restaurados.', 'Originals restored.')); }   // a local file: done at once
      else { S.saving = file || '*'; toast(L('Restaurando originales…', 'Restoring the originals…')); }
    }
    catch (e) { toast(errText(e)); }
  }, 'dlg-wide');
}
// after the engine finished writing: the saves' data and drafts read again
export function afterWrite(files) {
  for (const f of files) { forget(f); dropDraft(f); }
  bump();
}
export function copyDialog() {
  const s = slot(), others = slots().filter(x => x.file !== s?.file);
  if (!s) return;
  if (!others.length) { toast(L('No hay otras partidas en esta descarga.', 'There are no other saves in this download.')); return; }
  const sel = new Set(others.map(x => x.file));
  const draw = () => `<div class="eyebrow">${L('CAMBIOS DE LA RANURA', 'CHANGES FROM SLOT')} ${esc(slotName(s).toUpperCase())}</div><h3>${L('Copiar cambios', 'Copy changes')}</h3>
    <p>${L('Elige qué partidas recibirán los cambios compatibles.', 'Choose which saves get the compatible changes.')}</p>
    <div class="checks">${others.map(x => `<label class="check"><input type="checkbox" data-f="${esc(x.file)}" ${sel.has(x.file) ? 'checked' : ''}><span class="box"></span><b>${esc(slotName(x))}</b></label>`).join('')}</div>
    <button class="btn lnk pinklnk" data-m="all">${L('Seleccionar todas', 'Select all')}</button>
    <div class="dlg-acts"><button class="btn" data-m="close">${L('Cancelar', 'Cancel')}</button><button class="btn pri wide" data-m="go" data-focus>${L('Copiar cambios', 'Copy changes')}</button></div>`;
  modal(draw(), async (a, b, m) => {
    if (a === 'all') { for (const i of m.querySelectorAll('input[data-f]')) i.checked = true; return; }
    if (a !== 'go') return;
    const to = [...m.querySelectorAll('input[data-f]:checked')].map(i => i.dataset.f);
    if (!to.length) { toast(L('Elige al menos una partida.', 'Pick at least one save.')); return; }
    try {
      const out = await api('/api/copy-edits', {from: s.file, to, edits: body(s.file)});
      let n = 0;
      for (const [f, r] of Object.entries(out.results || {})) if (!r.error && r.count) { mergeInto(draft(f), r.edits); n++; }
      closeModal(); bump();
      toast(n ? Lv('Copiado a {n} partida(s). Guarda cada una para aplicarlo.', 'Copied to {n} save(s). Save each one to apply it.', {n}) : L('Nada que copiar: esas partidas ya tienen estos cambios.', 'Nothing to copy: those saves already have these edits.'));
    } catch (e) { toast(errText(e)); }
  }, 'dlg-wide');
}
function mergeInto(d, e) {
  const keys = {money: kMoney, ammo: kMoney, stats: kStat, raw: kRaw};
  for (const [k, v] of Object.entries(e || {})) {
    if (keys[k]) { const list = d[k] ||= []; for (const x of v || []) { const i = list.findIndex(y => keys[k](y) === keys[k](x)); if (i >= 0) list[i] = x; else list.push(x); } }
    else if (Array.isArray(v)) d[k] = [...new Set([...(Array.isArray(d[k]) ? d[k] : []), ...v])];
    else if (v && typeof v === 'object') d[k] = deepMerge(d[k] && typeof d[k] === 'object' ? d[k] : {}, v);
    else d[k] = v;
  }
}
function deepMerge(a, b) { for (const [k, v] of Object.entries(b)) a[k] = v && typeof v === 'object' && !Array.isArray(v) ? deepMerge(a[k] && typeof a[k] === 'object' ? a[k] : {}, v) : Array.isArray(v) && Array.isArray(a[k]) ? [...new Set([...a[k], ...v])] : v; return a; }

// ---- small drawing helpers
export const art = n => `background-image:url('art/${n}')`;
export const pill = (t, cls = '') => `<span class="pill ${cls}">${esc(t)}</span>`;
export const exp = () => pill(L('EXPERIMENTAL', 'EXPERIMENTAL'), 'exp');
export const pills = (list, cur, attr) => `<div class="pills" role="group">${list.map(([k, t]) => `<button type="button" class="pl" data-${attr}="${esc(k)}" aria-pressed="${k === cur}">${esc(t)}</button>`).join('')}</div>`;
export const wait = (t = L('Leyendo la partida…', 'Reading the save…')) => `<div class="waiting"><div class="spinner sm"></div><span>${esc(t)}</span></div>`;
export const failed = v => `<div class="panel"><p class="lead">${esc(errText(v.failed))}</p></div>`;
// a ring gauge (0..1)
export function ring(frac, color, size = 120, w = 9, label = '') {
  const r = (size - w) / 2, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac || 0));
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="#3a3446" stroke-width="${w}" fill="none"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>${label ? `<text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle">${esc(label)}</text>` : ''}</svg>`;
}
export const bar = (frac, color = 'var(--teal)') => `<span class="pbar"><i style="width:${Math.max(0, Math.min(100, (frac || 0) * 100)).toFixed(1)}%;background:${color}"></i></span>`;

// ---- redraw hook (set by the app)
let refreshFn = () => {};
export const onRefresh = fn => { refreshFn = fn; };
let queued = false;
export function refresh() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; refreshFn(); }); }
await loadLang(S.lang);
