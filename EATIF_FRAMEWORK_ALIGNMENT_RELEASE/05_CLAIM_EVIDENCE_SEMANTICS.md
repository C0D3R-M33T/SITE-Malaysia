# Claim and evidence semantics

The policy implements the evidence distinctions in EATIF v0.1 §5. It evaluates one case at an explicit date using exact project, claim, evidence and reviewer revisions. Different arguments can connect the same evidence item to different claims. The recorded proposition and scope determine what the reviewer must substantiate. A relation marked “contextualises” contributes to the record while leaving the proposition open.

| Status | Recorded interpretation |
| --- | --- |
| Supported | An eligible explicit argument supports the exact proposition and no unresolved material contrary argument remains. |
| Contradicted | An eligible argument contradicts the exact proposition. |
| Conditional | Eligible support depends on one or more explicit unsettled conditions. |
| Unresolved | The information is incomplete, insufficient, or awaiting clarification of a relevant contrary argument. |
| Conflicting | Eligible applicable grounds support incompatible results. All grounds remain visible. |
| Stale | Evidence has expired, been explicitly superseded for that claim, or has an unresolved scoped dependency change requiring reassessment. |
| Not applicable | An authorised reviewer records why an obligation does not apply. The reviewed disposition belongs to the obligation. |

The policy keeps material contrary arguments and their qualification reasons visible. A proven geographic or project mismatch can rule out an argument’s application. Uncertain or ineligible contrary information can still require review and prevent a positive claim result. A reviewed, reasoned supersession names both evidence revisions, its effective date, and the exact claims covered. Other uses of the source continue to be assessed separately.

Each action obligation also records its required spatial and temporal scope. When either differs from the linked claim, a separate exact-claim scope review can document compatibility. Without that review the obligation remains unresolved and the status of the claim in its own scope stays visible. Adverse or ambiguous scope reviews also prevent an inference.

The qualification checklist covers source authority and identity, provenance, currency, geography, project scope, metrics and units, methodology, completeness and uncertainty, relevance, review, and rights. Each dimension retains a pass, fail or unknown disposition with its reason. The policy also checks an applicable reviewer role, review date, an explicit inference rationale, the policy eligibility judgement and the adequacy judgement for that relation. Reviewers must document recurring evidence dates and limitations. Source items need a documented source date and observation period. Recorded effective and expiry dates are respected when present.

Published mapped and historical observations can support narrow regional claims with a qualified argument. They leave provider capacity, deliverable water, route redundancy and current parcel-level flood or statutory status unresolved unless relevant serviceability or specialist evidence is qualified. Missing evidence remains the absence of an adequate link. An enquiry’s completion state never changes that outcome.

A recorded review is attributable inside the graph. Evidence accepted under the policy has met the configured recorded checks. Independent identity, document custody, source authenticity and scientific quality remain external matters. This assessment uses no numerical confidence percentages, source votes or recency tie-breaker.

[Technical policy configuration](policy-profiles.json)
