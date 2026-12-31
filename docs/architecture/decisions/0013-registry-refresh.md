# 0013. Refresh both public sites after registry integration

## Context

Waiting for a software release delays corrections and withdrawals. Promoting a development build on a data change would publish unreleased software. The last pre-reader release cannot render individual cards.

## Decision

This decision supersedes the launch threshold and release-only delivery in [ADR 0010](0010-static-delivery.md). The first compatible stable release can publish the full site before 1.0. The decision to open the site is separate from the editorial, privacy, rectification and permanent disclosure decisions in [ADR 0012](0012-production-cards.md). An empty collection is valid, including after withdrawals.

After validation, a GitHub App dispatches CI on the site's `main`. The only input is the public registry commit ID. CI reads public validation metadata and the public Git tree. GitHub processes workflow, repository and installation metadata and retains public build artifacts for one day. The hosting providers stay the same.

Both software pushes and dispatches pin the validated registry head. Preview follows verified site `main`. Only software pushes can create releases. On an editorial dispatch, a read-only job rebuilds the latest compatible stable release with its locked dependencies. Both delivery paths share a deployment queue and the same integrity and freshness checks.

## Consequences

An editorial refresh costs another build but needs no software commit. A newer registry commit invalidates older builds awaiting deployment. The two hosts can update at different times. The [urgent withdrawal procedure](../../entrega.md#retiro-urgente) still applies.
