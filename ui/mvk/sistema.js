// Sistema: Datos del guardado (the save browser), Transferencias PS5 (connect, sign in, pair, download, send), Configuración,
// Copias de seguridad and Créditos.
import {S, L, esc, nf, api, toast, modal, closeModal, modalOpen, slot, slots, slotName, hasSave, data, dataReady, draft, setValue, kRaw, editOf, bump, refresh,
  art, pill, exp, pills, wait, failed, errText, confirmRestore, setLang} from './core.js';
import {stamp, openFile, openPrev} from './partida.js';
import {pcTarget, exportPC} from './pcsave.js';

const STAGE = {
  pair_waiting_console: ['Esperando a la PS5', 'Waiting for the PS5'], pair_reading: ['Leyendo la solicitud', 'Reading the pairing request'], paired: ['Emparejada', 'Paired'], connecting: ['Conectando con tu PS5', 'Connecting to your PS5'],
  key_retry: ['El servicio de claves va lento, reintentando', 'The key service was slow, trying again'], need_power: ['Pulsa el botón de encendido de la PS5', 'Press the PS5 power button'], reading_list: ['Leyendo la lista de partidas', 'Reading the save list'],
  key_rate_wait: ['GarlicSaves limita las solicitudes un momento', 'GarlicSaves is limiting requests for a moment'], choose_account: ['Elige la cuenta de PS5', 'Choose the PS5 account'], downloading: ['Descargando tu partida', 'Downloading your save'],
  decrypting: ['Descifrando tu partida', 'Decrypting your save'], ready: ['Tu partida está lista para editar', 'Your save is ready to edit'], patching: ['Aplicando tus cambios', 'Applying your edits'], encrypting: ['Cifrando la partida editada', 'Encrypting the edited save'],
  ready_to_upload: ['Cambios guardados y listos para enviar', 'Edits saved and ready to send'], preparing: ['Preparando la transferencia', 'Preparing the transfer'], transferring: ['Enviando tu partida', 'Sending your save'],
  uploaded: ['Tu partida está de vuelta en la PS5', 'Your save is back on the PS5'], starting: ['Iniciando', 'Starting'], restoring: ['Restaurando originales', 'Restoring the originals']};
const ERRJ = {
  garlic_unreachable: ['No se puede contactar con GarlicSaves. Revisa tu conexión.', 'GarlicSaves can’t be reached. Check your connection.'], cancelled: ['Cancelaste esta tarea.', 'You cancelled this task.'],
  not_paired: ['Esta PS5 aún no está emparejada.', 'This PS5 isn’t paired yet.'], power_timeout: ['Se agotó la espera del botón de encendido. Vuelve al inicio de la PS5 e inténtalo de nuevo.', 'The power-button wait timed out. Go back to the PS5 home screen and try again.'],
  key_timeout: ['El servicio de claves no respondió a tiempo. Espera un minuto.', 'The key service didn’t answer in time. Wait a minute.'], key_rate_limited: ['GarlicSaves limita las solicitudes. Espera un minuto.', 'GarlicSaves is limiting requests. Wait a minute.'],
  console_timeout: ['La PS5 no respondió. Ve a su pantalla de inicio y reintenta.', 'The PS5 didn’t answer. Go to its home screen and try again.'], console_rejected: ['La PS5 rechazó la solicitud. Empareja de nuevo.', 'The PS5 refused the request. Pair again.'],
  no_gta_save: ['No hay partida de GTA VI en la PS5.', 'No GTA VI save on the PS5.'], decrypt_failed: ['GarlicSaves no pudo descifrar las partidas. Espera unos minutos.', 'GarlicSaves couldn’t decrypt the saves. Wait a few minutes.'],
  pair_failed: ['El emparejamiento falló o caducó. Empieza de nuevo.', 'Pairing failed or timed out. Start again.'], not_signed_in: ['Inicia sesión en GarlicSaves primero.', 'Sign in to GarlicSaves first.']};
// ---- Windows Firewall and pairing (engine/winfirewall.py, Windows only): the PS5 can't reach the editor without an inbound rule
const FW = {data: null, asked: false, busy: false, result: null};
function fwBox() {
  if (!/win/i.test(navigator.userAgentData?.platform || navigator.platform || '')) return '';
  if (!FW.asked) { FW.asked = true; api('/api/firewall').then(f => { FW.data = f; }).catch(() => {}).finally(() => bump()); }
  const f = FW.data, out = [];
  if (f?.supported && f.checked) {
    if (f.blocked?.length) out.push(`<div class="job err" role="alert"><b>${L('El Firewall de Windows bloquea MVK', 'Windows Firewall blocks MVK')}</b><p class="note">${L('Una regla bloquea las conexiones de la PS5, y el emparejamiento puede fallar con CE-112025-1. En Seguridad de Windows › Firewall, permite Python o MVK en redes privadas y comprueba de nuevo.', 'A rule blocks the PS5’s connections, so pairing can fail with CE-112025-1. In Windows Security › Firewall, allow Python or MVK on private networks and check again.')}</p><p class="note">${esc(f.blocked.join(', '))}</p><div class="row-acts"><button class="btn sm" data-a="fw-recheck" ${FW.busy ? 'disabled' : ''}>${L('Comprobar de nuevo', 'Check again')}</button></div></div>`);
    else if (f.missing?.length) out.push(`<div class="job" role="status"><b>${L('El Firewall de Windows no tiene regla para MVK', 'Windows Firewall has no rule for MVK')}</b><p class="note">${L('Sin ella, la PS5 no puede llegar al editor y dice que no encuentra la otra consola (CE-112025-1). Windows pedirá permiso y MVK añadirá dos reglas para redes privadas: TCP 1004 y 1005, y UDP 1006. Si dices que no, no cambia nada.', 'Without one the PS5 can’t reach the editor and says it can’t find the other console (CE-112025-1). Windows asks for permission, then MVK adds two rules for private networks: TCP 1004 and 1005, and UDP 1006. If you say no, nothing changes.')}</p><div class="row-acts"><button class="btn pri sm" data-a="fw-allow" ${FW.busy ? 'disabled' : ''}>${L('Permitir MVK en el Firewall', 'Allow MVK through the Firewall')}</button></div></div>`);
    if (f.public?.length) out.push(`<div class="job"><b>${L('La red de este equipo es Pública', 'This computer’s network is Public')}</b><p class="note">${L('Si es tu red doméstica, cámbiala a Privada en Configuración › Red e Internet.', 'If this is your home network, set it to Private in Settings › Network & internet.')} ${esc(f.public.join(', '))}</p></div>`);
    if (f.thirdParty?.length) out.push(`<div class="job"><b>${L('Hay otro firewall instalado', 'Another firewall is installed')}</b><p class="note">${L('Permite MVK en tu red doméstica en su configuración, o los puertos TCP 1004 y 1005 y UDP 1006 desde la PS5.', 'Allow MVK on your home network in its settings, or TCP ports 1004 and 1005 and UDP port 1006 from the PS5.')} ${esc(f.thirdParty.join(', '))}</p></div>`);
  }
  if (FW.result === 'added') out.push(`<div class="job" role="status"><b>${L('Reglas añadidas. Inicia de nuevo el emparejamiento.', 'Rules added. Start pairing again.')}</b></div>`);
  else if (FW.result === 'cancelled') out.push(`<div class="job" role="status"><b>${L('No se cambió nada: rechazaste el permiso de Windows.', 'Nothing was changed: the Windows prompt was declined.')}</b></div>`);
  else if (FW.result === 'failed') out.push(`<div class="job err" role="alert"><b>${L('No se pudieron añadir las reglas.', 'The rules couldn’t be added.')}</b></div>`);
  return out.join('');
}
const fwRun = async () => { if (FW.busy) return; FW.busy = true; FW.result = null; bump(); try { const r = await api('/api/firewall/allow', {}); FW.data = r.status || FW.data; FW.result = r.result; } catch { FW.result = 'failed'; } FW.busy = false; bump(); };
const fwRecheck = () => { FW.asked = false; bump(); };
const stage = s => STAGE[s] ? L(...STAGE[s]) : (s || L('Trabajando', 'Working'));
const jobErr = c => ERRJ[c] ? L(...ERRJ[c]) : 'Error: ' + c;
const running = st => st?.job?.status === 'running';
export const mustSignIn = st => !!(!st?.localEdit && st?.garlic && !st.garlic.signedIn);
export function flow(st) {
  const j = st.job || {};
  if (j.status === 'running' && j.kind === 'pair') return 'pair';
  if (j.status === 'running' && j.kind === 'download') return 'download';
  if (!st.console) return 'connect';
  if (mustSignIn(st)) return 'signin';
  if (!st.paired) return 'pair';
  return 'ready';
}
function jobBox(st, kinds) {
  const j = st.job || {};
  if (S.err) return `<div class="job err" role="alert"><b>${esc(errText(S.err))}</b></div>`;
  if (!kinds.includes(j.kind) || j.status === 'idle') return '';
  const p = j.progress, pct = p && p.total ? Math.round(100 * p.files / p.total) : null;
  if (j.status === 'running') return `<div class="job" role="status"><b>${esc(stage(j.stage))}${pct != null ? ` · ${pct}%` : ''}</b>${j.needPower ? `<div class="note">${L('No pulses el botón de encendido de la PS5 mientras esto se ejecuta.', 'Don’t press the PS5’s power button while this runs.')}</div>` : ''}
    <div class="bar ${pct == null ? 'run' : ''}"><i style="${pct != null ? `width:${pct}%` : ''}"></i></div>${j.stage === 'choose_account' && j.accounts ? `<div class="row-acts">${j.accounts.map(a => `<button class="btn pri sm" data-a="choose" data-owner="${esc(a.id)}">${esc(a.name)}</button>`).join('')}</div>` : ''}
    <div class="row-acts"><button class="btn lnk sm" data-a="cancel">${L('Cancelar', 'Cancel')}</button></div></div>`;
  if (j.status === 'error' || j.error) return `<div class="job err" role="alert"><b>${esc(jobErr(j.error))}</b>${j.hint ? `<div class="note">${esc(j.hint)}</div>` : ''}</div>`;
  return `<div class="job"><b>${esc(stage(j.stage))}</b></div>`;
}
const FLOW = {
  connect(st) {
    const c = st.console, found = S.consoles.filter(x => !c || x.host !== c.host);
    return `<h1 class="big">${L('Conectar la PS5', 'Connect the PS5')}</h1><div class="card conn"><div class="eyebrow t">${L('CONSOLA EN LA RED LOCAL', 'CONSOLE ON THE LOCAL NETWORK')}</div>
      <div class="conn-grid"><div><h2 class="hd xl">${L('Buscar consola', 'Find console')}</h2><p class="lead">${L('Deja la consola encendida y en la misma red que este equipo.', 'Keep the console on and on the same network as this computer.')}</p>
        <div class="row-acts"><button class="btn pri" data-a="discover" ${S.searching ? 'disabled' : ''}>${L('Buscar mi PS5', 'Find my PS5')}</button></div></div>
      <div><label class="fld"><span>${L('DIRECCIÓN IP', 'IP ADDRESS')}</span><div class="in-row"><input class="in" id="host" inputmode="decimal" placeholder="192.168.1.20" value="${esc(c?.host || '')}" list="hosts"><datalist id="hosts">${S.consoles.map(x => `<option value="${esc(x.host)}">`).join('')}</datalist><button class="btn" data-a="use-host">${L('Usar esta dirección', 'Use this address')}</button></div></label>
        ${found.length ? `<div class="pick-list">${found.map(x => `<button class="pick-row" data-a="pick" data-host="${esc(x.host)}"><b>${esc(x.name || 'PS5')}</b><span>${esc(x.host)}${x.firmware ? ' · ' + esc(x.firmware) : ''}</span></button>`).join('')}</div>` : ''}
        ${c ? `<div class="kv"><span>${esc(c.name || 'PS5')} · ${esc(c.host)}</span><b class="${st.paired ? 't' : 'c'}">${st.paired ? L('Emparejada', 'Paired') : L('Sin emparejar', 'Not paired')}</b></div><div class="row-acts"><button class="btn sm" data-a="flow-next">${L('Continuar', 'Continue')}</button></div>` : ''}</div></div>${jobBox(st, [])}</div>`;
  },
  signin(st) {
    const g = st.garlic || {}, s = g.signin || {}, busy = s.status === 'starting' || s.status === 'waiting';
    const link = typeof s.link === 'string' && /^https:\/\//.test(s.link) ? s.link : '';
    const body = g.signedIn && !busy ? `<div class="kv"><span>${L('Cuenta de transferencia', 'Transfer account')}</span><b class="t">${L('Sesión iniciada', 'Signed in')}${g.username ? ' · ' + esc(g.username) : ''}</b></div><div class="row-acts"><button class="btn pri" data-a="flow-next">${L('Continuar', 'Continue')}</button></div>`
      : busy ? `${s.status === 'waiting' && s.code ? `<div class="eyebrow">${L('Introduce este código en GarlicSaves', 'Enter this code on GarlicSaves')}</div><div class="code">${esc(s.code)}</div>${link ? `<a class="btn pri" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${L('Abrir GarlicSaves', 'Open GarlicSaves')}</a>` : ''}` : ''}
        <div class="job" role="status"><b>${s.status === 'waiting' ? L('Esperando tu aprobación', 'Waiting for you to approve') : L('Pidiendo un código a GarlicSaves…', 'Asking GarlicSaves for a code…')}</b><div class="bar run"><i></i></div><div class="row-acts"><button class="btn lnk sm" data-a="signin-cancel">${L('Cancelar', 'Cancel')}</button></div></div>`
      : `<ol class="steps"><li>${L('Inicia el proceso. MVK pide un código a GarlicSaves.', 'Start the sign-in. MVK asks GarlicSaves for a code.')}</li><li>${L('Abre GarlicSaves, inicia sesión e introduce el código.', 'Open GarlicSaves, sign in and enter the code.')}</li><li>${L('Vuelve aquí. MVK continúa cuando lo apruebes.', 'Come back. MVK carries on once you approve it.')}</li></ol>
        ${s.status === 'error' ? `<div class="job err"><b>${esc(s.error || 'Error')}</b></div>` : ''}<div class="row-acts"><button class="btn pri" data-a="signin">${L('Iniciar sesión en GarlicSaves', 'Sign in to GarlicSaves')}</button></div>`;
    return `<h1 class="big">${L('Iniciar sesión', 'Sign in')}</h1><div class="card conn"><div class="eyebrow v">GARLICSAVES</div><p class="lead">${L('MVK descifra y cifra las partidas con GarlicSaves, que pide iniciar sesión con tu cuenta. Se hace una vez en este equipo.', 'MVK decrypts and encrypts saves through GarlicSaves, which asks you to sign in with your account. You do this once on this computer.')}</p>${body}${jobBox(st, [])}</div>`;
  },
  pair(st) {
    return `<h1 class="big">${L('Emparejar la PS5', 'Pair the PS5')}</h1><div class="card conn"><div class="eyebrow t">DATA TRANSFER</div><p class="lead">${L('El emparejamiento permite que este equipo hable con la consola. Se hace una vez por versión del sistema.', 'Pairing lets this computer talk to the console. It is done once per system software version.')}</p>
      <ol class="steps"><li>${L('Inicia el emparejamiento abajo.', 'Start pairing below.')}</li><li>${L('En la PS5 abre Ajustes › Sistema › Software del sistema › Data Transfer.', 'On the PS5 open Settings › System › System Software › Data Transfer.')}</li><li>${L('Elige “Save Garage Pairing”. La PS5 dirá que no puede transferir datos; es lo esperado.', 'Pick “Save Garage Pairing”. The PS5 then says it can’t transfer data; that is expected.')}</li></ol>
      <div class="row-acts"><button class="btn pri" data-a="pair" ${running(st) ? 'disabled' : ''}>${L('Iniciar emparejamiento', 'Start pairing')}</button>${st.paired ? `<button class="btn" data-a="pair-forget" ${running(st) ? 'disabled' : ''}>${L('Olvidar emparejamiento', 'Forget pairing')}</button>` : ''}</div>${fwBox()}${jobBox(st, ['pair'])}</div>`;
  },
  download(st) {
    return `<h1 class="big">${L('Descargar partida', 'Download save')}</h1><div class="card conn"><p class="lead">${L('Copia tus partidas de GTA VI desde la PS5 y las descifra aquí. Las partidas de la PS5 no se modifican.', 'Copies your GTA VI saves from the PS5 and decrypts them here. Your PS5 saves are not changed.')}</p>${jobBox(st, ['download'])}</div>`;
  }
};

// ---- Transferencias PS5
const xfer = {
  live: st => JSON.stringify([st.console, st.paired, st.garlic, st.job, st.readyToUpload, st.hasSession, S.consoles, S.searching, S.err, S.step, FW]),
  view() {
    const st = S.st, c = st.console, f = S.step || flow(st);
    if (st.localEdit) return `<h1 class="big">${L('Transferencias PS5', 'PS5 transfers')}</h1><div class="card photo conn local-x" style="${art('place-port-gellhorn-1600.webp')}"><div class="eyebrow c">${L('ARCHIVO LOCAL ABIERTO', 'LOCAL FILE OPEN')}</div>
      <h2 class="hd xl">${L('Esta partida viene de un archivo', 'This save comes from a file')}</h2><p class="lead">${L('Mientras edites un archivo local, la PS5 no se usa. Exporta el archivo editado para copiarlo tú mismo, o ciérralo para conectar la consola.', 'While you edit a local file the PS5 isn’t used. Export the edited file to copy it yourself, or close it to connect the console.')}</p>
      <div class="row-acts">${pcTarget(st) ? `<button class="btn pri" data-a="export-pc">${L('Exportar para PC', 'Export for PC')}</button>` : ''}<a class="btn ${pcTarget(st) ? '' : 'pri'}" href="/api/local-file?selectionId=${esc(st.selectionId)}" download>${L('Exportar archivo', 'Export file')}</a><button class="btn" data-a="local-close">${L('Cerrar archivo y conectar la PS5', 'Close the file and connect the PS5')}</button></div></div>`;
    if (f !== 'ready') return FLOW[f](st);
    const ready = !!c && st.paired;
    return `<div class="xfer-head"><h1 class="big">${L('Transferencias PS5', 'PS5 transfers')}</h1><div class="xfer-st">${pill(c ? (st.paired ? L('CONSOLA EMPAREJADA', 'PAIRED CONSOLE') : L('SIN EMPAREJAR', 'NOT PAIRED')) : L('SIN CONSOLA', 'NO CONSOLE'), st.paired ? '' : 'warn')}${c ? `<span class="lead">${esc(c.name || 'PS5')} · ${esc(c.host)}</span>` : ''}</div></div>
      <div class="xfer"><button class="card photo xcard" style="${art('place-port-gellhorn-1600.webp')}" data-a="download" ${ready && !running(st) ? '' : 'disabled'}><div class="dir">PS5 → PC</div><h3>${L('Descargar partida', 'Download save')}</h3><p>${L('Guarda en GTA VI y vuelve al menú de inicio de PS5.', 'Save in GTA VI and go back to the PS5 home screen.')}</p><div class="tags">${pill(ready ? L('CONSOLA LISTA', 'CONSOLE READY') : L('SIN CONSOLA', 'NO CONSOLE'), ready ? '' : 'warn')}</div></button>
      <button class="card photo xcard" style="${art('extra-vice-city-sign-1600.webp')}" data-a="upload" ${st.readyToUpload && !running(st) ? '' : 'disabled'}><div class="dir">PC → PS5</div><h3>${L('Enviar a PS5', 'Send to PS5')}</h3><p>${L('Guarda los cambios antes de devolver la partida a la consola.', 'Save your changes before sending the save back to the console.')}</p><div class="tags">${pill(st.readyToUpload ? L('CAMBIOS GUARDADOS', 'CHANGES SAVED') : st.hasSession ? L('SIN CAMBIOS', 'NO CHANGES') : L('SIN DESCARGAR', 'NOT DOWNLOADED'), st.readyToUpload ? '' : 'warn')}</div></button></div>
      ${st.localEdit ? `<div class="card mt row-between"><span class="lead">${L('Partida abierta desde un archivo local: expórtala para copiarla tú mismo.', 'Save opened from a local file: export it to copy it yourself.')}</span><a class="btn" href="/api/local-file?selectionId=${esc(st.selectionId)}" download>${L('Exportar archivo', 'Export file')}</a></div>` : ''}
      ${jobBox(st, ['download', 'upload', 'restore', 'pair', 'patch'])}`;
  },
  fill: true,
  bar() {
    const st = S.st, ok = !!(st.console && st.paired && !mustSignIn(st)), f = S.step || flow(st);
    if (st.localEdit) return {status: L('Archivo local abierto · PS5 sin usar', 'Local file open · PS5 not in use'), dot: 'srv', btns: []};
    if (f === 'connect' && !st.console) return {status: L('Sin consola seleccionada', 'No console selected'), dot: 'srv', btns: []};
    return {status: ok ? L('Sesión iniciada · consola lista', 'Signed in · console ready') : L('Sin sesión o sin consola', 'Not signed in or no console'), dot: ok ? 'srv' : '',
      btns: [{t: L('Cambiar consola', 'Change console'), a: 'change-console'}, {t: L('Descargar partida', 'Download save'), a: 'download', dis: !ok || running(st)}, {t: L('Enviar a PS5', 'Send to PS5'), a: 'upload', pri: 1, dis: !st.readyToUpload || running(st)}]};
  },
  act: {
    'export-pc': () => exportPC(S.st),
    'local-close': () => modal(`<div class="eyebrow c">${L('ARCHIVO LOCAL', 'LOCAL FILE')}</div><h3>${L('¿Cerrar el archivo?', 'Close the file?')}</h3><p>${L('Los cambios guardados siguen en el archivo exportable de esta sesión; los que no hayas guardado se pierden.', 'Saved edits stay in this session’s exportable file; edits you haven’t saved are lost.')}</p>
      <div class="dlg-acts"><button class="btn" data-m="close" data-focus>${L('Cancelar', 'Cancel')}</button><button class="btn pri" data-m="go">${L('Cerrar archivo', 'Close file')}</button></div>`, async a => {
      if (a !== 'go') return; closeModal();
      try { S.st = await api('/api/local-close', {selectionId: S.st.selectionId}); S.step = null; window.dispatchEvent(new Event('mvk-closed')); } catch (e) { toast(errText(e)); }
      bump();
    }),
    'change-console': () => { S.step = 'connect'; bump(); },
    'flow-next': () => { S.step = null; bump(); }
  }
};
export const FLOW_ACTS = {
  discover: () => discover(),
  'use-host': () => { const h = document.getElementById('host')?.value.trim(); if (h) useHost(h); },
  pick: b => useHost(b.dataset.host),
  signin: () => run('/api/signin', {}, g => { if (S.st) S.st.garlic = g; }),
  'signin-cancel': () => run('/api/signin/cancel', {}),
  signout: () => run('/api/signout', {}),
  pair: () => run('/api/pair'),
  'pair-forget': () => run('/api/pair/forget', {}),
  'fw-allow': fwRun, 'fw-recheck': fwRecheck,
  download: () => { S.step = null; run('/api/download', {reuse: false}); },
  choose: b => run('/api/choose-account', {owner: b.dataset.owner}),
  cancel: () => run('/api/cancel', {}),
  upload: () => modal(`<div class="eyebrow t">PC → PS5</div><h3>${L('Enviar a PS5', 'Send to PS5')}</h3><p>${L('La partida editada sustituirá a la de la consola. MVK guarda una copia de los originales antes de enviar. Deja la PS5 en la pantalla de inicio.', 'The edited save replaces the one on the console. MVK keeps a copy of the originals before sending. Leave the PS5 on its home screen.')}</p>
    <div class="dlg-acts"><button class="btn" data-m="close" data-focus>${L('Cancelar', 'Cancel')}</button><button class="btn pri" data-m="go">${L('Enviar a PS5', 'Send to PS5')}</button></div>`, a => { if (a === 'go') { closeModal(); run('/api/upload', {}); } })
};
async function run(path, body, after) {
  S.err = null;
  try { const out = await api(path, body ?? {}); after?.(out); } catch (e) { S.err = {code: e.code, detail: e.detail}; toast(errText(e)); }
  bump();
}
async function useHost(h) { S.err = null; try { S.st = await api('/api/console', {host: h}); S.step = null; closeModal(); } catch (e) { S.err = {code: e.code, detail: e.detail}; toast(errText(e)); } bump(); }
// the search: "Buscando tu PS5", then the consoles found, or "PS5 sin localizar"
export async function discover() {
  if (S.st?.localEdit) { toast(L('Cierra el archivo local (Transferencias PS5) para conectar la consola.', 'Close the local file (PS5 transfers) to connect the console.')); return; }
  S.searching = true;
  modal(`<div class="eyebrow t">${L('CONEXIÓN', 'CONNECTION')} &nbsp;/&nbsp; PS5</div><div class="spinner dash"></div><h3 class="c">${L('Buscando tu PS5', 'Looking for your PS5')}</h3><p class="c">${L('Deja la consola encendida en la misma red.', 'Keep the console on, on the same network.')}</p><div class="dlg-foot mono t">${L('Buscando consolas en la red local…', 'Searching the local network for consoles…')}</div>`, null, 'dlg-search');
  let list = [];
  try { list = (await api('/api/discover', {})).consoles || []; } catch (e) { S.err = {code: e.code}; }
  S.searching = false; S.consoles = list;
  if (!modalOpen()) { bump(); return; }
  if (!list.length) {
    modal(`${pill(L('CONEXIÓN', 'CONNECTION'), 'warn')}<h3>${L('PS5 sin localizar', 'PS5 not found')}</h3><p>${L('Comprueba que la consola esté encendida y en la misma red que este equipo. También puedes introducir su dirección IP.', 'Check that the console is on and on the same network as this computer. You can also type its IP address.')}</p>
      <div class="dlg-acts"><button class="btn" data-m="ip">${L('Introducir IP', 'Enter IP')}</button><button class="btn pri wide" data-m="again" data-focus>${L('Volver a buscar', 'Search again')}</button></div>`, a => {
      if (a === 'again') discover();
      if (a === 'ip') { closeModal(); S.step = 'connect'; bump(); setTimeout(() => document.getElementById('host')?.focus(), 60); }
    }, 'dlg-wide');
  } else if (list.length === 1 && !S.st?.console) { closeModal(); useHost(list[0].host); }
  else { closeModal(); S.step = 'connect'; }
  bump();
}

// ---- Configuración
// ---- Updates: MVK's own releases on GitHub (engine/mvkupdate.py)
const UPD = {d: null, busy: false, t: 0};
const updRun = async (force, quiet) => {
  UPD.busy = true; if (!quiet) bump();
  try { const was = UPD.d?.newer; UPD.d = await api('/api/mvk-update' + (force ? '?force=1' : '')); if (UPD.d.newer && !was && quiet) toast(L(`Hay una versión nueva: ${UPD.d.latest}. Ve a Sistema › Configuración para actualizar.`, `A new version is out: ${UPD.d.latest}. Go to System › Settings to update.`)); }
  catch { UPD.d = {error: 'network', current: UPD.d?.current}; }
  UPD.busy = false; updFoot(); bump();
};
const updPoll = () => { clearTimeout(UPD.t); UPD.t = setTimeout(async () => { try { UPD.d = await api('/api/mvk-update'); } catch { UPD.d = {...UPD.d, phase: 'launching'}; } bump(); updFoot(); if (UPD.d?.phase === 'downloading' || UPD.d?.phase === 'launching') updPoll(); }, 700); };
const updInstall = async () => { try { UPD.d = await api('/api/mvk-update/install', {}); } catch { UPD.d = {...UPD.d, error: 'download'}; } updFoot(); bump(); updPoll(); };
// the button next to “Versión modificada no oficial” in the footer
function updFoot() {
  const b = document.getElementById('upd'), d = UPD.d; if (!b) return;
  const dl = d?.phase === 'downloading' || d?.phase === 'launching';
  b.className = 'upd-btn' + (d?.newer ? ' new' : '');
  b.disabled = !!(UPD.busy || dl);
  b.textContent = dl ? L('Actualizando…', 'Updating…') : d?.newer ? L(`Actualizar a ${d.latest}`, `Update to ${d.latest}`) : L(`${d?.current ? 'v' + d.current + ' · ' : ''}Buscar actualizaciones`, `${d?.current ? 'v' + d.current + ' · ' : ''}Check for updates`);
}
document.getElementById('upd')?.addEventListener('click', () => { if (UPD.d?.newer && UPD.d.installable) updInstall(); else if (UPD.d?.newer) window.open(UPD.d.page, '_blank'); else updRun(true).then(() => { if (UPD.d && !UPD.d.newer && !UPD.d.error) toast(L('Estás al día.', 'You are up to date.')); }); });
document.addEventListener('click', e => { if (e.target.closest?.('[data-lang]')) setTimeout(updFoot, 0); });
updFoot();
setTimeout(() => updRun(false, true), 4000);
function updBox() {
  const d = UPD.d;
  let body;
  if (!d) body = `<p class="note">${L('Comprobando…', 'Checking…')}</p>`;
  else {
    const cur = `<div class="kv"><span>${L('Versión instalada', 'Installed version')}</span><b class="t mono">${esc(d.current || '')}</b></div>`;
    const lat = d.latest ? `<div class="kv"><span>${L('Versión publicada en GitHub', 'Version published on GitHub')}</span><b class="${d.newer ? 'c' : 't'} mono">${esc(d.latest)}</b></div>` : '';
    const dl = d.phase === 'downloading' || d.phase === 'launching';
    const pct = d.total ? Math.min(100, Math.round(100 * d.done / d.total)) : 0;
    const msg = dl ? `<p class="note">${d.phase === 'launching' ? L('Abriendo el instalador… MVK se cerrará y volverá a abrirse solo.', 'Opening the installer… MVK closes and starts again by itself.') : L(`Descargando la actualización… ${pct}%`, `Downloading the update… ${pct}%`)}</p>`
      : d.error === 'download' ? `<p class="note">${L('La descarga ha fallado o llegó dañada. Inténtalo de nuevo.', 'The download failed or arrived damaged. Try again.')}</p>`
      : d.error === 'network' ? `<p class="note">${L('No se pudo consultar GitHub. Comprueba tu conexión.', 'Could not reach GitHub. Check your connection.')}</p>`
      : d.error === 'none' ? `<p class="note">${L('Todavía no hay ninguna versión publicada.', 'No version has been published yet.')}</p>`
      : d.newer ? `<p class="note">${d.installable ? L('Hay una versión nueva. Al actualizar, MVK descarga el instalador, se cierra, se actualiza y se abre otra vez. Tus datos se conservan.', 'A new version is out. Updating downloads the installer, closes MVK, updates it and opens it again. Your data is kept.') : L('Hay una versión nueva, pero no trae instalador: descárgala desde GitHub.', 'A new version is out but has no installer: get it from GitHub.')}</p>`
      : `<p class="note">${L('Estás al día.', 'You are up to date.')}</p>`;
    body = `${cur}${lat}${msg}<div class="row-acts">${d.newer && d.installable ? `<button class="btn pri" data-a="upd-install" ${dl ? 'disabled' : ''}>${L('Actualizar', 'Update')}</button>` : ''}<button class="btn" data-a="upd-check" ${UPD.busy || dl ? 'disabled' : ''}>${L('Buscar actualizaciones', 'Check for updates')}</button>${d.newer && !d.installable ? `<a class="btn" href="${esc(d.page)}" target="_blank" rel="noopener">GitHub</a>` : ''}</div>`;
  }
  return `<div class="card"><h2 class="hd">${L('Actualizar', 'Update')}</h2>${body}</div>`;
}
const config = {
  live: st => JSON.stringify([st.console, st.garlic, S.consoles]),
  view() {
    const st = S.st, g = st.garlic || {}, c = st.console;
    const hosts = [...new Set([c?.host, ...S.consoles.map(x => x.host)].filter(Boolean))];
    return `<h1 class="big">${L('Configuración', 'Settings')}</h1>
      <div class="card cfg-lang"><div class="eyebrow">${L('INTERFAZ', 'INTERFACE')}</div><div class="cfg-row"><h2 class="hd xxl">${L('Idioma', 'Language')}</h2><p class="lead">${L('El idioma elegido se conserva al volver a abrir el editor.', 'The chosen language is kept the next time you open the editor.')}</p>
        <div class="pills"><button class="pl" data-lang="es" aria-pressed="${S.lang === 'es'}">Español</button><button class="pl" data-lang="en" aria-pressed="${S.lang === 'en'}">English</button></div></div></div>
      <div class="card"><h2 class="hd">${L('Consola y sesión', 'Console and session')}</h2><div class="cfg-split">
        <div><label class="fld"><span>${L('DIRECCIÓN IP', 'IP ADDRESS')}</span><input class="in" id="host" list="cfg-hosts" value="${esc(c?.host || '')}" placeholder="192.168.1.20"><datalist id="cfg-hosts">${hosts.map(h => `<option value="${esc(h)}">`).join('')}</datalist></label>
          <div class="row-acts"><button class="btn" data-a="discover">${L('Buscar mi PS5', 'Find my PS5')}</button><button class="btn" data-a="use-host">${L('Usar esta dirección', 'Use this address')}</button></div></div>
        <div><div class="kv"><span>${L('Cuenta de transferencia', 'Transfer account')}</span><b class="${g.signedIn ? 't' : 'c'}">${g.signedIn ? L('Sesión iniciada', 'Signed in') + (g.username ? ' · ' + esc(g.username) : '') : L('Sin sesión', 'Signed out')}</b></div>
          <div class="row-acts">${g.signedIn ? (g.stored ? `<button class="btn" data-a="signout">${L('Cerrar sesión', 'Sign out')}</button>` : '') : `<button class="btn" data-a="go-signin">${L('Iniciar sesión', 'Sign in')}</button>`}</div></div></div></div>${updBox()}`;
  },
  bar() { return {status: hasSave(S.st) ? null : L('Sin partida cargada', 'No save loaded'), btns: [{t: L('Ver transferencias', 'View transfers'), a: 'go:xfer'}]}; },
  act: {'go-signin': () => { S.step = 'signin'; window.dispatchEvent(new CustomEvent('mvk-go', {detail: 'xfer'})); },
    'upd-check': () => updRun(true),
    'upd-install': updInstall}
};

// ---- Copias de seguridad
const copias = {
  view() {
    const H = S.ui.hist;
    if (!H) { Promise.all([api('/api/local-history').catch(() => ({sessions: []})), api('/api/offline-backups').catch(() => ({backups: []})), api('/api/local-library').catch(() => ({files: []}))]).then(([h, b, l]) => { S.ui.hist = {h, b, l}; bump(); }); S.ui.hist = {loading: true}; return wait(L('Buscando copias…', 'Looking for copies…')); }
    if (H.loading) return wait(L('Buscando copias…', 'Looking for copies…'));
    const rows = [...(H.h.sessions || []).map((x, i) => ({k: 'h:' + x, t: i === 0 ? L('Última descarga', 'Latest download') : L('Descarga anterior', 'Earlier download'), d: stamp(x), p: 'PS5', sent: (H.h.sent || []).includes(x)})),
      ...(H.h.recoveries || []).map(x => ({k: 'r', t: L('Copia recuperada', 'Recovered copy'), d: new Date(x.created * 1000).toLocaleString(S.lang === 'en' ? 'en-GB' : 'es-ES', {day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'}), p: 'PS5'})),
      ...(H.l.files || []).map(f => ({k: 'f:' + f.id, t: L('Archivo local', 'Local file') + ' · ' + f.name, d: new Date(f.modified * 1000).toLocaleString(S.lang === 'en' ? 'en-GB' : 'es-ES', {day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'}), p: f.platform ? f.platform.toUpperCase() : 'PC'}))];
    const last = rows[0];
    return `<h1 class="big">${L('Copias de seguridad', 'Backups')}</h1>
      <div class="card photo banner" style="${art('texture-night-city-1600.webp')}"><div class="eyebrow c">${L('ÚLTIMA DESCARGA', 'LATEST DOWNLOAD')}</div><div class="banner-row"><span class="banner-n">${esc(last ? last.d.toUpperCase() : '—')}</span>${last && last.k !== 'r' ? `<button class="btn dark" data-a="bk-open" data-k="${esc(last.k)}">${L('Abrir partida', 'Open save')}</button>` : ''}</div></div>
      <div class="bk-list">${rows.map((r, i) => `<div class="card bk-row"><i class="dot ${i === 0 ? '' : 'grey'}"></i><b>${esc(r.t)}</b><span class="mono">${esc(r.d)}</span><span class="bk-p">${esc(r.p)} &nbsp;/&nbsp; ${esc(slotName(slot()) || '')}</span>${r.k !== 'r' ? `<button class="btn sm" data-a="bk-open" data-k="${esc(r.k)}">${L('Abrir', 'Open')}</button>` : ''}</div>`).join('') || `<div class="panel"><p class="lead">${L('Todavía no hay copias en este equipo.', 'No copies on this computer yet.')}</p></div>`}</div>`;
  },
  bar() { return {status: hasSave(S.st) ? null : L('Sin partida cargada', 'No save loaded'), dot: 'srv', btns: [{t: L('Restaurar originales', 'Restore originals'), a: 'restore', dis: !hasSave(S.st) || !slots().some(x => x.modified)}, {t: L('Abrir partida', 'Open save'), a: 'open-prev', pri: 1}]}; },
  act: {
    restore: () => confirmRestore(null, false),
    'open-prev': () => openPrev(),
    'bk-open': async b => { const k = b.dataset.k; try { S.st = k.startsWith('f:') ? await api('/api/local-reopen', {id: k.slice(2)}) : await api('/api/open-history', {session: k.slice(2)}); S.file = null; window.dispatchEvent(new Event('mvk-opened')); } catch (e) { toast(errText(e)); } }
  },
  enter() { S.ui.hist = null; }
};

// ---- Créditos
const creditos = {
  view() {
    return `<div class="card photo credit-hero" style="${art('texture-sunset-palms-1600.webp')}"><img src="art/mvk-logo.svg" alt="MVK"><h1 class="big">MVK Save Editor</h1><p class="lead">${L('Versión modificada no oficial de Save Garage.', 'Unofficial modified version of Save Garage.')}</p></div>
      <div class="card legal-text"><h2 class="hd">${L('Créditos', 'Credits')}</h2><h3>Save Garage · Copyright (C) 2026 NotHGM</h3>
        <p>Based on Save Garage by NotHGM (<a href="https://github.com/NotHGM/save-garage" target="_blank" rel="noopener">https://github.com/NotHGM/save-garage</a>)</p>
        <p><b>ByBogdy</b> · ${L('VIctory by Bogdy, el port de GTA VI para PC: sus guardados se abren con PC Save.', 'VIctory by Bogdy, the GTA VI PC port: its saves open with PC Save.')}</p>
        <p class="note">GNU GPL v3 ·${L('términos adicionales del NOTICE.', 'additional terms in NOTICE.')}</p><hr>
        <p class="note">${L('Imágenes de GTA VI © Rockstar Games / Take-Two Interactive.', 'GTA VI images © Rockstar Games / Take-Two Interactive.')}</p></div>`;
  },
  bar() { return {status: L('Avisos del proyecto', 'Project notices'), dot: 'srv', btns: [{t: L('Ver NOTICE', 'View NOTICE'), a: 'notice'}]}; },
  act: {
    notice: () => modal(`<div class="eyebrow v">NOTICE</div><h3>${L('Avisos y licencias', 'Notices and licences')}</h3><div class="legal-scroll">
      <p>${L('MVK Save Editor es una versión modificada de Save Garage, no la oficial. NotHGM no la crea, comprueba ni respalda.', 'MVK Save Editor is a modified version of Save Garage, not the official one. NotHGM does not make, check or support it.')}</p>
      <p>${L('Save Garage, Copyright (C) 2026 NotHGM. Software libre bajo la GNU General Public License versión 3, sin garantía, con los términos adicionales del archivo NOTICE.', 'Save Garage, Copyright (C) 2026 NotHGM. Free software under the GNU General Public License version 3, with no warranty, with the additional terms in the NOTICE file.')}</p>
      <p>${L('Incluye trabajo de CoreyLyu76 (gta6-save-editor), earthonion (GarlicTransfer), EizoVoid, spk-c y Noamb15, cada uno bajo su propia licencia. Véase CREDITS.md.', 'Includes work by CoreyLyu76 (gta6-save-editor), earthonion (GarlicTransfer), EizoVoid, spk-c and Noamb15, each under their own licence. See CREDITS.md.')}</p>
      <p>${L('Las imágenes y el contenido de GTA VI son © Rockstar Games / Take-Two Interactive y no están cubiertos por la GPL. Herramienta de aficionados, no creada, aprobada ni respaldada por Rockstar Games ni Take-Two Interactive.', 'GTA VI images and content are © Rockstar Games / Take-Two Interactive and are not covered by the GPL. A fan-made tool, not made, approved or endorsed by Rockstar Games or Take-Two Interactive.')}</p>
      <p>${L('Fuentes Onest y Archivo (SIL OFL 1.1), iconos Lucide (ISC), three.js y meshoptimizer (MIT). Los modelos 3D no se incluyen: se cargan desde servicios externos al abrir una vista.', 'Onest and Archivo fonts (SIL OFL 1.1), Lucide icons (ISC), three.js and meshoptimizer (MIT). 3D models are not included; they load from external services when you open a view.')}</p>
      <p><a href="art/CREDITS.md" target="_blank" rel="noopener">art/CREDITS.md</a></p></div><div class="dlg-acts"><button class="btn pri" data-m="close">${L('Cerrar', 'Close')}</button></div>`, null, 'dlg-wide')
  }
};

// ---- Datos del guardado (savebrowse): sections, then fields; numbers and switches editable where the engine allows
const datos = {
  needSave: true,
  view() {
    const D = data('savedata'); if (D === undefined) return wait(); if (D.failed) return failed(D);
    const u = S.ui.sd ||= {sec: null, path: [], items: null};
    const secs = D.sections || [];
    if (!secs.some(x => x.hash === u.sec)) u.sec = secs[0]?.hash;
    const s = secs.find(x => x.hash === u.sec);
    const left = `<div class="card sd-left"><div class="eyebrow v">${L('SECCIONES', 'SECTIONS')}</div><div class="sd-list">${secs.map(x => `<button class="sd-item ${x.hash === u.sec ? 'on' : ''}" data-a="sd-sec" data-h="${x.hash}"><b>${esc(x.name || x.hash)}</b><span class="mono">${nf(x.bytes)} B</span></button>`).join('')}</div></div>`;
    let right;
    if (!u.open) {
      right = `<div class="card sd-right">${s?.readOnly ? pill(L('SOLO LECTURA', 'READ ONLY')) : s?.risky ? pill(L('ARRIESGADO', 'RISKY'), 'warn') : pill(L('EDITABLE', 'EDITABLE'), 'pinkp')}<div class="sd-hash">0x${esc(s?.hash || '')}</div>
        <div class="eyebrow v">${esc((s?.name || '').toUpperCase())}</div><div class="kv"><span>${L('Tamaño', 'Size')}</span><b>${nf(s?.bytes || 0)} bytes</b></div>${s?.readOnly ? `<p class="note">${esc(typeof s.readOnly === 'string' ? s.readOnly : '')}</p>` : ''}
        <div class="row-acts"><button class="btn" data-a="sd-open">${L('Abrir sección', 'Open section')}</button></div></div>`;
    } else {
      const I = u.items;
      const crumbs = [`<button class="lnk" data-a="sd-up" data-n="0">${esc(s?.name || '')}</button>`, ...u.path.map((p, i) => `<button class="lnk" data-a="sd-up" data-n="${i + 1}">${esc(String(p))}</button>`)].join(' / ');
      right = `<div class="card sd-right"><div class="sd-crumbs">${crumbs}</div>${!I ? wait() : I.failed ? `<p class="note">${esc(errText(I.failed))}</p>` : `<div class="sd-fields">${I.items.map(x => sdRow(s, u.path, x, I.readOnly)).join('')}</div>
        ${I.total > I.offset + I.items.length ? `<button class="btn sm" data-a="sd-more">${L('Más', 'More')} (${nf(I.total - I.offset - I.items.length)})</button>` : ''}`}
        <div class="row-acts"><button class="btn sm" data-a="sd-close">${L('Cerrar sección', 'Close section')}</button></div></div>`;
    }
    return `<h1 class="big">${L('Datos del guardado', 'Save data')}</h1><p class="lead">${L('Secciones y campos del archivo abierto.', 'The open file’s sections and fields.')}</p><div class="sd-grid">${left}${right}</div>`;
  },
  bar() { const n = (draft().raw || []).length; return {status: n ? L(`${n} campo(s) editado(s) · edición avanzada`, `${n} field(s) edited · advanced editing`) : L('Edición avanzada · los campos protegidos son de solo lectura.', 'Advanced editing · protected fields are read-only.'), dot: n ? 'pend' : 'srv', btns: [{t: L('Guardar cambios', 'Save changes'), a: 'save', pri: !!n, dis: !n && !slot()?.modified}]}; },
  act: {
    'sd-sec': b => { const u = S.ui.sd; u.sec = b.dataset.h; u.open = false; u.path = []; u.items = null; bump(); },
    'sd-open': () => { const u = S.ui.sd; u.open = true; u.path = []; loadItems(); },
    'sd-close': () => { S.ui.sd.open = false; bump(); },
    'sd-up': b => { const u = S.ui.sd; u.path = u.path.slice(0, +b.dataset.n); loadItems(); },
    'sd-into': b => { const u = S.ui.sd; u.path = [...u.path, JSON.parse(b.dataset.key)]; loadItems(); },
    'sd-more': () => loadItems(true)
  },
  input(el) {
    if (el.dataset.in !== 'sd') return;
    const u = S.ui.sd, x = u.items?.items?.find(i => JSON.stringify(i.key) === el.dataset.key); if (!x) return;
    const s = (data('savedata').sections || []).find(z => z.hash === u.sec);
    const v = x.kind === 'bool' ? el.checked : Number(el.value);
    if (x.kind !== 'bool' && !Number.isFinite(v)) return;
    setValue('raw', kRaw, {section: u.sec, path: [...u.path, x.key], value: x.raw, newValue: x.kind === 'bool' ? v : (x.min != null ? Math.max(x.min, v) : v), label: `${s?.name || u.sec} · ${[...u.path, x.label ?? x.key].join(' / ')}`});
  }
};
function sdRow(s, path, x, ro) {
  const k = esc(JSON.stringify(x.key)), cur = editOf('raw', kRaw, kRaw({section: s.hash, path: [...path, x.key]}))?.newValue ?? x.raw;
  if (x.kind === 'object' || x.kind === 'array') return `<button class="sd-f nav" data-a="sd-into" data-key="${k}"><b>${esc(x.label ?? x.key)}</b><span class="mono">${x.kind === 'array' ? '[' + nf(x.count || 0) + ']' : '{' + nf(x.count || 0) + '}'}</span><span>›</span></button>`;
  const lock = ro || x.readOnly || s.readOnly;
  const ctl = lock ? `<span class="mono">${esc(String(x.raw))}</span>` : x.kind === 'bool' ? `<span class="switch"><input type="checkbox" data-in="sd" data-key="${k}" ${cur ? 'checked' : ''}><span></span></span>`
    : (x.kind === 'int' || x.kind === 'float' || typeof x.raw === 'number') ? `<input class="in sm" type="number" step="${x.kind === 'float' ? 'any' : 1}" ${x.min != null ? `min="${x.min}"` : ''} ${x.max != null ? `max="${x.max}"` : ''} value="${esc(cur)}" data-in="sd" data-key="${k}">` : `<span class="mono">${esc(String(x.raw))}</span>`;
  return `<div class="sd-f"><b>${esc(x.label ?? x.key)}</b>${x.means ? `<small>${esc(x.means)}</small>` : ''}${ctl}</div>`;
}
async function loadItems(more) {
  const u = S.ui.sd, f = slot()?.file; if (!f) return;
  const off = more && u.items ? u.items.offset + u.items.items.length : 0;
  if (!more) u.items = null; bump();
  try {
    const r = await api(`/api/savedata?file=${encodeURIComponent(f)}&section=${u.sec}&path=${encodeURIComponent(JSON.stringify(u.path))}&offset=${off}`);
    u.items = more && u.items ? {...r, offset: u.items.offset, items: [...u.items.items, ...r.items]} : r;
  } catch (e) { u.items = {failed: e.code || 'request_failed'}; }
  bump();
}

export const screens = {datos, xfer, config, copias, creditos};
export {setLang, openFile};
