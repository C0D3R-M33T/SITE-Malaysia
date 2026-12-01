# Reproducibility guide

Run from the reconstruction worktree. The product build requires Python 3.9 or newer and Node.js 22 or newer for npm and the JS tests. The scientific tools that read raw GIS files require the research archive and its GIS environment. Keep raw or restricted files outside the review package.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run check:publication
npm run preview
```

Browse `http://127.0.0.1:8005/`. The preview serves the generated `dist/` directory and listens on loopback. A browser using a different origin or port has distinct local backup storage.

```sh
node tests/browser.mjs dist /tmp/site-regression
node tests/reconstruction-browser.mjs dist /tmp/site-reconstruction /tmp/site-fictional-exports
```

The versioned configuration is in `config/`. See the [model specification](08_SCIENTIFIC_MODEL_SPECIFICATION.md), [sensitivity protocol](12_SENSITIVITY_AND_UNCERTAINTY_ANALYSIS.md) and [scientific verification](16_INDEPENDENT_SCIENTIFIC_VERIFICATION.md) for individual commands and expected data paths. Set `CHROME_PATH` if Chrome is not installed in the helper’s default location.

Use `project_status.json` and `manifests/build-manifest.json` to identify the tested version. The portable ZIP contains sanitised review records. Its manifest records relative paths, lengths and SHA-256 hashes. The archive itself contains no raw spatial sources or confidential inputs.
