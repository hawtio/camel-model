# Automated Releases Architecture

This document describes the automated release architecture and workflow for `@hawtio/camel-model`.

## Overview

Releases of `@hawtio/camel-model` are automated through GitHub Actions using a two-stage pipeline:

1. **Dependabot PR Automation**: Regenerates the Camel catalog model definitions whenever Dependabot bumps the Camel version in `pom.xml`.
2. **Release & Staged Publishing**: Automatically runs preliminary checks, stages the release on npm with provenance, creates Git tags, and publishes a GitHub Release when changes are merged into release branches.

```mermaid
flowchart TD
    A[Dependabot bumps camel-catalog in pom.xml] --> B[GitHub Actions: dependabot-camel-model.yml]
    B --> C[yarn generate:camel-model & yarn format:fix]
    C --> D[Commit & Push back to PR branch]
    D --> E[test.yml verifies build & tests]
    E --> F[Maintainer reviews & merges PR]
    F --> G[GitHub Actions: release.yml]
    G --> H[Preliminary check: install, build, test]
    H --> I[Bump version in package.json]
    I --> J[yarn release --staged --provenance]
    J --> K[Create & Push Git Tag / GitHub Release]
    K --> L[npm notifies maintainers via email]
    L --> M[Maintainer approves staged release with 2FA]
    M --> N[Published to npm registry]
```

## Workflows

### 1. Dependabot PR Automation (`.github/workflows/dependabot-camel-model.yml`)

- **Trigger**: `pull_request` (opened, synchronize, reopened) by `dependabot[bot]`
- **Condition**: Package ecosystem is `maven` and dependency is `org.apache.camel:camel-catalog`
- **Actions**:
  1. Extracts the new Camel version from `pom.xml` via `scripts/get-camel-version.js`.
  2. Runs `yarn generate:camel-model` to update the model JSON files under `src/`.
  3. Formats the generated files using `yarn format:fix`.
  4. Commits changes with the message `feat: upgrade Apache Camel model to <VERSION>` and pushes to the PR branch.
- **Security**:
  - Operates with minimal permissions (`contents: write`, `pull-requests: write`).
  - No access to secrets, completely eliminating the risk of Pwn requests or token leakage from PR contexts.

### 2. Release & Staging Workflow (`.github/workflows/release.yml`)

- **Trigger**: `push` to release branches (`4.x`, `4.22.x`, `4.18.x`) or manual `workflow_dispatch`.
- **Actions**:
  1. Checks if the target Camel version is already published on npm (`npm view`). If already published, skips cleanly.
  2. Runs **Preliminary checks**: `yarn install`, `yarn build`, and `yarn test`.
  3. Updates `version` in `package.json` to the target version.
  4. Commits `v<VERSION>` and tags `v<VERSION>`.
  5. Runs `yarn pack` to verify archive contents.
  6. Determines npm `dist-tag` (`latest` for `4.x`, branch name for maintenance branches like `4.22.x`).
  7. Stages the package on npm via `yarn release --provenance --tag <TAG> --staged`.
  8. Pushes the release commit and Git tag to the official repository.
  9. Creates a GitHub Release with auto-generated release notes.

## npm Trusted Publishing & Staged Releases

This repository uses **npm Trusted Publishing (OIDC)** and **Staged Publishing**:

- **Tokenless Authentication**: No long-lived `NPM_TOKEN` secret is stored in GitHub. GitHub Actions requests short-lived OIDC tokens directly from npm.
- **Staged Publishing**: Packages are uploaded in a staged state. npm sends an email notification to all maintainers, requiring 2FA approval before public availability.
- **Provenance**: Generates verifiable SLSA build provenance badges on npmjs.com.

### Approving a Staged Release

When a release workflow completes:

1. Maintainers receive an email notification from npm.
2. Click the link in the email (or visit the package on [npmjs.com](https://www.npmjs.com/package/@hawtio/camel-model)).
3. Authenticate with 2FA and approve the staged release.
4. Alternatively, approve via Yarn CLI:
   ```console
   yarn npm stage approve @hawtio/camel-model
   ```

## Relationship with `releasing.md`

- **Automated Path**: Default workflow triggered automatically via Dependabot PRs and branch merges.
- **Manual Path ([`releasing.md`](./releasing.md))**: Serves as the fallback guide for emergency releases or manual publishing directly from a local development environment.
