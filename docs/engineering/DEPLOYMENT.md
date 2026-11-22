# Publish the committee review application

## Source and build

Use the `SITE_Malaysia` directory as the GitHub repository root. Its source is independent of the older research archive. `dist/` is generated and should not be committed; the hosting provider builds it from the tracked source.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run check:publication
npm run preview
```

The configured CI performs these portable checks after a later push. Native browser verification remains separately documented; it has not been run in the hosted provider merely because local tests passed.

## GitHub

This folder has an empty Git repository on `main`. The original archive's large history is not present. When ready, create an empty GitHub repository and set this directory's remote to it; review the intended source files before making the first commit. No remote, commit or push has been created by this preparation.

The frozen public evidence JSON is below GitHub's ordinary 100 MiB per-file ceiling, but above the 25 MiB browser-upload limit. Use Git tooling for the source repository rather than dragging these large source files into GitHub's web uploader. These limits were checked against GitHub documentation during the repository audit; review current provider limits before deployment.

## Netlify

Import the clean repository. The included `netlify.toml` selects:

- Build command: `python3 tools/build.py`
- Publish directory: `dist`

The host must provide Python 3.9+ during the build. There are no Python dependencies to install. Alternatively, run the build locally and deploy `dist/` with the provider CLI. The output HTML is larger than Netlify's recommended size for reliable manual drag-and-drop uploads.

## Vercel

Import the clean repository with the framework preset **Other**. The included `vercel.json` declares:

- Build command: `python3 tools/build.py`
- Output directory: `dist`

The build environment must provide Python 3.9+. The deployed site is static; no Python function or API server is required. A local prebuild and static deployment is an alternative if the chosen build environment lacks Python.

## Public paths to verify

After deployment, verify the actual deployed URL, not only a local preview:

1. `/` loads the product landing view and all five destinations.
2. Same-origin JavaScript/CSS requests succeed, and the console has no application errors.
3. The initial analytical coverage, original layer controls and A/B selections work.
4. `/examples/fictional_assessment_workspace.json` and `/examples/fictional_due_diligence_workspace.json` download.
5. `/facility_registry_v1_1/facility_directory.csv` and `/facility_registry_v1_1/registry_statistics.json` download.
6. A fictional workspace imports, its assessment history opens, and its management report previews, downloads and prints.
7. Keyboard and mobile navigation work at the host URL.
8. No project-data request is introduced by host-specific scripts or integrations.
9. The Data & Methods links open the deployed user guide, QA report and data/reproducibility document.

The supplied host configuration adds same-origin asset caching, a MIME-sniffing boundary and a referrer policy. It does not add analytics, forms or a project backend. Do not enable automatic HTML/script rewriting without verifying the frozen runtime and sandboxed report previews again.

## Committee walkthrough

Share the deployed application link with a short explanation of the five destinations. For a prepared case, provide an explicitly reviewed full assessment-workspace JSON and ask reviewers to import it. A static application URL does not contain your current local browser state.

Workspaces and reports serve different purposes: the workspace retains editable projects, enquiries, assessment snapshots and history; a report communicates one saved assessment. Reviewers can explore independently and export their own files. There is no shared account, database or automatic saving.

## Data distribution boundary

Everything in `dist/` is public web content. The build only publishes its known public runtime, fictional examples and public registry downloads. The private source workbook, restricted research records and bulky original GIS archives remain outside this repository. If the committee needs original inputs, share the recorded provider references or a separately authorised data archive.

## Provider references

- GitHub large-file documentation: <https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github>
- Netlify build configuration: <https://docs.netlify.com/build/configure-builds/overview/>
- Netlify upload troubleshooting: <https://docs.netlify.com/resources/troubleshooting/error-reference/>
- Vercel static files: <https://vercel.com/docs/build-output-api/primitives>

These are deployment instructions and configurations, not a claim that a hosted deployment has been performed.
