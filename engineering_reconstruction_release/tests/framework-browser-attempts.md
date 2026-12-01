# Evidence framework browser execution record

An initial isolated build completed successfully. The native Chrome run against a build path under /tmp timed out waiting for application readiness. A separate browser probe returned a 404 page, zero exceptions and no application scripts. The macOS real path of the directory differed from its alias, which the test HTTP server intentionally rejected in its path containment check. The browser test was rerun from the repository’s ignored qa/isolated-build directory. All ten workflow checks passed and Chrome recorded zero uncaught exceptions.

Reproduce with `npm run build` and `node tests/framework-browser.mjs dist engineering_reconstruction_release/browser-framework`. The structured test report includes the tested index HTML identity, Chrome version, execution times and individual check outcomes.

A subsequent run against the canonical build reached nine passing checks before a new import-preview assertion timed out. The test had targeted the hidden legacy import field. The test selector was corrected to the current workspace import field. The registered workspace import code and the built application were unchanged for this correction.

The corrected canonical build run passed 13 checks, including workspace import preview, a remapped enquiry identity and retained evidence linkage. Chrome recorded zero uncaught exceptions. The final HTML SHA-256 is `3a21661a7234eb074290585e5712666445216b181295e14946ec761f682b8b16`. See [framework browser verification](../browser-framework/framework-browser.json).
