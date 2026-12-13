"""scripts/live-links.sh checks every page in the sitemap, not only the home page."""
import functools
import http.server
import shutil
import socket
import subprocess
import threading
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent.parent
FIXTURES = ROOT / "tests" / "fixtures" / "live-links"
LINK_FAILURE = 2  # lychee's exit code for failed links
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


def test_live_links_checks_every_sitemap_page(tmp_path):
    server, base = serve("pass-every-link", tmp_path)
    try:
        assert run(base).returncode == 0
    finally:
        server.shutdown()
    server, base = serve("fail-broken-link", tmp_path)
    try:
        r = run(base)  # the broken link is on the second page only
        assert r.returncode == LINK_FAILURE, r.stdout + r.stderr
        assert "/missing/" in r.stdout + r.stderr
    finally:
        server.shutdown()


def test_live_links_fails_on_an_empty_sitemap(tmp_path):
    server, base = serve("pass-every-link", tmp_path, sitemap="<urlset></urlset>\n")
    try:
        r = run(base)
        assert r.returncode == 1, r.stdout + r.stderr
        assert "no <loc> URLs" in r.stderr
    finally:
        server.shutdown()


def test_live_links_fails_on_an_unreachable_sitemap_before_lychee():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    r = run(f"http://127.0.0.1:{port}/")  # the socket is closed now: nothing listens
    assert r.returncode != 0
    assert "curl" in r.stderr
    assert "Total" not in r.stdout + r.stderr  # no lychee summary
