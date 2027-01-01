"""Build the ui.web experiment without modifying the production package."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

here = Path(__file__).resolve().parent
cache = here / '.cache'
cache.mkdir(exist_ok=True)
archive = cache / 'blood.tar.gz'
sha256 = '7888c8ed824b428aee3eeeff40754e1618f5a4b77b852f610d4ddfe52d5d0a82'
url = 'https://codeload.github.com/anomalyco/blood/tar.gz/refs/tags/v0.0.29'
if not subprocess.check_output(['blood', '--version'], text=True).startswith('blood 0.0.29 '):
    raise SystemExit('Use Blood 0.0.29 for this preview')
if not archive.exists():
    with tempfile.NamedTemporaryFile(dir=cache, delete=False) as download:
        try:
            subprocess.run(['curl', '-fsSL', url], stdout=download, check=True)
            Path(download.name).replace(archive)
        finally:
            Path(download.name).unlink(missing_ok=True)
if hashlib.sha256(archive.read_bytes()).hexdigest() != sha256:
    raise SystemExit('Unexpected Blood archive checksum. Check ui-lab/.cache/blood.tar.gz.')

# Same workspace members and ABI as the pinned tools/ui-preview example.
libs = ['std', 'pkg/verify', 'pkg/abi', 'pkg/color', 'pkg/gpu', 'pkg/motion', 'pkg/ui']
members = libs + ['pkg/ui/' + name for name in ['tokens', 'authority', 'doc', 'handoff', 'render_plan', 'web']]
with tempfile.TemporaryDirectory(dir=cache) as tmp:
    paths = libs + ['tools/ui-preview', 'LICENSE']
    subprocess.run(['tar', '-xzf', archive, '-C', tmp, *['blood-0.0.29/' + p for p in paths]], check=True)
    root = Path(tmp) / 'blood-0.0.29'
    app = root / 'pkg/preview'
    app.mkdir()
    preview = root / 'tools/ui-preview'
    shutil.copyfile(preview / 'package.blood', app / 'package.blood')
    (root / 'workspace.blood').write_text('Workspace { members: ' + json.dumps(members + ['pkg/preview']) + ' }\n')

    # Initialize from reduced-motion preferences and advance on the host clock.
    wrapper = (preview / 'frame.blood').read_text().replace('State', 'SurfaceState')
    wrapper = wrapper.replace('model: Model {}', 'model: initial(reduced)')
    wrapper = wrapper.replace('    let h = s.surface.step_with', '''    if tick(mut s.model, now_ns) { s.surface.win.invalidate() }
    let h = s.surface.step_with''')
    wrapper = wrapper.replace('    ui.web.write_header', '''    if !s.model.paused || s.model.pending { h.wakeup = .Now }
    ui.web.write_header''')
    (app / 'frame.blood').write_text(wrapper)

    # Use the same physics as web/, omitting its standalone exports.
    physics, marker, _ = (here.parent / 'lib.blood').read_text().partition('// ---- Host entry points ----')
    if not marker:
        raise SystemExit('Cannot find the standalone FFI boundary in lib.blood')
    view = app / 'view.blood'
    view.write_text(physics.replace('namespace pendula', 'namespace preview') + (here / 'view.blood.in').read_text())
    for args in [['load', '.'], ['build', 'preview', '--cdylib', '--target', 'wasm32-unknown-unknown', '-o', 'surface.wasm']]:
        subprocess.run(['blood', '--db', 'db', *args], cwd=root, env=dict(os.environ, BLOOD_STD_STORE='0'), check=True)

    site = here / 'site'
    site.mkdir(exist_ok=True)
    for name in ['abi.js', 'trap.js', 'host.js', 'window.js', 'render.js', 'editor.js']:
        shutil.copyfile(root / 'pkg/ui/web/js' / name, site / name)
    shutil.copyfile(root / 'surface.wasm', site / 'surface.wasm')
    shutil.copyfile(root / 'pkg/ui/linux/shaders.wgsl.inc', site / 'ui.wgsl')
    shutil.copyfile(view, site / 'view.txt')
    shutil.copyfile(here / 'index.html', site / 'index.html')
    shutil.copyfile(root / 'LICENSE', site / 'BLOOD-LICENSE')
