---
title: Handle drift
description: What the weekly drift run checks in infra, what its issue means, and how to resolve it.
status: built
---

Drift is a difference between the code and the real resources, caused by a change made by hand or by a provider's default. `infra` checks for it every week.

## What the drift run does

- **When.** Every Monday, and on demand. It plans `main` and never applies anything.
- **What.** Each root in its own job: the apps cluster's root, the production root and the GitHub settings root. Every job only reads, and the GitHub job also runs the settings check.
- **What it reports.** For each root with a difference, it opens or updates one issue, such as "Drift detected in envs/apps". The issue holds the summary only: the address of each resource and its action, never a value.
- **When it is clean.** A run with no changes closes that root's open issue.
- **When it fails.** A plan error fails the job. In the GitHub job, a `FAIL` line from the settings check fails it too.

## Resolve a drift issue

1. **Read the issue.** Each line is a resource that differs from the code. Find out who changed it and why.
2. **Decide whether the change should stay.**
   - **It should go.** Apply the code again. For an environment root, the owner starts `apply.yml` by hand with mode `apply`, then approves its plan, as in [Apply infrastructure](/run/apply-infrastructure/). It sets the resources back to the code.
   - **It should stay.** Write it into the code in a pull request. The plan in the pull request should then show no change for it.
3. **Let the next drift run close the issue.** To check sooner, start the drift run by hand.

For the GitHub settings root, including a `FAIL` from the settings check, follow "When drift finds a change made by hand" in [Change a GitHub setting](/run/change-a-github-setting/).

## Drift in an app's environments

The template has its own optional weekly check that compares each of dev, qa and production with what its latest deployment applied. Its issues are never closed by themselves. The template's [live drift doc](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/ci-cd.md#live-drift) describes it.
