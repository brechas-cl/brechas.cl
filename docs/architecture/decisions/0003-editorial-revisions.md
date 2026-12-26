# ADR 0003 — Bind editorial decisions to the material reviewed

Proposed · 2026-12-26

A source can change without changing its ID, type or URL. A Git commit can also change unrelated incidents, and its author need not be the reviewer. Store either an explicit pending decision or a confirmation or exclusion with a public role or alias, date, rationale and reviewed revision. Keep the decision and the material together in Git. A stale record remains auditable but has no effect on evidence precedence.

## Material version

Use the complete [validated registry snapshot](0002-registry.md). Format 1 is a lowercase hex SHA-256 digest of UTF-8 `JSON.stringify({ format: 1, incident, organizations, sources })`. Strict schemas produce objects in schema field order. Use the entire parsed incident except `editorialReview`, with its own array order intact. Include full organization records in `organizationIds` order and full source records once each, in first citation order across evidence, figures, data categories, exposure and harm. Collection order and unrelated entries are immaterial. Treat changes to the encoding or schema field order as version changes; do not automatically migrate decisions.

Editors increment the source's `documentVersion` for an updated document, even at an unchanged URL. No network access, document copies or private evidence are needed. The digest identifies local data only. It cannot authenticate a reviewer, detect an unrecorded external change, or distinguish a typo from a change of meaning. The [editorial workflow](../../registro.md) requires human confirmation of a correction when the digest changes.

## Build and authorization boundary

`verifyIncident(incident, { organizations, sources })` returns the evidence finding plus `review: { revision, decision }`. `revision` is always the **current** material version, including while pending. `decision` is `confirmed` or `excluded` only for an exact match with the stored `incident.editorialReview.revision`; otherwise it is `pending`. Use `verification.review` from `getEvaluatedRegistry()` at build time, never the stored decision alone. `node src/registry/revisions.ts` reads the same validated input and reports the version, effective decision and status without writing anything.

For #10, validate separate privacy and publication decisions against the same `review.revision` using `revisionSchema` from `src/domain/schemas/incident.ts`. When extending the incident schema, destructure **all** decision envelopes out alongside `editorialReview` before hashing. Test that adding or renewing an envelope leaves the material revision unchanged and that changing material invalidates all prior decisions. Do not rehash the whole evaluated entry. Neither editorial confirmation, verification status nor risk level grants publication rights. Keep decision records and review metadata out of page props; project only explicitly authorized public fields.
