# Research freeze manifest and reproduction

This is a local technical research freeze candidate. The build and exact source are separately identified even though the branch contains uncommitted changes. The proposal, study protocol, cases and reference expectations have distinct versioned files. Academic and institutional permission remains outstanding.

- [Candidate source manifest](candidate-source-manifest.json) and [application build manifest](build-manifest.json)
- [Verified specification identity](specification-source-inventory.json) and [policy profiles](policy-profiles.json)
- [Scientific before and after identities](science-regression/before-after.json)
- [Evaluation preparation and manifests](15_RESEARCH_EVALUATION_PREPARATION.md), [release acceptance](17_FINAL_ACCEPTANCE_REPORT.md)
- [Record schema](schema/) and [archived instrument and verification identity](research-input-manifest.json)

## Build from the complete local archive

Extract the complete archive into an authorised directory. The `source/` tree contains the full tracked and untracked application candidate, including the test fixtures and neutral worksheet required by the executable checks. Run from that directory:

```sh
npm ci --ignore-scripts
python3 tools/build.py
npm test
node tests/eatif-browser.mjs
node tests/eatif-reference-oracle.cjs ../specification/EATIF_Framework_Specification_and_Theoretical_Development_Report_v0.1.docx
```

Use Node.js 22 or newer, Python 3.9 or newer and native Chrome for browser verification. Use the original pilot GIS environment and authorised dataset paths specified in the scientific regression report to repeat native source oracles. A permitted researcher needs access to that external archive for source reconstruction. The reviewed application build runs with its pinned embedded data and omits those raw inputs.

The sanitised review package contains reports, fictional cases, a printable worksheet, proof and selected methods. The complete local package additionally carries the exact source, build, runtime data and original specification. The package receipts give archive lengths and SHA-256 values. Subsequent edits require a separately identified candidate.
