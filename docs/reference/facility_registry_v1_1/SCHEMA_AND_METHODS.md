# Schema and methods

## Inputs and preservation

Read `Datasets/SITE_Malaysia_Facility_Registry_v1_0.xlsx` using Python's read-only
ZIP/XML OOXML parser. No Excel writer, recalculation or source modification is
performed. All ten actual sheets are inventoried, including the sparse narrative
`START HERE` sheet. Exact column contracts for the nine tables fail on schema
drift; missing mandatory identifiers/attributes and inconsistent capacity
references fail clearly. Empty cells stay null. The importer records original
Excel rows for provenance, with source-supplied IDs used for identity.

The fresh `preimplementation_inventory.json` captures Git status and SHA-256
hashes for 761 existing files, including the workbook, pilot HTML, GPKG/GeoJSON,
infrastructure, Phase 2A/2B, audit, sandbox and comparison outputs. The build
never calls `build_pilot.py` or any historical analysis writer. It reads the
existing v4 page and preserves its entire evidence payload and scripts in the
new HTML. The v4 comparison JSON is copied byte-for-byte. No scientific index,
grid, proximity, population, flood record or threshold is recalculated.

## Identity and matching

Each `facility_directory.csv` row has its original `registry_id`, source record
ID, name and operator, with normalized names kept separately. Normalization uses
Unicode NFKC, case folding and punctuation/whitespace normalization; it does not
assert corporate-group equivalence. Status vocabulary is `operational`,
`under_construction`, `announced_proposed`, `on_hold`, `cancelled`, or `unknown`,
while `status_original` and `status_date` preserve the source claim.

`canonical_id` is `SITE-ENTITY-` plus the first 20 hexadecimal characters of
SHA-256 over `Rummah:<original workbook source ID>`. It is invariant to row
reordering. It identifies a provisional directory entity only. `campus_id`,
`facility_id`, and `phase_id` stay null until independent identity evidence is
available. The AirTrunk JHB3/JHB4 grouped row, NTT buildings and other grouped
listings are not split into invented independent facilities. Different campuses
of one operator are not merged.

The 59 reviewed `facility_identity_crosswalk.csv` entries link the same
publisher's workbook inventory to its original export slugs. Their evidence
compares name/explicit aliases, operator, state and locality. The listing release
is the same; this is source continuity, not cross-source physical confirmation.
All `physical_identity_confirmed` fields are false. The workbook's 47 cross-source
candidate links remain unresolved internally. One original candidate ID,
`SIN-RUM-020`, occurs twice with different Sinar target IDs. Content-derived
`stable_candidate_key` values disambiguate both without losing either assertion.

Review-only lexical matching uses Python `SequenceMatcher` ratio >=0.70 and
compatible states when known for Atlas/Sinar names, producing 25 internal
candidates. Within-directory duplicate review requires the same state and exact
normalized name, or the same normalized operator with name ratio >=0.70,
producing five candidate pairs. Ratios are triage criteria, not confidence
probabilities or screening suitability thresholds. No candidate automatically
merges records, confirms a campus or inherits coordinates. Supporting campus
codes, operator, geography, phases, source dates and primary disclosures are
required for any future physical identity decision.

## Location classes and publication

| Class | Meaning | Present public use |
|---|---|---|
| A | Verified physical building/campus location | None established |
| B | Documented campus with credible location evidence, parcel not verified | None established |
| C | Approximate park, town or locality reference | 56 permitted context points |
| D | No sufficiently supported public point | Three undisclosed site/region records |
| E | Conflicted or rejected coordinates | Three internal Sinar assertions; no public pins |

Every acquired coordinate keeps original latitude/longitude, source URL and ID,
source version, geometry origin/licence, declared precision, review method/date,
QA notes and eligibility. Numeric finiteness and WGS84 bounds are validated.
Containment uses the existing full 16-state geoBoundaries ADM1 cache, with Melaka
normalized to boundary name Malacca. National/state disagreement withholds the
point. Generalized polygons are a conservative rejection/triage check and can be
uncertain at coasts/borders; passing does not establish facility accuracy.
Source-reported outside-Malaysia conflicts also cause rejection. Singapore and
Philippines Sinar assertions never enter public layers. Atlas's six decimal
places and manual flags in Sinar are not independent verification.

Publishing requires reviewed eligibility, attributable URLs, a recognized
reusable licence, coordinate precision and review metadata. A/B additionally
requires a physical-location evidence URL. New licensed source data still needs
human review of coordinate meaning and rights; software gates do not establish
physical truth. Snapshots are hash pinned, and changed snapshot bytes fail the
build. Source decisions are explicit versioned evidence, not automatic geocoding.

Rummah's export declares 53 town, five park and one campus reference. Even the
campus-labelled Google point stays C because the point itself was not independently
verified. Primary developer disclosure corroborates Elmina Business Park only.
Bitdeer, Oracle and Microsoft undisclosed site/region rows remain D despite city
anchors. No point is snapped to a building, jittered, fabricated or upgraded
based on decimal precision. Cluster display centres are temporary UI containers;
each individual feature retains the original source geometry.

## Screening-cell relationships

`facility_cell_relationships.csv` includes all 59 records, with no assignments in
this version. C/D/E cannot be joined to a precise 5 km cell. Future A/B may be
assigned only with a stated nonnegative coordinate uncertainty radius whose
entire envelope lies within exactly one frozen cell, checked in EPSG:3375. An
unquantified radius, crossing uncertainty or a point outside the two-state grid
leaves `cell_id` null. Boundary ambiguity is not resolved arbitrarily. Neither
cell joins nor facility presence affect original cell geometry, IDs or scores.
There are no new facility-to-infrastructure distances.

## Capacity and resource semantics

`capacity_observations.csv` preserves 45 observations, value in MW, original
basis/stage/status, date, source and restriction. Basis normalization separates:

| Source basis | Normalized quantity | Observations |
|---|---|---:|
| planned_total | development_capacity | 33 |
| facility_power | reported_facility_power | 4 |
| it_load | disclosed_it_capacity | 3 |
| unspecified | unspecified_mw_basis | 5 |

The schema also supports `grid_or_contracted_power_capacity` distinctly. There
are zero measurements of actual consumption here. Values are never summed as
current electricity use; missing MW remains missing. 45 directory rows have
usable reported MW and 14 do not. Original differing basis/stage claims must
undergo review rather than silent reconciliation.

The 71 Sinar rows remain in a separate private table retaining original power
kW estimates, annual MWh estimates, annual water estimates in L/year, disclosed
MW fields, source status/flags and QA. Estimated operating power, annual energy,
annual water use and carbon emissions are separate concepts. This workbook has
no carbon-emissions column; no carbon estimate is created. No private quantity
is embedded in a public artifact, interpreted as measured use or aggregated to
a regional consumption total.

## Counts, evidence interface and licensing

191 primary evidence rows are 59 directory +45 capacity +16 Atlas +71 Sinar;
adding 47 links yields 238 heterogeneous evidence rows, not unique facilities.
The 59 fresh Rummah export rows overlap the workbook's 59 directory rows.
Derived state/status summaries and documentation are inventoried separately.
Confirmed physical-campus count and uniquely resolved facilities/phases are
unknown (`null`), with zero confirmed campus records. A public dashboard explains
the difference rather than presenting zero as absence of real campuses.

Every directory detail displays source credibility/type, currency, status
certainty, location precision, capacity basis, conflicts, missing attributes and
verification requirements. No uncalibrated numerical evidence-confidence score
is introduced. Regional counts describe reported development concentration;
they do not imply excessive grid load, water stress or carrying-capacity limits.

Rummah directory data is credited under CC BY 4.0, geometry under Wikidata CC0.
The SEAFIC site-only snapshot has separate SEAFIC/Ringmast4r attribution; its
anonymous phase rows are not matched or mapped. Atlas third-party geometries,
Sinar underlying records and images are not redistributed. Public unresolved
match output gives only aggregate review status. The full candidate/coordinate
and resource tables are under `.facility_registry_v1_1_internal/`, outside the
allowlisted public server. Other source rows in `source_registry.csv` preserve
workbook licence assertions explicitly labelled as unconfirmed, alongside the
independent acquisition review metadata.
