---
title: Start a project
description: How a new project will be generated from the template and onboarded to the platform.
status: planned
---

Generating and onboarding projects is Planned (P5). It builds on the project registry and the tenants, which are Planned (P3). This page describes the planned flow.

## The planned steps

1. **Generate the repository.** A new project is generated from the template with Copier. Planned (P5).
2. **Add the project to the registry.** The registry in `infra` holds the platform's facts about each project. Adding a project is one small entry there, not a copy of workflows and settings. Planned (P5).
3. **The platform owner reviews the tenants.** A generator turns the entry into tenants in a private deployment repository: each environment's namespace, quota, network policy, access rules and Argo CD application. They change nothing until the platform owner signs and merges them. Planned (P3).
4. **The project's signing keys are created.** A script creates them when the project is onboarded. [Identities and keys](/run/identities-and-keys/) describes them. Planned (P3).
5. **Ship the first change to dev.** From here, [Ship a change](/build/ship-a-change/) applies. The exit check of the phase is that a new project reaches dev by following these steps.

## Staying up to date

A scheduled workflow opens pull requests that bring the template's updates into each generated project. It never merges them. Planned (P5).

## Until then

A project starts as a copy of the template and is adapted with its own script. The template's [adaptation guide](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adaptation.md) covers that, and its [upgrade guide](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/template-upgrades.md) explains how a copy takes in later template releases. A 4.x copy follows the [upgrade guide to 5.0](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/upgrade-to-v5.md). The template's [ADR 0039](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0039-copier-deferred.md) records why Copier waits until then.
