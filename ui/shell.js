// MVK Save Editor V3 shell: top bar, six-area sidebar, section tabs, action bar, and the native screens (home, PS5 transfers,
// settings, credits). The editing panels are the classic workspace (legacy.html) hosted in a frame and driven from here.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const LANG_KEY = 'save-garage-language';
  let lang = (() => { try { return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : (localStorage.getItem(LANG_KEY) ? (localStorage.getItem(LANG_KEY) === 'es' ? 'es' : 'en') : 'es'); } catch { return 'es'; } })();

  // ---- texts: [es, en]
  const X = {
    area_partida: ['Partida', 'Game'], area_personaje: ['Personaje', 'Character'], area_vehiculos: ['Vehículos', 'Vehicles'], area_equipo: ['Equipo', 'Gear'], area_mundo: ['Mundo', 'World'], area_sistema: ['Sistema', 'System'],
    t_inicio: ['Inicio', 'Home'], t_resumen: ['Resumen', 'Summary'], t_dinero: ['Dinero', 'Money'], t_personajes: ['Personajes', 'Characters'], t_vestuario: ['Vestuario', 'Wardrobe'],
    t_garaje: ['Garaje', 'Garage'], t_taller: ['Taller 3D', '3D shop'], t_especiales: ['Vehículos especiales', 'Special vehicles'],
    t_armas: ['Armas y accesorios', 'Weapons and attachments'], t_municion: ['Munición', 'Ammo'], t_inventario: ['Inventario', 'Inventory'],
    t_coleccionables: ['Coleccionables', 'Collectibles'], t_progreso: ['Progreso y misiones', 'Progress and missions'], t_mundo: ['Mundo y teletransporte', 'World and teleport'], t_estadisticas: ['Estadísticas', 'Stats'],
    t_datos: ['Datos del guardado', 'Save data'], t_xfer: ['Transferencias PS5', 'PS5 transfers'], t_config: ['Configuración', 'Settings'], t_copias: ['Copias de seguridad', 'Backups'], t_creditos: ['Créditos', 'Credits'],
    no_save: ['Sin partida', 'No save'], mod: ['Versión modificada no oficial', 'Unofficial modified version'],
    no_save_loaded: ['Sin partida cargada', 'No save loaded'], connect_ps5: ['Conectar PS5', 'Connect PS5'], open_save: ['Abrir partida', 'Open save'],
    hero_kicker: ['GTA VI / MODO HISTORIA', 'GTA VI / STORY MODE'], hero_p: ['Abre una partida en este equipo o tráela desde la consola.', 'Open a save on this computer or bring it from the console.'],
    local_k: ['ARCHIVO LOCAL', 'LOCAL FILE'], local_t: ['Abrir carpeta', 'Open folder'], local_s: ['Guardados descifrados compatibles', 'Compatible decrypted saves'],
    prev_k: ['EN ESTE EQUIPO', 'ON THIS COMPUTER'], prev_t: ['Descargas anteriores', 'Previous downloads'], prev_s: ['Selecciona una copia local para continuar.', 'Pick a local copy to continue.'],
    xfer_title: ['Transferencias PS5', 'PS5 transfers'], paired: ['CONSOLA EMPAREJADA', 'PAIRED CONSOLE'], not_paired: ['SIN EMPAREJAR', 'NOT PAIRED'], no_console: ['SIN CONSOLA', 'NO CONSOLE'],
    dl_t: ['Descargar partida', 'Download save'], dl_p: ['Guarda en GTA VI y vuelve al menú de inicio de PS5.', 'Save in GTA VI and go back to the PS5 home screen.'],
    up_t: ['Enviar a PS5', 'Send to PS5'], up_p: ['Guarda los cambios antes de devolver la partida a la consola.', 'Save your changes before sending the save back to the console.'],
    console_ready: ['CONSOLA LISTA', 'CONSOLE READY'], changes_saved: ['CAMBIOS GUARDADOS', 'CHANGES SAVED'], no_changes: ['SIN CAMBIOS', 'NO CHANGES'], not_downloaded: ['SIN DESCARGAR', 'NOT DOWNLOADED'],
    change_console: ['Cambiar consola', 'Change console'], session_ready: ['Sesión iniciada · consola lista', 'Signed in · console ready'], session_out: ['Sin sesión o sin consola', 'Not signed in or no console'],
    gate_h: ['Primero necesitas una partida', 'You need a save first'], gate_p: ['Descarga una partida de tu PS5 o abre un archivo local para editarla aquí.', 'Download a save from your PS5 or open a local file to edit it here.'],
    cfg_lang: ['Idioma', 'Language'], cfg_lang_s: ['El idioma elegido se conserva al volver a abrir el editor.', 'The chosen language is kept the next time you open the editor.'],
    cfg_conn: ['Consola y sesión', 'Console and session'], cfg_console: ['Consola', 'Console'], cfg_garlic: ['Sesión de GarlicSaves', 'GarlicSaves session'], sign_in: ['Iniciar sesión', 'Sign in'], sign_out: ['Cerrar sesión', 'Sign out'], signed_in: ['Sesión iniciada', 'Signed in'], signed_out: ['Sin sesión', 'Signed out'],
    bk_h: ['Copias de seguridad', 'Backups'], bk_p: ['Las copias de seguridad y la restauración de originales están en el paso de envío del editor.', 'Backups and restoring originals are in the editor’s send-back step.'], bk_open: ['Abrir copias', 'Open backups'],
    cr_h: ['MVK Save Editor', 'MVK Save Editor'], cr_p: ['Versión modificada no oficial de Save Garage.', 'Unofficial modified version of Save Garage.'], cr_title: ['Créditos', 'Credits'], cr_full: ['Ver créditos completos', 'View full credits'],
    cr_1: ['Save Garage, Copyright (C) 2026 NotHGM. Software libre bajo la GNU General Public License versión 3, sin garantía, con los términos adicionales del archivo NOTICE.', 'Save Garage, Copyright (C) 2026 NotHGM. Free software under the GNU General Public License version 3, with no warranty, with the additional terms in the NOTICE file.'],
    cr_2: ['Incluye trabajo de CoreyLyu76 (gta6-save-editor), earthonion (GarlicTransfer), EizoVoid, spk-c y Noamb15, cada uno bajo su propia licencia. Véase CREDITS.md.', 'Includes work by CoreyLyu76 (gta6-save-editor), earthonion (GarlicTransfer), EizoVoid, spk-c and Noamb15, each under their own licence. See CREDITS.md.'],
    cr_3: ['Las imágenes y el contenido de GTA VI son © Rockstar Games / Take-Two Interactive y no están cubiertos por la GPL. Herramienta de aficionados, no creada, aprobada ni respaldada por Rockstar Games ni Take-Two Interactive.', 'GTA VI images and content are © Rockstar Games / Take-Two Interactive and are not covered by the GPL. A fan-made tool, not made, approved or endorsed by Rockstar Games or Take-Two Interactive.'],
    cr_4: ['Fuentes Onest y Archivo (SIL OFL 1.1), iconos Lucide (ISC), three.js y meshoptimizer (MIT). Los modelos 3D no se incluyen: se cargan desde servicios externos al abrir una vista.', 'Onest and Archivo fonts (SIL OFL 1.1), Lucide icons (ISC), three.js and meshoptimizer (MIT). 3D models are not included; they load from external services when you open a view.'],
    cr_mod: ['MVK Save Editor es una versión modificada de Save Garage, no la oficial. NotHGM no la crea, comprueba ni respalda.', 'MVK Save Editor is a modified version of Save Garage, not the official one. NotHGM does not make, check or support it.'],
    search: ['Buscar', 'Search'], pal_ph: ['Ir a una pantalla o ejecutar una orden', 'Go to a screen or run a command'], go_to: ['Ir a', 'Go to'], quit: ['Salir de MVK Save Editor', 'Quit MVK Save Editor'],
    cancel: ['Cancelar', 'Cancel'], searching: ['Buscando tu PS5', 'Looking for your PS5'], searching_s: ['Deja la consola encendida en la misma red.', 'Keep the console on, on the same network.'],
    conn_h: ['Elige la PS5 con tus partidas de GTA VI. Debe estar en la misma red que este equipo.', 'Pick the PS5 that holds your GTA VI saves. It must be on the same network as this computer.'],
    console: ['Consola', 'Console'], find_net: ['Buscar en la red', 'Find on network'], none_sel: ['Ninguna consola seleccionada.', 'No console selected.'], use: ['Usar', 'Use'], search_net: ['Buscar en la red', 'Search network'], searching_dots: ['Buscando…', 'Searching…'],
    or_addr: ['o escribe la dirección de la PS5', 'or type the PS5’s address'], use_addr: ['Usar dirección', 'Use address'], tools_note: ['Xbox, otras plataformas y archivos locales están en Abrir partida.', 'Xbox, other platforms and local files are under Open save.'],
    s_paired: ['Emparejada', 'Paired'], s_unpaired: ['Sin emparejar', 'Not paired'], cont: ['Continuar', 'Continue'],
    signin_lead: ['MVK descifra y cifra las partidas con GarlicSaves, que pide iniciar sesión con tu cuenta. Se hace una vez en este equipo.', 'MVK decrypts and encrypts saves through GarlicSaves, which asks each app to sign in with your own account. You do this once on this computer.'],
    signin_1: ['Inicia el proceso. MVK pide un código a GarlicSaves.', 'Start the sign-in. MVK asks GarlicSaves for a code.'], signin_2: ['Abre GarlicSaves, inicia sesión e introduce el código.', 'Open GarlicSaves, sign in and enter the code.'], signin_3: ['Vuelve aquí. MVK continúa cuando lo apruebes.', 'Come back. MVK carries on once you approve it.'],
    signin_btn: ['Iniciar sesión en GarlicSaves', 'Sign in to GarlicSaves'], enter_code: ['Introduce este código en GarlicSaves', 'Enter this code on GarlicSaves'], open_garlic: ['Abrir GarlicSaves', 'Open GarlicSaves'],
    wait_approve: ['Esperando tu aprobación', 'Waiting for you to approve the sign-in'], ask_code: ['Pidiendo un código a GarlicSaves…', 'Asking GarlicSaves for a code…'], again: ['Iniciar sesión de nuevo', 'Sign in again'],
    pair_lead: ['El emparejamiento permite que este equipo hable con la consola por Data Transfer. Se hace una vez por versión del sistema.', 'Pairing lets this computer talk to the console over Data Transfer. It is done once per system software version.'],
    pair_1: ['Inicia el emparejamiento abajo.', 'Start pairing below.'], pair_2: ['En la PS5 abre Data Transfer: Ajustes, Sistema, Software del sistema, Data Transfer.', 'On the PS5, open Data Transfer: Settings, System, System Software, Data Transfer.'], pair_3: ['Elige “Save Garage Pairing”. La PS5 dirá que no puede transferir datos; es lo esperado.', 'Pick “Save Garage Pairing”. The PS5 then says it can’t transfer data; that is expected.'],
    start_pair: ['Iniciar emparejamiento', 'Start pairing'], forget_pair: ['Olvidar emparejamiento', 'Forget pairing'],
    dl_lead: ['Copia tus partidas de GTA VI desde la PS5 y las descifra aquí. Las partidas de la PS5 no se modifican.', 'Copies your GTA VI saves from the PS5 and decrypts them here. Your PS5 saves are not changed.'],
    dl_again: ['Descargar de nuevo', 'Download again'], open_editor: ['Abrir editor', 'Open editor'], downloaded: ['Partidas descargadas', 'Downloaded saves'],
    working: ['Trabajando', 'Working'], dont_power: ['No pulses el botón de encendido de la PS5 mientras esto se ejecuta.', 'Don’t press the PS5’s power button while this runs.'],
    save_changes: ['Guardar cambios', 'Save changes'], offline: ['Servicio local desconectado', 'Local service offline'],
    quit_q: ['¿Salir de MVK Save Editor? Se pierden los cambios sin guardar.', 'Quit MVK Save Editor? Edits you haven’t saved here are lost.'], closed: ['MVK Save Editor se ha cerrado. Puedes cerrar esta pestaña.', 'MVK Save Editor has closed. You can close this tab.']
  };
  const tr = k => (X[k] || [k, k])[lang === 'en' ? 1 : 0];
  const STAGE = {
    pair_waiting_console: ['Esperando a la PS5', 'Waiting for the PS5'], pair_reading: ['Leyendo la solicitud', 'Reading the pairing request'], paired: ['Emparejada', 'Paired'], connecting: ['Conectando con tu PS5', 'Connecting to your PS5'],
    key_retry: ['El servicio de claves va lento, reintentando', 'The key service was slow, trying again'], need_power: ['Pulsa el botón de encendido de la PS5', 'Press the PS5 power button'], reading_list: ['Leyendo la lista de partidas', 'Reading the save list'],
    key_rate_wait: ['GarlicSaves limita las solicitudes un momento', 'GarlicSaves is limiting requests for a moment'], choose_account: ['Elige la cuenta de PS5', 'Choose the PS5 account'], downloading: ['Descargando tu partida', 'Downloading your save'],
    decrypting: ['Descifrando tu partida', 'Decrypting your save'], ready: ['Tu partida está lista para editar', 'Your save is ready to edit'], patching: ['Aplicando tus cambios', 'Applying your edits'], encrypting: ['Cifrando la partida editada', 'Encrypting the edited save'],
    ready_to_upload: ['Cambios guardados y listos para enviar', 'Edits saved and ready to send'], preparing: ['Preparando la transferencia', 'Preparing the transfer'], transferring: ['Enviando tu partida', 'Sending your save'],
    uploaded: ['Tu partida está de vuelta en la PS5', 'Your save is back on the PS5'], starting: ['Iniciando', 'Starting'], console_connected: ['PS5 conectada. Mantén esta página abierta.', 'PS5 connected. Keep this page open.']};
  const ERR = {
    garlic_unreachable: ['No se puede contactar con GarlicSaves. Revisa tu conexión.', 'GarlicSaves can’t be reached. Check your internet connection and try again.'],
    cancelled: ['Cancelaste esta tarea.', 'You cancelled this task.'], not_paired: ['Esta PS5 aún no está emparejada.', 'This PS5 isn’t paired yet. Pair it first.'],
    power_timeout: ['Se agotó la espera del botón de encendido. Vuelve al inicio de la PS5 e inténtalo de nuevo.', 'The power-button wait timed out. Go back to the PS5 home screen and try again.'],
    key_timeout: ['El servicio de claves no respondió a tiempo. Espera un minuto.', 'GarlicSaves’ key service didn’t answer in time. Wait a minute and try again.'],
    key_rate_limited: ['GarlicSaves limita las solicitudes. Espera un minuto.', 'GarlicSaves is limiting requests. Wait a minute and try again.'], garlic_rate_limited: ['GarlicSaves limita las solicitudes. Espera un minuto.', 'GarlicSaves is limiting requests. Wait a minute and try again.'],
    key_disabled: ['GarlicSaves rechazó tu sesión. Inicia sesión de nuevo.', 'GarlicSaves refused your sign-in. Sign in again, then retry.'], garlic_key_disabled: ['GarlicSaves rechazó tu sesión. Inicia sesión de nuevo.', 'GarlicSaves refused your sign-in. Sign in again, then retry.'],
    garlic_unavailable: ['Los servidores de GarlicSaves no están disponibles. Espera unos minutos.', 'GarlicSaves’ servers are down or overloaded. Wait a few minutes and try again.'],
    not_signed_in: ['Inicia sesión en GarlicSaves primero.', 'Sign in to GarlicSaves first.'], console_timeout: ['La PS5 no respondió. Ve a su pantalla de inicio, cierra otras herramientas de Data Transfer y reintenta.', 'The PS5 didn’t answer. Go to its home screen, close other Data Transfer tools and try again.'],
    console_rejected: ['La PS5 rechazó la solicitud. Usa la cuenta emparejada o empareja de nuevo.', 'The PS5 refused the request. Sign in with the account you paired with, or pair again.'],
    no_gta_save: ['No hay partida de GTA VI en la PS5. Guarda una vez en el juego.', 'No GTA VI save was found on the PS5. Save once in the game, then try again.'], no_story_slot: ['No hay partida de historia. Guarda una vez en el modo historia.', 'No story save was found. Save once in story mode, then try again.'],
    decrypt_bad: ['No se pudo leer ninguna partida de esta descarga. Tus partidas de la PS5 están bien. Espera unos minutos.', 'None of the saves in this download could be read. Your PS5 saves are fine. Wait a few minutes and download again.'],
    decrypt_failed: ['GarlicSaves no pudo descifrar las partidas. Espera unos minutos.', 'GarlicSaves couldn’t decrypt the saves. Your PS5 saves are fine. Wait a few minutes and download again.'],
    pair_failed: ['El emparejamiento falló o caducó. Empieza de nuevo.', 'Pairing failed or timed out. Start again.'], busy: ['Otra tarea está en curso.', 'Another task is running. Wait for it to finish.'],
    request_failed: ['La solicitud falló.', 'The request failed.'], internal: ['Algo falló en el servicio local.', 'Something went wrong in the local service.']};
  const stage = s => STAGE[s] ? STAGE[s][lang === 'en' ? 1 : 0] : (s || tr('working'));
  const errText = c => ERR[c] ? ERR[c][lang === 'en' ? 1 : 0] : ('Error: ' + c);

  const IC = {
    partida: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    personaje: 'M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM5 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2',
    vehiculos: 'M3 16h18M5 16l1-5a3 3 0 0 1 3-2h6a3 3 0 0 1 3 2l1 5M7 16v2M17 16v2',
    equipo: 'M3 4h18v4H3zM5 8v11h14V8M10 12h4',
    mundo: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
    sistema: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4'
  };
  // area -> tabs. kind: home | tab (classic panel, with its tab id) | xfer | cfg | bk | credits
  const AREAS = [
    ['partida', [['inicio', 'home'], ['resumen', 'tab', 'overview']]],
    ['personaje', [['dinero', 'tab', 'money'], ['personajes', 'tab', 'world'], ['vestuario', 'tab', 'wardrobe']]],
    ['vehiculos', [['garaje', 'tab', 'garage'], ['taller', 'tab', 'garage'], ['especiales', 'tab', 'garage']]],
    ['equipo', [['armas', 'tab', 'wardrobe'], ['municion', 'tab', 'ammo'], ['inventario', 'tab', 'consumables']]],
    ['mundo', [['coleccionables', 'tab', 'completion'], ['progreso', 'tab', 'completion'], ['mundo', 'tab', 'teleport'], ['estadisticas', 'tab', 'stats']]],
    ['sistema', [['datos', 'tab', 'data'], ['xfer', 'xfer'], ['config', 'cfg'], ['copias', 'bk'], ['creditos', 'credits']]]
  ];
  const S = {st: null, area: 'partida', tab: 'inicio', consoles: [], searching: false, err: null, key: '', off: 0, step: null, drove: '', bar: ''};
  const findTab = id => { for (const [a, ts] of AREAS) { const t = ts.find(x => x[0] === id); if (t) return {area: a, id, kind: t[1], pane: t[2]}; } return null; };
  const cur = () => findTab(S.tab);

  async function api(path, body) {
    const post = body !== undefined;
    const r = await fetch(path, post ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body), signal: AbortSignal.timeout(90000)} : {cache: 'no-store', signal: AbortSignal.timeout(30000)});
    let d = null; try { d = await r.json(); } catch { /* empty */ }
    if (!r.ok) { const e = new Error((d && d.error) || 'request_failed'); e.code = e.message; e.detail = d && d.detail; throw e; }
    return d;
  }
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3500); };
  async function act(path, body, after) {
    S.err = null;
    try { const out = await api(path, body ?? {}); if (after) after(out); } catch (e) { S.err = {code: e.code, detail: e.detail}; }
    S.key = ''; render();
  }

  // ---- flow rules (same as the classic page)
  const running = st => st?.job?.status === 'running';
  const mustSignIn = st => !!(!st?.localEdit && st?.garlic && !st.garlic.signedIn);
  const hasSave = st => !!(st && (st.hasSession || st.localEdit));
  function flow(st) {
    const job = st.job || {};
    if (job.status === 'running' && job.kind === 'pair') return 'pair';
    if (job.status === 'running' && job.kind === 'download') return 'download';
    if (!st.console) return 'connect';
    if (mustSignIn(st)) return 'signin';
    if (!st.paired) return 'pair';
    return 'ready';
  }

  // ---- chrome
  function renderChrome(st) {
    const c = cur();
    document.documentElement.lang = lang;
    const navH = AREAS.map(([id]) => `<button class="nav-item" type="button" data-area="${id}" ${id === c.area ? 'aria-current="true"' : ''}><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[id]}"/></svg><span>${tr('area_' + id)}</span></button>`).join('') + `<div class="nav-ver">MVK / V${esc((st.version || '3').split('.')[0])}</div>`;
    const tabs = AREAS.find(a => a[0] === c.area)[1];
    const tabH = tabs.map(([id]) => `<button class="tab" type="button" data-tab="${id}" ${id === S.tab ? 'aria-current="true"' : ''}>${tr('t_' + id)}</button>`).join('');
    const set = (el, h) => { if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } };
    set($('#nav'), navH); set($('#tabs'), tabH);
    $('#app').className = 'app area-' + c.area;
    $('#crumb-a').textContent = tr('area_' + c.area); $('#crumb-b').textContent = tr('t_' + S.tab);
    const sl = (st.slots || [])[0];
    $('#slot-t').textContent = !hasSave(st) ? tr('no_save') : (st.localEdit ? 'PC' : 'PS5') + ' · ' + String(sl?.subtitle || sl?.file || '').replace(/^\(Autosave\)\s*/, '');
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    $('#mod').textContent = tr('mod');
    document.title = 'MVK Save Editor';
    $('#pal-q').placeholder = tr('pal_ph');
  }

  // ---- shared job / error box
  const jobBox = (st, kinds) => {
    const j = st.job || {};
    if (S.err) return `<div class="job err" role="alert"><div class="st-l">${esc(errText(S.err.code))}</div>${S.err.detail ? `<div class="d">${esc(S.err.detail)}</div>` : ''}</div>`;
    if (!kinds.includes(j.kind) || j.status === 'idle') return '';
    const p = j.progress, pct = p && p.total ? Math.round(100 * p.files / p.total) : null;
    const logLines = (j.log || []).slice(-6).map(x => typeof x === 'string' ? x : (x.text || x.msg || JSON.stringify(x))).join('\n');
    if (j.status === 'running') {
      const acct = j.stage === 'choose_account' && j.accounts ? `<div class="row-acts">${j.accounts.map(a => `<button class="btn pri sm" data-act="choose" data-owner="${esc(a.id)}">${esc(a.name)}</button>`).join('')}</div>` : '';
      return `<div class="job" role="status"><div class="st-l">${esc(stage(j.stage))}${pct != null ? ` · ${pct}%` : ''}</div>${j.needPower ? `<div class="d">${tr('dont_power')}</div>` : ''}${j.hint ? `<div class="d">${esc(j.hint)}</div>` : ''}
        <div class="bar ${pct == null ? 'run' : ''}"><i style="${pct != null ? `width:${pct}%` : ''}"></i></div>${acct}<div class="row-acts"><button class="btn lnk sm" data-act="cancel">${tr('cancel')}</button></div></div>`;
    }
    if (j.status === 'error' || j.error) return `<div class="job err" role="alert"><div class="st-l">${esc(errText(j.error))}</div>${j.hint ? `<div class="d">${esc(j.hint)}</div>` : ''}${logLines ? `<div class="log">${esc(logLines)}</div>` : ''}</div>`;
    return `<div class="job"><div class="st-l">${esc(stage(j.stage))}</div></div>`;
  };

  const V = {
    connect(st) {
      const c = st.console, found = S.consoles.filter(x => !c || x.host !== c.host);
      return `<div class="col"><p class="lead">${tr('conn_h')}</p>
      <div class="sec"><h2 class="sec-h">${tr('console')}</h2>${c ? `<div class="rows"><div class="row"><div class="grow"><div class="t">${esc(c.name || 'PS5')}</div><div class="s">${esc(c.host)}${c.firmware ? ' · ' + esc(c.firmware) : ''}</div></div><span class="pill ${st.paired ? '' : 'warn'}">${st.paired ? tr('s_paired') : tr('s_unpaired')}</span></div></div>` : `<div class="rows"><div class="empty">${tr('none_sel')}</div></div>`}</div>
      <div class="sec"><h2 class="sec-h">${tr('find_net')}</h2>
        ${found.length ? `<div class="rows">${found.map(x => `<div class="row"><div class="grow"><div class="t">${esc(x.name || 'PS5')}</div><div class="s">${esc(x.host)}${x.firmware ? ' · ' + esc(x.firmware) : ''}</div></div><button class="btn sm" data-act="pick" data-host="${esc(x.host)}">${tr('use')}</button></div>`).join('')}</div>` : ''}
        <div class="row-acts"><button class="btn ${c ? '' : 'pri'}" data-act="discover" ${S.searching ? 'disabled' : ''}>${S.searching ? tr('searching_dots') : tr('search_net')}</button>
          <input class="in" id="host" placeholder="${esc(tr('or_addr'))}" size="26" inputmode="decimal" aria-label="PS5"><button class="btn" data-act="pick-typed">${tr('use_addr')}</button></div>
        <p class="note">${tr('tools_note')}</p></div>${jobBox(st, [])}</div>`;
    },
    signin(st) {
      const g = st.garlic || {}, s = g.signin || {}, busy = s.status === 'starting' || s.status === 'waiting';
      const link = typeof s.link === 'string' && /^https:\/\//.test(s.link) ? s.link : '';
      const body = g.signedIn && !busy ? `<div class="rows"><div class="row"><div class="grow"><div class="t">${tr('signed_in')}${g.username ? ' · ' + esc(g.username) : ''}</div></div></div></div><div class="row-acts">${g.refused ? `<button class="btn pri" data-act="signin">${tr('again')}</button>` : `<button class="btn pri" data-act="xfer-home">${tr('cont')}</button>`}${g.stored ? `<button class="btn" data-act="signout">${tr('sign_out')}</button>` : ''}</div>`
        : busy ? `${s.status === 'waiting' && s.code ? `<div class="sec-h">${tr('enter_code')}</div><div class="code">${esc(s.code)}</div>${link ? `<div class="row-acts"><a class="btn pri" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${tr('open_garlic')}</a></div>` : ''}` : ''}
          <div class="job" role="status"><div class="st-l">${s.status === 'waiting' ? tr('wait_approve') : tr('ask_code')}</div><div class="bar run"><i></i></div><div class="row-acts"><button class="btn lnk sm" data-act="signin-cancel">${tr('cancel')}</button></div></div>`
        : `<ol class="steps"><li><span>${tr('signin_1')}</span></li><li><span>${tr('signin_2')}</span></li><li><span>${tr('signin_3')}</span></li></ol>${s.status === 'error' ? `<div class="job err" role="alert"><div class="st-l">${esc(s.error || 'Error')}</div></div>` : ''}<div class="row-acts"><button class="btn pri" data-act="signin">${tr('signin_btn')}</button></div>`;
      return `<div class="col"><p class="lead">${tr('signin_lead')}</p>${body}${jobBox(st, [])}</div>`;
    },
    pair(st) {
      return `<div class="col"><p class="lead">${tr('pair_lead')}</p><ol class="steps"><li><span>${tr('pair_1')}</span></li><li><span>${tr('pair_2')}</span></li><li><span>${tr('pair_3')}</span></li></ol>
      <div class="row-acts"><button class="btn pri" data-act="pair" ${running(st) ? 'disabled' : ''}>${tr('start_pair')}</button>${st.paired ? `<button class="btn" data-act="pair-forget" ${running(st) ? 'disabled' : ''}>${tr('forget_pair')}</button>` : ''}</div>${jobBox(st, ['pair'])}</div>`;
    },
    download(st) {
      const slots = st.slots || [];
      return `<div class="col"><p class="lead">${tr('dl_lead')}</p>${jobBox(st, ['download'])}
      ${slots.length ? `<div class="sec"><h2 class="sec-h">${tr('downloaded')} · ${slots.length}</h2><div class="rows">${slots.map(x => `<div class="row"><div class="grow"><div class="t">${esc(String(x.subtitle || x.title || x.file).replace(/^\(Autosave\)\s*/, ''))}</div><div class="s">${esc(x.file)}</div></div></div>`).join('')}</div></div>` : ''}</div>`;
    }
  };

  // ---- native screens
  const art = n => `background-image:url('art/${n}')`;
  function homeView(st) {
    return `<div class="card photo hero" style="${art('hero.webp')}"><div class="eyebrow c">${tr('hero_kicker')}</div><h1>MVK</h1><h2>SAVE EDITOR</h2><p>${tr('hero_p')}</p></div>
      <div class="grid2"><button class="tile" type="button" data-act="open-local"><div class="eyebrow">${tr('local_k')}</div><h3>${tr('local_t')}</h3><p>${tr('local_s')}</p></button>
      <button class="tile" type="button" data-act="open-local"><div class="eyebrow t">${tr('prev_k')}</div><h3>${tr('prev_t')}</h3><p>${tr('prev_s')}</p></button></div>`;
  }
  function xferView(st) {
    const c = st.console, f = S.step || flow(st);
    if (f !== 'ready') return `<h1 class="big">${tr('t_xfer')}</h1>` + (V[f] ? V[f](st) : '');
    const j = st.job || {}, ready = !!c && st.paired;
    return `<h1 class="big" style="margin-bottom:10px">${tr('xfer_title')}</h1>
      <div style="display:flex;align-items:center;gap:36px;margin-bottom:20px"><span class="pill ${st.paired ? '' : 'warn'}">${c ? (st.paired ? tr('paired') : tr('not_paired')) : tr('no_console')}</span>${c ? `<span class="lead" style="margin:0">${esc(c.name || 'PS5')} · ${esc(c.host)}</span>` : ''}</div>
      <div class="xfer"><div class="card photo xcard" style="${art('place-port-gellhorn-1600.webp')}"><div class="dir">PS5 → PC</div><h3>${tr('dl_t')}</h3><p>${tr('dl_p')}</p><div class="tags"><span class="pill ${ready ? '' : 'warn'}">${ready ? tr('console_ready') : tr('no_console')}</span></div></div>
      <div class="card photo xcard" style="${art('extra-vice-city-sign-1600.webp')}"><div class="dir">PC → PS5</div><h3>${tr('up_t')}</h3><p>${tr('up_p')}</p><div class="tags"><span class="pill ${st.readyToUpload ? '' : 'warn'}">${st.readyToUpload ? tr('changes_saved') : (st.hasSession ? tr('no_changes') : tr('not_downloaded'))}</span></div></div></div>${jobBox(st, ['download', 'upload', 'restore', 'pair'])}`;
  }
  function cfgView(st) {
    const g = st.garlic || {}, c = st.console;
    return `<h1 class="big">${tr('t_config')}</h1>
      <div class="panel"><div class="setrow"><div><h3 style="margin:0">${tr('cfg_lang')}</h3><div class="lead" style="margin:4px 0 0;font-size:15px">${tr('cfg_lang_s')}</div></div><div class="seg"><button type="button" data-lang="es" aria-pressed="${lang === 'es'}">Español</button><button type="button" data-lang="en" aria-pressed="${lang === 'en'}">English</button></div></div></div>
      <div class="panel"><div class="eyebrow v">${tr('cfg_conn')}</div>
        <div class="setrow"><span>${tr('cfg_console')}</span><span>${c ? esc((c.name || 'PS5') + ' · ' + c.host) : tr('no_console')}</span><button class="btn sm" data-act="change-console">${tr('change_console')}</button></div>
        <div class="setrow"><span>${tr('cfg_garlic')}</span><span style="color:var(--teal)">${g.signedIn ? tr('signed_in') + (g.username ? ' · ' + esc(g.username) : '') : tr('signed_out')}</span>${g.signedIn ? (g.stored ? `<button class="btn sm" data-act="signout">${tr('sign_out')}</button>` : '<span></span>') : `<button class="btn sm" data-act="go-signin">${tr('sign_in')}</button>`}</div></div>`;
  }
  const bkView = () => `<h1 class="big">${tr('bk_h')}</h1><div class="panel"><p class="lead">${tr('bk_p')}</p><div class="row-acts"><button class="btn pri" data-act="open-send">${tr('bk_open')}</button></div></div>`;
  function creditsView() {
    return `<div class="card photo credit-hero" style="${art('texture-sunset-palms-1600.webp')}"><img src="art/mvk-logo.svg" alt="MVK"><h1 class="big" style="margin:0">${tr('cr_h')}</h1><p class="lead" style="margin:6px 0 0">${tr('cr_p')}</p></div>
      <div class="panel legal-text" style="margin-top:20px"><div class="eyebrow v">${tr('cr_title')}</div><h3>Save Garage</h3>
        <p><b>Based on Save Garage by NotHGM</b> (<a href="https://github.com/NotHGM/save-garage" target="_blank" rel="noopener">https://github.com/NotHGM/save-garage</a>)</p>
        <p>${tr('cr_mod')}</p><p>${tr('cr_1')}</p><p>${tr('cr_2')}</p><p>${tr('cr_3')}</p><p>${tr('cr_4')}</p>
        <div class="row-acts"><button class="btn" data-act="open-credits">${tr('cr_full')}</button></div></div>`;
  }
  function gateView(st) {
    const f = flow(st), inner = f === 'ready' ? V.download(st) : V[f](st);
    return `<h1 class="big" style="font-size:44px">${tr('gate_h')}</h1><p class="lead">${tr('gate_p')}</p>${f === 'ready' ? `<div class="row-acts" style="margin:0 0 20px"><button class="btn pri" data-act="download" ${running(st) ? 'disabled' : ''}>${tr('dl_t')}</button><button class="btn" data-act="open-local">${tr('open_save')}</button></div>` : ''}${inner}`;
  }

  // ---- frames: the classic workspace
  function frame(name) {
    const f = $('#frame-' + name);
    if (!f.dataset.loaded) { f.src = 'legacy.html?embed=1'; f.dataset.loaded = '1'; }
    return f;
  }
  const reloadFrames = () => { for (const n of ['work', 'classic']) { const f = $('#frame-' + n); if (f.dataset.loaded) { delete f.dataset.loaded; f.removeAttribute('src'); } } S.drove = ''; };
  function press(f, sel, tries = 0, then) {
    let el = null;
    try { el = f.contentDocument?.querySelector(sel); } catch { /* not ready */ }
    if (el) { el.click(); if (then) then(); } else if (tries < 40) setTimeout(() => press(f, sel, tries + 1, then), 150);
  }
  function driveTab(f, tab) {
    const go = (n = 0) => {
      let d = null; try { d = f.contentDocument; } catch { /* not ready */ }
      const t = d?.querySelector(`.round[data-tab="${tab}"]`);
      if (t) { if (t.getAttribute('aria-selected') !== 'true') t.click(); }
      else if (n < 40) { d?.querySelector('[data-act="go"][data-view="edit"]:not([disabled])')?.click(); setTimeout(() => go(n + 1), 150); }
    };
    go();
  }
  function showFrame(c, st) {
    const view = $('#view'), host = $('#frames');
    let name = null;
    if (c.kind === 'tab' && hasSave(st)) name = 'work';
    else if (c.kind === 'bk' && hasSave(st)) name = 'work';
    else if (S.classic) name = 'classic';
    host.hidden = !name; view.hidden = !!name;
    for (const n of ['work', 'classic']) $('#frame-' + n).hidden = n !== name;
    if (!name) { S.drove = ''; return; }
    const f = frame(name), want = name + '|' + S.tab + '|' + (S.classicTo || '');
    if (S.drove !== want) {
      S.drove = want;
      if (name === 'work') c.kind === 'bk' ? press(f, '[data-act="go"][data-view="send"]') : driveTab(f, c.pane);
      else if (S.classicTo) { const v = S.classicTo; S.classicTo = null; press(f, `[data-act="go"][data-view="${v}"]`); }
    }
  }

  // ---- action bar: own buttons on native screens, the classic panel's pending bar mirrored on editing screens
  function actionBar(c, st) {
    let status = '', dot = '', btns = [];
    const classicPane = !$('#frames').hidden && !S.classic ? $('#frame-work') : null;
    if (c.kind === 'home') {
      status = hasSave(st) ? (tr('t_resumen')) : tr('no_save_loaded');
      btns = [{t: tr('connect_ps5'), a: 'go-xfer'}, {t: tr('open_save'), a: 'open-local', pri: 1}];
    } else if (c.kind === 'xfer') {
      const ok = !!(st.console && st.paired && !mustSignIn(st));
      status = ok ? tr('session_ready') : tr('session_out'); dot = ok ? 'srv' : '';
      btns = [{t: tr('change_console'), a: 'change-console'}, {t: tr('dl_t'), a: 'download', dis: !ok || running(st)}, {t: tr('up_t'), a: 'open-send', pri: 1, dis: !st.hasSession}];
    } else if (classicPane) {
      let d = null; try { d = classicPane.contentDocument; } catch { /* not ready */ }
      const p = d?.querySelector('.pending');
      status = p?.querySelector('#pending-title')?.textContent || ''; if (status) dot = /not saved|sin guardar/i.test(status) ? 'pend' : 'ok';
      if (p) {
        let i = 0;
        for (const b of p.querySelectorAll('.row .btn')) btns.push({t: b.textContent.trim(), idx: i++, pri: b.classList.contains('primary'), dis: b.disabled || b.getAttribute('aria-busy') === 'true'});
      }
    }
    const sig = JSON.stringify([c.kind, status, dot, btns]);
    if (sig === S.bar) return; S.bar = sig;
    $('#st-t').textContent = status; $('#dot').className = 'dot ' + dot; $('#dot').style.display = status ? '' : 'none';
    $('#acts').innerHTML = btns.map((b, n) => `<button class="btn ${b.pri ? 'pri' : ''}" type="button" data-bar="${n}" ${b.dis ? 'disabled' : ''}>${esc(b.t)}</button>`).join('');
    S.btns = btns;
  }

  // ---- render loop
  function render() {
    const st = S.st; if (!st) return;
    const c = cur(), j = st.job || {};
    renderChrome(st);
    showFrame(c, st);
    actionBar(c, st);
    const slice = JSON.stringify([c.id, lang, hasSave(st), st.console, st.paired, st.hasSession, st.readyToUpload, st.garlic, j.kind, j.status, j.stage, j.progress, j.error, j.accounts, j.hint, (j.log || []).length, (st.slots || []).length, S.consoles, S.searching, S.err, S.step]);
    if (slice === S.key) return;
    S.key = slice;
    const view = $('#view');
    const typed = $('#host')?.value;
    const sameFrame = !$('#frames').hidden;
    if (sameFrame) return;
    view.className = (c.kind === 'home' || (c.kind === 'xfer' && (S.step || flow(st)) === 'ready')) ? 'fill' : '';
    let h = '';
    if (c.kind === 'home') h = homeView(st);
    else if (c.kind === 'xfer') h = xferView(st);
    else if (c.kind === 'cfg') h = S.step && c.kind === 'cfg' ? cfgView(st) : cfgView(st);
    else if (c.kind === 'credits') h = creditsView();
    else if (c.kind === 'bk' && !hasSave(st)) h = gateView(st);
    else if (c.kind === 'bk') h = bkView();
    else h = gateView(st);
    view.innerHTML = h;
    if (typed && $('#host')) $('#host').value = typed;
  }
  function go(tab) {
    const t = findTab(tab); if (!t) return;
    S.tab = tab; S.area = t.area; S.err = null; S.key = ''; S.classic = false; S.step = null; S.bar = ''; render();
  }

  async function poll() {
    try { S.st = await api('/api/state'); S.off = 0; render(); } catch { S.off++; }
    setTimeout(poll, 1000);
  }
  setInterval(() => { if (S.st && !$('#frames').hidden) actionBar(cur(), S.st); }, 600);

  // ---- modals (search, connection error, confirmations)
  function modal(html, onclick) {
    const m = $('#modal'); m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false;
    const first = m.querySelector('[data-focus]') || m.querySelector('button'); first?.focus();
    m.onclick = e => { const b = e.target.closest('[data-m]'); if (e.target === m || (b && b.dataset.m === 'close')) { closeModal(); return; } if (b && onclick) onclick(b.dataset.m); };
    m.onkeydown = e => { if (e.key === 'Escape') closeModal(); };
  }
  let modalOpener = null;
  const closeModal = () => { $('#modal').hidden = true; $('#modal').innerHTML = ''; modalOpener?.focus?.(); };
  function slotMenu(btn) {
    const old = $('.menu'); if (old) { old.remove(); return; }
    const st = S.st || {}, items = st.slots || [];
    if (!items.length) return;
    const r = btn.getBoundingClientRect(), m = document.createElement('div');
    m.className = 'menu'; m.style.top = r.bottom + 6 + 'px'; m.style.left = r.left + 'px'; m.setAttribute('role', 'listbox');
    m.innerHTML = items.map((x, i) => `<button type="button" role="option" data-file="${esc(x.file)}" aria-selected="${i === 0}">${esc(String(x.subtitle || x.file).replace(/^\(Autosave\)\s*/, ''))}</button>`).join('');
    document.body.appendChild(m);
    m.onclick = e => {
      const b = e.target.closest('[data-file]'); if (!b) return;
      m.remove();
      try { $('#frame-work').contentDocument?.querySelector(`[data-act="slot"][data-file="${CSS.escape(b.dataset.file)}"]`)?.click(); } catch { /* not loaded */ }
    };
    setTimeout(() => document.addEventListener('click', function h(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', h); } }), 0);
  }

  // ---- actions
  document.addEventListener('click', e => {
    const lg = e.target.closest('[data-lang]');
    if (lg) { lang = lg.dataset.lang; try { localStorage.setItem(LANG_KEY, lang); } catch { /* private mode */ } reloadFrames(); S.key = ''; S.bar = ''; render(); return; }
    const ar = e.target.closest('[data-area]'); if (ar) { go(AREAS.find(a => a[0] === ar.dataset.area)[1][0][0]); return; }
    const tb = e.target.closest('[data-tab]'); if (tb && tb.classList.contains('tab')) { go(tb.dataset.tab); return; }
    if (e.target.closest('#slot')) { slotMenu($('#slot')); return; }
    const bar = e.target.closest('[data-bar]');
    if (bar && S.btns) {
      const b = S.btns[+bar.dataset.bar];
      if (b.a) return doAct(b.a, bar);
      try { $('#frame-work').contentDocument.querySelectorAll('.pending .row .btn')[b.idx]?.click(); } catch { /* not loaded */ }
      S.bar = ''; return;
    }
    const b = e.target.closest('[data-act]'); if (b && !b.disabled) doAct(b.dataset.act, b);
  });
  function doAct(a, b) {
    if (a === 'discover') { S.searching = true; S.key = ''; modalOpener = b;
      modal(`<div class="eyebrow t">PS5</div><div class="spinner"></div><h3 style="text-align:center">${tr('searching')}</h3><p style="text-align:center">${tr('searching_s')}</p><div class="row-acts" style="justify-content:center"><button class="btn" data-m="close">${tr('cancel')}</button></div>`);
      render();
      return api('/api/discover', {}).then(o => { S.consoles = o.consoles || []; }).catch(er => { S.err = {code: er.code, detail: er.detail}; }).finally(() => { S.searching = false; S.key = ''; if (!$('#modal').hidden) closeModal(); render(); }); }
    if (a === 'pick') return act('/api/console', {host: b.dataset.host}, st => { S.st = st; S.step = null; });
    if (a === 'pick-typed') { const h = $('#host')?.value.trim(); if (h) act('/api/console', {host: h}, st => { S.st = st; S.step = null; }); return; }
    if (a === 'signin') return act('/api/signin', {}, g2 => { if (S.st) S.st.garlic = g2; });
    if (a === 'signin-cancel') return act('/api/signin/cancel', {});
    if (a === 'signout') return act('/api/signout', {});
    if (a === 'pair') return act('/api/pair');
    if (a === 'pair-forget') return act('/api/pair/forget', {});
    if (a === 'download') { if (S.tab !== 'xfer') go('xfer'); return act('/api/download', {reuse: false}); }
    if (a === 'choose') return act('/api/choose-account', {owner: b.dataset.owner});
    if (a === 'cancel') return act('/api/cancel', {});
    if (a === 'change-console') { go('xfer'); S.step = 'connect'; S.key = ''; return render(); }
    if (a === 'xfer-home') { S.step = null; S.key = ''; return render(); }
    if (a === 'go-xfer') return go('xfer');
    if (a === 'go-signin') { go('xfer'); S.step = 'signin'; S.key = ''; return render(); }
    if (a === 'open-send') { S.classic = true; S.classicTo = 'send'; S.drove = ''; S.key = ''; return render(); }
    if (a === 'open-local') { S.classic = true; S.classicTo = 'connect'; S.drove = ''; S.key = ''; return render(); }
    if (a === 'open-credits') { S.classic = true; S.classicTo = 'credits'; S.drove = ''; S.key = ''; return render(); }
  }
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'host') { e.preventDefault(); $('[data-act="pick-typed"]')?.click(); } });

  // ---- command palette (Ctrl K)
  let palIdx = 0, palItems = [];
  const commands = () => {
    const st = S.st || {}, out = [];
    for (const [a, ts] of AREAS) for (const [id] of ts) out.push({label: tr('area_' + a) + ' / ' + tr('t_' + id), hint: tr('go_to'), run: () => go(id)});
    out.push({label: tr('search_net'), hint: '', run: () => { go('xfer'); S.step = 'connect'; setTimeout(() => $('[data-act="discover"]')?.click(), 80); }});
    if (st.canQuit) out.push({label: tr('quit'), hint: '', run: () => { if (confirm(tr('quit_q'))) api('/api/quit', {}).finally(() => { document.body.innerHTML = `<p style="padding:32px">${tr('closed')}</p>`; }); }});
    return out;
  };
  function drawPal() {
    const q = $('#pal-q').value.trim().toLowerCase();
    palItems = commands().filter(c => !q || c.label.toLowerCase().includes(q));
    palIdx = Math.min(palIdx, Math.max(0, palItems.length - 1));
    $('#pal-list').innerHTML = palItems.map((c, i) => `<li role="option" data-i="${i}" aria-selected="${i === palIdx}">${esc(c.label)}<small>${esc(c.hint)}</small></li>`).join('');
  }
  const openPal = () => { $('#pal').hidden = false; $('#pal-q').value = ''; palIdx = 0; drawPal(); $('#pal-q').focus(); };
  const closePal = () => { $('#pal').hidden = true; };
  const runPal = () => { const c = palItems[palIdx]; closePal(); if (c) c.run(); };
  $('#pal').addEventListener('mousedown', e => { if (e.target.id === 'pal') closePal(); const li = e.target.closest('li[data-i]'); if (li) { palIdx = +li.dataset.i; runPal(); } });
  $('#pal-q').addEventListener('input', () => { palIdx = 0; drawPal(); });
  $('#pal-q').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { palIdx = Math.min(palIdx + 1, palItems.length - 1); drawPal(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { palIdx = Math.max(palIdx - 1, 0); drawPal(); e.preventDefault(); }
    else if (e.key === 'Enter') { runPal(); e.preventDefault(); }
    else if (e.key === 'Escape') closePal();
  });
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#pal').hidden ? openPal() : closePal(); } });

  poll();
})();
