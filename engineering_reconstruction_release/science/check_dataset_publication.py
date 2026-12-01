#!/usr/bin/env python3
"""Check the local distribution and the two exported fictional examples."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re


PUBLIC_IDENTITIES = {
    "site-evidence-data": "4134c5455043ddc108c057bccbb9243c7223ed75c85f8a577b30d01e4325f2f1",
    "facility-registry-data": "179206f79cf2dfff7be86e5fc0924c80f26ab78b827d47394c4874e3a7a9f365",
}
TRANSMISSION_IDENTITY = "3a086d47d74cbdc09e7061b32bfae9f91f26e7ac53062513e16cbce9c5c6bc4f"
BLOCKED_SUFFIXES = {".xlsx", ".xls", ".tif", ".tiff", ".gpkg", ".shp", ".shx", ".dbf", ".pbf", ".zip"}
BLOCKED_PARTS = {"Datasets", "data_cache", "private", ".facility_registry_v1_1_internal"}
BLOCKED_MARKERS = (b"SITE_Malaysia_Facility_Registry_v1_0.xlsx", b".facility_registry_v1_1_internal/")


def embedded_data(html, id_):
    pattern = rb"<script(?=[^>]*\bid=[\"']" + re.escape(id_.encode()) + rb"[\"'])[^>]*>(.*?)</script>"
    match = re.search(pattern, html, re.S)
    return match[1] if match else b""


def verify(root, dist, examples):
    html = (dist / "index.html").read_bytes()
    manifest_bytes = (dist / "build-manifest.json").read_bytes()
    manifest = json.loads(manifest_bytes)
    inputs = {row["path"]: row for row in manifest["inputs"]}
    artifacts = {row["path"]: row for row in manifest["artifacts"]}
    checks = {}
    for id_, expected in PUBLIC_IDENTITIES.items():
        relative = f"data/public/{id_}.json"
        source = (root / relative).read_bytes()
        checks[f"{id_}_matches_preserved_bytes"] = (
            sha256(source).hexdigest() == expected == inputs[relative]["sha256"] and source == embedded_data(html, id_)
        )

    relative = "evidence/transmission-lines-v1.geojson"
    raw = (dist / relative).read_bytes()
    transmission = json.loads(raw)
    checks["context_derivative_matches_manifest_and_embedded_data"] = (
        sha256(raw).hexdigest() == TRANSMISSION_IDENTITY == artifacts[relative]["sha256"] == inputs["public/" + relative]["sha256"]
        and transmission == json.loads(embedded_data(html, "transmission-context-data"))
    )
    checks["explicit_odbl_and_credit_present"] = (
        transmission["metadata"]["licence"] == "Open Database License 1.0"
        and transmission["metadata"]["attribution"] == "© OpenStreetMap contributors"
    )
    paths = [item.relative_to(dist) for item in dist.rglob("*") if item.is_file()]
    checks["distribution_omits_raw_or_internal_data"] = not any(
        item.suffix.lower() in BLOCKED_SUFFIXES or BLOCKED_PARTS.intersection(item.parts) for item in paths
    )
    checks["distribution_omits_private_source_workbook_and_internal_paths_from_html"] = not any(
        marker in html for marker in BLOCKED_MARKERS
    )

    workspace = json.loads((examples / "fictional-evidence-aware-workspace.json").read_bytes())
    history = json.loads(workspace["assessment_workspace_json"])
    checks["browser_workspace_contains_fictional_projects"] = bool(history["projects"]) and all(
        entry["project"]["fictional"] is True for entry in history["projects"]
    )
    report = (examples / "fictional-current-investigation-brief.html").read_bytes()
    checks["browser_report_fictional_and_has_no_external_resource_loader"] = (
        b"Fictional example" in report and b"default-src 'none'" in report
        and not re.search(rb"<(?:script|img|iframe|object|link)\b", report, re.I)
    )
    return {"passed": all(checks.values()), "checks": checks, "dist_file_count": len(paths),
            "build_manifest_sha256": sha256(manifest_bytes).hexdigest(),
            "scope": "Named public and fictional artifacts, prohibited path and payload markers, and packaging provenance. Publication rights and hosted operation are separately evaluated."}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("product", type=Path)
    parser.add_argument("dist", type=Path)
    parser.add_argument("examples", type=Path)
    args = parser.parse_args()
    result = verify(args.product, args.dist, args.examples)
    print(json.dumps(result, indent=2))
    raise SystemExit(0 if result["passed"] else 1)
