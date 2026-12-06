# MVK Save Editor - a modified version of Save Garage (Copyright (C) 2026 NotHGM) - GNU GPL v3 with the additional terms
# in NOTICE; see LICENSE.
"""The editor's own window on Windows: the page shown in Microsoft Edge WebView2 through pywebview.

available() says whether it can be used (Windows, pywebview importable, the WebView2 runtime installed); without it the
caller opens the default browser as before. SAVEGARAGE_BROWSER=1 forces the browser."""
import os


def available():
    if os.name != 'nt' or os.environ.get('SAVEGARAGE_BROWSER') == '1':
        return False
    try:
        from webview.platforms.winforms import _is_chromium   # the WebView2 runtime (never the old MSHTML engine)
        return bool(_is_chromium())
    except Exception:
        return False


def show(url, storage, on_ready=None):
    """Open the window on url and return once it is closed. storage keeps the page's own data (its language choice)
    between starts, in the user's data folder, so an update or a reinstall keeps it."""
    import webview
    webview.settings['ALLOW_DOWNLOADS'] = True                 # "Exportar archivo" saves the edited file
    webview.settings['OPEN_EXTERNAL_LINKS_IN_BROWSER'] = True  # GarlicSaves sign-in, the project's links
    os.makedirs(storage, exist_ok=True)
    webview.create_window('MVK Save Editor', url, width=1600, height=960, min_size=(1100, 700), maximized=True,
                          background_color='#15141E', text_select=True)
    webview.start(on_ready, gui='edgechromium', private_mode=False, storage_path=str(storage))


def close_all():
    try:
        import webview
        for w in list(webview.windows):
            w.destroy()
    except Exception:
        pass
