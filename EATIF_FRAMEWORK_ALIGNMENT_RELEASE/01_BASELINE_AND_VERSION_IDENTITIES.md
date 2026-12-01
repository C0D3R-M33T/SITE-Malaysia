# Baseline and version identities

| Artefact | Identity |
|---|---|
| Original dissertation study freeze | 224 members. SHA-256 `950e4d1883695fa46a10b4ce07cc8d860ef29c89b415596fa950bf7281bf37f7`. Verified by 300 study package checks. |
| Standalone repository parent | `bcabaff9a0799ecce61225f65b7d7e8bdc8c4c4b` on `main`. The working parent alone omits later uncommitted implementations. |
| Engineering baseline | `2.1.0-alpha.1` from `engineering/evidence-aware-reconstruction`. Build-manifest SHA-256 `47f87ea98f547e8ba38a5633069c25758d1601894c61e2c518ca3cdb664c9fd5`. |
| Exact pre-alignment source snapshot | 328 files including uncommitted Engineering records and tests. Archive SHA-256 `2638eb6df1313353b29fbab0fe70d7b9e20f00e2b188c956b139afe7a5bc26db`. The subsequently supplied authoritative DOCX is identified separately. |
| Authoritative EATIF source | v0.1, SHA-256 `4cc2b3f6681a03d3a55b25a7a76f9f46bb2171303d50587414b67d00e187d472`. |
| Alignment candidate | `2.1.1-alpha.1` on `research/eatif-alignment`. The development copy overlays the tracked and uncommitted source snapshot before introducing alignment changes. Candidate source and build have separate content hashes. |

Both earlier application folders and the dissertation archive remain available under their original identities. The DOCX was supplied in the Engineering folder after the pre-alignment source was captured. Its authorised local copy accompanies the complete candidate archive. The review ZIP instead carries the verified identity and implementation readings.

See the [pre-alignment source manifest](baseline-source-manifest.json), [candidate source manifest](candidate-source-manifest.json) and [release status](project_status.json).
