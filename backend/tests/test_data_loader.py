"""Tests for the data loader module."""

from __future__ import annotations

import json

import pytest

from persona_agent.evaluation.data_loader import load_task_data


def _write_lamp_fixture(tmp_path, task_name: str, n: int = 5):
    """Create minimal LaMP question + output JSON files."""
    task_dir = tmp_path / task_name
    task_dir.mkdir(parents=True, exist_ok=True)

    questions = [
        {"id": f"s{i}", "input": f"Input {i}", "profile": [{"text": f"item{i}"}]}
        for i in range(n)
    ]
    outputs = {"golds": [{"id": f"s{i}", "output": f"label{i}"} for i in range(n)]}

    (task_dir / "dev_questions.json").write_text(json.dumps(questions))
    (task_dir / "dev_outputs.json").write_text(json.dumps(outputs))
    return task_dir


def test_load_task_data_basic(tmp_path, monkeypatch):
    """load_task_data should parse and merge questions + outputs."""
    import persona_agent.evaluation.data_loader as dl

    monkeypatch.setattr(dl, "DATA_DIR", tmp_path)
    _write_lamp_fixture(tmp_path, "LaMP-1", n=3)

    samples = load_task_data("LaMP-1")
    assert len(samples) == 3
    assert samples[0].id == "s0"
    assert samples[0].output == "label0"
    assert len(samples[0].profile) == 1


def test_load_task_data_sample_size(tmp_path, monkeypatch):
    """sample_size should cap the number of returned samples."""
    import persona_agent.evaluation.data_loader as dl

    monkeypatch.setattr(dl, "DATA_DIR", tmp_path)
    _write_lamp_fixture(tmp_path, "LaMP-3", n=10)

    samples = load_task_data("LaMP-3", sample_size=3)
    assert len(samples) == 3


def test_load_task_data_missing_raises(tmp_path, monkeypatch):
    """Should raise FileNotFoundError if data files are absent."""
    import persona_agent.evaluation.data_loader as dl

    monkeypatch.setattr(dl, "DATA_DIR", tmp_path)
    with pytest.raises(FileNotFoundError):
        load_task_data("LaMP-1")
