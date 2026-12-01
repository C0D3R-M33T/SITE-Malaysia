#!/usr/bin/env python3
"""Freeze EATIF 2.1.2 with versioned identities and the unchanged 2.1.1 receipts."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

from package_eatif_alignment import (
    RELEASE, ROOT, SPEC_SHA, archive, built_files, describe, digest, review, serialized, source,
)

VERSION = "2.1.2-alpha.1"
BASELINE = "2.1.1-alpha.1"
BASELINE_BUILD_SHA = "80de986c5dd3ffd8dc533f2c0a0928083ca35ddb6cdce8001d052feab7691b7f"
BASELINE_SOURCE_SHA = "a4bcffcd5c5fed01ee9873a7d6b69d95acf89669fe6b2f87c656005a9e88b37f"
BASELINE_ARCHIVES = {
    "review": "d035a4c901d655ac108e21018a5d5ef740acdba47021a428b7256adb0c126de2",
    "local_research_candidate": "806a56c9e576ed77a6b72aeaeab3291aa8fddc74a451a99228313e12ddc4c6a6",
}
SOURCE_FIXTURES = (
    "oracle/expected-freeze-correction.json",
    "oracle/legacy-a2-assessment-before-correction.json",
    "test-evidence/browser/fictional-eatif-workspace.json",
)
EXTRA_REVIEW_METHODS = (
    "tests/eatif-current-applicability.test.cjs",
    "tests/eatif-correction-browser.mjs",
    "tools/package_eatif_correction.py",
)


def artifact_name(stem: str) -> str:
    return f"{stem}-{VERSION}.json"


def source_to_freeze() -> dict[str, bytes]:
    files = source()
    for relative in SOURCE_FIXTURES:
        file = RELEASE / relative
        if file.is_symlink() or not file.is_file():
            raise ValueError("Expected exact corrective fixture: " + relative)
        files[file.relative_to(ROOT).as_posix()] = file.read_bytes()
    return files


def verify_baseline() -> dict:
    old_source = (RELEASE / "candidate-source-manifest.json").read_bytes()
    if digest(old_source) != BASELINE_SOURCE_SHA:
        raise ValueError("Preserved source manifest identity changed.")
    if digest((RELEASE / "build-manifest.json").read_bytes()) != BASELINE_BUILD_SHA:
        raise ValueError("Preserved build manifest identity changed.")
    for purpose, checksum in BASELINE_ARCHIVES.items():
        original = ROOT.parent / f"SITE_Malaysia_{BASELINE}_EATIF_{purpose}.zip"
        if not original.is_file() or digest(original.read_bytes()) != checksum:
            raise ValueError("Preserved archive identity changed: " + original.name)
    return json.loads(old_source)


def identity_files(files: dict[str, bytes], build: dict[str, bytes], baseline: dict) -> dict[str, bytes]:
    before = {entry["path"]: entry["sha256"] for entry in baseline["files"]}
    entries = [describe(name, raw) for name, raw in sorted(files.items())]
    after = {entry["path"]: entry["sha256"] for entry in entries}
    changes = []
    for name in sorted(before.keys() | after.keys()):
        if before.get(name) != after.get(name):
            changes.append({"path": name, "before": before.get(name), "after": after.get(name)})
    build_raw = build["build/build-manifest.json"]
    manifest = json.loads(build_raw)
    if manifest["product_version"] != VERSION or json.loads(files["package.json"])["version"] != VERSION:
        raise ValueError("Corrective build and package must use " + VERSION)
    runtime = manifest["runtime_identity"]
    source_manifest = {
        "schema_version": "site.eatif.source-manifest.v1",
        "version": VERSION,
        "parent_commit": baseline["parent_commit"],
        "branch": baseline["branch"],
        "working_tree": "local uncommitted candidate",
        "scope": "Full corrective source and test fixtures. The 2.1.1 source and build are separately preserved.",
        "baseline_source_manifest_sha256": BASELINE_SOURCE_SHA,
        "baseline_build_manifest_sha256": BASELINE_BUILD_SHA,
        "baseline_archives_sha256": BASELINE_ARCHIVES,
        "files": entries,
        "changes_since_2_1_1_alpha_1": changes,
    }
    def scientific_path(name: str) -> bool:
        return name.startswith(("data/public/", "public/evidence/")) or name in {
            "data/source-catalogue.json", "config/screening-sensitivity.v1.json",
            "data/transmission-context.manifest.json",
        }

    dataset_entries = [item for item in entries if scientific_path(item["path"])]
    baseline_datasets = {name: sha for name, sha in before.items() if scientific_path(name)}
    correcting_datasets = {item["path"]: item["sha256"] for item in dataset_entries}
    if baseline_datasets != correcting_datasets:
        differences = sorted(name for name in baseline_datasets.keys() | correcting_datasets.keys()
                             if baseline_datasets.get(name) != correcting_datasets.get(name))
        raise ValueError("Scientific dataset or configuration changed: " + ", ".join(differences))
    datasets = {
        "schema_version": "site.eatif.freeze-dataset-manifest.v1",
        "version": VERSION,
        "baseline_source_manifest_sha256": BASELINE_SOURCE_SHA,
        "runtime_identity": runtime,
        "files": dataset_entries,
    }
    policy_version = subprocess.check_output(
        ["node", "-p", "require('./src/product/eatif-policy.js').version"], cwd=ROOT, text=True
    ).strip()
    policy_entries = [
        item for item in entries if item["path"].startswith(("src/product/eatif-policy", "config/eatif-"))
        or item["path"] == "src/product/eatif-domain.js"
    ]
    baseline_policy_sha = before["src/product/eatif-policy.js"]
    if after.get("src/product/eatif-policy-v1.js") != baseline_policy_sha:
        raise ValueError("Historical replay must preserve the exact 2.1.1 policy implementation.")
    policy = {
        "schema_version": "site.eatif.freeze-policy-manifest.v1",
        "version": VERSION,
        "policy_id": policy_version,
        "baseline_policy_sha256": baseline_policy_sha,
        "specification_sha256": SPEC_SHA,
        "files": policy_entries,
    }
    instrument_entries = []
    participant = RELEASE / "evaluation/participant-materials-manifest.json"
    for item in json.loads(participant.read_bytes())["files"]:
        p = RELEASE / item["path"]
        if describe(item["path"], p.read_bytes()) != item:
            raise ValueError("Preserved participant instrument identity changed: " + item["path"])
    for directory in ("evaluation", "worksheet"):
        for path in sorted((RELEASE / directory).rglob("*")):
            if path.is_file() and path.suffix in {".html", ".json", ".md", ".csv"} and not path.name.startswith("."):
                if path.is_symlink():
                    raise ValueError("Instrument support must be a regular file: " + path.name)
                instrument_entries.append(describe(path.relative_to(RELEASE).as_posix(), path.read_bytes()))
    instrument = {
        "schema_version": "site.eatif.freeze-instrument-manifest.v1",
        "version": VERSION,
        "specification_sha256": SPEC_SHA,
        "scope": "Draft evaluation materials and worksheet evidence. Participant and researcher materials stay separate.",
        "files": instrument_entries,
    }
    return {
        artifact_name("candidate-source-manifest"): serialized(source_manifest),
        artifact_name("build-manifest"): build_raw,
        artifact_name("dataset-manifest"): serialized(datasets),
        artifact_name("policy-manifest"): serialized(policy),
        artifact_name("instrument-manifest"): serialized(instrument),
    }



def reproduce_build(files: dict[str, bytes], build: dict[str, bytes]) -> dict:
    with tempfile.TemporaryDirectory(prefix="site-eatif-detached-") as tmp:
        root = Path(tmp)
        for name, raw in files.items():
            path = root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
        subprocess.run([sys.executable, "-B", "tools/build.py"], cwd=root, capture_output=True, check=True)
        for name, raw in build.items():
            if (root / "dist" / name.removeprefix("build/")).read_bytes() != raw:
                raise ValueError("Detached build difference: " + name)
    return {
        "schema_version": "site.eatif.detached-build-verification.v1",
        "version": VERSION,
        "command": "python3 -B tools/build.py",
        "source_files": len(files),
        "runtime_artifacts": len(build) - 1,
        "build_manifest_sha256": digest(build["build/build-manifest.json"]),
        "byte_identical": True,
    }

def corrected_review(files: dict[str, bytes]) -> dict[str, bytes]:
    expected_receipts = {
        artifact_name("archive-receipts"),
        artifact_name("local-archive-manifest"),
        artifact_name("review-archive-manifest"),
    }
    curated = {name: raw for name, raw in review().items() if Path(name).name not in expected_receipts}
    for name in EXTRA_REVIEW_METHODS:
        curated["methods/" + name] = files[name]
    for name, raw in files.items():
        if name.startswith("src/product/eatif-policy"):
            curated["methods/" + name] = raw
    return curated


def verify_release_zip(path: Path, local: bool) -> dict:
    with zipfile.ZipFile(path) as zipped:
        entries = json.loads(zipped.read("archive-manifest.json"))["files"]
        payload_names = {entry["path"] for entry in entries}
        if len(zipped.namelist()) != len(payload_names) + 1:
            raise ValueError("Archive member count or identities failed.")
        if zipped.testzip() is not None:
            raise ValueError("Archive CRC validation failed.")
        for record in entries:
            if describe(record["path"], zipped.read(record["path"])) != record:
                raise ValueError("Archive member changed: " + record["path"])
        if local:
            source_manifest = json.loads(zipped.read(f"{RELEASE.name}/{artifact_name('candidate-source-manifest')}"))
            for item in source_manifest["files"]:
                if describe(item["path"], zipped.read("source/" + item["path"])) != item:
                    raise ValueError("Source manifest linkage failed: " + item["path"])
            build_raw = zipped.read("build/build-manifest.json")
            if build_raw != zipped.read(f"{RELEASE.name}/{artifact_name('build-manifest')}"):
                raise ValueError("Build manifest linkage failed.")
            build_manifest = json.loads(build_raw)
            for item in build_manifest["artifacts"]:
                if describe(item["path"], zipped.read("build/" + item["path"])) != item:
                    raise ValueError("Runtime manifest linkage failed: " + item["path"])
        elif any(name.startswith(("source/", "build/", "specification/")) for name in payload_names):
            raise ValueError("Portable review includes local-only application material.")
    return {"entries": len(entries), "sha256": digest(path.read_bytes())}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("specification", type=Path)
    parser.add_argument("--write-identities", action="store_true")
    parser.add_argument("--review", type=Path)
    parser.add_argument("--local", type=Path)
    args = parser.parse_args()
    spec = args.specification.read_bytes()
    if digest(spec) != SPEC_SHA:
        raise ValueError("EATIF specification mismatch.")
    baseline = verify_baseline()
    files = source_to_freeze()
    build = built_files()
    manifests = identity_files(files, build, baseline)
    if args.write_identities:
        proof = reproduce_build(files, build)
        for name, raw in manifests.items():
            (RELEASE / name).write_bytes(raw)
        (RELEASE / artifact_name("detached-build-verification")).write_bytes(serialized(proof))
        print(json.dumps({
            "source_files": len(files),
            "manifest_sha256": {name: digest(raw) for name, raw in manifests.items()},
            "detached_build": proof,
        }, indent=2))
        return
    if args.review is None or args.local is None:
        parser.error("Specify fresh --review and --local archive destinations.")
    review_path = args.review.resolve()
    local_path = args.local.resolve()
    if review_path == local_path or review_path.exists() or local_path.exists():
        parser.error("Archive destinations must be distinct and must not already exist.")
    for name, raw in manifests.items():
        if (RELEASE / name).read_bytes() != raw:
            raise ValueError("Candidate content changed after identity capture: " + name)
    curated = corrected_review(files)
    complete = {**curated, **{"source/" + name: raw for name, raw in files.items()},
                **build, "specification/" + args.specification.name: spec}
    results = {
        "portable_review": archive(review_path, artifact_name("review-archive-manifest"), curated),
        "local_research_candidate": archive(local_path, artifact_name("local-archive-manifest"), complete),
    }
    for key, target, local in (("portable_review", review_path, False), ("local_research_candidate", local_path, True)):
        results[key]["independently_verified"] = verify_release_zip(target, local)
    (RELEASE / artifact_name("archive-receipts")).write_bytes(serialized(results))
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
