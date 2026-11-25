# Publication repository architecture

## Product boundary

`SITE_Malaysia/` is the current product source and deployment boundary. `DC_MAP_Pilot_Project/` remains the original research archive. This separation removes raw data, obsolete complete applications, private research and oversized Git objects from the directory intended for publication without deleting or relocating scientific evidence.

The clean repository owns a fresh empty Git database on `main`. The old Git database and remote configuration remain with the archive. No history rewriting, staging, commits or pushes are part of this change.

## Build dependency graph

```text
src/legacy/template.html + data/frozen-runtime.manifest.json
    + src/legacy/ and src/vendor/ exact runtime blocks
    + data/public/ exact embedded JSON
    + accepted design prototype/specification/review hashes
    + src/product/ presentation (all three files required)
    + public/ explicit downloads
                         ↓
                 python3 tools/build.py
                         ↓
                 dist/index.html
                 dist/assets/<name>.<content-hash>.js|css
                 dist/examples/ and public facility downloads
                 dist/build-manifest.json
```

There is no runtime/build read of a sibling archive, old `outputs/`, a source workbook, a native raster, a previous generated HTML page or an old Python feature package.

## Why preserved modules keep their names

The legacy directory contains one copy of the functional modules actually executed by the latest application. Original module paths preserve their CommonJS dependency relationships for independent tests. Their version suffixes describe contracts and ownership; these are not multiple complete product applications.

The product presentation composes existing DOM controls and public APIs. Project, register, assessment and report ownership remains with the corresponding preserved module. The integration must not create a second project store, duplicate a Leaflet map or calculate new geographical findings.

`src/product/product.js` owns the current destination/subview, disclosure and presentation state. It moves the actual existing controls into Overview, Explore, Compare, Investigate and Reports, with Data & Methods and workspace file operations kept separately accessible. It reads `OperatorPlannerApp`, `SiteExplorerV4App`, `DueDiligenceApp`, `AnalystAssessmentApp` and `ManagementReportApp`; those modules retain their record ownership, selection logic, validation, file contracts and historical snapshots. Existing event handlers and lifecycle guards stay attached to the moved controls.

`src/product/spatial-discovery.js` filters and ranks cells against the existing published scores. It owns the search view settings and hands explicit A/B choices to the existing map controller.

`src/product/automated-demo.js` assembles a validated fictional Harbour Learning DC workspace from the bundled handbook brief. It installs the project through the existing assessment workspace importer and prepares a report from the saved fictional assessment. The runtime keeps a reference to that demo for repeat runs in the current session.

The build requires the product files listed in `tools/build.py`, validates `docs/design/GATE_A_ACCEPTANCE.json` and checks the exact accepted prototype, tokens, specifications and independent design browser record. This is an engineering/design acceptance gate. The build copies the three Data & Methods documents to explicit public paths. The final publication check rejects missing documentation links.

## Exact preservation and output transformation

The import extracted 25 script elements (including 10 inert JSON records) and eight actual stylesheet elements. A combined script/style tokenizer preserved styles appearing inside report-generation JavaScript as JavaScript text. Every block has its size, SHA-256, original source mapping where available, and template marker recorded in `data/frozen-runtime.manifest.json`.

The build first reconstructs the former HTML byte-for-byte and checks its authenticated SHA-256. It then externalizes JavaScript/CSS without changing their content or execution order, keeps the JSON script elements synchronous, updates product presentation metadata and permits same-origin assets in the original content-security policy. `default-src 'none'`, `form-action 'none'`, the original report-frame permissions and the OSM image origin remain.

The original JSON is not simplified, rounded, geographically reprojected, rescored or recomputed. The final HTML remains relatively large because scientific evidence is embedded. Asset extraction improves code ownership and caching; it is not represented as a measured reduction in the scientific payload.

## Engineering conventions

- Work on current product presentation in `src/product/`.
- Treat `src/legacy/`, `src/vendor/` and pinned scientific JSON as authenticated inputs. Any later intentional change requires its own reviewed compatibility/data migration.
- Keep generated releases in `dist/`; source contains only one current product architecture.
- Keep real operator workspaces outside the repository. The `workspaces/` and `private/` locations are ignored, but no file exclusion mechanism substitutes for deliberate review.
- Preserve data notices and provenance when distributing derivatives.
- Run the portable build, tests and publication check before publication. Record real browser evidence separately.
- Use one Git repository per publication source; do not nest the old research `.git` into this one.

## Limits

This is a structured, independently buildable release of the existing research product. It does not add user authentication, server-side state, engineering verification, cloud monitoring or production audit custody. Those capabilities would require a separately scoped architecture and validation effort.
