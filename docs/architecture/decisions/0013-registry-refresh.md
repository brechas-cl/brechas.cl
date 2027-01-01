# 0013. Refresh both public sites after registry integration

## Context

Waiting for a software release delays corrections and withdrawals. Promoting a development build on a data change would publish unreleased software. The last pre-reader release cannot render individual cards.

## Decision

The launch threshold from [ADR 0010](0010-static-delivery.md) applies. The early opening in v0.8.0 was reversed: stable v0 releases deploy only the verified landing page. Registry changes update preview only until the first stable release at or above v1.0.0. From that point, registry changes also refresh production without a software release. The editorial, privacy, rectification and permanent disclosure decisions in [ADR 0012](0012-production-cards.md) still apply.

After validation, a GitHub App dispatches CI on the site's `main`. The only input is the public registry commit ID. CI reads public validation metadata and the public Git tree. GitHub processes workflow, repository and installation metadata and retains public build artifacts for one day. The hosting providers stay the same.

Both software pushes and dispatches pin the validated registry head. Preview follows verified site `main`. Only software pushes can create releases. On an editorial dispatch, a read-only job checks the latest stable tag and selects a release for rebuilding only after launch. Both delivery paths share a deployment queue and integrity checks.

## Consequences

An editorial refresh costs another build but needs no software commit. A newer registry commit invalidates older builds awaiting deployment. The two hosts can update at different times. The [urgent withdrawal procedure](../../entrega.md#retiro-urgente) still applies.
