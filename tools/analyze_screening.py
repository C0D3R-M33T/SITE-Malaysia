#!/usr/bin/env python3
"""Deterministic diagnostics on frozen indicators. No application score is modified."""
import argparse
import csv
from hashlib import sha256
import json
from math import exp, fsum, isfinite, sqrt
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
PAYLOAD = ROOT / "data/public/site-evidence-data.json"
CONFIG = ROOT / "config/screening-sensitivity.v1.json"
OUTPUT = ROOT / "engineering_reconstruction_release/sensitivity"
FIELDS = {"power": "power_km", "road": "road_km", "population": "population_density_km2"}
BASE_SCALES = {"power": 15, "road": 5, "population": 100}


def valid(value):
    return type(value) in (int, float) and isfinite(value) and value >= 0


def get_components(cell, scales):
    inputs = {name: cell[field] for name, field in FIELDS.items()}
    return {
        name: (1 / (1 + inputs[name] / scales[name]) if name == "population"
               else exp(-inputs[name] / scales[name]))
        for name in FIELDS if valid(inputs[name])
    }


def evaluate(payload, experiment):
    scales = {**BASE_SCALES, **experiment.get("scale", {})}
    if set(scales) != set(FIELDS) or not all(valid(value) and value > 0 for value in scales.values()):
        raise ValueError("The exploratory model requires three positive transformation scales.")
    weights = payload["baseline"]["weights"][experiment["preset"]]
    omit = experiment.get("omit")
    if omit is not None and omit not in weights:
        raise ValueError("Unknown omitted criterion.")
    criteria = tuple(name for name in FIELDS if name != omit)
    support_filter = experiment.get("require_full_flood_support")
    if support_filter and support_filter not in {product["product_id"] for product in payload["products"]}:
        raise ValueError("Unknown flood support product.")
    results = {}
    for cell in payload["cells"]:
        if not experiment.get("include_clipped_cells") and not cell["full_cell"]:
            continue
        if support_filter and cell.get("exposure", {}).get(support_filter, {}).get("coverage_state") != "fully_supported":
            continue
        components = get_components(cell, scales)
        if all(name in components for name in criteria):
            results[cell["cell_id"]] = 100 * fsum(weights[name] * components[name] for name in criteria)
    return results, criteria, 100 * fsum(weights[name] for name in criteria)


def order(scores):
    return sorted(scores, key=lambda name: (-scores[name], name))


def average_ranks(scores):
    ranked = order(scores)
    ranks = {}
    start = 0
    while start < len(ranked):
        end = start + 1
        while end < len(ranked) and scores[ranked[start]] == scores[ranked[end]]:
            end += 1
        rank = (start + end + 1) / 2
        ranks.update((name, rank) for name in ranked[start:end])
        start = end
    return ranks


def rank_diagnostics(base, alternative, top_k):
    common = sorted(base.keys() & alternative.keys())
    common_base = {name: base[name] for name in common}
    common_alternative = {name: alternative[name] for name in common}
    a = average_ranks(common_base)
    b = average_ranks(common_alternative)
    mid = (len(common) + 1) / 2
    numerator = fsum((a[name] - mid) * (b[name] - mid) for name in common)
    denominator = sqrt(fsum((a[name] - mid)**2 for name in common) *
                       fsum((b[name] - mid)**2 for name in common))
    reversals = comparable = 0
    for left_index, left in enumerate(common):
        for right in common[left_index + 1:]:
            product = (base[left] - base[right]) * (alternative[left] - alternative[right])
            comparable += product != 0
            reversals += product < 0
    base_order, alternative_order = order(base), order(alternative)
    return {
        "common_count": len(common),
        "spearman_common": numerator / denominator if denominator else None,
        "reversed_pairs_common": reversals,
        "comparable_pairs_common": comparable,
        "top_k_overlap_vs_baseline": {str(k): len(set(base_order[:k]) & set(alternative_order[:k])) for k in top_k},
        "top_k_overlap_common_domain": {
            str(k): len(set(order(common_base)[:k]) & set(order(common_alternative)[:k])) for k in top_k
        },
    }


def missing_bounds(payload, base):
    weights = payload["baseline"]["weights"]["baseline"]
    for cell in payload["cells"]:
        identity = cell["cell_id"]
        if identity not in base:
            continue
        components = get_components(cell, BASE_SCALES)
        for missing in FIELDS:
            lower = 100 * fsum(weights[key] * components[key] for key in FIELDS if key != missing)
            yield {
                "cell_id": identity,
                "criterion_withheld": missing,
                "lower_bound": lower,
                "upper_bound": lower + 100 * weights[missing],
                "full_information_baseline_score": base[identity],
                "rank_status": "withheld",
            }


def write_chart(rows, filename, k):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    comparisons = rows[1:]
    fig, ax = plt.subplots(figsize=(10, 6))
    colors = ["#236875" if row["ranked_count"] == row["common_count"] == rows[0]["ranked_count"]
              else "#9b5b29" for row in comparisons]
    ax.barh([row["id"].replace("_", " ") for row in comparisons],
            [row["top_k_overlap_vs_baseline"][str(k)] for row in comparisons], color=colors)
    ax.invert_yaxis()
    ax.set_xlim(0, k)
    ax.set_xticks(range(k + 1))
    ax.set_xlabel(f"Shared candidate count out of {k}")
    ax.set_title("Shortlist overlap with the frozen regional screening baseline", loc="left", pad=14)
    fig.text(0.01, 0.01, "Exploratory scenarios. Brown bars indicate a changed eligible set. "
             "Ranks describe regional screening only.", fontsize=9)
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout(rect=(0, 0.035, 1, 1))
    fig.savefig(filename, dpi=165, metadata={"Software": f"matplotlib {matplotlib.__version__}"})
    plt.close(fig)
    return matplotlib.__version__


def run(payload_file, config_file, output):
    payload_bytes, config_bytes = payload_file.read_bytes(), config_file.read_bytes()
    payload, config = json.loads(payload_bytes), json.loads(config_bytes)
    experiments, top_k = config["experiments"], config["top_k"]
    if payload["baseline"]["model_version"] != config["source_model"]:
        raise ValueError("Payload and configuration refer to different screening model versions.")
    names = [experiment["id"] for experiment in experiments]
    if not names or names[0] != "baseline" or len(names) != len(set(names)):
        raise ValueError("Experiments require an initial baseline and unique IDs.")
    if not top_k or any(type(k) is not int or k < 1 for k in top_k):
        raise ValueError("Top-k values must be positive integers.")
    output.mkdir(parents=True, exist_ok=True)
    base, _, _ = evaluate(payload, experiments[0])
    rows = []
    with (output / "scenario_rankings.csv").open("w", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["scenario", "rank", "cell_id", "score_within_specified_model", "criteria", "score_scale_max"])
        for experiment in experiments:
            scores, criteria, scale_max = evaluate(payload, experiment)
            ranking = order(scores)
            for rank, identity in enumerate(ranking, 1):
                writer.writerow([experiment["id"], rank, identity, scores[identity], "|".join(criteria), scale_max])
            rows.append({
                **experiment,
                "criteria": criteria,
                "score_scale_max": scale_max,
                "ranked_count": len(ranking),
                "leading_cell": ranking[0] if ranking else None,
                **rank_diagnostics(base, scores, top_k),
            })
    with (output / "missing_criterion_bounds.csv").open("w", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=(
            "cell_id", "criterion_withheld", "lower_bound", "upper_bound", "full_information_baseline_score", "rank_status"
        ))
        writer.writeheader()
        writer.writerows(missing_bounds(payload, base))
    matplotlib_version = write_chart(rows, output / "top5_overlap.png", top_k[0])
    result = {
        "configuration_id": config["id"],
        "configuration_sha256": sha256(config_bytes).hexdigest(),
        "payload_sha256": sha256(payload_bytes).hexdigest(),
        "grid": payload["grid"],
        "python_version": sys.version.split()[0],
        "matplotlib_version": matplotlib_version,
        "scope": "Deterministic exploratory diagnostics. These frequencies are not calibrated probabilities.",
        "experiments": rows,
    }
    (output / "summary.json").write_text(json.dumps(result, indent=2, allow_nan=False) + "\n")
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--payload", type=Path, default=PAYLOAD)
    parser.add_argument("--configuration", type=Path, default=CONFIG)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    result = run(args.payload, args.configuration, args.output)
    print(f"Generated {len(result['experiments'])} exploratory scenarios in {args.output}")
