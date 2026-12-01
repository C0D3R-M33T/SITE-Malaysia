# Functional and browser verification

Executed on 26 November 2026 Malaysia time with macOS 27.0, Node.js 24.11.0, Python 3.9.6 and Chrome/158.0.8127.37. Browser checks ran in fresh profiles with a loopback static server and fictional input. The main build carries manifest SHA-256 `80de986c5dd3ffd8dc533f2c0a0928083ca35ddb6cdce8001d052feab7691b7f`.

| Check | Result | Count | Command | Scope |
|---|---|---:|---|---|
| EATIF browser flow | PASS | 14 | `node tests/eatif-browser.mjs` | Exact final build; actual Chrome and fictional cases. |
| Preserved browser workflows | PASS | 89 | `node tests/browser.mjs dist <output>` | Includes map, legacy model, enquiry and assessment flows. |
| Existing recovery and discovery workflow | PASS | 20 | `node tests/reconstruction-browser.mjs dist <output> <examples>` | Includes conflicts, explicit opt-in, import, preservation and external-request guard. |
| Previous framework workflow | PASS | 13 | `node tests/framework-browser.mjs dist <output>` | Legacy findings, scoped reports and remapped enquiry references. |
| Standalone worksheet | PASS | 10 | `node tests/worksheet-browser.mjs` | Offline print and structured import/export. |
| Node unit and contract suite | PASS | 79 | `npm test` | Pure contracts, escape, corrupt snapshots, scoped authority and policy. |
| Python suite | PASS | 21 | `npm test` | Detached publication, sensitivity and fixed-input checks. |
| Framework reference oracle | PASS | 46 | `node tests/eatif-reference-oracle.cjs <exact DOCX>` | Predeclared expected and actual machine outputs. |
| Native scientific check | PASS | 214230 | `tools/verify_screening.py with authorised native inputs` | Archived scores, grid and flood. Transmission and sensitivity ran separately. |
| Study archive | PASS | 300 | `verify_study_package.py` | Original 224-file study archive. |
| Old Finder checks | FAIL | 6 | `Preserved earlier run records` | Historical differences retained. The full old archive suite was not rerun in this assignment. |
| Safari, Firefox and assistive hardware | NOT RUN | — | `External device/browser tests` | Local Chrome scope only. |
| Participant evaluation | BLOCKED | — | `Approved participant protocol` | Supervisor, ethics, institutional handling and participant approvals are pending. |
| Public/professional deployment validation | NOT APPLICABLE | — | `Outside local assignment` | Publication clearance remains blocked. |

The aligned browser suite covers blank state, RCEA file import, Case A preliminary review and insufficiency, conditional Case B, conflicting Case C, prospective finalisation, current and historical export, a live changed requirement, byte-identical historical HTML, combined transport, backup restoration, import preview and mobile rendering. The aligned run logged zero external requests or uncaught application errors. The legacy map regression exercised the optional online basemap. Participant usefulness and accessibility conformance remain unverified.

During development, the independently authored Case C successor fixture initially used the same timestamp after validation was strengthened to require a strictly earlier predecessor. The test was corrected to reflect chronological recording. Later artifact review found an outdated bundled worksheet copy. The tested version was copied into the runtime and the full browser suites reran on that build. The initial oracle failure and subsequent passing evidence are preserved.

[Machine results](test-evidence/test-result-register.json) · [Alignment browser receipt](test-evidence/browser/eatif-browser.json) · [Review](independent-review.md)
