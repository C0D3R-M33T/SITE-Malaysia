# Third-party code and data notices

## Leaflet

The pinned Leaflet JavaScript and CSS are extracted byte-for-byte from the validated original application. Their BSD 2-Clause licence text remains at the beginning of `src/vendor/leaflet/leaflet.js` and `leaflet.css`, including copyright attribution to Volodymyr Agafonkin and CloudMade. The build preserves that text in deployed assets.

## OpenStreetMap

Existing infrastructure observations are derived from OpenStreetMap, with ODbL attribution recorded in the frozen evidence metadata. The live basemap uses OpenStreetMap tiles and retains the application's original visible copyright link. Hosting the application does not imply that the public tile service can be used without its applicable service policy.

## Other evidence sources

The exact original source and licence statements are retained in:

- `data/public/site-evidence-data.json` → `sources` and `products`.
- `data/public/facility-registry-data.json` → `sources` and individual observations.
- `data/source-catalogue.json`, a reading-sized projection of those public metadata fields.

These include geoBoundaries, WorldPop, WRI flood evidence and public facility-directory references. Original uncertainty, unverified licence statements and redistribution restrictions remain as recorded. No broader licence permission or independent legal verification is asserted by this product packaging.

The restricted original workbook, internal Sinar research rows and restricted candidate geometries are not copied into this publication repository. Public provenance metadata may identify their existence and exclusion.

## Project code

No blanket open-source licence for the project's authored code is introduced by this reorganisation. The owner may select an appropriate project licence separately. Existing third-party licences and data attribution requirements continue to apply.
