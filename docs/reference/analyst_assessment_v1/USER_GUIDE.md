# Analyst Screening Assessment user guide

## Open the current version

Open **`outputs/site_analyst_assessment_v1/index.html`**, or run `.venv/bin/python -B -m analyst_assessment_v1.serve --port 8003` from the repository root and visit `http://127.0.0.1:8003/`.

Use the Operator planner tab. The workflow now has five navigation actions: Define project, Select areas, Review evidence, Plan due diligence and Record screening assessment. The fifth action brings the assessment section into view. The Facility Register and detailed A/B comparison remain separate tabs, and the full map stays available. Experimental colours remain off by default; neutral cells still accept A/B selections. Turning colours on restores the original experimental index display.

Work remains only in this page's memory. There is no automatic browser storage, cloud save, account or project upload. Save drafts in memory, then explicitly export a **full assessment workspace** before leaving. Downloaded files can contain commercial assumptions, names, contacts, references and notes; choose recipients deliberately.

## Choose the investigation context

Create a blank project, import an existing project, or use a fictional example. The unchanged planner supplies electricity, water, cooling, connectivity, land/phases, category and development assumptions. Original annual/average calculations and technical evidence remain accessible above the assessment section.

Select actual A/B cells through the map or original selectors. A cell is a regional screening unit, not an available parcel or utility service area. The assessment's project summary displays current requirements as operator statements, with unknown values left unknown. Its task disclosure shows current Phase 1 enquiry/evidence states and freshness warnings without treating task completion as satisfaction.

Choose **New assessment scope**:

| Scope | Meaning |
|---|---|
| Project-level context | Preliminary investigation about the project requirements and project-wide enquiries; no geographical cell is claimed. |
| Location A | The actual selected A cell, with A and project-wide task context. |
| Location B | The actual selected B cell, with B and project-wide task context. |
| A/B comparison | Both distinct selected alternatives, retaining which one is A and which one is B. |

A/B scopes require their actual selected cells. Changing cells later does not silently move a finalised record to a new location. Use a new revision to assess changed alternatives.

## Create and edit a blank draft

Choose **Create blank assessment draft**. The draft starts Not yet assessed, with blank judgement fields. Nothing chooses an action or writes a rationale for you. Enter your self-declared analyst identifier/pseudonym, optional role, assessment date and evidence-as-of date. These are local assertions; identity and dates are not independently authenticated.

Choose the disposition manually:

- **Advance to further technical due diligence:** propose a defined further investigation. It does not approve a site or commit investment capital. Missing utility information can be the reason for the proposed investigation.
- **Hold pending specified evidence:** defer the next action pending explicitly named information or conditions.
- **Deprioritise further investigation:** choose not to prioritise further investigation under the current project circumstances. This does not establish universal physical or legal unsuitability.
- **Not yet assessed:** no final judgement has been entered; keep as a draft.

Write the proposed next action, main rationale, principal factors, information limitations, unresolved requirements, assumptions, reconsideration conditions, next investigation actions and optional comments. The interface does not grade your argument, infer a preference order or calculate a decision-quality score.

Finalisation requires an analyst identifier, real assessment/as-of dates, an actual disposition, next action, rationale, information limitations, unresolved-requirement statement and reconsideration conditions. If no unresolved requirement is known, state that explicitly with appropriate qualifications rather than treating an empty field as evidence of completeness. The software checks the presence and integrity of the record; it cannot establish that the explanation is correct. It does not require verified utility, water or land feasibility before allowing an advance to investigation.

Use the draft's save action to put edits into page memory. Validation errors keep the form available for correction. Save/discard visible edits before exporting or importing. Finalised reasoning cannot be edited through the draft form. Navigating to another record/scenario prompts when visible assessment edits would be discarded. Do not confuse saving a draft in memory with saving a file.

If A/B selections change while a draft is open, explicitly relink the draft to the current selected cells with a reason before finalising it. This draft action does not reassign any earlier finalised assessment. Review the evidence/task choices after relinking.

## Select support and record its limitations

The draft's evidence controls expose eligible geographical rows, individual flood products, operator input sections, due-diligence tasks and recorded references. Each choice retains its type and original meaning. Reference links are task-qualified: a document identifier belongs to the selected task, even if another task uses the same human-readable reference identifier.

Select only what you considered. Task/reference links must belong to the active project and appropriate scope. Selecting a reference also needs its owning task. The source row keys and flood product identities remain stable; no displayed row number is used as the sole link.

You can enter your own observations and their limitations. They are labelled **Analyst observation**, not upgraded to public evidence or independently verified specialist findings. A response quoted by the analyst remains an analyst-entered assertion unless an actual external verification process establishes otherwise.

Use the original detailed evidence disclosure for full numerical GIS context. Source observations, model calculations, operator assumptions, workflow records and analyst judgement remain distinct:

- A substation distance does not establish available connection capacity.
- A modelled flood zero does not establish verified flood safety; unknown support is not zero.
- Class C locality facility references do not establish precise membership in a screening cell.
- A Closed task does not mean an engineering requirement is satisfied.
- **Document reviewed by analyst. Independent authentication not established.** This applies even to the Phase 1 Reviewed supporting documentation state.
- An authority or policy reference does not establish parcel-specific statutory applicability.

The application does not upload/open local documents or fetch reference URLs. References and analyst text are inert metadata. It sends no utility enquiries or emails.

## Finalise and inspect the saved context

Choose the finalisation action after reviewing the form. Finalisation saves a separate **as-assessed snapshot**. It copies the project inputs, original selected cells, scoped geographical/model context, original evidence statuses, source identities/versions where available, limitations, selected rows, linked task/status/freshness records, selected reference metadata and analyst reasoning.

The saved record is a historical account of what was considered. Later edits to live projects/tasks/references do not change its earlier copied values. In the finalised view, inspect reasoning and the saved snapshot/history disclosures. The complete structured JSON is available for exact inspection, including source-specific evidence containers.

The distinction matters when a response arrives later: an old hold assessment must still show the task as it was when the hold was made. The current task may now say Response received, but that later fact is not inserted into the earlier snapshot.

## Reassess when information changes

A finalised record displays **Requires reassessment** when its relevant current context differs: meaningful operator inputs, selected alternatives, geographical/source/model context, linked task information/status/review/references, task freshness, archiving or removal. Cosmetic name/display/administrative edits are excluded as documented in the technical guide. The warning explains changed dependency groups.

A stale record is not automatically an incorrect judgement. It is a record requiring review against changed information. Its old rationale and snapshot remain unchanged.

Enter a reason and use **Reassess** to create a new revision draft. The new draft has a new ID and predecessor link, uses current selections and resets the disposition to Not yet assessed. Earlier reasoning may be carried as explicitly editable starting text; review it rather than assuming it still applies. Update evidence/task selections and write the current judgement yourself.

Creating a draft does not supersede the earlier finalised record. Finalising the replacement establishes the successor/predecessor relationship and marks the earlier record as superseded. Both remain inspectable. This prevents a half-written revision from silently replacing a completed historical account.

An electricity assessment made for 80 MW stays an 80 MW record after the live requested connection changes to 150 MW. It receives a warning; it never becomes a 150 MW assessment automatically. A changed A cell likewise remains the original A in the older record.

## History, archive and withdrawal

The history selector offers current records/drafts, all history and archived/withdrawn records. Current view omits superseded and hidden lifecycle records. Choose All history to inspect earlier revisions.

Archive hides a record from the current view while retaining reasoning, snapshot and export history. Restore makes an archived record visible again. Withdrawal records an explicit reason while retaining the original judgement; it is different from changing the disposition. **Restore withdrawn assessment** explicitly clears the current withdrawal marker with a new reason; earlier withdrawal/restoration events remain. Archive and withdrawal markers are separate, so restore each if both apply. Lifecycle actions retain reasoned events and do not rewrite finalised reasoning. The 20-event bound rejects further changes rather than silently dropping earlier reasons. Whole-project deletion removes its in-memory history only after an explicit confirmation. No destructive individual assessment deletion is supplied.

Each scenario has an independent assessment history. Duplicate deliberately starts a blank history, as it does for the Phase 1 register. Clear inputs preserves existing tasks and assessment snapshots and flags changed context. Delete removes that scenario, register and assessments from current page memory. Loading the original fictional projects adds three independent scenarios; it does not overwrite existing ones. Explicit reminders accompany these actions so you can export first.

Browsers may show a generic unsaved-work warning when leaving/reloading after interaction. The application requests it when work differs from the exported state, but browsers control whether and how the warning appears. There is no automatic recovery. A deliberate download and retained file are the means of saving work.

## Save the correct export

The three file types are visibly distinguished:

| Export | Includes | Omits |
|---|---|---|
| Legacy project-only JSON (`site.operator.project.v1`) | Operator project brief/selected cells | Due-diligence tasks and all assessment history |
| Phase 1 management-workspace JSON (`site.management.workspace.v1`) | Projects and due-diligence registers | Phase 2 assessments and snapshots |
| Full assessment-workspace JSON (`site.analyst.assessment-workspace.v1`) | Projects, registers, drafts, finalised assessments, snapshots and revision/lifecycle history | Actual document contents, authentication and automatic persistence |

Use **Export active full assessment workspace** for the active scenario, or **Export all full assessment workspaces** for all scenarios. Save visible form edits first. Earlier export types do not clear the reminder that assessment history remains unsaved. Full export marks the included in-memory record state as exported; keep the downloaded file and check confidentiality before sharing.

The unchanged operator report buttons still produce the original Project Requirements and Evidence Report. Those reports do not contain the full assessment history. Phase 3 management reporting is not implemented.

## Import and continue

Use **Import full assessment / earlier workspace**. It accepts a full Phase 2 file, a valid Phase 1 management workspace or an existing project-only file. Earlier files create valid scenarios/registers with empty assessment histories. Original legacy/Phase 1 controls remain usable for their own formats.

The complete imported structure is validated before any new state is applied. Imports create independent new scenarios; they never silently merge into or overwrite existing work. IDs are remapped consistently across projects, live and historical tasks/references, assessment revisions and snapshots. Historical values are retained; a task's current status is not substituted for its older snapshot. Original identities remain provenance, not authenticated continuity. Re-importing deliberately makes another independent copy.

Unsupported versions, malformed/duplicate IDs, cross-project references, unknown cells/source keys, unsafe structures, invalid dates or over-limit content reject the file. Current work remains intact. Save/discard visible form edits before import. A file containing user-edited but structurally valid assertions is not proof that those assertions are true.

Bounds are 20 MiB supported UTF-8 formatted full workspace, 8 MiB per assessment record, 20 projects and 20 assessment records per project. Phase 1's project/register limits remain: its combined export portion must fit 5 MiB, with 200 tasks per project and 20 references/history events per task. Assessment text and selection/history arrays have explicit additional field bounds in the schemas. Operations reject excess content rather than silently truncating history.

## Try the fictional cases

Use the three-case full workspace download in the assessment file disclosure, then import that workspace. The case catalogue is a reading aid, not a workspace. Individual files are under `outputs/analyst_assessment_v1/`.

1. **Advance investigation despite incomplete evidence:** the analyst proposes a narrowly scoped utility enquiry. Missing capacity evidence remains visible; no investment approval is asserted.
2. **Hold pending specified evidence:** the assessment was made while a water response was absent. The current task records a later invented, unvalidated response, so the old hold requires explicit reassessment and retains its original task status.
3. **Changed project requirement:** the saved assessment contains an 80 MW requested connection. The current project requests 150 MW. The old assessment remains intact and stale until a new revision is made. This case is initially active in the supplied workspace.

The cases reuse the existing fictional enterprise, colocation and hyperscale projects and real frozen cell IDs solely for software testing. All rationale/provider-response text is invented training material. No real provider was contacted, no participant data was collected and no location is recommended.

Technical detail is in `SCHEMA_AND_METHODS.md` and `EVIDENCE_AND_REASSESSMENT.md`; exact executed checks and limitations are in `QA_REPORT.md` and `FINAL_REPORT.md`.
