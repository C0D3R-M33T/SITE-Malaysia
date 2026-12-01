# RCEA domain and schemas

The application stores one versioned RCEA project graph per active operator project. Its schema identity is `site.eatif.rcea-project.v1`. The combined transport identifies itself as `site.eatif.workspace.v1`. An exact reference contains `id` and `revisionId`. Every material graph row binds `projectId`.

| Logical record | Storage and boundary |
|---|---|
| P and I | `project` holds framing and fictional classification. `alternatives` carry the geographic reference, level of precision and assumptions. |
| R and C | `requirements` carry the condition, units, effective date, owner, scope and change reason. Each `claim` is one scoped proposition with requirement revision links and a description of what it assesses. |
| E and CE | `evidence` records source, period, scope, method, quality and rights. Each argument in `links` records relationship, rationale, qualification, reviewer, scope and eligibility. Multiple arguments may use the same evidence revision. |
| A, policy and O | `actions` bind profile, exact policy and authority. `obligations` bind exact action, requirement and claim revisions, aggregation, materiality, scope, eligibility, dependencies and any conditions. |
| V | `tasks` bind several claims and obligations. Progress, independent review and evidence sufficiency retain distinct meanings. |
| S and D | `assessments` contain prospective snapshots and recommendations. `decisions` are separately entered documentary assertions with delegation, disposition, date, conditions and reason. |
| Change governance | `supersessions` link exact old and replacement evidence in a specified claim scope. `reviews` retain dependency values and a reviewer’s explanation. |

Runtime validation enforces unique revision keys, preceding revisions, matching graph ownership, exact references, evidence scope, protected duties and dependency cycles. Assessment validation re-evaluates the captured policy result and verifies captured revisions against retained records. Source bytes, reviewer assertions and independent authentication have different meanings.

The workbench supports validated revision creation, structured RCEA import/export and separate report and assessment entry. Complex graph records are entered in editable JSON templates. The manual worksheet is a separate instrument with its own schema. See [domain and transport schemas](schema/) and [independent cases](oracle/).
