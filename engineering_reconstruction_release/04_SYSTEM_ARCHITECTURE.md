# System architecture

The product is a static single-page application served from a loopback preview or a static origin. Leaflet renders one shared map. Python produces the build with pinned inputs and stable content hashes. The existing calculator, screening data, enquiry register, assessment engine and memorandum remain authoritative for their own contracts.

The new evidence policy is a pure JavaScript module. The UI passes project, selected cells, public evidence, enquiry register and project-specific settings to it. The policy returns action status, alternative-level requirements, evidence states and reasons. The transmission layer reads its versioned evidence independently. The sensitivity tool runs offline on frozen values and emits comparison tables.

Project and case edits remain in the existing application modules. The recovery adapter validates a portable workspace before passing it to the existing importer. The existing importer handles independent scenario IDs and preserves internal historical relationships. The adapter remaps its additional finding-to-enquiry references. IndexedDB stores one optional backup per origin and profile. There is no application server for project data.

## Technical boundaries

| Boundary | Control |
|---|---|
| Source to build | Research inputs stay in the separate archive. The build fingerprints frozen inputs before publishing exact JSON, plus separately identified transmission context. |
| Interface to policy | Pass structured project and evidence data and validate settings. Display native outcome terms with human-review requirements. |
| File to records | Preview only after size, schema and ownership validation. Existing application import creates independent scenarios. |
| Current to historical | The current brief assembles a point-in-time view. The original memorandum serialises a finalised historical assessment and relevant context changes. |
| Browser to network | Default vector map is local. Online tiles require opt-in. No project-data service exists. |

See the [component diagram](architecture/components.md) and [data flow](architecture/data-flow.md).
