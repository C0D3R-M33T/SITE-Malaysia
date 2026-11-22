# Working on S.I.T.E. Malaysia

Use this directory for current product changes. The sibling research archive retains original sources and historic releases; it is not a second active product checkout.

## Source ownership

- Make presentation/navigation changes in `src/product/`.
- Keep current product documentation under `docs/`, using the design and engineering sections for decisions.
- Treat `src/legacy/`, `src/vendor/` and `data/public/` as pinned compatibility inputs. A deliberate future contract or scientific-data change needs an explicit migration and independently checked provenance.
- Do not add generated `dist/`, raw GIS downloads, the research workbook, private operator workspaces or another complete historical application.

## Change workflow

1. Create a focused branch from the publication repository's current main branch once the owner has made the initial commit.
2. Describe the user-visible problem and the intended change.
3. Make the smallest coherent change in the owning source area.
4. Run `npm run build`, the relevant tests, and `npm run check:publication`.
5. For interaction/layout changes, run the documented browser journey and inspect desktop/mobile screenshots. Record actual limits and failures.
6. Review the diff for generated artifacts, confidential records and accidental frozen-input changes.

The CI file runs portable build/contract/packaging checks. Browser and historical regression evidence have their own recorded scopes; do not describe a configured check as executed evidence.

## Reproducibility

The software build is deterministic and uses pinned local inputs. If the scientific payload changes intentionally in a future release, identify the source version and pipeline, retain prior provenance and update independent checks. A new checksum alone does not validate changed science.

Generated report/workspace IDs and timestamps arise during browser use. They are local records, not trusted signatures or authenticated audit events.

## Reviews and releases

Keep one current product source tree. Use Git history and explicit release tags for later versions rather than adding another full application directory. Public distribution remains limited to the deliberately built `dist/` tree and separately documented source materials.

No commit, release tag, remote repository or hosted deployment was created as part of this preparation.
