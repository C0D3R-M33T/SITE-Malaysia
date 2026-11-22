# Product Experience 2.0A — validation record

## Executed scope

The new validation consists of **131 checks**: 21 design-prototype Chrome checks,
25 independent JavaScript contract tests, 15 Python build/publication tests and
70 functional Chrome checks. Design review and functional validation are
distinct. The machine-readable execution evidence is in `qa/results/`; Gate A
retains its original evidence in `qa/design/` and `docs/design/`.

| Validation | Checks | Outcome |
|---|---:|---|
| Gate A responsive design prototype in native Chrome | 21 | Passed |
| Preserved calculations, schemas, files and lifecycle contracts in Node | 25 | Passed |
| Independent publication, deterministic build and detached-checkout tests in Python | 15 | Passed |
| Final functional product in native Chrome | 70 | Passed |

The final automated-test command results are recorded in
`qa/results/automated_results.json`. Configured CI has not been executed on
GitHub; these are local executed results.

## Exact tested product

The final tested `dist/index.html` SHA-256 is:

`8a300288bd1e753b9cfb407cbed82154e960cbf8f454db8dd98a3db95a971e11`

`qa/results/browser_report.json` records all 70 named checks, UTC execution
times, browser identity, the 27 runtime HTML/JavaScript/CSS identities, and hashes
for 20 screenshots. It verifies that the tested runtime did not change during
execution. `qa/results/tested_build_manifest.json` retains the complete tested
41-artifact build, including public downloads. A subsequent documentation-only
build adds this report; its existing tested files must remain byte-identical.

## Functional browser coverage

Actual native Google Chrome interactions exercised:

- Blank first use, explicit fictional examples and full project input editing.
- All five destinations, secondary methods/files and subview navigation.
- Original annual IT/facility energy and annual/average water arithmetic.
- One Leaflet instance, actual frozen-cell pointer selection, A/B selectors,
  study bounds, original colour/infrastructure layers and keyboard resizing.
- Preserved centre/zoom on returning to Explore, facility search, record opening
  and displaying the original locality reference on the map.
- Original area comparison and source-aware requirements evidence.
- Enquiry creation, editing, independent statuses, archive/restore and unsaved
  task-form retention across navigation.
- Project-level geographical-choice omission and exact location-specific links.
- Analyst draft saving, finalisation, immutable 80 MW history after a 150 MW
  change, reassessment, successor finalisation, archive/restore and
  withdrawal/restoration.
- Memorandum preparation, sandboxed preview, real JSON/HTML downloads, actual
  browser print invocation and navigation back to its assessment source.
- Full, management and legacy workspace imports, identity remapping, malformed
  import rejection, independent duplication and project-switch guards.
- Keyboard focus, desktop/tablet/mobile layouts, absence of page-wide horizontal
  overflow, natural page scrolling and report-preview height.
- Fresh state after reload, explicit demonstration activation, and absence of
  implicit browser storage.

There were **zero application errors and zero console errors**. The session
recorded **103 GET requests and no non-GET requests**, with no project-bearing
request URLs in the exercised paths. Initial live OpenStreetMap tiles rendered;
optional tiles were disabled before automated map navigation. The basemap's
ordinary geographic requests remain part of the existing application behaviour.

## Visual review

Twenty final screenshots cover desktop landing, project inputs, map, comparison,
facility context, empty enquiries, finalised assessment, report controls/preview,
and focused tablet/mobile map and assessment fields. The files are retained
locally under `qa/browser/`; generated browser images are excluded from normal
Git staging. Their exact hashes and the independent visual review are retained
in compact tracked JSON under `qa/results/`.

Visual review corrected inherited header/form layout rules, a hidden-map centre
shift, facility-search placement/filter alignment, a checkbox width rule and
mobile toolbar density. No frozen scientific data or domain code was changed
to resolve those presentation issues.

## Measured performance

The final run used local, uncompressed HTTP in native Chrome, without network or
device throttling. These measurements describe that execution, not a hosted
performance guarantee.

| Measurement | Observed value |
|---|---:|
| First contentful paint | 320 ms |
| Product-ready wall time | 2,043 ms |
| HTML bytes, uncompressed | 32,443,447 |
| Measured gzip bytes | 2,037,342 |
| JavaScript used heap at measurement | 149,281,732 bytes, about 142.4 MiB |

The gzip figure is a local compression measurement, not evidence that a host has
served compressed content. The exact frozen evidence remains a substantial
payload. Check transfer, loading and memory on the actual committee URL and
target devices after deployment.

## Independent build and publication

The Python tests build from a temporary copy containing only this repository's
source inputs, with no research archive, old generated HTML or original virtual
environment. Tests cover deterministic output, exact frozen reconstruction,
source tampering, bounded output/serve paths, public downloads, CSP support for
local assets and restricted-source exclusions.

`npm run check:publication` verifies required deployed assets, bounded file sizes
and exclusion of research/private bulk. It is not a general secret scanner or
production security certification. The output directory contains the public
application and fictional examples; no original workbook or restricted research
records are included.

## Historical regression and preservation

Historical execution is separate: **1,080 checks across 22 suites; 1,077 passed,
zero assertion failures, three errors and zero skipped**. All three errors are
the pre-existing `.DS_Store` preservation mismatches. Exact suite outcomes are in
`qa/historical/summary.json` and `docs/quality/HISTORICAL_REGRESSIONS.md`. No old
source, test or QA record was repaired to make these results pass.

The fresh archive inventory authenticated **1,305 existing files**. The
preservation check reports **zero changed and zero missing**. Original Git HEAD
and baseline status entries remain. The new untracked `OPEN_PRODUCT_WORKSPACE.md`
pointer is explicitly reported as an addition, not silently described as an
identical Git status.

## Browser and evaluation limits

The in-app Browser was attempted and failed before navigation with
`Cannot redefine property: process`. The reported browser checks were executed
in native Google Chrome through CDP; they are not fabricated browser evidence.

No hosted deployment, comprehensive cross-browser/accessibility certification,
practitioner study, engineering verification or production security assessment
is claimed. Local records and editable workspace JSON remain unauthenticated.
The test fixtures are fictional and no provider was contacted.

## Repeat the portable checks

```sh
npm run build
npm test
npm run check:publication
npm run test:browser
```

The browser harness needs an installed Chrome/Chromium; `CHROME_PATH` can identify
its executable. Browser reruns refresh local generated evidence. Preserve the
accepted Gate A record; it documents a historical design review, not a mutable
runtime fixture. `npm run check:preservation` is an optional local archive check
and deliberately requires the separately retained research directory.
