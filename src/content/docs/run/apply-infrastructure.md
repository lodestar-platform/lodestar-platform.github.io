---
title: Apply infrastructure
description: How a change to infra's cloud roots goes from a pull request to an applied and verified plan, with the platform owner's approval.
status: built
---

The cloud is code in `infra`'s environment roots, one for the apps cluster and one for production. CI applies a change to them only after the platform owner approves it. The GitHub settings root is applied differently: [Change a GitHub setting](/run/change-a-github-setting/) covers it. The exact commands are in `infra`'s docs, linked from each step.

## The flow

1. **Open a pull request.** CI posts a plan summary to the pull request: counts and the address of each change, never a value. Review it like any change, then merge.
2. **CI plans again on `main`.** The merge starts the apply workflow. It plans each changed root again with the read-only planner and checks the plan against policy guards. The guards catch any delete, a lowered deletion protection, a privileged role grant, and a change to the CI identities. If a guard stops the run, nothing waits for approval.
3. **The owner approves.** The run waits in the root's GitHub environment. The owner compares the summary with the pull request's plan and approves, or rejects. Production then waits five more minutes before it applies. [`infra`'s CI applies doc](https://github.com/lodestar-platform/infra/blob/main/docs/operations/deploy/ci-apply-flow.md#2-approving-a-run-and-reading-the-summary) shows what to check.
4. **CI applies exactly that plan.** A separate apply identity applies the reviewed plan file, and a second plan must then report no changes. The run comments on the merged pull request.

If the apply fails, the run opens an issue, `Apply failed in envs/<root>`, and the next successful apply of that root closes it. A fix goes through the same flow as a new pull request, and so does a rollback, as a revert. [The CI applies doc](https://github.com/lodestar-platform/infra/blob/main/docs/operations/debug.md#6-failures) explains each failure.

## When a guard stops the run

A merge always runs with every guard switched on. If the change is meant, the owner starts the run by hand with only the switch that the guard's hits need. That run then waits for approval like a merge. The [dry runs and switches](https://github.com/lodestar-platform/infra/blob/main/docs/operations/deploy/ci-apply-flow.md#3-dry-runs-and-the-allow-inputs) section has the commands.

A dry run plans and summarises a root without applying anything. Use one before a risky merge, or to see what a root would do now.

## What stays by hand

- **The bootstrap roots,** which hold the state backend and every CI identity, are always applied by hand. So are imports and other one-off steps.
- **Break-glass.** When CI can't apply, the owner first switches CI to plan only, then applies by hand with their own login, following the same runbooks, and opens an issue that says why. A dry run must then report no changes before CI applies again. [`infra`'s README](https://github.com/lodestar-platform/infra/blob/main/README.md#break-glass) has the steps.
