#!/usr/bin/env python3
"""Verify canonical examples with the published schemas and no network lookups."""
import argparse
import copy
import hashlib
import json
from pathlib import Path

from jsonschema import Draft202012Validator
from referencing import Registry, Resource


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    release = args.release
    schema_dir = release / "schema"
    names = {
        "graph": "rcea-project.schema.json",
        "workspace": "eatif-workspace.schema.json",
        "legacy": "legacy-assessment-workspace.schema.json",
    }
    schemas = {}
    validators = {}
    registry = Registry()
    schema_hashes = {}
    for key, name in names.items():
        raw = (schema_dir / name).read_bytes()
        schema = json.loads(raw)
        Draft202012Validator.check_schema(schema)
        registry = registry.with_resource(schema["$id"], Resource.from_contents(schema))
        schemas[key] = schema
        schema_hashes[name] = hashlib.sha256(raw).hexdigest()
    for key, schema in schemas.items():
        validators[key] = Draft202012Validator(schema, registry=registry,
                                              format_checker=Draft202012Validator.FORMAT_CHECKER)

    cases = []
    examples = {}
    for key, relative in (
        ("graph", "oracle/fictional-rcea-cases.json"),
        ("graph", "oracle/fictional-case-c-revision.json"),
        ("workspace", "test-evidence/browser/fictional-eatif-workspace.json"),
    ):
        raw = (release / relative).read_bytes()
        doc = json.loads(raw)
        issues = [list(error.absolute_path) + [error.message] for error in validators[key].iter_errors(doc)]
        if key == "workspace":
            embedded = json.loads(doc["assessment_workspace_json"])
            issues.extend([["assessment_workspace_json", *error.absolute_path, error.message]
                           for error in validators["legacy"].iter_errors(embedded)])
        cases.append({"sample": relative, "schema": key, "passed": not issues,
                      "sha256": hashlib.sha256(raw).hexdigest(), "issues": issues})
        examples["historical" if "revision" in relative else key] = doc

    missing_scope = copy.deepcopy(examples["graph"])
    del missing_scope["obligations"][0]["requiredTemporalScope"]
    forged_decision = copy.deepcopy(examples["historical"])
    forged_decision["assessments"][0]["snapshot"]["result"]["authorisedDecision"] = {"approved": True}
    empty_envelope = copy.deepcopy(examples["workspace"])
    empty_envelope["rcea_projects"] = []
    for name, schema, sample in (
        ("Missing obligation time scope rejected", "graph", missing_scope),
        ("An authorised decision cannot be embedded in a computed result", "graph", forged_decision),
        ("Empty RCEA workspace envelope rejected", "workspace", empty_envelope),
    ):
        cases.append({"sample": name, "schema": schema,
                      "passed": not validators[schema].is_valid(sample)})

    report = {"standard": "JSON Schema draft 2020-12", "scope": "Canonical shape and embedded legacy content",
              "schema_sha256": schema_hashes, "checks": cases, "passed": all(case["passed"] for case in cases)}
    print(json.dumps(report, indent=2))
    if not report["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
