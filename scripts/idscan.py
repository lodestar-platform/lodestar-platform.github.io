#!/usr/bin/env python3
"""Scan text files for identifiers that must not be published.

Usage: idscan.py [--names FILE] [--allow FILE] [--exclude GLOB]... PATH...
Exit 0 when clean; else exit 1 with one `path:line: kind: excerpt` line per finding.
An .excalidraw file is parsed instead: every string value is scanned except random identifiers (SKIP_KEYS),
and a finding reads `path:elements[i].field: kind: excerpt`.
The excerpt keeps only the first two characters of the value.
"""
import argparse
import fnmatch
import hashlib
import ipaddress
import json
import os
import re
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent.parent / "tools"
EMAIL = re.compile(r"[\w.+-]+@(?!\d+x\.(?:png|jpe?g|webp|gif|svg|avif)\b)([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})")
OK_EMAIL = re.compile(r"users\.noreply\.github\.com|example\.(?:com|org|net|invalid)", re.I)
GCP_SA = re.compile(r"[\w.-]+\.iam\.gserviceaccount\.com", re.I)
GCP_PATH = re.compile(r"projects/\d{6,}|billingAccounts/")
# Not an identifier: 40- or 64-hex strings, semvers, ISO dates and timestamps.
EXEMPT = re.compile(
    r"\b(?:[0-9a-fA-F]{64}|[0-9a-fA-F]{40})\b"
    r"|\b\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?"
    r"|\b\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?"
)
LONG = re.compile(r"(?<![\w.#%])\d{8,}\b")  # not a decimal fraction or a hex colour (also URL-encoded)
IPV4 = re.compile(r"(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])")


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def findings(line, names):
    for m in EMAIL.finditer(line):
        if not OK_EMAIL.fullmatch(m.group(1)):
            yield "email", m.group(0)
    for m in GCP_SA.finditer(line):
        yield "gcp-sa", m.group(0)
    for m in GCP_PATH.finditer(line):
        yield "gcp-path", m.group(0)
    for m in LONG.finditer(EXEMPT.sub(lambda e: " " * len(e.group(0)), line)):
        yield "long-number", m.group(0)
    for m in IPV4.finditer(line):
        try:
            if ipaddress.IPv4Address(m.group(0)).is_global:
                yield "public-ipv4", m.group(0)
        except ValueError:
            pass
    for word in re.findall(r"[a-z0-9]+", line.lower()):
        if digest(word) in names:
            yield "name", word


def hashes(path):
    lines = (ln.split("#")[0].strip() for ln in Path(path).read_text(encoding="utf-8").splitlines())
    return {ln for ln in lines if ln}


def allowed(path):
    rows = (ln.split("\t") for ln in Path(path).read_text(encoding="utf-8").splitlines() if ln.strip() and not ln.startswith("#"))
    return [tuple(r[:3]) for r in rows if len(r) >= 3]  # the path is a glob


def files(paths):
    for p in paths:
        if os.path.isdir(p):
            for root, dirs, names in os.walk(p):
                dirs.sort()
                for n in sorted(names):
                    yield os.path.join(root, n)
        else:
            yield p


SKIP_KEYS = {"id", "groupIds", "containerId", "frameId", "elementId", "index"}  # random identifiers, not content


def strings(value, loc):
    """(location, string) for every string in parsed JSON, except under SKIP_KEYS."""
    if isinstance(value, str):
        yield loc, value
    elif isinstance(value, list):
        for i, v in enumerate(value):
            yield from strings(v, f"{loc}[{i}]")
    elif isinstance(value, dict):
        for k, v in value.items():
            if k not in SKIP_KEYS:
                yield from strings(v, f"{loc}.{k}" if loc else k)


def lines(path, data):
    """(location, text) pairs to scan: each line, or each string value of an .excalidraw file."""
    text = data.decode("utf-8", "replace")
    if not path.endswith(".excalidraw"):
        return enumerate(text.splitlines(), 1)
    return strings(json.loads(text), "")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--names", default=TOOLS / "idscan-names.sha256")
    ap.add_argument("--allow", default=TOOLS / "idscan-allow.txt")
    ap.add_argument("--exclude", action="append", default=[], help="fnmatch glob of paths to skip")
    ap.add_argument("paths", nargs="+")
    args = ap.parse_args()
    names, allow = hashes(args.names), allowed(args.allow)
    found = 0
    for path in files(args.paths):
        if any(fnmatch.fnmatchcase(path, g) for g in args.exclude):
            continue
        data = Path(path).read_bytes()
        if b"\0" in data:
            continue
        for n, line in lines(path, data):
            for kind, value in findings(line, names):
                if any(fnmatch.fnmatchcase(path, g) and k == kind and h == digest(value) for g, k, h in allow):
                    continue
                print(f"{path}:{n}: {kind}: {value[:2]}…")
                found += 1
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
