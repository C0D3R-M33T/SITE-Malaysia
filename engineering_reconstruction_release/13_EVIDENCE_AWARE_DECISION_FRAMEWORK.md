# Evidence-aware decision framework

S.I.T.E. Malaysia instantiates a provisional design for managing incomplete investment evidence. The regional screening score represents modelled preferences for the preserved indicators. The action assessment identifies the evidence needed for a contemplated next step. The enquiry register tracks investigation work. An assessment records the analyst’s judgement and retains its original project inputs and linked material.

## Action profiles

| Contemplated action | Default scope | What the application assesses |
| --- | --- | --- |
| Initial opportunity exploration | Project | Prepare an initial regional investigation. Additional requirements may be selected. |
| Preliminary information gathering | Project and any selected screening areas | Prepare electricity, water, telecommunications, land, flood and planning enquiries. |
| Detailed due diligence | Identified parcel or site | Define work across the core technical, environmental and institutional requirements. |
| Engineering feasibility investigation | Identified parcel or site | Define work for electricity, water, cooling, telecommunications, flood and access specialists. |
| Commercial and regulatory investigation | Identified parcel or site | Define work for land, planning, environmental, cost and access enquiries. |
| Referral for formal management review | Identified parcel or site | Check the recorded evidence for each included requirement. Critical shortfalls, conflicting evidence and unresolved requirements are visible. Readiness requires human judgement. |
| External commitment | Organisational governance | Acquisition, financing and investment decisions remain with the authorised organisation. |

Preliminary information gathering is the initial profile. An analyst can add requirements to the selected profile for the project. The profiles describe investigation needs and operate independently of the screening weights. A and B have their own readiness results. Further investigation can be prepared specifically to resolve gaps.

## Constraint states

The requirement state may be satisfied, not satisfied, unknown, not applicable, conditional, conflicting or in need of specialist verification. An external source is eligible to support a recorded conclusion when the evidence is marked externally verified and reviewed, has a source reference and date, identifies the reviewer, and records credibility, completeness and relevance. Every finding carries its parcel reference, spatial scope and reason. Applicability depends on the exact screening area, explicit site reference, current material requirement values and applicable source context. Scope and eligibility are evaluated before findings are interpreted. Simultaneous qualifying conclusions that disagree surface as conflict.

A superseding finding replaces one earlier current finding for the same requirement and scope. Earlier records remain visible. Reviewable date fields reject invalid calendar values and future ordering relative to record creation. The application records the reviewer’s assertions and leaves document authenticity, authority and engineering or statutory applicability to human verification.

Direct observations, source reports, estimates, proxies, assumptions, user requirements, external verification, missing, conflicting, historical and superseded evidence have separate labels. Source, date, observation period, retrieval, extent, units, processing, review, verification and limitations can be recorded. Integrity, credibility, completeness and relevance are separate fields. Mapped proximity and historical flood evidence support enquiries. A closed enquiry and a record checksum carry no independent constraint authority. The system uses no confidence percentage.

## Reassessment and reporting

Material requirements, changed screening selections, changed source context and changed linked enquiry material can be compared with a finalised assessment. The application displays the earlier values, current values and affected requirements and enquiries. The earlier analyst reasoning remains in its original snapshot. A recorded finding becomes stale after its target, material requirements or relevant source context changes. The current investigation brief reports the live action assessment and identifies a historical record separately. The existing screening memorandum retains historical context.

Framework settings use `site.framework.settings.v1`. When used, the optional workspace extension retains the action, added requirements, targets and findings. Settings are editable portable records. No cryptographic authentication, role enforcement, scale calibration, or professional judgement evaluation has been conducted. The engineering profile scopes the investigation. It does not establish engineering outcomes.

## Verification

`node --test tests/evidence-framework.test.cjs` exercises action-specific requirements and governance, parcel-specific qualification, source identity changes, record supersession and conflict, no qualification from mapped proxies or closed enquiries, portability and field-level reassessment. Fixtures are fictional. The numerical regional model and preserved legacy controls are verified separately.

## Governance and study implications

The software evaluates the documented readiness of the selected next action. It does not issue an approval or transmit an enquiry. A logged constraint outcome depends on the user’s explicit review and the evidence entered. The verified label describes the reviewer’s record. There are no identity controls, institutional sign-offs, source authentication, external workflow integration or access control roles. Formal referral remains a human decision even when every included finding qualifies.

The project-specific additions are a configurable checklist rather than an empirically calibrated measurement model. The application adds no monetary valuation, option price or probability of approval. Evidence relevance and completeness are documented assertions that would need reviewer guidance and agreement testing before a professional pilot. The preserved assessment snapshot does not freeze the new action profile and findings. The current exported brief is a separate dated record of that action state. An evaluation should test whether independent reviewers use the scope and verification requirements consistently, whether users distinguish preparation from commitment, and whether the process changes perceived decision quality.

The original screening outputs, approved design inputs and finalised assessment format remain the historical baseline. Current tests establish behaviour for fictional fixtures. The new framework’s usefulness, theoretical relationships and stakeholder acceptance require separate research.
