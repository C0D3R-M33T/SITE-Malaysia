# Research baseline and impact

The original research artefact is the **Product Experience 2.0A** study freeze, identified by its 224-file manifest and archive SHA-256 `950e4d1883695fa46a10b4ce07cc8d860ef29c89b415596fa950bf7281bf37f7`. Its separate member manifest SHA-256 is `2b1bcf42ebdf3065efe8dbd3b7dacfebf6432b8c6b5e95bbc1daf7feb3d25242`. Running the existing read-only `verify_study_package.py` returned 300 passing checks, including all ZIP members. The freeze reports no resolvable product Git HEAD and 152 untracked entries at capture. Its recorded browser demonstrations and scientific oracles attach to the identified archive and their documented scopes.

| Identity | Observed state before engineering changes |
| --- | --- |
| Product publication repository | `main` at `bcabaff9a0799ecce61225f65b7d7e8bdc8c4c4b`, package `2.0.0-alpha.1`, Product Experience 2.0A. Two pre-existing untracked walkthrough/lock entries. No Git tags. |
| Research archive | `main` at `43713725d043db6779c37c5f538b9993d4c1a8bd`. Pre-existing Git index had 435 additions and three modifications. No Git tags. The original archive remains separate and read-only for this work. |
| Committed product detached build | Independent `git archive` build, manifest SHA-256 `8551f52f2c8335e7ec7cdf1ff71fb76f7da0df12bd2d1e9126fe317bbb0f2672`. |
| Engineering development identity | Local `engineering/evidence-aware-reconstruction` worktree based on the current committed product. Its build and working-tree identities appear in release acceptance and machine-readable software manifests. |
| Future framework evaluation | Requires a new freeze, reproducible protocol and human/contextual validation specific to the implemented workflow. |

## Comparisons against recorded history

The 16 November audit also predated a committed product and recorded an unfinished `2.0A.1` draft, an inactive synthetic decision sandbox and proposed spatial discovery. These archive files remain separate from the active product. The active committed product was first committed on 22 November, then gained the project-hosted facility link fix, publication-link change, bundled handbook, candidate discovery and fictional one-click workflow. It retains historic frozen runtime blocks. The `releases/2.0A.1` folder has its own historical status and supplies no engineering build inputs.

Of the 224 original frozen paths, 180 identical byte sequences existed in the pre-development local product, 42 same paths had different bytes, and two old content-hashed product JS/CSS files had been replaced. That comparison is restricted to the freeze's enumerated paths. Against current tracked Git HEAD alone, 118 paths had identical bytes, 19 differed, 87 freeze paths were outside the committed inventory (including generated `dist/` and QA records), and 48 committed paths were outside the freeze inventory. A fresh rebuild from the actual commit showed 38 unchanged dist files, three same-path changes (index, build manifest and user guide), two replaced hashed product assets, and 49 new dist paths. [Complete path-level comparisons](manifests/research-baseline-comparison.json).

## Thesis and reproducibility implications

- Treat the inherited regional MCDA and flood outputs as preserved historical calculations with demonstrated and unverified domains remaining explicit. The engineering release adds contextual power-line proximity, source-visible flood candidate filters and model sensitivity, with their own contracts and checks. The screening score, weights and inputs remain identified separately.
- The revised framework structure supports provisional constructs for action-specific evidence, critical constraints, readiness, traceability and reassessment. A technically demonstrated workflow supports claims about functionality under recorded test conditions. Professional usefulness, decision quality, regulatory fit and theoretical relationships require human evaluation under an approved protocol.
- If a thesis study starts from this new worktree, name its version and exact build, dataset and model identities as the object of evaluation. Record the changed workflow, comparative scope and research questions before participant work. Keep freeze screenshots, study manifests, original exports and historical findings tied to their own artefact.
- The archive has no new staged items from this work, and external publication was outside authorization. Identity comparison scripts read original paths and write their outputs only in the engineering release. [Baseline comparison script](science/compare_research_baselines.py), [DSR traceability](14_DESIGN_SCIENCE_TRACEABILITY_MATRIX.md), [release reproducibility](24_REPRODUCIBILITY_GUIDE.md).
