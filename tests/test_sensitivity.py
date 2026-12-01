import unittest

from tools.analyze_screening import BASE_SCALES, evaluate, missing_bounds, rank_diagnostics
from tools.verify_screening import inverse_cdf


class SensitivityTests(unittest.TestCase):
    def test_rank_comparison_includes_shared_domain_and_reversals(self):
        baseline = {"a": 9, "b": 8, "c": 7, "d": 6}
        alternate = {"b": 2, "c": 3, "d": 1, "outside": 4}
        result = rank_diagnostics(baseline, alternate, [1, 2, 4])
        self.assertEqual(result["common_count"], 3)
        self.assertEqual(result["top_k_overlap_vs_baseline"], {"1": 0, "2": 0, "4": 3})
        self.assertEqual(result["top_k_overlap_common_domain"], {"1": 0, "2": 2, "4": 3})
        self.assertEqual(result["reversed_pairs_common"], 1)
        self.assertEqual(result["comparable_pairs_common"], 3)
        self.assertAlmostEqual(result["spearman_common"], 0.5)

    def test_rank_ties_excluded_from_reversal_denominator(self):
        baseline = {"a": 3, "b": 2, "c": 2}
        result = rank_diagnostics(baseline, {"a": 3, "b": 1, "c": 1}, [2])
        self.assertEqual(result["reversed_pairs_common"], 0)
        self.assertEqual(result["comparable_pairs_common"], 2)
        self.assertEqual(result["spearman_common"], 1)
        self.assertEqual(rank_diagnostics({"a": 1}, {"a": 1}, [1])["spearman_common"], None)

    def test_missing_and_invalid_inputs_withhold_full_score_without_weight_redistribution(self):
        row = {
            "cell_id": "zero",
            "full_cell": True,
            "power_km": 0,
            "road_km": 0,
            "population_density_km2": 0
        }
        dataset = {
            "baseline": {"weights": {"baseline": {"power": .4, "road": .25, "population": .35}}},
            "cells": [row],
        }
        complete, criteria, ceiling = evaluate(dataset, {"preset": "baseline"})
        self.assertEqual(complete, {"zero": 100})
        self.assertEqual(ceiling, 100)
        bounds = next(item for item in missing_bounds(dataset, complete) if item["criterion_withheld"] == "power")
        self.assertEqual(bounds["lower_bound"], 60)
        self.assertEqual(bounds["upper_bound"], 100)
        self.assertEqual(bounds["rank_status"], "withheld")
        for invalid in (None, -1, True, float("nan"), "0"):
            row["power_km"] = invalid
            self.assertFalse(evaluate(dataset, {"preset": "baseline"})[0])
        score, criteria, ceiling = evaluate(dataset, {"preset": "baseline", "omit": "power"})
        self.assertEqual(score, {"zero": 60})
        self.assertEqual(criteria, ("road", "population"))
        self.assertEqual(ceiling, 60)
        self.assertEqual(BASE_SCALES["power"], 15)

    def test_weighted_quantile_keeps_valid_zero_at_exact_cdf_boundary(self):
        self.assertEqual(inverse_cdf([(0.0, 9.0), (10.0, 1.0)]), 0.0)
        self.assertEqual(inverse_cdf([(0.0, 8.99), (10.0, 1.01)]), 10.0)
        self.assertIsNone(inverse_cdf([]))


if __name__ == "__main__":
    unittest.main()
