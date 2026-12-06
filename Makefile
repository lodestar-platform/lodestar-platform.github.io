# Quality gates, the same as CI. Tools live in ./.tools (make tools).
SHELL := /bin/bash
.DEFAULT_GOAL := help

export PATH := $(CURDIR)/.tools/bin:$(PATH)

export PLAYWRIGHT_BROWSERS_PATH := $(CURDIR)/.tools/ms-playwright

.PHONY: help tools secrets actions check docs-install docs-test docs-build docs-a11y

help:
	@printf 'Available Makefile commands:\n'
	@printf '  %-8s %s\n' \
	  help "List these commands (the default)" \
	  tools "Install the pinned toolchain into ./.tools" \
	  check "Run the gates: gitleaks, actionlint, zizmor" \
	  docs-install "Install the docs site's dependencies (frozen lockfile)" \
	  docs-test "Run the docs site's unit tests" \
	  docs-build "Build the docs site into dist/" \
	  docs-a11y "Scan the built site with axe (needs docs-build)"

tools:
	@scripts/tools.sh install

secrets:
	@gitleaks git --redact --no-banner .

actions:
	@actionlint
	@zizmor --offline --no-progress .github

check: secrets actions

docs-install:
	@pnpm install --frozen-lockfile

docs-test:
	@node --test test/

docs-build:
	@pnpm exec astro build

docs-a11y:
	@pnpm exec playwright install chromium
	@pnpm exec playwright test
