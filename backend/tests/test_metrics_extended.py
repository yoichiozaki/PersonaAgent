"""Tests for evaluation metrics (extended edge cases)."""

from __future__ import annotations

from persona_agent.evaluation.metrics import (
    accuracy,
    f1_macro,
    mae,
    rmse,
    compute_metrics,
    _normalize,
    _parse_number,
)


# ---------- _normalize ----------

def test_normalize_strips_whitespace():
    assert _normalize("  Hello  ") == "hello"


def test_normalize_lowercases():
    assert _normalize("FOO") == "foo"


# ---------- _parse_number ----------

def test_parse_number_integer():
    assert _parse_number("42") == 42.0


def test_parse_number_float():
    assert _parse_number("3.14") == 3.14


def test_parse_number_embedded():
    assert _parse_number("The rating is 4.5 stars") == 4.5


def test_parse_number_none_on_no_digits():
    assert _parse_number("no numbers here") is None


# ---------- Accuracy ----------

def test_accuracy_case_insensitive():
    assert accuracy(["Yes", "No"], ["yes", "no"]) == 1.0


def test_accuracy_single_item():
    assert accuracy(["a"], ["b"]) == 0.0


# ---------- F1 ----------

def test_f1_all_wrong():
    preds = ["a", "a", "a"]
    golds = ["b", "b", "b"]
    assert f1_macro(preds, golds) == 0.0


# ---------- MAE / RMSE ----------

def test_mae_with_text_wrapping():
    """Should extract numbers even from natural language."""
    assert mae(["I rate it 4", "Rating: 2"], ["4", "2"]) == 0.0


def test_rmse_with_big_error():
    result = rmse(["1"], ["5"])
    assert result == 4.0


def test_mae_unparseable_returns_inf():
    assert mae(["no number"], ["5"]) == float("inf")


# ---------- compute_metrics ----------

def test_compute_metrics_unknown_type():
    import pytest

    with pytest.raises(ValueError, match="Unknown task type"):
        compute_metrics("summarization", ["a"], ["b"])
