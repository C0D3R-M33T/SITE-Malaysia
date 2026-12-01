# Reconstruction of the original screening model

The frozen **technical pilot 1.1** ranks regional cells in Johor and Negeri Sembilan under stated proxy preferences. The published **Product Experience 2.0A** consumes this processed result. The experimental engineering build retains it as a distinct, independently identifiable screening configuration. The same frozen input bytes reproduce prior rankings. Additional evidence, constraints and readiness sit alongside ranking.

## Source computation and output

The source algorithm is in `DC_MAP_Pilot_Project/build_pilot.py` and the freeze retains its exact reviewed reference under the research preparation `scientific_reference/` directory. The projected grid aligns to multiples of 5,000 m in EPSG:3375, clips against each state, discards parts below 2 km² and retains larger parts for display. Rankability requires at least half a nominal cell area, 12.5 km² at default resolution, and observed population. The nearest qualifying point and clipped road distances are Euclidean, calculated from clipped-cell centroids. Only mapped substations intersecting the combined state boundary qualify for distance lookup. Among these, the baseline uses a reported voltage of at least 132 kV or an explicit `substation=transmission` tag. The legacy parser, which can interpret ambiguous inputs permissively, is retained with its result identity. The archive's stricter parser is a separate audit. The roads are highway tags `motorway`, `trunk` and `primary`, clipped to the combined boundary.

WorldPop counts are summed by raster pixel-centre assignment and divided by full clipped cell area. Masked data are omitted. Cells with no usable population and cells below the rankability area floor have no scenario scores. The denominator can make a partially supported population sum look deceptively sparse. The score based on lower density expresses an experimental preference and may favour constrained or protected land. The four main parameters and rules were selected for pilot illustration. The inspected sources document no elicitation or calibrated source for the weights and transformations.

```text
P = exp(-substation_distance_km / 15)
R = exp(-road_distance_km / 5)
N = 1 / (1 + people_per_km² / 100)
Index = 100 × (wP × P + wR × R + wN × N)
```

| Preset | Power | Road | Lower population density |
| --- | ---: | ---: | ---: |
| Baseline | 0.40 | 0.25 | 0.35 |
| Power priority | 0.60 | 0.20 | 0.20 |
| Road priority | 0.25 | 0.55 | 0.20 |
| Population priority | 0.25 | 0.20 | 0.55 |

The component functions are dimensionless and monotone on nonnegative, finite inputs. The weighted combination is compensatory. A strong road or population proxy can offset a weaker power proxy within the index. The total ranges from 0 to 100 by formulation. Across 1,031 rankable archived cells, the measured index ranged from 21.5871 to 80.7679. Another 113 cells were displayed as small, unrankable fragments. The grid GeoPackage SHA-256 is `7abe2c41fdddedb792f43f87b85577675c59a3721612bb53a4a4096c84f825e5` and the embedded regional evidence SHA-256 is `4134c5455043ddc108c057bccbb9243c7223ed75c85f8a577b30d01e4325f2f1`.

## Checks, scope and interpretation

- The 30 October archive audit reports exact cached regeneration of all 1,144 cells, 1,031 rankability decisions and all score and geometry fields, with its tests passing in an isolated offline copy. This is retained historical execution evidence. The engineering release's independent reconstruction is recorded in [scientific verification](16_INDEPENDENT_SCIENTIFIC_VERIFICATION.md).
- The historical v1-to-v1.1 correction changed scores in 62 rankable cells, 28 by more than two points, maximum about 24.10, with no changed rankability. Comparison used the original matched grid under that correction. This change predates and is distinct from the engineering worktree.
- The earlier state-boundary sensitivity audit found larger power distances for 61 cells, up to 36.713 km, and larger road distances for 55 cells, up to 16.110 km, relative to the same broader cached extraction. Six clipped polygons have centroids outside their own geometry, including rankable cell `JNS-00758`. A regional map score depends on the chosen boundary, representation and resolution.
- Flood masks and statistics, environmental observations, transmission context and facility references stay outside the preserved score. A weighted power distance proxy cannot establish grid connection or capacity. Missing water service, parcel conditions, fibre, local risk and approved land use remain substantive evidence gaps.
- The engineering sensitivity suite tests alternative proxy settings and comparisons transparently. It labels exploratory configurations, covers missingness, identifies ranking changes and reports exact configuration identities. Compare like evidence and model definitions. See [sensitivity and uncertainty](12_SENSITIVITY_AND_UNCERTAINTY_ANALYSIS.md).
