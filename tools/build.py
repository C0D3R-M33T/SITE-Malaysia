#!/usr/bin/env python3
"""Build the product from its own pinned runtime, public data and presentation.

No original research directory, Python package installation or network is needed.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
RELEASE_VERSION = "2.1.2-alpha.1"


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def accepted_design() -> dict:
    """Require the independently reviewed design's exact recorded inputs."""
    path = ROOT / "docs/design/GATE_A_ACCEPTANCE.json"
    raw = path.read_bytes()
    acceptance = json.loads(raw)
    if acceptance.get("schema_version") != "site.product.design-acceptance.v1" or acceptance.get("gate") != "A" or acceptance.get("passed") is not True:
        raise ValueError("Gate A design acceptance is missing or unsuccessful")
    if acceptance.get("functional_product_script_existed_at_acceptance") is not False:
        raise ValueError("Gate A must authenticate review before functional implementation")
    required = {"design/index.html", "src/product/tokens.css", "docs/design/PRODUCT_ARCHITECTURE.md",
                "docs/design/CONTROL_MAPPING.md", "docs/design/USER_JOURNEYS.md", "qa/design/browser_review.json"}
    supplied = {item.get("path") for item in acceptance.get("inputs", [])}
    if not required.issubset(supplied):
        raise ValueError("Gate A acceptance does not authenticate all required design inputs")
    for item in acceptance["inputs"]:
        source = (ROOT / item["path"]).resolve()
        if not source.is_relative_to(ROOT) or not source.is_file():
            raise ValueError("Invalid accepted design input: " + item["path"])
        if digest(source.read_bytes()) != item["sha256"]:
            raise ValueError("Accepted Gate A input changed: " + item["path"])
    return {"path": path.relative_to(ROOT).as_posix(), "sha256": digest(raw),
            "review_type": acceptance["review_type"], "inputs": acceptance["inputs"]}


def build(output: Path | None = None) -> dict:
    supplied = (output or ROOT / "dist").absolute()
    if supplied.is_symlink():
        raise ValueError("Build output must not be a symlink")
    # Resolve platform aliases such as macOS /var -> /private/var. Custom
    # existing destinations are never replaced, and the default stays in ROOT.
    destination = supplied.resolve()
    if destination == ROOT or destination in ROOT.parents:
        raise ValueError("Build output must not be the repository or an ancestor")
    design = accepted_design()
    product_names = ("tokens.css", "product.css", "evidence-framework.css", "spatial-discovery.js", "automated-demo.js",
                     "decision-brief.js", "transmission-layer.js", "evidence-framework.js",
                     "evidence-framework-ui.js", "workspace-recovery.js", "workspace-controls.js",
                     "investigation-report.js", "eatif-domain.js", "eatif-policy-v1.js", "eatif-policy.js", "eatif-report.js",
                     "eatif-workbench.js", "product.js")
    missing = [name for name in product_names if not (ROOT / "src/product" / name).is_file()]
    if missing:
        raise ValueError("Functional product build requires: " + ", ".join(missing))
    manifest = json.loads((ROOT / "data/frozen-runtime.manifest.json").read_text())
    template_bytes = (ROOT / "src/legacy/template.html").read_bytes()
    if digest(template_bytes) != manifest["template_sha256"]:
        raise ValueError("The frozen presentation baseline has changed")
    page = template_bytes.decode("utf-8")
    reconstructed = page
    content: dict[str, bytes] = {}
    inputs = []
    for block in manifest["blocks"]:
        source = ROOT / block["path"]
        raw = source.read_bytes()
        if digest(raw) != block["sha256"]:
            raise ValueError("Frozen input changed: " + block["path"])
        text = raw.decode("utf-8")
        marker = block["marker"]
        if page.count(marker) != 1:
            raise ValueError("Missing or duplicate frozen block: " + marker)
        kind = "script" if block["kind"] == "data" else block["kind"]
        original = "<" + kind + block["attributes"] + ">" + text + "</" + kind + ">"
        reconstructed = reconstructed.replace(marker, original)
        if block["kind"] == "data":
            # Keep exact JSON bytes and original IDs for synchronous legacy readers.
            json.loads(text)
            replacement = original
        else:
            relative = "assets/" + source.stem + "." + block["sha256"][:12] + source.suffix
            if source.name == "explorer.js":
                original_tiles = 'byId("layer-basemap").checked = onlineAllowed;'
                tile_mount = "if (onlineAllowed) tileLayer.addTo(map);"
                if text.count(original_tiles) != 1 or text.count(tile_mount) != 1:
                    raise ValueError("The preserved online basemap startup hook changed")
                deployed = text.replace(original_tiles, 'byId("layer-basemap").checked = false;').replace(tile_mount, "").encode()
                relative = "assets/" + source.stem + "." + digest(deployed)[:12] + source.suffix
                content[relative] = deployed
            else:
                content[relative] = raw
            replacement = ('<link rel="stylesheet" href="' + relative + '">' if kind == "style"
                           else '<script src="' + relative + '"></script>')
        page = page.replace(marker, replacement)
        inputs.append({"path": block["path"], "sha256": block["sha256"], "bytes": len(raw)})
    if digest(reconstructed.encode()) != manifest["source_html_sha256"]:
        raise ValueError("Frozen inputs no longer reconstruct the authenticated original release")
    demo_source = ROOT / "public/handbook/files/01-base-project-brief.json"
    if demo_source.is_symlink() or not demo_source.is_file():
        raise ValueError("The one-click demo needs the bundled Harbour Learning DC brief")
    demo_bytes = demo_source.read_bytes()
    demo_json = json.dumps(json.loads(demo_bytes), ensure_ascii=True, separators=(",", ":")).replace("<", r"\u003c")
    page = page.replace("</head>", '<script type="application/json" id="automation-demo-brief">' +
                        demo_json + '</script></head>', 1)
    inputs.append({"path": demo_source.relative_to(ROOT).as_posix(), "sha256": digest(demo_bytes),
                   "bytes": len(demo_bytes)})
    package = ROOT / "package.json"
    if package.is_file() and json.loads(package.read_text())["version"] != RELEASE_VERSION:
        raise ValueError("Package version disagrees with the build release identity")
    software_version = RELEASE_VERSION
    dataset = next(block for block in manifest["blocks"] if block["path"].endswith("/site-evidence-data.json"))
    catalogue = json.loads((ROOT / "data/source-catalogue.json").read_text())
    transmission_manifest_path = ROOT / "data/transmission-context.manifest.json"
    transmission_manifest_raw = transmission_manifest_path.read_bytes()
    transmission = json.loads(transmission_manifest_raw)
    transmission_path = ROOT / "public/evidence/transmission-lines-v1.geojson"
    transmission_bytes = transmission_path.read_bytes()
    transmission_data = json.loads(transmission_bytes)
    if (transmission["path"] != transmission_path.relative_to(ROOT).as_posix() or
            transmission["dataset_id"] != transmission_data["metadata"]["dataset_id"] or
            transmission["sha256"] != digest(transmission_bytes)):
        raise ValueError("Transmission context does not match its pinned release identity")
    specification_path = ROOT / "data/eatif-specification.manifest.json"
    specification_raw = specification_path.read_bytes()
    specification = json.loads(specification_raw)
    inputs.append({"path": specification_path.relative_to(ROOT).as_posix(),
                   "sha256": digest(specification_raw), "bytes": len(specification_raw)})
    identity = {"software": software_version, "dataset": dataset["sha256"],
                "specification": specification["sha256"],
                "model": catalogue["evidence"]["baseline"]["model_version"],
                "transmission": transmission["sha256"]}
    page = page.replace("</head>", '<script id="site-engineering-identity" type="application/json">' +
                        json.dumps(identity).replace("<", "\\u003c") + '</script></head>', 1)
    transmission_json = json.dumps(transmission_data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    page = page.replace("</head>", '<script id="transmission-context-data" type="application/json">' +
                        transmission_json + '</script></head>', 1)
    inputs.extend([
        {"path": transmission_path.relative_to(ROOT).as_posix(),
         "sha256": transmission["sha256"], "bytes": len(transmission_bytes)},
        {"path": transmission_manifest_path.relative_to(ROOT).as_posix(),
         "sha256": digest(transmission_manifest_raw), "bytes": len(transmission_manifest_raw)},
    ])
    product_files = []
    for name in product_names:
        source = ROOT / "src/product" / name
        raw = source.read_bytes()
        sha = digest(raw)
        relative = "assets/" + source.stem + "." + sha[:12] + source.suffix
        content[relative] = raw
        inputs.append({"path": source.relative_to(ROOT).as_posix(), "sha256": sha, "bytes": len(raw)})
        product_files.append(name)
        if source.suffix == ".css":
            page = page.replace("</head>", '<link rel="stylesheet" href="' + relative + '"></head>', 1)
        else:
            before, separator, after = page.rpartition("</body>")
            if not separator:
                raise ValueError("No outer body terminator")
            page = before + '<script src="' + relative + '"></script>' + separator + after
    # Product identity is presentation; original scientific/runtime blocks remain exact.
    import re
    page = re.sub(r"<title>.*?</title>", "<title>S.I.T.E. Malaysia | Infrastructure screening workspace</title>", page, count=1)
    page = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="An evidence-aware workspace for preliminary infrastructure investigation in Johor and Negeri Sembilan.">', page, count=1)
    page = page.replace('> OpenStreetMap basemap</label>',
                        '> OpenStreetMap basemap (sends view tile requests)</label>', 1)
    # Externalized local assets need the same-origin permission; retain the
    # existing no-form/no-connect boundary and sandboxed report frame support.
    page = page.replace("script-src 'unsafe-inline'", "script-src 'self' 'unsafe-inline'", 1)
    page = page.replace("style-src 'unsafe-inline'", "style-src 'self' 'unsafe-inline'", 1)
    page = page.replace("img-src data: https://tile.openstreetmap.org", "img-src 'self' data: https://tile.openstreetmap.org", 1)
    if "product.js" in product_files:
        # Prevent the legacy layout flashing while the scientific payload parses.
        # This changes only startup presentation, after frozen reconstruction.
        critical = """<style id="product-startup-style">
body.product-loading > :not(#product-loading-status):not(script):not(noscript){display:none!important}
body.product-loading{display:block!important;margin:0;background:#f5f7f9;color:#152c38;font-family:system-ui,sans-serif}
#product-loading-status{max-width:36rem;margin:16vh auto;padding:2rem;line-height:1.6}
#product-loading-status strong{display:block;font-size:1.2rem}
body.product-loading noscript{display:block;margin:1rem auto;max-width:36rem;padding:1rem}
</style>"""
        page = page.replace("</head>", critical + "</head>", 1)
        def loading_body(match):
            attrs = match.group(1)
            if re.search(r'\bclass="', attrs):
                attrs = re.sub(r'\bclass="', 'class="product-loading ', attrs, count=1)
            else:
                attrs += ' class="product-loading"'
            return '<body' + attrs + '><div id="product-loading-status" role="status"><strong>Loading the screening workspace…</strong><span>If this remains visible, reload the page or check your connection.</span></div><noscript>This workspace needs JavaScript. Enable JavaScript and reload to explore the evidence and project tools.</noscript>'
        page = re.sub(r'<body\b([^>]*)>', loading_body, page, count=1)
    content["index.html"] = page.encode("utf-8")
    public = ROOT / "public"
    if public.exists():
        for source in sorted(public.rglob("*")):
            if source.is_symlink():
                raise ValueError("Public assets must not be symlinks")
            if source.is_file():
                relative = source.relative_to(public).as_posix()
                if relative in content:
                    raise ValueError("Public file collides with generated asset: " + relative)
                content[relative] = source.read_bytes()
    # Explicitly publish the documents linked by Data & Methods. Missing new
    # guides remain a publication-check failure while authors iterate locally.
    documentation = {
        "docs/USER_GUIDE.md": "docs/USER_GUIDE.md",
        "docs/QA_REPORT.md": "docs/QA_REPORT.md",
        "docs/ENGINEERING_WALKTHROUGH.md": "docs/engineering/ENGINEERING_WALKTHROUGH.md",
        "docs/DATA_AND_REPRODUCIBILITY.md": "docs/data/README.md",
        "docs/SOURCE_CATALOGUE.json": "data/source-catalogue.json",
        "docs/EATIF_RELEASE_STATUS.json": "docs/data/eatif-release-status-2.1.2-alpha.1.json",
        "docs/EATIF_VALIDATION_SUMMARY.md": "docs/data/eatif-validation-summary-2.1.2-alpha.1.md",
        "docs/SCIENTIFIC_REPLAY.json": "docs/data/scientific-replay-2.1.2-alpha.1.json",
    }
    for deployed, original in documentation.items():
        source = ROOT / original
        if source.is_symlink():
            raise ValueError("Public documentation must not be a symlink: " + original)
        if source.is_file():
            raw = source.read_bytes()
            content[deployed] = raw
            inputs.append({"path": original, "sha256": digest(raw), "bytes": len(raw)})
    result = {
        "schema_version": "site.product.build.v1",
        "product_version": software_version,
        "documentation_revision": "2.1.2-alpha.1-docs.1",
        "research_baseline_version": "2.0A",
        "runtime_identity": identity,
        "source_release_sha256": manifest["source_html_sha256"],
        "accepted_design": design,
        "scientific_values_recalculated": False,
        "presentation_adjustments": ["Product title and description", "OpenStreetMap tile requests require opt-in", "Same-origin script/style/image CSP permission for extracted assets", "Product startup loading state when presentation is present"],
        "product_files": product_files,
        "inputs": inputs,
        "artifacts": [{"path": key, "sha256": digest(value), "bytes": len(value)} for key, value in sorted(content.items())],
    }
    # Prepare a clean tree only after every pinned input has passed validation.
    if destination.exists():
        if destination != ROOT / "dist":
            raise ValueError("Custom output directory must be absent; refusing replacement")
        shutil.rmtree(destination)
    destination.mkdir(parents=True)
    for relative, raw in content.items():
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(raw)
    (destination / "build-manifest.json").write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="New custom destination; default replaces only this repository's dist/")
    args = parser.parse_args()
    result = build(args.output)
    size = sum(item["bytes"] for item in result["artifacts"])
    print(f"Built S.I.T.E. Malaysia {result['product_version']}: {len(result['artifacts'])} files, {size / 1024**2:.2f} MiB")
    print("Output:", (args.output or ROOT / "dist").absolute())


if __name__ == "__main__":
    main()
