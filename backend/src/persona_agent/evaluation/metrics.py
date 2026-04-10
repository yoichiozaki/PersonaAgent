"""Evaluation metrics for LaMP benchmark tasks.

Classification tasks use **Accuracy** and **macro-F1**; the regression
task (LaMP-3) uses **MAE** and **RMSE**.  ``compute_metrics`` dispatches
automatically based on ``task_type``.
"""

from __future__ import annotations

import re
from collections import Counter


def accuracy(predictions: list[str], golds: list[str]) -> float:
    """Compute accuracy for classification tasks."""
    if not predictions:
        return 0.0
    correct = sum(1 for p, g in zip(predictions, golds) if _normalize(p) == _normalize(g))
    return correct / len(predictions)


def f1_macro(predictions: list[str], golds: list[str]) -> float:
    """Compute macro F1 score for classification tasks."""
    if not predictions:
        return 0.0
    preds_norm = [_normalize(p) for p in predictions]
    golds_norm = [_normalize(g) for g in golds]

    labels = set(golds_norm) | set(preds_norm)
    f1_scores = []

    for label in labels:
        tp = sum(1 for p, g in zip(preds_norm, golds_norm) if p == label and g == label)
        fp = sum(1 for p, g in zip(preds_norm, golds_norm) if p == label and g != label)
        fn = sum(1 for p, g in zip(preds_norm, golds_norm) if p != label and g == label)

        precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0.0
        f1_scores.append(f1)

    return sum(f1_scores) / len(f1_scores) if f1_scores else 0.0


def mae(predictions: list[str], golds: list[str]) -> float:
    """Compute Mean Absolute Error for regression tasks."""
    errors = []
    for p, g in zip(predictions, golds):
        pv = _parse_number(p)
        gv = _parse_number(g)
        if pv is not None and gv is not None:
            errors.append(abs(pv - gv))
    return sum(errors) / len(errors) if errors else float("inf")


def rmse(predictions: list[str], golds: list[str]) -> float:
    """Compute Root Mean Squared Error for regression tasks."""
    errors = []
    for p, g in zip(predictions, golds):
        pv = _parse_number(p)
        gv = _parse_number(g)
        if pv is not None and gv is not None:
            errors.append((pv - gv) ** 2)
    return (sum(errors) / len(errors)) ** 0.5 if errors else float("inf")


def compute_metrics(task_type: str, predictions: list[str], golds: list[str]) -> dict[str, float]:
    """Compute appropriate metrics based on task type."""
    if task_type == "classification":
        return {
            "accuracy": accuracy(predictions, golds),
            "f1_macro": f1_macro(predictions, golds),
        }
    elif task_type == "regression":
        return {
            "mae": mae(predictions, golds),
            "rmse": rmse(predictions, golds),
        }
    raise ValueError(f"Unknown task type: {task_type}")


def _normalize(text: str) -> str:
    """Normalize text for comparison."""
    return text.strip().lower()


def _parse_number(text: str) -> float | None:
    """Extract a number from text."""
    match = re.search(r"[\d.]+", text.strip())
    if match:
        try:
            return float(match.group())
        except ValueError:
            return None
    return None
