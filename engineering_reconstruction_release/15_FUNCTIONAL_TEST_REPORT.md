# Functional and regression testing

Executed 26 November 2026 Malaysia time on macOS 27.0 with Node.js 24.11.0, system Python 3.9.6, the original archive GIS environment and native Chrome Chrome/158.0.8127.37. Historical suites ran from an isolated copy.

| Suite | Command | Status | Observed result |
|---|---|---|---|
| Study freeze | `python3 -B verify_study_package.py` | PASS | 300 checks |
| Current local unit and contract | `npm test` | PASS | 53 Node, 21 Python |
| Source and static publication checks | `npm run check:publication` | PASS | 474 source/output files at the check |
| Published workflow regression | `node tests/browser.mjs dist <output>` | PASS | 89 Chrome checks |
| Recovery and discovery workflow | `node tests/reconstruction-browser.mjs dist <output> <examples>` | PASS | 20 Chrome checks |
| Evidence policy workflow | `node tests/framework-browser.mjs dist <output>` | PASS | 13 Chrome checks |
| Independent GIS and score reconstruction | `tools/verify_screening.py native inputs` | PASS | 214,230 numerical and contract checks |
| Transmission oracle | `science/verify_transmission_context.py` | PASS | 6 complete dataset-level checks |
| Historical repository suites | `isolated research copy, see historical-test-results.json` | FAIL | 888 of 894 passed. Six Finder metadata preservation differences. |
| External service, regulatory and professional validation | `Qualified external reviewers and authorities` | BLOCKED | No provider or parcel records capable of substantiating this use |
| Cross-browser and assistive technology | `Safari, Firefox, assistive technology and human testing` | NOT RUN | Chrome evidence covers specified viewports |
| Concurrent-user production load | `Production infrastructure test` | NOT APPLICABLE | No collaborative project server in scope |

The old failures concern pre-existing `.DS_Store` file hashes only. They remain failures in the historical logs. They are separate from the 224-member study ZIP, which verified after development. The current source and browser tests passed. See [machine results](tests/machine-readable-test-results.json) and [historical results](tests/historical-test-results.json).

The first revised detached build exposed a package-file dependency. The build now carries its version independently and checks npm agreement when the package file is present. A subsequent test assertion accidentally inspected the CSS homonym for the explorer script. The corrected test compares all other script/style bytes and reverses the exact opt-in edit. Browser attempt logs record selector, download verification and fixture setup issues. Final tests reran against the accepted build.
