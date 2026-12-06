---
title: Repositories
description: The repositories of the Lodestar platform, what each holds, and how they depend on each other.
status: mixed
sidebar:
  order: 1
---

The platform is split into repositories by job. Each shared thing has exactly one home.

## The platform repositories

| Repository | Visibility | Holds | Status |
|---|---|---|---|
| <img src="/brand/infra.svg" alt="" width="24" height="24"> [infra](https://github.com/lodestar-platform/infra) | public | Infrastructure as code with OpenTofu: the cloud foundations, keyless identities, secret containers, and the GitHub settings (organization, repositories, rulesets, environments, Actions policy). Later also the project registry. | Built. The registry is Planned (P3). |
| <img src="/brand/pipelines.svg" alt="" width="24" height="24"> [pipelines](https://github.com/lodestar-platform/pipelines) | public | Reusable workflows and actions, gate profiles and the gate planner, the admission policy built from the profiles, the tenant generator, the Renovate preset, and the template-update workflow. | Planned (P2) |
| <img src="/brand/deploy.svg" alt="" width="24" height="24"> A private deployment repository | private | What runs where: cluster add-ons and policies, tenants with their private values, and each environment's rendered manifests. | Planned (P3) |
| charts | public | A library chart that renders every standard object, and the component charts for tenants and secret stores, released as signed OCI artifacts. | Planned (P2b) |
| <img src="/brand/fullstack-template.svg" alt="" width="24" height="24"> [fullstack_template](https://github.com/lodestar-platform/fullstack_template) | public | The reference service and the project template. | Built. Generating projects from it is Planned (P5). |
| <img src="/brand/lodestar-platform.svg" alt="" width="24" height="24"> [.github](https://github.com/lodestar-platform/.github) | public | The organization profile and the brand icons. | Built |
| <img src="/brand/lodestar-platform.svg" alt="" width="24" height="24"> [lodestar-platform.github.io](https://github.com/lodestar-platform/lodestar-platform.github.io) | public | This documentation site. | Built |
| Project repositories | public unless a project must be private | One per project, generated from the template, with thin CI. | Planned (P5) |

## How changes land

- **`infra`, `fullstack_template` and this site's repository:** a ruleset on `main` requires a pull request, two required checks (`CI OK` and the pull-request title check, which enforces Conventional Commits), and a squash merge. [The organization](/architecture/the-organization/) describes the ruleset.
- **Releases:** `pipelines` and charts will cut versioned releases with release-please. Planned (P2).
- **infra:** CI plans every pull request. Changes are applied only with the platform owner's approval.
- **The deployment repository:** signed commits only. Project branches are written only by the promotion job. Planned (P4).

## Why the deployment repository is private

It holds the real environment values, such as domains. No public repository may hold them. Argo CD reads it with a read-only credential. Planned (P3).

## What depends on what

```mermaid
flowchart LR
  project[Project repositories] -->|call by release tag| pipelines[pipelines]
  project -->|depend on by chart version| charts[charts]
  pipelines -->|releases| charts
  infra[infra: project registry] -->|generator turns entries into tenants| deploy[Private deployment repository]
  pipelines -->|promotion commits rendered manifests| deploy
  deploy -->|pulled by| argo[Argo CD]
```

Diagram: project repositories call `pipelines` by release tag and depend on the shared library chart by version. `pipelines` releases the charts. A generator turns each project's entry in the `infra` registry into tenant files in the private deployment repository. The promotion job in `pipelines` commits rendered manifests there, and Argo CD pulls them. All of these links are planned, in phases P2 to P4.

- Projects call `pipelines` by release tag and depend on the library chart by version. Renovate proposes each bump.
- `pipelines` and charts each pin a released version of the other.
- The deployment repository holds rendered manifests, and add-on charts by version and digest.
- The promotion job reads the project's registry entry and its private values. These are the only places where one repository reads another's latest commit instead of a release.
- This site will pull reference pages from released component versions at build time: workflow inputs, values schemas and gate profiles. Planned (P2).

## Each component's role

| Component | Role | Lives in | Status |
|---|---|---|---|
| App code | The product. The only part that really differs between projects. | Project repository | Built in the template |
| Dockerfiles | Turn code into minimal, non-root, digest-pinned images. | Project repository | Built in the template |
| `project.yaml` | The project's identity, components and deploy mode, in one file. | Project repository | Planned (P2) |
| Task interface (`make ci-*`) | Lets the shared workflows drive any project's tooling. | Project repository | Planned (P2) |
| Project chart | What the project deploys: the library chart plus project-specific templates. | Project repository | Planned (P2b) |
| Library chart | Renders every standard object, with the safety annotations. | charts | Planned (P2b) |
| Component charts | The cluster-side parts of a project: tenant and secret store. | charts | Planned (P2b) |
| Caller workflows | Triggers, permissions and inputs, which GitHub requires in the caller. | Project repository | Planned (P2) |
| Reusable workflows and actions | All CI/CD logic: gates, build, sign, attest, render, promote, revert. | `pipelines` | Planned (P2) |
| Gate profiles and planner | Which gates run and how strictly, per project and context. | `pipelines`, with each project's profile in the registry | Planned (P2) |
| Admission policies | The cluster's own check of signer, evidence and profile, plus the deletion policy. | Generated in `pipelines`, synced from the deployment repository | Planned (P3) |
| Registry | The platform's facts about each project. | infra | Planned (P3) |
| OpenTofu roots and modules | Cloud, identities, secret containers, GitHub settings. | infra | Built |
| Tenants | Each project environment's namespace, quota, network policy, access rules and Argo CD application. | The deployment repository, generated | Planned (P3) |
| Argo CD | Pulls each environment's signed state, applies it, heals drift, reports health. | Each cluster | Planned (P3) |
| Renovate | Proposes every version bump as a pull request. | Hosted app, with a shared preset | Built; the shared preset is Planned (P2) |
| Generator (Copier) | Creates and updates projects. | The template | Planned (P5) |
| release-please | Turns Conventional Commits into release pull requests, tags and changelogs. | Each repository | Built in the template |
| Docs site | The platform's front door and reference. | lodestar-platform.github.io | Built |
