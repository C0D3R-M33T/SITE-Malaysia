# S.I.T.E. Malaysia

This worktree previews the **2.1.2-alpha.1** EATIF research candidate with documentation revision **2.1.2-alpha.1-docs.1**. Start with the [Beginner Handbook](public/handbook/index.html), follow the [65-screen walkthrough](public/handbook/walkthrough/index.html#01-welcome), or consult [Data & Methods](public/data-and-methods/index.html). See [EATIF framework alignment](#eatif-framework-alignment) for the current research status.

## Product Experience 2.0A baseline

**Product Experience 2.0A** is a browser-based workspace for preliminary data-centre infrastructure investigation in Johor and Negeri Sembilan. Analysts define requirements, inspect existing geographical evidence, compare two screening areas, organise enquiries, record an assessment and communicate its saved reasoning.

This directory is the standalone publication repository. Its build uses only the files here. The older `DC_MAP_Pilot_Project` directory is the separately retained research archive; its raw datasets, private workbook, former releases and Git history are not build dependencies.

## Run locally

Prerequisites: Python 3.9 or newer; Node.js 22 or newer for the JavaScript checks and npm command shortcuts. The application has no npm runtime dependencies and the Python build uses only the standard library.

```sh
npm ci --ignore-scripts
npm run build
npm run preview
```

Open `http://127.0.0.1:8005/`. `npm run dev` builds and starts the same preview. The equivalent build without npm is `python3 tools/build.py`. The preview serves only `dist/`, binds to loopback and has no project-data receiver.

Open **Handbook** in the app toolbar for the beginner walkthrough, screenshots and practice downloads.

Choose **Automate the process** on the homepage to run the fictional Harbour Learning DC brief and open its one-page decision brief. Download the brief as HTML or save it as a PDF through the print dialog. **Review the investigation** opens each step and the editable workspace export.

Use **Find candidate areas** from an active project to search Johor and Negeri Sembilan with the published score presets and optional distance limits. The shortlist explains each score and lets you assign candidates to A or B.

## Repository map

| Directory | Responsibility |
|---|---|
| `src/product/` | Current navigation, presentation and design tokens. |
| `src/legacy/` | Preserved functional modules and the small baseline HTML template. Package names retain their original schema/API ownership. |
| `src/vendor/` | Pinned Leaflet code and styles, including its original licence. |
| `data/public/` | Frozen public scientific/evidence payloads and runtime schemas. |
| `public/` | The beginner handbook, fictional examples and public facility downloads. |
| `tools/` | Independent build, bounded static preview and publication/preservation checks. |
| `tests/` | Independent product and preserved-contract checks. |
| `docs/` | Product design, architecture, operation, data and deployment guidance. |
| `qa/` | Reviewable validation summaries and provenance. Generated browser artifacts are ignored. |
| `dist/` | Reproducible deployment output; generated and ignored by Git. |

The build verifies every frozen code/style/data block and proves that they reconstruct the exact former release before applying the product presentation. It also authenticates the accepted design prototype/specifications and requires the complete product layer. It emits stable content-hashed JavaScript/CSS assets, copies only public downloads and linked product guides, preserves the original JSON bytes and records artifact identities in `dist/build-manifest.json`.

## Validation

```sh
npm test
npm run check:publication
```

Browser QA and its executed scope are recorded separately in `qa/` and the product QA documentation. CI builds and runs the portable automated checks; a configured workflow is not a claim that GitHub has already executed it.

An optional local archive comparison is available with `npm run check:preservation`. It uses the original research directory and the inventory saved locally in `qa/preservation/before.json`.

## Publish Product Experience 2.0A

Use **`SITE_Malaysia`** as the Git repository root for the standalone Product Experience 2.0A app. The deployment source is the `main` branch of [S.I.T.E. Malaysia on GitHub](https://github.com/C0D3R-M33T/SITE-Malaysia).

```sh
git push origin main
```

- **GitHub Pages.** In the repository's **Settings → Pages**, set the source to **GitHub Actions**. Then open **Actions → Deploy to GitHub Pages** and run the workflow on `main`. It builds and publishes `dist/` when you run it.
- **Netlify or Vercel.** Import the GitHub repository. The supplied configuration builds with `python3 tools/build.py` and publishes `dist/`. On Vercel, choose the **Other** framework preset.

The deployed app serves the same processed evidence and public downloads as the local preview. The largest source file is the 30.2 MiB processed map snapshot. Keep the original files in `DC_MAP_Pilot_Project/Datasets/` for scientific processing or consultation. For provider links and dates, see [the source catalogue](data/source-catalogue.json). Export any existing workspace as JSON and import it on the hosted site to carry over your own projects and assessments.

See the [deployment verification and committee walkthrough](docs/engineering/DEPLOYMENT.md#public-paths-to-verify).

## Data and user records

The map uses processed frozen evidence already included in this repository. OpenStreetMap basemap tiles load over the internet. Original bulky source datasets are not needed to operate the published application; scientific reconstruction requires the separate research archive and its recorded inputs. See [data provenance](docs/data/README.md).

Projects, enquiries and assessments remain in browser memory. Export the full assessment workspace to retain editable history. Reloading or closing can discard unsaved work. A shared application URL does not share a private session; provide an intentionally selected workspace file when reviewers need a prepared investigation. All supplied examples are fictional.

This is preliminary investigation software. Preserved indicators, historical flood models, proximity and directory context do not establish utility capacity, parcel availability, flood safety, statutory approval or investment suitability. Analyst dispositions remain analyst-entered. The redesign adds no new scientific score or recommendation algorithm.

The repository has no accounts, cloud database, collaborative persistence or authenticated audit service. Its publication checks and local tests do not constitute production security certification. Source and third-party data rights are described in [third-party notices](THIRD_PARTY_NOTICES.md); no new blanket project licence is asserted.

## Evidence-aware reconstruction preview

The 2.1.0-alpha.1 [engineering walkthrough](docs/engineering/ENGINEERING_WALKTHROUGH.md) covers the action-specific evidence review, mapped power-line context, investigation brief and opt-in browser recovery. This release introduced the embedded vector map and made the online basemap optional.

The [engineering review](engineering_reconstruction_release/00_EXECUTIVE_SUMMARY.md) identifies the completed work, verification results and remaining release gates. It describes a local research prototype.

## EATIF framework alignment

Version 2.1.2-alpha.1 is the local corrective research freeze candidate. See the [correction report](EATIF_FRAMEWORK_ALIGNMENT_RELEASE/20_RESEARCH_FREEZE_CORRECTION.md) and [version-specific status](EATIF_FRAMEWORK_ALIGNMENT_RELEASE/project_status-2.1.2-alpha.1.json). Version 2.1.1-alpha.1 remains preserved in its original local research archive. The source baseline and exact EATIF v0.1 specification identities appear in the [alignment release](EATIF_FRAMEWORK_ALIGNMENT_RELEASE/00_EXECUTIVE_SUMMARY.md). Use **Investigate → RCEA records** to work with versioned requirements, claims and evidence arguments. **Compare → EATIF assessment** shows action-specific evidence sufficiency. **Reports** includes prospective finalisation and historical export. The standalone worksheet opens from Investigate and runs offline.

Run `python3 tools/build.py` and `python3 tools/serve.py --port 8016` from this worktree. In the preview, the **Handbook** button opens the beginner guides and **Data & Methods** in the sidebar opens the methodology. The build manifest records the documentation revision. Formal evaluation of this EATIF candidate requires the necessary research approvals.
