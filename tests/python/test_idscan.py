"""scripts/idscan.py finds identifiers in text and prints only a masked excerpt."""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
SCRIPT = ROOT / "scripts" / "idscan.py"
SYNTHETIC = "examplebanned"


def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()


def scan(tmp_path, text, allow="", name="page.html"):
    (tmp_path / name).write_text(text, encoding="utf-8")
    names = tmp_path / "names.sha256"
    names.write_text(f"# test names\n{sha(SYNTHETIC)}\n", encoding="utf-8")
    allowfile = tmp_path / "allow.txt"
    allowfile.write_text(allow, encoding="utf-8")
    return subprocess.run(
        [sys.executable, str(SCRIPT), "--names", str(names), "--allow", str(allowfile), str(tmp_path / name)],
        capture_output=True, text=True, check=False,
    )


def test_idscan_passes_noreply_and_example_emails(tmp_path):
    ok = "a@users.noreply.github.com b@example.com c@example.org d@example.net e@example.invalid\n"
    assert scan(tmp_path, ok).returncode == 0
    bad = scan(tmp_path, "mail jane@corp.test now\n")
    assert bad.returncode == 1 and ":1: email: ja…" in bad.stdout


def test_idscan_finds_a_12_digit_number(tmp_path):
    r = scan(tmp_path, "ok\nid 123456789012 end\n")
    assert r.returncode == 1 and ":2: long-number: 12…" in r.stdout
    assert scan(tmp_path, "id 1234567 end\n").returncode == 0


def test_idscan_passes_a_git_sha_and_a_date(tmp_path):
    sha40 = "0123456789abcdef0123456789abcdef01234567"
    sha64 = sha40 + "89abcdef01234567"
    text = f"{sha40} {sha64} 1.20.30 2026-12-06 2026-12-06T10:11:12.123Z\n"
    assert scan(tmp_path, text).returncode == 0


def test_idscan_passes_rfc5737_addresses(tmp_path):
    ok = "192.0.2.1 198.51.100.7 203.0.113.9 10.1.2.3 172.16.0.1 192.168.1.1 127.0.0.1\n"
    assert scan(tmp_path, ok).returncode == 0
    r = scan(tmp_path, "host 8.8.8.8 up\n")
    assert r.returncode == 1 and ":1: public-ipv4: 8." in r.stdout


def test_idscan_finds_gcp_kinds(tmp_path):
    r = scan(tmp_path, "sa@proj.iam.gserviceaccount.com\nprojects/12345678\nbillingAccounts/x\n")
    assert r.returncode == 1
    for kind in ("gcp-sa", "gcp-path"):
        assert kind in r.stdout
    assert scan(tmp_path, "projects/123 and projects/example\n").returncode == 0


def test_idscan_finds_a_hashed_name_in_any_case(tmp_path):
    r = scan(tmp_path, f"fine\nsome {SYNTHETIC.upper()} here\n")
    assert r.returncode == 1 and ":2: name: ex…" in r.stdout
    assert scan(tmp_path, "nothing banned\n").returncode == 0


def test_idscan_skips_an_allowlisted_finding(tmp_path):
    page = tmp_path / "page.html"
    allow = f"{page}\tlong-number\t{sha('123456789012')}\tsynthetic\n"
    assert scan(tmp_path, "id 123456789012\n", allow).returncode == 0
    other = f"{page}\tlong-number\t{sha('999999999999')}\tsynthetic\n"
    assert scan(tmp_path, "id 123456789012\n", other).returncode == 1


def test_idscan_output_never_prints_the_full_value(tmp_path):
    r = scan(tmp_path, "id 123456789012 and jane@corp.test and " + SYNTHETIC + "\n")
    for secret in ("123456789012", "jane@corp.test", SYNTHETIC):
        assert secret not in r.stdout


def test_idscan_walks_directories_and_skips_binaries(tmp_path):
    (tmp_path / "d").mkdir()
    (tmp_path / "d" / "a.svg").write_text("<t>123456789012</t>", encoding="utf-8")
    (tmp_path / "d" / "b.png").write_bytes(b"\x00\x89PNG 123456789012")
    r = subprocess.run([sys.executable, str(SCRIPT), str(tmp_path / "d")], capture_output=True, text=True, check=False)
    assert r.returncode == 1 and "a.svg:1: long-number" in r.stdout and "b.png" not in r.stdout


def test_idscan_names_file_does_not_ban_the_sites_own_name():
    config = (ROOT / "astro.config.mjs").read_text(encoding="utf-8")
    title = re.search(r"\btitle:\s*['\"]([^'\"]+)['\"]", config).group(1)
    words = re.findall(r"[a-z0-9]+", title.lower())
    assert words
    listed = (ROOT / "tools" / "idscan-names.sha256").read_text(encoding="utf-8")
    assert not [w for w in words if sha(w) in listed]


def test_idscan_skips_excluded_paths(tmp_path):
    (tmp_path / "vendor").mkdir()
    (tmp_path / "vendor" / "a.js").write_text("id 123456789012\n", encoding="utf-8")
    (tmp_path / "b.html").write_text("id 123456789012\n", encoding="utf-8")
    r = subprocess.run(
        [sys.executable, str(SCRIPT), "--exclude", str(tmp_path / "vendor" / "*.js"), str(tmp_path)],
        capture_output=True, text=True, check=False,
    )
    assert r.returncode == 1 and "b.html" in r.stdout and "a.js" not in r.stdout


def test_ids_check_scans_the_built_html():
    recipe = (ROOT / "Makefile").read_text(encoding="utf-8").split("\nids-check:")[1].splitlines()[1]
    assert " dist/" in recipe + " "
    assert not [g for g in recipe.split("--exclude")[1:] if "html" in g.split()[0]]


def excalidraw(*elements):
    return json.dumps({"type": "excalidraw", "version": 2, "elements": list(elements), "files": {}})


def test_idscan_scans_excalidraw_text_fields(tmp_path):
    text = {"type": "text", "text": "mail jane@corp.test", "originalText": "ok", "link": None}
    link = {"type": "rectangle", "link": "mailto:jane@corp.test"}
    r = scan(tmp_path, excalidraw(text, link), name="d.excalidraw")
    assert r.returncode == 1
    assert "d.excalidraw:elements[0].text: email: ja…" in r.stdout
    assert "d.excalidraw:elements[1].link: email: ja…" in r.stdout


def test_idscan_passes_excalidraw_numbers_outside_text(tmp_path):
    el = {"type": "rectangle", "seed": 1234567890, "updated": 1765000000000, "link": None}
    assert scan(tmp_path, excalidraw(el), name="d.excalidraw").returncode == 0


def test_idscan_scans_any_excalidraw_string(tmp_path):
    scene = json.dumps({"type": "excalidraw", "appState": {"name": "jane@corp.test"}, "elements": [], "files": {}})
    r = scan(tmp_path, scene, name="d.excalidraw")
    assert r.returncode == 1 and "d.excalidraw:appState.name: email: ja…" in r.stdout


def test_idscan_passes_an_image_scale_suffix(tmp_path):
    assert scan(tmp_path, "icon@2x.png\na/b/brand@3x.webp\n").returncode == 0


def test_idscan_finds_an_email_next_to_an_image_name(tmp_path):
    r = scan(tmp_path, "icon@2x.png someone@corp.test\n")
    assert r.returncode == 1 and ":1: email: so…" in r.stdout
