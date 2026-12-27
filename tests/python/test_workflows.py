"""Guards on the workflow files: required jobs, triggers, permissions and pinning."""
import re
from pathlib import Path

import yaml

WF = Path(__file__).resolve().parent.parent.parent / ".github" / "workflows"
# The one workflow that is named by a final tag: its tags cannot be moved or deleted.
SHARED = "lodestar-platform/pipelines/.github/workflows/reusable-baseline.yml"


def load(name):
    doc = yaml.safe_load((WF / name).read_text())
    doc["on"] = doc.pop(True, doc.get("on"))  # YAML reads a bare `on` as True
    return doc


def test_ci_ok_needs_every_docs_job():
    jobs = load("ci.yml")["jobs"]
    names = {j["name"] for j in jobs.values()}
    assert {"Docs site (build and axe)", "Doc links (lychee)", "Tests (pytest)", "Identifier scan", "CI OK"} <= names
    others = set(jobs) - {"ci-ok"}
    assert set(jobs["ci-ok"]["needs"]) == others
    assert len(others) == 6


def test_pages_workflow_runs_only_on_push_to_main_and_weekly():
    on = load("pages.yml")["on"]
    assert set(on) == {"push", "schedule"}
    assert on["push"]["branches"] == ["main"]
    assert len(on["schedule"]) == 1 and len(on["schedule"][0]["cron"].split()) == 5


def test_deploy_job_has_only_contents_read_pages_write_id_token_write():
    doc = load("pages.yml")
    assert doc["permissions"] == {}
    deploy = doc["jobs"]["deploy"]
    assert deploy["name"] == "Deploy to GitHub Pages"
    assert deploy["environment"]["name"] == "github-pages"
    assert deploy["permissions"] == {"contents": "read", "pages": "write", "id-token": "write"}
    writers = [k for k, j in doc["jobs"].items() if "issues" in j.get("permissions", {})]
    assert writers == ["links"]


def test_actions_are_pinned_by_sha():
    for f in WF.glob("*.yml"):
        for line in f.read_text().splitlines():
            m = re.search(r"uses:\s*(\S+)", line)
            if m and m.group(1).startswith(SHARED + "@"):
                assert re.fullmatch(r"v\d+\.\d+\.\d+", m.group(1).partition("@")[2]), f"{f.name}: {line.strip()}"
            elif m and not m.group(1).startswith("./"):
                assert re.search(r"@[0-9a-f]{40}$", m.group(1)), f"{f.name}: {line.strip()}"
                assert re.search(r"# v\d", line), f"{f.name}: no version comment: {line.strip()}"


def test_run_steps_hold_no_expression():
    def runs(node):
        if isinstance(node, dict):
            for k, v in node.items():
                if k == "run":
                    yield v
                else:
                    yield from runs(v)
        elif isinstance(node, list):
            for v in node:
                yield from runs(v)

    for f in WF.glob("*.yml"):
        for r in runs(yaml.safe_load(f.read_text())):
            assert "${{" not in r, f"{f.name}: {r}"


def test_repository_tracks_no_bytecode():
    import subprocess

    files = subprocess.run(["git", "ls-files"], cwd=WF, capture_output=True, text=True, check=True).stdout.splitlines()
    assert not [f for f in files if f.endswith(".pyc") or "__pycache__/" in f]


def test_issue_step_requires_a_report():
    steps = load("pages.yml")["jobs"]["links"]["steps"]
    run = next(s for s in steps if s.get("name") == "Open or update the issue")["run"]
    assert '-s "$RUNNER_TEMP/report.md"' in run
    assert run.index('-s "$RUNNER_TEMP/report.md"') < run.index("gh issue")


def test_docs_job_checks_the_built_sites_links():
    runs = " ".join(s.get("run", "") for s in load("ci.yml")["jobs"]["docs"]["steps"])
    assert "docs-links-dist" in runs
    assert runs.index("docs-build") < runs.index("docs-links-dist")


def test_links_job_closes_the_issue_when_links_pass():
    steps = load("pages.yml")["jobs"]["links"]["steps"]
    by_name = {s.get("name"): s for s in steps}
    close = by_name["Close the issue when links pass"]
    assert close["if"] == "steps.lychee.outputs.code == '0'"
    assert "${{" not in close["run"]
    assert "gh issue close" in close["run"]
    assert "GITHUB_RUN_ID" in close["run"]
    for name in ("Open or update the issue", "Close the issue when links pass"):
        run = by_name[name]["run"]
        assert ".title == $title" in run


def test_every_pin_is_installed_by_tools_or_tools_shell():
    root = WF.parent.parent
    pins = {l.split("\t")[0] for l in (root / "tools/pins.tsv").read_text().splitlines() if l and l[0] != "#"}
    mk = (root / "Makefile").read_text()
    listed = set()
    for var in ("TOOLS_BASE", "TOOLS_SHELL"):
        listed |= set(re.search(rf"^{var} := (.*)$", mk, re.M).group(1).split())
    assert pins == listed


def test_only_the_repo_job_installs_the_shell_tools():
    for name in ("ci.yml", "pages.yml"):
        for job, body in load(name)["jobs"].items():
            runs = " ".join(s.get("run", "") for s in body.get("steps", []))
            assert ("scripts-tools" in runs) == (name == "ci.yml" and job == "repo"), (name, job)
