# Research freeze correction for 2.1.2-alpha.1

Version 2.1.2-alpha.1 corrects three live-assessment defects in 2.1.1-alpha.1. It was developed in the existing `SITE_Malaysia_EATIF` worktree. The 2.1.1 source, runtime, manifests, reports and receipts remain available under their original archive identities. MCDA 1.1 and the original dissertation freeze retain their previous identities.

## Reproduction and correction

Before changing production code, the team recorded expected outcomes and reproduced F01–F03 using the exact fixture, domain validation and production assessment path. Each case left the existing A-2 action favourable in 2.1.1-alpha.1. A favourable result here means eligible evidential basis for review. It grants no authority.

| Case | Change after the A-2 assessment | Original live result | Corrected live result |
|---|---|---|---|
| F01 | `sponsor/r2` withdraws the decision-owner role and delegation previously pinned to `sponsor/r1` | `evidential_basis_supported_for_review` | `not_assessable` with `authority_withdrawn` |
| F02 | `A-plan/r2` revises the investigation proposition without evidence, while the obligation still pins `A-plan/r1` | `evidential_basis_supported_for_review` | `evidence_not_sufficient` with `claim_superseded` and the affected obligation |
| F03 | `policy-A2/r2` excludes the contemplated action from scope, while the action still pins `policy-A2/r1` | `evidential_basis_supported_for_review` | `outside_scope_refer` with `policy_outside_scope` |

[Predeclared expectations](oracle/expected-freeze-correction.json) · [Original observations](oracle/observed-freeze-correction-baseline.json) · [Corrected observations](oracle/observed-freeze-correction-current.json)

## Root cause

Exact-reference validation confirmed that each recorded dependency existed in the same project. The v1 evaluator used that check for both live assessment and historical replay. It did not check whether the pinned action, authority, claim or policy still applied after a relevant revision. Keeping old revisions was correct for reconstructing history. Applying their earlier eligibility to live work without a separate applicability check caused the defects.

The correction keeps the original v1 evaluator at its exact source hash and gives live assessment a separately identified v2 applicability layer. That layer inspects revision chains, reports pinned and current references with change reasons and affected obligations, and applies the appropriate gate. It leaves the recorded revision history and evidential records intact.

## Normative interpretation for this candidate

1. **Live assessment.** The current evaluator checks the exact pins against the active heads of their revision chains. Any newer action revision requires explicit selection and assessment of that revision. Missing, duplicate or broken reference chains fail closed. A withdrawn authority is missing for live use. A restricted delegation is outside scope for the excluded action. Other newer authority records require review and an exact current action binding.
2. **Claims and obligations.** The assessment retains the old claim and evidence references. A superseded material claim requires review against its revised proposition and its own evidence. Previously applicable contrary evidence about the exact earlier proposition remains visible. It does not establish a finding about the new proposition. A general change-review note and a previously permitted alternative route cannot restore favourable status while a mandatory or conditional dependency has become materially superseded.
3. **Policies.** Current exclusion results in referral. A superseded policy normally requires explicit rebinding. The only continued-use exception is one documentary approval on the active successor policy. It must name an exact historical policy, action and current authority, give its documentary reference and reason, and carry an effective and expiry date valid at assessment. Both policies must remain in scope and agree on the profile, scope and ANY/conditional permissions. The pinned authority must still be current and apply to the action. An approval does not replace the policy pin or waive unresolved claims, a prohibition, or a protected requirement.
4. **Protected duties.** A current applicable non-waivable or legal/safety duty is evaluated as mandatory even when it was entered as a preference. Changes in evidence eligibility and conditional-review permissions apply through the active recorded obligations and policy applicability. An immaterial-change review documents judgement. The policy does not use it to dismiss a gate.
5. **Historical replay.** Saved records select the evaluator identified in their snapshots. V1 reproduces the original 2.1.1 conclusion, including a favourable result captured while a defect was present. V2 replays what was applicable within the graph captured at finalisation. Neither historical path reads present-day revisions or substitutes a successor. Historical views can show a separate current reassessment notice. The historical export uses only the saved basis.
6. **Finalisation and authority.** The application can finalise a blocked current assessment as a record of the evidence basis. It records the actual blocker and captured graph and never generates an authorised disposition. Documentary decisions remain separate assertions about external action. Their recorded validity does not confer current authority.

The continuation interpretation is intentionally conservative. It offers a bounded documentary option within EATIF’s existing provisional decision rules. It does not authenticate the approving role or reference.

## Verification and stop condition

The earlier receipts and reference expectations are preserved. The corrective run keeps its results in separate files. One integration run initially lost a proven contrary finding about an earlier proposition when marking the current pin stale. That run remains recorded. The final implementation preserves the earlier adverse finding alongside the new applicability notice, and all original reference comparisons pass.

[Correction regression suite](../tests/eatif-current-applicability.test.cjs) · [Verification record](21_VERIFICATION_AND_DSR_CORRECTION.md) · [Acceptance report](17_FINAL_ACCEPTANCE_REPORT-2.1.2-alpha.1.md)

This is a targeted correction and freeze. It adds no dataset, analytical model or general interface redesign. The next research activity is evaluation under the approved EATIF protocol, once the outstanding approvals are obtained.
