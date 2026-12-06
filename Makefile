# Quality gates, the same as CI. Tools live in ./.tools (make tools).
SHELL := /bin/bash
.DEFAULT_GOAL := help

export PATH := $(CURDIR)/.tools/bin:$(PATH)

.PHONY: help tools secrets actions check

help:
	@printf 'Available Makefile commands:\n'
	@printf '  %-8s %s\n' \
	  help "List these commands (the default)" \
	  tools "Install the pinned toolchain into ./.tools" \
	  check "Run the gates: gitleaks, actionlint, zizmor"

tools:
	@scripts/tools.sh install

secrets:
	@gitleaks git --redact --no-banner .

actions:
	@actionlint
	@zizmor --offline --no-progress .github

check: secrets actions
