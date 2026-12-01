# Sensitivity and uncertainty analysis

The deterministic analysis holds the frozen evidence payload fixed. It varies the three pre-existing alternative preset weights, distance-decay parameters, criterion inclusion, clipped-cell eligibility and one source-coverage preference. Configuration `site.screening.exploratory.v1` has SHA-256 `b36c2972aec0f10b46d803b6fe9dce2f10b07f73fb9e1da736b305773c4f940a`.

| Configuration | Scored cells | Leading screening cell | Shared top 5 / 20 / 50 | Common-set Spearman |
|---|---:|---|---:|---:|
| Published baseline | 1,031 | JNS-01124 | 5 / 20 / 50 | 1.000 |
| Published power preset | 1,031 | JNS-01124 | 1 / 10 / 20 | 0.875 |
| Published road preset | 1,031 | JNS-00446 | 1 / 10 / 23 | 0.835 |
| Published population preset | 1,031 | JNS-00822 | 4 / 13 / 31 | 0.542 |
| Power scale 12 km | 1,031 | JNS-01124 | 3 / 18 / 46 | 0.998 |
| Power scale 18 km | 1,031 | JNS-00822 | 5 / 19 / 48 | 0.998 |
| Road scale 4 km | 1,031 | JNS-01124 | 4 / 17 / 46 | 0.998 |
| Road scale 6 km | 1,031 | JNS-01124 | 5 / 20 / 48 | 0.998 |
| Omit power | 1,031 | JNS-00913 | 0 / 4 / 13 | 0.445 |
| Omit road | 1,031 | JNS-00536 | 3 / 8 / 20 | 0.604 |
| Omit population | 1,031 | JNS-01020 | 0 / 2 / 7 | 0.768 |
| Include clipped cells below baseline eligibility cut | 1,144 | JNS-01124 | 5 / 17 / 44 | 1.000 |
| Restrict to full Riverine RP50 source support | 921 | JNS-01093 | 4 / 14 / 38 | 1.000 |

![Overlap with baseline five-cell shortlist](sensitivity/top5_overlap.png)

- Original preset changes reverse 79,684, 92,276 and 163,222 comparable cell pairs for the power, road and population presets, respectively. Global correlation and shortlist overlap describe different behaviours. The 18 km power-decay scenario retains all five names while changing the leading cell.
- The distance-scale perturbation is ±20% around the historical specification as an exploratory design choice. It has no probabilistic calibration. Scenario counts have no interpretation as probabilities of optimality.
- Omission analyses remove the named criterion and retain other original weights. Ceilings are 60, 75 and 65 points when omitting power, road and population, respectively. The resulting scores belong to distinct models. Compare rank behaviour on shared cells rather than score magnitudes.
- The clipped-cell and flood-support cases change the eligible set. Common-set ranks remain the same, while the whole shortlist can change. The source-support case is an example of an analyst's screening preference for more complete riverine model coverage. Coverage has no legal or safety threshold meaning.
- For each scored cell and each withheld criterion, unknown normalized performance is bounded by [0, 1]. The score interval is the sum of known weighted contributions up to that sum plus the omitted weight × 100. The diagnostic retains the full-information score for verification and withholds the missing-information rank. No weights are redistributed.
- A separate native audit compared distance to the clipped layers with the broader cached OSM query for the same centroids. Distances decrease by more than 1 mm in 61 cells for power and 55 for roads. Maximum decreases are 36.71 km and 16.11 km, respectively. The original scope remains the comparative reference.
- Alternative transformation families, new weighted criteria and investment constraint assumptions require defensible evidence, stakeholder elicitation and independent validation. Their effects remain unevaluated here.

Explore shows shortlist overlap for the three other published presets, calculated on the current search scope and active filters. The complete offline diagnostics give whole-set and common-set top-k overlap, average-tie Spearman correlation and pair reversals excluding ties in either model.

## Reproduce

Run from the engineering worktree with a Python environment containing Matplotlib, for example:

```sh
'../DC_MAP_Pilot_Project/.venv/bin/python' tools/analyze_screening.py
```

Execution completed on 26 November 2026, Malaysia time. Environment and identities are in [the machine-readable summary](sensitivity/summary.json). See [per-scenario rankings](sensitivity/scenario_rankings.csv) and [missing-criterion bounds](sensitivity/missing_criterion_bounds.csv). A standalone run requires the preserved evidence JSON. Matplotlib regenerates the visual as a PNG.
