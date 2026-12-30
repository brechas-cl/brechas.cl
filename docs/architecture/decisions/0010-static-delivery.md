# ADR 0010 — Deliver the verified static artifact

## Context

Reviewers need to inspect the regular build. A pull request can change both the workflow and the browser code. A second build at release time could differ from the files CI verified.

## Decision

Archive `dist/` after verification. Treat PR artifacts as public, untrusted static files. CI receives no deployment credentials.

Only the release workflow can promote the artifact from the current `main` push. Verify its origin and GitHub digest, then deploy without rebuilding. Require a stable release, explicit authorization and a current editorial snapshot. A software release alone cannot authorize publication of records.
