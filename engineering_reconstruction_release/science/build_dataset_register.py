#!/usr/bin/env python3
"""Reconcile the prior Phase 2 inventory with current local dataset identities."""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path


QUANT = "Suitable for quantitative scoring"
CONTEXT = "Suitable for contextual analysis"
ENQUIRY = "Suitable only for verification enquiries"
UNSUITABLE = "Unsuitable for current use"
UNAVAILABLE = "Unavailable"
RESTRICTED = "Restricted pending licence or access confirmation"

# The active role describes this release. A suitable future role still requires
# the validation and rights conditions in the historical dataset record.
HISTORICAL_GROUPS = {
    "geoboundaries_adm1": ("geoBoundaries Malaysia ADM1", "William & Mary geoLab, OpenStreetMap and Wambacher", CONTEXT, "Displayed and used to define the study domain"),
    "osm_cached_baseline": ("OpenStreetMap 25 October 2026 Overpass infrastructure extracts", "OpenStreetMap contributors", QUANT, "Displayed and scored for roads and qualifying substations only"),
    "osm_geofabrik_20261027": ("Geofabrik Malaysia, Singapore and Brunei OSM extract", "OpenStreetMap contributors / Geofabrik", CONTEXT, "Input only to the separately versioned high-voltage line layer and centroid proximity"),
    "worldpop_2020_baseline": ("WorldPop Malaysia Population Counts 2020, 1 km", "WorldPop / University of Southampton", QUANT, "Population-count raster used by baseline density proxy"),
    "worldpop_2025_scenario": ("WorldPop Global2 R2025A constrained Malaysia population counts", "WorldPop", UNSUITABLE, "Unused. Resolve constrained masks before an alternative-epoch experiment"),
    "ghsl_pop_2030_r9c29": ("GHS-POP R2023A 2030 projection, tile R9_C29", "European Commission Joint Research Centre", CONTEXT, "Unused. Defensible as a separate future population scenario after aggregation checks"),
    "dosm_population_state": ("State Population by Sex, Age, and Ethnicity", "Department of Statistics Malaysia", CONTEXT, "Unused. Candidate for time-aligned nonspatial validation with units converted from thousands"),
    "dosm_population_district": ("District Population by Sex, Age, and Ethnicity", "Department of Statistics Malaysia", CONTEXT, "Unused. Validate with matching district boundaries and concordance"),
    "hydrorivers_asia_v10": ("HydroRIVERS Asia version 1.0", "HydroSHEDS / HydroRIVERS", CONTEXT, "Unused. Modelled drainage context subject to derivative-use terms"),
    "protected_planet_oct2026_attributes": ("WDPA / WD-OECM October 2026 attributes", "UNEP-WCMC and IUCN / Protected Planet", RESTRICTED, "Unused. Local CSV has no geometry. Obtain permitted spatial release and rights"),
    "protected_planet_sources": ("WDPA / WD-OECM October 2026 source table", "UNEP-WCMC and IUCN / Protected Planet", RESTRICTED, "Unused. Source catalogue for attributed protected-area records"),
    "esa_worldcover_tile_index": ("ESA WorldCover tile coverage index", "ESA WorldCover consortium", ENQUIRY, "Unused. Obtain actual 2021 v200 Map tiles for context"),
    "landslide_catalogue_csv": ("Lokasi Kejadian Tanah Runtuh di Malaysia 2006–2019 catalogue", "JKR / MyGDI catalogue", ENQUIRY, "Unused. Obtain actual event features or valid susceptibility model"),
    "unfinished_ghsl_global": ("Incomplete GHSL 2030 global download", "European Commission Joint Research Centre", UNSUITABLE, "Unavailable locally at recheck. Complete pilot tile exists separately"),
}

GAPS = [
    ("grid_serviceability", "Project-specific grid headroom and interconnection", "TNB / relevant electricity provider", "https://www.tnb.com.my/esah/supply-application", "Demand profile and phasing, point of connection, headroom, reinforcement, timing and written validity."),
    ("generation_infrastructure", "Generation, contracted energy and grid dispatch", "Energy Commission / network or generation operator", "https://www.st.gov.my/", "Authoritative plant and network dataset, service context and project contract. A plant map alone provides context."),
    ("rail_context", "Validated pilot rail network and site access", "Transport asset custodian / OpenStreetMap", "https://www.mot.gov.my/", "No reproducible rail extraction or access evidence in the application. Regional PBF may support mapped context after validation."),
    ("water_utility", "Potable and reclaimed water plus effluent service", "Ranhill SAJ / SAINS / relevant treatment and sewer service providers", "https://www.ranhillsaj.com.my/", "Identify utility/plant, deliverable and committed flow, peak and redundancy, discharge conditions, restrictions and date."),
    ("fibre_network", "Physical private fibre, carrier connectivity and path diversity", "Relevant carriers / site owner", "https://jendela.my/map/?check-coverage=show", "Permission to use dated route or serviceability data with source type, positional precision, demarcation, route independence, bandwidth, service level and latency."),
    ("internet_exchange_context", "Peering points, colocation and documented network presence", "Malaysia Internet Exchange and individual carriers", "https://myix.my/services/?sid=pop", "A separately validated directory with update dates and rights could be contextual. PoP presence is not service to a project."),
    ("zoning_authority", "Adopted statutory land use, zoning and approvals", "Local planning authorities / PLANMalaysia", "https://mytownnet.planmalaysia.gov.my/ver2/gp/GPP%20Pusat%20Data%20ENG.pdf", "Applicable adopted version, legal scope, current layers and written parcel-specific applicability. National guidance alone is supporting context."),
    ("parcel_land_cost", "Parcel title, tenure, constraints and land transaction evidence", "JUPEM / state land office / valuation and land professionals", "https://www.jupem.gov.my/en/faq", "Licensed parcel data, approved survey, title, option/market terms and valid comparables. No grid cell-to-parcel inference."),
    ("environmental_exclusions", "Legally applicable environmental exclusions and reserve boundaries", "Local or state authority / Department of Environment / land and forestry custodians", "https://mygdix.mygeoportal.gov.my/", "Authoritative geodata, legal designation and applicability, scope, version and usage terms."),
    ("industrial_developments", "Industrial parks and legally available development land", "State investment agencies, planning authority and park owners", "https://mygdix.mygeoportal.gov.my/", "Park boundary, approved use, available parcels and service verification. Approximate directory locality provides context only."),
    ("jps_local_hazard_data", "JPS local flood-hazard data", "Department of Irrigation and Drainage Malaysia", "https://wplb.water.gov.my/en/faq", "Acquire complete hazard GIS with hydraulic model scope, protection, date, ARIs, vertical datum and redistribution terms."),
    ("cooling_weather", "Cooling design weather and station temperature/humidity", "MetMalaysia / qualified engineering specialist", "https://www.met.gov.my/", "Obtain an hourly or design-condition source with station siting, observation period, completeness, units and dry/wet bulb derivation."),
    ("tariff_and_cost_inputs", "Electricity tariffs and project-specific energy charges", "Energy Commission / applicable utility", "https://www.st.gov.my/", "Record applicable tariff class, effective period and contractual fee assumptions before calculation."),
]


def digest(path):
    with path.open("rb") as stream:
        hasher = sha256()
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            hasher.update(chunk)
    return hasher.hexdigest()


def describe_group(dataset_id):
    if dataset_id in HISTORICAL_GROUPS:
        return HISTORICAL_GROUPS[dataset_id]
    if dataset_id.startswith("wri_floods_"):
        return (f"Aqueduct Floods 2.0 {dataset_id.removeprefix('wri_floods_').replace('_', ' ')}",
                "World Resources Institute and modelling partners", CONTEXT, "Locally displayed and used for source-specific conditional flood evidence and exploratory filtering")
    if dataset_id.startswith("copernicus_GLO"):
        name = dataset_id.removeprefix("copernicus_")
        return f"Copernicus DSM {name}", "Copernicus / ESA / Airbus and DLR", CONTEXT, "Unused. Elevation context needs quality review, validated mosaicking and resolution-sensitive terrain derivation"
    if dataset_id.startswith("aqueduct40_"):
        name = dataset_id.removeprefix("aqueduct40_").replace("_", " ")
        return f"Aqueduct 4.0 {name}", "World Resources Institute", CONTEXT, "Unused. Basin stress context requires join, geometry and indicator-specific review"
    if dataset_id.startswith("archive_"):
        return dataset_id.removeprefix("archive_"), "Original dataset publisher or downloader package owner", UNSUITABLE, "Unused package container. Use documented source contents"
    if dataset_id.startswith("documentation_"):
        return dataset_id.removeprefix("documentation_"), "See original title page or custodian", ENQUIRY, "Unused. Metadata or method consultation"
    if dataset_id.startswith("source_metadata_or_downloader_"):
        return dataset_id.removeprefix("source_metadata_or_downloader_"), "See original metadata or downloader source", ENQUIRY, "Unused. Discovery or acquisition reference"
    return dataset_id.replace("_", " "), "See linked archive provenance", UNSUITABLE, "Unused source support or duplicate storage"


def historical_record(dataset_id, grouped, archive):
    title, publisher, category, role = describe_group(dataset_id)
    head = grouped[0]
    return {
        "dataset_id": dataset_id, "name": title, "source_organisation": publisher,
        "source_reference": head["provenance"],
        "acquisition_date": "Original acquisition date not documented in the examined inventory",
        "observation_period": head["temporal_reference"], "spatial_coverage": head["geographic_extent"],
        "resolution": head["raster_resolution"], "crs": head["crs"], "format": head["file_type"],
        "licence": head["licence"], "completeness": head["pilot_coverage"], "missingness": head["quality_and_missingness"],
        "processing_status": head["readiness"], "current_application_usage": role,
        "potential_analytical_usage": role, "limitations": head["quality_and_missingness"],
        "validation_status": head["validation"], "classification": category,
        "file_identities": [
            {"path": row["path"], "historical_sha256": row["sha256"], "duplicate_of": row["duplicate_of"],
             "bytes_in_historical_inventory": row["size_bytes"],
             "current_sha256": digest(archive / row["path"]) if (archive / row["path"]).is_file() else None}
            for row in grouped
        ],
    }


def special_record(dataset_id, title, publisher, reference, category, detail, **fields):
    defaults = {"acquisition_date": "Unknown", "observation_period": "Unestablished", "spatial_coverage": "Unestablished",
                "resolution": "Unestablished", "crs": "Unestablished", "format": "Unestablished", "licence": "Unestablished",
                "completeness": "Unestablished", "missingness": "Unestablished", "processing_status": "Unavailable",
                "current_application_usage": "Unused", "potential_analytical_usage": detail,
                "limitations": detail, "validation_status": "No source dataset validation", "file_identities": []}
    return {"dataset_id": dataset_id, "name": title, "source_organisation": publisher,
            "source_reference": reference, "classification": category, **defaults, **fields}


def generate(archive, product):
    audit_path = archive / "outputs/phase2_audit/dataset_quality_report.json"
    audit = json.loads(audit_path.read_text())
    rows = defaultdict(list)
    for row in audit["file_inventory"]:
        if row["path"].startswith(("Datasets/", "data_cache/")):
            rows[row["dataset_id"]].append(row)
    entries = [historical_record(key, group, archive) for key, group in sorted(rows.items())]
    for values in GAPS:
        key, title, publisher, reference, detail = values
        entries.append(special_record(key, title, publisher, reference, UNAVAILABLE, detail))

    entries.append(special_record("facility_workbook_v1_0", "S.I.T.E. Malaysia Facility Registry v1.0 research workbook",
                   "Project research inventory and its identified source publishers", "Archive facility workbooks and internal QA records",
                   RESTRICTED, "Workbook includes internal research sheets and unverified private geometry or identity notes. Public Rummah-derived data has a separate record.",
                   observation_period="Publisher-dependent, see external source records", format="XLSX", spatial_coverage="Malaysia, open-source directory scope",
                   processing_status="Internal research only", licence="Mixed and unconfirmed upstream terms", validation_status="Prior structural inventory, row-level validation not repeated",
                   file_identities=[{"path": "Datasets/SITE_Malaysia_Facility_Registry_v1_0.xlsx",
                                     "current_sha256": digest(archive / "Datasets/SITE_Malaysia_Facility_Registry_v1_0.xlsx")}]))
    catalogue_path = product / "data/source-catalogue.json"
    catalogue = json.loads(catalogue_path.read_text())
    for source in catalogue["facility_sources"]:
        public_listing = source["source_id"] == "rummah"
        use = "Displayed as a secondary directory with approximate references" if public_listing else "Unused separately or described in source provenance only"
        entries.append(special_record("facility_" + source["source_id"], source.get("title", source.get("name", source["source_id"])),
                       source.get("publisher", source.get("name", "Named source publisher")), source.get("url"),
                       CONTEXT if public_listing or source["source_id"] == "seafic" else RESTRICTED,
                       source.get("limitations", source.get("rights_or_limit", "Source limitations remain under review")),
                       acquisition_date=source.get("retrieved_at_utc", "Source assertion only; no retrieval recorded"),
                       observation_period=source.get("version", source.get("as_of", "Unknown")), spatial_coverage="Malaysia as defined by publisher",
                       completeness=f"{source['record_count']} source rows" if "record_count" in source else "Unestablished",
                       format="GeoJSON" if public_listing else "Publisher-specific", resolution="Location approximation varies" if public_listing else "Unestablished",
                       crs="WGS 84 longitude and latitude" if public_listing else "Unestablished", licence=source.get("licence", "Unknown"),
                       processing_status="Processed" if public_listing else "Reviewed; unused as data input", current_application_usage=use,
                       validation_status="Verified local payload and source publication terms; underlying campus locations unverified" if public_listing else "Historical publisher/source review only"))

    # Name these separately from the acquisitions so the active published bytes
    # and their scientific roles are identifiable without an archive checkout.
    active = [
        ("runtime_site_evidence", "S.I.T.E. Malaysia regional evidence bundle", "data/public/site-evidence-data.json", "Mixed, see sources and products", "Frozen baseline scores, population, map geometry and four flood tables", QUANT),
        ("runtime_facility_directory", "S.I.T.E. Malaysia public facility observations", "data/public/facility-registry-data.json", "Rummah CC BY 4.0 and recorded public provenance", "59 secondary directory rows, 56 approximate references, 3 unlocated", CONTEXT),
        ("runtime_transmission_context", "S.I.T.E. Malaysia Mapped High-Voltage Lines v1", "public/evidence/transmission-lines-v1.geojson", "ODbL 1.0", "Optional map layer and selected-area distance context; no scoring", CONTEXT),
        ("runtime_facility_csv", "S.I.T.E. Malaysia public facility directory CSV", "public/facility_registry_v1_1/facility_directory.csv", "Rummah CC BY 4.0 and recorded public provenance", "Public download of directory rows and provenance", CONTEXT),
        ("runtime_facility_statistics", "S.I.T.E. Malaysia public registry statistics", "public/facility_registry_v1_1/registry_statistics.json", "Source licence terms in public registry", "Public aggregate context and provenance", CONTEXT),
    ]
    for key, title, relative, licence, usage, category in active:
        path = product / relative
        format_name = path.suffix.upper().removeprefix(".")
        entries.append(special_record(key, title, "S.I.T.E. Malaysia derived data and attributed sources", relative, category, usage,
                       acquisition_date="Generated product data; upstream retrievals recorded separately", observation_period="See per-source register entries",
                       spatial_coverage="Johor and Negeri Sembilan regional study" if key in {"runtime_site_evidence", "runtime_transmission_context"} else "Malaysia publisher directory scope",
                       resolution="Frozen 5 km nominal investigation grid and underlying source-specific geometry; see provenance" if key in {"runtime_site_evidence", "runtime_transmission_context"} else "Mostly town and park references, no verified parcel positions",
                       crs="EPSG:3375 for calculation and WGS 84 longitude/latitude for display" if key in {"runtime_site_evidence", "runtime_transmission_context"} else "WGS 84 where coordinate references apply",
                       licence=licence, format=format_name, completeness=usage,
                       missingness="Source-specific omissions remain unknown; see corresponding source record", processing_status="Processed, active",
                       current_application_usage=usage, validation_status="Byte identity recorded; scientific or contextual scope in release reports 09–11 and 16",
                       file_identities=[{"path": relative, "bytes": path.stat().st_size, "current_sha256": digest(path)}]))

    entries.append(special_record("runtime_osm_tiles", "OpenStreetMap standard raster basemap", "OpenStreetMap contributors / OSM Foundation",
                   "https://operations.osmfoundation.org/policies/tiles/", CONTEXT, "Optional viewport geography; capability and terms depend on provider.",
                   acquisition_date="Runtime tile requests for visible map", observation_period="Provider-controlled tile render date", spatial_coverage="Viewport and zoom dependent",
                   resolution="Web tile zoom-dependent", crs="EPSG:3857 web tiles", format="PNG tiles", licence="Separate OSM Foundation Tile Usage Policy and attribution",
                   completeness="Requires available network and service", missingness="Tiles can be unavailable individually", processing_status="Optional external runtime",
                   current_application_usage="Displayed when online basemap is enabled", validation_status="Bounded local browser runs use embedded vector layers and block external requests"))

    matches = [identity for entry in entries for identity in entry["file_identities"] if "historical_sha256" in identity]
    current_raw = list(path for path in (archive / "Datasets").rglob("*") if path.is_file() and not path.is_symlink())
    return {
        "schema_version": "site.engineering.dataset-register.v1", "client_date": "2026-11-26",
        "scope": "Current and historically inventoried data-cache and Datasets identities, source-catalogue records, new derived layer, active public datasets and explicit material evidence gaps. Prior raw scientific observations are labelled as historical. No private source rows or raw third-party datasets are reproduced.",
        "prior_inventory": {"path": "outputs/phase2_audit/dataset_quality_report.json", "sha256": digest(audit_path),
                            "recorded_dataset_directory_files": audit["summary"]["datasets_directory_files"],
                            "current_dataset_directory_files": len(current_raw),
                            "matched_historical_hashes": sum(item["historical_sha256"] == item["current_sha256"] for item in matches),
                            "missing_historical_paths": [item["path"] for item in matches if item["current_sha256"] is None],
                            "changed_historical_paths": [item["path"] for item in matches if item["current_sha256"] not in {None, item["historical_sha256"]}]},
        "classification_counts": dict(Counter(entry["classification"] for entry in entries)), "entries": entries,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("product", type=Path)
    args = parser.parse_args()
    print(json.dumps(generate(args.archive, args.product), ensure_ascii=False, sort_keys=True, indent=2))
