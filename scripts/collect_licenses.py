"""Copies the bundled third-party licenses into build_out/licenses for the installer."""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SP = ROOT / '.venv' / 'Lib' / 'site-packages'
OUT = ROOT / 'build_out' / 'licenses'
OUT.mkdir(parents=True, exist_ok=True)
for pkg in ('pywebview', 'pythonnet', 'clr_loader', 'bottle', 'cffi', 'pycparser', 'typing_extensions', 'cryptography',
            'psutil'):
    found = [f for d in SP.glob(pkg + '-*.dist-info') for f in d.rglob('*')
             if f.is_file() and f.name.upper().startswith(('LICENSE', 'COPYING'))]
    if not found:
        raise SystemExit('no license found for ' + pkg)
    for f in found:
        shutil.copy(f, OUT / ('%s-%s.txt' % (pkg, f.name)))
shutil.copy(ROOT / 'ui' / 'vendor' / 'three' / 'LICENSE', OUT / 'three.js-LICENSE.txt')
shutil.copy(ROOT / 'ui' / 'vendor' / 'meshoptimizer' / 'LICENSE.md', OUT / 'meshoptimizer-LICENSE.md')
shutil.copy(ROOT / 'installer' / 'THIRD-PARTY.txt', OUT / 'THIRD-PARTY.txt')
print(len(list(OUT.iterdir())), 'license files')
