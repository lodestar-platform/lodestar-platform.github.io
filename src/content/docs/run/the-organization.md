---
title: The organization
description: What the lodestar-platform GitHub organization holds, the rules its repositories follow, and the marker that protects settings kept as code.
status: built
---

All platform repositories live in the [`lodestar-platform`](https://github.com/lodestar-platform) GitHub organization. [Repositories](/run/repositories/) lists them and what each holds.

The organization's settings are code in `infra`. [GitHub settings as code](/run/github-settings-as-code/) explains how that code is planned, checked and applied.

## Rules for the organization

- Every member must use two-factor authentication.
- Members get no access to a repository by default.
- Members can't change a repository's visibility or delete a repository.

## Rulesets on `main`

`infra`, `fullstack_template` and this site's repository each have a ruleset on `main`:

- every change arrives by pull request;
- two checks must pass: `CI OK`, and the pull-request title check, which enforces Conventional Commits;
- merges are squash merges, so each pull request becomes one commit on `main`;
- no force-push, and the branch can't be deleted;
- nobody bypasses it, the organization's owner included.

The template also has a ruleset on its release tags: only the release App may create or move a `v*` tag.

The template's `prod` environment needs a reviewer's approval and accepts only `v*` tags. It is code in [`infra`](https://github.com/lodestar-platform/infra/blob/main/github/repositories.tf).

## Actions: an allow-list, pinned by SHA

- Workflows may use only the actions on an allow-list, which is the same for every repository.
- Every action must be pinned to a full commit SHA, not a tag. This is on for the whole organization, so a new repository gets it too.
- The default workflow token is read-only, and workflows can't approve pull requests.

Renovate proposes each pin bump as a pull request.

## The security baseline

One code security configuration is enforced on every public repository and is the default for new ones. It turns on:

- the dependency graph, Dependabot alerts and Dependabot security updates;
- private vulnerability reporting;
- secret scanning, with push protection, so a push that contains a known secret format is refused.

The weekly settings check verifies that the baseline is still attached and still turns all of these on.

## Commit e-mails

Commits use GitHub's noreply address, never a personal e-mail. GitHub refuses a push whose commits would expose a private address. [`infra`'s operations doc](https://github.com/lodestar-platform/infra/blob/main/docs/operations/operate.md#132-the-github-noreply-address) shows how to set the address.

## The `SETTINGS_AS_CODE` marker

The [template](https://github.com/lodestar-platform/fullstack_template) ships a settings script, so that people who use the template on their own can set up their repository in one step. [The template's ADR 0022](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0022-repository-settings-as-a-script.md) explains it.

In this organization, the settings are managed by `infra` instead, and running the script there would overwrite them. So `infra` sets the Actions variable `SETTINGS_AS_CODE=true` on every repository in the organization. The script refuses to apply where the marker is set, and it also refuses if it can't read the marker. Its dry run still works.
