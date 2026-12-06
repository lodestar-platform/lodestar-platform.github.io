"""scripts/live-links.sh checks every page in the sitemap, not only the home page."""
import functools
import http.server
import shutil
import subprocess
import threading
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
FIXTURES = Path(__file__).resolve().parent / "fixtures" / "live-links"
LYCHEE = ROOT / ".tools" / "bin" / "lychee"

pytestmark = pytest.mark.skipif(not LYCHEE.exists(), reason=".tools/bin/lychee is missing; run make tools")


def serve(site, tmp_path, sitemap=None):
    copy = tmp_path / site
    shutil.copytree(FIXTURES / site, copy)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(copy))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    smap = copy / "sitemap-0.xml"
    smap.write_text(sitemap if sitemap is not None else smap.read_text().replace("PORT", str(port)))
    return server, f"http://127.0.0.1:{port}/"


def run(base):
    env_path = "/usr/bin:/bin"  # no .tools/bin: the script must find lychee itself
    return subprocess.run(["bash", str(ROOT / "scripts" / "live-links.sh"), base],
                          capture_output=True, text=True, env={"PATH": env_path}, timeout=120)


def test_every_sitemap_page_is_checked(tmp_path):
    server, base = serve("good", tmp_path)
    try:
        assert run(base).returncode == 0
    finally:
        server.shutdown()
    server, base = serve("broken", tmp_path)
    try:
        assert run(base).returncode != 0  # the broken link is on the second page only
    finally:
        server.shutdown()


def test_an_empty_sitemap_fails(tmp_path):
    server, base = serve("good", tmp_path, sitemap="<urlset></urlset>\n")
    try:
        assert run(base).returncode != 0
    finally:
        server.shutdown()
