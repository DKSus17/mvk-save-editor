// The 3D views (the fitting room and the cars) on Save Garage's 3D assets: viewer3d.js and garage3d.js, as the classic
// page uses them. The canvases are kept between redraws and moved into each new drawing of a screen.
import {api, L, Lv} from './core.js';

let M = null, V3 = null, G3 = null;
const v3 = () => (V3 ||= import('../viewer3d.js'));
const g3 = () => (G3 ||= import('../garage3d.js'));
const FILE = /^(?!.*\.\.)[A-Za-z0-9_-][A-Za-z0-9_./-]{0,200}\.glb$/;
const hex = (v, n) => typeof v === 'string' && new RegExp(`^[0-9a-f]{${n}}$`).test(v);
export const quality = () => { try { const q = localStorage.getItem('sg-3d-quality'); if (q === 'hd' || q === 'web') return q; } catch { /* storage off */ } return matchMedia('(max-width: 720px), (pointer: coarse)').matches ? 'web' : 'hd'; };
export const setQuality = q => { try { localStorage.setItem('sg-3d-quality', q); } catch { /* storage off */ } };
const tier = t => (t ? (quality() === 'hd' && t.hd) || t.web : null);

// the assets' manifest, read once: characters, garments by character and item, cars (garage3d), thumbnails
export function assets() {
  return (M ||= (async () => {
    const r = await api('/api/models3d');
    const base = r?.assets?.base; if (!base) throw new Error('none');
    const res = await fetch(new URL('manifest.json', base).href, {credentials: 'omit', referrerPolicy: 'no-referrer', mode: 'cors', cache: 'no-cache', signal: AbortSignal.timeout(20000)});
    if (!res.ok) throw new Error('offline');
    const j = await res.json(), out = {base, chars: {}, items: {lucia: {}, jason: {}}, garage: {}, thumbs: {lucia: new Set(), jason: new Set()}};
    const src = x => { if (!x || typeof x.file !== 'string' || !FILE.test(x.file)) return null; const url = new URL(x.file, base).href, n = Number(x.size ?? x.bytes); return url.startsWith(base) ? {url, size: n > 0 ? n : 0, meshopt: true} : null; };
    const tiers = x => { if (!x || typeof x !== 'object') return null; const web = src(x.tiers?.web) || src(x), hd = src(x.tiers?.hd) || src(x.hd) || src(x.file_hd ? {file: x.file_hd, bytes: x.bytes_hd} : null); return web || hd ? {web: web || hd, hd: hd || null} : null; };
    const rgb = t => (typeof t === 'string' && /^#[0-9a-fA-F]{6}$/.test(t)) ? t : Array.isArray(t) && t.length === 3 && t.every(n => Number.isInteger(n) && n >= 0 && n < 256) ? t : null;
    const hides = h => (Array.isArray(h) ? h : []).filter(x => Array.isArray(x) && hex(x[0], 8) && typeof x[1] === 'string' && /^[0-9a-f]{1,64}$/.test(x[1])).slice(0, 64).map(x => [x[0], x[1]]);
    if (String(j?.format || '').startsWith('save-garage-web3d/')) {
      try { out.garage = (await g3()).readGarage(j, base); } catch { /* no cars */ }
      for (const w of ['lucia', 'jason']) {
        const c = j.characters?.[w], b = tiers(c?.base); if (!b) continue;
        const layers = {}; for (const [g, l] of Object.entries(c.base.mesh_layers || {}).slice(0, 64)) if (hex(g, 16) && hex(l, 8)) layers[g] = l;
        out.chars[w] = {base: b, hair: tiers(c.hair), layers};
      }
      const G = Array.isArray(j.garments) ? j.garments : [];
      for (const [k, list] of Object.entries(j.garments_by_item || {})) {
        const [w, id] = k.split(':'); if (!out.items[w] || !hex(id, 8) || !Array.isArray(list)) continue;
        const e = list.map(i => G[i]).filter(g => g && g.character === w && g.item_id === id && tiers(g))[0]; if (!e) continue;
        out.items[w][id] = {src: tiers(e), slot: String(e.slot || ''), layer: hex(e.layer, 8) ? e.layer : '', hides: hides(e.hides), tint: e.colours_baked === false ? rgb(e.preset_rgb) : null, hair: e.strand_hair === true};
      }
      try {
        const t = await fetch(new URL('thumbs/manifest.json', base).href, {credentials: 'omit', referrerPolicy: 'no-referrer', mode: 'cors', signal: AbortSignal.timeout(15000)});
        const tj = t.ok ? await t.json() : null;
        if (tj?.format === 'save-garage-thumbs/1') for (const w of ['lucia', 'jason']) out.thumbs[w] = new Set((tj.items?.[w] || []).filter(id => hex(id, 8)));
      } catch { /* no pictures */ }
    }
    return out;
  })().catch(e => { M = null; throw e; }));
}
export const thumbUrl = (A, w, id) => (A?.thumbs?.[w]?.has(id) ? new URL(`thumbs/${w}/${id}.webp`, A.base).href : '');

// ---- a stage: one persistent canvas element per kind, its viewer and what it shows
const ST = {};
function stage(kind) { return (ST[kind] ||= {el: null, viewer: null, key: '', busy: false, msg: '', ctl: null, failed: ''}); }
export function attach(kind, host) {
  const s = stage(kind);
  if (!s.el) { s.el = document.createElement('div'); s.el.className = 'stage3d-canvas'; }
  if (host && s.el.parentNode !== host) host.prepend(s.el);
  const m = host?.parentNode?.querySelector('.stage-msg'); if (m) m.textContent = s.msg;
  return s;
}
const say = (s, t) => { s.msg = t; const m = s.el?.closest('.stage3d')?.parentNode?.querySelector('.stage-msg'); if (m) m.textContent = t; };
const errMsg = e => e?.code === 'webgl' ? L('Este equipo no puede mostrar 3D (WebGL desactivado).', 'This computer can’t show 3D (WebGL is off).')
  : L('No se pudo cargar el modelo 3D. Revisa la conexión a internet.', 'Couldn’t load the 3D model. Check the internet connection.');
export function control(kind, what) {
  const v = stage(kind).viewer; if (!v?.renderer) return;
  if (what === 'left') v.rotate(-0.4); else if (what === 'right' || what === 'turn') v.rotate(0.4);
  else if (what === 'in') v.zoom(0.85); else if (what === 'out') v.zoom(1 / 0.85); else if (what === 'reset') v.reset();
  else if (what === 'spin') v.setSpin(!v.spin, true);
  else v.preset?.(what);
}
export function paint(kind, rgb) { stage(kind).viewer?.setPaint?.(rgb); }

// a car: its model, mods ({slot: part}), configuration (null: the closest one to the record's words) and paint
export async function showCar(kind, {model, mods = {}, words = null, cfg = null, paint: p = null}) {
  const s = stage(kind); if (!s.el) return;
  let A; try { A = await assets(); } catch (e) { say(s, errMsg(e)); return; }
  const G = await g3(), gv = A.garage?.[model];
  if (!gv) { say(s, L('Este vehículo aún no tiene modelo 3D.', 'This vehicle has no 3D model yet.')); s.viewer?.clear?.(); s.key = ''; return; }
  const view = {}; for (const [k, x] of Object.entries(mods || {})) if (x) view[/^[0-9a-f]{8}$/.test(k) ? k : joaat(k)] = x;
  const c = cfg != null && gv.configs[cfg] ? String(cfg) : words?.length ? G.closestConfig(gv, words) : Object.keys(gv.configs).find(k => !gv.configs[k].emergency) ?? Object.keys(gv.configs)[0];
  const q = quality(), key = `${model}|${c}|${JSON.stringify(view)}|${q}`;
  if (key === s.key || s.busy === key) { if (p) s.viewer?.setPaint(p); return; }
  s.ctl?.abort(); const ctl = s.ctl = new AbortController(); s.busy = key;
  say(s, L('Cargando el modelo 3D…', 'Loading the 3D model…'));
  try {
    const mod = await v3();
    if (!s.viewer) s.viewer = new mod.Showroom(s.el, {quality: q}); else s.viewer.setQuality?.(q);
    const same = s.key.split('|')[0] === model;
    await s.viewer.loadAssembly(G.assemble(gv, c, q, {mods: view}), {signal: ctl.signal, keepView: same,
      onProgress: (got, total) => say(s, L('Cargando el modelo 3D: ', 'Loading the 3D model: ') + (got / 1048576).toFixed(1) + (total ? ' / ' + (total / 1048576).toFixed(1) : '') + ' MB')});
    if (ctl.signal.aborted) return;
    if (p) s.viewer.setPaint(p);
    s.key = key; say(s, '');
  } catch (e) { if (e?.name !== 'AbortError') { say(s, errMsg(e)); s.key = ''; } }
  finally { if (s.busy === key) s.busy = false; }
}
// a car's paint swatches and configurations (for the paint preview)
export async function carInfo(model, words) {
  try { const A = await assets(), G = await g3(), gv = A.garage?.[model]; if (!gv) return null;
    const c = words?.length ? G.closestConfig(gv, words) : Object.keys(gv.configs)[0];
    return {swatches: G.swatches(gv, c) || [], configs: Object.keys(gv.configs)};
  } catch { return null; }
}
// a character in the clothes given (ids), the base hair unless one of them is hair
export async function showChar(kind, w, ids) {
  const s = stage(kind); if (!s.el) return;
  let A; try { A = await assets(); } catch (e) { say(s, errMsg(e)); return; }
  const C = A.chars[w]; if (!C) { say(s, L('Este personaje aún no tiene modelo 3D.', 'This character has no 3D model yet.')); return; }
  const q = quality(), key = `${w}|${ids.join(',')}|${q}`;
  if (key === s.key || s.busy === key) return;
  s.ctl?.abort(); const ctl = s.ctl = new AbortController(), signal = ctl.signal; s.busy = key;
  say(s, L('Cargando el probador 3D…', 'Loading the 3D fitting room…'));
  try {
    const mod = await v3();
    if (!s.viewer) s.viewer = new mod.Viewer(s.el, {view: [0.42, 0.1, 1], quality: q});
    const v = s.viewer;
    if (s.who !== w) { await v.loadBase(tier(C.base), {meshLayers: C.layers, signal}); s.who = w; s.framed = false; }
    const want = new Map();
    for (const id of ids) { const g = A.items[w]?.[id]; if (g) want.set(id, g); }
    if (C.hair && ![...want.values()].some(g => g.hair && g.slot === 'hair')) want.set('base-hair', {src: C.hair});
    for (const k of [...v.slots.keys()]) if (!want.has(k)) v.removeSlot(k, false);
    const todo = [...want].filter(([k]) => !v.slots.has(k));
    const got = await Promise.all(todo.map(async ([k, g]) => { try { return [k, g, await v.open(tier(g.src), {signal})]; } catch (e) { if (e?.name === 'AbortError') throw e; return null; } }));
    if (signal.aborted) return;
    for (const x of got) if (x) v.putSlot(x[0], x[2], {layer: x[1].layer, hides: x[1].hides, tint: x[1].tint, defer: true});
    v.cull(false);
    if (!s.framed) { v.frame(); s.framed = true; } else v.render();
    s.key = key;
    const missing = ids.filter(id => !A.items[w]?.[id]).length;
    say(s, missing ? Lv('{missing} prenda(s) sin modelo 3D todavía.', '{missing} garment(s) without a 3D model yet.', {missing}) : '');
  } catch (e) { if (e?.name !== 'AbortError') { say(s, errMsg(e)); s.key = ''; } }
  finally { if (s.busy === key) s.busy = false; }
}
// the game's joaat hash (slot names to the hashes the assets use)
export function joaat(str) {
  let h = 0; for (const ch of String(str).toLowerCase()) { h = (h + ch.charCodeAt(0)) >>> 0; h = (h + (h << 10)) >>> 0; h = (h ^ (h >>> 6)) >>> 0; }
  h = (h + (h << 3)) >>> 0; h = (h ^ (h >>> 11)) >>> 0; h = (h + (h << 15)) >>> 0; return h.toString(16).padStart(8, '0');
}
