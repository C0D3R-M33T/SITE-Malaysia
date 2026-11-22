# Technical design, data contract and methods

## Scope and architecture

This package is a versioned workflow layer above the unchanged Operator Planner v1.0. It adds no GIS model, resource-availability model, ranking, prediction, investment recommendation, statutory decision or engineering acceptance test. Original project arithmetic and evidence generation still run in the original modules.

`build.py` authenticates input hashes against the fresh pre-implementation 920-file inventory, confirms 1,144 unique screening cells, creates only fictional demonstration data, and composes a new static page through `frontend.py`. The frontend starts with the exact original `outputs/site_operator_planner_v1/index.html`, adds a register panel, progressive evidence disclosure, workflow navigation, CSS and new scripts, and copies the original comparison/registry payloads byte-for-byte. Original script/data blocks remain intact. Extension scripts are inserted before the final outer HTML body terminator; an earlier literal `</body>` inside the original report-generator script is not treated as the document terminator.

`core.js` exposes `DueDiligenceCore` in browsers and CommonJS. `model.py` supplies matching Python operations for validation, task creation, suggestions, immutable updates, review, explicit JSON transfer and demonstration generation. `register.js` binds the new panel to the existing public planner/evidence/map APIs and also observes the actual original UI lifecycle events. Registers are held in an in-memory map keyed by project ID. Synchronisation prunes deleted scenarios and creates blank registers for new projects. There is no implicit browser or server persistence.

The original planner's lexical UI event handlers continue operating. New synchronisation handles those events as well as wrapped public calls, including cell-controller changes. This avoids relying only on patched exported methods when old buttons invoke private closure functions. Scenario changes reset the selected task editor without changing other scenarios' records.

The optional `serve.py` binds `127.0.0.1`, serves a fixed public allowlist and omits request URL logging. It has no POST handler, database, upload receiver or enquiry transmission. Traversal, backslashes, encoded traversal, symlinks and private files are refused. Large GIS HTML responses are written in bounded chunks. Browser basemap/library GET requests remain separate from project records.

## Contracts and compatibility

The unchanged `site.operator.project.v1` contract remains the sole operator brief schema. All old root fields and null/zero/unit meanings remain intact. The new management envelope wraps that object rather than adding task fields to it:

```json
{
  "schema_version": "site.management.workspace.v1",
  "workspace_id": "workspace-example",
  "active_project_id": "project-example",
  "projects": [
    {
      "project": { "schema_version": "site.operator.project.v1", "...": "the complete unchanged project object" },
      "register": {
        "schema_version": "site.due_diligence.register.v1",
        "project_id": "project-example",
        "tasks": []
      }
    }
  ]
}
```

The illustrative project above is abbreviated and is not a valid import by itself. Use the generated fictional workspace files as valid complete examples.

Sources of truth are `due_diligence_register_v1/schema.json`, `task.schema.json` and `domain_mapping.json`; generated public copies are `management_workspace.schema.json`, `task.schema.json`, `legacy_project.schema.json` and `domain_mapping.json`. The workspace schema embeds the unchanged project contract and the task contract for standalone validation. Both Python and JavaScript apply structural and semantic checks; schema validation alone does not establish dependency freshness or source authenticity.

An empty workspace has no projects and a null active ID. A non-null active ID must identify a project in the envelope. Registers and tasks must belong to the enclosing project. Project IDs are unique; task IDs are unique across a workspace; reference IDs must be unique within each task. On import all project, task and reference IDs are remapped for independent copies. Remapping prevents collisions rather than claiming continuity of authenticated identity. Human scenario references and historical dependency snapshots remain provenance.

Legacy JSON is imported/exported through the unchanged planner controls. A legacy import starts a blank register. Management import uses its own control and accepts only the new envelope. It validates the complete workspace and checks total scenario bounds before applying it; it never merges into an existing project. The imported active scenario is preserved through the actual project-ID remap. Re-importing creates independent copies. Duplicate project deliberately resets its register; workspace import, in contrast, carries copied investigation history with new record identities.

The unchanged legacy exporter also retains its calculation-validity rules. The management core validates the old input schema and record integrity; the original project form remains responsible for showing original calculation/reconciliation issues. A management file is a workflow record, not proof that arithmetic assumptions are physically plausible. Existing operator JSON/HTML reports remain unchanged and contain no due-diligence tasks. No Phase 3 report is added.

## Task fields

All task fields are explicit in the versioned schema; nullable dates are distinct from empty text. Unsupported properties are rejected. The table groups related fields without changing their separate storage.

| Fields | Contract and meaning |
|---|---|
| `schema_version` | Exactly `site.due_diligence.task.v1`. |
| `task_id`, `project_id` | Stable task identity and owning project, each an allowed ID of 1–80 characters. |
| `scenario_reference` | Human-readable original scenario description/name, at most 160 characters. This is provenance, not the foreign key. |
| `scope` | Exactly `project`, `A` or `B`. |
| `linked_cell_id` | Null for project-wide enquiries; actual frozen `JNS-xxxxx` cell ID for A/B enquiries. Historical original cell is retained until explicit relinking. |
| `domain`, `requirement_key` | Canonical evidence domain or documented manual extension, plus stable requirement/source-product key. Key at most 240 characters. |
| `origin` | `suggested` or `manual`. Canonical exact keys are required for suggested items; manual extensions do not claim a source matrix row. |
| `title` | Nonblank, at most 500 characters. |
| `information_needed`, `reason`, `unresolved_fact` | Separate question, rationale and unestablished fact; each at most 4,000 characters. |
| `available_evidence_summary` | Analyst-readable snapshot summary; at most 8,000 characters. Editing this text does not modify source evidence. |
| `suggested_role`, `responsible_organisation`, `assigned_contact` | Generic verification channel and analyst-entered responsibility/contact, at most 1,000 characters each. No provider contact occurs. |
| `enquiry_status` | One of the seven enquiry workflow states. Independent of evidence status. |
| `evidence_status` | One of the seven analyst evidence-review states; additional justification requirements apply. |
| `request_date`, `follow_up_date`, `response_date` | Null or real ISO calendar date. No automated external scheduling. |
| `analyst_notes`, `evidence_review_notes` | Separate workflow and evidence-review notes, at most 8,000 characters each. |
| `not_applicable_reason` | At most 4,000 characters; required when evidence status is `not_applicable`. |
| `manual_review_reason` | At most 4,000 characters; a nonblank value explicitly requests review even without changed dependencies. |
| `evidence_references` | Up to 20 metadata records described below. No document contents. |
| `priority` | `none`, `low`, `normal` or `high`; explicitly analyst-assigned, never computed. |
| `archived` | Boolean, reversible archival state. Archived history is retained in exports and duplicate checks. |
| `created_at`, `updated_at` | Real UTC timestamps at second precision; local editable-file metadata, not a trusted signed audit. |
| `dependency_snapshot` | Relevant requirements, cell, source identities and exact linked evidence at creation/last explicit review. |
| `review_history` | Up to 20 explicit mark/review/relink events with reason, timestamp, original/new links and previous snapshot. No silent truncation. |

New tasks start Not requested / Not assessed, no priority and no references. The core generates independent identities. Task creation/update validates the complete candidate before accepting it. Core operations return independent records; the browser owns its current in-memory register and applies the validated returned values. Edit preserves task ID and project ownership. The interface offers reversible archive/restore rather than destructive item removal. The core also provides an explicitly confirmed removal operation for callers.

Each reference contains `reference_id`, `title`, `provider`, nullable `reference_date`, `source_url_or_local_reference`, `document_reviewed`, `limitations`, `authority`, `instrument_identifier`, `jurisdiction` and `applicability_enquiry`. Titles/providers/authority/instrument/jurisdiction are bounded to 500 characters, source reference and applicability enquiry to 2,000, limitations to 4,000. Strings are inert metadata; no local file or URL is automatically accessed. HTTP(S) URLs and inert local references are supported; active URI schemes and protocol-relative references are rejected.

Review states `reviewed_insufficient`, `conflicting` and `reviewed_supporting_documentation` require nonblank evidence-review notes and at least one titled reference with a source reference and `document_reviewed=true`. These constraints make the analyst record explicit; they do not authenticate it. `not_applicable` requires a reason. Other combinations, including Closed with insufficient evidence, are legitimate records. There are no automatic transitions or capacity/approval verdicts.

## Input validation and bounds

Both cores reject unknown schema versions, wrong types, unsupported fields, overlong strings, malformed or duplicate IDs, incorrect ownership, unknown actual selected/linked cells, malformed dates/timestamps, inconsistent snapshot identities and invalid history links. Suggested keys must match exact canonical domain/product identity; arbitrary prefixes cannot impersonate the evidence matrix.

The raw parser rejects duplicate object fields, prototype-related keys (`__proto__`, `prototype`, `constructor`), nonfinite numbers, excessive nesting beyond 24, arrays beyond the generic 1,000-entry guard, unsupported control characters and unpaired Unicode surrogates. Input and the supported formatted export must fit 5 MiB UTF-8; core validation also enforces 20 projects, 200 tasks per project, 20 references per task and 20 review-history events per task. Unknown/future fields are rejected rather than silently ignored. An invalid file is rejected as a whole. No partially imported register is presented as complete.

These are prototype data-integrity safeguards, not production authentication or tamper protection. The JSON file can be edited by its holder. A structurally valid analyst assertion remains an assertion. Reassessment compares recorded dependencies, not provenance signatures or the truth of a provider response. Local timestamps and references do not create legal evidence custody.

## Evidence-to-investigation algorithm

1. Call the unchanged evidence builder for the active operator project and the preserved comparison/registry payloads.
2. Resolve canonical domain and A/B scope from each actual matrix row. Create ordinary stable keys as `operator.v1/<domain>` and flood keys as `operator.v1/flood/<product_id>`.
3. Ignore the no-location placeholder. Do not automatically suggest purely descriptive development context or a matching preferred-state row. A preferred-state conflict may be suggested for review. Ten ordinary/flood enquiries per selected cell are typical for the supplied matching-state case, rather than a fixed hard-coded completeness target.
4. Copy the row's available statements, finding and verification questions into suggested text; select a generic role from the explicit domain mapping. Do not infer capacity or invent a missing observation.
5. Show individual Add actions. Nothing is inserted until the analyst chooses it. Manual enquiries supply questions absent from the matrix.
6. Deduplicate a suggested task on owning project, scope, original linked cell, domain and stable key, including archived history. Restore/review the existing task or create an intentionally distinct manual question instead. A and B remain separate. A new cell can receive a new enquiry while the old original-cell task remains stale history.

The new layer does not change any of the original six evidence statuses: `available_descriptive_evidence`, `supported_conditional_finding`, `further_verification_required`, `missing_evidence`, `conflicting_evidence`, `not_evaluable`. Task status is separate. No register action rewrites the source matrix, the operator-stated requested capacity, a flood result or an experimental index.

## Dependency and staleness algorithm

Each task stores four dependency groups. Recomputing the corresponding context for the current project yields a potential new snapshot. Relevant groups are compared structurally and deterministically; no collision-prone hash alone is used to decide equivalence. Embedded JSON is compared semantically across Python and JavaScript, so formatting differences such as `1e-08` and `1e-8` do not cause false warnings.

| Group | Stored and compared context |
|---|---|
| Requirements | Domain-specific operator inputs; null slots make irrelevant sections explicit. Identity dependency uses category, development type and commissioning year, not merely a name change. |
| Cell | Scope, current selected cell ID and stored state. Project-wide context has no cell. |
| Sources | Preserved grid identity/version where present; domain-specific geographical metadata, facility sources or flood product/source hashes and Phase 2B run identity where relevant. Missing metadata remains missing. |
| Evidence | Stable key, original matrix status, requirement-value JSON, exact/raw relevant evidence, finding, verification questions and flood source-product ID. Display rounding is not the sole change detector. |

Requirement dependencies are deliberately conservative within their domain:

| Task domain | Relevant project sections |
|---|---|
| Electricity | Identity, electrical, land/phases. |
| Water or cooling | Identity, electrical, water, cooling, land/phases. |
| Telecom | Identity, telecom, land/phases. |
| Land or flood | Identity, land/phases. |
| Preferred state | Preferred state only. |
| Development context | Identity. |
| Regulatory | All resource sections, identity and preferred state. |
| Manual access/community/environment/other | All tracked sections, a conservative analyst enquiry context. |

Electricity uses original raw power distance; land uses area; manual access/community can retain raw road/population context. Flood retains its selected product's exact Phase 2A/2B evidence, support/bounds and source identity. A source version or sub-display-precision raw change can therefore trigger review. Project-wide enquiries do not inherit a selected cell or its utility evidence. There is no cross-site capacity aggregation.

Any unequal group produces a **Needs review** flag and an explanation: relevant requirements changed, selection changed/cleared, source identity/version changed, or evidence row changed/unavailable. A nonblank manual review reason is an additional independent trigger. `task_changes`/`taskChanges` do not mutate the task, invalidate it or decide whether previous evidence is adequate.

When a selected cell is cleared, current context explicitly shows no selection; the task retains its old linked cell and history. A location task cannot be acknowledged onto a null cell. A changed cell requires explicit relink rather than generic acknowledgement. An explicit review reason is required and history capacity is checked before updating. History stores the prior snapshot and link; current dependencies become the new snapshot and the manual flag is cleared. No notes or references are discarded.

The core review function preserves both enquiry and evidence states. The interface presents a deliberate reopening action: evidence status becomes Not assessed by default when the analyst records review/relink, with an unchecked explicit reassessment confirmation required to retain the earlier analyst status. Enquiry progress remains unchanged. This keeps an altered project from silently inheriting an earlier analyst conclusion. A closed task can still be stale; a fresh snapshot establishes only that recorded dependencies match.

## Existing calculations and scientific boundaries

No new quantitative suitability model is introduced. The unchanged operator calculator retains the four annual/average arithmetic formulas:

- IT MWh/year = IT design MW × 8,760 × average utilisation fraction.
- Facility MWh/year = IT MWh/year × annual PUE.
- Water litres/year = IT MWh/year × 1,000 × annual WUE in L/kWh IT energy.
- Derived average water m³/day = litres/year ÷ 1,000 ÷ 365.

Missing dependencies remain unknown and explicit zero remains zero. Requested/contracted utility capacity, peak power/water, renewable production and backup remain separate direct inputs. The old 20%-relative-to-larger direct-average/WUE-derived-water reconciliation prompt remains a prompt, not an acceptance threshold. The new register simply allows responsibility and evidence questions about those assumptions to be tracked.

The original 1,144 frozen cell geometries, scores/weights/transforms, OSM infrastructure, population, Phase 2A/2B flood processing/results, scientific audit, comparison versions, registry observations, synthetic sandbox and historical QA are unchanged. Separate riverine/coastal return-period products retain their own denominators, unknowns, modelled zeros and exposure bounds; no new combined hazard score is made. There is no available-capacity subtraction, firm-renewable substitution, water service inference, carrier route inference, density-overload conclusion, carbon model or policy-consequence computation.

## Display and decision authority

The system decides record validity, identity linkage, duplicate detection, filter membership, workflow counts and whether recorded dependencies differ. The analyst decides what to investigate, who owns it, what priority to give it, what a response says and how to record review. External providers, engineers, landowners and authorities remain the relevant channels for serviceability, design and applicability evidence. Source observations and model findings remain their original bounded statements. None of those roles is collapsed into task completion.

The dashboard uses non-archived records and overlapping counts: Current tasks; Outstanding (not Closed/Cancelled); Not yet requested (Not requested/Request prepared); Requested/awaiting (Requested); Response/evidence review (Response received/Under review or Received unvalidated evidence); Evidence unresolved (everything except Reviewed supporting documentation/justified Not applicable); Needs review (automatic dependency difference or manual flag); Closed/Cancelled. The last two excluded evidence states remain analyst records. No count or proportion is interpreted as feasibility or approval.

## Build and verification outputs

`generation_manifest.json` records old input identities, new package source identities, generated public artifacts and final HTML hash. `frontend_manifest.json` records the old source HTML, new HTML and byte-identical payload hashes. The before/after inventory authenticates every pre-existing file independently of Git tracking. New QA records record actual Python/JavaScript/browser counts and bind Chrome evidence to the tested HTML identity. Historical regressions are reported separately so three pre-existing `.DS_Store` preservation errors cannot be described as an all-pass history.

Builds write only to the designated new output paths (or caller-supplied external test directories) and reject symlink destinations. No old build or QA writer is invoked. Public generated data contains fictional projects only. The existing root handbook remains an earlier historical snapshot; these versioned documents explain this phase's additions.
