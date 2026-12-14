---
title: Change a GitHub setting
description: How a change to the organization's GitHub settings goes from a pull request to a clean drift run, and what to do when drift finds a change made by hand.
status: built
---

The organization's GitHub settings are code in `infra`. [GitHub settings as code](/run/github-settings-as-code/) explains what that code covers. This page is the flow for changing a setting. The exact commands are in `infra`'s docs, linked from each step.

## The flow

1. **Edit the code in a pull request.** Change the [`github/` root](https://github.com/lodestar-platform/infra/tree/main/github) of `infra`, in a branch, and open a pull request. Some settings, such as the security baseline, aren't managed by the code: [`infra`'s operations doc](https://github.com/lodestar-platform/infra/blob/main/docs/operations/setup/github-settings-and-export.md) lists them and what the settings check verifies.
2. **Read the plan in the pull request.** CI plans the root and runs the settings check. The summary must show exactly the change you meant. A delete trips the GitHub destroy guard: stop, and find out why.
3. **Review and merge.** The pull request needs its two required checks, and it merges as one squash commit. CI doesn't apply anything.
4. **The platform owner applies, locally.** The owner exports a short-lived token limited to the organization, runs the guarded apply, compares its plan with the one in the pull request, and confirms. Then the token is deleted. [`infra`'s `github/` README](https://github.com/lodestar-platform/infra/tree/main/github) has the commands, under "Applying (owner)".
5. **The next drift run is clean.** The weekly drift run should report no changes and every check `OK`, apart from the checks that `SKIP` by design. To check sooner, the run can be started by hand.

## When drift finds a change made by hand

The drift run opens an issue, "Drift detected in github", when the live settings differ from the code. Someone changed a setting in GitHub's web interface or through the API. Decide whether the change should stay.

- **It should go.** The owner runs the apply. It sets the live settings back to the code.
- **It should stay.** Write it into the code by following the flow above. The plan in the pull request should then show no change for it.

Either way, the next clean drift run closes the issue. Don't close it by hand.

If the drift run fails on a `FAIL` line from the settings check, the setting is one the code doesn't manage, and the line names it. Set it back to what the check expects; [the operations doc](https://github.com/lodestar-platform/infra/blob/main/docs/operations/setup/github-settings-and-export.md) lists what each check verifies.
