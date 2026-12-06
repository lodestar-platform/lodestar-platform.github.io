---
title: Identities and keys
description: Which identities the platform uses, what each can and cannot do, and where the few keys live.
status: mixed
sidebar:
  order: 2
---

The platform avoids stored secrets. CI logs in to the cloud with short-lived tokens. The few keys that must exist are kept in the cloud's secret store, and only the shared workflows can read them.

## Cloud logins from CI

GitHub Actions logs in to the cloud without a stored key. GitHub issues a short-lived token for the job, and the cloud trusts that token only if it matches strict conditions.

### Rename-safe by design

A login is bound to the repository's immutable ID and, where there is one, the GitHub environment the job runs in. It is not bound to the repository's name or the owner's name. Renaming or moving a repository therefore breaks no login.

The conditions also check which workflow file is running, and that it is the calling repository's own file. A branch can't borrow another repository's workflow to get its access.

A rename test proves this. Each repository that carries an identity is renamed, its checks run, and it is renamed back. It passed when the repositories moved into the organization.

### The infra identities (built)

- **A read-only planner.** CI uses it to show a plan on every pull request and to check for drift every week. It can read the cloud, but it can't change anything.
- **A separate apply identity.** It can change the cloud. It is used only with the platform owner's approval: either the owner runs the apply from their own machine with a short-lived login, or CI runs it in a protected environment where the owner approves each run.

## GitHub Apps

A GitHub App is a narrow identity with only the rights it is given. Each one below does one job.

- **A read-only settings reader.** CI uses it to plan the GitHub settings and check them for drift. It can't change any setting. Built.
- **A release App.** It lets release-please open release pull requests and create tags. Built.
- **A promoter.** It can push to the deployment repository and read the deployment status, but it can't sign commits. Its key is in the cloud's secret store, and only the shared promotion workflows, at a final release tag, can read it. A project's own workflow can never obtain it. Planned (P4).
- **An Argo CD reader.** It lets Argo CD read the deployment repository and report commit statuses. It can't write code. Planned (P3).
- **A tenant writer.** It lets the tenant generator push proposed tenant changes. They change nothing until the platform owner signs and merges them. Planned (P3).
- **A template updater.** It opens pull requests that bring the template's updates into generated projects. It never merges. Planned (P5).

Renovate runs as the hosted Renovate app.

## Signing keys for the deployment repository

Argo CD only accepts commits signed with a key it trusts. Each project has its own keys, one per trust level. Planned (P3).

```mermaid
flowchart LR
  owner[Platform owner's key] -->|signs| platform[Platform branch: add-ons and tenants]
  bot[Project bot key] -->|signs| nonprod[Project branch: dev and qa]
  prodkey[Project production key] -->|signs, after the owner's review| production[Project branch: production]
  owner -.->|break-glass| nonprod
  owner -.->|break-glass| production
```

Diagram: three kinds of signing key, each allowed to change only its own branch of the deployment repository. The platform owner's key signs the platform branch, which holds the cluster add-ons and the tenants. A project's bot key signs that project's dev and qa branch. A project's production key signs that project's production branch, and only after the owner reviews the release. The owner's key may also sign on the project branches, as a break-glass path.

| Key | Who can use it | Signs |
|---|---|---|
| The platform owner's key, with an offline backup | The platform owner | The platform branch, and break-glass edits anywhere |
| A project's bot key | Only the shared promotion workflows, for that project | That project's dev and qa branch |
| A project's production key | Only the shared promotion workflows, in an environment that needs the owner's review | That project's production branch |

### What a key can reach

- A project's keys reach only that project's branches. A commit signed with them on another project's branch, or on the platform branch, is refused. The sync stops and raises an alert.
- GitHub's own web-edit key is trusted nowhere. Edits made in the GitHub web interface are refused by design.
- No private key is ever stored in a GitHub secret or in OpenTofu state.

### Creating and rotating keys

- A script in `pipelines` creates both project keys when a project is onboarded. It stores the private halves in the cloud's secret store, and the public halves go to the cluster's trust settings.
- Keys rotate yearly, and at once on any suspicion. A rotation is one script run plus one signed change.
- Removing a public half from the trust settings revokes its key.
