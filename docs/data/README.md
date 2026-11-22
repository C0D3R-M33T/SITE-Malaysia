# Frozen data and original research inputs

## Included product data

`data/public/site-evidence-data.json` is the exact embedded public evidence payload from the authenticated Management Workspace release. It retains the 1,144 frozen screening cells, their original geometry and indices, OSM-derived infrastructure context, population evidence, source-specific flood products, support/bounds, dates, source references and limitations.

`data/public/facility-registry-data.json` is the exact public facility payload. Directory observations, capacities, source dates and approximate-coordinate limitations remain distinct. Source metadata can mention excluded restricted research sources; this does not mean their private rows or geometries are included.

Other files under `data/public/` are exact inert runtime schemas, domain mappings and fictional operator examples. The same public evidence is embedded by the software build; the host does not recalculate GIS results.

`data/frozen-runtime.manifest.json` authenticates every extracted script/style/data block and the original release. `data/source-catalogue.json` reproduces the public source metadata and product descriptions for inspection without reading the large evidence payload. `data/public-assets.manifest.json` authenticates the inherited public downloads.

## What stays in the research archive

The separate original `DC_MAP_Pilot_Project` directory retains all original datasets, source PDFs, raw GIS databases and rasters, spatial processing packages, historical generated versions, scientific audits, existing QA and the restricted facility research workbook/directory. The product extraction does not delete or move them.

Some downloaded materials were exploratory or audited without being adopted into the implemented model. Their presence in the archive is not a claim that every source contributes to current outputs.

## Rebuilding software versus repeating the research

The product build is self-contained: `python3 tools/build.py` needs only this repository and Python's standard library. It verifies and packages existing science.

Repeating the scientific processing requires the original archive's scripts/configuration, the pinned input versions and any necessary source-access permissions. Processed JSON is not a lossless replacement for source rasters, original tabular observations or documentary evidence. Do not claim that a product checkout alone can regenerate the underlying GIS science.

Use the embedded source references, original URLs, recorded checksums and dates when reacquiring inputs. Provider URLs may change and current downloads may represent newer data. A new input is not interchangeable with a pinned source simply because its filename is similar. The application does not monitor or authenticate live provider updates.

## Attribution and uncertainty

Existing attribution includes OpenStreetMap contributors and the relevant geoBoundaries, WorldPop, WRI flood-product and public facility sources recorded in the data. Preserve each source's own dates, licences, coverage and limitations. `THIRD_PARTY_NOTICES.md` identifies where those original notices are retained; it does not override source terms or turn an unresolved licence statement into a verified permission.

No new site ranking, utility headroom, parcel ownership, engineering serviceability or regulatory approval is calculated during this product release.
