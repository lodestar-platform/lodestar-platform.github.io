"""tools/pins.tsv: Renovate changes only the version of a row, so its address and checksum must follow by hand."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def stale(text: str) -> list[str]:
    """The tools whose address does not name their version."""
    rows = [line.split("\t") for line in text.splitlines() if line and not line.startswith("#")]
    return [name for name, version, _platform, url, _sha in rows if not url.startswith("uv:") and version.removeprefix("v") not in url]


def test_a_row_with_only_a_new_version_is_refused() -> None:
    row = "pnpm\t12.30.1\tlinux-amd64\thttps://example.com/v12.22.0/pnpm.tar.gz\t0"
    assert stale(row) == ["pnpm"]
    assert stale(row.replace("12.22.0", "12.30.1")) == []


def test_every_address_names_its_version() -> None:
    assert stale((ROOT / "tools/pins.tsv").read_text(encoding="utf-8")) == []


def test_pnpm_is_the_one_package_json_names() -> None:
    rows = dict(line.split("\t")[:2] for line in (ROOT / "tools/pins.tsv").read_text(encoding="utf-8").splitlines() if line and not line.startswith("#"))
    assert f'"packageManager": "pnpm@{rows["pnpm"]}"' in (ROOT / "package.json").read_text(encoding="utf-8")
