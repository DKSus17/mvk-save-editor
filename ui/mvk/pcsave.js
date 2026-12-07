// PC Save: saves from VIctory, Whiplash and Xbox builds (engine/platforms.py, /api/platform/*). EXPERIMENTAL, not tested on
// those platforms yet. A folder (the game's 7952987A folder, a slot folder, an Xbox download), a zip or one save file goes up
// to /api/platform/inspect, the player picks a save (and where it is from when the file can't say), and /api/platform/open
// opens it as a local file. The Xbox format is encrypted: it needs the key file (/api/xbox/keys), downloaded only on a click.
import {S, L, esc, api, toast, modal, closeModal, errText, nf} from './core.js';

const PLAT = {ps5: 'PS5', xbox: 'Xbox Series', victory: 'VIctory', whiplash: 'Whiplash'};
const XBOX_FORMAT = ['xbox', 'victory', 'whiplash'];
const KEYS_REPO = 'https://github.com/alfizari/GTA-6-Save-decrypt';
const MAX = 64 * 1024 * 1024;
const ERR = {
  platform_no_saves: ['No hay partidas de GTA VI en lo que has elegido. Elige la carpeta 7952987A, una carpeta de partida (SARC0001…), un zip o un archivo de partida.', 'There are no GTA VI saves in what you chose. Pick the 7952987A folder, a save folder (SARC0001…), a zip or a save file.'],
  platform_too_big: ['Eso ocupa demasiado (máximo 64 MB).', 'That is too big (64 MB at most).'],
  xbox_unknown_flags: ['Esta partida tiene un formato que aún no se conoce.', 'This save is in a form that isn’t known yet.'],
  xbox_unknown_version: ['Esta partida tiene un formato que aún no se conoce.', 'This save is in a form that isn’t known yet.'],
  xbox_not_story: ['Es el perfil o los ajustes del juego, no una partida de historia.', 'This is the game’s profile or settings, not a story save.'],
  xbox_not_a_save: ['Ese archivo no es una partida.', 'That file isn’t a save.'],
  xbox_keys_missing: ['Hace falta el archivo de claves. Prepáralo primero.', 'This needs the key file. Set it up first.'],
  xbox_keys_unknown: ['Ese archivo no tiene los valores esperados. Elige gta6_save_tool.py de alfizari/GTA-6-Save-decrypt.', 'That file doesn’t hold the values expected. Choose gta6_save_tool.py from alfizari/GTA-6-Save-decrypt.'],
  xbox_keys_download: ['No se pudo descargar el archivo de claves. Revisa tu conexión o cárgalo tú.', 'The key file couldn’t be downloaded. Check your connection or load it yourself.'],
  platform_bad_zip: ['Este zip no se abre: contiene un enlace, un archivo cifrado o un nombre peligroso.', 'This zip won’t open: it holds a link, an encrypted file or an unsafe name.'],
  platform_not_a_profile: ['No hay partidas de VIctory ni Whiplash ahí.', 'There are no VIctory or Whiplash saves there.']
};
const dmg = ['La partida está dañada o no se pudo descifrar.', 'The save is damaged or couldn’t be decrypted.'];
for (const c of ['xbox_bad_header', 'xbox_bad_checksum', 'xbox_truncated', 'xbox_bad_tag', 'xbox_bad_padding', 'xbox_bad_lz4', 'xbox_bad_header_blob', 'xbox_size_mismatch', 'xbox_not_jsav', 'xbox_bad_jsav', 'xbox_container_mismatch', 'platform_bad_manifest', 'platform_missing_blob', 'platform_slot_mismatch', 'platform_header_mismatch']) ERR[c] = dmg;
const err = c => ERR[c] ? L(ERR[c][0], ERR[c][1]) : errText({code: c});
const slotText = s => s === 'SARC0015' ? 'Autosave' : /^SARC(\d{4})$/.test(s || '') ? L('Manual ', 'Manual ') + (+s.slice(4) + 1) : esc(s || '');

let P = null;          // {info, from, busy, error, keys, keysBusy, keysError}
const draw = () => {
  const m = document.querySelector('#modal .dlg.pc-dlg'); if (!m) return;
  m.innerHTML = body();
  (m.querySelector('[data-focus]') || m.querySelector('button, input'))?.focus();
};

async function keysStatus() { try { P.keys = !!(await api('/api/platform/status')).keys; } catch { /* unknown */ } }

function body() {
  const i = P.info;
  const head = `<div class="eyebrow t">PC SAVE</div><h3>${L('Partida de PC', 'PC Save')}</h3>`;
  if (P.busy) return `${head}<p class="lead">${P.busy === 'open' ? L('Abriendo la partida…', 'Opening the save…') : L('Leyendo los archivos…', 'Reading the files…')}</p>`;
  const close = `<button class="btn" data-m="close">${L('Cerrar', 'Close')}</button>`;
  if (!i) {
    return `${head}<p class="lead">${L('Elige lo que tengas de VIctory, Whiplash o Xbox: la carpeta 7952987A del juego, la carpeta de una partida, un zip o un archivo.', 'Pick what you have from VIctory, Whiplash or Xbox: the game’s 7952987A folder, a save folder, a zip or a file.')}</p>
      ${P.error ? `<p class="note c" role="alert">${esc(err(P.error))}</p>` : ''}
      <p class="note">${L('Experimental: sin probar todavía en esas plataformas. Tu carpeta original no se modifica.', 'Experimental: not tested on those platforms yet. Your original folder is not changed.')}</p>
      <div class="dlg-acts">${close}<button class="btn" data-m="pick-file">${L('Archivo o zip', 'File or zip')}</button><button class="btn pri" data-m="pick-folder" data-focus>${L('Carpeta', 'Folder')}</button></div>`;
  }
  const saves = i.saves || [], ok = saves.filter(x => x.supported), bad = saves.filter(x => !x.supported);
  const from = P.from || i.platform, froms = XBOX_FORMAT.filter(p => (i.platforms || []).includes(p));
  const locked = ok.some(x => x.encrypted) && !P.keys;
  return `${head}<p class="lead"><b>${esc(PLAT[from] || from)}</b>${i.fileName ? ' · ' + esc(i.fileName) : ''}</p>
    ${P.error ? `<p class="note c" role="alert">${esc(err(P.error))}</p>` : ''}
    ${froms.length > 1 && ok.length ? `<div class="eyebrow t">${L('¿DE DÓNDE VIENE?', 'WHERE IS IT FROM?')}</div><div class="row-acts">${froms.map(p => `<label><input type="radio" name="pc-from" value="${p}" data-m="from" ${p === from ? 'checked' : ''}> ${esc(PLAT[p])}</label>`).join(' ')}</div>` : ''}
    ${locked ? `<div class="card"><p class="lead">${L('Estas partidas están cifradas por el juego. Para abrirlas hace falta el archivo de claves (MVK no lo incluye). Se descarga solo si lo pulsas, desde GitHub, y solo se guardan los valores.', 'These saves are encrypted by the game. Opening them needs the key file (MVK doesn’t include it). It is downloaded only when you click, from GitHub, and only the values are kept.')}</p>
      <p class="note"><a href="${KEYS_REPO}" target="_blank" rel="noopener noreferrer">alfizari/GTA-6-Save-decrypt</a></p>
      ${P.keysError ? `<p class="note c" role="alert">${esc(err(P.keysError))}</p>` : ''}
      <div class="row-acts"><button class="btn pri" data-m="keys-fetch" ${P.keysBusy ? 'disabled' : ''}>${P.keysBusy ? L('Descargando…', 'Downloading…') : L('Descargar archivo de claves', 'Download the key file')}</button><button class="btn" data-m="keys-file" ${P.keysBusy ? 'disabled' : ''}>${L('Cargarlo yo', 'Load it myself')}</button></div></div>` : ''}
    ${ok.length ? `<div class="eyebrow t">${L('ELIGE LA PARTIDA A EDITAR', 'CHOOSE THE SAVE TO EDIT')}</div><div class="pick-list">${ok.map(x => `<button class="pick-row" data-m="open" data-save="${x.id}" ${locked ? 'disabled' : ''}><b>${slotText(x.slot)}</b><span>${esc(x.title || x.path || x.name || '')}${x.percent != null ? ' · ' + nf(x.percent, 2) + '%' : ''}</span></button>`).join('')}</div>` : `<p class="note c">${esc(err(i.why || 'platform_no_saves'))}</p>`}
    ${bad.length ? `<ul class="note">${bad.map(x => `<li><b>${slotText(x.slot)}</b>: ${esc(err(x.why || 'xbox_not_a_save'))}</li>`).join('')}</ul>` : ''}
    <div class="dlg-acts">${close}<button class="btn" data-m="again" data-focus>${L('Elegir otra cosa', 'Choose something else')}</button></div>`;
}

// ---- reading: a folder is made into one zip here (only the files a save is made of), a file or zip goes as it is
const FOLDER_FILE = /^(SARC[0-9]{4}|memory\.dat|chives\.dat|param\.sfo|[0-9]{1,4}|manifest|Save Game Data|Save Game Header|containers\.index|container\.[0-9]+|[0-9A-F]{32})$/i;
const zipPart = p => { let s = p.replace(/[\u0000-\u001f\\:<>"|?*]/g, '_').replace(/[ .]+$/, m => '_'.repeat(m.length)); if (/^(CON|PRN|AUX|NUL|COM[0-9¹²³]|LPT[0-9¹²³])(\.|$)/i.test(s)) s = '_' + s; return s || '_'; };
let CRC = null;
function crc32(u8) {
  if (!CRC) { CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
  let c = 0xffffffff;
  for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
async function zipStored(items) {
  const enc = new TextEncoder(), parts = [], central = [];
  let off = 0;
  for (const {path, file} of items) {
    const name = enc.encode(path), data = new Uint8Array(await file.arrayBuffer()), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    parts.push(h, name, data); central.push(c, name);
    off += 30 + name.length + data.length;
  }
  const size = central.reduce((n, x) => n + x.byteLength, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, items.length, true); end.setUint16(10, items.length, true); end.setUint32(12, size, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, end], {type: 'application/zip'});
}
async function folderZip(files) {
  const keep = [], seen = new Set();
  for (const f of files) {
    const parts = (f.webkitRelativePath || f.name).split('/').filter(Boolean);
    if (!FOLDER_FILE.test(f.name) && !parts.slice(0, -1).some(p => /^(saves|storage)$/i.test(p) || /~[0-9a-f]{16}$/i.test(p))) continue;
    const path = parts.map(zipPart).join('/');
    if (seen.has(path.toLowerCase())) continue;
    seen.add(path.toLowerCase()); keep.push({path, file: f});
  }
  const name = (files[0]?.webkitRelativePath || '').split('/')[0] || 'folder';
  if (!keep.length) throw {code: 'platform_no_saves'};
  if (keep.reduce((n, x) => n + x.file.size, 0) > MAX) throw {code: 'platform_too_big'};
  return {blob: await zipStored(keep), name};
}

async function inspect(blob, name) {
  P.busy = 'read'; P.error = null; draw();
  try {
    if (!blob || !blob.size) throw {code: 'platform_no_saves'};
    if (blob.size > MAX) throw {code: 'platform_too_big'};
    const info = await api('/api/platform/inspect?' + new URLSearchParams({name}), blob, true);
    P.info = info; P.from = info.platform; P.busy = null;
    if (!info.supported) { P.error = info.why || 'platform_no_saves'; }
    else await keysStatus();
    const ok = (info.saves || []).filter(x => x.supported);
    if (info.supported && ok.length === 1 && !(ok[0].encrypted && !P.keys) && XBOX_FORMAT.filter(p => (info.platforms || []).includes(p)).length < 2) return open(ok[0].id);
  } catch (e) { P.busy = null; P.info = null; P.error = e.code || 'request_failed'; }
  draw();
}

async function open(save) {
  const i = P.info; P.busy = 'open'; P.error = null; draw();
  try {
    const b = {id: i.id, save};
    if (XBOX_FORMAT.filter(p => (i.platforms || []).includes(p)).length > 1 && P.from) b.platform = P.from;
    S.st = await api('/api/platform/open', b); S.file = null;
    closeModal(); P = null;
    toast(L('Partida de PC abierta', 'PC Save opened'));
    window.dispatchEvent(new Event('mvk-opened'));
  } catch (e) { P.busy = null; P.error = e.code || 'request_failed'; if (e.code === 'xbox_keys_missing') await keysStatus(); draw(); }
}

async function keys(how, file) {
  P.keysBusy = true; P.keysError = null; draw();
  try { P.keys = !!(await api('/api/xbox/keys', how === 'file' ? file : {fetch: true}, how === 'file')).keys; } catch (e) { P.keysError = e.code || 'request_failed'; }
  P.keysBusy = false; draw();
}

function chooser(attrs, onFiles) {
  const inp = Object.assign(document.createElement('input'), {type: 'file', hidden: true});
  for (const [k, v] of Object.entries(attrs)) inp.setAttribute(k, v);
  inp.onchange = () => { const f = [...inp.files]; inp.remove(); if (f.length) onFiles(f); };
  document.body.append(inp); inp.click();
}

export function openPC() {
  if (S.st?.job?.status === 'running') { toast(errText({code: 'busy'})); return; }
  P = {info: null, from: null, busy: null, error: null, keys: false};
  modal(body(), async (a, b) => {
    if (!P) return;
    if (a === 'pick-folder') chooser({webkitdirectory: '', multiple: ''}, async files => {
      P.busy = 'read'; draw();
      try { const z = await folderZip(files); await inspect(z.blob, z.name); } catch (e) { P.busy = null; P.error = e.code || 'platform_no_saves'; draw(); }
    });
    else if (a === 'pick-file') chooser({}, files => inspect(files[0], files[0].name));
    else if (a === 'open') open(+b.dataset.save);
    else if (a === 'from') { P.from = b.value; draw(); }
    else if (a === 'again') { P.info = null; P.error = null; draw(); }
    else if (a === 'keys-fetch') keys('fetch');
    else if (a === 'keys-file') chooser({}, files => keys('file', files[0]));
  }, 'pc-dlg');
  keysStatus();
}

// What the open save came from, for a PC export: {target, mode} or null (a PS5 save, or not opened from a platform)
export function pcTarget(st) {
  const p = st?.platform?.source;
  if (!p || p === 'ps5') return null;
  const base = !!st.platform.base;       // a profile or backup to write into; without it only the slot's own folder
  return {target: p, mode: p === 'xbox' ? 'blobs' : !base ? 'folder' : p === 'victory' ? 'profile' : 'backup'};
}
export async function exportPC(st) {
  const t = pcTarget(st); if (!t) return;
  try {
    const out = await api('/api/platform/export', {selectionId: st.selectionId, target: t.target, mode: t.mode, base: 'source'});
    const a = Object.assign(document.createElement('a'), {href: '/api/platform/download?' + new URLSearchParams({id: out.id}), download: out.name});
    document.body.append(a); a.click(); a.remove();
    toast(L('Archivo listo: ', 'File ready: ') + out.name);
  } catch (e) { toast(err(e.code || 'request_failed')); }
}

// ---- after "Save changes": a PC save goes into Downloads as a ZIP; a PS5 save goes to PS5 transfers to be sent
const savedDlg = h => { const m = document.querySelector('#modal .dlg.saved-dlg'); if (m) m.innerHTML = h; };
const shortPath = p => String(p || '').replace(/^.*[\\/]Users[\\/][^\\/]+/i, '~');
export async function afterSave(st) {
  if (!st || !(st.hasSession || st.localEdit)) return;
  const done = `<div class="dlg-acts"><button class="btn pri" data-m="close" data-focus>${L('Listo', 'Done')}</button></div>`;
  if (!st.localEdit) {          // a PS5 save: straight to the page that sends it
    location.hash = 'xfer';
    modal(`<div class="eyebrow t">PS5 SAVE</div><h3>${L('Cambios guardados', 'Changes saved')}</h3><p class="lead">${L('Es una partida de PS5. Te llevo a Transferencias PS5 para enviarla a la consola.', 'This is a PS5 save. Taking you to PS5 transfers so you can send it to the console.')}</p>
      <div class="dlg-acts"><button class="btn" data-m="close">${L('Más tarde', 'Later')}</button><button class="btn pri" data-m="send" data-focus>${L('Enviar a PS5', 'Send to PS5')}</button></div>`,
      a => { if (a === 'send') { closeModal(); setTimeout(() => document.querySelector('[data-a="upload"]:not([disabled])')?.click(), 150); } }, 'saved-dlg');
    return;
  }
  const t = pcTarget(st);
  const run = async () => {
    savedDlg(`<div class="eyebrow t">PC SAVE</div><h3>${L('Cambios guardados', 'Changes saved')}</h3><p class="lead">${L('Es una partida de PC. Guardando el ZIP en tu carpeta Descargas…', 'This is a PC save. Saving the ZIP in your Downloads folder…')}</p>`);
    try {
      const out = t ? await api('/api/platform/export', {selectionId: st.selectionId, target: t.target, mode: t.mode, base: 'source'}) : null;
      const r = await api('/api/platform/to-downloads', {id: out?.id, selectionId: st.selectionId});
      savedDlg(`<div class="eyebrow t">PC SAVE</div><h3>${L('Cambios guardados', 'Changes saved')}</h3><p class="lead">${L('Es una partida de PC. El ZIP está en tu carpeta Descargas:', 'This is a PC save. The ZIP is in your Downloads folder:')}</p><p class="note"><b>${esc(r.name)}</b><br>${esc(shortPath(r.folder))}</p>${done}`);
    } catch (e) {
      savedDlg(`<div class="eyebrow t">PC SAVE</div><h3>${L('Cambios guardados', 'Changes saved')}</h3><p class="note c" role="alert">${L('No se pudo guardar el ZIP: ', 'The ZIP couldn’t be saved: ')}${esc(err(e.code || 'request_failed'))}</p>
        <div class="dlg-acts"><button class="btn" data-m="close">${L('Cerrar', 'Close')}</button><button class="btn pri" data-m="retry" data-focus>${L('Reintentar', 'Try again')}</button></div>`);
    }
  };
  modal('', a => { if (a === 'retry') run(); }, 'saved-dlg');
  run();
}
