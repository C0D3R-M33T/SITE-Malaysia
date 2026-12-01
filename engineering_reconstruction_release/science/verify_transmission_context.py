#!/usr/bin/env python3
"""Check the OSM derivative with direct PBF decoding and a vectorised distance oracle."""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import itertools
import json
from pathlib import Path
import runpy
import struct
import zlib

import geopandas as gpd
import numpy as np
from pyproj import Transformer
from shapely.geometry import LineString, shape
from shapely.ops import unary_union


def raw_blocks(pbf, fields):
    with pbf.open("rb") as stream:
        for head_size in iter(lambda: stream.read(4), b""):
            header = {key: value for key, _, value in fields(stream.read(struct.unpack(">I", head_size)[0]))}
            blob = {key: value for key, _, value in fields(stream.read(header[3]))}
            if header[1] == b"OSMData":
                yield list(fields(blob[1] if 1 in blob else zlib.decompress(blob[3])))


def read_ways(pbf, fields, varints, unzigzag):
    ways = {}
    communication_lines = {}
    connectivity_tags = Counter()
    for block in raw_blocks(pbf, fields):
        strings = [part.decode("utf-8") for key, _, part in fields(next(value for key, _, value in block if key == 1)) if key == 1]
        search_tags = {"power", "telecom", "communication", "cable", "fibre_optic", "fiber_optic"}
        if not search_tags.intersection(strings):
            continue
        for number, _, group in block:
            if number != 2:
                continue
            for field, _, way_raw in fields(group):
                if field != 3:
                    continue
                way = {key: value for key, _, value in fields(way_raw)}
                tags = {strings[key]: strings[val] for key, val in zip(varints(way.get(2, b"")), varints(way.get(3, b"")))}
                power = tags.get("power")
                if power in {"line", "cable", "minor_line"} or tags.get("communication") == "line":
                    refs = list(itertools.accumulate(unzigzag(raw) for raw in varints(way.get(8, b""))))
                    if power in {"line", "cable", "minor_line"}:
                        ways[way[1]] = (tags, refs)
                    if tags.get("communication") == "line":
                        communication_lines[way[1]] = (tags, refs)
                for key in {"telecom", "communication", "cable"}.intersection(tags):
                    if key != "cable" or "fib" in tags[key].lower():
                        connectivity_tags[f"{key}={tags[key]}"] += 1
    return ways, connectivity_tags, communication_lines


def dense_deltas(packed):
    data = np.frombuffer(packed, dtype=np.uint8)
    ends = np.flatnonzero(data < 128)
    starts = np.r_[0, ends[:-1] + 1]
    lengths = ends - starts + 1
    values = np.zeros(len(starts), dtype=np.int64)
    for offset in range(int(lengths.max())):
        active = lengths > offset
        values[active] |= (data[starts[active] + offset].astype(np.int64) & 127) << (7 * offset)
    return np.cumsum((values >> 1) ^ -(values & 1))


def read_needed_nodes(pbf, needed, fields, unzigzag):
    nodes = {}
    requested = np.array(sorted(needed))
    for block in raw_blocks(pbf, fields):
        attributes = {key: value for key, _, value in block if key in {17, 19, 20}}
        granularity = attributes.get(17, 100)
        lat_offset, lon_offset = attributes.get(19, 0), attributes.get(20, 0)
        for number, _, group in block:
            if number != 2:
                continue
            for field, _, node in fields(group):
                if field == 1:
                    message = {key: value for key, _, value in fields(node)}
                    node_id = unzigzag(message[1])
                    if node_id in needed:
                        nodes[node_id] = ((lon_offset + granularity * unzigzag(message[9])) / 1e9,
                                          (lat_offset + granularity * unzigzag(message[8])) / 1e9)
                if field != 2:
                    continue
                message = {key: value for key, _, value in fields(node) if key in {1, 8, 9}}
                ids = dense_deltas(message[1])
                low, high = np.searchsorted(requested, [ids[0], ids[-1] + 1])
                matched, _, _ = np.intersect1d(ids, requested[low:high], return_indices=True)
                if matched.size:
                    indices = np.searchsorted(ids, matched)
                    longitudes = (lon_offset + granularity * dense_deltas(message[9])[indices]) / 1e9
                    latitudes = (lat_offset + granularity * dense_deltas(message[8])[indices]) / 1e9
                    nodes.update(zip(matched.tolist(), zip(longitudes.tolist(), latitudes.tolist())))
    return nodes


def line_parts(geometry):
    if geometry.is_empty:
        return []
    if geometry.geom_type == "LineString":
        return [geometry]
    return [part for child in getattr(geometry, "geoms", ()) for part in line_parts(child)]


def clipped_ways(ways, nodes, mask, project):
    expected = {}
    missing_references = set()
    for way_id, (tags, references) in ways.items():
        if tags["power"] == "minor_line":
            continue
        voltage = tags.get("voltage", "").split(";")
        if not all(part.isascii() and part.isdecimal() and int(part) > 0 for part in voltage):
            continue
        if max(map(int, voltage)) < 132_000:
            continue
        if len(references) < 2 or set(references) - nodes.keys():
            missing_references.add(way_id)
            continue
        longitude, latitude = zip(*(nodes[reference] for reference in references))
        source = LineString(zip(*project.transform(longitude, latitude)))
        parts = line_parts(source.intersection(mask))
        if parts:
            expected[way_id] = (tags, parts)
    return expected, missing_references


def direct_distances(points, lines):
    segments = [np.asarray(line.coords) for line in lines]
    start = np.concatenate([line[:-1] for line in segments])
    end = np.concatenate([line[1:] for line in segments])
    delta = end - start
    lengths = np.einsum("ij,ij->i", delta, delta)
    distances = {}
    for cell_id, point in points:
        vectors = np.array([point.x, point.y]) - start
        dots = np.einsum("ij,ij->i", vectors, delta)
        fraction = np.clip(np.divide(dots, lengths, out=np.zeros_like(dots), where=lengths > 0), 0, 1)
        closest = vectors - delta * fraction[:, None]
        distances[cell_id] = float(np.sqrt(np.min(np.einsum("ij,ij->i", closest, closest))) / 1000)
    return distances


def verify(archive, output):
    data = json.loads(output.read_text(encoding="utf-8"))
    paths = {key: archive / value["path"] for key, value in data["metadata"]["inputs"].items()}
    helpers = runpy.run_path(str(archive / "scripts/audit_phase2_vectors.py"))
    fields, varints, zigzag = (helpers[key] for key in ["protobuf_fields", "packed_varints", "unzigzag"])
    ways, connectivity, communications = read_ways(paths["pbf"], fields, varints, zigzag)
    records = itertools.chain(ways.values(), communications.values())
    needed = {reference for _, refs in records for reference in refs}
    locations = read_needed_nodes(paths["pbf"], needed, fields, zigzag)
    boundaries = gpd.read_file(paths["boundaries"])
    names = ["Johor", "Negeri Sembilan"]
    region = unary_union(boundaries[boundaries.shapeName.isin(names)].to_crs(3375).geometry)
    project = Transformer.from_crs(4326, 3375, always_xy=True)
    expected, missing_references = clipped_ways(ways, locations, region, project)
    communication_scope = Counter()
    for tags, references in communications.values():
        communication_scope["tagged_submarine" if tags.get("submarine") == "yes" else "submarine_tag_unknown"] += 1
        if len(references) < 2 or set(references) - locations.keys():
            communication_scope["incomplete_references"] += 1
            continue
        longitude, latitude = zip(*(locations[reference] for reference in references))
        source = LineString(zip(*project.transform(longitude, latitude)))
        communication_scope["intersects_pilot" if source.intersects(region) else "outside_pilot"] += 1

    observed = defaultdict(list)
    bad_properties = []
    for feature in data["features"]:
        properties = feature["properties"]
        way_id = int(properties["osm_way_id"])
        observed[way_id].append(LineString(zip(*project.transform(*zip(*shape(feature["geometry"]).coords)))))
        source_tags = ways[way_id][0]
        if any(properties[target] != source_tags.get(source) for target, source in (
            ("power_tag", "power"), ("location_tag", "location"), ("voltage_tag", "voltage")
        )) or properties["maximum_tagged_voltage_v"] != max(map(int, source_tags["voltage"].split(";"))):
            bad_properties.append(feature["id"])

    common = expected.keys() & observed.keys()
    geometry_diff = []
    for way_id in common:
        original, result = unary_union(expected[way_id][1]), unary_union(observed[way_id])
        geometry_diff.append(max(original.hausdorff_distance(result), abs(original.length - result.length)))

    cells = gpd.read_file(paths["grid"])
    independent = direct_distances(zip(cells.cell_id, cells.centroid), [line for _, parts in expected.values() for line in parts])
    recorded = data["centroid_distance_km"]
    distances_diff = [abs(independent[cell_id] - recorded[cell_id]) for cell_id in independent.keys() & recorded.keys()]
    checks = {
        "way_sets_match": observed.keys() == expected.keys(),
        "all_qualifying_way_references_resolved": not missing_references,
        "all_source_properties_match": not bad_properties,
        "all_geometry_within_2_cm": bool(geometry_diff) and max(geometry_diff) < .02,
        "all_cell_ids_match": recorded.keys() == independent.keys(),
        "all_distances_within_2_cm": bool(distances_diff) and max(distances_diff) < .00002,
    }
    return {
        "passed": all(checks.values()), "checks": checks,
        "geojson_sha256": sha256(output.read_bytes()).hexdigest(),
        "method": "OSM PBF way and referenced dense-node decoding without the GDAL OSM reader, EPSG:3375 clip, projected round-trip Hausdorff and length agreement, direct point-to-segment vector arithmetic across all retained segments",
        "raw_ways_by_power_tag": dict(Counter(tags["power"] for tags, _ in ways.values())),
        "raw_ways_connectivity_tag_scan": dict(connectivity),
        "communication_line_geography": dict(communication_scope),
        "scope_of_connectivity_scan": "Exact telecom, communication and fibre-related cable tags on ways. Does not establish carrier routes, geometry availability, area coverage or connectivity.",
        "searched_node_ids": len(needed), "referenced_nodes_resolved": len(locations),
        "qualifying_ways_with_missing_references": sorted(missing_references),
        "pilot_expected_ways": len(expected), "pilot_observed_ways": len(observed),
        "pilot_observed_line_parts": len(data["features"]),
        "missing_pilot_ways": sorted(expected.keys() - observed.keys()),
        "unexpected_pilot_ways": sorted(observed.keys() - expected.keys()),
        "bad_properties": bad_properties, "maximum_geometry_discrepancy_m": max(geometry_diff, default=None),
        "distances_checked": len(distances_diff), "maximum_distance_discrepancy_km": max(distances_diff, default=None),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("geojson", type=Path)
    args = parser.parse_args()
    result = verify(args.archive, args.geojson)
    print(json.dumps(result, indent=2))
    raise SystemExit(0 if result["passed"] else 1)
