# 0011. Open documentary research before formal review

## Context

Requiring primary evidence before a discussion starts leaves each volunteer to verify an incident alone. Finding that evidence is part of the collaborative work. A public discussion also discloses information immediately, even if no official record is ever published. Closing the thread cannot recall notifications or third-party copies.

## Decision

Use [GitHub Discussions](https://github.com/brechas-cl/registro/discussions) for public documentary research and questions. Use issues for actionable work such as a specific correction. Both are separate from the Git tree described in [ADR 0008](0008-registry-boundaries.md). See the [public contribution workflow](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#tu-primer-aporte).

Anyone can start a thread. Name the organization, share a safe public link and briefly explain why the source suggests the incident may have affected people in Chile. A news report can suffice if the affected group plausibly includes people in Chile, even when the report does not name the country. The organization's presence in Chile alone is insufficient. An incident summary is optional.

Contributors can ask questions, find originals, check local impact, discuss risk and draft or correct text without assignment. Treat claims as attributed and unverified until checked.

Maintainers publish the [privacy rules and removal procedure](https://github.com/brechas-cl/registro/blob/main/SECURITY.md) and designate a moderator. Exclude personal data, private reports, samples and links to leaked material. Limit exposure immediately and pause intake if moderation is unavailable. Legal review runs in parallel with this work. The discussion does not depend on formal issue forms, a production contract, private case files or a private inbox.

## Consequences

The discussion is neither a source of evidence nor a publication queue for automation. Never ingest it into Git, builds, feeds or statistics. [ADR 0012](0012-production-cards.md) allows contributors to separately propose a public card by PR. The historical root dataset remains empty. The software repository continues to use synthetic fixtures only.

For admission, authorized maintainers independently verify primary evidence of both a personal data breach and its impact on people in Chile. The [registry's admission rules](https://github.com/brechas-cl/registro/blob/main/CONTRIBUTING.md#de-la-propuesta-a-la-publicación) keep private case files, internal deliberations and decisions outside Git and GitHub. The [three decisions per revision](0007-editorial-accountability.md), separate permission for permanent disclosure, withdrawal controls and [launch criteria](../../repositorio.md#condiciones-de-apertura) still apply. Public contributions grant neither private access nor authority to publish.
