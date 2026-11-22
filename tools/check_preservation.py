#!/usr/bin/env python3
"""Compare the research archive against the captured pre-redesign inventory.

This optional archive check is separate from the independent product build.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, default=ROOT.parent / "DC_MAP_Pilot_Project")
    args = parser.parse_args()
    archive = args.archive.resolve()
    baseline = json.loads((ROOT / "qa/preservation/before.json").read_text())
    if not archive.is_dir():
        parser.error("Research archive is unavailable; this optional check needs --archive PATH")
    changed, missing = [], []
    for item in baseline["files"]:
        path = archive / item["path"]
        if not path.is_file():
            missing.append(item["path"])
            continue
        h = hashlib.sha256()
        with path.open("rb") as stream:
            for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                h.update(chunk)
        if path.stat().st_size != item["size"] or h.hexdigest() != item["sha256"]:
            changed.append(item["path"])
    status = subprocess.check_output(["git", "-C", str(archive), "status", "--porcelain"], text=True)
    head = subprocess.check_output(["git", "-C", str(archive), "rev-parse", "HEAD"], text=True).strip()
    result = {"schema_version": "site.product.preservation-result.v1", "checked_files": len(baseline["files"]),
              "changed": changed, "missing": missing, "git_head_unchanged": head == baseline["git_head"],
              "git_status_unchanged": status == baseline["git_status_porcelain"]}
    previous_entries = set(baseline["git_status_porcelain"].splitlines())
    current_entries = set(status.splitlines())
    result["git_status_baseline_preserved"] = previous_entries.issubset(current_entries)
    result["new_git_status_entries"] = sorted(current_entries - previous_entries)
    # A newly authored archive pointer is allowed; changes to old bytes/status are not.
    result["passed"] = not changed and not missing and result["git_head_unchanged"] and result["git_status_baseline_preserved"]
    (ROOT / "qa/preservation/after.json").write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
