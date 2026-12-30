# 0012. Review public cards independently of website releases

## Context

An empty, pinned v1 snapshot and a private v2 rehearsal cannot accept documentary contributions. Requiring the complete launch collection before the first contribution makes its preparation depend on its own delivery.

## Decision

Extend [open research](0011-open-editorial-research.md) with optional pull requests in `brechas-cl/registro`. This supersedes the restriction on candidate files in [ADR 0008](0008-registry-boundaries.md) **only for the public card**. Before the first push, a person checks that every proposed field, commit and link can be disclosed permanently. Branches, declined proposals, CI inputs and public discussions can persist indefinitely. Exclude identifiers of affected people, leaked material, private reports, reviews and internal evidence. Agents can prepare proposals with explicit human permission; they cannot authorize a revision.

Review one JSON file per incident. A draft needs a summary, an organization name, a public source URL and an indication of possible impact in Chile. The filename supplies the identifier until the card is complete. A news report is sufficient for discussion. Neither a discussion nor an issue is a prerequisite. A draft check cannot satisfy the required integration check, which expects original sources supporting both facts, complete public copy and reproducible artifacts. Human maintainers check the sources, permission for permanence, private rectification arrangements and the three [revision decisions](0007-editorial-accountability.md) before merging. A successful check is not authorization.

Keep the v1 root files immutable. Place the v3 JSON Schema, ordered collection of self-contained cards and SHA-256 manifest under `v3/`. Only the collection on the authorized main revision is official. Its public fields map directly to the public site projection without materializing private reviews. For corrections and updates, replace the card and record the scope, date and reason. For withdrawal remove it and regenerate, including down to zero. Prior Git objects and copies may survive; suppress access immediately and escalate accidental disclosure.

## Consequences

The registry can grow before launch. A build uses a specific revision, never a floating branch or a PR. Validate the public projection again in the consumer. Website opening and delivery remain separate decisions. The software repository stores synthetic tests only, not a duplicate dataset.
