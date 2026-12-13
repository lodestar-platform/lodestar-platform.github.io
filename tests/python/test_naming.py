"""NAMING.md's shared part is the convention's text, copied whole: line 1 carries its version and checksum."""
import hashlib
import re
from pathlib import Path

NAMING = (Path(__file__).resolve().parent.parent.parent / "NAMING.md").read_text(encoding="utf-8").splitlines()
HEADER = re.compile(r"^<!-- lodestar-naming (\d+\.\d+\.\d+) sha256=([0-9a-f]{64}) -->$")


def shared_part():
    start = NAMING.index("<!-- naming:shared:start -->")
    end = NAMING.index("<!-- naming:shared:end -->")
    assert start < end
    return NAMING[start + 1 : end]


def test_naming_line_1_has_a_version_and_a_checksum():
    assert HEADER.match(NAMING[0]), NAMING[0]


def test_naming_shared_part_matches_the_checksum_on_line_1():
    body = "".join(line + "\n" for line in shared_part())
    assert hashlib.sha256(body.encode()).hexdigest() == HEADER.match(NAMING[0]).group(2)


def test_naming_has_one_shared_part_and_one_repository_section():
    assert NAMING.count("<!-- naming:shared:start -->") == 1
    assert NAMING.count("<!-- naming:shared:end -->") == 1
    assert NAMING.count("## This repository") == 1
