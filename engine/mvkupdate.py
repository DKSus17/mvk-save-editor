"""MVK Save Editor updates: compares this version with the latest GitHub release of the project and, on the
player's click, downloads the installer from that release and runs it (it closes the app, updates it in place
and starts it again). Plain HTTPS GETs to api.github.com / github.com, no token, no user data sent."""
import glob, hashlib, json, os, re, shutil, subprocess, tempfile, threading, time, urllib.request

REPO = 'DKSus17/mvk-save-editor'
API = 'https://api.github.com/repos/%s/releases/latest' % REPO
ASSET = 'MVKSaveEditor-Setup.exe'
LIMIT = 400 << 20
UA = {'User-Agent': 'MVKSaveEditor-update-check', 'Accept': 'application/vnd.github+json'}
_ST = {'checked': 0.0, 'latest': None, 'notes': '', 'url': None, 'size': 0, 'digest': None, 'error': None,
       'phase': 'idle', 'done': 0, 'total': 0}
_LOCK = threading.RLock()


def clean_old():
    """Installers of earlier updates (a download that never ran, or a setup still in use at the time) left in the temp
    folder: removed, so updates never pile up there."""
    for d in glob.glob(os.path.join(tempfile.gettempdir(), 'mvk-update-*')):
        shutil.rmtree(d, ignore_errors=True)


def parse(v):
    m = re.match(r'^v?(\d+)\.(\d+)\.(\d+)$', str(v or '').strip())
    return tuple(int(x) for x in m.groups()) if m else None


def check(current, force=False):
    with _LOCK:
        if not force and time.time() - _ST['checked'] < 300 and (_ST['latest'] or _ST['error']):
            return public(current)
    try:
        with urllib.request.urlopen(urllib.request.Request(API, headers=UA), timeout=15) as r:
            rel = json.loads(r.read(4 << 20).decode('utf8'))
        tag = rel.get('tag_name') or ''
        asset = next((a for a in rel.get('assets') or [] if a.get('name') == ASSET), None)
        with _LOCK:
            _ST.update(checked=time.time(), error=None, latest=tag.lstrip('v') if parse(tag) else None,
                       notes=str(rel.get('body') or '')[:2000],
                       url=asset and asset.get('browser_download_url'), size=asset.get('size', 0) if asset else 0,
                       digest=(asset.get('digest') or '').replace('sha256:', '') if asset else None)
    except Exception as e:                                        # no release yet (404), offline, rate limit
        with _LOCK:
            _ST.update(checked=time.time(), latest=None, url=None,
                       error='none' if getattr(e, 'code', 0) == 404 else 'network')
    return public(current)


def public(current):
    with _LOCK:
        s = dict(_ST)
    new = bool(s['latest'] and parse(s['latest']) and parse(current) and parse(s['latest']) > parse(current))
    return {'current': current, 'latest': s['latest'], 'newer': new, 'installable': new and bool(s['url']) and os.name == 'nt',
            'notes': s['notes'], 'error': s['error'], 'phase': s['phase'], 'done': s['done'], 'total': s['total'],
            'page': 'https://github.com/%s/releases/latest' % REPO}


def install(current, on_launch):
    """Downloads the installer of the latest release in a thread and runs it; on_launch() lets the app step aside."""
    st = check(current, True)
    if not st['installable']:
        return st
    with _LOCK:
        if _ST['phase'] in ('downloading', 'launching'):
            return public(current)
        _ST.update(phase='downloading', done=0, total=_ST['size'])
    clean_old()
    with _LOCK:
        url, size, digest = _ST['url'], _ST['size'], _ST['digest']

    def work():
        try:
            if not url.startswith('https://github.com/%s/releases/download/' % REPO):
                raise ValueError('url')
            d = tempfile.mkdtemp(prefix='mvk-update-'); path = os.path.join(d, ASSET); h = hashlib.sha256(); n = 0
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r, open(path, 'wb') as f:
                while True:
                    b = r.read(1 << 16)
                    if not b:
                        break
                    n += len(b)
                    if n > LIMIT:
                        raise ValueError('size')
                    h.update(b); f.write(b)
                    with _LOCK:
                        _ST['done'] = n
            if (size and n != size) or (digest and h.hexdigest() != digest):
                raise ValueError('damaged')
            with _LOCK:
                _ST['phase'] = 'launching'
            # nothing on screen: the setup runs hidden, closes this app, updates it in place and starts the new one; its
            # folder is deleted when it ends, so no installer is left behind
            flags = '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /SP- /CLOSEAPPLICATIONS'
            subprocess.Popen('cmd /c ""%s" %s & rmdir /s /q "%s""' % (path, flags, d), close_fds=True,
                             creationflags=0x08000000 if os.name == 'nt' else 0)       # CREATE_NO_WINDOW
            on_launch()
        except Exception:
            with _LOCK:
                _ST.update(phase='idle', error='download')
    threading.Thread(target=work, daemon=True).start()
    return public(current)
