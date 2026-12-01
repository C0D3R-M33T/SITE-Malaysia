#!/usr/bin/env python3
"""Independent reconstruction from stored evidence and optional local GIS inputs.

This checks numerical reproducibility. It does not establish predictive validity.
"""
import argparse
from collections import Counter, defaultdict
from decimal import Decimal
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import sys
from fractions import Fraction

ROOT = Path(__file__).resolve().parents[1]
PAYLOAD = ROOT / "data/public/site-evidence-data.json"
OUTPUT = ROOT / "engineering_reconstruction_release/scientific/screening_oracle.json"
WEIGHTS = {
    "baseline": {"power": .40, "road": .25, "population": .35},
    "power_priority": {"power": .60, "road": .20, "population": .20},
    "road_priority": {"power": .25, "road": .55, "population": .20},
    "population_priority": {"power": .25, "road": .20, "population": .55},
}


class Checks:
    def __init__(self):
        self.counts = Counter()
        self.failure_counts = Counter()
        self.failures = []
        self.largest_error = defaultdict(float)

    def equal(self, group, label, expected, actual, tolerance=None):
        self.counts[group] += 1
        if tolerance is not None and expected is not None and actual is not None:
            error = abs(expected - actual)
            self.largest_error[group] = max(self.largest_error[group], error)
            matched = error <= tolerance
        else:
            matched = expected == actual
        if not matched:
            self.failure_counts[group] += 1
            if len(self.failures) < 40:
                self.failures.append({"group": group, "label": label, "expected": expected, "actual": actual})

    def results(self):
        return {
            group: {"status": "FAIL" if self.failure_counts[group] else "PASS", "checks": count,
                    "failed": self.failure_counts[group], "largest_absolute_error": self.largest_error.get(group)}
            for group, count in self.counts.items()
        }


def verified_hash(path):
    digest = sha256()
    with path.open("rb") as file:
        for block in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def ratio(numerator, denominator):
    return numerator / denominator if denominator else None


def verify_payload(payload, checks):
    checks.equal("baseline identity", "published weights", WEIGHTS, payload["baseline"]["weights"])
    ids = [cell["cell_id"] for cell in payload["cells"]]
    checks.equal("baseline identity", "unique cells", payload["grid"]["cell_count"], len(set(ids)))
    columns = ("power_component", "road_component", "population_component")
    scenario_scores = {preset: {} for preset in WEIGHTS}
    flood_states = Counter()
    for cell in payload["cells"]:
        identity = cell["cell_id"]
        density = ratio(cell["population_2020"], cell["area_km2"]) if cell["pop_valid_pixels"] else None
        checks.equal("stored population", identity, density, cell["population_density_km2"], 1e-9)
        eligible = cell["area_km2"] >= 12.5 and density is not None
        checks.equal("stored eligibility", identity, eligible, cell["rankable"])
        power = (-Decimal(str(cell["power_km"])) / 15).exp()
        road = (-Decimal(str(cell["road_km"])) / 5).exp()
        population = None if density is None else 100 / (100 + Decimal(str(density)))
        components = dict(zip(WEIGHTS["baseline"], (power, road, population)))
        for value, column in zip(components.values(), columns):
            checks.equal("stored transformations", identity + "/" + column,
                         float(value) if value is not None else None, cell[column], 1e-12)
        for preset, weights in WEIGHTS.items():
            score = float(sum(Decimal(str(weight)) * components[key] * 100 for key, weight in weights.items())) if eligible else None
            checks.equal("stored aggregation", identity + "/" + preset, score, cell["score_" + preset], 1e-9)
            if eligible:
                scenario_scores[preset][identity] = score
        for product in payload["products"]:
            key = product["product_id"]
            label = identity + "/" + key + "/"
            row = cell["exposure"][key]
            flood_states[key, row["coverage_state"]] += 1
            cell_area = row["cell_area_m2"]
            zero, positive = row["zero_area_m2"], row["positive_area_m2"]
            outside = row["outside_footprint_area_m2"]
            unknown = row["nodata_area_m2"] + row["invalid_area_m2"] + outside
            valid = zero + positive
            area_tolerance = max(1e-4, cell_area * 1e-10)
            areas = {
                "cell_area_m2": valid + unknown,
                "valid_area_m2": valid,
                "source_footprint_area_m2": cell_area - outside,
                "unknown_area_m2": unknown,
                "positive_depth_area_m2": positive,
                "sample_valid_area_m2": valid,
                "sample_positive_area_m2": positive
            }
            for field, expected in areas.items():
                checks.equal("stored flood partition", label + field, expected, row[field], area_tolerance)
            coverage = "unsupported" if valid <= 1e-8 else ("partially_supported" if cell_area - valid > area_tolerance else "fully_supported")
            checks.equal("stored flood support state", label, coverage, row["coverage_state"])
            integral = row["depth_area_sum_m3"]
            lower = integral / cell_area
            derived = {
                "valid_fraction_of_cell": min(1.0, valid / cell_area),
                "positive_fraction_of_valid": ratio(positive, valid),
                "positive_fraction_cell_lower_bound": min(1.0, positive / cell_area),
                "positive_fraction_cell_upper_bound": min(1.0, (positive + unknown) / cell_area),
                "depth_mean_cell_lower_bound_m": lower,
                "depth_mean_cell_upper_bound_m": lower if unknown == 0 else None,
                "depth_mean_valid_m": ratio(integral, valid),
                "depth_mean_positive_m": ratio(integral, positive),
            }
            for field, expected in derived.items():
                checks.equal("stored flood derived statistics", label + field, expected, row[field], 1e-10)
            checks.equal("stored flood threshold", label + "positive category", positive,
                         row["threshold"]["threshold_exceedance_area_m2"], area_tolerance)
            checks.equal("stored flood threshold", label + "strict zero", [">", 0],
                         [row["threshold"]["comparator"], row["threshold"]["threshold_m"]])
            checks.equal("stored flood missing bound", label, "unbounded_above" if unknown else "identified_within_numerical_area_closure",
                         row["depth_mean_cell_upper_bound_status"])
    for preset, oracle in scenario_scores.items():
        published = {c["cell_id"]: c["score_" + preset] for c in payload["cells"] if c["rankable"]}
        actual = sorted(published, key=lambda name: (-published[name], name))
        expected = sorted(oracle, key=lambda name: (-oracle[name], name))
        checks.equal("stored rank order", preset, expected, actual)
    return {
        "ranked_cells": {preset: len(scores) for preset, scores in scenario_scores.items()},
        "leading_cells": {preset: max(scores, key=scores.get) for preset, scores in scenario_scores.items()},
        "flood_support_counts": {
            product["product_id"]: {state: flood_states[product["product_id"], state]
                                   for state in ("fully_supported", "partially_supported", "unsupported")}
            for product in payload["products"]
        },
    }


def parse_voltage(value):
    if not value:
        return None
    tokens = []
    for part in re.split(r"[;,/]", value.lower()):
        match = re.search(r"(\d+(?:\.\d+)?)\s*(kv|v)?", part)
        if match:
            tokens.append(float(match[1]) * (1000 if match[2] == "kv" else 1))
    return max(tokens, default=None)


def reconstruct_infrastructure(study, inputs, cells, pilot, checks, forward):
    import geopandas as gpd
    from shapely.geometry import LineString, Point
    from shapely.strtree import STRtree

    substations = gpd.read_file(pilot / "outputs/osm_substations.gpkg")
    roads = gpd.read_file(pilot / "outputs/osm_primary_roads.gpkg")
    raw_osm = json.loads(inputs["osm"].read_text())["elements"]
    raw_power = {}
    raw_roads = {}
    for item in raw_osm:
        tags = item.get("tags") or {}
        identifier = f"{item['type']}/{item['id']}"
        if tags.get("power") == "substation":
            location = item.get("center") or item
            if location.get("lon") is None or location.get("lat") is None:
                continue
            lon, lat = location["lon"], location["lat"]
            if not (-180 <= lon <= 180 and -90 <= lat <= 90):
                continue
            voltage = parse_voltage(tags.get("voltage"))
            qualified = (voltage is not None and voltage >= 132000) or tags.get("substation") == "transmission"
            raw_power[identifier] = (Point(*forward(lon, lat)), voltage, qualified)
        if item["type"] == "way" and tags.get("highway") in ("motorway", "trunk", "primary") and len(item.get("geometry", [])) >= 2:
            coordinates = [(node["lon"], node["lat"]) for node in item["geometry"]]
            if all(-180 <= lon <= 180 and -90 <= lat <= 90 for lon, lat in coordinates):
                xs, ys = forward(*zip(*coordinates))
                line = LineString(zip(xs, ys))
                if line.is_valid and line.length > 0:
                    raw_roads[identifier] = line
    independent_retained = {key for key, (point, _, _) in raw_power.items() if study.covers(point)}
    checks.equal("native substation qualification", "retained raw identities", sorted(independent_retained), sorted(substations.osm_id))
    for substation in substations.itertuples():
        point, voltage, qualified = raw_power[substation.osm_id]
        stored_voltage = substation.voltage_v if math.isfinite(substation.voltage_v) else None
        checks.equal("native substation qualification", substation.osm_id, voltage, stored_voltage)
        checks.equal("native substation qualification", substation.osm_id, qualified, bool(substation.high_voltage))
        checks.equal("native substation position m", substation.osm_id, 0, point.distance(substation.geometry), 1e-7)
    for road in roads.itertuples():
        checks.equal("native road source membership", road.osm_id, True, road.osm_id in raw_roads)
    use = [list(substations.loc[substations.high_voltage, "geometry"]), list(roads.geometry),
           [point for point, _, qualified in raw_power.values() if qualified], list(raw_roads.values())]
    indices = [STRtree(group) for group in use]
    max_reduction = [0.0, 0.0]
    meaningful_change = [0, 0]
    for cell in cells.itertuples():
        center = cell.geometry.centroid
        distances = [center.distance(group[index.nearest(center)]) / 1000 for index, group in zip(indices, use)]
        for label, expected, actual in zip(("power", "road"), distances, (cell.power_km, cell.road_km)):
            checks.equal("native proxy distance km", f"{cell.cell_id}/{label}", expected, actual, 1e-9)
        for which in range(2):
            reduction = distances[which] - distances[which + 2]
            max_reduction[which] = max(max_reduction[which], reduction)
            meaningful_change[which] += reduction > 1e-6
    return {
        "scope": "Compare clipped reference distances against the same broader cached OSM query on frozen centroids.",
        "clipped_qualifying_substations": len(use[0]),
        "unclipped_qualifying_substations": len(use[2]),
        "clipped_roads": len(use[1]),
        "unclipped_roads": len(use[3]),
        "cells_with_shorter_distance_over_1mm": dict(zip(("power", "road"), meaningful_change)),
        "maximum_distance_reduction_km": dict(zip(("power", "road"), max_reduction)),
    }


def reconstruct_population(path, cells, checks):
    import numpy as np
    import rasterio
    import shapely
    from shapely.strtree import STRtree

    with rasterio.open(path) as raster:
        source = raster.read(1)
        rows, cols = np.nonzero((raster.read_masks(1) > 0) & np.isfinite(source) & (source >= 0))
        xs, ys = raster.transform * (cols + .5, rows + .5)
        points = shapely.points(xs, ys)
        shapes = cells.to_crs(raster.crs).geometry
    pixel, polygon = STRtree(shapes).query(points, predicate="covered_by")
    ownership = {}
    for pix, poly in zip(pixel, polygon):
        ownership[pix] = max(ownership.get(pix, -1), poly)
    grouped = defaultdict(list)
    for pix, poly in ownership.items():
        grouped[poly].append(float(source[rows[pix], cols[pix]]))
    for idx, row in enumerate(cells.itertuples()):
        samples = grouped.get(idx, [])
        checks.equal("native WorldPop pixel centres", row.cell_id, len(samples), row.pop_valid_pixels)
        checks.equal("native WorldPop sum", row.cell_id, math.fsum(samples) if samples else None,
                     row.population_2020 if math.isfinite(row.population_2020) else None, 1e-8)


def inverse_cdf(samples):
    if not samples:
        return None
    # Exact area weights from reprojected, independently intersected pixel polygons.
    ordered = sorted((value, Fraction.from_float(area)) for value, area in samples)
    target = sum(area for _, area in ordered) * Fraction(9, 10)
    cumulative = Fraction(0)
    for value, area in ordered:
        cumulative += area
        if cumulative >= target:
            return value


def reconstruct_flood(payload, cells, pilot, checks, forward, inverse):
    from contextlib import ExitStack
    from functools import lru_cache
    import numpy as np
    import rasterio
    from rasterio.windows import Window
    from shapely.geometry import Polygon
    import shapely

    products = {product["product_id"]: product for product in payload["products"]}
    references = {}
    for name, product in products.items():
        file = pilot / product["audit_evidence"]["audited_path"]
        checks.equal("native source hashes", name, product["expected_sha256"], verified_hash(file))
        references[name] = file
    evidence_cells = {cell["cell_id"]: cell for cell in payload["cells"]}
    with ExitStack() as stack:
        sources = {name: stack.enter_context(rasterio.open(file)) for name, file in references.items()}
        sample = next(iter(sources.values()))
        signatures = {(raster.crs.to_epsg(), raster.transform, raster.width, raster.height) for raster in sources.values()}
        if len(signatures) != 1 or sample.crs.to_epsg() != 4326:
            raise ValueError("Native flood reconstruction expects the shared original EPSG:4326 pixel lattice.")
        for name, raster in sources.items():
            expected = products[name]["expected_raster"]
            checks.equal("native flood headers", name, [expected["width"], expected["height"], expected["nodata"]],
                         [raster.width, raster.height, raster.nodata])
        world_to_pixel = ~sample.transform

        def pixel_bounds(bounds):
            left, bottom, right, top = inverse.transform_bounds(*bounds, densify_pts=40)
            col, row = world_to_pixel * (left, top)
            end_col, end_row = world_to_pixel * (right, bottom)
            return (
                max(0, math.floor(col)), max(0, math.floor(row)),
                min(sample.width, math.ceil(end_col)), min(sample.height, math.ceil(end_row))
            )

        start_x, start_y, end_x, end_y = pixel_bounds(cells.total_bounds)
        window = Window(start_x, start_y, end_x - start_x, end_y - start_y)
        arrays = {name: (raster.read(1, window=window), raster.read_masks(1, window=window)) for name, raster in sources.items()}

        @lru_cache(maxsize=32768)
        def native_polygon(x, y):
            corners = np.array(((x, y), (x + 1, y), (x + 1, y + 1), (x, y + 1), (x, y)))
            ring = np.vstack([np.linspace(a, b, 8, endpoint=False) for a, b in zip(corners, corners[1:])])
            longitude, latitude = sample.transform * (ring[:, 0], ring[:, 1])
            return Polygon(zip(*forward(longitude, latitude)))

        for cell in cells.itertuples():
            x0, y0, x1, y1 = pixel_bounds(cell.geometry.bounds)
            coords = [(x, y) for y in range(y0, y1) for x in range(x0, x1)]
            intersections = shapely.area(shapely.intersection(cell.geometry, [native_polygon(x, y) for x, y in coords]))
            covered = [(y - start_y, x - start_x, float(area)) for (x, y), area in zip(coords, intersections) if area > 1e-8]
            total_area = cell.geometry.area
            area_tolerance = max(1e-4, total_area * 1e-10)
            for name, (values, mask) in arrays.items():
                label = f"{cell.cell_id}/{name}/"
                saved = evidence_cells[cell.cell_id]["exposure"][name]
                valid, positive, unknown, invalid, zero = [], [], [], [], []
                for y, x, area in covered:
                    value = float(values[y, x])
                    if mask[y, x] == 0:
                        unknown.append(area)
                    elif not math.isfinite(value) or value < 0:
                        invalid.append(area)
                    else:
                        valid.append((value, area))
                        if value > 0:
                            positive.append((value, area))
                        else:
                            zero.append(area)
                area_valid = math.fsum(area for _, area in valid)
                area_positive = math.fsum(area for _, area in positive)
                integral = math.fsum(value * area for value, area in valid)
                areas = {
                    "cell_area_m2": total_area, "source_footprint_area_m2": total_area,
                    "outside_footprint_area_m2": 0.0, "valid_area_m2": area_valid,
                    "positive_area_m2": area_positive, "zero_area_m2": math.fsum(zero),
                    "nodata_area_m2": math.fsum(unknown), "invalid_area_m2": math.fsum(invalid),
                    "unknown_area_m2": math.fsum(unknown + invalid),
                }
                for field, expected in areas.items():
                    checks.equal("native flood area m2", label + field, expected, saved[field], area_tolerance)
                maximum = max((value for value, _ in valid), default=None)
                maximum_area = math.fsum(area for value, area in valid if value == maximum) if valid else None
                stats = {
                    "depth_mean_valid_m": ratio(integral, area_valid),
                    "depth_mean_positive_m": ratio(integral, area_positive),
                    "depth_p90_valid_m": inverse_cdf(valid),
                    "depth_p90_positive_m": inverse_cdf(positive),
                    "depth_max_valid_m": maximum,
                    "positive_fraction_of_valid": ratio(area_positive, area_valid),
                    "depth_max_support_fraction_valid": ratio(maximum_area, area_valid),
                    "depth_mean_cell_lower_bound_m": integral / total_area,
                    "depth_mean_cell_upper_bound_m": None if unknown or invalid else integral / total_area,
                }
                for field, expected in stats.items():
                    checks.equal("native flood conditional statistics and bounds", label + field, expected, saved[field], 1e-9)
                checks.equal("native flood maximum support area", label, maximum_area, saved["depth_max_support_area_m2"], area_tolerance)


def verify_native(payload, pilot, checks):
    import geopandas as gpd
    from pyproj import Transformer
    import rasterio
    import shapely
    from shapely.geometry import box

    paths = {
        "boundary": pilot / payload["sources"]["boundaries"]["file"],
        "population": pilot / payload["sources"]["population"]["file"],
        "osm": pilot / payload["sources"]["power_and_roads"]["file"],
        "grid": pilot / "outputs/screening_cells.gpkg",
    }
    hashes = {
        "boundary": payload["sources"]["boundaries"]["file_sha256"],
        "population": payload["sources"]["population"]["file_sha256"],
        "osm": payload["sources"]["power_and_roads"]["file_sha256"],
        "grid": payload["grid"]["sha256"],
    }
    for name, path in paths.items():
        checks.equal("native source hashes", name, hashes[name], verified_hash(path))
    cells = gpd.read_file(paths["grid"])
    checks.equal("native grid CRS", "output EPSG", 3375, cells.crs.to_epsg())
    states = gpd.read_file(paths["boundary"])
    states = states[states["shapeName"].isin(("Johor", "Negeri Sembilan"))].copy()
    states.geometry = states.geometry.make_valid()
    states = states.dissolve(by="shapeName").to_crs(cells.crs)
    forward = Transformer.from_crs(4326, 3375, always_xy=True)
    inverse = Transformer.from_crs(3375, 4326, always_xy=True)
    x, y = forward.transform(102.25, 2.75)
    longitude, latitude = inverse.transform(x, y)
    checks.equal("native CRS roundtrip degrees", "longitude", 102.25, longitude, 1e-8)
    checks.equal("native CRS roundtrip degrees", "latitude", 2.75, latitude, 1e-8)

    min_x, min_y, max_x, max_y = states.total_bounds
    columns = range(math.floor(min_x / 5000), math.ceil(max_x / 5000))
    rows = range(math.floor(min_y / 5000), math.ceil(max_y / 5000))
    lattice = [box(5000 * x, 5000 * y, 5000 * (x + 1), 5000 * (y + 1)) for x in columns for y in rows]
    clips = {name: shapely.intersection(lattice, polygon) for name, polygon in states.geometry.items()}
    expected = [(name, geometry) for idx in range(len(lattice)) for name, values in clips.items()
                if (geometry := values[idx]).area >= 2_000_000]
    checks.equal("native grid size", "retained cells", len(expected), len(cells))
    public_by_cell = {cell["cell_id"]: cell for cell in payload["cells"]}
    for idx, (cell, (state, geom)) in enumerate(zip(cells.itertuples(), expected), 1):
        checks.equal("native grid ordering", cell.cell_id, f"JNS-{idx:05d}/{state}", f"{cell.cell_id}/{cell.state}")
        checks.equal("native grid area km2", cell.cell_id, round(geom.area / 1e6, 4), cell.area_km2, 1e-8)
        checks.equal("native grid symmetric difference m2", cell.cell_id, 0, geom.symmetric_difference(cell.geometry).area, 0.001)
        checks.equal("native grid eligibility", cell.cell_id, geom.area >= 12_500_000, bool(cell.full_cell))
        publicly_stored = public_by_cell[cell.cell_id]
        for field in ("power_km", "road_km", "score_baseline", "score_power_priority", "score_road_priority", "score_population_priority"):
            stored = getattr(cell, field)
            checks.equal("native baseline identity", f"{cell.cell_id}/{field}", stored if math.isfinite(stored) else None,
                         publicly_stored[field], 1e-9)
    reconstruct_population(paths["population"], cells, checks)
    boundary_effect = reconstruct_infrastructure(states.geometry.union_all(), paths, cells, pilot, checks, forward.transform)
    reconstruct_flood(payload, cells, pilot, checks, forward.transform, inverse)
    return {
        "status": "Executed raw-source and processed-reference comparisons",
        "boundary_effect": boundary_effect,
        "environment": {"geopandas": gpd.__version__, "rasterio": rasterio.__version__, "shapely": shapely.__version__},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--payload", type=Path, default=PAYLOAD)
    parser.add_argument("--pilot", type=Path, help="Optional original local pilot directory with authenticated native GIS inputs.")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    payload = json.loads(args.payload.read_bytes())
    checks = Checks()
    summary = verify_payload(payload, checks)
    native = verify_native(payload, args.pilot, checks) if args.pilot else {"status": "NOT RUN", "reason": "Local native pilot inputs were not supplied."}
    result = {
        "status": "FAIL" if checks.failures else "PASS",
        "purpose": "Numerical reconstruction, independent of production modules.",
        "payload_sha256": verified_hash(args.payload),
        "grid": payload["grid"],
        "phase2b_run_id": payload["phase2b"]["run_id"],
        "python_version": sys.version.split()[0],
        "summary": summary,
        "native": native,
        "checks": checks.results(),
        "total_checks": sum(checks.counts.values()),
        "total_failures": sum(checks.failure_counts.values()),
        "first_failures": checks.failures,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2, allow_nan=False) + "\n")
    print(f"{result['status']} · {result['total_checks']} numerical checks · {result['total_failures']} failures")
    return bool(checks.failures)


if __name__ == "__main__":
    raise SystemExit(main())
