# Gate A — original control mapping

IDs below were inspected in the actual latest generated HTML or its source panels. Retention means moving the same node or invoking its original guarded action, not maintaining a duplicate value or replacing the data contract.

| Existing control / region | Product placement | Treatment |
|---|---|---|
| `#planner-create`, `#planner-load-demos`, unified assessment import | First-use landing | Retain actions; label examples fictional; no automatic project selection presented to first-time users. |
| `#planner-scenario` | Persistent project toolbar | Relocate the single selector; retain original change and dirty-form handling. |
| `#planner-new`, `#planner-duplicate`, `#planner-clear`, `#planner-delete` | Overview project actions / workspace controls | Retain guarded lifecycle; explain duplicate resets investigation history. |
| `#planner-form` and `#planner-section-*` | Overview requirements | Retain fields and validation; core identity before advanced disclosure sections. |
| `#planner-validation` | Beside Overview requirements | Retain live errors and invalid user input. |
| `.planner-calculations` | Overview estimates | Retain exact four formulas and original dependency/zero handling. |
| `.geographical-workspace`, `#map` | Explore / Areas | Relocate existing instance and all layers. Initial view fits frozen analytical coverage. |
| `#management-resize-region` / handle | Immediately below map | Retain resize event/keyboard behaviour; discreet visual instructions. |
| `#planner-cell-selectors` | Explore / Areas evidence inspection | Retain project-owned A/B selection. |
| `#planner-section-evidence`, `#dd-technical-evidence` | Compare / Requirements evidence | Retain exact technical matrix and original evidence rows. |
| `#dd-evidence-summary` | Explore selected-area evidence | Retain concise available-evidence summary; route to Compare for technical detail. |
| `#registry-panel` | Explore / Facility context | Retain search, status/state/operator filters, source records, download links and approximate-coordinate limitations. |
| `#preserved-comparison` | Compare | Retain full original cell/evidence/flood comparison and controls. |
| `#planner-scenario-comparison` | Compare, secondary disclosure | Retain comparison of assumptions without rankings. |
| `#dd-register` | Investigate / Enquiries | Retain all tasks, suggested/manual controls, status axes, editor and history. |
| `#dd-dashboard` | Investigate / Enquiries, only with tasks | Hide zero-only dashboard for genuinely empty register; original counts remain when meaningful. |
| `#assessment-panel` | Investigate / Assessments | Retain scope, editor, snapshot/history, revision and lifecycle controls. |
| Assessment geographical checkbox groups | Location-scoped assessment drafts | Hide only inapplicable groups for project-level scope; preserve exact links for A/B/comparison. |
| `#management-report-panel` | Reports / Management memorandum | Retain source selector, prepare, preview, HTML/JSON export, print and source/history controls. |
| `.planner-report-actions` | Reports / Current requirements report | Retain original report; distinguish it from assessment-based memorandum. |
| `#assessment-files` | Workspace files | Primary save/resume format; complete workspace export/import. |
| `#dd-workspace-files`, `.planner-file-actions` | Workspace files, legacy-format disclosures | Retain backwards compatibility; describe the data each format omits. |
| `.planner-guide`, source/provenance disclosures | Data & Methods or relevant technical disclosure | Retain definitions and limits while removing repeated permanent instructions. |
| Old `.dd-steps`, module tabs and `.planner-section-nav` | Replaced in primary UI by product navigation | Hide redundant navigation controls; route any original internal actions to the corresponding product destination. |
| Repeated phase/version eyebrows | Data & Methods / release documentation | Remove from ordinary working headings; preserve original implementation/version provenance. |

Original hidden controls may remain in the DOM for compatibility. They must not become a second visible navigation system or duplicate focus targets. Content must not be cloned simply to make it appear in multiple destinations.
