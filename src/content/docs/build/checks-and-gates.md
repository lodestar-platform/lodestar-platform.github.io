---
title: Checks and gates
description: The checks a change must pass in the template's CI, which of them block, and the gates the platform adds later.
status: mixed
---

This is the list of checks a change meets in the template's CI today. The template's [CI/CD doc](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/ci-cd.md#advisory-vs-blocking) has every job and its exact rule.

## The two required checks

- **`CI OK`** fails unless every blocking job passed. A job that its path filter skips on a pull request doesn't fail it.
- **`PR title (Conventional Commits)`** checks the pull request's title.

## Blocking on every pull request

| Area | Checks |
|---|---|
| Backend | Formatting, lint and strict types; unit tests on two Python versions; integration and end-to-end tests |
| Frontend | Lint, formatting and types; the build; unit and integration tests; an accessibility scan |
| Chart | Chart lint, render with every values file, and schema validation of every render; the chart installed and upgraded in a real cluster |
| Images | Each image built locally and its structure checked; Dockerfile lint |
| Security | Code scanning, dependency review and secret scanning |
| Repository | Shell lint, the docs' links, the admission policy tests, workflow hardening and pinned tool checksums |
| API | No breaking API change without the `breaking-change` label |
| Docs site | The site's build and accessibility scan |

## Blocking on `main` and release tags

The release checks run only where images are built and pushed, so never on a pull request.

- Each pushed image's digest is checked against its build.
- The structure checks run again on the pushed image.
- A vulnerability scan blocks on any vulnerability of high severity or worse that has a fix.
- The signature is verified right after signing. [Keyless signing](/build/keyless-signing/) describes it.

The live test suite, which runs the whole stack, also blocks on `main` and tags. On a pull request it is advisory.

## Advisory

These report findings as warnings and never block: further dependency and package scans, infrastructure-as-code scans, a licence check, a dynamic scan of the backend after a release, and a performance audit of the frontend.

## A guard at deploy

Before a deploy upgrades a running release, it compares what runs with what it would apply. It stops when the release would lose its database volume. The template's [operations runbook](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/operations-runbook.md) covers removing one on purpose.

## Replay a job locally

`make ci-replay JOB=backend/lint` runs one CI job on your computer, in Docker. Not every job can be replayed. The template's [CI/CD doc](https://github.com/lodestar-platform/fullstack_template/blob/main/wiki/ci-cd.md#replay-a-ci-job-locally) has the details.

## Gates the platform adds later

- Gate profiles and a planner that picks the gates for each project, above a floor that every project meets. The floor, a short list of gates, is decided but not built yet. Planned (P2).
- An attestation for each gate, and an admission policy built from the profiles. Planned (P2).
- The cluster's own check of each image's signer and evidence at admission. Planned (P3).
