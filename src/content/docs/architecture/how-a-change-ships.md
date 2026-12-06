---
title: How a change ships
description: How a change will travel from a pull request to a running cluster, through a signed deployment repository.
status: planned
sidebar:
  order: 3
---

This page describes delivery by GitOps, which is planned. The cluster side is Planned (P3) and app delivery is Planned (P4). Until then, the template's own CI builds, signs and deploys its images.

## The path of one change

```mermaid
flowchart TD
  pr[Pull request in an app repository] -->|gates pass, merge| build[Build, sign and attest once]
  build -->|promote| commit[Signed commit of rendered manifests]
  commit --> nonprod[Project branch: dev and qa]
  nonprod -->|Argo CD pulls and checks the signature| dev[dev, then qa]
  tag[Release tag and the owner's review] -->|same digests| prodcommit[Project branch: production]
  prodcommit -->|Argo CD pulls and checks the signature| prod[production]
```

Diagram: a pull request in an app repository must pass its gates before it merges. The merge builds the images once, signs them and attests them. A promotion commits the rendered manifests, signed, to the project's dev and qa branch of the deployment repository. Argo CD pulls that branch, checks the commit's signature, and deploys to dev, then to qa. For production, a release tag and the platform owner's review promote the same image digests to the project's production branch, which Argo CD deploys the same way.

## The deployment repository

A private repository holds what runs where. It has one branch per trust level, and each branch accepts commits signed only by the keys for that level. [Identities and keys](/architecture/identities-and-keys/) describes the keys.

- **The platform branch** holds each cluster's bootstrap, its add-ons and its tenants. The add-ons include Argo CD itself, Kyverno with the generated policies, a deletion policy, External Secrets and backups. A tenant is one project environment's namespace, quota, network policy, access rules and Argo CD application. Only the platform owner's key signs this branch.
- **A project's non-production branch** holds the rendered manifests for dev and qa, one folder per environment. Each folder also has a release file that records the image digests, the chart version and the source commit. The project's bot key signs it.
- **A project's production branch** holds the same for production. The project's production key signs it.

## Why one branch per trust level

Argo CD checks the signature of the newest commit on the branch it tracks. With one branch per project and trust level, the rule "this key may change this" is exact. Folders separate the environments within a trust level.

## Why rendered manifests

The promotion job renders the chart and commits the resulting objects, not the chart.

- Reviewers and the deletion guard see the exact objects that will be applied.
- Every delivery mode renders the same way.
- Argo CD runs no Helm.

Argo CD's own hydrator feature may replace this render step once it and its commit signing are stable.

## Project branches are machine-written

After a first commit signed by the platform owner, only the promotion job commits to a project's branches, signed with that environment's key. People change a deployment through the app repository's values or the project registry, never on these branches.

## Bootstrap

The platform owner installs Argo CD once per cluster with a pinned install script. From then on, Argo CD manages itself and every add-on from the platform branch. Renovate proposes add-on updates, and the owner signs and merges them.

## If a branch is deleted or force-pushed

- Argo CD keeps the last applied state and raises an alert.
- A nightly job backs up every branch.
