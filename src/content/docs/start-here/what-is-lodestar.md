---
title: What is Lodestar
description: What the Lodestar platform is for, and how its parts fit together.
status: mixed
sidebar:
  order: 1
---

Lodestar is a platform for software projects. Every project on it is built, checked, signed and delivered the same way.

Some of it is built today and some is planned. Planned parts are marked with the phase that delivers them, such as Planned (P2). The [roadmap](/start-here/roadmap/) lists the phases.

## What it is for

- **One set of rules.** What a change must pass to ship is written in one place. The cluster enforces the same rules, so a project can't skip them.
- **Small onboarding.** Adding a project is a small entry in a registry, not a copy of workflows and settings. Planned (P5).
- **Shared parts change by version.** A fix to a shared workflow or chart reaches each project as a reviewed version bump, never as a hand copy. Planned (P2).
- **Strictness per project, with a floor.** Important projects run at the strictest level. Smaller ones may run lighter, but never below a floor that every project meets. Planned (P2).
- **Built to hold with more people.** It is built to a standard that still holds if more people join.

## What is built today

- The `lodestar-platform` GitHub organization.
- Its GitHub settings and rulesets, kept as code and checked for drift every week.
- The [infra](https://github.com/lodestar-platform/infra) repository: infrastructure as code with OpenTofu. Every pull request shows a plan, drift is checked weekly, and changes are applied only with the platform owner's approval.
- The [project template](https://github.com/lodestar-platform/fullstack_template), from which projects start.
- This documentation site.

## The parts at a glance

```mermaid
flowchart TD
  dev([Developer]) -->|pull request| app[App repository, generated from the template]
  app -->|calls shared workflows by version| pipelines[pipelines: shared workflows and gates. Planned P2]
  pipelines -->|build, scan, sign, attest| registry[(Container registry: images and charts)]
  pipelines -->|signed commit of rendered manifests| deploy[Private deployment repository. Planned P4]
  deploy -->|pulled by| argo[Argo CD in each cluster. Planned P3]
  argo -->|admission checks signer and evidence| cluster[Cluster environments: dev, qa, production]
  infra[infra: cloud, identities, GitHub settings, project registry] -.->|project registry feeds| deploy
```

Diagram: a developer opens a pull request in an app repository that was generated from the template. The app repository calls the shared workflows in `pipelines` by version. Those workflows build, scan, sign and attest images and charts, and store them in a container registry. They then commit the rendered manifests, signed, to a private deployment repository. Argo CD in each cluster pulls from that repository, and admission control checks each image's signer and evidence before it runs in dev, qa or production. The `infra` repository holds the cloud, the identities, the GitHub settings and the project registry, which feeds the deployment repository. Everything after the app repository is planned, in phases P2 to P4.

## The repositories

- **App repositories** hold a project's code, its Dockerfiles, a thin chart, its environment values and thin caller workflows. They are generated from the <img src="/brand/fullstack-template.svg" alt="" width="24" height="24"> [template](https://github.com/lodestar-platform/fullstack_template). Generating new projects is Planned (P5).
- <img src="/brand/pipelines.svg" alt="" width="24" height="24"> **[pipelines](https://github.com/lodestar-platform/pipelines)** will hold the shared workflows and actions, the gate profiles, the admission policy built from those profiles, and the Renovate preset. Planned (P2).
- <img src="/brand/deploy.svg" alt="" width="24" height="24"> **A private deployment repository** will hold what runs where: cluster add-ons, tenants and each environment's rendered manifests. It is private because it holds the real environment values. Planned (P3).
- **charts** will hold the shared library chart and the component charts, released as signed OCI artifacts. Planned (P2b).
- <img src="/brand/infra.svg" alt="" width="24" height="24"> **[infra](https://github.com/lodestar-platform/infra)** holds the cloud foundations, the keyless identities and the GitHub settings as code. It will also hold the project registry. Planned (P3).
- <img src="/brand/lodestar-platform.svg" alt="" width="24" height="24"> **[.github](https://github.com/lodestar-platform/.github)** holds the organization profile and the brand icons.
- <img src="/brand/lodestar-platform.svg" alt="" width="24" height="24"> **[lodestar-platform.github.io](https://github.com/lodestar-platform/lodestar-platform.github.io)** is this site.

[Repositories](/architecture/repositories/) has the detail.

## One change, end to end

This is how a change will ship once the delivery phases are done. Planned (P4).

1. A pull request in an app repository runs the floor gates plus the gates of the project's profile.
2. The merge builds the images and the chart once, signs and attests them, and promotes them to dev.
3. The promotion verifies and renders the manifests, validates them, and commits them, signed, to the deployment repository.
4. Argo CD pulls the commit, checks its signature, runs the database migration, syncs and runs smoke tests. Admission control checks every image's signer and evidence.
5. qa follows by itself. Production follows a release tag, after the platform owner's review, with the same image digests.
6. A failed deploy reverts by itself.

[How a change ships](/architecture/how-a-change-ships/) has the detail.

## What it is not

- It is not a multi-cluster fleet manager.
- It has no developer portal.
- It does not do progressive delivery (canary or blue-green rollouts) yet.
- The public template does not require this platform. Anyone can use the template on its own.
