#!/usr/bin/env python3
"""Derive a local ODbL context layer from the pinned research archive inputs."""

import argparse
from collections import Counter
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import tempfile

import geopandas as gpd
import pyogrio
from pyproj import Transformer
from shapely.geometry import mapping
from shapely.ops import transform
from shapely.strtree import STRtree


INPUTS = {
    "pbf": ("Datasets/malaysia-singapore-brunei-261027.osm.pbf", "5e598c8a82e5decfd0b4cf56ef57b9ff2012409657b373e4bc0abd3d0fc461cd"),
    "boundaries": ("data_cache/states_adm1.geojson", "de8b44337315de60019951d76744765ebdd5efc9c5823e0933b4dc15a0ed20d4"),
    "grid": ("outputs/screening_cells.gpkg", "7abe2c41fdddedb792f43f87b85577675c59a3721612bb53a4a4096c84f825e5"),
}
MIN_DISPLAY_VOLTS = 132_000
STATES = ["Johor", "Negeri Sembilan"]
LINE_TAGS = ["line", "cable", "minor_line"]
METRIC_CRS = "EPSG:3375"
CONFIG = """[points]
attributes=name
other_tags=no
[lines]
osm_id=yes
attributes=power,voltage,location
other_tags=no
[multilinestrings]
attributes=power,voltage,location
other_tags=no
[multipolygons]
attributes=power,voltage,location
other_tags=no
[other_relations]
attributes=power,voltage,location
other_tags=no
"""


def digest(path):
    with path.open("rb") as stream:
        hasher = sha256()
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            hasher.update(chunk)
    return hasher.hexdigest()


def input_paths(archive):
    paths = {}
    for key, (relative, expected) in INPUTS.items():
        path = archive / relative
        if digest(path) != expected:
            raise ValueError(f"Input identity has changed: {relative}")
        paths[key] = path
    return paths


def extract_ways(path):
    with tempfile.TemporaryDirectory(prefix="site-osm-context-") as folder:
        config = Path(folder) / "osmconf.ini"
        config.write_text(CONFIG, encoding="utf-8")
        ways = pyogrio.read_dataframe(
            path, layer="lines", where="power IN ('line','cable','minor_line')", CONFIG_FILE=str(config)
        )
    if ways.empty or not ways.osm_id.is_unique or ways.crs.to_epsg() != 4326:
        raise ValueError("Unexpected OSM geometry identities or CRS")
    if ways.geometry.isna().any() or ways.is_empty.any() or not ways.is_valid.all() or not ways.geom_type.eq("LineString").all():
        raise ValueError("OSM driver returned invalid or unexpected geometry")
    return ways.to_crs(METRIC_CRS)


def parse_voltage(tag):
    if tag is None:
        return None, "missing_voltage"
    if not isinstance(tag, str) or not re.fullmatch(r"[0-9]+(?:;[0-9]+)*", tag):
        return None, "unusable_voltage"
    values = [int(token) for token in tag.split(";")]
    if any(value <= 0 for value in values):
        return None, "unusable_voltage"
    return max(values), "parsed"


def line_parts(geometry):
    if geometry.geom_type == "LineString" and geometry.length > 0:
        return [geometry]
    if geometry.geom_type in {"MultiLineString", "GeometryCollection"}:
        return [part for child in geometry.geoms for part in line_parts(child)]
    return []


def derive(paths):
    boundaries = gpd.read_file(paths["boundaries"])
    study_area = boundaries[boundaries.shapeName.isin(STATES)].to_crs(METRIC_CRS).union_all()
    grid = gpd.read_file(paths["grid"]).sort_values("cell_id")
    if study_area.is_empty or not study_area.is_valid or grid.crs.to_epsg() != 3375:
        raise ValueError("Unexpected study geometry or grid CRS")
    if len(grid) != 1144 or not grid.cell_id.is_unique or not grid.is_valid.all():
        raise ValueError("Unexpected frozen grid identity or geometry")
    ways = extract_ways(paths["pbf"])
    restore_wgs84 = Transformer.from_crs(METRIC_CRS, "EPSG:4326", always_xy=True).transform
    features = []
    lines = []
    omissions = Counter()
    for row in ways.assign(sort_id=ways.osm_id.astype(int)).sort_values("sort_id").itertuples():
        if not row.geometry.intersects(study_area):
            continue
        parts = line_parts(row.geometry.intersection(study_area))
        if not parts:
            omissions["point_contact_only"] += 1
            continue
        voltage, status = parse_voltage(row.voltage)
        if row.power == "minor_line":
            omissions["minor_line_tag"] += 1
        elif status != "parsed":
            omissions[status] += 1
        elif voltage < MIN_DISPLAY_VOLTS:
            omissions["below_display_voltage"] += 1
        else:
            for index, part in enumerate(parts, 1):
                feature_id = f"{row.osm_id}-{index}"
                features.append({
                    "type": "Feature",
                    "id": feature_id,
                    "properties": {"osm_way_id": row.osm_id, "power_tag": row.power,
                                   "voltage_tag": row.voltage, "maximum_tagged_voltage_v": voltage,
                                   "location_tag": row.location},
                    "geometry": mapping(transform(restore_wgs84, part)),
                })
                lines.append(part)
    if not lines or any(not line.is_valid or not math.isfinite(line.length) for line in lines):
        raise ValueError("No valid in-scope tagged power lines after clipping")
    tree = STRtree(lines)
    point_to_line = {}
    for cell_id, point in zip(grid.cell_id, grid.centroid):
        distance = point.distance(lines[int(tree.nearest(point))]) / 1000
        point_to_line[cell_id] = round(distance, 9)

    counts = Counter(feature["properties"]["power_tag"] for feature in features)
    return {
        "type": "FeatureCollection",
        "metadata": {
            "dataset_id": "site.transmission_context.v1",
            "source": "OpenStreetMap contributors / Geofabrik Malaysia, Singapore and Brunei regional extract",
            "source_snapshot_utc": "2026-10-27T21:23:59Z",
            "source_reference": "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
            "licence": "Open Database License 1.0",
            "licence_reference": "https://opendatacommons.org/licenses/odbl/1-0/",
            "attribution": "© OpenStreetMap contributors",
            "attribution_reference": "https://www.openstreetmap.org/copyright",
            "inputs": {name: {"path": relative, "sha256": identity} for name, (relative, identity) in INPUTS.items()},
            "geographic_scope": STATES,
            "geometry_crs": "OGC:CRS84 longitude, latitude",
            "metric_crs": METRIC_CRS,
            "spatial_method": "GDAL OSM line ways reconstructed across the extract, clipped to the union of pinned state boundaries in EPSG:3375",
            "distance_method": "Euclidean distance in EPSG:3375 from each frozen clipped polygon centroid to the nearest retained, clipped line part, kilometres",
            "selection_rule": "power=line or power=cable and a complete positive voltage tag containing at least one value of 132000 V or more",
            "minimum_display_voltage_v": MIN_DISPLAY_VOLTS,
            "regional_driver_ways_by_tag": dict(Counter(ways.power)),
            "pilot_omitted_way_counts": dict(omissions),
            "retained_way_count": len({feature["properties"]["osm_way_id"] for feature in features}),
            "line_part_counts_by_tag": dict(counts),
            "limitations": [
                "Mapped geographical context only. Network connectivity, available and contracted capacity, reinforcement and connection timing require provider evidence.",
                "Map and tag completeness are unverified. Off-boundary geometry, ways below the display voltage, missing or unusable voltage, and relations are outside this layer.",
                "Centroid distances describe only this mapped selection. They are neither cable route lengths nor parcel distances.",
                "The voltage threshold is a display inclusion rule taken from the historical substation proxy context. It has no regulatory or engineering acceptance meaning.",
            ],
        },
        "features": features,
        "centroid_distance_km": point_to_line,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="Path to the read-only DC_MAP_Pilot_Project archive")
    parser.add_argument("output", type=Path, help="New output GeoJSON path")
    args = parser.parse_args()
    if args.output.exists():
        parser.error("output already exists")
    output = derive(input_paths(args.archive))
    with args.output.open("x", encoding="utf-8") as stream:
        json.dump(output, stream, ensure_ascii=False, allow_nan=False, sort_keys=True, separators=(",", ":"))
        stream.write("\n")
    print(json.dumps({"sha256": digest(args.output), "feature_count": len(output["features"]),
                      "cell_count": len(output["centroid_distance_km"]), "metadata": output["metadata"]}, indent=2))


if __name__ == "__main__":
    main()
