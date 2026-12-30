# ADR 0007 — Editorial accountability across publications

## Context

The [publication gate](0004-publication.md) checks the current snapshot. It cannot tell whether that snapshot was ever deployed or whether an older approval has been restored. In v0.5 this workflow is exercised only with synthetic data; the public registry remains empty and does not accept submissions.

## Decision

Compare each candidate with the **last confirmed publication**, not the previous Git commit or build. Record confirmation only after an operator verifies the deployed projection, including removals. Keep a restricted record of the release identifier, material revisions, publication decisions and authorization scope. Compare both material and decisions: a withdrawal can leave the material revision unchanged, and a shared source or organization change can affect several records. Report additions, changes, removals and decision changes for human review. If the baseline is missing or inconsistent, reconcile it before any new disclosure.

| Transition | Human decision |
| --- | --- |
| Pending review → published | Require current editorial confirmation, privacy approval and explicit publication authorization for the same material revision and disclosure scope. |
| Published → corrected or updated | A correction fixes an error; an update adds new information. Classify the change, renew all three decisions for the new revision and write a safe explanation of the change. |
| Published → preventively or permanently withdrawn | Limit exposure immediately. Remove the record from all public outputs and check the deployed site and controlled caches. Record the withdrawal without waiting for a new review, baseline reconciliation or external confirmation. |
| Preventively withdrawn → republished or permanently withdrawn | A human decides the outcome. Republication requires a fresh set of all three decisions, even when the material is unchanged. Permanent withdrawal is not reversed by restoring an old snapshot. |

Automation may flag differences, enforce the publication gate and verify output. It does not classify changes, approve disclosure or decide whether to withdraw or republish. Follow the [editorial workflow](../../registro.md) and keep [public change explanations](0005-transparency.md) separate from internal decision records.

## Integrity, privacy and restoration

Retain only the accountability metadata needed for review, with restricted access and retention limits. Keep private evidence, identities and decision notes out of Git, build logs and public output. Do not retain removed values in public explanations or export internal diffs. Withdrawal cannot erase third-party copies.

Revision digests bind decisions to recorded material; they do not prove reviewer identity, decision time, deployment or freshness. Git history helps investigate changes but is not proof of the latest authorized state. Restore candidate data only: reconcile it against the last confirmed publication and subsequent withdrawals, renew decisions where required, then rebuild and inspect the output before deploying. If the current permissions cannot be established, keep the affected material unpublished.

When designing deployment and recovery, evaluate external confirmation, including whether a standard detached signature over a minimal release manifest would add independent integrity evidence. Review signer authority, verification and revocation, rollback detection against a trusted latest reference, and linkage risks before adoption. A signature would attest to the signed manifest, not to editorial correctness or what the site served. v0.5 introduces no signing infrastructure or keys.
