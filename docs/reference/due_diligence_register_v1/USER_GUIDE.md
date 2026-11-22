# Due-Diligence Register user guide

## Start and define a project

Open `outputs/site_due_diligence_v1/index.html`, or start the optional preview using `.venv/bin/python -B -m due_diligence_register_v1.serve --port 8002` and visit `http://127.0.0.1:8002/`. Use the Operator planner tab and the four workflow navigation buttons. This is an addition to the existing interface, so the Facility Register and detailed A/B comparison remain separate working views.

Create a blank project, use one of the existing fictional scenarios, or import a legacy project with the original planner's project-file controls. The form and calculations retain their existing units, validation and meanings. Requested connection, contracted capacity and nameplate generation are operator statements. They are not established by a map or by a completed enquiry.

The page keeps all work in memory. Closing, refreshing or navigating away discards unsaved work. There is no browser storage, account, remote project database, automatic upload or email transmission. Save deliberately before leaving.

## Select geographical areas

Use the map's A/B selection controls or the existing cell selectors. A and B belong to the active project. Switching projects restores that project's own selections and register.

The **Experimental index colours** checkbox starts off in this version. The cells retain neutral boundaries and a very faint neutral fill so they can still receive map clicks. A/B selection outlines remain visible. Enable the checkbox to recover the original experimental index colours and legend. Scores, colour bands and geometries are unchanged. Basemap, road/substation layers and facility filters retain their previous controls and caveats.

A grid cell is a screening geography, not an identified parcel or utility service territory. Facility locality markers remain approximate directory context. Proximity to a substation does not establish connection capacity; existing flood products retain their own dates, support and modelled-zero/unknown distinctions.

## Review evidence and choose enquiries

The management summary explains the main limits of the current geographical evidence. Expand **Technical requirement–evidence matrix · original detail** to inspect the unchanged source statements, statuses and qualifications.

Use **Add to due diligence** on an evidence row, or expand **Review suggested enquiries** and choose an individual suggestion. The suggested title, missing fact, available summary and generic specialist role are starting text for your review. Nothing is sent to a provider. The task is not an assertion that the project requirement can be met.

Each suggestion has a stable requirement key; flood enquiries distinguish riverine/coastal and RP50/RP100 products. Location A and B enquiries remain distinct even when their requested resource amounts are identical. Similar tasks for the same scope, original cell and requirement are recognised, including archived history. Restore/review the existing task or create a separate manual task when a different question is justified.

Use **Create a manual enquiry** when the matrix does not contain the appropriate question. Select Project-wide, A or B; choose a domain; supply a title and information needed. A/B scope requires a selected actual screening cell. Project-wide tasks have no linked cell and never combine the availability of two locations. Physical access, community and broader environmental tasks are explicitly manual extensions; choosing them creates no new geographical finding.

## Edit and track a task

Select **Review / edit task**. The editor displays its stable task ID, stable requirement key, original linked cell and dependency-review state. Edit the title, information needed, reason, available evidence summary, unresolved fact, suggested verification role, responsible organisation, assigned contact, dates, analyst notes and evidence-review notes. Save task changes explicitly. Validation errors retain the editor so you can correct the input.

Priority is optional: None, Low, Normal or High. It is an analyst-entered workflow priority. The system does not calculate urgency or information value from missing evidence.

Enquiry workflow status and evidence-review status are independent:

| Enquiry status | Meaning |
|---|---|
| Not requested | No request has been recorded. |
| Request prepared | Analyst has prepared the request; it has not been recorded as sent. |
| Requested | A request is recorded as sent externally by the analyst. The application sends nothing. |
| Response received | An externally obtained response is recorded. Its adequacy is not established. |
| Under review | The analyst is examining the response or supporting material. |
| Closed | The analyst considers this enquiry workflow complete. The requirement may still be unresolved. |
| Cancelled | The enquiry is no longer being pursued. This does not establish that it was unnecessary. |

| Evidence-review status | Meaning and validation |
|---|---|
| Not assessed | No evidence assessment has been recorded. |
| Not received | The required evidence has not been received. |
| Received unvalidated | Material is recorded as received; it remains unvalidated. |
| Reviewed insufficient | Analyst reviewed material but it still does not establish the missing fact. Review notes and a titled, referenced document marked reviewed are required. |
| Conflicting | Recorded evidence contains unresolved inconsistency. Review notes and a titled, referenced document marked reviewed are required. It is not automatically reconciled. |
| Reviewed supporting documentation | Analyst records supporting documents reviewed. Review notes and a titled, referenced document marked reviewed are required. This is not independent authentication or provider acceptance. |
| Not applicable | Analyst considers the enquiry inapplicable and must give a written justification. This is not a statutory determination. |

There is no automatic status ladder. You can correct either status as your investigation develops, subject to record validation. Neither one overwrites the original map/evidence status. A task may be Closed and Reviewed insufficient at the same time.

Dates use real `YYYY-MM-DD` calendar dates and are optional. The software does not require one universal chronological order: retrospective entry and future follow-up are permitted. Created/updated timestamps are local metadata represented as UTC seconds, not authenticated audit timestamps.

## Record reference metadata

Use **Add reference metadata** to record a title, provider/author, date, URL or local reference text, limitations and whether you actually reviewed the document. The record also supports authority, instrument/version identifier, jurisdiction and unresolved applicability enquiry. These fields provide a future governance connection without turning a guideline into parcel-specific legal approval.

There is no document uploader. A local filename is inert reference text: the application does not open, copy, read or transmit its contents. A URL is not fetched or authenticated. Unsafe active URL schemes are rejected. Removing reference metadata is an explicit editor action and takes effect when the task is saved.

The “document reviewed” checkbox records your assertion. It does not check authenticity, currentness, capacity, legal applicability or contractual commitment. Include material limitations and discrepancies in your review notes.

## Review changed dependencies

When relevant requirements, selected cells, source identities/versions or linked evidence change, the task shows **Needs review** with the changed dependency group. An electricity enquiry created for 80 MW stays linked to its historical assumptions after the request changes to 150 MW. Notes, references and both status axes remain until explicit analyst action.

Use **Mark for review** and provide a reason if you identify a concern without any automatically detected change. The reason is retained as an explicit manual flag and in review history.

To update linkage, explain what you reassessed and choose **Record review and relink**. A new current cell must be selected for a location task. The old cell and snapshot are retained in review history. The interface defaults to reopening evidence review as Not Assessed. Retaining the previous analyst evidence-review status requires explicitly checking the reassessment confirmation; it is unchecked by default. Enquiry progress, notes and references remain. The lower-level core review function preserves both status axes; reopening is this interface's explicit analyst action, not an automatic scientific conclusion.

If the cell was cleared, select the appropriate current cell before relinking. You may instead leave the historical task stale, archive it, or create a new enquiry for the new cell. Updating a status alone never clears a dependency warning. A fresh task is not proof of valid engineering evidence; freshness only compares recorded dependencies.

## Filters, overview and archiving

The project selector determines which register is active. Within it, filter scope, domain and enquiry status, and choose Outstanding, All current, Closed/cancelled, Needs review or Archived. The default Outstanding view omits closed/cancelled tasks. Switch views to find them.

The overview uses non-archived tasks and shows counts for total, not-yet-requested/prepared, requested/awaiting, response/evidence review, unresolved, reassessment, outstanding and closed/cancelled. Categories can overlap. The on-screen explanation gives exact categories; none is a percentage of site feasibility, regulatory completion or investment readiness.

**Archive task** is reversible. Archived tasks remain in saved workspaces and are available in the Archived filter; **Restore archived task** returns them to the current register. This is the interface's safeguard against destroying investigation history. Deleting a whole project removes that project's register from current page memory.

## Scenario lifecycle

Switching projects restores their independent tasks. Editing one does not edit another. **Duplicate** deliberately starts a new, empty register; it does not copy a former project's evidence-review conclusions. The visible lifecycle notice documents this reset choice. The original planner still copies the operator inputs and A/B selections as before.

**Clear inputs** keeps the existing tasks and highlights relevant dependency changes; notes and historical links are not erased. **Delete project** removes the scenario and its associated register from current memory, preventing orphaned active records. Save first if its history should be kept. Loading the old fictional project examples replaces the old scenario set according to the original planner's controls; new registers are synchronised with the actual project set.

## Save and resume

Expand **Save or import the management workspace**. Export the active scenario/register, or all scenarios/registers, as `site.management.workspace.v1`. These explicit downloads contain project assumptions, contacts, notes, references, current flags and review history. Treat them as potentially confidential commercial files and choose recipients deliberately.

Use **Import as new scenarios** for a management workspace. Import validates the entire file first, then creates independent scenarios with new project, task and reference identities. Source scenario descriptions and dependency history remain provenance. No existing scenario is silently overwritten or merged. Re-importing the same file deliberately creates another independent copy; it is not synchronisation.

Limits are 5 MiB of UTF-8 JSON (including the supported formatted representation), 20 projects in a workspace/current imported scenario set, 200 tasks per project, 20 references per task and 20 recorded review-history events per task. Exceeding a bound rejects the operation rather than silently truncating history. Preserve an export and start a separately identified investigation if history is full.

The unchanged legacy project controls still accept/export `site.operator.project.v1`, including existing dummy project files. Legacy project exports and the original operator reports contain no register tasks. Use management workspace export to retain this phase's work. No new management report is introduced.

## Try the three fictional cases

Download the **three-scenario workspace** link in the save/import disclosure, then import that file with management workspace controls. The annotated catalogue is a reading aid, not an import envelope. Individual case files also live in `outputs/due_diligence_register_v1/`.

1. Small enterprise: Project-wide carrier-enquiry coordination, not yet requested. No site route is claimed.
2. Medium colocation: A-specific water enquiry with an invented response recorded as received but unvalidated. Reference metadata is fictional and no document is uploaded.
3. Hyperscale: Closed 80 MW enquiry with insufficient evidence, while the current project requests 150 MW. The task is deliberately stale and still needs review. Closure does not satisfy the revised requirement.

All examples reuse the original fictional operator scenarios. The two fixed cells exercise interface behaviour only and are not recommended sites. No real provider was contacted and the fictional references are not real engineering evidence.
