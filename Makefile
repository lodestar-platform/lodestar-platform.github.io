# Quality gates, the same as CI. Tools live in ./.tools (make tools).
SHELL := /bin/bash
.DEFAULT_GOAL := help

export PATH := $(CURDIR)/.tools/bin:$(PATH)

export PLAYWRIGHT_BROWSERS_PATH := $(CURDIR)/.tools/ms-playwright

.PHONY: help tools secrets actions check docs-install docs-test diagrams docs-build docs-a11y docs-links docs-links-dist test-py idscan

help:
	@printf 'Available Makefile commands:\n'
	@printf '  %-8s %s\n' \
	  help "List these commands (the default)" \
	  tools "Install the pinned toolchain into ./.tools" \
	  check "Run the gates: gitleaks, actionlint, zizmor, pytest" \
	  docs-install "Install the docs site's dependencies (frozen lockfile)" \
	  docs-test "Run the docs site's unit tests" \
	  diagrams "Export diagrams/*.excalidraw to SVG in src/generated/ (needs Chromium)" \
	  docs-build "Build the docs site into dist/" \
	  docs-a11y "Scan the built site with axe (needs docs-build)" \
	  docs-links "Check the docs' relative links and anchors offline (lychee)" \
	  docs-links-dist "Check the built site's links and anchors offline (needs docs-build)" \
	  test-py "Run the workflow tests (pytest, hash-pinned)" \
	  idscan "Scan the sources and the built site for identifiers (needs docs-build)"

tools:
	@scripts/tools.sh install

secrets:
	@gitleaks git --redact --no-banner .

actions:
	@actionlint
	@zizmor --offline --no-progress .github

check: secrets actions test-py

docs-install:
	@pnpm install --frozen-lockfile

docs-test:
	@node --test tests/unit/

# Excalidraw exports offline in Playwright's Chromium; any request outside its local server fails it.
diagrams:
	@node scripts/export-diagrams.mjs

# Excalidraw diagrams export at build time in headless Chromium.
docs-build:
	@pnpm exec playwright install chromium
	@$(MAKE) --no-print-directory diagrams
	@pnpm exec astro build

docs-a11y:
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

test-py: $(VENV)/.stamp
	@$(VENV)/bin/python -m pytest -q tests/python

# The excluded paths are built from dependencies (Starlight, Pagefind), not from this repository's content.
# The content reaches dist/ as HTML, which stays scanned, and src/ is scanned too.
idscan: $(VENV)/.stamp
	@$(VENV)/bin/python scripts/idscan.py --exclude 'dist/_astro/*.js' --exclude 'dist/pagefind/pagefind*' src/ public/ diagrams/ README.md dist/
