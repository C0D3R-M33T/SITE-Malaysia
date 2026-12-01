#!/usr/bin/env python3
"""Package local engineering evidence and verify byte identities after writing."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
RELEASE = ROOT / "engineering_reconstruction_release"
ARCHIVE_MANIFEST = "archive_manifest.json"
REPORT_EXTENSIONS = {".md", ".json", ".log", ".png", ".csv", ".html", ".py", ".cjs", ".mjs"}
RELEASE_DIRECTORIES = {
    "architecture", "browser", "browser-framework", "examples", "manifests", "performance",
    "science", "scientific", "sensitivity", "tests",
}
REPRODUCTION_INPUTS = (
    "config/screening-sensitivity.v1.json",
    "tools/analyze_screening.py",
    "tools/verify_screening.py",
    "tools/build_transmission_context.py",
    "tests/browser.mjs",
    "tests/framework-browser.mjs",
    "tests/reconstruction-browser.mjs",
    "tests/helpers/chrome.mjs",
)


def digest(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def collect() -> dict[str, bytes]:
    support = {
        f"reproduction/{name}": (ROOT / name).read_bytes()
        for name in REPRODUCTION_INPUTS
    }
    reports = {}
    for source in sorted(RELEASE.rglob("*")):
        relative = source.relative_to(RELEASE)
        if source.is_symlink():
            raise ValueError("Review items must not use symlinks: " + relative.as_posix())
        if (not source.is_file() or any(part.startswith(".") for part in relative.parts) or
                relative.name == ARCHIVE_MANIFEST):
            continue
        if (source.suffix not in REPORT_EXTENSIONS or
                (len(relative.parts) > 1 and relative.parts[0] not in RELEASE_DIRECTORIES)):
            raise ValueError("Review item type requires separate approval: " + relative.as_posix())
        reports[relative.as_posix()] = source.read_bytes()
    return {**reports, **support}


def write_archive(output: Path) -> dict:
    files = collect()
    manifest = {
        "schema_version": "site.engineering.review-manifest.v1",
        "hash_algorithm": "SHA-256",
        "scope": "Local review documentation, fictional examples and technical evidence. Application payload and source archives excluded.",
        "files": [{"path": name, "sha256": digest(raw), "bytes": len(raw)} for name, raw in sorted(files.items())],
    }
    manifest_raw = (json.dumps(manifest, indent=2) + "\n").encode()
    (RELEASE / ARCHIVE_MANIFEST).write_bytes(manifest_raw)
    with zipfile.ZipFile(output, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for name, raw in sorted({**files, ARCHIVE_MANIFEST: manifest_raw}.items()):
            archive.writestr(RELEASE.name + "/" + name, raw)
    with zipfile.ZipFile(output) as archive:
        if archive.testzip() is not None or len(archive.namelist()) != len(files) + 1:
            raise ValueError("Review ZIP failed internal integrity checks")
        for entry in manifest["files"]:
            raw = archive.read(RELEASE.name + "/" + entry["path"])
            if digest(raw) != entry["sha256"] or len(raw) != entry["bytes"]:
                raise ValueError("Review entry did not verify: " + entry["path"])
    return {"archive": output.name, "manifest_entries": len(files), "bytes": output.stat().st_size,
            "sha256": digest(output.read_bytes()), "verified": True}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    print(json.dumps(write_archive(args.output), indent=2))
