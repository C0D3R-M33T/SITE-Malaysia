#!/usr/bin/env python3
"""Compare the frozen study, committed product and pre-development local product."""

import argparse
from collections import Counter
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import subprocess
import tarfile


def git(path, *arguments):
    return subprocess.check_output(["git", "-C", str(path), *arguments])


def committed_hashes(product):
    with tarfile.open(fileobj=BytesIO(git(product, "archive", "HEAD"))) as archive:
        return {member.name: sha256(archive.extractfile(member).read()).hexdigest()
                for member in archive if member.isfile()}


def repository_identity(repo):
    porcelain = git(repo, "status", "--porcelain=v1", "--untracked-files=all")
    return {"branch": git(repo, "branch", "--show-current").decode().strip(),
            "head": git(repo, "rev-parse", "HEAD").decode().strip(),
            "tag_names": git(repo, "tag", "--list").decode().splitlines(),
            "worktree_status_by_porcelain": dict(Counter(line[:2].decode() for line in porcelain.splitlines())),
            "worktree_porcelain_sha256": sha256(porcelain).hexdigest()}


def compare(frozen, candidate):
    match = sorted(path for path in frozen.keys() & candidate.keys() if frozen[path] == candidate[path])
    changed = sorted(path for path in frozen.keys() & candidate.keys() if frozen[path] != candidate[path])
    return {"match_count": len(match), "match_paths": match, "changed_count": len(changed), "changed_paths": changed,
            "frozen_only_paths": sorted(frozen.keys() - candidate.keys()), "candidate_only_paths": sorted(candidate.keys() - frozen.keys())}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("product", type=Path)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--rebuilt-committed-dist", type=Path)
    args = parser.parse_args()
    snapshot = args.archive / "research_evaluation_preparation/snapshot/SNAPSHOT_CONTENTS.json"
    manifest = json.loads(snapshot.read_text())
    frozen = {row["path"].removeprefix("SITE_Malaysia/"): row["sha256"] for row in manifest["files"]}
    working_selected = {path: sha256((args.product / path).read_bytes()).hexdigest()
                        for path in frozen if (args.product / path).is_file()}
    identity = {
        "freeze": {"archive_sha256": manifest["archive_sha256"], "file_count": len(frozen),
                   "manifest_sha256": sha256(snapshot.read_bytes()).hexdigest()},
        "product": repository_identity(args.product),
        "research_archive": repository_identity(args.archive),
        "freeze_to_current_committed": compare(frozen, committed_hashes(args.product)),
        "freeze_to_current_local_selected_paths": compare(frozen, working_selected),
    }
    if args.rebuilt_committed_dist:
        rebuilt = {"dist/" + item.relative_to(args.rebuilt_committed_dist).as_posix(): sha256(item.read_bytes()).hexdigest()
                   for item in args.rebuilt_committed_dist.rglob("*") if item.is_file()}
        frozen_dist = {path: value for path, value in frozen.items() if path.startswith("dist/")}
        identity["freeze_to_rebuilt_committed_dist"] = compare(frozen_dist, rebuilt)
        identity["rebuilt_committed_dist_manifest_sha256"] = rebuilt["dist/build-manifest.json"]
    print(json.dumps(identity, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
