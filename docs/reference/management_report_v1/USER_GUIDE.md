# Management Workspace and screening memorandum user guide

## Open and navigate

Open **`outputs/site_management_report_v1/index.html`**, or run `.venv/bin/python -B -m management_report_v1.serve --port 8004` from the repository root and visit `http://127.0.0.1:8004/`.

The map now spans the page above the management dashboard. Scroll normally to reach forms, evidence, enquiries, assessments and reporting. The header identifies the Management Workspace; the actual Operator Planner, Due-Diligence and Analyst Assessment versions retain their own labels.

The six workflow actions are Define project, Select areas, Review evidence, Plan due diligence, Record screening assessment and Management report. They jump to existing sections rather than forcing a wizard. Jump to map, Jump to management dashboard and Return to workflow offer convenient navigation. The compact summary near the map follows the active project and its A/B selections; it does not hold another project copy.

The dashboard's Operator planner, Facility register and Compare screening cells tabs remain available. Existing project/scenario controls, four resource calculations, map filters, infrastructure layers, source-confidence explanations, flood distinctions, due-diligence tasks and assessment history still work.

## Resize and use the map

The horizontal grip between map and dashboard changes actual map height. Drag downward for a larger map or upward for a smaller map. It supports mouse/touch pointer capture, visible keyboard focus and announced pixel values.

- Up/Down adjusts 20 px; Shift uses 60 px steps.
- Home/End selects the usable minimum/maximum.
- Reset map height restores the responsive default; double-click is an optional reset shortcut.

Desktop defaults to about 55% of viewport height, with a practical 320 px minimum and about 90% maximum. Mobile uses a shorter default and smaller viewport-aware minimum. Very short viewports keep the usable minimum and allow the surrounding page to scroll. The same Leaflet map is resized; its data, selections and normal view are retained.

Wheel zoom starts disabled so trackpad scrolling over the map moves the page. Zoom buttons, drag-to-pan and A/B clicks remain enabled. Check **Enable map wheel zoom** if you deliberately want wheel zoom; uncheck it to return to scroll-first behaviour.

Experimental index colours remain optional and off initially. Neutral cells are still clickable, and A/B outlines remain visible. Enabling colours restores the original scientific display. At minimum map height, expanded layer/legend controls stay within the map; only those small deliberate overlays may need their own scrolling.

## Define and investigate

Create/import a project and enter its requirements in the unchanged Operator Planner. Unknown values remain unknown. Requested/contracted capacity and other direct requirements are operator statements; annual electricity/water estimates remain labelled calculations from stated assumptions.

Select real A/B cells through the map or original selectors. Review the concise evidence summary and open the original technical disclosures for exact numerical/source context. Regional cells are not available parcels or utility service territories. Substation proximity is not connection capacity; historical modelled flood zero is not verified safety; approximate class C directory references are not precise cell membership.

Use the Due-Diligence Register to add questions, responsibility, enquiry/evidence statuses, dates, references and notes. Use Analyst Screening Assessment to record your own disposition, rationale, unresolved requirements and reconsideration conditions, then finalise it with its as-assessed snapshot. Existing clear/delete/import/duplicate/unsaved-work behaviour remains as documented in those guides. Duplicating starts fresh registers/assessment histories; clearing retains historical snapshots and flags changed context; deletion is confirmed.

Advancing an area to further technical due diligence proposes another investigation, not investment approval. Missing utility feasibility can be the reason for that investigation. The software does not write a rationale, rank sites or grade the analyst's argument.

## Select the assessment to communicate

Choose **6 · Management report** or scroll to **Preliminary Investment Screening Memorandum**. Use **Finalised assessment to communicate** to select deliberately from the active project's finalised records. Drafts are not available as final report sources. If no assessment is finalised, finish one in the preceding section first.

The selector shows revision/date/scope/disposition and identifies superseded, archived or withdrawn sources. You may communicate an older finalised record with those explicit labels. Doing so does not restore it as a current decision. The source summary shows the historical project name, original cells and requested connection at assessment.

Select **Prepare memorandum from selected snapshot**. The report uses the saved historical snapshot and analyst wording. It does not reconstruct the past from the current project form. A finalised 80 MW assessment remains 80 MW in the historical sections even if the live request is now 150 MW.

The report also evaluates supplied current in-memory context separately. Unsaved visible form edits are excluded from that comparison. If current inputs are invalid and cannot be evaluated, the historical memorandum can still be prepared with an explicit comparison-unavailable explanation; it does not pretend the source is current. Wrong-project or malformed source context is rejected.

## Read the memorandum

**Part A — Executive management memorandum** contains eight sections:

1. Report/assessment identity, analyst-declared details and dates, generation time and scope.
2. Historical operator requirements and separately labelled annual/average planning estimates.
3. Alternatives actually assessed, with explicit cell-versus-parcel limits.
4. Selected evidence support and other recorded gaps, separated into the original six status categories.
5. The analyst's actual disposition, next action, rationale, factors, assumptions, limitations and unresolved/reconsideration conditions.
6. Linked task responsibilities, statuses, dates, actions and references **at assessment time**.
7. Recorded reconsideration conditions and separately labelled **Changes since assessment**.
8. Recorded analyst action and limitations, without an automatic feasibility or approval conclusion.

An empty selected-evidence category does not mean the broader stored geographical record has no such data. The report distinguishes support explicitly selected by the analyst from other saved context.

**Part B — Technical evidence annex** retains identity/history, historical inputs and calculator assumptions/issues, scoped original indicators/proxies, separate source-specific flood products/support/bounds, state-wide facility context and location precision, selected matrix statuses, linked task/reference metadata, source versions/dates/hashes and known gaps/limits. Detailed source text stays in the annex rather than being copied into the opening management summary.

The exact structured report can be inspected in a screen-only disclosure when within the display bound. Larger exact records are retained in full in structured JSON export, with an explicit display-bound notice. The raw dump is omitted from printing; relevant formatted technical annex content remains. No JSON export fields are silently truncated.

## Interpret historical and current information

The historical project, evidence, task statuses/references and analyst rationale remain the record that was actually finalised. A later task response is not inserted retrospectively. Current comparison identifies changed dependency groups and shows a compact generation-time summary separately.

In the 80-to-150 MW example, the requirements section says Requested connection at assessment: 80 MW. Changes since assessment shows historical 80 MW beside current 150 MW, with a reassessment warning. The source assessment and report's historical sections remain unchanged.

A Requires reassessment warning does not mean the earlier judgement was automatically wrong. A matching-dependencies statement does not authenticate evidence or prove feasibility. Supersession, archive and withdrawal remain separate lifecycle labels. Source/product dates, assessment/as-of dates and report generation time have different meanings.

## Preview, export and print

After preparation, use:

- **Preview memorandum** for a local sandboxed read-only view. Its height follows content so the browser page scrolls naturally, including exact-record disclosure expansion/collapse.
- **Export print-friendly HTML** for a standalone memorandum with its own print styles and no required external assets.
- **Export structured report JSON** for the full source assessment/snapshot, generation metadata, planning arithmetic, supplied history metadata and separately captured current comparison.
- **Browser Print / Save as PDF** to open the browser's print workflow for that prepared memorandum. Choose Save as PDF in the print destination where supported.
- **View assessment source / history** to inspect the original finalised record. Save/discard pending form edits before opening another source.

Preview, HTML, JSON and print use the same prepared report ID, timestamp and comparison until explicit preparation/regeneration. Changing live context does not silently rewrite an already prepared memorandum. The interface warns when the workspace changes afterward; prepare again deliberately to capture a new comparison and generation time. Changing source/project clears the prepared report to avoid mixing scenarios.

Each standalone HTML export remains its own file. Later project edits or report generation do not edit a previously downloaded file. Report metadata identifies its source assessment/revision/snapshot and generator version. Local IDs, timestamps and hashes are not signatures, trusted time, authenticated analyst identity or proof of provider-document authenticity.

## Save the editable investigation separately

**Exporting a report does not save your editable workspace.** Use the original **full assessment-workspace export** to retain projects, registers, drafts, finalised snapshots and revision histories. A report export deliberately leaves unsaved-work reminders active.

The formats retain their separate meanings:

| File | Purpose |
|---|---|
| `site.operator.project.v1` | Project brief only; no enquiry/assessment history. |
| `site.management.workspace.v1` | Projects plus Phase 1 enquiries; no Phase 2 assessments. |
| `site.analyst.assessment-workspace.v1` | Full editable investigation including assessments/history. |
| `site.management.screening-report.v1` | Read-only communication artifact identifying one finalised source and its generation-time comparison; not a workspace-resume file. |

Valid old project/management/assessment files still import through their existing controls. Imports create independent scenarios with coherent identity remapping and do not overwrite current work. The report module does not introduce a competing project store or report database.

All work stays in browser memory until an explicit download. Reloading/closing can lose unsaved work; browser warnings depend on browser support. No account, cloud database, browser persistence, project upload, provider/email sending or analytics is added. Text/references are inert; no confidential documents are copied or URLs automatically fetched. Files may contain sensitive commercial inputs, analyst details, contacts and notes, so review recipients before sharing.

## Fictional demonstrations and limits

The existing three-case full assessment workspace remains downloadable in the assessment section. Import it, then select its finalised records for reporting. The third case initially requests 150 MW live while its source snapshot records 80 MW. The second case preserves a hold made before an invented water response arrived. The first advances investigation despite explicitly unresolved utility evidence.

Generated example HTML/JSON pairs `fictional_memorandum_1` through `fictional_memorandum_3` and their catalogue are under `outputs/management_report_v1/`. All provider/analyst text is invented training material. Fixed real frozen cell IDs exercise traceability and are not recommended locations or practitioner study findings.

Reports do not establish utility headroom, deliverable/reclaimed water, fibre routes, parcel rights, cooling suitability, flood safety, legal applicability or investment approval. Closed is not satisfied. **Document reviewed by analyst. Independent authentication not established.** Relevant providers, specialists, landowners and authorities retain their own verification roles.

See `SCHEMA_AND_METHODS.md`, `LAYOUT_AND_ACCESSIBILITY.md`, `QA_REPORT.md` and `FINAL_REPORT.md` for exact algorithms, bounds, executed checks and remaining research/industrial limitations.
