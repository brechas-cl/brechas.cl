# 0008. Separate software, public data and private editorial records

## Context

Withdrawing a page cannot erase Git history or downloaded copies. A record suitable for current display may be unsafe to retain publicly forever.

## Decision

- **Software.** Keep Astro, validation and projection code, tests and synthetic fixtures in `brechas-cl/brechas.cl`.
- **Private registry.** Keep working material, evidence, decisions and the audit trail outside Git. Restrict access by role and apply purpose-specific retention and deletion rules, including to backups. Before each export, humans must renew editorial confirmation, privacy approval and publication authorization in that order for the same revision in the private environment. Project only fields explicitly cleared for permanent public disclosure, considering [all derivatives](0006-open-data.md) and linkage with prior releases.
- **Public registry.** Store only that projection in `brechas-cl/registro` under a versioned contract. A manifest identifies the contract version and lists files and their digests. At build time, fetch the exact pinned commit SHA and reject manifest, digest or schema mismatches. Astro receives only the validated public projection. Browsers never query the registry.

## Consequences

[ADR 0011](0011-open-editorial-research.md) distinguishes public documentary discussions from private editorial records and the versioned Git projection. [ADR 0012](0012-production-cards.md) allows public card proposals in registry PRs before admission. For v3, the Git tree and the pinned schema digest replace the v1 manifest. Only cards merged into the registry's `main` branch form the official collection.

Version 0.5 simulated the boundary in memory with synthetic data. The external v1 contract describes an empty snapshot. Nonempty data and export of real editorial history each require additional explicit human authorization.

A pinned commit reproduces public bytes, not private evidence or current permission. Follow ADR 0007 (Editorial accountability): reconcile restores with the last confirmed publication and subsequent withdrawals. Never redeploy an old snapshot to republish a record. Urgent withdrawals must not wait for reconciliation.
