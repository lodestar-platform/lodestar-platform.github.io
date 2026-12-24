---
title: Ship a change
description: The steps from a branch to a release, as the template's CI runs them today.
status: mixed
---

This is how a change ships today, through the template's own CI. Delivery by GitOps replaces the deploy steps later: [How a change ships](/build/how-a-change-ships/) describes it, and it is Planned (P4). The exact commands are in the template's docs, linked from each step.

## The steps

1. **Change the code in a branch, and check it locally.** The template's [developer guide](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/developer-guide.md) lists the local checks and tests. `make ci-replay JOB=backend/lint` [replays a CI job on your computer](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/ci-cd.md#replay-a-ci-job-locally).
2. **Open a pull request with a Conventional Commit title.** The repository merges by squash, so the title becomes the commit on `main`, and the release version is worked out from it. A breaking change needs the `!`. The template's [releasing guide](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/releasing.md#pull-request-titles) has the rules. For example:

   ```text
   feat(api): add an export endpoint
   ```

3. **Get the two required checks green.** [Checks and gates](/build/checks-and-gates/) lists what they cover. A pull request never builds, pushes, signs or deploys a release image.
4. **Review and merge.** The merge to `main` starts a release run. It builds the images, scans them, signs and attests them, and deploys them by digest to dev, then to qa, when the repository's deploys are switched on. The template's [deploy chain](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/ci-cd.md#deploy-chain) describes the switches.
5. **Merge the release pull request.** release-please keeps one release pull request open, with the next version and the changelog. Merging it creates the release tag and a draft release.
6. **Approve production, then publish.** In the template, the tag's run deploys to `prod` after the `prod` environment's reviewer approves, when deploys are switched on. On Lodestar a project runs in dev and qa only until the platform's [production cluster](/start-here/roadmap/#p6-a-production-cluster) arrives, Planned (P6). The release's files are attached to the draft, and you publish it by hand. The template's [releasing guide](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/releasing.md#creating-a-release) has the steps.

## Later

The same steps will run from shared workflows in `pipelines`, called by version. Planned (P2). The deploy steps become a signed promotion to a private deployment repository, which each cluster pulls. Planned (P4).
