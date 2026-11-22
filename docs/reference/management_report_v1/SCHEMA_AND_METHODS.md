# Management memorandum contracts and methods

## Ordered integration architecture

This release was implemented in two ordered stages. Stage A composes the exact Phase 2 interface into a new stacked layout; Stage B extends the accepted Stage A HTML with reporting. Stage A's browser/unit results, source identities and visual inspection were accepted while no report implementation files existed. The acceptance record is `stage_a_acceptance.json` and the separate artifact is `outputs/site_management_layout_v1/index.html`.

Frozen Stage A files are `management_report_v1/frontend.py`, `layout.js` and `layout.css`. They preserve every original script/data block, move live workflow controls, retain one Leaflet map and replace viewport-constrained right-panel presentation with normal document flow. Stage B's `report_frontend.py`, `panel.html`, `report.js` and `report_ui.css` add the memorandum panel and sixth workflow action without changing those accepted layout files. The final entry point is `outputs/site_management_report_v1/index.html`.

`build.py` checks original input hashes against the fresh 1,093-file inventory and verifies 1,144 unique frozen cell identities. `require_stage_a` authenticates the accepted layout HTML, browser/unit evidence and frozen layout-source hashes before final composition. No historical build or QA writer is invoked. Public examples use only the previously published fictional Phase 2 assessment workspace.

`model.py` and `core.js` supply matching read-only report construction/validation/rendering. JavaScript exposes `ManagementReportCore` in browser/CommonJS; `report.js` exposes `ManagementReportApp`. It reads existing project/register/assessment APIs and does not create a competing source of project truth. The final report's source is a selected finalised assessment, never the old live-project report generator.

The optional `serve.py` binds loopback, serves a fixed allowlist of new/previous public files, rejects traversal/backslash/encoded/symlink paths, omits request URL logging and exposes no POST/project receiver. The large inherited HTML is sent in bounded chunks. Original basemap requests remain separate from operator/assessment records.

## Report construction API

Python:

```python
data = build_report_data(assessment, {
    "report_id": "memo-example",
    "generated_at": "2026-11-14T00:00:00Z",
    "history": project_assessment_records,
    "current_context": {"project": project, "register": register, "evidence": evidence},
    "allowed_cell_ids": actual_frozen_ids,
})
html = render_report(data)
json_text = export_report_json(data)
validation = validate_report(data, actual_frozen_ids)
```

JavaScript uses `buildReportData`, `renderReport`, `exportReportJson` and `validateReport` with the same option keys. `evidence_groups`/`evidenceGroups` exposes the source-status grouping used by the renderer. `now` is an accepted timestamp alias; supplying conflicting `now` and `generated_at` values is rejected. Unknown options are rejected.

Report ID/timestamp can be supplied for deterministic generation. Fixed inputs/options produce deterministic data/HTML within the same runtime. Python/JavaScript construction is checked semantically; numeric string formatting and whitespace need not make their HTML byte-identical. The browser prepares one report object so all output formats use the same reference/time/source/context until explicit regeneration.

The source must pass the preserved assessment validator and have `lifecycle=finalised` with a snapshot. Drafts are rejected rather than issued as final memoranda. Archived, withdrawn and superseded final records can be reported, with visible lifecycle warnings; reporting does not restore them to current status. Source inputs/options are deep-copied/read only, not mutated.

## Structured report contract

The new version is **`site.management.screening-report.v1`**. Source schema: `management_report_v1/report.schema.json`; public copy: `outputs/management_report_v1/management_screening_report.schema.json`.

| Field | Meaning |
|---|---|
| `schema_version` | Exactly `site.management.screening-report.v1`. |
| `report_id` | Local reference, bounded to 160 permitted identifier characters. It is not an authenticated global identity. |
| `title` | Preliminary Investment Screening Memorandum. |
| `generated_at` | Real UTC-second software generation metadata, separate from source/assessment dates. |
| `generator` | Module `management_report_v1`, version `1.0`, method `finalised_as_assessed_snapshot`. |
| `source_identity` | Exact assessment/project ID, revision, scope/linked cells, snapshot schema/capture identity and assessment/as-of dates. Must agree with the source record. |
| `source_assessment` | One complete copied finalised record, including its as-assessed snapshot, reasoning, original statuses, references, provenance and lifecycle. Heavy live GIS payloads are not duplicated into the report. |
| `revision_history` | `provided` plus compact metadata for supplied assessment records. Missing history remains explicitly not supplied; absent records are not invented. |
| `resource_calculation` | Exact output of the unchanged Operator Planner calculator applied to the historical project inputs, with units, assumptions and validation messages. |
| `current_comparison` | Explicitly separate generation-time comparison described below. It does not replace historical fields. |
| `limitations` | Required declared scientific, authority, privacy, saving and research limitations. |

The schema embeds the unchanged assessment contract and applies additional report coherence checks. Unsupported properties, versions, wrong types, unsafe/nonfinite trees, invalid timestamps, source identity disagreement, altered arithmetic, foreign history/current ownership, malformed scope/cells/statuses and inconsistent comparison flags are rejected.

The report is bounded to **16 MiB** of supported formatted UTF-8 JSON. The original source assessment remains subject to its **8 MiB** record bound and all old field/snapshot limits. Compact history is at most **20** records; current task summary is at most **200** records; current dependency changes are at most **five** groups. The exact inline screen disclosure is bounded to **1,500,000 characters**. Larger exact content remains complete in JSON export with an explicit display-bound notice, not silent field truncation.

This is an export/validation contract, not a new project/workspace import or database. Old project, management and assessment import formats retain their own strict parsers and meanings. Report JSON is not accepted as an editable investigation workspace.

## Historical source of truth

All historical facts come from `source_assessment.snapshot`:

- `project_input` supplies the project name/category, electricity/water/cooling/telecom/land/phase declarations and assumptions.
- `selected_cells` and `geographical_evidence` supply assessed alternatives and their original scoped source/model context.
- `evidence_rows` supplies explicitly selected stable-key support with the original row status, finding and verification questions.
- `known_unresolved` supplies other stored evidence-gap context, labelled separately from selected support.
- `tasks`, `task_freshness` and `references` supply full historical enquiry/evidence-review state, notes, ownership, dates and document metadata.
- `source_context_json`, source-specific containers and `model_limitations` retain source identities/dates/hashes, model assumptions and limitations.
- `analyst_decision` supplies the actual finalised disposition, action, rationale, factors, assumptions, limitations and reconsideration conditions.

No live object reference is the sole basis of a historical report. The renderer does not call `OperatorPlannerReport.buildReportData`/the old current-project report path. It does not rebuild old evidence by joining today's registry/map state or insert later task responses into historical records. The source record is retained once in structured data, then read to format executive/annex views.

For example, an assessment finalised at 80 MW continues to show **Requested connection at assessment: 80 MW** after the live project becomes 150 MW. A water task recorded Requested when the assessment was made remains Requested in its historical plan even when the current task says Response received. The current details can appear only in the separate comparison.

## Separate current comparison

`current_comparison` contains `evaluated`, nullable `requires_reassessment`, nullable `evaluated_at`, `evaluation_note`, changed dependency names/messages and nullable `current_summary`.

If no context is supplied, the comparison is explicitly not evaluated; reassessment is unknown, not false. If same-project current inputs are retained in an invalid form state, the historical memorandum remains available with a fixed explanation that current comparison could not be evaluated. No invalid current summary or false freshness claim is made. Malformed context structure/wrong project ownership is rejected rather than mixed into another project's report.

For evaluable context, the core calls the unchanged Phase 2 `assessment_changes`/`assessmentChanges`. It uses the five meaningful dependency groups: operator requirements, scoped selected cells, linked/raw evidence/limits, source/model context, and linked material task/freshness information. The report records dependency names/messages, not a duplicate full live geographical payload.

The compact summary records current project ID/name, A/B selections, requested connection, IT design load, stated average/peak water and task ID/scope/cell/enquiry/evidence/archive states. The renderer places these beside explicitly historical values under **Changes since assessment**. It states which current information was included and the evaluation time. Other live details are not implied to have been evaluated or historically present.

Freshness is not authenticity or correctness. A stale record is not automatically wrong, and matching dependencies are not approval. Source archive/withdrawal/supersession labels remain separate from comparison freshness. Unsaved visible form edits are excluded from the saved source and current in-memory comparison; no automatic rationale update occurs.

## Evidence groups and authority boundaries

The report preserves six original status meanings: descriptive observations, supported conditional/bounded findings, missing evidence, conflicting evidence, further verification required and not evaluable. Selected support and other recorded gaps are explicitly distinguished. An empty selected group is not a claim that the wider stored context contains no such data.

The source types remain distinct: public observations/context, historical model output, operator statements, enquiry workflow, analyst-recorded references and analyst judgement. The application establishes no independent specialist authentication. It does not infer supply from demand, capacity from proximity, safety from modelled zero, requirement satisfaction from Closed or legal applicability from a policy reference.

All four flood products remain separate. Valid-support and positive-only depth statistics retain their denominators; unknown/NoData, modelled zero, coverage/quality and full-cell bound statuses remain explicit. No finite missing-depth cap, combined hazard score or engineering acceptance rule is invented. Facility context remains state-wide and approximate; class C locality records do not establish precise membership in a cell. Capacity observations retain basis/stage/date and are not summed into regional demand or subtracted from utility headroom.

## Existing arithmetic

The only computed planning values reuse the unchanged operator calculator on historical inputs:

1. IT electricity MWh/year = IT MW × 8,760 × utilisation / 100.
2. Facility electricity MWh/year = IT MWh/year × PUE.
3. Site water litres/year = IT MWh/year × 1,000 × WUE in L/kWh IT electricity.
4. Derived average water m³/day = litres/year ÷ 1,000 ÷ 365.

Missing dependencies stay unknown; explicit zero stays zero. Peak/direct-average/requested/contracted/nameplate quantities remain separate declarations. Arithmetic overflow or other calculator limitations are shown as unknown/validation limitations and do not erase an otherwise valid historical assessment. No new GIS, carbon, capacity, utility routing, policy or investment model is run.

## Rendering and print method

Part A has eight concise sections: identification, historical requirements/estimates, alternatives, source-status findings, recorded analyst assessment, historical due-diligence plan, reconsideration/current changes, and recorded conclusion/limitations. Analyst wording is escaped and preserved, not rewritten, graded or embellished.

Part B formats supporting identities/history, historical input/phase assumptions, arithmetic issues, original indices/proxies/population, separate flood support/zero/unknown/bounds, directory precision, matrix/task/reference metadata, source versions/hashes and limitations. It is evidence context, not an assertion that every stored indicator was selected as a rationale factor.

Print readability was checked on actual browser PDFs. The formatted annex uses concise per-observation directory capacity descriptions and source-contract semantics rather than printing raw capacity JSON in narrow columns, duplicated product dictionaries or every column-definition object. The complete raw schema/source/capacity/task history remains in structured export and the bounded screen-only exact-record disclosure. This changes presentation, not source data. Exact raw dumps are excluded from printing; the substantive formatted technical record remains.

`report.css` is shared with the JavaScript renderer as an exact embedded style string, checked by tests. Print CSS supplies A4 margins, repeatable table headings, wrapping, readable units, a separate annex start and flow for long narratives. HTML uses system fonts and a restrictive CSP (`default-src 'none'`, inline styles only, no form/base actions). User text and source URLs remain escaped/inert; no external asset or API is required by the exported memorandum.

Report-only validation also checks the types of raw metadata containers consumed by rendering. The preserved Phase 2 contract intentionally permits broader inert JSON in some source fields; a legacy-valid but malformed facility/flood/source container is rejected with a controlled report validation error rather than causing a renderer exception, repairing history or inventing values. Optional missing/null context remains unknown where supported. Old validators/files remain untouched.

## Browser application and saved state

The user deliberately selects a finalised source and prepares a report. One cached data/HTML object holds report ID, timestamp, source copy, evaluated comparison and the preparation-time workspace signature. Preview, HTML/JSON export and print share it. Later live changes produce a warning; only explicit preparation/regeneration captures a new comparison/time. Source/project changes clear the cache to prevent cross-scenario confusion.

The preview is a sandboxed local `srcdoc` iframe with content-following height, including expansion/collapse. Print waits for the actual memorandum document to load rather than relying on an initially complete `about:blank` frame. The original report viewer remains separate. Opening assessment source/history respects pending form edits.

Reporting never calls the full-workspace save action or clears its unsaved reminder. Legacy project-only export omits tasks/assessments; Phase 1 export omits assessments; full Phase 2 assessment export retains editable investigation state. A report is a separate read-only communication artifact. No report database, cloud/browser persistence, project upload, enquiry/email sending or analytics is added.

## Reproducibility, preservation and research claims

Metadata identifies assessment/project ID, revision, scoped cells, snapshot schema/capture/date, generator method/version, report reference/time, supplied history and comparison status/included summary. Build/frontend/browser/PDF QA hashes identify actual artifacts. These are not signatures, trusted timestamps, authenticated analyst/provider identities or legal evidence custody.

All 1,093 original files are protected by a fresh before/after manifest. Old grids/weights/transforms/OSM/population/flood/audit/registry/planner/register/assessment/sandbox/pages/reports/QA remain preserved. Historical regressions are reported separately with three pre-existing `.DS_Store` errors. No old QA is repaired, no synthetic policy is attached to actual cells and no commit/push is performed.

The artifact supports later evaluation of evidence interpretation, unsupported certainty, enquiry completeness, managerial justification, usability and traceability. Information Quality, Task-Technology Fit and Design Science Research remain proposed research lenses; technical QA/PDF readability does not demonstrate improved managerial decisions or practitioner fit. No participant surveillance, artificial interviews or automatic decision-quality score is supplied. Comprehensive accessibility/cross-browser certification, supervised practitioner evaluation, production security and industrial verification remain future work.
