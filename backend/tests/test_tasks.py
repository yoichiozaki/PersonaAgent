"""Tests for task configurations."""

from persona_agent.evaluation.tasks import TASK_CONFIGS


def test_all_tasks_defined():
    assert "LaMP-1" in TASK_CONFIGS
    assert "LaMP-2M" in TASK_CONFIGS
    assert "LaMP-2N" in TASK_CONFIGS
    assert "LaMP-3" in TASK_CONFIGS


def test_task_types():
    assert TASK_CONFIGS["LaMP-1"].task_type == "classification"
    assert TASK_CONFIGS["LaMP-2M"].task_type == "classification"
    assert TASK_CONFIGS["LaMP-2N"].task_type == "classification"
    assert TASK_CONFIGS["LaMP-3"].task_type == "regression"


def test_format_input():
    cfg = TASK_CONFIGS["LaMP-3"]
    result = cfg.format_input("This is a nice product.")
    assert "This is a nice product." in result


def test_format_profile_item():
    cfg = TASK_CONFIGS["LaMP-3"]
    item = {"text": "Great phone!", "score": "5"}
    result = cfg.format_profile_item(item)
    assert "Great phone!" in result
