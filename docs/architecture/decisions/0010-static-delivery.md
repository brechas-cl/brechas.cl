# ADR 0010 — Deliver the verified static artifact

## Context

Reviewers need to inspect the regular build before release. A contribution can change both CI and the resulting browser code. Access control on a review site does not make an artifact from a public repository confidential.

## Decision

Keep one short-lived `site` archive per CI run, after the ordinary checks. Use GitHub's archive digest and the run identity, not a checksum supplied by a contributor. Treat review archives as untrusted static files. CI needs no deployment credentials. Keep the review service outside the public repository.

Only the release workflow can promote the successful current `main` push. Gate it on a stable version starting at `v1.0.0`, an explicit opening decision and a current independent editorial reference. Serve the same files without a second build. A software release alone grants no authority to publish records.
