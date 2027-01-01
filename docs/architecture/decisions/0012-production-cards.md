# 0012. Review public cards independently of website releases

## Context

An empty, pinned v1 snapshot and a private v2 rehearsal cannot accept documentary contributions. Requiring the complete launch collection before the first contribution makes its preparation depend on its own delivery.

## Decision

Extend [open research](0011-open-editorial-research.md) with optional pull requests in `brechas-cl/registro`. This supersedes the restriction on candidate files in [ADR 0008](0008-registry-boundaries.md) **only for the public card**. Before the first push, a person checks that every proposed field, commit and link can be disclosed permanently. Branches, declined proposals, CI inputs and public discussions can persist indefinitely. Exclude identifiers of affected people, leaked material, private reports, reviews and internal evidence. Agents can prepare proposals with explicit human permission; they cannot authorize a revision.

Review one JSON file per incident. A draft needs a summary, an organization name, a public source URL and an indication of possible impact in Chile. The filename supplies the incident identifier. A news report is sufficient for discussion. Neither a discussion nor an issue is a prerequisite. The author can request review before maintainers confirm the publication date. The required integration check expects originals supporting both facts and complete public copy. Human maintainers check the sources, permission for permanence, private rectification arrangements and the three [revision decisions](0007-editorial-accountability.md) before merging. A successful check is not authorization.

Keep the historical root files immutable. The only production data are `fichas/<id>.json` on main. The initial `v3/schema.json` gives way to the `v1/schema.json` card contract once the compatible reader is in place. Committing global generated files makes unrelated contributions conflict. Instead, the site reads regular blobs from the exact authorized Git tree, verifies the schema digest and projects the ordered collection in memory. No code from the registry runs in a production build. The [optional integration test](../../adquisicion.md#ensayo-de-compatibilidad) uses a locally reviewed checkout of the registry tools and disposable synthetic files.

Git records additions, removals and returns. Keep public notes for substantive corrections and updates, not a second technical log. Remove a withdrawn file even when it is the last one. On reuse of a previously deleted path, require fresh review and a new publication date. Do not import prior text or require a public withdrawal notice. Prior Git objects and copies may survive; suppress access immediately and escalate accidental disclosure.

## Consequences

The registry can grow before launch. A build uses a specific revision, never a floating branch or a PR. Validate the public projection again in the consumer. Website opening and delivery remain separate decisions. The software repository stores synthetic tests only, not a duplicate dataset.
