"""Tests for the LLM service factory."""

from __future__ import annotations

import pytest

pytest.importorskip("agent_framework", reason="agent-framework not installed")

from persona_agent.config import LLMProvider, Settings


def test_create_chat_service_invalid_provider(monkeypatch):
    """An unsupported provider should raise ValueError."""
    import persona_agent.llm.service as svc

    # Bypass Pydantic enum validation by patching _BUILDERS lookup
    monkeypatch.setattr(svc, "_BUILDERS", {})
    with pytest.raises(ValueError, match="Unsupported"):
        svc.create_chat_client()


def test_builders_contains_all_providers():
    """The builder map should cover every LLMProvider value."""
    from persona_agent.llm.service import _BUILDERS

    for provider in LLMProvider:
        assert provider in _BUILDERS, f"Missing builder for {provider}"
