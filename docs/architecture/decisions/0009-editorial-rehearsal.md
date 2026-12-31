# ADR 0009 — Rehearse editorial recovery across process restarts

## Context

The in-memory checks in [ADR 0007](0007-editorial-accountability.md) cannot detect a restored authorization after a restart. We need a repeatable local exercise that includes the rendered site and a failed confirmation. The rehearsal is independent of both the pinned empty v1 snapshot in [ADR 0008](0008-registry-boundaries.md) and the production cards in [ADR 0012](0012-production-cards.md).

## Decision

Use only synthetic fixtures and a disposable, single-writer Linux workspace. The trusted test harness supplies role assignments, the current clock, source revisions, disclosure reviews and the intended retention deadline. The operator command accepts no paths, credentials, records or decisions. The test harness never contacts the public registry, serves a site or installs an alternative production loader.

- The restorable vault stores minimal private decision metadata, consumed event IDs and source high-water marks, never document text. The separate control record holds the expected vault digest, the last confirmed projection by cycle and digest, withdrawals, suppression and disclosure history. Only the vault may be restored. A mismatch, missing control, concurrent use, invalid permissions or interrupted write prevents further operation. No read failure can initialize a new store.
- Rehydrate and validate both records on each operation. Save even the effects of rejected decisions. Retention expiry erases the vault on access; it does not lift an urgent suppression. Suppression takes effect independently of a successful build or confirmation. A new cycle with three ordered decisions is required for republication, even for identical material.
- A pending suppression blocks publication attempts for that record until its absence is confirmed. The editor or privacy role may suspend a confirmed record by its exact ID and cycle. This also invalidates any pending renewal or correction. The control remains sufficient after expiry without reconstructing private history. An invalid clock reading cannot authorize publication, trigger expiry or prevent urgent suppression.
- When removing a confirmed record, the vault can explain a concurrent omission by proving expiry of the other record's confirmed cycle. Recheck this private evidence at preparation and confirmation. The expired record awaits review and is not classified as withdrawn. Unexplained omissions and incompatible cycles still block confirmation.
- Project current records and separately reviewed disclosures using a single validated instant per transaction. Vault timestamps are integer milliseconds from the Unix epoch through the end of year 9999 UTC. Reject the entire exchange on encoding or decoding if any record is dated after the UTC generation day. Recheck eligibility with a fresh reading before preparing the copy and after inspecting it. A clock rollback, invalid reading or changed projection prevents confirmation and consumption of disclosure periods.
- Only canonical public v2 bytes enter a disposable Astro copy. Check the generated pages, dependencies, downloads and feeds, then compare every path and byte against a clean build with the original generation time and against the simulated deployment. This comparison detects stale or altered outputs, not defects shared by both renders. A failed check leaves the previous reference and any pending suppression in force.
- The harness discards the entire exercise, including private snapshots and simulated deployments. It neither exports v2 to Git nor changes the v1 download schema. No review, publication or permanent retention of real data is authorized by this decision.

## Limits

Local file modes, checksums and exclusive writes detect accidents, not a privileged actor replacing both stores. Storage is temporary, not a durable service. Before real operations, require authenticated and separated roles, a trusted clock, independent control custody, reviewed retention and backup policies, private rectification, operational drills and human authorization. Checking a local copy says nothing about HTTP delivery or third-party caches.
