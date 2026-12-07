// Mundo: Coleccionables, Progreso y misiones (100% checklist, missed events, story fixes, trophies), Mundo y
// teletransporte (time, health, armour, the map's fog, the teleport map) and Estadísticas (featured stats).
import {S, L, Lv, esc, nf, toast, api, data, dataReady, draft, setValue, kStat, editOf, bump, art, pill, exp, pills, wait, failed, ring, bar, errText} from './core.js';
import {playtime} from './partida.js';

// ---- the completion picks (as the classic page writes them)
const LINE_PICK = {
  bankjobs: ['rob', 'robberies', 'bankjobs'], paydayloans: ['rob', 'robberies', 'paydayloans'], smashngrabs: ['rob', 'robberies', 'smashngrabs'],
  stickups: ['rob', 'robberies', 'stickups'], vaults: ['rob', 'robberies', 'vaults'], narcotics: ['rob', 'fencing', 'narcotics'],
  jewelry: ['rob', 'fencing', 'jewelry'], markedbills: ['rob', 'fencing', 'markedbills'], vehiclesfenced: ['rob', 'fencing', 'vehicles'],
  cardsets: ['coll', 'cards'], magazines: ['coll', 'magazines'], styles: ['coll', 'watches'],
  meditation: ['feat', 'activities'], hoops: ['feat', 'hoops'], vehicles: ['feat', 'vehicles'], challenges: ['feat', 'challenges'],
  animals: ['comp', 'animals'], weapons: ['comp', 'weapons'], stunts: ['stunts'],
  races: ['act', 'races'], racechallenges: ['act', 'racechallenges'], shootingranges: ['act', 'shootingranges'], videogames: ['act', 'videogames'],
  pool: ['act', 'pool'], minigolf: ['act', 'minigolf'], drones: ['act', 'drones'], bret: ['act', 'bret'],
  waink: ['coll', 'scantargets'], underwater: ['coll', 'scantargets'], kenton: ['coll', 'kenton'],
  flamingos_or_playlists_1: ['coll', 'flamingoplaylists'], flamingos_or_playlists_2: ['coll', 'flamingoplaylists'],
  optionaltasks: ['cnt', 'tasks'], gangs: ['cnt', 'gangs']};
const EXP_LINES = new Set(['bret', 'waink', 'underwater', 'kenton', 'flamingos_or_playlists_1', 'flamingos_or_playlists_2', 'optionaltasks', 'gangs']);
const EXP_PICK = ['bookswaps', 'magazinestyles', 'flamingos', 'scantargets', 'unidentified', 'kenton', 'extras', 'flamingoplaylists'];
const FEAT_ALL = {discovery: {categories: 'all'}, gyms: {gyms: 'all'}, activities: {spots: 'all', character: 'lucia'},
  hoops: {hoops: 'all', scored: true, county_counters: 'update'}, vehicles: {count: 'min'}, challenges: {categories: 'all'}};
const comp = () => draft().completion || {};
const compW = () => draft().completion ||= {};
const C = () => data('comp');
function tidyComp() { const d = draft(); if (d.completion && !Object.keys(d.completion).length) delete d.completion; }
const setIn = (o, on, v) => { const s = new Set(o || []); on ? s.add(v) : s.delete(v); return [...s]; };
function pickColl(key, on) {
  const d = compW(), cur = setIn(d.collectibles?.categories, on, key), e = cur.filter(k => EXP_PICK.includes(k));
  if (cur.length) d.collectibles = {categories: cur, card_items: 'skip', watch_items: 'skip', ...(e.length ? {experimental: e} : {})}; else delete d.collectibles;
}
function actPick(lines, cur) {
  const level = {}; for (const k of cur) { const l = lines.find(x => x.key === k) || {}; level[k] = ['verified', 'tested', 'experimental'].includes(l.confidence) || k === 'vc' ? 'full' : 'counter'; }
  return {lines: [...cur], level, unverified_ok: cur.includes('bret') || cur.some(k => level[k] === 'full' && !['verified', 'tested'].includes((lines.find(x => x.key === k) || {}).confidence))};
}
const openStunts = () => (C()?.stunts?.groups || []).filter(g => g.done < g.count).map(g => g.id);
async function setStunts(on) {
  const d = draft(), keys = new Set(S.ui.stuntKeys || []);
  d.stats = (d.stats || []).filter(x => !keys.has(kStat(x))); S.ui.stuntKeys = [];
  const ids = on ? openStunts() : [];
  if (ids.length) {
    compW().stuntDiscovery = ids;
    try { const r = await api('/api/stunt-edits', {file: S.file, groups: ids}); for (const e of r.edits) { d.stats.push(e); S.ui.stuntKeys.push(kStat(e)); } }
    catch (e) { delete compW().stuntDiscovery; toast(errText(e)); }
  } else if (d.completion) delete d.completion.stuntDiscovery;
  tidyComp(); bump();
}
export function linePicked(key) {
  const d = comp(), p = LINE_PICK[key]; if (!p) return false;
  if (p[0] === 'rob') return !!d[p[1]]?.lines?.includes(p[2]);
  if (p[0] === 'coll') return !!d.collectibles?.categories?.includes(p[1]);
  if (p[0] === 'act') return !!d.activities2?.lines?.includes(p[1]);
  if (p[0] === 'comp') return !!d.compendium?.groups?.includes(p[1]);
  if (p[0] === 'cnt') return p[1] === 'gangs' ? !!d.gangs?.counter_only : !!d[p[1]];
  if (p[0] === 'feat') return p[1] === 'challenges' ? d.challenges?.categories === 'all' : !!d[p[1]];
  return !!d.stuntDiscovery?.length;
}
const lineReady = key => { const p = LINE_PICK[key], c = C(); if (!p || !dataReady(c)) return false; const need = {rob: p[1], coll: 'collectibles', act: 'activities2', comp: 'compendium', stunts: 'stunts', cnt: p[1]}[p[0]] || p[1]; return !!c[need]; };
export function setLine(key, on) {
  const p = LINE_PICK[key]; if (!p || !lineReady(key)) return;
  const d = compW();
  if (p[0] === 'stunts') { setStunts(on); return; }
  if (p[0] === 'rob') { const cur = setIn(d[p[1]]?.lines, on, p[2]); if (cur.length) d[p[1]] = p[1] === 'robberies' ? {lines: cur, vaults: 'large'} : {lines: cur, character: 'lucia'}; else delete d[p[1]]; }
  else if (p[0] === 'coll') pickColl(p[1], on);
  else if (p[0] === 'act') { const cur = setIn(d.activities2?.lines, on, p[1]); if (cur.length) d.activities2 = actPick(C().activities2?.lines || [], cur); else delete d.activities2; }
  else if (p[0] === 'comp') { const g = setIn(d.compendium?.groups, on, p[1]); if (g.length) d.compendium = {groups: g}; else delete d.compendium; }
  else if (p[0] === 'feat') { if (on) d[p[1]] = JSON.parse(JSON.stringify(FEAT_ALL[p[1]])); else delete d[p[1]]; }
  else if (p[0] === 'cnt') { if (on) d[p[1]] = {counter_only: true}; else delete d[p[1]]; }
  tidyComp(); bump();
}
const lineDone = l => l.done || (l.percent ?? 0) >= 100;
const sentence = t => { const x = String(t || ''); const letters = x.replace(/[^A-Za-z]/g, ''); if (!letters || letters.replace(/[^A-Z]/g, '').length / letters.length < .7) return x; return x.charAt(0) + x.slice(1).toLowerCase(); };

// ---- Coleccionables
const COLL = [['cards', 'Cartas', 'Card sets', 'extra-vice-city-sign-1600.webp'], ['watches', 'Relojes de lujo', 'Luxury watches', 'place-port-gellhorn-1600.webp'], ['magazines', 'Revistas y libros', 'Magazines and books', 'place-leonida-keys-1600.webp']];
document.addEventListener('toggle', e => { if (e.target.dataset?.keep === 'fl') (S.ui.flOpen = e.target.open); }, true);
// read-only: every flamingo record in the file with its state (the engine's collectibles.categories flamingos items)
const FL_STATES = {recorded_found: ['Registrado como encontrado', 'Recorded found'], zero: ['Estado cero (candidato)', 'Zero state (candidate)'], unknown: ['Estado desconocido', 'Unknown state'], missing: ['Falta la clave', 'Missing key'], duplicate: ['Duplicado', 'Duplicate']};
function flamingoRows(items) {
  const u = S.ui.fl ||= {q: '', state: ''}, q = u.q.trim().toLowerCase();
  return items.filter(x => (!u.state || x.state === u.state) && (!q || String(x.name).toLowerCase().includes(q) || String(x.hash).toLowerCase().includes(q)));
}
function flamingoBox(cat) {
  const items = cat?.items; if (!Array.isArray(items) || !items.length) return '';
  const u = S.ui.fl ||= {q: '', state: ''}, rows = flamingoRows(items), st = k => L(...(FL_STATES[k] || FL_STATES.unknown));
  return `<details class="card mt more-opts" data-keep="fl" ${S.ui.flOpen ? 'open' : ''}><summary>${L('Registros de flamencos (avanzado)', 'Flamingo records (advanced)')}</summary>
    <p class="note">${L('Solo lectura: muestra los registros guardados en el archivo, sin elegir ni guardar ninguna edición. Las ediciones sin guardar no se incluyen.', 'Read only: shows the records stored in the file, without selecting or saving an edit. Unsaved edits aren’t included.')}</p>
    <div class="row-acts"><input class="in search" type="search" data-in="fl-q" value="${esc(u.q)}" placeholder="${L('Buscar ID o hash', 'Search ID or hash')}" aria-label="${L('Buscar ID o hash', 'Search ID or hash')}">
      <select class="in sm" data-in="fl-state" aria-label="${L('Estado', 'State')}"><option value="">${L('Todos los estados', 'All states')} (${nf(items.length)})</option>${Object.keys(FL_STATES).map(k => `<option value="${k}" ${u.state === k ? 'selected' : ''}>${esc(st(k))} (${nf(items.filter(x => x.state === k).length)})</option>`).join('')}</select></div>
    <p class="note" role="status">${L('Mostrando', 'Showing')} ${nf(Math.min(rows.length, 300))} ${L('de', 'of')} ${nf(items.length)}.</p>
    <div class="fl-scroll" tabindex="0" role="region" aria-label="${L('Registros de flamencos', 'Flamingo records')}"><table class="raw"><thead><tr><th>${L('Registro', 'Record')}</th><th>${L('Estado', 'State')}</th></tr></thead><tbody>${rows.slice(0, 300).map(x => `<tr><td>${esc(x.name)}<small> ${esc(x.hash)}</small></td><td>${esc(st(x.state))}</td></tr>`).join('') || `<tr><td colspan="2">—</td></tr>`}</tbody></table></div></details>`;
}
const coleccionables = {
  needSave: true,
  view() {
    const c = C(); if (c === undefined) return wait(); if (c.failed) return failed(c);
    const cats = c.collectibles?.categories || [];
    const card = ([k, es, en, img]) => { const x = cats.find(y => y.key === k); const on = comp().collectibles?.categories?.includes(k); const all = x && x.found >= x.entries;
      return `<div class="card photo coll" style="${art(img)}"><div class="eyebrow c">${L('HALLAZGOS', 'FOUND')}</div><div class="coll-n">${x ? String(x.found).padStart(2, '0') : '—'}</div><h3>${L(es, en)}</h3>
        <p class="note">${x ? `${nf(x.found)} / ${nf(x.gameTotal || x.entries)}` : L('No se puede leer', 'Can’t be read')}</p>
        <button class="btn ${on ? 'pri' : ''}" data-a="coll" data-k="${k}" ${!x || (all && !on) ? 'disabled' : ''}>${all && !on ? L('Completo', 'Complete') : on ? L('Se marcarán', 'Will be marked') : L('Marcar encontrados', 'Mark found')}</button></div>`; };
    const extra = cats.filter(x => x.state === 'experimental');
    return `<div class="coll-grid">${COLL.map(card).join('')}</div>${flamingoBox(cats.find(x => x.key === 'flamingos'))}
      ${extra.length ? `<div class="card mt"><div class="side-h"><h2 class="hd">${L('Otros grupos', 'Other groups')}</h2>${exp()}</div>${extra.map(x => `<label class="tgl"><span><b>${esc(sentence(x.label))}</b><small>${nf(x.found)} / ${nf(x.entries)}</small></span><span class="switch"><input type="checkbox" data-in="collx" data-k="${x.key}" ${comp().collectibles?.categories?.includes(x.key) ? 'checked' : ''}><span></span></span></label>`).join('')}</div>` : ''}`;
  },
  bar() { return {status: L('Las cartas se obtienen dentro del juego.', 'Cards are collected inside the game.'), dot: 'srv'}; },
  act: {coll: b => { pickColl(b.dataset.k, !comp().collectibles?.categories?.includes(b.dataset.k)); tidyComp(); bump(); }},
  input(el) { if (el.dataset.in === 'fl-q') { S.ui.fl.q = el.value; S.ui.flOpen = true; bump(); return; } if (el.dataset.in === 'fl-state') { S.ui.fl.state = el.value; S.ui.flOpen = true; bump(); return; } if (el.dataset.in === 'collx') { pickColl(el.dataset.k, el.checked); tidyComp(); bump(); } }
};

// ---- Progreso y misiones
const ME_ES = {collab1010: 'Tarea del capítulo 3: fotografía cinco murales e introduce el código 1010 para ganar un Grotti Cheetah y su garaje.', noPawsClause: 'Recuperación del encuentro nocturno, si el guardado cumple la condición.', badDriver: 'Tarea del capítulo 4: encuentra a Felipe en el bar de Millport.'};
const ME_STATE = {missed: ['Perdido en esta partida', 'Missed in this save'], open: ['Aún puede aparecer', 'Can still turn up'], done: ['Hecho', 'Done'], done_likely: ['Probablemente hecho', 'Probably done'], not_reached: ['Aún no ha aparecido', 'Not reached yet'], opened: ['Ya leído', 'Already read'], unknown: ['Sin datos', 'Unknown']};
const progreso = {
  needSave: true,
  view() {
    const c = C(); if (c === undefined) return wait(); if (c.failed) return failed(c);
    const u = S.ui.pg ||= {tab: 'obj'};
    const ck = c.checklist, pct = ck?.overall?.stored ?? 0;
    const left = `<div class="card photo prog-card" style="${art('place-mount-kalaga-1600.webp')}"><div class="eyebrow c">${L('PROGRESO DE HISTORIA', 'STORY PROGRESS')}</div><div class="prog-n">${nf(pct, 2)} %</div>
      <div class="prog-l"><span>${L('Lista del 100 %', '100% checklist')}</span>${bar(pct / 100, 'var(--coral)')}<small>${nf(ck?.complete || 0)} / ${nf(ck?.of || 0)} ${L('líneas', 'lines')}</small></div></div>`;
    const tabs = pills([['obj', L('Objetivos', 'Objectives')], ['ev', L('Eventos', 'Events')], ['hist', L('Historia', 'Story')], ['tro', L('Trofeos', 'Trophies')]], u.tab, 'pgtab');
    let body = '';
    if (u.tab === 'obj') {
      body = !ck?.lines ? `<p class="note">${L('La lista del 100 % no se puede leer.', 'The 100% checklist can’t be read.')}</p>` : `<div class="ck-list">${ck.lines.map(l => {
        const p = LINE_PICK[l.key], on = linePicked(l.key), done = lineDone(l), can = p && lineReady(l.key) && !done;
        const val = l.of != null ? `${nf(l.value)} / ${nf(l.of)}` : `${nf(l.percent ?? 0, 0)} %`;
        return `<label class="ck ${done ? 'done' : ''}"><input type="checkbox" data-in="line" data-k="${l.key}" ${on || done ? 'checked' : ''} ${can ? '' : 'disabled'}><span class="box"></span>
          <span class="ck-t"><b>${esc(sentence(l.label))}</b>${EXP_LINES.has(l.key) && can ? ' <small class="expt">EXP</small>' : ''}</span><span class="ck-v">${val}</span>${bar(on ? 1 : (l.percent ?? 0) / 100)}</label>`; }).join('')}</div>`;
    } else if (u.tab === 'ev') {
      const M = c.missedEvents, evs = M?.events || [], main = evs.find(e => e.canReoffer) || evs[0], rest = evs.filter(e => e !== main);
      const me = comp().missedEvents || {};
      body = !M ? `<p class="note">${L('Esta parte de la partida no se puede leer.', 'This part of the save can’t be read.')}</p>` : `<div class="ev-grid"><div class="card photo ev-main" style="${art('texture-night-city-1600.webp')}">
          <div class="eyebrow c">${L('EVENTO PERDIDO', 'MISSED EVENT')}${main?.chapterWindow ? ` / ${L('CAPÍTULO', 'CHAPTER')} ${main.chapterWindow}` : ''}</div><h1 class="car-name">${esc(main?.name || '—')}</h1>
          <p class="note">${esc(L(ME_ES[main?.key] || '', '') || '')} ${esc(L(...(ME_STATE[main?.state] || ME_STATE.unknown)))}</p>
          ${main?.canReoffer ? `<button class="btn ${me[main.key] ? 'pri' : ''}" data-a="me" data-k="${main.key}" data-kind="${main.kind}">${me[main.key] ? L('Se volverá a ofrecer', 'Will be re-offered') : L('Volver a ofrecer', 'Offer again')}</button>` : ''}</div>
        <div class="card side"><h2 class="hd">${L('Otros casos', 'Other cases')}</h2>${[...rest.map(e => ({k: e.key, n: e.name, s: e.status, d: L(ME_ES[e.key] || '', ''), st: e.state, can: e.canReoffer, kind: e.kind})),
          ...(c.storyFixes?.fixes || []).map(f => ({k: f.key, n: f.name, s: f.status, d: L('Corrección disponible si se detecta el bloqueo de la llamada.', 'A fix is offered if the blocked call is detected.'), st: f.state, can: f.canFix, fix: true}))].map(x => `<div class="case">
            <div class="eyebrow c">${x.s === 'tested' ? L('PROBADO', 'TESTED') : 'EXPERIMENTAL'}</div><h3>${esc(x.n)}</h3><p class="note">${esc(x.d)}</p>
            ${x.can ? `<button class="btn sm ${(x.fix ? comp().storyFixes?.[x.k] : me[x.k]) ? 'pri' : ''}" data-a="${x.fix ? 'sf' : 'me'}" data-k="${x.k}" data-kind="${x.kind || ''}">${x.fix ? L('Aplicar corrección', 'Apply fix') : L('Volver a ofrecer', 'Offer again')}</button>` : `<small class="note">${esc(L(...(ME_STATE[x.st] || ME_STATE.unknown)))}</small>`}</div>`).join('')}</div></div>`;
    } else if (u.tab === 'hist') {
      const fx = c.storyFixes?.fixes || [];
      body = `<div class="ck-list">${fx.map(f => `<label class="ck"><input type="checkbox" data-in="sf" data-k="${f.key}" ${comp().storyFixes?.[f.key] ? 'checked' : ''} ${f.canFix ? '' : 'disabled'}><span class="box"></span><span class="ck-t"><b>${esc(f.name)}</b> <small class="expt">EXP</small></span><span class="ck-v">${f.canFix ? L('Disponible', 'Available') : L('No hace falta', 'Not needed')}</span></label>`).join('') || `<p class="note">${L('No hay correcciones de historia para esta partida.', 'No story fixes for this save.')}</p>`}</div>`;
    } else {
      const T = data('trophies');
      body = T === undefined ? wait() : T.failed ? failed(T) : `<div class="ck-list">${(T.trophies || []).map(t => {
        const on = t.settable && t.plan && trophyPicked(t), done = t.state === 'done';
        return `<label class="ck ${done ? 'done' : ''}"><input type="checkbox" data-in="tro" data-id="${esc(t.id)}" ${on || done ? 'checked' : ''} ${t.settable && !done ? '' : 'disabled'}><span class="box"></span>
          <span class="ck-t"><b>${esc(t.name)}</b> <small class="grade ${t.grade}">${esc(t.grade)}</small></span><span class="ck-v">${done ? L('Hecho', 'Done') : t.settable ? L('Se puede marcar', 'Can be set') : L('Se juega', 'Play it')}</span></label>`; }).join('')}</div>`;
    }
    return `<div class="prog-grid">${left}<div class="card side prog-side"><div class="side-h"><h2 class="hd">${L('Progreso y misiones', 'Progress and missions')}</h2></div>${tabs}<div class="prog-body">${body}</div></div></div>`;
  },
  bar() { const u = S.ui.pg || {}; return {extra: u.tab === 'obj' || u.tab === 'tro' ? [{t: L('Seleccionar todo', 'Select all'), a: 'pg-all'}] : []}; },
  act: {
    pgtab: b => { S.ui.pg.tab = b.dataset.pgtab; bump(); },
    me: b => { const d = compW(), m = d.missedEvents ||= {}; if (m[b.dataset.k]) delete m[b.dataset.k]; else m[b.dataset.k] = b.dataset.kind === 'post' ? (C().missedEvents?.default || 'read') : true; if (!Object.keys(m).length) delete d.missedEvents; tidyComp(); bump(); },
    sf: b => { const d = compW(), m = d.storyFixes ||= {}; if (m[b.dataset.k]) delete m[b.dataset.k]; else m[b.dataset.k] = true; if (!Object.keys(m).length) delete d.storyFixes; tidyComp(); bump(); },
    'pg-all': async () => {
      const c = C(); if (!dataReady(c)) return;
      if ((S.ui.pg || {}).tab === 'tro') { const T = data('trophies'); if (dataReady(T)) for (const t of T.trophies || []) if (t.settable && t.plan && t.state !== 'done' && !trophyPicked(t)) await setTrophy(t, true); return; }
      let stunts = false;
      for (const l of c.checklist?.lines || []) { if (lineDone(l) || linePicked(l.key) || EXP_LINES.has(l.key) || !lineReady(l.key)) continue; if (LINE_PICK[l.key][0] === 'stunts') stunts = true; else setLine(l.key, true); }
      if (stunts) await setStunts(true);
    }
  },
  input(el) {
    if (el.dataset.in === 'line') setLine(el.dataset.k, el.checked);
    if (el.dataset.in === 'sf') progreso.act.sf(el);
    if (el.dataset.in === 'tro') { const T = data('trophies'), t = dataReady(T) && T.trophies?.find(x => x.id === el.dataset.id); if (t) setTrophy(t, el.checked); }
  }
};
function trophyPicked(t) {
  const p = t.plan; if (!p) return false;
  if (p.fog) return !!draft().world?.fog;
  if (p.levels) return Object.entries(p.levels).every(([w, a]) => Object.entries(a).every(([k, v]) => draft().world?.levels?.[w]?.[k] === v));
  if (p.stunts) return !!comp().stuntDiscovery?.length;
  return (p.lines || []).length > 0 && p.lines.every(k => linePicked(k));
}
async function setTrophy(t, on) {
  const p = t.plan; if (!p) return;
  if (p.stunts) { await setStunts(on); return; }
  for (const k of p.lines || []) setLine(k, on);
  const w = draft().world ||= {};
  if (p.fog) { if (on) w.fog = 'known'; else delete w.fog; }
  if (p.levels) for (const [who, a] of Object.entries(p.levels)) for (const [k, v] of Object.entries(a)) { if (on) ((w.levels ||= {})[who] ||= {})[k] = v; else if (w.levels?.[who]) delete w.levels[who][k]; }
  if (!Object.keys(w).length) delete draft().world;
  bump();
}

// ---- Mundo y teletransporte
const W = () => data('world');
const world = () => draft().world || {};
const worldW = () => draft().world ||= {};
const tidyWorld = () => { const d = draft(); if (d.world && !Object.keys(d.world).length) delete d.world; };
const TP_VIEWS = [['game2d', L('Mapa 2D', '2D map')], ['game3d', L('Mapa 3D', '3D map')], ['detail', L('3D detallado', 'Detailed 3D')]];
const TP_LEVELS = [['street', 'Nivel de calle', 'Street level'], ['lowest', 'Nivel más bajo', 'Lowest level'], ['upper', 'Planta alta o tejado', 'Upper floor or roof']];
const TP = {mod: null, d: null, map: null, view: '', failed: false, loading: false};
const mundo = {
  needSave: true,
  view() {
    const w = W(); if (w === undefined) return wait(); if (w.failed) return failed(w);
    const u = S.ui.wo ||= {mode: 'map', view: (() => { try { return localStorage.getItem('save-garage-teleport-view') || 'game2d'; } catch { return 'game2d'; } })()};
    const tm = world().time || w.clock || {hour: 0, minute: 0};
    if (u.mode === 'ctl') {
      const arm = world().armour === 'full' ? L('Llena', 'Full') : w.armour >= w.armourMax ? L('Llena', 'Full') : w.armour > 0 ? L('Parcial', 'Partial') : L('Sin armadura', 'None');
      const fog = w.fog, fogOn = !!world().fog;
      return `<div class="card photo banner tall" style="${art('texture-night-city-1600.webp')}"><div class="eyebrow t">${L('HORA DEL JUEGO', 'GAME TIME')}</div>
          <div class="clock">${String(tm.hour).padStart(2, '0')}:${String(tm.minute).padStart(2, '0')}</div>
          <div class="time-in"><label class="fld"><span>${L('HORA', 'HOUR')}</span><input class="in" type="number" min="0" max="23" value="${tm.hour}" data-in="hour"></label><label class="fld"><span>${L('MINUTO', 'MINUTE')}</span><input class="in" type="number" min="0" max="59" value="${tm.minute}" data-in="minute"></label></div></div>
        <div class="grid2"><div class="card"><h2 class="hd">${L('Estado del personaje', 'Character status')}</h2>
            <div class="kv"><span>${L('Salud', 'Health')}</span><b class="t">${nf(world().health ?? w.health)}</b></div><div class="kv"><span>${L('Armadura', 'Armour')}</span><b class="t">${arm}</b></div>
            <div class="row-acts"><button class="btn ${world().armour ? 'pri' : ''}" data-a="armour">${world().armour ? L('Se llenará', 'Will be filled') : L('Llenar armadura', 'Fill armour')}</button><button class="btn" data-a="health" ${(world().health ?? w.health) >= w.healthMax ? 'disabled' : ''}>${L('Salud al máximo', 'Full health')}</button></div></div>
          <div class="card"><h2 class="hd">${L('Mapa de Leonida', 'Map of Leonida')}</h2><p class="lead">${L('Revela las regiones del mapa. Cuando el guardado lo permita, puedes dejar una región sin descubrir.', 'Reveal the map’s regions. Where the save allows it, you can leave one region undiscovered.')}</p>
            <p class="note">${fog ? `${nf(fog.known)} / ${nf(fog.mapTotal)} ${L('regiones descubiertas', 'regions revealed')}` : ''}</p>
            <div class="row-acts"><button class="btn ${fogOn ? 'pri' : ''}" data-a="fog" ${fog && !fog.problem && (fog.missing > 0 || fogOn) ? '' : 'disabled'}>${fogOn ? L('Se revelará', 'Will be revealed') : fog?.missing === 0 ? L('Mapa completo', 'Map complete') : L('Revelar mapa', 'Reveal map')}</button></div></div></div>`;
    }
    const P = w.teleport, t = world().teleport, m = u.marker;
    if (!P || P.problem || !Array.isArray(P.spots)) return `<div class="panel"><p class="lead">${L('El teletransporte no está disponible para esta partida.', 'Teleport isn’t available for this save.')}</p></div>`;
    const spot = t?.spot ? P.spots.find(x => x.id === t.spot) : null;
    const xyz = t?.custom || (m && u.res ? {x: m.x, y: m.y, z: u.res.z} : spot ? {x: spot.x, y: spot.y, z: spot.z} : P.position);
    const areas = [...new Set(P.spots.map(x => x.area))];
    return `<div class="card tp-card"><div class="tp-map" data-tp-host>${TP.failed ? `<p class="note pad">${L('El mapa no se pudo cargar.', 'The map couldn’t load.')}</p>` : ''}</div>
        <div class="tp-views">${pills(TP_VIEWS, u.view, 'tpv')}</div><span class="pill tp-legend">${L('DESTINO · POSICIÓN ACTUAL', 'DESTINATION · CURRENT POSITION')}</span>
        <div class="card tp-panel"><div class="eyebrow t">${L('TELETRANSPORTE', 'TELEPORT')}</div><h2 class="hd xl">${L('Destino', 'Destination')}</h2>${exp()}
          <label class="fld"><span>${L('BUSCAR UBICACIÓN', 'FIND A PLACE')}</span><select class="in" data-in="spot"><option value="">${spot ? '' : (m ? L('Marcador en el mapa', 'Marker on the map') : L('Elige un lugar', 'Pick a place'))}</option>${areas.map(a => `<optgroup label="${esc(a)}">${P.spots.filter(x => x.area === a).map(x => `<option value="${esc(x.id)}" ${t?.spot === x.id ? 'selected' : ''}>${esc(x.label || x.what)}</option>`).join('')}</optgroup>`).join('')}</select></label>
          <div class="xyz">${['x', 'y', 'z'].map(k => `<label class="fld"><span>${k.toUpperCase()}</span><input class="in" type="number" step="0.1" value="${xyz ? Math.round(xyz[k] * 10) / 10 : ''}" data-in="xyz" data-k="${k}"></label>`).join('')}</div>
          <label class="fld"><span>${L('ALTURA', 'HEIGHT')}</span><select class="in" data-in="level">${TP_LEVELS.map(([k, es, en]) => `<option value="${k}" ${(u.level || 'street') === k ? 'selected' : ''}>${L(es, en)}</option>`).join('')}</select></label>
          <p class="note">${u.problem ? `<span class="warn-t">${esc(u.problem)}</span>` : t ? L('Se mueve el personaje activo al guardar.', 'The active character moves when you save.') : L('Haz clic en el mapa o elige un lugar.', 'Click the map or pick a place.')}</p>
          ${t ? `<button class="btn sm" data-a="tp-undo">${L('Quitar destino', 'Clear destination')}</button>` : ''}</div></div>`;
  },
  fill: true,
  mount() { if ((S.ui.wo || {}).mode !== 'ctl') mountMap(); },
  bar() { const u = S.ui.wo || {}; return {extra: [u.mode === 'ctl' ? {t: L('Teletransporte', 'Teleport'), a: 'wmode'} : {t: L('Controles de mundo', 'World controls'), a: 'wmode'}]}; },
  act: {
    wmode: () => { const u = S.ui.wo; u.mode = u.mode === 'ctl' ? 'map' : 'ctl'; bump(); },
    armour: () => { const ww = worldW(); if (ww.armour) delete ww.armour; else ww.armour = 'full'; tidyWorld(); bump(); },
    health: () => { const ww = worldW(), w = W(); if (ww.health != null) delete ww.health; else ww.health = w.healthMax; tidyWorld(); bump(); },
    fog: () => { const ww = worldW(); if (ww.fog) delete ww.fog; else ww.fog = 'known'; tidyWorld(); bump(); },
    tpv: b => { const u = S.ui.wo; u.view = b.dataset.tpv; try { localStorage.setItem('save-garage-teleport-view', u.view); } catch { /* storage off */ } TP.map?.dispose?.(); TP.map = null; bump(); },
    'tp-undo': () => { const u = S.ui.wo; delete worldW().teleport; u.marker = null; u.res = null; u.problem = ''; tidyWorld(); marks(); bump(); }
  },
  input(el) {
    const w = W(), u = S.ui.wo, ww = worldW();
    if (el.dataset.in === 'hour' || el.dataset.in === 'minute') {
      const ck = w.clock || {hour: 0, minute: 0}, cur = ww.time || {hour: ck.hour, minute: ck.minute}, v = Math.max(0, Math.min(el.dataset.in === 'hour' ? 23 : 59, Math.round(Number(el.value) || 0)));
      const nt = {...cur, [el.dataset.in]: v};
      if (nt.hour === ck.hour && nt.minute === ck.minute) delete ww.time; else ww.time = nt;
      tidyWorld(); bump(); return;
    }
    const P = w.teleport;
    if (el.dataset.in === 'spot') { if (el.value) { ww.teleport = {spot: el.value}; u.marker = null; u.res = null; u.problem = ''; } tidyWorld(); marks(); bump(); return; }
    if (el.dataset.in === 'level') { u.level = el.value; if (u.marker) placeMarker(u.marker.x, u.marker.y); return; }
    if (el.dataset.in === 'xyz') {
      const vals = Object.fromEntries([...document.querySelectorAll('[data-in="xyz"]')].map(i => [i.dataset.k, Number(i.value)]));
      if ([vals.x, vals.y, vals.z].every(Number.isFinite)) { const B = P?.bounds; if (!B) return; if (vals.x < B.x[0] || vals.x > B.x[1] || vals.y < B.y[0] || vals.y > B.y[1]) { u.problem = L('Fuera del mapa.', 'Outside the map.'); bump(); return; }
        ww.teleport = {custom: {x: vals.x, y: vals.y, z: vals.z}}; u.marker = {x: vals.x, y: vals.y}; u.res = {z: vals.z}; u.problem = ''; marks(); bump(); }
    }
  },
  keepFocus: true
};
const PROBLEM = {out_of_range: ['Fuera del mapa.', 'Outside the map.'], teleport_water: ['Agua: no hay suelo transitable aquí.', 'Water: there is no walkable ground here.'], teleport_no_ground: ['No hay suelo transitable aquí.', 'No walkable ground here.']};
function placeMarker(x, y) {
  const u = S.ui.wo, P = W()?.teleport; if (!TP.d?.ground || !P) return;
  const r = TP.mod.groundAt(TP.d.ground, x, y, u.level || 'street');
  u.marker = {x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10};
  if (r.problem) { u.problem = L(...(PROBLEM[r.problem] || [r.problem, r.problem])); u.res = null; delete worldW().teleport; tidyWorld(); }
  else { u.problem = ''; u.res = r; worldW().teleport = {marker: {x: u.marker.x, y: u.marker.y, level: u.level || 'street'}}; }
  marks(); bump();
}
function marks() {
  const M = TP.map, P = W()?.teleport, u = S.ui.wo; if (!M?.setMarker || !P) return;
  const t = world().teleport, spot = t?.spot && P.spots.find(x => x.id === t.spot);
  const m = u?.marker || (spot ? {x: spot.x, y: spot.y} : t?.custom || null);
  M.setMarker(m ? {x: m.x, y: m.y, z: (u?.res?.z ?? spot?.z ?? t?.custom?.z ?? 0) - P.lift, bad: !!u?.problem} : null);
  M.setNow(P.position || null);
  if (M.spotsFor !== S.file) { M.setSpots(P.spots.map(x => ({id: x.id, x: x.x, y: x.y, z: x.z - (x.kind === 'ground' ? P.lift : 0), kind: x.kind}))); M.spotsFor = S.file; }
}
async function mountMap() {
  const host = document.querySelector('[data-tp-host]'); if (!host || TP.loading) return;
  if (!TP.mod) { TP.loading = true; try { TP.mod = await import('../teleport-map.js'); TP.d = await TP.mod.loadData('map/'); } catch (e) { console.error(e); TP.failed = true; } TP.loading = false; bump(); return; }
  if (TP.failed) return;
  const u = S.ui.wo;
  if (TP.map && TP.view !== u.view) { TP.map.dispose?.(); TP.map = null; }
  if (!TP.map) {
    TP.loading = true; TP.view = u.view;
    let base = ''; try { base = (await api('/api/models3d'))?.assets?.base || ''; } catch { /* no assets */ }
    try {
      TP.map = await TP.mod.createMap(host, TP.d, {view: u.view, assetsBase: base, label: {role: L('mapa', 'map'), name: L('Mapa de teletransporte de Leonida', 'Teleport map of Leonida')},
        onPick: (x, y) => placeMarker(x, y), onSpot: id => { worldW().teleport = {spot: id}; S.ui.wo.marker = null; S.ui.wo.res = null; S.ui.wo.problem = ''; marks(); bump(); },
        onArrow: (dx, dy, big) => { const P = W()?.teleport, f = S.ui.wo.marker || P?.position; if (!f || !TP.map.step) return; const k = TP.map.step() * (big ? 5 : 1); placeMarker(f.x + dx * k, f.y + dy * k); TP.map.keepInView?.(f.x + dx * k, f.y + dy * k); }});
    } catch (e) { console.error(e); TP.failed = true; }
    TP.loading = false;
  }
  const cur = document.querySelector('[data-tp-host]');   // the view may have been drawn again while the map was made
  if (!TP.map) return;
  if (TP.map.el && cur && TP.map.el.parentNode !== cur) cur.append(TP.map.el);
  marks(); TP.map.resize?.();
}

// ---- Estadísticas
const STAT_ES = {time_played: 'Tiempo jugado', stunt_jumps: 'Saltos acrobáticos', stolen: 'Vehículos robados', fish: 'Peces capturados', shots: 'Disparos efectuados', kills: 'Bajas', headshots: 'Disparos a la cabeza', deaths: 'Muertes', busted: 'Veces arrestado', earned_robberies: 'Ganado en robos'};
const CAT_ES = {progress: ['Progreso', 'Progress'], skills: ['Habilidades', 'Skills'], time: ['Tiempo y distancia', 'Time and distance'], earnings: ['Ganancias', 'Earnings'], records: ['Registros', 'Records'], trophies: ['Contadores de trofeos', 'Trophy counters'], wanted: ['Búsqueda policial', 'Wanted'], gadgets: ['Utensilios', 'Gadgets']};
const SUMMARY = ['stunt_jumps', 'stolen', 'fish', 'shots'];
const sval = e => editOf('stats', kStat, kStat(e))?.newValue ?? e.value;
const fTotal = f => { const e = f.entries.find(x => x.owner === 0) || f.entries[0]; return e ? sval(e) : 0; };
const OWN = {0: 'Total', 1: 'Lucía', 2: 'Jason'};
function setStat(f, e, v) {
  const max = f.max ?? 2147483647; v = Math.max(0, Math.min(max, e.type === 'float' ? v : Math.round(v)));
  setValue('stats', kStat, {group: e.group, row: e.row, base: e.base, qual: e.qual, owner: e.owner, value: e.value, newValue: v, label: `${f.label} (${OWN[e.owner] || e.owner})`});
  if (f.autoTotal) { const t = f.entries.find(x => x.owner === 0); if (t) { const sum = f.entries.filter(x => x.owner !== 0).reduce((a, x) => a + sval(x), 0); setValue('stats', kStat, {group: t.group, row: t.row, base: t.base, qual: t.qual, owner: 0, value: t.value, newValue: Math.min(max, sum), label: `${f.label} (Total)`}); } }
}
const unitShow = (f, v) => f.unit === 'ms' ? `${nf(v / 3600000, 1)} h` : f.unit === 'money' ? `${nf(v)} $` : f.unit === 'percent' ? `${nf(v, 1)} %` : nf(v);
const estadisticas = {
  needSave: true,
  view() {
    const d = data('slot'); if (d === undefined) return wait(); if (d.failed) return failed(d);
    const u = S.ui.stx ||= {tab: 'sum', q: ''};
    const F = d.featured || [], byId = id => F.find(f => f.id === id);
    const head = `<h1 class="big">${L('Estadísticas', 'Stats')}</h1>${pills([['sum', L('Resumen', 'Summary')], ['all', L('Todas las estadísticas', 'All stats')], ['tro', L('Contadores de trofeos', 'Trophy counters')]], u.tab, 'sttab')}`;
    if (u.tab === 'sum') {
      const rows = SUMMARY.map(byId).filter(Boolean);
      return head + `<div class="st-grid"><div class="card time-card"><div class="eyebrow v">${L('TIEMPO DE JUEGO', 'PLAYING TIME')}</div><div class="arcs">${[0, 1, 2, 3, 4, 5].map(i => `<i style="--i:${i}"></i>`).join('')}</div><div class="time-big">${esc(playtime() || '—')}</div></div>
        <div class="card"><h2 class="hd">${L('Contadores del guardado', 'Save counters')}</h2><div class="st-rows">${rows.map(f => `<div class="kv lg"><span>${esc(L(STAT_ES[f.id] || f.label, f.label))}</span><b class="v">${unitShow(f, fTotal(f))}</b></div>`).join('')}</div>
          <div class="row-acts"><button class="btn" data-a="st-max">${L('Maximizar estadísticas', 'Max stats')}</button>${exp()}</div></div></div>`;
    }
    const list = F.filter(f => (u.tab === 'tro' ? f.category === 'trophies' : true) && (!u.q || f.label.toLowerCase().includes(u.q.toLowerCase())));
    const cats = [...new Set(list.map(f => f.category))];
    return head + `${u.tab === 'all' ? `<input class="in search" type="search" placeholder="${L('Buscar estadística', 'Search stats')}" value="${esc(u.q)}" data-in="stq">` : ''}
      ${cats.map(cat => `<div class="card st-cat"><div class="eyebrow v">${esc(L(...(CAT_ES[cat] || [cat, cat])).toUpperCase())}</div>${list.filter(f => f.category === cat).map(f => `<div class="st-row"><span class="st-l">${esc(L(STAT_ES[f.id] || f.label, f.label))}<small>${f.risk === 'tested' ? '' : esc(f.risk || '')}</small></span>
        <span class="st-in">${f.entries.filter(e => !(f.autoTotal && e.owner === 0)).map(e => `<label><small>${OWN[e.owner] || e.owner}</small><input class="in sm" type="number" min="0" ${f.max != null ? `max="${f.max}"` : ''} value="${sval(e)}" data-in="stat" data-f="${esc(f.id)}" data-k="${kStat(e)}"></label>`).join('')}</span><span class="note">${f.unit === 'ms' ? 'ms' : f.unit === 'percent' ? '%' : ''}</span></div>`).join('')}</div>`).join('')}`;
  },
  bar() { return null; },
  act: {
    sttab: b => { S.ui.stx.tab = b.dataset.sttab; bump(); },
    'st-max': () => { const d = data('slot'); if (!dataReady(d)) return; for (const f of d.featured || []) { if (f.max == null || f.unit === 'percent' || f.category === 'progress') continue; for (const e of f.entries) if (!(f.autoTotal && e.owner === 0) && e.type !== 'bool') setStat(f, e, f.max); } toast(L('Estadísticas al máximo. Guarda para aplicarlo.', 'Stats maxed. Save to apply it.')); }
  },
  input(el) {
    if (el.dataset.in === 'stq') { S.ui.stx.q = el.value; bump(); return; }
    if (el.dataset.in === 'stat') { const d = data('slot'), f = d.featured?.find(x => x.id === el.dataset.f), e = f?.entries.find(x => kStat(x) === el.dataset.k); if (e) setStat(f, e, Number(el.value) || 0); }
  },
  keepFocus: true
};

// ---- Trucos: GTA VI's story cheats (challenges.read_cheats / apply_cheats; the classic page's "Cheat unlocks").
// One pick unlocks them all the way the game does ({cheats: 'all'}); the switch also sets the story marker so they can be
// used before the ending ({story_flag: true}). What the save already has isn't a change. Names are the game's own.
const ARROW = {UP: ['↑', 'Arriba', 'Up'], DOWN: ['↓', 'Abajo', 'Down'], LEFT: ['←', 'Izquierda', 'Left'], RIGHT: ['→', 'Derecha', 'Right']};
const dpad = bs => `<ol class="dpad">${(bs || []).filter(b => ARROW[b]).map(b => `<li title="${L(ARROW[b][1], ARROW[b][2])}" aria-label="${L(ARROW[b][1], ARROW[b][2])}">${ARROW[b][0]}</li>`).join('')}</ol>`;
const cheatPick = () => comp().cheats;
function setCheats(all, flag) {
  const d = compW();
  if (all) d.cheats = flag ? {cheats: 'all', story_flag: true} : {cheats: 'all'};
  else if (flag) d.cheats = {cheats: [], story_flag: true};
  else delete d.cheats;
  tidyComp(); bump();
}
const trucos = {
  needSave: true,
  view() {
    const c = C(); if (c === undefined) return wait(); if (c.failed) return failed(c);
    const h = c.cheats;
    if (!h) return `<div class="panel"><p class="lead">${L('Esta parte de la partida todavía no se puede leer.', 'This part of the save can’t be read yet.')}</p></div>`;
    if (h.problem) return `<div class="panel"><p class="lead">${L('Los trucos de esta partida no tienen el formato esperado, así que no se tocan.', 'This save’s cheat lists don’t look the way the editor expects, so they are left alone.')}</p></div>`;
    const p = cheatPick(), n = h.cheats.length, all = p?.cheats === 'all', has = h.cheats.every(x => x.unlocked && x.trackerDone);
    const flagOn = !!p?.story_flag || !!h.storyFlag?.set;
    const act = has ? `<button class="btn" disabled>${L('Todos desbloqueados', 'All unlocked')}</button>`
      : all ? `<span class="note">${L('Se desbloquearán al guardar.', 'They are unlocked when you save.')}</span> <button class="btn sm" data-a="ch-undo">${L('Deshacer', 'Undo')}</button>`
      : `<button class="btn pri" data-a="ch-all">${Lv('Desbloquear los {n} trucos', 'Unlock all {n} cheats', {n})}</button>`;
    const flag = h.storyFlag?.set ? '' : `<div class="row-fld"><b>${L('Poder usarlos antes de acabar la historia', 'Let me use them before the story ends')}</b><label class="switch"><input type="checkbox" data-in="ch-flag" ${flagOn ? 'checked' : ''}><span></span></label></div>
      <p class="note">${L('Activa también una marca que el juego usa tras el final, así que algún menú pensado para después puede verse antes.', 'This also turns on a flag the game uses after the ending, so some menus meant for after the story may show early.')}</p>`;
    const card = x => `<li class="card cheat"><div class="cheat-top"><b data-no-i18n>${esc(x.name)}</b>${x.unlocked ? pill(L('DESBLOQUEADO', 'UNLOCKED')) : all ? pill(L('SE DESBLOQUEARÁ', 'WILL UNLOCK'), 'pinkp') : ''}</div>
      ${x.effect ? `<p class="note">${esc(x.effect)}</p>` : ''}${dpad(x.buttons)}${x.condition ? `<p class="note"><b>${L('Para desbloquearlo:', 'To unlock:')}</b> ${esc(x.condition)}</p>` : ''}</li>`;
    return `<h1 class="big">${L('Trucos', 'Cheats')}</h1>
      <div class="card"><p class="lead">${Lv('{u} de {n} trucos desbloqueados en esta partida.', '{u} of {n} cheats unlocked in this save.', {u: nf(h.unlocked), n: nf(n)})}</p>
        <div class="row-acts">${act}</div>${flag}</div>
      <p class="note">${L('Usar un truco en el juego desactiva los trofeos y el guardado durante esa sesión (el juego avisa). Desbloquearlo aquí no lo usa. Para usarlo: arriba en la cruceta para sacar el móvil, mantén L1 y R1 y pulsa sus botones.', 'Using a cheat in the game turns off trophies and saving for the rest of that session (the game warns you). Unlocking one here doesn’t use it. To use one: press up on the D-pad for the phone, hold L1 and R1 and press its buttons.')}</p>
      <ul class="cheat-list">${h.cheats.map(card).join('')}</ul>`;
  },
  bar() { const p = cheatPick(), c = C(), h = dataReady(c) && c.cheats; return {status: p ? L('Trucos pendientes de guardar', 'Cheats pending save') : L('Trucos de la historia', 'Story cheats'), dot: p ? 'pend' : 'srv', btns: p ? [{t: L('Deshacer', 'Undo'), a: 'ch-undo'}, {t: L('Guardar cambios', 'Save changes'), a: 'save', pri: 1}] : []}; },
  act: {
    'ch-all': () => setCheats(true, !!cheatPick()?.story_flag),
    'ch-undo': () => setCheats(false, !!cheatPick()?.story_flag)
  },
  input(el) {
    if (el.dataset.in !== 'ch-flag') return;
    const all = cheatPick()?.cheats === 'all';
    if (el.checked) setCheats(all, true); else if (all) { compW().cheats = {cheats: 'all'}; bump(); } else { delete compW().cheats; tidyComp(); bump(); }
  }
};

export const screens = {coleccionables, progreso, mundo, estadisticas, trucos};
