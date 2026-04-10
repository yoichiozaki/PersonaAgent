"""Tests for the alignment data models."""

from __future__ import annotations

import pytest

pytest.importorskip("agent_framework", reason="agent-framework not installed")

from persona_agent.persona.alignment import AlignmentResult, AlignmentStep


def test_alignment_step_fields():
    step = AlignmentStep(
        iteration=1,
        textual_loss="Too formal",
        gradient="Be more casual",
        new_persona="Updated persona",
    )
    assert step.iteration == 1
    assert "formal" in step.textual_loss


def test_alignment_result_empty():
    result = AlignmentResult(user_id="u1")
    assert result.steps == []
    assert result.initial_persona == ""
    assert result.final_persona == ""


def test_alignment_result_with_steps():
    steps = [
        AlignmentStep(iteration=1, textual_loss="L1", gradient="G1", new_persona="P1"),
        AlignmentStep(iteration=2, textual_loss="L2", gradient="G2", new_persona="P2"),
    ]
    result = AlignmentResult(user_id="u1", steps=steps, initial_persona="P0", final_persona="P2")
    assert len(result.steps) == 2
    assert result.final_persona == "P2"
