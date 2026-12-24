---
title: What you get
description: What a project on Lodestar gets today from the template, and what the platform adds later.
status: mixed
---

A project on Lodestar starts from the [project template](https://github.com/lodestar-platform/fullstack_template). Today the template carries everything itself. Later, the shared parts move into the platform and each project uses them by version.

## Today, from the template

- **A service to build on.** A backend and a frontend, each built into its own image, with a Helm chart and values for dev, qa and prod. The frontend is Next.js (`frontend-nextjs`) or a static Astro site (`frontend-astro`). A project uses one of them, or none for an API alone. The template's [frontend guide](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/frontend-choice.md) helps choose.
- **Names outside the code.** A project's names and hosts live in `project.yaml` and the values, not in the code.
- **Checks on every pull request.** Two required checks gate every merge. [Checks and gates](/build/checks-and-gates/) lists what runs. You can [replay a CI job locally](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/ci-cd.md#replay-a-ci-job-locally) with `make ci-replay`.
- **Signed images.** Images are built only on `main` and release tags, scanned, then signed with no stored key and attested. [Keyless signing](/build/keyless-signing/) explains how, and how to verify one.
- **Releases from pull request titles.** Conventional Commit titles drive the versions and the changelog, and the template's release tag deploys to `prod` after a reviewer approves, when deploys are switched on. On Lodestar a project runs in dev and qa only until the platform's [production cluster](/start-here/roadmap/#p6-a-production-cluster) arrives, Planned (P6). [Ship a change](/build/ship-a-change/) walks through it.
- **A guard for the database.** A deploy stops if it would lose the database volume.
- **Updates as pull requests.** Renovate proposes every version update.
- **Weekly checks after release.** The deployed images are scanned again every week, and an optional check compares each environment with what was deployed to it.

## Later, from the platform

- Shared workflows, used by version, and gate profiles with a floor that every project meets. Planned (P2).
- Shared charts. Planned (P2b).
- Delivery by GitOps: images are promoted by digest, and each cluster pulls its own state. Planned (P4). [How a change ships](/build/how-a-change-ships/) describes it.
- New projects generated from the template and onboarded with a registry entry. Planned (P5). [Start a project](/build/start-a-project/) describes it.
- A production cluster. Planned (P6).
