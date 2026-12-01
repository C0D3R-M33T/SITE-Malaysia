# Independent conformance and decision-integrity review

This review inspected the digest-verified EATIF v0.1 specification and development-copy code. It covers §13 acceptance obligations, technical decision rules and data boundaries. It is a technical peer review. The supervisor, participants and external domain authorities took no part in this review.

| Perspective | Reviewed boundary | Evidence |
|---|---|---|
| Technology Management supervisor | EATIF remains the research artefact. Earlier software rationale, proposed design principles and current verification keep distinct provenance. | [Scope and source](02_EATIF_SPECIFICATION_CONFORMANCE.md), [DR/DP/FA traceability](13_DESIGN_SCIENCE_TRACEABILITY_MATRIX.md), [academic approvals](19_OUTSTANDING_ACADEMIC_APPROVALS.md) |
| Decision scientist | Exact action and policy, non-compensation, obligation dependencies, ALL/ANY, unknown/conditional/conflict and the separate authority boundary. | [Policy](06_ACTION_POLICY_AND_DECISION_RULES.md), [independent reference](10_INDEPENDENT_FRAMEWORK_ORACLE.md) |
| Investment analyst | Narrow regional observations, affected verification tasks and evidence gaps remain visible without an implied preferred investment or approval. | [Claim semantics](05_CLAIM_EVIDENCE_SEMANTICS.md), [proposed evaluation](15_RESEARCH_EVALUATION_PREPARATION.md) |
| Data governance specialist | Scoped revisions, externally recorded authority, source rights, and the data retained in backups, imports and historical reports. | [Authority](07_GOVERNANCE_AND_AUTHORITY_MODEL.md), [data rights](16_SECURITY_DATA_RIGHTS_AND_LIMITATIONS.md) |
| Scientific reproducibility reviewer | Earlier archive preserved. Numerical model, native geometries, units, missingness and scenarios reproduce. | [Scientific checks](09_SCIENTIFIC_REGRESSION_REPORT.md), [before/after digests](science-regression/before-after.json) |
| Software quality reviewer | Imported references cannot silently become live favourable evidence. Prospective snapshots and current assessment have independent evidence bases. | [History](08_HISTORICAL_SNAPSHOTS_AND_REASSESSMENT.md), [browser and functional checks](11_FUNCTIONAL_AND_BROWSER_TEST_REPORT.md) |

## Observed findings and correction trail

| Finding during review | Consequence | Correction or remaining review |
|---|---|---|
| Initial assessment code selected the last obligation revision with a repeated identifier by input array order. | The same set of exact references could lead to different assessment outputs. | Policy now follows explicit revision lineage, detects ambiguous active tips and reports invalid configuration. The seeded test for swapped array order passed. |
| Initial dependency application downgraded a supported result while leaving a conditional result eligible despite an unresolved prerequisite. | A bounded conditional pathway could proceed before its dependency. | Policy now downgrades both supported and conditional outcomes with unresolved dependency blockers. The seeded prerequisite case passed. |
| Initial operator change handling recorded a claim stale flag outside the policy evaluation path. | A materially changed power requirement could retain an overly favourable current status. | Domain now constructs scoped pending change-impact records for operator, requirement, alternative, source and reviewer revisions. Policy consumes these records. Consult final integrated test evidence for observed case outcomes. |
| Initial report resolved the condition owner using a different property than the policy result and displayed an entered eligibility review without the calculated disposition of that link. | A valid owner could appear unrecorded and an ineligible link could seem to fulfil the obligation. | The report resolves the recorded owner and shows both the entered review and applied eligibility, with any qualification issues. Decision details are confined to the exact referenced assessment revision. Two report contracts passed. [Test log](science-regression/report-contracts.log) |
| Initial decision-record storage checked authority profile but left exact alternative and action coverage to the assessment policy. | A documentary disposition could be saved under an inapplicable narrower delegation. | Storage now checks exact delegated alternative and action coverage as well as profile and role. A fictional disposition from a B-only delegated role referring to an A assessment was rejected in a direct peer rerun. |
| Initial policy verified the scope of an evidence–claim relationship and required nonempty obligation scopes, with no evidence of comparing those scopes to the claim scope. | A valid narrow claim might otherwise fulfil an obligation requiring a different place or time. | Policy now verifies stated obligation scopes against the exact claim. Differently worded scopes require a qualified explicit compatibility review. The targeted mismatch case passed. |
| An initial imported snapshot check compared its action and reviewer references but accepted an arbitrary stored readiness payload. | The historical report could display a result inconsistent with an otherwise intact snapshot. | Domain validation checks exact references, captured revisions and policy replay. A fictional import with a replaced readiness status was rejected in a direct peer rerun. Local storage remains outside authenticated custody. |

The peer rerun passed 21 policy and two report contracts. The independently written expectation table matched all 46 observed oracle results using the verified document. These checks cover engineering semantics and do not measure theory validity or professional usefulness.

## Built application review

The final browser evidence covers boot, fictional project import, Cases A–C, separate saved and current exports, exact reassessment and historical stability, combined workspace transport, and opt-in backup recovery. The recorded Case C historical HTML matched byte-for-byte after the live requirement edit. Independent built-browser checks also confirmed the following outcomes:

- The Overview listed the three recorded scopes, exact action purposes and unresolved requirement descriptions. Its compact list presents requirement descriptions. Threshold values remain in the project and claim views.
- Explore displayed the narrow Regional Infrastructure and Population Screening Index criteria and directed users to separate utility, site and planning evidence.
- Case B displayed the recorded condition owner, deadline, bounded exposure and stop or review trigger while the assessment remained evidence-insufficient.
- A fictional water claim supported for its recorded time window left a wider obligation unresolved. Competing evidence in live Case C initially showed conflict and became stale when its 120 MW operator requirement changed to 80 MW.
- Switching to an independent project cleared the prior action and evidence. Returning restored that project's graph without replaying the previous selection.

The standalone worksheet was originally verified at SHA-256 `2b59e9943b1bca87db5dbaf44a4f6380f9ef0958d05f2c3aafb5853075e63ce2`. The first review found that the application link still served an older copy without the asynchronous import-version check. The final build now serves the exact tested document. See the final build-linked [EATIF browser receipt](test-evidence/browser/eatif-browser.json), [worksheet checks](worksheet/worksheet-browser-checks.json) and [FA outcomes](13_DESIGN_SCIENCE_TRACEABILITY_MATRIX.md).

The review established local technical conformance within the recorded cases and limitations. The candidate's use for participant research and any external release remain subject to the supervisor, applicable institutional decisions and permitted dataset use. [Outstanding approvals](19_OUTSTANDING_ACADEMIC_APPROVALS.md)
