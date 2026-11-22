# Operator planner user guide

1. Open the versioned planner. Select **Create a blank project** to start with
   unknown resource values, or **Load three fictional examples** to explore
   editable enterprise, colocation and hyperscale assumptions. Categories do
   not supply engineering defaults.
2. Name the project and state its category, development type, commissioning
   year and preferred state. Use the short section buttons to open electricity,
   water, cooling, telecoms and land/phase fields as needed. Leave unknown values
   blank. Enter numbers in the displayed units, without unit text in the field.
3. State IT design load, annual-average utilisation and annual PUE to calculate
   annual electricity. Enter annual WUE to calculate on-site annual and average
   daily water. Supply peak facility power, connection capacity and peak water
   independently; none is inferred from annual averages.
4. Review validation errors, missing information and reconciliation warnings.
   Invalid input stays visible until corrected. A difference between direct
   average water and the WUE-derived average does not overwrite either value.
5. Open **Locations & evidence**, select two distinct cells by ID/state, or
   activate A/B map assignment and click the main map. The original comparison
   selectors and outlines synchronize. Each scenario remembers its own temporary
   cell selections; switching scenarios restores them.
6. Expand the requirements-evidence rows. Substation proximity describes mapped
   infrastructure; it cannot confirm a requested MW connection. Flood products
   show source-specific historical modelled findings and support limitations.
   Water deliverability, reclaimed service, fibre routes and available parcels
   remain questions for providers or site investigation.
7. Use **Facility register** to retain the existing search, filters and locality
   references. Use **Compare screening cells** for the complete original four-
   product flood/exposure comparison. National facility references do not extend
   the validated screening grid beyond Johor and Negeri Sembilan.
8. Duplicate or create more projects to compare requirements and assumptions
   side by side. Scenarios are not ranked. **Clear inputs** resets only the active
   project to blank values; **Delete** removes that scenario from memory.
9. Export project JSON to save a project. Import validates JSON structure, size,
   field content and existing selected-cell IDs; it rejects invalid files without
   replacing the active project. The maximum project file is 100 KiB. Up to 20
   scenarios and 100 phase records per scenario are supported by the contract.
10. Preview the report, export its full evidence JSON, download standalone HTML,
    or choose **Print / save PDF**. Browser PDF printing is optional and uses no
    external conversion service. The report includes inputs, calculations,
    selected-cell evidence, regional development context, unresolved requirements,
    sources and model assumptions. No best-site recommendation is issued.

## Definitions

**MW** measures power. **MWh** measures electricity over time. IT design power,
total facility demand, requested utility connection, stated contracted capacity,
renewable nameplate and backup capacity are different quantities. An operator's
contracted-capacity entry remains an unverified statement.

**Annual PUE** here is assumed annual facility electricity divided by IT
electricity. It does not establish peak facility power. **Annual WUE** here is
on-site water litres per kWh of IT electricity. It does not establish peak water
or regional water availability. A cooling category supplies neither assumption.

**Approximate facility references** locate towns/parks, not verified buildings.
They are state-wide development context and are not assigned to precise cells.
Announced capacity is not current electricity consumption. Several facilities in
one region do not establish grid headroom, water-network overload or carrying
capacity. A screening cell's area is not land available for purchase.

**Supported conditional finding** means the stated source and its denominator
support a descriptive model result or a state-identity comparison. It is not a
requirement-satisfied label. Modelled flood zero is not proof of safety.

For keyboard use, Tab reaches controls, Enter/Space opens section summaries,
native select controls choose scenarios/cells, and the focused map supports
arrow-key panning and plus/minus zoom. On narrow screens the map and scrolling
panel stack; the same full map remains the selection surface.
