# ADR 0004 — One build-time projection for authorized records

Proposed · 2026-12-26

Verification answers an evidence question. It cannot authorize publication. Filtering in a page template would also leave paths, metadata, indexes and dependent records exposed. Build a single, positively selected public view from the [validated snapshot](0002-registry.md), before generating any of these outputs.

## Three decisions, one material version

Advance [ADR 0003](0003-editorial-revisions.md) to format `2`, keeping its encoding and citation order. Include the complete parsed material, now including `publicCopy`, and exclude the entire `editorialReview`, `privacyReview` and `publicationDecision` objects. A shared document change affects all citing incidents; changing a decision does not change the material. Do not migrate old approvals. The revision CLI continues to report the effective editorial decision and evidence finding only.

Require all of the following for each incident:

1. `verifyIncident` returns `verified` and a current `confirmed` decision. Confirmation requires `factsChecked: true`. Preserve the existing treatment of conflicts, missing evidence, exclusions and stale decisions.
2. A human records an `approved` privacy review with `combinationRisk: "acceptable"` and `publicSourcesChecked: true`, then a separate human decision explicitly authorizes publication (`authorized`). Both must match `verification.review.revision`. Non-pending decisions record a public role or alias, date, rationale and revision. Strict, distinct shapes prevent relabeling a negative decision as positive.
3. Dates are nondecreasing: each cited source, editorial review, privacy review, authorization, editorial publication of this version. The last date belongs to `publicCopy`, not to the authorization, event or deployment. No build clock or scheduling. Require public copy with actionable recommendations and a public explanation for a determined rating. An undetermined risk is publishable with its reason codes.

Malformed input stops validation; missing, negative, withdrawn, stale or out-of-order permission omits the incident. The [human workflow](../../registro.md) covers pre-Git privacy, same-day ordering, withdrawals and renewal. Restoring old records can restore an old permission: a snapshot cannot authenticate a decision, detect a rollback, verify an external document or purge deployed files. Never store confidential material, including in decision rationales, Git history or build fixtures.

## Consumer contract

Use **only** `getPublicRegistry(): Promise<PublicRegistry>` from [`src/registry/public.ts`](../../../src/registry/public.ts) at Astro build time, including `getStaticPaths`, lists, search inputs, metadata and organization histories. Do not read collections, the evaluated registry, decision objects or raw JSON in page code. Never ship the loader or decision logic to clients.

The module re-exports these [types](../../../src/domain/publication.ts):

- `PublicRegistry`: `{ incidents: PublicIncident[], organizations: PublicOrganization[], sources: PublicSource[] }`. Empty arrays are valid. Incidents sort by `publishedOn` descending, then `id` ascending. Only linked organizations and sources appear, once each, sorted by `id` ascending. IDs are stable slugs; join by ID, not array position.
- `PublicOrganization`: `{ id, name, sector, country, ownership }`, with `ownership` either `public` or `private`.
- `PublicSource`: `{ id, title, publisher, url, publishedOn, kind }`, with `kind` one of `original`, `secondary`, `information_request`. `publishedOn` is the document date here. A request is not proof of either fact.
- `PublicIncident`: `id`, descriptive `title`, `summary`, `publishedOn` (ISO date), optional `uncertainty`, `recommendedActions: string[]`, `organizationIds: string[]`, `sourceIds: string[]` in first citation order, `verification: "verified"`, `facts: { fact, sourceId }[]` (original support only), `figures: { unit, value, precision, scope, sourceId }[]`, `dataCategories: { category, sourceId }[]` and `risk: PublicRisk`. Preserve the [incident schema](../../../src/domain/schemas/incident.ts) literals and numeric values, including `scope: { kind: "chile" | "global" | "unknown" } | { kind: "other", name: string }`. Do not add figures or infer missing counts or event dates.
- `PublicRisk`: `{ level: "undetermined", reasons }` or `{ level, severity, harmSourceId, exposure, exposureSourceIds, explanation }` with the [risk assessment](../../../src/domain/risk.ts) codes and a separately reviewed public explanation. For a determined risk, `harmSourceId` identifies the original source for harm severity. `exposureSourceIds` lists the distinct original sources supporting the selected degree of exposure in the assessed scenario. Raw observations, rationales and conflict text are not public fields.

Build-only checks outside Astro can import `loadRegistry` from `src/registry/load.ts` and `projectPublicRegistry` from `src/domain/publication.ts` and call `projectPublicRegistry(loadRegistry(fileURL))` on the same input. This synchronous function takes a **complete validated** `Registry` and returns the same `PublicRegistry` as the Astro adapter. Do not implement a second permission predicate, log input values or expose the snapshot. A future field requires explicit review of the material version, nested allowlist and output tests.
