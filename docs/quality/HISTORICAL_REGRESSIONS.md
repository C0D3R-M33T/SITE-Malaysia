# Historical regression execution — Product Experience 2.0A

Read-only execution covered **1080 checks across 22 suites: 1077 passed, 0 assertion failures, 3 errors and 0 skipped**.

The three errors are the existing `.DS_Store` preservation mismatches in the Decision Sandbox, Evidence Explorer v3 and v4 suites. No historical source, test, artifact or old QA record was repaired to make those checks pass. The new product baseline separately inventories the currently existing bytes.

| Suite | Checks | Passed | Failures | Errors | Seconds |
|---|---:|---:|---:|---:|---:|
| tests | 37 | 37 | 0 | 0 | 4.528 |
| tests_analyst_assessment_v1 | 99 | 99 | 0 | 0 | 46.901 |
| tests_analyst_assessment_v1/test_interface.js | 48 | 48 | 0 | 0 | 8.183 |
| tests_decision_sandbox_v1 | 86 | 85 | 0 | 1 | 5.525 |
| tests_due_diligence_register_v1 | 87 | 87 | 0 | 0 | 15.214 |
| tests_due_diligence_register_v1/test_interface.js | 42 | 42 | 0 | 0 | 1.156 |
| tests_facility_registry_v1_1 | 59 | 59 | 0 | 0 | 10.056 |
| tests_facility_registry_v1_1/test_interface.js | 13 | 13 | 0 | 0 | 0.349 |
| tests_management_report_v1 | 93 | 93 | 0 | 0 | 157.751 |
| tests_management_report_v1/test_interface.js | 68 | 68 | 0 | 0 | 23.986 |
| tests_operator_planner_v1 | 72 | 72 | 0 | 0 | 28.598 |
| tests_operator_planner_v1/test_interface.js | 20 | 20 | 0 | 0 | 2.485 |
| tests_phase2 | 61 | 61 | 0 | 0 | 16.039 |
| tests_phase2b_v1 | 43 | 43 | 0 | 0 | 4.542 |
| tests_scientific_audit_v1 | 46 | 46 | 0 | 0 | 13.957 |
| tests_scientific_audit_v1/test_comparison.js | 21 | 21 | 0 | 0 | 0.68 |
| tests_site_evidence | 33 | 33 | 0 | 0 | 17.61 |
| tests_site_evidence/test_interface.js | 20 | 20 | 0 | 0 | 0.335 |
| tests_site_evidence_v3 | 32 | 31 | 0 | 1 | 111.235 |
| tests_site_evidence_v3/test_interface.js | 21 | 21 | 0 | 0 | 6.274 |
| tests_site_evidence_v4 | 49 | 48 | 0 | 1 | 186.756 |
| tests_site_evidence_v4/test_interface.js | 30 | 30 | 0 | 0 | 2.075 |

Exact command outcomes, exception details and log paths are in `qa/historical/summary.json`; per-suite logs remain separate from current product QA. Python used the existing archive virtual environment with bytecode disabled. JavaScript used native Node. These are historical automated regressions, not a repeat of all historical browser sessions.
