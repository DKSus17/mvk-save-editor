// legacy.html opened inside the MVK shell (?embed=1): the shell draws the navigation, so the classic page only keeps its
// work area. Same origin, so the shell can also drive it (shell.js clicks the classic steps).
if (/[?&]embed=1\b/.test(location.search)) document.documentElement.classList.add('embed');
