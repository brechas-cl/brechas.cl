# 0006. Derive public files from the authorized snapshot

## Context

Downloads, feeds and counts increase the reach and lifetime of a record. A field suitable for a single page is not automatically suitable for bulk reuse. Even an aggregate can reveal a small population when compared with other outputs.

## Decision

Build static endpoints from `getPublicRegistry()` only. Project selected fields explicitly; never serialize an entire public incident. Link back to the current page instead of reproducing narrative text, external documents or change reasons. Publish one CSV record per incident. Treat named dimensions, totals and dates as potentially linkable. Suppress small groups and complementary cells together. Do not offer subscriber accounts, tracking, query logs or a historical archive of superseded snapshots.

The three version-bound human decisions must cover all derivatives, including linkage with earlier snapshots, before admitting any cases. The initial release is empty. Withdraw a version across all formats together and verify the rebuilt tree, including paths, against the authorized projection. Clients may retain downloaded copies. The distribution policy and public contract are versioned independently of the software.

## Consequences

Consumers must refresh the whole snapshot, respect missing data and follow links for context. Computations and tests use synthetic input; generated example data must never ship with production. Changing the permitted fields or disclosure rules requires a new human review.
