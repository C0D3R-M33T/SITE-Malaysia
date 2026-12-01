# Security and privacy audit

## Confirmed observations and corrections

- The earlier app initiated OpenStreetMap requests at startup. The rebuilt app starts with local vectors and explicitly labels the online basemap option. The reconstruction browser run records zero external requests through the default workflow.
- Recovery originally copied finding links without remapping related enquiry IDs. The corrected recovery adapter maps each source enquiry to its imported counterpart and the browser re-export check verifies the new link.
- Report generation uses escaped project, task, source and analyst-entered fields. The current exported HTML declares a restrictive policy. The transport reads local files, validates bounded length and data ownership, previews counts and invokes the preserved importer only when confirmed.
- Browser backup expects a matching revision when writing or deleting. An interrupted or competing write leaves the last saved copy intact. In-memory edits and durable backups are separate.

## Open risks and gates

IndexedDB and downloads are readable by someone with sufficient device/profile access and may be deleted or evicted. No authentication, encryption at rest, digital signatures, workspace sharing, backup retention guarantees or enterprise audit trail are provided. A reviewer can read recorded claims and sources but the app does not authenticate their origin. The legacy hosted app still relies on inline script allowances for inherited components. An infrastructure owner should review security headers, content-security-policy narrowing, browser compatibility and deployment boundaries before operating a professional pilot. Static local publication checks verify package exclusions and routes. Third-party rights and publication approval require a separate governance decision.

## Dependency and online service review

The npm lockfile contains no third-party package dependencies. Leaflet 1.9.4 is vendored and covered by the preserved input hashes. GitHub’s advisory database records CVE-2025-69993, and the Leaflet project disputes the vulnerability classification. The relevant application check is whether untrusted strings become popup HTML. The new transmission layer builds popup nodes with text properties. Existing popup sinks still require a maintained, application-specific review before hosting. No exploit was generated or run. [GitHub advisory](https://github.com/advisories/GHSA-h5cx-hfj5-x8v3), [Leaflet maintainer discussion](https://github.com/Leaflet/Leaflet/discussions/10138).

Online tiles remain optional and subject to the OpenStreetMap Foundation’s terms and best-effort service. Public map attribution and provider request behaviour remain relevant. [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/).
