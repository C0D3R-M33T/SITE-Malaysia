# Architecture decisions

## ADR 1 Preserve the static architecture

**Problem and evidence.** The existing pinned portable app has functioning forms and a baseline that can be reconstructed byte-for-byte. A migration would require new assurances for a scientifically established comparison.

**Alternatives and decision.** Retain the static application and isolate the new functions as presentation and domain modules. A backend would enable multi-user governance and a full application rewrite could help maintenance, with significantly greater scope and validation obligations.

**Implications and migration.** Preserve calculation and legacy-schema ownership. Add product-level adapters and an opt-in online map adjustment. The incremental release reuses old data and independent methods. Acceptance is a detached build, exact frozen data, and regression tests for old interactions.

## ADR 2 Use action-specific evidence rules

**Problem and evidence.** Proximity, regional model output and task progress cannot establish project-specific capacity, suitability or managerial approval.

**Alternatives and decision.** Keep the existing compensatory score as regional screening. Evaluate constraints and readiness per action and alternative, using explicit missingness, applicability, scope and qualification. A second numerical score would require justified aggregation and assumptions.

**Implications and migration.** Existing rows provide regional context and enquiries provide traceability. Only scoped and reviewed findings can resolve critical states. Acceptance covers partial and competing evidence, provisional rules, material changes and external decision boundaries.

## ADR 3 Add opt-in local recovery and keep portable export

**Problem and evidence.** A reload discarded the session. A server would add authentication, hosting, data protection and migration requirements.

**Alternatives and decision.** Use IndexedDB and a checked extension of the existing file contract. Keep project records in memory by default. Use revision compare-and-swap to avoid replacing another tab’s backup.

**Implications and migration.** Recovery imports as independent scenarios. Related records remap consistently and retain provenance. Users can export a portable copy and delete their local backup. Acceptance covers failure before mutation, restore, deletion, history links and conflicting writes.

## ADR 4 Pair flood and transmission evidence with existing screening

**Problem and evidence.** Historical flood support varies by source and neither line location nor voltage establishes deliverable energy.

**Alternatives and decision.** Add per-source flood screening and mapped transmission context. A flood-based eligibility rule or new compensatory weights would require independent empirical and policy justification.

**Implications and migration.** Flood filters alter the displayed shortlist. They leave ranking weights and stored cell values intact. Transmission uses a named OSM extract and segment-selection rule. Acceptance covers native flood reconstruction and independent line extraction and distance checks.
