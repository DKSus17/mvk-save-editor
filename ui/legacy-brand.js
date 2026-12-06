// MVK Save Editor: shows the fork's name in the interface text. The attribution (NOTICE, Credits view, the footer's
// "Based on Save Garage by NotHGM" line) and phrases that name the original project's own services stay as they are.
(() => {
  const NAME = 'MVK Save Editor';
  const KEEP = /Save Garage(?= (?:3D|assets|team|official|release|Discord|by NotHGM|website|site\b|repository|issue|#)|’s own|'s own|\.dev)/;
  const RE = new RegExp('Save Garage(?! (?:3D|assets|team|official|release|Discord|by NotHGM|website|site\\b|repository|issue|#)|’s own|\'s own)', 'g');
  const skipEl = el => el.closest && el.closest('[data-no-i18n], .legal, .mvk-keep, script, style, textarea, input');
  const fix = s => (s.includes('NotHGM') || !s.includes('Save Garage')) ? s : s.replace(RE, NAME);
  const walk = root => {
    if (root.nodeType === 3) { if (root.parentNode && !skipEl(root.parentNode)) { const v = fix(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; } return; }
    if (root.nodeType !== 1 || skipEl(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) walk(n);
    root.querySelectorAll && root.querySelectorAll('[title],[aria-label],[alt],[placeholder]').forEach(e => {
      if (skipEl(e)) return;
      for (const a of ['title', 'aria-label', 'alt', 'placeholder']) { const v = e.getAttribute(a); if (v && v.includes('Save Garage')) e.setAttribute(a, fix(v)); }
    });
  };
  const confirm0 = window.confirm.bind(window);
  window.confirm = m => confirm0(fix(String(m)));
  document.title = NAME;
  const start = () => {
    walk(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') walk(m.target); else m.addedNodes.forEach(walk); } })
      .observe(document.body, {childList: true, subtree: true, characterData: true});
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
