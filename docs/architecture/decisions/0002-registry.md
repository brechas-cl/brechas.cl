# ADR 0002 — Validate one registry before indexing Astro collections

Proposed · 2026-12-26

An incident can cite several organizations and documents, and a document can support several incidents. Validating entries independently misses broken references and conflicting classifications. Checking only after Astro indexes entries by ID can hide duplicates. Checking in a page misses data when that page is not built.

Use one local `src/content/registry.json` with three arrays. The first collection loader reads it and runs `registrySchema.parse` on the complete input. All three loaders use that same snapshot, then Astro indexes the entries with their existing domain schemas and IDs. Read the file inside the loader: importing JSON would let tooling report invalid input verbatim. Report only schema paths and array indices, never the original errors, keys supplied by editors or rejected values. A fresh build reads a fresh snapshot; live reloading is not required.

Reject the reserved `__ASTRO_IMAGE_` prefix in normalized text. Astro 7 treats it as an asset import even without an image field, which can change validated values and include assets in the build.

Keep verification and risk assessment behind `getEvaluatedRegistry()` in `src/registry/build.ts`, a build-only adapter over the synchronized collections. They do not authorize publication. Any future public projection must explicitly select authorized records and fields; components must never receive the registry.

The input, Git history and build caches must be treated as readable by others. Keep drafts, private evidence and personal data out of them. Deploy only static output, never caches or source files. Tests supply synthetic data in disposable build roots, with no production switch for fixtures. See the [editorial workflow](../../registro.md).
