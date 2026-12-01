# Action policy and decision rules

The engine implements the provisional research policy `site.eatif.policy.provisional.v1`. An assessment identifies the action and applicable policy revisions and requires an explicit assessment date. Configuration and scope are assessed per action. Adjusting an A6 referral obligation does not change the available A2 information-gathering record or insert a mandatory progression sequence. A3, A4 and A5 may proceed in parallel.

| Precedence | Result | Rule in the implementation |
| --- | --- | --- |
| 1 | Not assessable | Missing or invalid action, scope, authority, policy or obligation references. At least one applicable mandatory obligation is required. |
| 2 | Outside scope / refer | The action is external or falls outside documented organisational delegation. A7 routes here after framing is complete. |
| 3 | Incompatibility identified | An applicable mandatory obligation is contradicted. Screening scores remain outside the decision rule. |
| 4 | Evidence not sufficient | An applicable mandatory or active conditional obligation has an unresolved, conflicting, stale, contradicted conditional, or unmet condition. |
| 5 | Evidential basis supported for review | At least one applicable mandatory obligation exists and all applicable gating obligations are supported. The result is input to human review. |
| 6 | Conditional review only | A bounded exception to Rule 4 applies when every gating gap is an eligible unmet condition and policy plus recorded competent authority expressly permit the limited review. |

Rule 6 remains subordinate to invalid framing, an outside-scope declaration and mandatory contradictions. It is tested only when Rule 4 would otherwise report a shortfall consisting solely of documented conditions. Each condition names its owner, deadline, exposure and stop or review trigger. A legal or safety duty remains protected. Recording completion of a condition requires applicable evidence and a reviewer’s rationale. Unresolved, stale, conflicting or harmful parallel gaps keep the result insufficient. The status vector and underlying claim and obligation rows remain available under every result.

Current arguments, source supersessions and obligation definitions use one valid revision lineage per identity. Ambiguous lineages prevent a favourable assessment and earlier revisions remain in the recorded history.

An ALL configuration requires each claim to be supported. ANY requires policy permission and an explicit independent-route rationale. If a route is supported and another route is contradicted, the result retains each route’s state. An invalid reference prevents a favourable outcome even if another route is supported. Dependent obligations remain subject to their prerequisite, with missing or circular dependencies reported as invalid. An applicability disposition requires a competent review with rationale and does not remove a protected legal or safety obligation.

## Illustrative profiles

| Profile | Scope of the contemplated action |
| --- | --- |
| A1 | Explore a defined objective and plausible regional alternative. |
| A2 | Investigate scoped questions with identified actors. |
| A3 | Plan detailed due diligence for an identified site or an explicitly limited investigation scope. |
| A4 | Resolve technical questions through competent engineering referral. |
| A5 | Resolve commercial and institutional questions through relevant referrals. |
| A6 | Refer a case for formal management review with material gaps disclosed. Discussion can proceed within actual authority while the evidential result remains deficient. |
| A7 | Refer acquisition, financing or construction authorisation to external governance. |

These are scope descriptions. Action obligations and evidence eligibility are configured for the case. The conservative defaults disable ANY and conditional review. Actual organisational and statutory procedures require separate confirmation.

[Versioned profile configuration](policy-profiles.json)
