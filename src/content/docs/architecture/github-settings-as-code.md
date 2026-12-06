---
title: GitHub settings as code
description: Which GitHub settings are code in infra, what a separate check verifies instead, and how changes are planned, applied and checked for drift.
status: built
sidebar:
  order: 5
---

The organization's GitHub settings are code in the [`github/` root](https://github.com/lodestar-platform/infra/tree/main/github) of `infra`, written for OpenTofu. They were imported from the live settings without changes. [Change a GitHub setting](/runbooks/change-a-github-setting/) is the runbook for changing one.

## What the code manages

- the repositories and their settings;
- the rulesets;
- the environments, with their reviewers and deployment rules;
- Pages;
- the Actions policy of the organization and of each repository;
- the `SETTINGS_AS_CODE` marker on every repository, described in [The organization](/architecture/the-organization/).

No numeric ID, login, e-mail or token is written in the code. The few private inputs are read when the code runs.

## What a check verifies instead

A settings check reads the live settings and prints `OK`, `FAIL` or `SKIP` for each. It covers what the code doesn't manage:

- **The organization's member rules.** OpenTofu's resource for them requires a private contact address, which stays out of CI.
- **The security baseline,** and what it turns on.
- **The merge settings.** They are declared in one file in `github/`. GitHub returns them empty to a read-only caller over its REST API, so the code leaves them alone and the check reads them another way.
- **The template's repository variables.** Their values are private identifiers, so they stay out of Git. The check verifies only that each name exists.
- **Facts that depend on other repositories.** Each ruleset's required checks must match real job names, the environments must have their reviewers, and the template's images must be public.

## Who can change what

- **CI only reads.** It uses a read-only GitHub App, whose key is in the cloud's secret store. CI never applies this root.
- **The platform owner applies,** from their own machine, with a short-lived token limited to the organization. The token is deleted after the apply.

The read-only App can't see everything. A ruleset's bypass list, for example, is returned only to callers who can edit it. The plan labels such a ruleset as not visible to the App, instead of reporting a change, and the check reports `SKIP` for it. The owner's apply verifies it.

## Plans, drift and guards

```mermaid
flowchart LR
  pr[Pull request changes github/] -->|CI| plan[Plan and settings check in the pull request]
  plan -->|review, merge| owner[Owner applies locally with a short-lived token]
  owner --> drift[Weekly drift run]
  drift -->|difference| issue[Drift issue opened]
  drift -->|no difference| closed[Drift issue closed]
```

Diagram: a pull request that changes the `github/` root gets a plan and a settings check from CI. After review and merge, the platform owner applies the change from their own machine with a short-lived token. Every week a drift run plans the root again. If the live settings differ from the code, it opens an issue. If they match, it closes any open drift issue.

- **Plans on pull requests.** A pull request that touches `github/` gets a plan. The summary shows counts and the address of each change, never a value.
- **Weekly drift.** Every week, CI plans the root against the live settings and runs the check. A difference opens or updates one issue, "Drift detected in github". A `FAIL` from the check fails the run. A clean run closes the issue.
- **Destroy guards.** Deleting a repository, a ruleset, an environment, an Actions permission, the marker or a Pages site trips a GitHub destroy guard, with its own switch. The owner's apply runs the same guards with every switch off, so the normal apply can't delete any of these.

The exact commands are in [`infra`'s `github/` README](https://github.com/lodestar-platform/infra/tree/main/github) and its [operations doc](https://github.com/lodestar-platform/infra/blob/main/docs/operations/github-settings.md).
