// MVK Save Editor shell: navigation, the connect / sign-in / pair / download screens and the command palette, written
// against the local API (docs/API.md). The editing panels and the send-back screen are the classic workspace
// (legacy.html), hosted in a frame and driven from here; Xbox, other platforms and local files open it in full.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const IC = {
    plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8zM12 17v4',
    key: 'M14.5 9.5a4 4 0 1 1-1.2 2.8L4 21v-3l2-2v-2h2l3.5-3.5',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1',
    down: 'M12 4v11M7 11l5 5 5-5M5 20h14',
    edit: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
    send: 'M4 12l16-8-6 16-2-7-8-1z',
    classic: 'M4 5h16v14H4zM4 9h16M8 13h4',
    info: 'M12 8h.01M11 12h1v5h1M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z',
    check: 'M5 12l4.5 4.5L19 7'
  };
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;

  // the six steps of the workflow, then the tools
  const FLOW = [['connect', 'Connect', 'plug'], ['signin', 'Sign in', 'key'], ['pair', 'Pair', 'link'], ['download', 'Download', 'down'], ['edit', 'Edit', 'edit'], ['send', 'Send back', 'send']];
  const TOOLS = [['classic', 'Xbox, files, help', 'classic'], ['legal', 'About and licence', 'info']];
  const TITLES = {connect: 'Connect', signin: 'Sign in to GarlicSaves', pair: 'Pair', download: 'Download', edit: 'Edit', send: 'Send back', classic: 'Xbox, other platforms and local files', legal: 'About and licence'};

  const STAGE = {
    pair_waiting_console: 'Waiting for the PS5', pair_reading: 'Reading the pairing request', paired: 'Paired', connecting: 'Connecting to your PS5',
    key_retry: 'The key service was slow, trying again', need_power: 'Press the PS5 power button', reading_list: 'Reading the save list',
    key_rate_wait: 'GarlicSaves is limiting requests for a moment', choose_account: 'Choose the PS5 account', downloading: 'Downloading your save',
    decrypting: 'Decrypting your save', ready: 'Your save is ready to edit', patching: 'Applying your edits', encrypting: 'Encrypting the edited save',
    ready_to_upload: 'Edits saved and ready to send', preparing: 'Preparing the transfer', transferring: 'Sending your save',
    uploaded: 'Your save is back on the PS5', starting: 'Starting', console_connected: 'PS5 connected. Keep this page open.'};
  const ERR = {
    garlic_unreachable: 'GarlicSaves can’t be reached. Check your internet connection and try again.',
    cancelled: 'You cancelled this task.', not_paired: 'This PS5 isn’t paired yet. Pair it first.',
    power_timeout: 'The power-button wait timed out. Go back to the PS5 home screen and try again.',
    key_timeout: 'GarlicSaves’ key service didn’t answer in time. Wait a minute and try again.',
    key_rate_limited: 'GarlicSaves is limiting requests. Wait a minute and try again.', garlic_rate_limited: 'GarlicSaves is limiting requests. Wait a minute and try again.',
    key_disabled: 'GarlicSaves refused your sign-in. Sign in again, then retry.', garlic_key_disabled: 'GarlicSaves refused your sign-in. Sign in again, then retry.',
    garlic_unavailable: 'GarlicSaves’ servers are down or overloaded. Wait a few minutes and try again.',
    not_signed_in: 'Sign in to GarlicSaves first.', console_timeout: 'The PS5 didn’t answer. Go to its home screen, close other Data Transfer tools and try again.',
    console_rejected: 'The PS5 refused the request. Sign in with the account you paired with, or pair again.',
    no_gta_save: 'No GTA VI save was found on the PS5. Save once in the game, then try again.', no_story_slot: 'No story save was found. Save once in story mode, then try again.',
    decrypt_bad: 'None of the saves in this download could be read. Your PS5 saves are fine. Wait a few minutes and download again.',
    decrypt_failed: 'GarlicSaves couldn’t decrypt the saves. Your PS5 saves are fine. Wait a few minutes and download again.',
    pair_failed: 'Pairing failed or timed out. Start again.', busy: 'Another task is running. Wait for it to finish.',
    request_failed: 'The request failed.', internal: 'Something went wrong in the local service.'};
  const errText = c => ERR[c] || ('Error: ' + c);

  const S = {st: null, route: null, manual: null, consoles: [], searching: false, err: null, key: '', off: 0, frames: {}};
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

  // ------------------------------------------------------------ flow logic (the same rules as the classic page)
  const running = st => st?.job?.status === 'running';
  const mustSignIn = st => !!(!st?.localEdit && st?.garlic && !st.garlic.signedIn);
  function available(id, st) {
    if (['connect', 'classic', 'legal'].includes(id)) return true;
    if (st.localEdit) return id === 'edit' || id === 'send';
    return {signin: !!st.garlic, pair: !!st.console, download: !!(st.console && st.paired), edit: !!st.hasSession, send: !!st.hasSession}[id];
  }
  function flow(st) {
    if (st.xboxCloudSession) return 'classic';
    if (st.localEdit) return 'edit';
    const job = st.job || {};
    if (job.status === 'running') return {pair: 'pair', download: 'download', patch: 'edit', restore: 'send', upload: 'send'}[job.kind] || 'edit';
    if (!st.console) return 'connect';
    if (mustSignIn(st)) return 'signin';
    if (!st.paired) return 'pair';
    if (!st.hasSession) return 'download';
    if (job.kind === 'upload' && job.stage === 'uploaded') return 'send';
    return 'edit';
  }
  const done = (id, st) => ({connect: !!st.console, signin: !!st.garlic?.signedIn, pair: !!st.paired, download: !!st.hasSession, edit: !!st.hasSession, send: st.job?.stage === 'uploaded'}[id]);
  const current = st => S.manual && available(S.manual, st) ? S.manual : flow(st);

  // ------------------------------------------------------------ chrome
  function renderNav(st, cur) {
    const flowHtml = FLOW.map(([id, label, icon], n) => {
      const ok = available(id, st), d = done(id, st), now = id === flow(st);
      return `<button class="nav-item" type="button" data-go="${id}" ${id === cur ? 'aria-current="page"' : ''} ${ok ? '' : 'disabled'} title="${esc(label)}">${ic(icon)}<span class="nav-label">${label}</span><span class="mark ${d ? 'done' : now ? 'now' : ''}"></span></button>`;
    }).join('');
    const toolsHtml = TOOLS.map(([id, label, icon]) => `<button class="nav-item" type="button" data-go="${id}" ${id === cur ? 'aria-current="page"' : ''} title="${esc(label)}">${ic(icon)}<span class="nav-label">${label}</span></button>`).join('');
    const set = (el, h) => { if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } };
    set($('#nav-flow'), flowHtml); set($('#nav-tools'), toolsHtml);
    $('#ver').textContent = st.version ? 'v' + st.version : '';
    $('#title').textContent = TITLES[cur] || '';
    const g = st.garlic, c = st.console, j = st.job || {};
    const pills = [
      c ? `<span class="pill ${st.paired ? 'ok' : 'warn'}">${esc(c.name || c.host)} · ${st.paired ? 'paired' : 'not paired'}</span>` : '<span class="pill">No console</span>',
      g ? `<span class="pill ${g.signedIn ? 'ok' : 'warn'}">GarlicSaves ${g.signedIn ? 'signed in' : 'signed out'}</span>` : '',
      S.off >= 3 ? '<span class="pill bad">Service offline</span>' : j.status === 'running' ? `<span class="pill warn">${esc(STAGE[j.stage] || j.stage || 'Working')}</span>` : ''
    ].join('');
    set($('#pills'), pills);
  }

  // ------------------------------------------------------------ views
  const jobBox = (st, kinds) => {
    const j = st.job || {};
    if (S.err) return `<div class="job err" role="alert"><div class="st">${esc(errText(S.err.code))}</div>${S.err.detail ? `<div class="d">${esc(S.err.detail)}</div>` : ''}</div>`;
    if (!kinds.includes(j.kind) || j.status === 'idle') return '';
    const p = j.progress, pct = p && p.total ? Math.round(100 * p.files / p.total) : null;
    const logLines = (j.log || []).slice(-6).map(x => typeof x === 'string' ? x : (x.text || x.msg || JSON.stringify(x))).join('\n');
    if (j.status === 'running') {
      const acct = j.stage === 'choose_account' && j.accounts ? `<div class="acts" style="margin-top:12px">${j.accounts.map(a => `<button class="btn pri" data-act="choose" data-owner="${esc(a.id)}">${esc(a.name)}</button>`).join('')}</div>` : '';
      return `<div class="job" role="status"><div class="st">${esc(STAGE[j.stage] || j.stage || 'Working')}${pct != null ? ` · ${pct}%` : ''}</div>
        ${j.needPower ? '<div class="d">Don’t press the PS5’s power button while this runs.</div>' : ''}${j.hint ? `<div class="d">${esc(j.hint)}</div>` : ''}
        <div class="bar ${pct == null ? 'run' : ''}"><i style="${pct != null ? `width:${pct}%` : ''}"></i></div>${acct}
        <div class="acts" style="margin-top:10px"><button class="btn lnk" data-act="cancel">Cancel</button></div></div>`;
    }
    if (j.status === 'error' || j.error) return `<div class="job err" role="alert"><div class="st">${esc(errText(j.error))}</div>${j.hint ? `<div class="d">${esc(j.hint)}</div>` : ''}${logLines ? `<div class="log">${esc(logLines)}</div>` : ''}</div>`;
    return `<div class="job"><div class="st">${esc(STAGE[j.stage] || j.stage || 'Done')}</div></div>`;
  };

  const V = {
    connect(st) {
      const c = st.console;
      const found = S.consoles.filter(x => !c || x.host !== c.host);
      return `<div class="col"><p class="lead">Pick the PS5 that holds your GTA VI saves. It must be on the same network as this computer.</p>
      <div class="sec"><h2 class="sec-h">Console</h2>
        ${c ? `<div class="rows"><div class="row"><div class="grow"><div class="t">${esc(c.name || 'PS5')}</div><div class="s">${esc(c.host)}${c.firmware ? ' · system software ' + esc(c.firmware) : ''}</div></div><span class="pill ${st.paired ? 'ok' : 'warn'}">${st.paired ? 'Paired' : 'Not paired'}</span></div></div>` : '<div class="rows"><div class="empty">No console selected.</div></div>'}
      </div>
      <div class="sec"><h2 class="sec-h">Find on network</h2>
        ${found.length ? `<div class="rows">${found.map(x => `<div class="row"><div class="grow"><div class="t">${esc(x.name || 'PS5')}</div><div class="s">${esc(x.host)}${x.firmware ? ' · ' + esc(x.firmware) : ''}</div></div><button class="btn" data-act="pick" data-host="${esc(x.host)}">Use</button></div>`).join('')}</div>` : ''}
        <div class="acts" style="margin-top:${found.length ? 12 : 0}px"><button class="btn ${c ? '' : 'pri'}" data-act="discover" ${S.searching ? 'disabled' : ''}>${S.searching ? 'Searching…' : 'Search network'}</button>
          <input class="in" id="host" placeholder="or type the PS5’s address" size="22" inputmode="decimal" aria-label="PS5 address"><button class="btn" data-act="pick-typed">Use address</button></div>
        <p class="note">Xbox, saves from other platforms and files on this computer are in “Xbox, files, help”.</p></div>
      ${jobBox(st, [])}</div>`;
    },
    signin(st) {
      const g = st.garlic || {}, s = g.signin || {};
      const busy = s.status === 'starting' || s.status === 'waiting';
      const link = typeof s.link === 'string' && /^https:\/\//.test(s.link) ? s.link : '';
      const body = g.signedIn && !busy ? `<div class="rows"><div class="row"><div class="grow"><div class="t">Signed in${g.username ? ' as ' + esc(g.username) : ''}</div><div class="s">${g.refused ? 'GarlicSaves refused this sign-in. Sign in again.' : 'Needed to pair, download, save edits and send back.'}</div></div></div></div>
          <div class="acts" style="margin-top:14px">${g.refused ? '<button class="btn pri" data-act="signin">Sign in again</button>' : '<button class="btn pri" data-go="' + (st.console ? (st.paired ? 'download' : 'pair') : 'connect') + '">Continue</button>'}${g.stored ? '<button class="btn" data-act="signout">Sign out</button>' : ''}</div>${g.stored ? '<p class="note">Signing out only forgets the key on this computer.</p>' : ''}`
        : busy ? `${s.status === 'waiting' && s.code ? `<div class="sec-h">Enter this code on GarlicSaves</div><div class="code">${esc(s.code)}</div>${link ? `<div class="acts"><a class="btn pri" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Open GarlicSaves</a></div><p class="note">On another device, open ${esc(link)}</p>` : ''}` : ''}
          <div class="job" role="status"><div class="st">${s.status === 'waiting' ? 'Waiting for you to approve the sign-in' : 'Asking GarlicSaves for a code…'}</div><div class="bar run"><i></i></div><div class="acts" style="margin-top:10px"><button class="btn lnk" data-act="signin-cancel">Cancel</button></div></div>`
        : `<ol class="steps"><li><span><b>Start the sign-in.</b> MVK asks GarlicSaves for a code.</span></li><li><span><b>Open GarlicSaves, sign in and enter the code.</b> This computer or your phone both work.</span></li><li><span><b>Come back.</b> MVK carries on once you approve it.</span></li></ol>
          ${s.status === 'error' ? `<div class="job err" role="alert"><div class="st">The sign-in stopped${s.error ? ': ' + esc(s.error) : ''}${s.http ? ' (HTTP ' + esc(s.http) + ')' : ''}</div></div>` : ''}
          <div class="acts" style="margin-top:14px"><button class="btn pri" data-act="signin">Sign in to GarlicSaves</button></div>`;
      return `<div class="col"><p class="lead">MVK decrypts and encrypts saves through GarlicSaves, which asks each app to sign in with your own account. You do this once on this computer.</p>${body}${jobBox(st, [])}</div>`;
    },
    pair(st) {
      const c = st.console;
      return `<div class="col"><p class="lead">Pairing lets this computer talk to ${esc(c?.name || 'your PS5')} over Data Transfer. It is done once per system software version.</p>
      <ol class="steps"><li><span><b>Start pairing</b> below.</span></li><li><span><b>On the PS5, open Data Transfer:</b> Settings, System, System Software, Data Transfer.</span></li><li><span><b>Pick “Save Garage Pairing”</b> from the list. The PS5 then says it can’t transfer data; that is expected, the pairing has already happened.</span></li></ol>
      <div class="acts"><button class="btn pri" data-act="pair" ${running(st) ? 'disabled' : ''}>Start pairing</button>${st.paired ? `<button class="btn" data-act="pair-forget" ${running(st) ? 'disabled' : ''}>Forget pairing</button><button class="btn lnk" data-go="download">Continue</button>` : ''}</div>
      ${mustSignIn(st) ? '<p class="note">Sign in to GarlicSaves first.</p>' : ''}${jobBox(st, ['pair'])}</div>`;
    },
    download(st) {
      const slots = st.slots || [];
      return `<div class="col"><p class="lead">Copies your GTA VI saves from the PS5 and decrypts them here. Your PS5 saves are not changed.</p>
      <div class="acts"><button class="btn pri" data-act="download" ${running(st) ? 'disabled' : ''}>${st.hasSession ? 'Download again' : 'Download save'}</button>${st.hasSession ? '<button class="btn lnk" data-go="edit">Open editor</button>' : ''}</div>
      ${jobBox(st, ['download'])}
      ${slots.length ? `<div class="sec" style="margin-top:20px"><h2 class="sec-h">Downloaded saves · ${slots.length}</h2><div class="rows">${slots.map(x => `<div class="row"><div class="grow"><div class="t">${esc(String(x.subtitle || x.title || x.file).replace(/^\(Autosave\)\s*/, ''))}</div><div class="s">${esc(x.file)}</div></div></div>`).join('')}</div></div>` : ''}</div>`;
    },
    legal() {
      return `<div class="col legal"><p><b>MVK Save Editor</b> is an unofficial, modified version of Save Garage. It is not the official one, and NotHGM does not make, check or support it.</p>
      <p>Based on <a href="https://github.com/NotHGM/save-garage" target="_blank" rel="noopener">Save Garage by NotHGM (https://github.com/NotHGM/save-garage)</a>. © 2026 NotHGM and contributors.</p>
      <p>Free software under the GNU General Public License version 3, with no warranty, together with the additional terms in the NOTICE file shipped with this program. It also includes work by CoreyLyu76 (gta6-save-editor), earthonion (GarlicTransfer), EizoVoid, spk-c, Noamb15 and others under their own licences; see CREDITS.md and NOTICE.</p>
      <p>GTA VI artwork, names and pictures belong to Rockstar Games / Take-Two Interactive and are not covered by the GPL. MVK Save Editor is a fan-made tool, not made, approved or endorsed by Rockstar Games or Take-Two Interactive.</p>
      <p>Fonts: Onest, SIL Open Font License 1.1. 3D: three.js and meshoptimizer (MIT), unmodified. 3D models are not included; they load from external services when you open a view.</p>
      <div class="acts"><button class="btn" data-go="classic" data-classic="credits">Full credits</button></div></div>`;
    }
  };

  // ------------------------------------------------------------ frames: the classic workspace
  function frame(name) {
    const f = $('#frame-' + name);
    if (!f.dataset.loaded) { f.src = name === 'work' ? 'legacy.html?embed=1' : 'legacy.html'; f.dataset.loaded = '1'; }
    return f;
  }
  function drive(f, view, tries = 0) {   // press a classic step or link from outside, once the page has drawn it
    let el = null;
    try { el = f.contentDocument?.querySelector(`[data-act="go"][data-view="${view}"]`); } catch { /* not ready */ }
    if (el) el.click(); else if (tries < 30) setTimeout(() => drive(f, view, tries + 1), 150);
  }
  function showFrame(cur) {
    const host = $('#frames'), view = $('#view');
    const name = cur === 'classic' ? 'classic' : ['edit', 'send'].includes(cur) ? 'work' : null;
    host.hidden = !name; view.hidden = !!name;
    for (const n of ['work', 'classic']) { const f = $('#frame-' + n); f.hidden = n !== name; }
    if (!name) return;
    const f = frame(name);
    if (S.drive !== cur + '|' + (S.manual || '')) {
      S.drive = cur + '|' + (S.manual || '');
      if (name === 'work') drive(f, cur);
      if (name === 'classic' && S.classicTo) { drive(f, S.classicTo); S.classicTo = null; }
    }
  }

  // ------------------------------------------------------------ render loop
  function render() {
    const st = S.st; if (!st) return;
    const cur = current(st);
    const j = st.job || {};
    const slice = JSON.stringify([cur, st.console, st.paired, st.hasSession, st.garlic, j.kind, j.status, j.stage, j.progress, j.error, j.accounts, j.hint, (j.log || []).length, (st.slots || []).length, S.consoles, S.searching, S.err]);
    renderNav(st, cur);
    showFrame(cur);
    if (slice === S.key) return;
    S.key = slice;
    const view = $('#view');
    if (V[cur]) {
      const typed = $('#host')?.value;
      view.innerHTML = V[cur](st);
      if (typed && $('#host')) $('#host').value = typed;
    }
  }
  function go(id, classicTo) {
    S.manual = id; S.classicTo = classicTo || null; S.drive = ''; S.err = null; S.key = '';
    if (S.st && !available(id, S.st)) S.manual = null;
    render();
  }

  async function poll() {
    try { S.st = await api('/api/state'); S.off = 0; if (S.manual && S.manual === flow(S.st)) S.manual = null; render(); } catch { S.off++; if (S.st) renderNav(S.st, current(S.st)); }
    setTimeout(poll, 1000);
  }

  // ------------------------------------------------------------ actions
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g && !g.disabled) { go(g.dataset.go, g.dataset.classic); closePal(); return; }
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const a = b.dataset.act;
    if (a === 'discover') { S.searching = true; S.key = ''; render(); act('/api/discover', {}, o => { S.consoles = o.consoles || []; }).finally(() => { S.searching = false; S.key = ''; render(); }); return; }
    if (a === 'pick') return act('/api/console', {host: b.dataset.host}, st => { S.st = st; S.manual = null; });
    if (a === 'pick-typed') { const h = $('#host')?.value.trim(); if (h) act('/api/console', {host: h}, st => { S.st = st; S.manual = null; }); return; }
    if (a === 'signin') return act('/api/signin', {}, g2 => { if (S.st) S.st.garlic = g2; });
    if (a === 'signin-cancel') return act('/api/signin/cancel', {});
    if (a === 'signout') return act('/api/signout', {});
    if (a === 'pair') return act('/api/pair');
    if (a === 'pair-forget') return act('/api/pair/forget', {});
    if (a === 'download') return act('/api/download', {reuse: false});
    if (a === 'choose') return act('/api/choose-account', {owner: b.dataset.owner});
    if (a === 'cancel') return act('/api/cancel', {});
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'host') { e.preventDefault(); $('[data-act="pick-typed"]')?.click(); } });
  $('#nav-toggle').addEventListener('click', () => { const s = $('#app').classList.toggle('is-slim'); try { localStorage.setItem('mvk-nav', s ? 'slim' : ''); } catch { /* private mode */ } });
  try { if (localStorage.getItem('mvk-nav') === 'slim') $('#app').classList.add('is-slim'); } catch { /* private mode */ }

  // ------------------------------------------------------------ command palette (Ctrl K)
  let palIdx = 0, palItems = [];
  const commands = () => {
    const st = S.st || {};
    return [...FLOW.map(([id, l]) => ({label: l, hint: 'Go to', ok: S.st ? available(id, st) : false, run: () => go(id)})),
      {label: 'Search the network for a PS5', hint: 'Command', ok: true, run: () => { go('connect'); setTimeout(() => $('[data-act="discover"]')?.click(), 50); }},
      {label: 'Xbox, other platforms, local files', hint: 'Go to', ok: true, run: () => go('classic')},
      {label: 'About and licence', hint: 'Go to', ok: true, run: () => go('legal')},
      {label: 'Quit MVK Save Editor', hint: 'Command', ok: !!st.canQuit, run: () => { if (confirm('Quit MVK Save Editor? Edits you haven’t saved here are lost.')) api('/api/quit', {}).finally(() => { document.body.innerHTML = '<p style="padding:32px">MVK Save Editor has closed. You can close this tab.</p>'; }); }}
    ].filter(c => c.ok);
  };
  function drawPal() {
    const q = $('#pal-q').value.trim().toLowerCase();
    palItems = commands().filter(c => !q || c.label.toLowerCase().includes(q));
    palIdx = Math.min(palIdx, Math.max(0, palItems.length - 1));
    $('#pal-list').innerHTML = palItems.map((c, i) => `<li role="option" data-i="${i}" aria-selected="${i === palIdx}">${esc(c.label)}<small>${c.hint}</small></li>`).join('') || '<li>No match</li>';
  }
  function openPal() { $('#pal').hidden = false; $('#pal-q').value = ''; palIdx = 0; drawPal(); $('#pal-q').focus(); }
  function closePal() { $('#pal').hidden = true; }
  const runPal = () => { const c = palItems[palIdx]; closePal(); if (c) c.run(); };
  $('#palette-btn').addEventListener('click', openPal);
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
