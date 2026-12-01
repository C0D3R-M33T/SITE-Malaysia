# Independent scientific verification

**PASS for arithmetic and spatial reconstruction** on 26 November 2026, Malaysia time. The oracle made 214,230 numerical and identity checks with zero failures. The machine-readable record identifies each group, tolerance outcomes, datasets and environment. This evaluation establishes reproduction from the inputs and rules specified below. Predictive validity, parcel accuracy, source credibility and managerial value are separate research questions.

| Test group | Independent procedure | Executed result |
|---|---|---|
| Weight and eligibility contract | Re-entered the four legacy weight sets and reconstructed threshold and density eligibility from published source values | 1,144 cell eligibility results agree |
| Transformations and aggregation | Decimal exponential and rational transforms with independent weighted sums | Maximum score difference 2.85 × 10⁻¹⁴ points |
| Ranking | Sorted recomputed scores with cell identifier used for ties | Exact order for every preset across 1,031 ranked cells |
| Native grid and CRS | Built the independent 5 km lattice in EPSG:3375, intersected original state polygons and compared topology and order | All 1,144 polygons, areas, identifiers and eligibility flags agree |
| WorldPop | Queried original valid pixel centres against geographic cell polygons and totalled native counts | All valid pixel counts and population sums agree |
| Native OSM | Reparsed archived voltage strings, qualified mapped substations, checked road source membership and recalculated centroid distances from exact clipped references | 99 qualifying represented points, 11,712 road features, 2,288 distance estimates agree |
| Source integrity | Hashed eight originals including boundary, population and OSM cache, grid GeoPackage and four native flood rasters | All match registered SHA-256 identities |
| Flood support | Intersected metric cell polygons with independently constructed, densified native footprints and applied original masks | All 4,576 product-cell records agree. Maximum absolute area error 1.87 × 10⁻⁸ m² |
| Flood conditional statistics | Independent area-weighted mean, maximum and exact-fraction inverse CDF p90 for valid and positive support | All 4,576 records reproduce the supplied statistics and null cases. Maximum statistic difference 3.34 × 10⁻¹⁶ |
| Flood bounds and diagnostic | Recomputed cell-area lower/upper positive fractions, depth bounds and the strictly positive area diagnostic | All 4,576 records agree, including unbounded mean-depth upper limits under unknown support |
| Synthetic numerical edge cases | Executable unit fixtures for ties, reversed rank pairs, zero, missing/invalid inputs and the exact p90 boundary | Four Python tests pass |
| Flood display and filter | Executable Node fixtures plus all public records, including partial support with valid zero and wholly unsupported exposure | Four tests pass |

The flood metric uses m², with area tolerance max(0.0001 m², 10⁻¹⁰ × cell area) and conditional statistics tolerance 10⁻⁹. Distances and scores use absolute tolerances of 10⁻⁹ km and 10⁻⁹ points, respectively. Grid topology is checked by symmetric-difference area within 0.001 m². The CRS test includes an EPSG round-trip and grid comparison against recorded geometry. The oracle does not import any application or pilot pipeline modules. It shares standard PROJ, GDAL and GEOS libraries with the historical environment. The distance checks use exact historical clipped road geometries and raw OSM membership, so the results do not establish an independent authoritative road inventory.

## Reproduce

```sh
python3 tools/verify_screening.py --output /tmp/site-screening-payload-only.json
'../DC_MAP_Pilot_Project/.venv/bin/python' tools/verify_screening.py --pilot ../DC_MAP_Pilot_Project
python3 -B -m unittest discover -s tests -p 'test_sensitivity.py'
node --test tests/flood-discovery.test.cjs
```

The first command performs a reusable payload-only run. Complete native execution requires the original user-local flood, WorldPop and OSM cache files, boundary geometry and GeoPackage references. They are deliberately omitted from the review archive. See [the full oracle result](scientific/screening_oracle.json) and [model specification](08_SCIENTIFIC_MODEL_SPECIFICATION.md).
