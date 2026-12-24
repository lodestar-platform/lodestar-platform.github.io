---
title: Decisions
description: The platform's architecture decisions so far, one line each, with a link to the decision record where one exists.
status: mixed
---

Each line is one platform decision. Where the template has an architecture decision record (ADR) for it, the line links to it. The template's ADRs explain the context and the alternatives. A decision for a later phase is marked with that phase.

## GitHub and the organization

| Decision | Status | Record |
|---|---|---|
| All platform repositories live in one GitHub organization, `lodestar-platform`. | Built | |
| GitHub is the only forge and CI: GitHub Actions on hosted runners. | Built | [ADR 0001](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0001-github-only.md) |
| The template, `infra` and this site are licensed Apache-2.0. | Built | [ADR 0002](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0002-apache-2-licence.md) |
| Commits use GitHub noreply e-mail addresses, never personal ones. | Built | |
| The `main` rulesets require a pull request and the two required checks, merge by squash, and allow no bypass. | Built | [ADR 0022](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0022-repository-settings-as-a-script.md) |
| Actions are pinned to a full commit SHA and limited to an allow-list, for the whole organization. | Built | |
| One code security baseline, with secret scanning and push protection, is enforced on every public repository. | Built | |
| The organization's GitHub settings are code in `infra`. CI only plans and checks for drift; the platform owner applies them locally. | Built | |
| The template keeps its settings script for people who use it on their own; the `SETTINGS_AS_CODE` marker stops it on the organization's repositories. | Built | [ADR 0022](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0022-repository-settings-as-a-script.md) |
| No identifier is written in a public repository: values are read when code runs, and docs use placeholders. | Built | [ADR 0038](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0038-generic-names-only.md) |
| The template's release images and chart are public packages, and a weekly check keeps them pullable anonymously. | Built | |

## Infrastructure and identities

| Decision | Status | Record |
|---|---|---|
| Platform infrastructure is code in `infra`, with OpenTofu, outside the template. | Built | [ADR 0003](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0003-platform-iac-outside-the-template.md) |
| `infra` is planned on every pull request, checked for drift every week, and applied only with the platform owner's approval. | Built | |
| CI logs in to the cloud without stored keys, bound to immutable IDs so a rename breaks nothing. | Built | [ADR 0021](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0021-keyless-deploys-per-environment.md) |
| OpenBao is the store for app and add-on secrets; on GKE a cloud KMS key will open it. Keys that only CI reads stay in the cloud's secret store. | Key built; store Planned (P3) | |

## Delivery

| Decision | Status | Record |
|---|---|---|
| Images are signed keyless with cosign, and the cluster checks signatures and provenance with Kyverno at admission. | Signing built; admission Planned (P3) | [ADR 0018](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0018-cosign-keyless-and-kyverno-admission.md) |
| Every environment deploys by image digest; images are built once and promoted. | Digests built; promotion Planned (P4) | [ADR 0020](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0020-deploy-by-digest.md) |
| Renovate proposes every version update as a pull request. | Built; the shared preset Planned (P2) | [ADR 0025](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0025-renovate-for-updates.md) |
| Shared CI logic lives in `pipelines`, used by version, with gate profiles above a common floor. | Planned (P2) | |
| Delivery moves to GitOps: Argo CD in each cluster pulls signed, rendered manifests from a private deployment repository. | Planned (P3) | |
| The deployment repository has one branch per project and trust level, each signed by its own key. | Planned (P3) | |
| New projects are generated from the template with Copier. The template's ADR records why it waits until then. | Planned (P5) | [ADR 0039](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/adr/0039-copier-deferred.md) |

## Documentation

| Decision | Status | Record |
|---|---|---|
| The platform's documentation is one public Starlight site, published to GitHub Pages; each repository keeps its own detailed docs. | Built | |
