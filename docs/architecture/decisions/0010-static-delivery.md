# ADR 0010 — Deliver the verified static artifact

## Context

Reviewers need populated pages even when the public registry is empty. A pull request can change both the workflow and the browser code. A second build at release time could differ from the files CI verified.

## Decision

For PRs, archive only the isolated `demo` tested in Chrome for authenticated review. Treat PR artifacts as public, untrusted static files. CI receives no deployment credentials.

For pushes to `main`, verify the editorial snapshot and archive `site` (`dist/`) and `landing` (`landing/dist/`) separately. The public main preview serves `site` with host-specific indexing and cache restrictions. Keep those restrictions out of the artifact. This is public distribution, not a staging area for unpublished records.

Both previews keep production canonical URLs and return 404 for `/robots.txt` and `/sitemap.xml`. Allow crawlers to read the public preview's `X-Robots-Tag` header. These directives are not access control.

Only the release workflow can promote an artifact from the current `main` push. Require a stable Release Please release whose tag points to the commit from a human-merged release PR. Verify the artifact's origin, GitHub digest and editorial currency, then deploy without rebuilding.

Deploy `landing` before `v1.0.0` and `site` thereafter, on the same domain. Merging the first stable release PR at or above `v1.0.0` authorizes the switch. No deployment toggle is required. Individual records and guides must already be approved for public distribution before reaching `main`.
