# Quality gates, the same as CI. Tools live in ./.tools (make tools).
SHELL := /bin/bash
.DEFAULT_GOAL := help

export PATH := $(CURDIR)/.tools/bin:$(PATH)

# make tools installs TOOLS_BASE (what every CI job and pages.yml download); the shell tools come with scripts-tools.
TOOLS_BASE := gitleaks python actionlint zizmor node pnpm lychee
TOOLS_SHELL := shellcheck shfmt bats

export PLAYWRIGHT_BROWSERS_PATH := $(CURDIR)/.tools/ms-playwright

# Old target name=new target name. Each old name keeps working until 2027-01-15 (see the end of this file).
RENAMED := secrets=secrets-check actions=actions-check idscan=ids-check docs-test=unit-test docs-a11y=e2e-test test-py=python-test diagrams=diagrams-render
old_of = $(firstword $(subst =, ,$(1)))
new_of = $(lastword $(subst =, ,$(1)))

.PHONY: help tools scripts-tools check test secrets-check actions-check ids-check docs-install docs-build docs-links docs-links-dist \
  unit-test e2e-test python-test scripts-lint scripts-test scripts-check diagrams-render $(foreach r,$(RENAMED),$(call old_of,$(r)))

help:
	@printf 'Available Makefile commands:\n'
	@printf '  %-16s %s\n' \
	  help "List these commands (the default)" \
	  tools "Install the pinned toolchain into ./.tools (not the shell tools)" \
	  scripts-tools "Install the pinned shell tools (shellcheck, shfmt, bats)" \
	  check "Run the gates: secrets-check, actions-check, python-test, scripts-check" \
	  test "Run every suite: unit-test, python-test, e2e-test (e2e-test needs docs-build)" \
	  secrets-check "Scan the repository history for secrets (gitleaks)" \
	  actions-check "Lint the workflows (actionlint, zizmor)" \
	  ids-check "Scan the sources and the built site for identifiers (needs docs-build)" \
	  docs-install "Install the docs site's dependencies (frozen lockfile)" \
	  unit-test "Run the docs site's unit tests (node)" \
	  e2e-test "Run the Playwright tests, axe included, on the built site (needs docs-build)" \
	  python-test "Run the workflow and script tests (pytest, hash-pinned)" \
	  scripts-lint "Lint scripts/*.sh and tests/*.bats: shellcheck, then shfmt -d (never rewrites)" \
	  scripts-test "Run the shell script tests (bats, tests/*.bats)" \
	  scripts-check "Run scripts-lint and scripts-test" \
	  diagrams-render "Export diagrams/*.excalidraw to SVG in src/generated/ (needs Chromium)" \
	  docs-build "Build the docs site into dist/" \
	  docs-links "Check the docs' relative links and anchors offline (lychee)" \
	  docs-links-dist "Check the built site's links and anchors offline (needs docs-build)"
	@printf '\nRenamed (until 2027-01-15):\n'
	@printf '  %-16s %s\n' $(foreach r,$(RENAMED),$(call old_of,$(r)) "make $(call new_of,$(r))")

tools:
	@scripts/tools.sh install $(TOOLS_BASE)

scripts-tools:
	@scripts/tools.sh install $(TOOLS_SHELL)

secrets-check:
	@gitleaks git --redact --no-banner .

actions-check:
	@actionlint
	@zizmor --offline --no-progress .github

check: secrets-check actions-check python-test scripts-check

test: unit-test python-test e2e-test

docs-install:
	@pnpm install --frozen-lockfile

unit-test:
	@node --test tests/unit/

# Excalidraw exports offline in Playwright's Chromium; any request outside its local server fails it.
diagrams-render:
	@node scripts/export-diagrams.mjs

# Excalidraw diagrams export at build time in headless Chromium.
docs-build:
	@pnpm exec playwright install chromium
	@$(MAKE) --no-print-directory diagrams-render
	@pnpm exec astro build

e2e-test:
	@pnpm exec playwright install chromium
	@pnpm exec playwright test

# Site links (/start-here/roadmap/) resolve to their source files through the .md and .mdx fallbacks.
# /brand/ icons live in public/, outside this root: docs-links-dist and tests/unit/brand.test.mjs check them.
docs-links:
	@lychee --offline --no-progress --config lychee.toml --fallback-extensions md,mdx --exclude '/src/content/docs/brand/' --root-dir "$(CURDIR)/src/content/docs" 'src/content/**/*.md' 'src/content/**/*.mdx' README.md

docs-links-dist:
	@lychee --offline --no-progress --config lychee.toml --index-files index.html --root-dir "$(CURDIR)/dist" 'dist/**/*.html'

# pytest and PyYAML install from hash-pinned tools/requirements/test.txt into their own venv.
VENV := .tools/uv-tools/test

$(VENV)/.stamp: tools/requirements/test.txt
	@uv venv --clear --quiet --python "$$(uv python find --managed-python 3.13)" $(VENV) \
	  && uv pip install --quiet --python $(VENV)/bin/python --require-hashes --no-deps -r tools/requirements/test.txt \
	  && touch $@

python-test: $(VENV)/.stamp
	@$(VENV)/bin/python -m pytest -q tests/python

# shellcheck and shfmt cover the scripts and the bats files (shfmt reads bats with -ln bats).
scripts-lint: scripts-tools
	@shellcheck scripts/*.sh tests/*.bats
	@shfmt -d -i 2 -ci scripts/*.sh
	@shfmt -ln bats -d -i 2 -ci tests/*.bats

scripts-test: scripts-tools
	@bats tests/*.bats

scripts-check: scripts-lint scripts-test

# The excluded paths are built from dependencies (Starlight, Pagefind), not from this repository's content.
# The content reaches dist/ as HTML, which stays scanned, and src/ is scanned too.
ids-check: $(VENV)/.stamp
	@$(VENV)/bin/python scripts/idscan.py --exclude 'dist/_astro/*.js' --exclude 'dist/pagefind/pagefind*' src/ public/ diagrams/ README.md dist/

# The old names: print one line to stderr, then run the new target. Delete this block after 2027-01-15.
define renamed
$(1):
	@echo '⚠ make $(1) is now make $(2); $(1) stops working on 2027-01-15' >&2
	@$$(MAKE) --no-print-directory $(2)
endef
$(foreach r,$(RENAMED),$(eval $(call renamed,$(call old_of,$(r)),$(call new_of,$(r)))))
