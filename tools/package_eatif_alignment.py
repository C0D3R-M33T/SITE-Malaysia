#!/usr/bin/env python3
"""Identify and archive the authorised local EATIF candidate and sanitised review."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
RELEASE = ROOT / "EATIF_FRAMEWORK_ALIGNMENT_RELEASE"
RECEIPTS = {"archive-receipts.json", "review-archive-manifest.json", "local-archive-manifest.json"}
REVIEW_EXTENSIONS = {".md", ".json", ".html", ".png", ".csv", ".log", ".cjs", ".mjs", ".py"}
REVIEW_METHODS = (
    "config/eatif-illustrative-profiles.v1.json", "config/screening-sensitivity.v1.json",
    "src/product/eatif-domain.js", "src/product/eatif-policy.js", "src/product/eatif-report.js",
    "tests/eatif-fictional-fixture.cjs", "tests/eatif-reference-oracle.cjs",
    "tests/eatif-workspace.test.cjs", "tests/eatif-browser.mjs", "tests/worksheet-browser.mjs",
    "tests/helpers/chrome.mjs", "tools/verify_screening.py", "tools/analyze_screening.py",
    "engineering_reconstruction_release/science/verify_transmission_context.py",
)
SPEC_SHA = "4cc2b3f6681a03d3a55b25a7a76f9f46bb2171303d50587414b67d00e187d472"
SOURCE_SUPPORT = ("oracle/fictional-rcea-cases.json", "oracle/expected-oracle-results.json",
                  "worksheet/rcea-worksheet.html", "worksheet/blank-rcea-worksheet.json",
                  "worksheet/worksheet.schema.json")


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def describe(name, data):
    return {"path": name, "bytes": len(data), "sha256": digest(data)}


def serialized(obj):
    return (json.dumps(obj, indent=2, ensure_ascii=False) + "\n").encode()


def source():
    names = subprocess.check_output(["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"], cwd=ROOT).decode()
    paths = set(name for name in names.strip("\0").split("\0") if not name.startswith(RELEASE.name + "/"))
    paths.update(RELEASE.name + "/" + name for name in SOURCE_SUPPORT)
    data = {}
    for name in sorted(paths):
        path = ROOT / name
        if path.is_symlink() or not path.is_file():
            raise ValueError("Candidate source must be a regular file: " + name)
        data[name] = path.read_bytes()
    return data


def source_manifest(files):
    existing = json.loads((RELEASE / "baseline-source-manifest.json").read_text())
    before = {entry["path"]: entry["sha256"] for entry in existing["files"]}
    entries = [describe(name, data) for name, data in sorted(files.items())]
    after = {item["path"]: item["sha256"] for item in entries}
    changes = []
    for name in sorted(before.keys() | after.keys()):
        if before.get(name) != after.get(name):
            changes.append({"path": name, "before": before.get(name), "after": after.get(name)})
    return {"schema_version": "site.eatif.source-manifest.v1",
            "parent_commit": existing["source_commit"], "version": "2.1.1-alpha.1",
            "branch": "research/eatif-alignment", "working_tree": "local uncommitted candidate",
            "scope": "Full application candidate with required verification fixtures. Supporting release evidence has separate identities.",
            "pre_alignment_archive_sha256": existing["archive_sha256"],
            "files": entries, "changes_since_pre_alignment": changes}


def review():
    files = {}
    for path in sorted(RELEASE.rglob("*")):
        relative = path.relative_to(RELEASE)
        if not path.is_file() or path.name in RECEIPTS or any(part.startswith(".") for part in relative.parts):
            continue
        if path.is_symlink() or path.suffix not in REVIEW_EXTENSIONS:
            raise ValueError("Unexpected portable review entry: " + relative.as_posix())
        files[RELEASE.name + "/" + relative.as_posix()] = path.read_bytes()
    for name in REVIEW_METHODS:
        files["methods/" + name] = (ROOT / name).read_bytes()
    return files


def built_files():
    manifest = ROOT / "dist/build-manifest.json"
    artifacts = json.loads(manifest.read_text())["artifacts"]
    result = {"build/build-manifest.json": manifest.read_bytes()}
    for item in artifacts:
        raw = (ROOT / "dist" / item["path"]).read_bytes()
        if len(raw) != item["bytes"] or digest(raw) != item["sha256"]:
            raise ValueError("Build identity mismatch: " + item["path"])
        result["build/" + item["path"]] = raw
    return result


def archive(output, manifest_name, content):
    if output.exists():
        raise FileExistsError(output)
    meta = {"schema_version": "site.eatif.archive-manifest.v1",
            "files": [describe(name, raw) for name, raw in sorted(content.items())]}
    manifest_raw = serialized(meta)
    with tempfile.NamedTemporaryFile(dir=output.parent, suffix=".zip", delete=False) as temporary:
        location = Path(temporary.name)
    try:
        with zipfile.ZipFile(location, "w", zipfile.ZIP_DEFLATED, compresslevel=5) as zipped:
            for name, raw in sorted({**content, "archive-manifest.json": manifest_raw}.items()):
                zipped.writestr(name, raw)
        with zipfile.ZipFile(location) as zipped:
            if zipped.testzip() or len(zipped.namelist()) != len(content) + 1:
                raise ValueError("Archive CRC/count verification failed.")
            for item in meta["files"]:
                if describe(item["path"], zipped.read(item["path"])) != item:
                    raise ValueError("Archive data hash mismatch: " + item["path"])
        location.rename(output)
    finally:
        if location.exists():
            location.unlink()
    (RELEASE / manifest_name).write_bytes(manifest_raw)
    return {"filename": output.name, "entries": len(content), "bytes": output.stat().st_size,
            "sha256": digest(output.read_bytes()), "verified": True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("specification", type=Path)
    parser.add_argument("--write-identities", action="store_true")
    parser.add_argument("--review", type=Path)
    parser.add_argument("--local", type=Path)
    args = parser.parse_args()
    spec = args.specification.read_bytes()
    if digest(spec) != SPEC_SHA:
        raise ValueError("EATIF specification mismatch.")
    files = source()
    identity = serialized(source_manifest(files))
    target = RELEASE / "candidate-source-manifest.json"
    if args.write_identities:
        target.write_bytes(identity)
        (RELEASE / "build-manifest.json").write_bytes((ROOT / "dist/build-manifest.json").read_bytes())
        print(json.dumps({"source_files":len(files), "source_manifest_sha256":digest(identity)}))
        return
    if args.review is None or args.local is None:
        parser.error("Supply both --review and --local archive destinations.")
    if identity != target.read_bytes():
        raise ValueError("Source changed after candidate identification.")
    curated = review()
    local = {**curated, **{"source/" + name: raw for name, raw in files.items()}, **built_files(),
             "specification/" + args.specification.name: spec}
    results = {
        "portable_review": archive(args.review.absolute(),"review-archive-manifest.json",curated),
        "local_research_candidate": archive(args.local.absolute(),"local-archive-manifest.json",local),
    }
    (RELEASE / "archive-receipts.json").write_bytes(serialized(results))
    print(json.dumps(results,indent=2))


if __name__ == "__main__":
    main()
