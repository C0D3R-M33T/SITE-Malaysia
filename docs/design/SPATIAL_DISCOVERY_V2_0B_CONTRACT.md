# Spatial Discovery v2.0B

The first implementation in Explore filters the published grid by region and optional straight-line distance limits. It orders matching scored cells by the selected frozen preset, breaks ties by cell ID and shows the first five. The visible breakdown uses the original component values and weights. Unknown distance, unavailable score and out-of-coverage cases are reported distinctly.

The project brief supplies the preferred state and the requirements to verify. The ranking uses only qualifying-substation proximity, major-road proximity and modelled population density. The map reuses the original Leaflet instance and comparison controller. Explicit assignments use the existing A/B fields. Search settings belong to the current browser view.

## Proposed integration boundary

A future independently specified discovery capability would live within Explore. It must reuse the existing single Leaflet instance and the active project's existing A/B selection contract. A candidate list, if later justified, must have an explicit definition and provenance; it must not be inferred from colour, facility density or task completion. No candidate store or new schema is introduced by this document.

Any future filter must disclose whether it filters a frozen public observation, an experimental indicator, a modelled source product or an operator requirement. Unknown, outside-coverage and modelled-zero values must remain distinguishable. The system must explain the exact filtering condition without claiming that the filtered areas satisfy engineering requirements.

## Required design decisions before implementation

1. Define the user task and a practitioner-evaluable hypothesis.
2. Specify which existing data products may support it, at what scale and dates.
3. Specify how unknowns, partial support, conflicts and source-specific products behave.
4. Decide whether results are simply filtered areas or a new analytical output. Any new analytical model requires separate methodology, validation, versioning and preservation review.
5. Define explicit selection and workspace contracts without overloading A/B or rewriting existing assessment histories.
6. Provide an accessible interaction that works alongside current layers and keyboard controls.

## Preservation requirements

Existing project calculations, due-diligence tasks, assessments, finalised snapshots and report source-of-truth rules remain independently meaningful. New discovery context may inform a later analyst judgement only through an explicit traceable record. It cannot retrospectively change saved assessment evidence or silently insert a reason for an earlier disposition.

The future implementation must preserve source/licence limits, public/private publication boundaries and deliberate local export/import. A new account, persistent database, authentication service or project-data transfer would need its own scope and requirements.

## Evaluation requirements

Before release, test data identity, unknown handling, selection coherence, history preservation, responsive/keyboard interaction and network behaviour. Measure performance on the actual deployment bundle. Distinguish software correctness from engineering validity and practitioner task effectiveness. v2.0A QA is not evidence that an unimplemented v2.0B algorithm is correct.
