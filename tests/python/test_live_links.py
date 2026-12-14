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


def sandbox(tmp_path, stubs=("curl", "lychee"), real=("grep", "sed", "dirname")):
    """A copy of the script under tmp_path with a bin dir holding only stubs and the named real tools."""
    (tmp_path / "scripts").mkdir()
    shutil.copy(ROOT / "scripts" / "live-links.sh", tmp_path / "scripts")
    (tmp_path / "lychee.toml").write_text("")
    bin_dir = tmp_path / ".tools" / "bin"
    bin_dir.mkdir(parents=True)
    log = tmp_path / "argv.log"
    for name in real:
        (bin_dir / name).symlink_to(shutil.which(name))
    for name in stubs:
        body = "printf '<urlset><url><loc>https://x.invalid/a/</loc></url></urlset>'" if name == "curl" else "true"
        (bin_dir / name).write_text(f'#!/bin/bash\nprintf "%s\\n" "{name} $*" >> "{log}"\n{body}\n')
        (bin_dir / name).chmod(0o755)
    return bin_dir, log


def run_sandbox(tmp_path, bin_dir, *args, env=None):
    return subprocess.run([shutil.which("bash"), str(tmp_path / "scripts" / "live-links.sh"), *args],
                          capture_output=True, text=True, env={"PATH": str(bin_dir), **(env or {})}, timeout=60)


def test_live_links_h_prints_usage_and_exit_codes(tmp_path):
    bin_dir, log = sandbox(tmp_path)
    r = run_sandbox(tmp_path, bin_dir, "-h")
    assert r.returncode == 0, r.stderr
    assert "Usage: scripts/live-links.sh BASE_URL" in r.stdout and "Exit codes:" in r.stdout
    assert not log.exists()  # no curl, no lychee


def test_live_links_h_after_the_first_word_belongs_to_lychee(tmp_path):
    bin_dir, log = sandbox(tmp_path)
    r = run_sandbox(tmp_path, bin_dir, "https://x.invalid/", "-h")
    assert r.returncode == 0, r.stderr
    assert "lychee --no-progress" in log.read_text() and log.read_text().rstrip().endswith("https://x.invalid/a/")
    assert "-h https://x.invalid/a/" in log.read_text()


def test_live_links_without_a_base_url_is_a_usage_error_2(tmp_path):
    bin_dir, log = sandbox(tmp_path)
    r = run_sandbox(tmp_path, bin_dir)
    assert r.returncode == 2
    assert "usage: live-links.sh BASE_URL" in r.stderr
    assert not log.exists()


@pytest.mark.parametrize("missing", ["curl", "lychee", "grep", "sed"])
def test_live_links_a_missing_command_exits_127(tmp_path, missing):
    stubs = tuple(n for n in ("curl", "lychee") if n != missing)
    real = tuple(n for n in ("grep", "sed", "dirname") if n != missing)
    bin_dir, log = sandbox(tmp_path, stubs, real)
    r = run_sandbox(tmp_path, bin_dir, "https://x.invalid/")
    assert r.returncode == 127, r.stderr
    assert f"{missing} not found" in r.stderr
    assert not log.exists()


def test_live_links_errors_are_annotations_under_actions(tmp_path):
    bin_dir, _ = sandbox(tmp_path)
    assert run_sandbox(tmp_path, bin_dir, env={"GITHUB_ACTIONS": "true"}).stderr.startswith("::error::live-links: usage")
    assert not run_sandbox(tmp_path, bin_dir).stderr.startswith("::error::")


def test_live_links_curl_has_timeouts(tmp_path):
    bin_dir, log = sandbox(tmp_path)
    assert run_sandbox(tmp_path, bin_dir, "https://x.invalid/").returncode == 0
    curl_line = log.read_text().splitlines()[0]
    assert "--connect-timeout 10 --max-time 30" in curl_line
    assert curl_line.endswith("https://x.invalid/sitemap-0.xml")
