# Assessment contracts, algorithms and integration

## Versioned architecture

The new package is `analyst_assessment_v1/`. It consumes the exact preserved `outputs/site_due_diligence_v1/index.html`, comparison payload and public facility payload. It adds a fifth workflow action, assessment panel/CSS, schemas and independent core/application scripts. Every original script/data block remains intact. Original operator calculations, evidence builder, map, registry, A/B comparison and due-diligence code continue to execute in their existing versions.

`frontend.py` composes the new static HTML, inserts extension scripts before the final outer body terminator and copies original public payload bytes and fictional examples. It does not mistake an earlier `</body>` inside the preserved report generator for the outer HTML terminator. `build.py` authenticates input identities against the fresh pre-implementation inventory, checks all 1,144 unique cell IDs, writes only new versioned outputs and records manifests. No historical build/QA writer is called and no scientific values are recalculated.

`model.py` and `core.js` implement matching assessment operations. JavaScript exposes `AnalystAssessmentCore` in the browser and CommonJS. `assessment.js` exposes `AnalystAssessmentApp` and keeps independent assessment arrays keyed by the actual operator project ID. It reads live project/register/evidence context through existing public interfaces, observes original UI mutations/events, and synchronises actual original closure-based controls as well as public API calls. Deleting a project prunes its in-memory assessment collection; duplicate creates a blank collection; clear preserves historical assessments and lets dependency differences flag them.

The application appends controls and event handling without editing the old source scripts. Capture-phase confirmation protects known destructive/replacement actions before original handlers run. Separate form-dirty tracking prevents visible assessment edits being silently replaced by unrelated re-rendering. A requested `beforeunload` warning is browser-controlled; it does not supply recovery or persistence. Explicit full exports mark their included record states as exported. Legacy/Phase 1 exports cannot mark assessment histories saved.

`serve.py` is an optional static loopback server on port 8003. It uses an explicit public-file allowlist, refuses traversal/encoded paths/backslashes/symlinks, omits request URL logging, and provides no POST/project-upload/database/enquiry endpoint. Bounded output chunks serve the large inherited GIS HTML. The old public download routes remain available through their existing allowlists. Private workbook/research-source directories are not exposed.

## Separate contracts

The original contracts retain their meaning and bytes:

- `site.operator.project.v1` — operator project brief.
- `site.management.workspace.v1` — projects plus Phase 1 registers.
- `site.due_diligence.register.v1` — project-owned collection of tasks.
- `site.due_diligence.task.v1` — enquiry, evidence-review and dependency record.

Phase 2 introduces `site.analyst.screening-assessment.v1`, `site.analyst.snapshot.v1` and `site.analyst.assessment-workspace.v1`. Sources of truth are `assessment.schema.json` and `schema.json`; generated public copies are `assessment_record.schema.json` and `assessment_workspace.schema.json`. The workspace embeds unchanged legacy project/task contracts and the new assessment contract for standalone validation.

The envelope has this shape:

```json
{
  "schema_version": "site.analyst.assessment-workspace.v1",
  "workspace_id": "assessment-workspace-example",
  "active_project_id": "project-example",
  "projects": [
    {
      "project": { "schema_version": "site.operator.project.v1", "...": "complete unchanged project" },
      "register": { "schema_version": "site.due_diligence.register.v1", "project_id": "project-example", "tasks": [] },
      "assessments": []
    }
  ]
}
```

The project object here is abbreviated; use the generated fictional files as valid complete imports. Empty workspaces have an empty project list and null active ID. A non-null active ID must identify a contained project. Each register/assessment must belong to its enclosing project. Assessment IDs are unique across the workspace. Live/historical task ownership cannot cross projects. Reference identities are qualified by task ID because the Phase 1 contract guarantees reference-ID uniqueness within a task rather than globally.

## Assessment record fields

The schema rejects unsupported properties rather than silently accepting future fields. All contract fields are explicit; dates can be null in a draft.

| Fields | Meaning |
|---|---|
| `schema_version` | Exactly `site.analyst.screening-assessment.v1`. |
| `assessment_id`, `project_id` | Stable record identity and owning operator project. Allowed identifiers are bounded to 80 characters. |
| `scope`, `linked_cells` | `project`, `A`, `B` or `comparison`; explicit original A/B IDs, null in unused scope positions. Comparison needs both distinct actual cells. |
| `stage` | Exactly `preliminary_investigation`, keeping the action distinct from approval or capital commitment. |
| `revision`, `predecessor_id`, `superseded_by_id`, `revision_reason` | Local revision chain, explicit reason and linked replacement identities. A substantive revision gets a new assessment ID. |
| `created_at`, `updated_at`, `finalised_at`, `lifecycle` | Real UTC-second metadata; lifecycle is `draft` or `finalised`. No final timestamp/snapshot in a draft. |
| `analyst_identifier`, `analyst_role` | Self-declared identifier/pseudonym and optional role, each at most 200 characters. No authentication. |
| `assessment_date`, `evidence_as_of` | Analyst-entered real ISO calendar dates. They state the record's asserted dates, not trusted source monitoring or authenticated time. |
| `disposition` | `not_assessed`, `advance_due_diligence`, `hold_pending_evidence` or `deprioritise`. No numeric rank or inferred recommendation. |
| `next_action`, `rationale`, `principal_factors` | Analyst's proposed investigation, explanation and factors considered. |
| `information_limitations`, `unresolved_requirements`, `assumptions` | Explicit unknowns, limitations and assumptions affecting the judgement. |
| `reconsideration_conditions`, `next_investigation_actions`, `comments` | Conditions that warrant review, proposed next enquiries and optional comments. Main text fields are bounded to 8,000 characters each. |
| `evidence_links` | Up to 40 distinct `{scope, requirement_key}` geographical evidence-row links. |
| `linked_task_ids` | Up to 200 distinct linked task IDs in the owning project/scope. |
| `linked_references` | Up to 100 distinct `{task_id, reference_id}` pairs belonging to explicitly linked tasks. |
| `linked_requirement_keys` | Up to 80 stable keys matching selected rows or linked task requirements. |
| `source_product_ids` | Up to four distinct canonical flood source products, available only for geographical scopes. |
| `operator_sections` | Up to six selected sections: identity, electrical, water, cooling, telecom and land. The complete project brief is still captured for context. |
| `analyst_observations` | Up to 20 unique observation records with ID, text, limitations and fixed `analyst_observation` source type. Observation text/limits are bounded to 4,000 characters. |
| `archived`, `withdrawal_reason` | Explicit lifecycle visibility/withdrawal metadata, separate from historical decision content. |
| `lifecycle_events` | Up to 20 explicit archive/restore/withdraw/restore-withdrawn events, each with action, reason and real UTC timestamp. Earlier event reasons remain after restoration. |
| `provenance` | Original source assessment/project identities and independent-copy notice after import. It does not authenticate continuity. |
| `snapshot` | Null in a draft; independent structured as-assessed context when finalised. |

Finalisation requires meaningful analyst identifier, assessment date, evidence-as-of date, a disposition other than Not assessed, next action, rationale, limitations, unresolved-requirement statement and reconsideration conditions. It checks linkage/record validity and copies context. It does not require verified engineering capacity as a prerequisite for further investigation, and does not grade the correctness of the argument.

## Snapshot structure and historical integrity

The finalised snapshot has these explicit components:

| Component | Content |
|---|---|
| `schema_version`, `captured_at` | Snapshot version and capture timestamp matching finalisation. |
| `project_input` | Deep copy of the complete unchanged project brief, including original assumptions and selection context. |
| `selected_cells` | Scoped original A/B identities; unused scope positions remain null. |
| `geographical_evidence` | Scoped cell IDs/state plus copied original screening, Phase 2A/2B, source-specific flood products and state-wide facility context. |
| `evidence_rows` | Explicit selected scope/key pairs and exact original row meanings, requirement-value JSON, evidence, status, finding and verification questions. |
| `source_context_json` | Copied source identities/versions/hashes/run context where available. Missing metadata is not invented. |
| `model_limitations` | Original evidence/model limitations. |
| `tasks` | Full copies of selected Phase 1 task records, including their original enquiry/evidence status, notes, reference metadata and dependency context. |
| `task_freshness` | As-assessed needs-review flags and dependency reasons for those tasks. |
| `references` | Selected task-qualified reference copies, matching the corresponding historical task metadata. |
| `known_unresolved` | Original scoped matrix gaps/conflicts/not-evaluable findings, separate from the analyst's written interpretation. |
| `analyst_decision` | Copy of analyst reasoning, choices and supporting-link selections; final record reasoning must agree with it. |
| `dependency_context` | Fixed groups used for later meaningful-context comparison. |

Source-specific JSON containers preserve structured copied values without imposing new scientific schemas or changing old source semantics. They are parsed as finite inert JSON with safety/type/identity checks, rather than evaluated or fetched. The viewer displays the stored snapshot, not an automatically rebuilt approximation of the past. Source metadata and original uncertainty remain present even when the analyst selects only a subset as explicit support.

Core APIs use independent copied records. `update_draft`/`updateDraft` refuses finalised records and protected identity/history fields. Finalisation captures all dependencies and sets the lifecycle/timestamp only after validation. `commit_finalised`/`commitFinalised` refuses overwrite of an already finalised ID and checks the predecessor's owner/revision/supersession relationship. Substantive changes therefore need a new record, not an in-place revision of the old rationale.

Archive/withdrawal affect explicit lifecycle metadata and append a reasoned event; restore-withdrawn clears the current withdrawal marker while retaining its earlier event/reason. Supersession updates the prior record's successor link. These actions do not rewrite the saved analyst decision or as-assessed snapshot. The event bound rejects further changes rather than silently truncating history. Exported JSON is user-editable, so matching fields and structural checks establish internal consistency rather than source truth. There is no signed audit, authenticated analyst or trusted timestamp. Build/browser hashes identify artifacts, not legal evidence custody.

## Stable evidence and source linking

The unchanged evidence builder provides canonical preferred-state, electricity, water, cooling, telecom, land, flood, development-context and regulatory domains. Ordinary keys are `operator.v1/<domain>`. Flood keys are `operator.v1/flood/<product_id>` with exact IDs `riverine_rp50`, `riverine_rp100`, `coastal_rp50`, `coastal_rp100`.

Links resolve against actual eligible rows and owning project tasks; not the row's screen position. A/B scope restricts geographical rows to the relevant alternative and permits project-wide tasks as supporting context. Comparison includes both alternatives. Project scope links project-wide tasks/operator context and does not claim a geographical flood product. Manual Phase 1 enquiry keys remain legitimate task links without becoming invented source matrix rows.

Reference IDs resolve through their selected task, and selected reference metadata must match that historical task copy. A live task may later be archived/removed while its copied historical evidence remains valid as a historical record. Finalised imports therefore validate against their historical task/reference snapshots rather than requiring the old task still to exist live. Drafts, by contrast, need valid current task/reference links before finalisation.

The interface distinguishes public observations/context, modelled geographical findings, operator assumptions, task workflow, analyst-recorded references and analyst observations/judgement. It establishes no independent specialist authentication. A class C facility locality cannot prove precise cell membership; substation proximity cannot prove deliverable MW; modelled zero cannot prove flood safety; Closed cannot prove requirement satisfaction. Original evidence statuses remain separate from task review status and analyst disposition.

## Reassessment algorithm

For a finalised record, compute relevant current dependency context and compare with the saved dependency context without mutating the record. The fixed groups are:

1. `project_requirements_json`: all meaningful resource/phase inputs and identity category, development type, commissioning year and preferred state. Project name/description and fictional-display marker are excluded. Operator-section selections identify declared support but do not discard the full meaningful project context.
2. `selected_cells`: original/current identities for the assessed scope. A-only records do not automatically depend on B's selection; comparison depends on both. Project scope claims no cell.
3. `evidence_json`: explicitly linked rows plus the full raw geographical context for the assessed scope, original limitations and disabled capacity/policy flags. Exact values, not only rounded display strings, are considered.
4. `sources_json`: the supplied source/model context for geographical scopes; none is inferred for a project-only assessment. Because all scoped geographical context is retained, its source metadata is conservatively part of the context even if not individually selected as a supporting checkbox.
5. `tasks_json`: linked tasks' material definitions, requirements, scope/cell, statuses, notes, references, archive/manual-review/dependency history and current Phase 1 freshness. Missing linked tasks are represented explicitly. Pure assignment/contact/suggested-role/priority/request/follow-up/response-date/timestamp/scenario-name metadata is excluded from material comparison; its original values still remain in the full historical task copy. Reference dates/limitations remain material evidence metadata.

The comparator parses embedded JSON semantically. Equivalent Python/JavaScript numeric formatting or object-key order does not produce a false change. Actual raw source/value changes, source identity/version updates, status changes, new responses/references, task staleness/archive/removal and relevant requirement/selection changes do.

Unequal groups produce explanatory Requires reassessment messages and current context for inspection. A draft has no finalised judgement/snapshot to declare stale. A stale finalised record is not automatically wrong; its reasoning is preserved and the analyst decides what to do next.

`revise_assessment`/`reviseAssessment` requires a reason, creates a new ID with incremented local revision and predecessor ID, uses current selections, carries editable prior reasoning/support as a starting point, and resets disposition to Not assessed. The analyst must choose the new disposition. Draft creation alone does not mark the parent superseded. Finalisation/commit establishes the successor relationship; earlier reasoning/snapshot remains inspectable in All history. Reassessment starts from a current finalised record rather than an already superseded predecessor. Revision graphs must be owner-consistent and internally coherent, without dangling/cyclic claims.

## Import/export and identity remapping

The unified parser accepts full Phase 2, valid Phase 1 management workspaces and valid old project-only JSON. Legacy adaptation wraps projects/registers unchanged and gives them empty assessment arrays. Existing dedicated legacy/Phase 1 import/export controls also remain available. Their files do not acquire hidden new meanings or include assessment history.

The browser first parses and validates the complete input, checks scenario/size limits, and prepares/validates remapped copies. It transfers the unchanged project/register portion through Phase 1's existing importer, which assigns its own actual new IDs. The assessment integration then builds explicit maps from original project/task/reference identities to those actual imported values. Task-qualified reference map keys prevent different tasks' same-named references being confused.

The assessment remapper maps live and historical project/task/reference/assessment IDs, predecessor/successor links, selected link arrays, historical task/reference/freshness copies, saved decision selections and dependency task containers. Historical-only IDs receive independent mappings even when the corresponding live task was removed. It retains old field values and provenance; it never replaces an old task snapshot with the newly imported current task.

Prepared remapped relationships are validated before application. Unexpected application failure removes only newly created scenarios/history and restores the previous active scenario; existing projects/registers/assessments are retained. The source active scenario is restored using its actual new project identity. Re-import creates another independent copy rather than merging, overwriting or claiming authenticated continuation.

Full export validates coherence and includes all drafts/finalised/history/snapshots for the chosen scenarios. An active-only export includes that scenario's complete history. Legacy project export and Phase 1 management export intentionally omit Phase 2 assessments and cannot count as saving them. The original operator reports retain their purpose; no Phase 3 report is created.

## Validation and bounded operation

Bounds are 20 MiB supported UTF-8 formatted full workspace, 8 MiB per assessment record, 20 projects and 20 assessment records per project. The unchanged Phase 1 project/register portion is also validated under its 5 MiB bound, with 200 tasks/project and 20 references/history events per task. Text/selection limits above, explicit snapshot container bounds and lifecycle/history bounds in the schemas further constrain the prototype. Reaching a bound rejects the operation instead of silently dropping history; export it before starting a separately identified investigation.

Both implementations reject unsupported versions, types/properties, malformed or duplicate IDs, inconsistent ownership/scope/revision/snapshot links, unknown actual selected/linked cells when supplied the authenticated cell set, unknown source products/keys, invalid dates/times and over-limit structures. The raw parser rejects duplicate object fields, nonfinite numbers, prototype-related keys, unsupported controls, unpaired Unicode surrogates, excessive nesting beyond 24 and excessive generic arrays. Embedded raw JSON is parsed under the same inert finite-tree safeguards. Invalid imports are rejected as a whole.

The UI has the actual frozen-cell allowlist. Lower-level validation functions accept it explicitly for independent callers; a syntactically plausible `JNS-xxxxx` identifier alone is not enough to establish real membership. Schema/data integrity does not authenticate arbitrary user-edited source assertions. Analyst text is escaped/inert, no documents are uploaded/opened, and no reference URL is automatically fetched.

## Existing mathematics and scientific preservation

No assessment score or engineering threshold is calculated. The original operator arithmetic remains IT MWh/year = IT MW × 8,760 × utilisation; facility MWh/year = IT MWh/year × PUE; water litres/year = IT MWh/year × 1,000 × WUE; average m³/day = litres/year ÷ 1,000 ÷ 365. Missing inputs remain unknown and explicit zero stays zero. Peak/requested/contracted/nameplate inputs remain separate. Original validation/reconciliation prompts remain prompts, not acceptance rules.

All 1,144 frozen geometries, original index weights/transforms/values, OSM/population, separate Phase 2A/2B flood products and support/bounds, audit, comparison releases, registry observations, Operator Planner, Due-Diligence Register, synthetic sandbox and old QA remain untouched. No capacity subtraction, water/fibre availability inference, policy-compliance verdict, carbon forecast, investment ranking or fictional P/H/D policy application to real cells is added.

## Verification and research limits

New independent Python/JavaScript checks exercise lifecycle, snapshots, identity/remapping, semantic changes, safety bounds and preservation. Genuine Chrome exercises actual controls, file downloads/imports, map/registry/comparison preservation, keyboard/mobile use and observed network privacy. QA records the exact tested HTML hash; stale browser evidence cannot authenticate a different generated page.

Historical results remain separate, including three pre-existing `.DS_Store` errors. The fresh 1,002-file inventory captures the current original bytes/Git state and is compared after implementation. No commit/push or historical repair is performed.

Technical tests do not validate analyst argument quality, practitioner task fit, identity, source authenticity, utility/parcel serviceability or legal/engineering decisions. There is no participant surveillance, background study analytics or invented interview finding. Structured fields/exports support a future independent evaluation rubric; supervised practitioner evaluation and comprehensive accessibility/cross-browser certification remain future work. Phase 3 is a separate design-only contract.
