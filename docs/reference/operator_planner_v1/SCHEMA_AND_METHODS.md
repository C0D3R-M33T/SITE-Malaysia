# Operator planner schema and methodology

## Scope and architecture

This bounded research prototype compares proposed requirements with available
geographical information. It establishes no investment suitability, utility
capacity, engineering feasibility, statutory approval or legal compliance.
It composes a new panel and scripts into the existing Facility Explorer HTML,
retaining every original script and embedded data block. The main Leaflet map,
registry, layers and cell comparison are reused. No previous writer is invoked.

The Python modules provide strict project validation, demand calculations,
evidence matching, report generation, static build and QA. Browser JavaScript
implements the same contract/arithmetic and uses embedded, public evidence.
Independent parity tests compare Python/JavaScript results and real flood
records. There is no backend project store or implicit persistence.

## Versioned input contract

`operator_planner_v1/schema.json` is the source JSON Schema, copied to
`outputs/operator_planner_v1/project_input.schema.json` and embedded identically
in the browser core. `additionalProperties: false` applies to every project
object. Every declared field is structurally present; null represents unknown
numbers and empty supported values represent unspecified text/categories.
An incomplete blank brief is valid to edit/export but produces missing-input
messages and unknown derived values. Descriptive categories impose no resource
or efficiency defaults.

| Group | Supported fields |
|---|---|
| Identity | name; category; new development/expansion; commissioning year; preferred state; optional description |
| Electrical | IT design MW; peak facility MW; requested grid MW; stated contracted utility MW; redundancy; preferred kV; annual-average IT utilisation %; annual PUE; renewable nameplate MW; expected renewable MWh/year; emergency backup MW |
| Water | planned average m³/day; required peak m³/day; annual WUE L/kWh IT; preferred sources; minimum reclaimed share %; cooling-water quality; supply redundancy |
| Cooling | air/evaporative/liquid/hybrid/undecided; operating conditions; redundancy; optional efficiency assumptions |
| Telecom | minimum carrier count; fibre route diversity; latency ms; redundancy preference |
| Land | required ha; additional expansion ha; phase count; per-phase label, future power MW and commissioning year |
| Selections | distinct, existing Location A/B cell IDs or null |

Root fields include schema version, local project ID and an explicit fictional
flag. Project IDs manage browser scenarios, not facilities. Import preserves
project content as an independent scenario with a new workspace ID. Example
projects remain explicitly fictional even when revised. Up to 20 scenarios,
100 phase rows and 100 KiB per imported/exported project are supported. Text,
integer and percentage bounds are explicit in the schema; imported unexpected
keys, duplicate JSON keys, unsafe prototype keys, nonfinite values, unsupported
depth and malformed structure are rejected. Numeric text or unit-bearing strings
are not silently coerced during import. Editable draft invalid text remains
visible and cannot be exported as valid numerical input. Unknown cell IDs and
duplicate A/B selections are rejected against the frozen cell set.

## Four deterministic resource formulas

For stated IT design MW `I`, annual-average utilisation percentage `u`, annual
PUE `p` and annual on-site WUE `w` in L/kWh IT:

```text
annual_it_energy_mwh       = I × 8760 × (u / 100)
annual_facility_energy_mwh = annual_it_energy_mwh × p
annual_site_water_litres   = annual_it_energy_mwh × 1000 × w
average_daily_water_m3     = annual_site_water_litres / 1000 / 365
```

The planning year is fixed at 8,760 hours and 365 days, including when the
commissioning year is a leap year. Constant utilisation, PUE and WUE simplify
hourly operations; these are illustrative scenarios, not forecasts. Floating-
point evaluation order avoids unnecessary intermediate overflow for zero/small
factors while implementing these algebraic formulas. True nonfinite calculation
results become unknown with a clear error, never Infinity or a fabricated zero.

IT energy requires I and u. Facility energy additionally requires p. Water
requires IT energy and w, not PUE. Null propagates only to dependent results;
explicit zero utilisation/IT/WUE can yield zero. PUE below one, negative resource
values and utilisation/reclaimed percentages outside 0–100 are invalid. Carrier,
year and phase counts require integers. Input and result objects are detached
from source data; no function changes supplied values.

Peak facility demand, requested connection, operator-stated contracted capacity,
peak water, renewable nameplate/production and backup remain direct inputs or
unknown. Annual averages do not determine peaks. Renewables or backup are not
assumed firm supply and are not subtracted from requested utility MW. There is
no grid-headroom subtraction, carbon-emissions calculation, cumulative-demand
model or new suitability score.

## Reconciliation and input review

Contradictions create review messages without changing values: peak facility
below IT design MW, requested connection below stated peak, peak water below
stated average, inconsistent phase counts/years, and undecided water mixed with
specified sources. A positive reclaimed-share requirement always requests
provider verification.

When direct average water and WUE-derived average both exist, flag a difference
of at least 20% of the larger absolute value. Both zero needs no warning; one
zero and one positive triggers review. This is a declared reconciliation prompt,
not a calibrated engineering tolerance or acceptance rule. Additional unit/
boundary review prompts use PUE >3, WUE >10, MW >10,000 and commissioning outside
2026–2100. These uncalibrated prompts retain technically possible values and
never accept/reject a project or location. Numerical overflow and schema errors
are software validity issues, distinct from engineering suitability.

## Requirements-evidence matrix

`build_evidence`/`buildEvidence` resolves only selected existing cell IDs. It
copies original scalar screening indicators, Phase 2A support, Phase 2B exposure,
product/source metadata and source dates without recomputing them. Exact
supported/positive/unknown denominators, modelled zeros, null values and full-cell
assumption bounds remain available in reports and the original comparison.
Four riverine/coastal RP50/RP100 products remain separate; no compound flood
model, new hazard threshold or flood-clearance verdict is introduced.

Evidence vocabulary is available descriptive evidence, supported conditional
finding, further verification required, missing evidence, conflicting evidence
and not evaluable. A state preference can be compared to a recorded cell state
as a narrow identity finding. Historical flood summaries can support conditional
model descriptions. Neither result establishes engineering acceptance.

Electrical rows preserve qualifying-substation proximity, while capacity,
voltage serviceability, redundancy and headroom require utility verification.
Water rows keep demand/reclaimed requirements separate from flood evidence;
no supply inference is made from rivers, hazard layers or risk indicators.
Telecoms have no verified carrier-route/service dataset. Land rows explicitly
distinguish screening geometry from parcel area, ownership and statutory use.
Cooling performance and regulatory applicability remain unestablished.

Facility context is selected by the cell's **state**, with explicit state-wide
scope. It retains original status, dates, source IDs/links, unresolved campus/
phase identities, capacity observations/bases and location class. Class C town/
park references are never assigned to the selected 5 km cell. Source-record
counts do not become campus counts, current demand, water loading or grid
headroom. Operator preferences do not change the registry or original indices.

The Decision Logic Sandbox remains a separate synthetic tool. The policy-
consequence adapter is disabled and no fictional policy is applied to actual
cells. There is no “Requirement satisfied” status or automatic engineering
acceptance/rejection policy.

## Reports, privacy and preservation

Explicit project JSON export saves only the project contract. Evidence report
JSON separately contains the project, recomputed current calculations, selected
geographical evidence, sources, assumptions and limitations. Report generation
rejects invalid resource inputs or evidence with a stale project/cell identity.
Standalone HTML escapes all operator/source text, restricts resources with CSP,
has no scripts or remote dependencies, and includes print CSS. A local sandboxed
preview supports browser printing/PDF without a conversion service.

Projects stay in browser memory. There is no local/session storage, automatic
remote submission, URL parameter persistence, analytics or production database.
Only explicit local downloads save project data. Public build outputs use
fictional examples only. The optional static preview denies private workbook/
research paths and does not accept project POSTs or log request URLs.

`preservation_before.json` records Git status and SHA-256 identities of 846
existing files before implementation, including previous QA, private research,
registry sources and all scientific outputs. Required input hashes are checked
before build. Fresh after-hashes check the same file set without ignoring old
`.DS_Store` files. Prior historical snapshot mismatches are separately retained;
no tests or original evidence are weakened, repaired or overwritten.
