# Scientific regression and model boundaries

Executed on 26 November 2026, Malaysia time, in the isolated alignment copy. Native checks used the existing local GIS environment and original pilot dependencies in read-only mode. The framework's contemplated-action policy did not enter any scientific calculation. The original model identity remains **MCDA 1.1**, with its three indicators, weights and formulas. The preserved model specification is in the preceding engineering release at `08_SCIENTIFIC_MODEL_SPECIFICATION.md`.

| Check | Status | Observed |
|---|---|---|
| Original dissertation archive integrity | PASS | 300 checks, no errors. [Receipt](science-regression/original-study-freeze.json) |
| Native data, formula and ranking reconstruction | PASS | 214,230 checks, zero failures. Reproduced 1,144 cell identities, four complete rankings of 1,031 eligible cells and all 4,576 cell–flood-product records. [Machine results](science-regression/native-screening.json) |
| Transmission geometry and distances | PASS | Independently reproduced 721 original qualifying ways, 737 line parts and 1,144 centroid distances. Maximum distance difference was below 5 × 10⁻¹⁰ km. [Machine results](science-regression/transmission.json) |
| Sensitivity output | PASS | Reproduced 13 exploratory scenarios, rankings, missing-criterion bounds and comparison figure. [Summary](science-regression/sensitivity/summary.json) |
| Sensitivity fixtures | PASS | Four targeted Python tests. [Log](science-regression/sensitivity-unit.log) |
| Flood shortlist and missingness | PASS | Four targeted Node tests cover every frozen flood record, unsupported and zero distinctions, and no effect of filters on scores. [Log](science-regression/flood-discovery.log) |
| Resource-demand arithmetic | PASS | Six targeted contracts cover annual IT and facility energy, site water volume and daily average, explicit zero, and the effects of renewables and contracted capacity. [Log](science-regression/resource-contracts.log) |
| Historical archive test record | FAIL (historical) | The earlier isolated run passed 888 of 894. Six Finder metadata differences remain recorded. [Original totals and failure logs](science-regression/historical-finder) |
| Same archived test suite in this alignment run | NOT RUN | Historical failure evidence is retained verbatim. This run repeated current scientific procedures and targeted contracts. |
| Investment readiness, utility serviceability and parcel accuracy | NOT APPLICABLE | The selected scientific procedures reproduce recorded inputs and calculations. External observations and competencies are required for these assessment claims. |

The four flood products retain separate simulated exposure and source-support definitions. In each riverine product, 973 cells are fully supported, 139 partially supported and 32 unsupported. In each coastal product, 1,098 are fully supported and 46 partially supported. The native screening result and the four sensitivity files exactly match the preserved baseline bytes. The transmission result also reproduces the earlier data identities and geometry. [Before/after digests](science-regression/before-after.json)

The scoped use of geospatial records remains in §§4–6, 9 and 13 of verified EATIF v0.1. Mapped substation distance may contextualise where to enquire and support a separately specified proximity proposition. A documented provider commitment at the right site, time and required load is needed to establish serviceability. Historical flood models supply scope-bounded contextual evidence about simulated exposure. Named return periods, valid zero and no support retain their original separate meanings.

## Reproduction

From the alignment copy, run these commands with the original authorised pilot and GIS environment present.

```sh
PYTHONDONTWRITEBYTECODE=1 GDAL_PAM_ENABLED=NO ../DC_MAP_Pilot_Project/.venv/bin/python -B tools/verify_screening.py --pilot ../DC_MAP_Pilot_Project --output /tmp/eatif-screening-oracle.json
PYTHONDONTWRITEBYTECODE=1 GDAL_PAM_ENABLED=NO ../DC_MAP_Pilot_Project/.venv/bin/python -B engineering_reconstruction_release/science/verify_transmission_context.py ../DC_MAP_Pilot_Project public/evidence/transmission-lines-v1.geojson
../DC_MAP_Pilot_Project/.venv/bin/python -B tools/analyze_screening.py --output /tmp/eatif-sensitivity
python3 -B ../DC_MAP_Pilot_Project/research_evaluation_preparation/verify_study_package.py
python3 -B -m unittest discover -s tests -p 'test_sensitivity.py'
node --test tests/flood-discovery.test.cjs
node --test --test-name-pattern='resource|annual|demand|water|grid|zero|capacity' tests/contracts.test.cjs
```

The original GIS inputs are needed for the native oracles. Their locations in the command describe how to reproduce within the authorised workspace. The portable review artefact carries check outputs and references within its approved data scope.
