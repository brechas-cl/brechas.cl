# 0014. Reference a shared organization catalog from incident cards

**Status: Proposed.**

## Context

Production v1 embeds `organizations` in each card and requires identical metadata for a shared ID. Correcting one name can require editing many files. Names alone cannot distinguish unrelated entities, and free-text sectors can split one statistical category. The site already links incidents to organizations by ID.

## Proposed decision

Extend the production inputs in [ADR 0012](0012-production-cards.md) to include one public entity per `organizaciones/<id>.json` in the registry. Apply the same human review for permanent disclosure before the first push, including to proposals and unreferenced files. Keep evidence and approvals private under [ADR 0008](0008-registry-boundaries.md).

### Identity and references

Require a stable v1 organization `id` equal to the filename stem and a nonblank `name`. Never change the ID on rename or reassign it after removal. Allow only three optional fields: `ownership` and headquarters `country` under their v1 constraints, and `sector` as a slug from a closed, versioned list in the entity schema. Omit unknown values.

Map each slug to a distinct, reviewed Spanish label locally for display and existing exports. In mixed collections, preserve legacy-only free text and group it with a catalog label only when the labels match after the existing Unicode and whitespace normalization. Count a card once per distinct label. Review any additional mapping before migration; never infer a slug from spelling or translate a legacy-only value as if it were a slug.

Each complete card supplies exactly one of:

- Legacy v1 `organizations`, with the existing embedded objects.
- A nonempty `organizationIds` array of unique catalog IDs in editorial display order. Preserve this order regardless of file traversal or directory sorting.

Keep roles and contact channels on the incident. Any organization-specific detail must refer to an organization on that card. Neither a link nor its position implies liability. Preserve the minimal draft in ADR 0012: a name alone still suffices for the organization alongside the summary, source URL and possible impact in Chile. Drafts never supply catalog entries or reach publication.

### Opt-in and validation

Keep `v1/schema.json` byte-for-byte unchanged. A recognized `v1/organization.schema.json` is both the opt-in marker and the closed entity schema. Require the active production v1 card schema with it. Without the marker, retain existing readers for embedded v1, the transitional schema and v3. Reject catalog data or reference cards without the marker, unknown schema digests and incompatible combinations. The historical empty snapshot, private rehearsal and independent guide checks retain their own contracts.

1. Read schemas, entities and cards as regular non-executable blobs from the same authorized, pinned Git tree. Verify schema bytes against local pins. Use only reviewed local validators, never registry code, browser lookups or another revision to fill gaps.
2. Validate every catalog file, including unused ones. Reject unexpected paths in the catalog, duplicate IDs, path mismatches, unknown fields and invalid values. Warn editors about matching names across IDs; never merge by name.
3. Check the exclusive card shapes before transformation. For references, validate the ID list and resolve every ID from the catalog alone. Fail on missing entries. Compare embedded organizations with one another and with any matching catalog ID before labels or defaults, including optional field presence. Reject disagreements rather than picking a winner. Legacy-only IDs need no catalog file.
4. Replace only `organizationIds` with the ordered embedded objects in memory. Run full local v1 schema and collection validation, including scoped references, on the resulting cards before projection. Reject the whole revision on error. Only then apply display labels and missing-value defaults and deliver the validated public view to Astro.

### Corrections and visibility

Index entities by ID and build a reverse index from organization ID to distinct incident IDs, including legacy links. Compare resolved cards **and their public labels** against the last confirmed publication. Adding, renaming or withdrawing a namesake can change another entity's label without touching its metadata. Include those indirectly affected cards in review. For each affected card renew editorial confirmation, privacy approval and publication authorization in that order, covering all derivatives and linkage with prior releases. Record substantive corrections with date and reason on each affected card. A green check or an unchanged card file grants no permission. Never hold up urgent suppression for this review.

Build the directory, profiles, search, statistics, downloads and any local asset credits only from organizations linked to active published cards. Keep assets and credits in the site keyed by ID. Disambiguate names within that visible set only. Show each incident once per history, newest publication first, breaking ties by incident ID. Withdrawal removes the link immediately from the next projection; the last link removes the profile and credits even if the catalog file remains. Git history may persist. Preserve urgent suppression and fresh review on return.

## Consequences and adoption

For N entities and R links, indexing takes O(N + R) time and space before sorting. Shared corrections reduce repeated edits but still require review of every affected card. Keeping only embedded copies preserves that editing cost; a single shared catalog file creates unrelated merge conflicts. Changing the base schema would break pinned readers even for unchanged cards.

First agree on the schema bytes, sector vocabulary and synthetic compatibility cases, including mixed sector counts and label changes when a namesake appears or disappears. Ship the compatible site reader and pins to every deployment target before enabling the marker in the registry: older readers cannot consume reference cards. Then enable registry validation and the marker together, rehearse empty and mixed collections, corrections and last-link withdrawals, and migrate reviewed cards incrementally. Resolve metadata conflicts before switching a shared ID, migrating all conflicting copies together. Keep [delivery gates](0013-registry-refresh.md) separate from adoption. This proposal authorizes neither migration nor publication.
