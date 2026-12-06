---
title: Principles
description: The design principles of the Lodestar platform, why each exists, and what enforces it.
status: mixed
sidebar:
  order: 2
---

Each principle below says what it means, why it exists, and what enforces it. Where the enforcement isn't built yet, it is marked with its phase.

## One source per fact

Every shared thing has one home: the workflows, the gate rules, the project registry, the deployed state, the cloud.

**Why:** two copies drift apart and then disagree.

**Enforced by:** shared parts that projects use by version, and tests that fail on duplicates. Planned (P2).

## Everything as reviewed code

The cloud, the GitHub settings, the tenants, the policies and the deployed state are all code that goes through review.

**Why:** a click in a console leaves no review and no history.

**Enforced by:** the [infra](https://github.com/lodestar-platform/infra) repository, the organization's rulesets, and a weekly drift check. These are built. Tenants and deployed state as code are Planned (P3).

## Pull, don't push

Each cluster pulls its own state from Git. CI holds no cluster credentials.

**Why:** a leaked CI token can't change a cluster.

**Enforced by:** Argo CD in each cluster, and no deploy identities for projects delivered this way. Planned (P3).

## Keyless by default

Logins from CI to the cloud use short-lived tokens, not stored keys. Long-lived keys exist only where a tool demands them, such as the signing keys Argo CD checks.

**Why:** a key that doesn't exist can't be stolen and never needs rotating.

**Enforced by:** keyless cloud logins from GitHub Actions, and keyless signing in the template's CI, which are built. The template signs its images and charts with cosign and no stored key (Sigstore keyless), and attests their provenance and SBOM with GitHub's attestations. Moving this into the shared workflows, and keeping the few unavoidable keys readable only by those workflows, is Planned (P2).

## Build once, promote many

Environments receive image digests. Nothing is rebuilt between dev, qa and production.

**Why:** production runs exactly what qa tested.

**Enforced by:** promotion that looks images up by their source commit. Planned (P4).

## The cluster verifies what CI claims

**Why:** a compromised pipeline can't certify itself.

**Enforced by:** admission control with Kyverno, which checks each image's signer and its attestations. Planned (P3).

## Isolation per project and trust level

**Why:** a breach of one project stays in that project.

**Enforced by:** separate branches and signing keys per project and trust level, plus namespaces, quotas and network policies. Planned (P3).

## Profiles with a floor

Strictness varies by project. The floor never does.

**Why:** small projects stay cheap to run without becoming unsafe.

**Enforced by:** the gate planner in CI and admission control in the cluster. Planned (P2).

## Same render in every mode and environment

Differences between environments are values, not separate templates.

**Why:** two render paths could validate differently.

**Enforced by:** one shared render step. Planned (P4).

## Deletion is explicit, and data outlives deployments

**Why:** one mistake must not delete everything.

**Enforced by:** a deletion guard before each commit, Argo CD settings, a cluster policy that refuses unmarked deletions, and backups. Planned (P3).

## Revert is a forward commit

**Why:** history is the audit log.

**Enforced by:** revert workflows, and no force-push on the deployment repository. Planned (P4).

## No identifiers in public

**Why:** privacy, and a smaller attack surface.

**Enforced by:** secret scanning and an identifier scan, which are built, plus private environment values and masked render logs. Planned (P4).

## Escape hatches are explicit, reviewed and expiring

**Why:** exceptions shouldn't quietly become the norm.

**Enforced by:** registry overrides that need a written decision record and an expiry date. Planned (P2).

## Test the platform like a product

**Why:** a platform bug hits every project at once.

**Enforced by:** release canaries, drills and restore tests. Planned (P3).
