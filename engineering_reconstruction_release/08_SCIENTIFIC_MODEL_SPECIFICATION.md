# Scientific model specification

## Regional screening

The corrected October model is v1.1, preserved as the principal research comparison. It scores 1,031 of 1,144 cells in Johor and Negeri Sembilan. The geometry reference is EPSG:3375 and grid identity `v1.1-7abe2c41fdddedb7`. The published evidence JSON has SHA-256 `4134c5455043ddc108c057bccbb9243c7223ed75c85f8a577b30d01e4325f2f1`.

| Criterion | Source observation | Transformation | Baseline weight | Meaning |
|---|---|---|---:|---|
| Power | Kilometres from metric centroid to nearest qualifying mapped point | exp(−km / 15) | 0.40 | Proximity to mapped infrastructure |
| Road | Kilometres from metric centroid to nearest clipped motorway, trunk or primary road line | exp(−km / 5) | 0.25 | Geometric proximity to a mapped corridor |
| Population | WorldPop 2020 pixel-centre count sum per rounded clipped km² | 1 / (1 + people per km² / 100) | 0.35 | Exploratory preference for lower modelled density |

The nominal square lattice is 5 km by 5 km. It is clipped to each administrative polygon. Pieces smaller than 2 km² are discarded. Historical field `full_cell` requires at least 12.5 km². A cell also needs a finite population density to receive a score. Raster zero remains valid and a cell with no valid pixel centre has null density. The original masked raster values are counts and retain the WorldPop product's model and vintage limitations.

The weighted linear combination is 100 times the sum of the three weighted components. Each component lies in [0, 1] for the documented input domain. This aggregation is compensatory. The scale parameters and weights originate in the exploratory pilot specification. They lack expert elicitation, calibration against investment outcomes and validation as managerial utility. Stable ties sort by cell identifier. The eligibility and all four preset weights remain as frozen. Distances, components and published rank order were independently checked in [Independent scientific verification](16_INDEPENDENT_SCIENTIFIC_VERIFICATION.md).

The mapped qualifying point definition is the archived maximum parsed OSM voltage of at least 132 kV or a transmission substation tag. The analysis used only points inside the two-state study union and road line segments clipped to that union. Cached geometry, tag age, tag completeness, centroid and cross-boundary selection can all affect the proxy. The infrastructure context layer supplies geographic observations. Serviceability requires an independently verified connection point, available capacity, connection timing and reinforcement requirements for the specific project.

## Flood evidence

The four WRI products remain identifiable by flood type, RP50 or RP100, source hash and `Phase 2B v1` exposure run. Explore and Compare display product-specific summaries. The selected flood filter affects shortlist membership. Published scores use only the three criteria above.

The frozen analysis intersects each original angular raster pixel, represented by an eight-subdivision perimeter in EPSG:3375, with the clipped cell. Native depth in metres is constant over that pixel. Let the resulting valid-zero area be Z, positive-depth area P and unknown area U. Unknown is the sum of source NoData, invalid depths and area outside the source footprint. Cell area A reconciles to Z + P + U within numerical tolerance.

- Source coverage is (Z + P) / A. Unknown share is U / A.
- Modelled positive share uses P / (Z + P) and is unavailable when valid support is absent.
- Expected depth within valid support is the sum of valid depth times intersection area divided by Z + P. Positive-only depth uses P as its denominator. Weighted p90 uses the inverse empirical cumulative distribution within the corresponding support.
- Full-cell positive fraction is identified only within the assumption bounds P / A to (P + U) / A. The nonnegative-depth assumption gives a cell mean lower bound of the observed depth-area integral divided by A. Any unknown area leaves the upper bound open.
- Source product masks and independent intersected-area reconstruction supply coverage. Historical modelled values are separate from local drainage, planning evidence, protection condition and present-day engineering review.

The strict greater-than-zero diagnostic records the positive category for the historical model. Regional screening lacks a calibrated flood severity transformation, a nonzero regulatory threshold and an evidence-based scoring weight. Parcel decisions require source-appropriate local evidence.

## Operator resource estimates

The application retains user-supplied peak demand, requested/contracted power, cooling and telecom specifications, phase demand, land and peak water needs as separate requirements. Four calculation outputs use the declared arithmetic assumptions:

| Output | Calculation | Unit |
|---|---|---|
| Annual IT energy | IT design MW × annual average utilisation percentage / 100 × 8,760 hours | MWh/year |
| Annual facility energy | Annual IT energy × annual average PUE | MWh/year |
| Annual onsite water | Annual IT energy × 1,000 kWh/MWh × assumed annual onsite WUE | L/year |
| Average daily water | Annual water litres / 1,000 L/m³ / 365 days | m³/day |

PUE uses the facility/IT energy ratio and WUE uses litres per kWh of IT electricity. Missing required inputs leave the corresponding result null and explicit zero is retained. Invalid or nonfinite inputs and representation overflow are validated. Calculated annual averages depend on analyst assumptions. They provide neither a peak profile nor a grid or utility commitment. The preserved arithmetic is checked by the existing contract suite and fictional reference cases.

## Parameter identities and open work

The exploratory sensitivity model is identified in [the configuration](../config/screening-sensitivity.v1.json). Project requirements and evidence govern investigation separately from the regional score. New weighted environmental indicators and resource serviceability calculations require purpose-specific data, transformations, policy and evaluation before adoption.
