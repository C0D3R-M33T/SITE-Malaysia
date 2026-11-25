# S.I.T.E. Malaysia — Product Experience 2.0A

This workspace supports preliminary infrastructure investigation using existing
geographical evidence, your project requirements and your recorded judgement.
It does not establish engineering feasibility or investment approval.

## Open the product

From the `SITE_Malaysia` repository, run:

```sh
npm run build
npm run preview
```

Open `http://127.0.0.1:8005/`. The generated application is `dist/index.html`.
Node.js 22 or later and Python 3 are development tools; visitors to a deployed
site only need a modern browser. The build uses this repository's pinned public
data and runtime modules. It does not require the original research directory.

## First use

Choose **Automate the process**, **Create project**, **Open fictional examples**, or **Import workspace**.
No fictional project is automatically selected. A new project has blank numeric
requirements; selecting a category never supplies engineering assumptions.

**Open fictional examples** adds three fictional project briefs. For a fuller
walkthrough with enquiries and finalised assessments, open **Workspace files**,
download the complete demonstration workspace and import it. The catalogue is
a reading aid, not an importable workspace. Fixed demonstration cell selections
exercise the software; they are not recommended sites.

The active-project selector is always available once a project exists. The
toolbar also shows the project's A/B selections and whether work needs export.
A visible label identifies a fictional demonstration.

### One-click demonstration

Press **Automate the process** to load the fictional Harbour Learning DC project brief. The app ranks its Johor candidates using the published Baseline score, compares the first two, prepares the open enquiries and saves a fictional assessment. The one-page decision brief shows which area to investigate first, the fallback and what needs human verification.

Use **Download brief** for a standalone HTML file or **Print / Save as PDF** for a printable copy. Open **Review the investigation** for the project brief, candidate areas, comparison and open enquiries, or use **Export demo workspace** to save those records and the editable assessment. Open **Technical reports** for the full screening memorandum and supporting evidence.

From Overview, press **Automate the process** again to reopen the saved demo assessment and prepare its report in the current session.

## Overview

**Project brief** contains identity and progressively disclosed engineering
requirements. Core electrical inputs appear before additional voltage,
generation and redundancy fields. Water, cooling, connectivity, land and phases
retain their original units, validation and unknown-value behaviour. Narrative
inputs use full-width fields. **Project actions** contains new, duplicate, clear
and delete controls.

**Resource estimates** shows the original four calculations:

1. Annual IT electricity: IT design MW × 8,760 × utilisation fraction.
2. Annual facility electricity: annual IT MWh × annual PUE.
3. Annual water: annual IT MWh × 1,000 × WUE in litres/kWh IT.
4. Average daily water: annual litres ÷ 1,000 ÷ 365, in m³/day.

These assume constant annual-average operation. Missing dependencies remain
unknown and explicit zero remains zero. Requested connection, contracted
capacity, peak demand, direct water requirements and generation remain separate
operator statements. No available supply or peak demand is inferred.

## Explore

### Find candidate areas

Open **Find candidate areas** from the project overview or **Find candidates** in Explore. The search starts with your project's preferred state and the baseline score preset. Set an explicit search region to look elsewhere within Johor and Negeri Sembilan. A preferred state outside those two areas shows a coverage message.

Choose one of four published presets and, if useful, set maximum straight-line distances to a qualifying substation and a major road. Press **Find candidates** to apply the settings. The shortlist shows up to five scored cells in descending order. Cells without a published score are counted separately and remain available on the map.

Open **Score breakdown** to see the mapped indicators and their contributions. The scores use substation proximity, road proximity and modelled population density. Your stated utility, land and connectivity needs are shown for verification, and source-specific flood evidence is available in Compare.

Use **Show on map** to inspect a suggestion, or assign it with **Use as A** or **Use as B**. You can combine a suggestion with any cell you pick in **Areas**. Export the workspace to retain those A/B choices.

### Areas and facility context

The existing map opens on the Johor and Negeri Sembilan analytical coverage.
Select the A or B map target and click a screening cell, or use the searchable
cell selectors. The concise inspection panel shows original cell context and
straight-line proximity values. Exact evidence remains available in Compare.

Map controls retain boundaries, roads, substations, basemap, facility context
and the original experimental index colours. The colours start off. They do not
constitute a feasibility classification. OpenStreetMap tiles use the internet;
the embedded analytical layers do not depend on a remote project service.

The discreet grip resizes the same map. Drag it, or focus it and use Up/Down.
Shift changes the step; Home/End select the height bounds. Wheel zoom is an
explicit option so ordinary scrolling can move the page.

**Facility context** retains the directory search, filters, record details,
capacity bases and public downloads. Approximate locality markers do not prove
that a facility lies inside a precise analytical cell. A nearby substation does
not establish available utility capacity.

## Compare

- **Area comparison** contains the original A/B indicators, flood products,
  denominators, bounds, source dates and limitations.
- **Requirements & evidence** compares your stated requirements with what the
  existing evidence can establish. Add a relevant enquiry explicitly.
- **Project scenarios** compares assumptions across projects without ranking
  their desirability.

Historical modelled zero differs from unknown or missing support and does not
establish flood safety. The four flood products retain separate identities.

## Investigate

**Enquiries** begins with an actionable empty state. Choose a suggested question
or create a manual enquiry. Once tasks exist, the original workflow counts and
filters are available. Each task retains its original cell, requirement key,
notes, references, dependency review and independent enquiry/evidence statuses.
Closing an enquiry does not establish that a requirement is satisfied.

**Assessments** lets you create a project-level, A, B or explicit A/B assessment.
Project-level drafts omit inapplicable geographical choice lists. Location
drafts retain exact evidence and source-product links. The narrative form groups
analyst metadata, reasoning, limitations and reconsideration conditions. All
original finalisation requirements remain enforced.

**Save draft in this session** updates the in-memory record. **Finalise
assessment** captures the original as-assessed snapshot. Finalisation does not
save a file. Later requirement or evidence changes can flag reassessment without
rewriting the historical snapshot. Revision, archive, withdrawal and restoration
retain the original lifecycle meanings and history.

Moving between views retains unsaved task and assessment form edits. Project
switches, destructive actions and file operations retain their original
save/discard checks. Navigation itself does not create another project store.

## Reports

Select a finalised assessment and prepare its screening memorandum. Its
historical inputs and reasoning come from the saved snapshot. Current changes
appear separately. A draft cannot generate a final memorandum.

Preview, HTML export, structured JSON export and browser printing use the same
prepared report until deliberate regeneration. **View assessment source /
history** opens its original assessment in Investigate. The secondary current
project report remains available, with its original purpose and data boundary.

Exporting a report does not save the editable investigation. Use **Export
workspace** for projects, enquiries, assessments and revision histories.

## Save, import and share

Work remains in browser memory. Export a workspace before closing or refreshing.
The toolbar's **Export workspace** exports all current project workspaces using
the existing full assessment-workspace format. Workspace files also offers
active-project export and earlier project-only or project-plus-enquiry formats.
Those earlier formats omit some history and are labelled accordingly.

Imports validate complete files and create independent scenarios. They do not
overwrite existing scenarios or authenticate source documents. The existing
size, count, reference and lifecycle limits remain in effect; see the preserved
module guides under `docs/reference/` for the complete contracts.

A hosted link shares the application and its public data. It does not share your
current local investigation automatically. Give reviewers a deliberately exported
workspace to import, or a memorandum to read. Every visitor has an independent
session. No account, shared database, project upload or enquiry sending is added.

## Evidence, methods and accessibility

**Data & Methods** contains source context, definitions and qualifications.
The publication includes methods and QA documentation. The original scientific
inputs and historical releases remain in the separate research archive; they
are not necessary to operate the hosted application.

All primary destinations are keyboard buttons. Subview tabs support Left/Right,
Home and End. Forms use visible labels and focus indicators. Tablet and mobile
layouts use the page's natural scroll; wide analytical tables have labelled
horizontal scrolling where required. Executed browser checks and known limits
are recorded in `QA_REPORT.md`; they are not comprehensive accessibility or
practitioner certification.
