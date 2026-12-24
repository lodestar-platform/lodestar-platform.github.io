---
title: Roadmap
description: The phases of the Lodestar platform, and which are done, in progress or planned.
status: mixed
---

The platform is built in phases. Each phase ends with an exit check that must pass before it counts as done. The phases have no dates.

| Phase | What it delivers | Status |
|---|---|---|
| P0 | Move into the organization; rename-safe identities | Done |
| P1 | GitHub settings as code | Done |
| Docs | This documentation site | Done |
| Template 5.0 | A static frontend, identity-free code and the `prod` environment | Done |
| P2 | Shared workflows and gates | In progress |
| P2b | Shared charts | Planned (P2b) |
| P3 | The cluster platform by GitOps | Planned (P3) |
| P4 | App delivery by GitOps | Planned (P4) |
| P5 | Project generator and onboarding | Planned (P5) |
| P6 | A production cluster | Planned (P6) |

## P0: Move and identities

**Status:** done.

All platform repositories moved into the `lodestar-platform` organization. The cloud logins from CI were made rename-safe: they are bound to immutable IDs, not to repository names.

**Exit check:** every repository is in the organization, every CI and release run is green, a rename test passes, and the temporary rules for the move are removed.

## P1: GitHub as code

**Status:** done.

The organization's settings, repositories, rulesets, environments and Actions policy are code in the [infra](https://github.com/lodestar-platform/infra) repository. They were imported from the live settings without changes. A weekly drift check covers them.

**Exit check:** a plan shows no changes; `infra`'s settings script is removed, and the template's script refuses repositories managed as code. The template keeps that script as a setup tool for people who use the template outside this organization.

## Docs: this site

**Status:** done for these pages. It runs alongside the other phases.

This site is live, with its build, checks and publishing in place. Each later phase adds its own pages before it counts as done.

## Template 5.0

**Status:** done.

The template gained a second, static frontend built with Astro. A project's names and hosts moved out of the code. The environment `production` is now `prod`. The template's [upgrade guide](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/upgrade-to-v5.md) takes a 4.x project to 5.0.

## P2: Shared workflows and gates

**Status:** in progress. It started in December 2026. No shared workflow is released yet.

The shared CI logic moves out of the template into [pipelines](https://github.com/lodestar-platform/pipelines). That covers reusable workflows, a task interface, gate profiles and the planner that picks the gates, a shared `CI OK` aggregator, attestations per gate, an admission policy built from the profiles, and a shared Renovate preset.

**Exit check:** the template's CI is made of thin callers and gives the same results as before. It runs the strictest profile, and the policy tests pass.

## P2b: Shared charts

**Status:** Planned (P2b).

A shared library chart and the component charts move out of the template into a new charts repository, released as signed OCI artifacts.

**Exit check:** the extracted charts render exactly what the template rendered before. Golden renders and an upgrade diff run in CI.

## P3: The cluster platform by GitOps

**Status:** Planned (P3).

Argo CD is installed once, then manages itself and every cluster add-on from Git. The add-ons include Kyverno with the generated policies, a policy that guards deletions, backups with Velero, and secrets from OpenBao. Today the secrets are in the cloud's secret store. A trial of OpenBao passed. Kyverno's admission controller runs three replicas, Kyverno's minimum for high availability, spread across nodes with a disruption budget: its webhooks fail closed, so with a single replica a node drain stops every Pod change, an operator's included. The project registry and the tenant generator arrive here, with the signing keys for the private deployment repository.

**Exit check:** every add-on is synced and healthy. The cluster refuses an unsigned image, a commit signed with the wrong key, and an edit made in the GitHub web interface. The recovery drills are recorded, including a backup restore. A node drain under load keeps admissions working.

## P4: App delivery by GitOps

**Status:** Planned (P4).

Promotion, revert, rollback and decommission workflows. The render, validation and deletion-guard steps. Images are built once and promoted through the environments. The template's dev and qa environments move to GitOps first.

**Exit check:** a merge to main reaches dev and qa with no cloud or cluster credentials in GitHub, and a failed post-deploy check reverts by itself.

## P5: Generator and onboarding

**Status:** Planned (P5).

New projects are generated from the template with Copier, and kept up to date by a scheduled update workflow. The first projects are onboarded this way.

**Exit check:** a new project reaches dev by following the onboarding steps.

## P6: A production cluster

**Status:** Planned (P6). It starts when the first project needs production.

A production cluster, set up the same way as in P3, with its own Argo CD, admission policies and backups. Until then, projects run in dev and qa only.

**Exit check:** P3's exit checks pass on the production cluster, and the first production promotion goes through the owner's review.
