"""Tests for evaluation metrics."""

from persona_agent.evaluation.metrics import accuracy, f1_macro, mae, rmse, compute_metrics


def test_accuracy_perfect():
    assert accuracy(["a", "b", "c"], ["a", "b", "c"]) == 1.0


def test_accuracy_partial():
    assert accuracy(["a", "b", "c"], ["a", "x", "c"]) == 2 / 3


def test_accuracy_empty():
    assert accuracy([], []) == 0.0


def test_f1_macro_perfect():
    preds = ["a", "b", "a", "b"]
    golds = ["a", "b", "a", "b"]
    assert f1_macro(preds, golds) == 1.0


def test_f1_macro_partial():
    preds = ["a", "a", "b", "b"]
    golds = ["a", "b", "a", "b"]
    result = f1_macro(preds, golds)
    assert 0.0 < result < 1.0


def test_mae():
    assert mae(["3", "4", "5"], ["3", "4", "5"]) == 0.0
    assert mae(["1", "5"], ["3", "3"]) == 2.0


def test_rmse():
    assert rmse(["3", "4", "5"], ["3", "4", "5"]) == 0.0
    result = rmse(["1", "5"], ["3", "3"])
    assert result > 0


def test_compute_metrics_classification():
    result = compute_metrics("classification", ["a", "b"], ["a", "b"])
    assert "accuracy" in result
    assert "f1_macro" in result
    assert result["accuracy"] == 1.0


def test_compute_metrics_regression():
    result = compute_metrics("regression", ["3", "4"], ["3", "4"])
    assert "mae" in result
    assert "rmse" in result
    assert result["mae"] == 0.0
