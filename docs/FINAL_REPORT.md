# S.I.T.E. Malaysia — Product Experience 2.0A

## Delivered product and repository

The current product is built from the standalone **SITE_Malaysia** repository.
Its entry point is **`dist/index.html`**, generated with `npm run build`.
`npm run preview` serves it at `http://127.0.0.1:8005/`.

The original **DC_MAP_Pilot_Project** directory remains the research archive.
The clean repository does not inherit its large Git objects, private workbook,
restricted research records, original raster/vector downloads or former output
HTML versions. Its separate Git repository is on `main`, with no commit, staged
content, remote or push created by this work.

The original archive gained only `OPEN_PRODUCT_WORKSPACE.md`, a guide to the
new repository. Existing scientific and software files remain in place.

## Gate A: inspectable design

`design/index.html` is an explicitly illustrative responsive prototype, with
separate sitemap, view specifications, control mapping, journeys and tokens in
`docs/design/` and `src/product/tokens.css`. Independent native Chrome review
passed 21 checks and visually inspected nine desktop/tablet/mobile captures.

`docs/design/GATE_A_ACCEPTANCE.json` records the reviewed artifact identities and
that the functional product script did not yet exist at acceptance. This is an
engineering/design review, not claimed user or practitioner approval. The build
authenticates the accepted gate artifacts before composing the functional UI.

## Gate B: actual implementation

`src/product/product.js` composes five primary destinations over the preserved
working DOM and application APIs:

| Destination | Delivered behaviour |
|---|---|
| Overview | Explicit blank/demo/import landing, active-project actions, progressively disclosed project brief and separate original resource estimates. |
| Explore | One existing Leaflet map, initial analytical coverage, original A/B selection and layers, concise cell inspection and searchable facility context. |
| Compare | Original selected-cell evidence, source-aware requirements matrix and separate project-scenario comparison. |
| Investigate | Enquiry empty state and task lifecycle; grouped analyst draft fields, exact location evidence choices and preserved assessment history. |
| Reports | Finalised-snapshot memorandum preparation, preview, HTML/JSON export, browser printing and a return to its assessment source. |

Data & Methods and Workspace files are secondary destinations. The active
project, location context, fictional label and explicit export access remain
visible. No fictional project is automatically activated. Blank numerical inputs
remain blank. The full workspace export is distinct from saving a draft in the
current session or exporting a report.

`src/product/product.css` and `tokens.css` implement the shared typography,
spacing, colours, focus, controls, cards, forms, disclosures and responsive
layouts. The page uses natural scrolling. Wide analytical tables retain
deliberate labelled horizontal regions. The resize grip keeps its original
pointer and keyboard semantics with quieter visible instructions.

The adapter owns only navigation and presentation. It does not create a project
store, map instance, enquiry store or assessment store. It moves original DOM
nodes so lexical event handlers, capture guards, validators and file identities
continue to operate. Unsaved task and assessment form edits survive view changes.

Returning to Explore restores the visible map centre/zoom after the preserved
layout observer has settled. This resolves a real browser-detected drift caused
by invalidating a hidden map. Facility searches appear before the map in the
facility subview; original coverage counts remain in their disclosure, and
showing a reference scrolls to the same map.

## Scientific and record preservation

The clean source contains 33 exact frozen runtime/data/style blocks extracted
from the authenticated Management Workspace release. Before each build they
must reconstruct the original HTML hash:

`01a067b664aed0ac61c65e1008d083f976955af7249292e6143c6ce722e79380`

The new product preserves the 1,144-cell geometry, original indices and weights,
OSM layers, population context, four source-specific flood products, facility
source observations and the four original annual/average calculations. It
preserves project/task/assessment schemas, local import remapping, independent
status axes, finalised snapshots, revisions and report source-of-truth rules.

No new suitability score, candidate algorithm, automatic disposition, engineering
acceptance, account, shared database or remote project receiver is introduced.
Existing model/date/support and authority limits remain material and inspectable.

The fresh baseline inventory contains **1,305 existing files**. The preservation
check found **zero changed and zero missing**. Original Git HEAD and all baseline
Git status entries remain; the new pointer document is recorded separately.

## Build, publication and version control

The new build uses only this repository. It verifies frozen source/data hashes,
externalises JavaScript/CSS into content-hashed assets and preserves exact JSON
bytes in the generated page for the original synchronous readers. The earlier
chain of generated HTML files is not needed. A temporary independent checkout
is exercised by automated tests.

`src/` contains product code, preserved functional modules and pinned vendor
assets. `data/public/` contains frozen processed evidence. `public/` contains
explicit public downloads and fictional examples. `docs/`, `tests/`, `tools/`
and compact `qa/results/` artifacts have separate responsibilities. `dist/`,
browser captures, environments and local state are ignored.

The repository includes a dependency lockfile, editor/line-ending rules,
SHA-pinned CI workflow, bounded preview server, publication checks, provenance,
third-party notices and Netlify/Vercel configuration. The CI definition has not
been executed on GitHub because no push was performed. Hosting configuration is
supplied; an actual provider deployment has not been executed or verified.

Source datasets and historical software are preserved outside the publication
repository. The processed evidence suffices to run the application; it is not a
lossless replacement for original scientific inputs. Full scientific
reconstruction still requires the research archive and recorded source inputs.

## Validation and practical limits

See `QA_REPORT.md` and `qa/results/` for the exact final checks, HTML/runtime
identities, browser/network observations and performance measurements. Historical
regressions are reported separately in `docs/quality/HISTORICAL_REGRESSIONS.md`:
**1,080 checks, 1,077 passed, zero assertion failures and three pre-existing
`.DS_Store` preservation errors**. Historical files were not repaired to make a
new result appear clean.

The in-app browser connection was attempted and failed before navigation with
`Cannot redefine property: process`. Actual native Google Chrome supplied the
executed browser evidence. Desktop/tablet/mobile captures cover both navigation
and deep forms, map and report content. Browser checks establish exercised
software behaviour; practitioner evaluation, comprehensive accessibility and
cross-browser certification remain separate work.

The page still carries a substantial exact evidence payload. Reported load and
memory measurements are from a local uncompressed Chrome run, not a public-host
service guarantee. Hosted compression, network speed and device capability need
verification at the eventual committee URL.

Workspace files remain editable local records, without authenticated authors,
trusted timestamps or production document custody. Hosting shares the app and
public evidence; each reviewer has an independent session. Share a deliberately
exported full workspace when reviewers need the same investigation history.

## Next-phase boundary

`docs/design/SPATIAL_DISCOVERY_V2_0B_CONTRACT.md` is a design-only integration
contract. No Spatial Discovery runtime, new ranking, shortlist schema or later
development phase is implemented.
