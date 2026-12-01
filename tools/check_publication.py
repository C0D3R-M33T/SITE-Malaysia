#!/usr/bin/env python3
"""Check that the source and deployment bundle exclude research/private bulk."""
from __future__ import annotations

import json
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
EXCLUDE = {".git", "node_modules", ".venv", "__pycache__", ".vercel", ".netlify"}
FORBIDDEN_DIRS = {"Datasets", "data_cache", "backups", ".facility_registry_v1_1_internal", "private", "workspaces"}
FORBIDDEN_SUFFIXES = {".xlsx", ".xls", ".tif", ".tiff", ".gpkg", ".shp", ".shx", ".dbf", ".pbf", ".zip"}


def check() -> dict:
    errors = []
    files = []
    for directory, dirs, names in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if d not in EXCLUDE)
        for name in dirs:
            relative = (Path(directory) / name).relative_to(ROOT).as_posix()
            if name in FORBIDDEN_DIRS:
                errors.append("Excluded research/private directory: " + relative)
        for name in sorted(names):
            path = Path(directory) / name
            relative = path.relative_to(ROOT).as_posix()
            if path.is_symlink():
                errors.append("Symlink is not a self-contained publication input: " + relative)
                continue
            size = path.stat().st_size
            if path.suffix.lower() in FORBIDDEN_SUFFIXES:
                errors.append("Excluded research/archive file: " + relative)
            if size > 50 * 1024**2:
                errors.append("File exceeds publication's 50 MiB ceiling: " + relative)
            if name == ".env" or name.startswith(".env.") and name != ".env.example":
                errors.append("Local environment file: " + relative)
            if name != ".DS_Store":
                files.append({"path": relative, "bytes": size})
    built = ROOT / "dist"
    required = ["index.html", "build-manifest.json", "examples/fictional_assessment_workspace.json",
                "examples/fictional_due_diligence_workspace.json", "facility_registry_v1_1/facility_directory.csv",
                "facility_registry_v1_1/registry_statistics.json", "docs/USER_GUIDE.md", "docs/QA_REPORT.md",
                "docs/DATA_AND_REPRODUCIBILITY.md", "handbook/index.html",
                "handbook/walkthrough/index.html", "data-and-methods/index.html",
                "examples/fictional-rcea-cases.json", "docs/SOURCE_CATALOGUE.json",
                "docs/EATIF_RELEASE_STATUS.json", "docs/EATIF_VALIDATION_SUMMARY.md",
                "docs/SCIENTIFIC_REPLAY.json"]
    for relative in required:
        if not (built / relative).is_file():
            errors.append("Missing deployed asset: " + relative)
    if (built / "index.html").is_file():
        page = (built / "index.html").read_text()
        for denied in (".facility_registry_v1_1_internal/", "SITE_Malaysia_Facility_Registry_v1_0.xlsx"):
            if denied in page:
                errors.append("Restricted path present in public HTML: " + denied)
        if "script-src 'self'" not in page or "form-action 'none'" not in page:
            errors.append("Public CSP is missing local asset support or the form-submission boundary")
    result = {"schema_version": "site.publication-check.v1", "passed": not errors,
              "files_checked": len(files), "largest_file_bytes": max((f["bytes"] for f in files), default=0),
              "errors": errors, "limits": {"individual_file_bytes": 50 * 1024**2},
              "scope": "Bounded packaging checks, not a general secret scanner or security certification."}
    return result


if __name__ == "__main__":
    result = check()
    print(json.dumps(result, indent=2))
    sys.exit(0 if result["passed"] else 1)
