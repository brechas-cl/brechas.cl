# 0013. Refresh both public sites after registry integration

## Context

Waiting for a software release delays corrections and withdrawals. Promoting a development build on a data change would publish unreleased software. The last pre-reader release cannot render individual cards.

## Decision

Supersede the launch threshold and release-only delivery in [ADR 0010](0010-static-delivery.md). Record the human decision to open early before merging the first compatible stable Release Please PR, including a pre-1.0 release. From then on, merging authorized content into the protected registry branch initiates public distribution on both hosts. Keep the independent editorial, privacy, rectification and permanent disclosure decisions in [ADR 0012](0012-production-cards.md). An empty collection is valid, including after withdrawals.

After validation, a dedicated GitHub App dispatches CI on the site's `main`. Only the public commit ID crosses in the input. GitHub processes workflow, repository and installation metadata. Restrict the App to Actions write on the site and its key to a protected environment on registry `main`. Never pass registry files, private decisions or credentials in the dispatch. Only read public validation metadata and the existing public Git tree. Keep the one-day retention for public build artifacts and existing hosting providers. Access controls on a preview do not make an artifact private.

Pin the validated registry head on both software pushes and dispatches. Preview follows verified site `main`. Release Please still runs only for software pushes. For an editorial dispatch, rebuild from the current stable release tag with its locked dependencies in a read-only job. Only deploy a verified static artifact, with the same production concurrency and final checks as a new release. Do not use an older snapshot, the empty v1 fallback, an unreleased branch or an arbitrary tag on failure.

## Consequences

An editorial refresh costs another build but needs no software commit. Recheck the marker and references at handoff. Superseded work may fail; retry the current revision after a failed handoff. The two hosts do not change atomically. An urgent withdrawal still requires immediate blocking, purge and external verification.
