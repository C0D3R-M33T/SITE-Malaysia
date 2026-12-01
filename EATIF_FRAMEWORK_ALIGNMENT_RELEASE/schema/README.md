# RCEA data contracts

| Schema | Scope |
| --- | --- |
| `rcea-project.schema.json` | Versioned RCEA project graph, current records, prospective historical snapshots and policy result structure. |
| `eatif-workspace.schema.json` | Current workspace envelope. It retains legacy assessment JSON and legacy framework settings alongside original RCEA graphs. |
| `legacy-assessment-workspace.schema.json` | Preserved legacy assessment schema bytes. The copied schema describes the canonical format of the JSON string embedded in the envelope. |

The files use JSON Schema draft 2020-12 with stable local identifiers. A validator should register all three documents by their `$id` values. No network resolution is required. The workspace defines the embedded assessment payload using `contentSchema`. The verification script separately decodes and checks it because standard schema implementations need not validate string content automatically.

The schemas describe the canonical JSON shape and require fields, enums and bounded items where applicable. Runtime validation remains authoritative for binding each record and graph to its owning project, checking exact revision references and predecessor chains, finding duplicate logical IDs, assessing scope and evidence compatibility, preserving snapshot equality and reproducing policy outcomes. The importer applies byte-size and nesting limits to the record tree. Workspace restoration checks the inner project list for unique ownership and uses the preserved migration path for supported older formats.

Validation uses `python3 -B EATIF_FRAMEWORK_ALIGNMENT_RELEASE/schema/verify_examples.py` with the local `jsonschema` and `referencing` packages. The receipt identifies each sample and schema by hash. The three canonical examples also passed the runtime domain and transport validators. The structural negative checks reject a missing obligation time scope, an empty RCEA workspace envelope and a computed result with an embedded authorised decision.
