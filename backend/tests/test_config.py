"""Tests for application configuration."""

from __future__ import annotations

import os

from persona_agent.config import AuthMethod, LLMProvider, Settings


def test_default_provider():
    """Default provider should be Azure OpenAI."""
    s = Settings()
    assert s.llm_provider == LLMProvider.AZURE_OPENAI


def test_provider_from_env(monkeypatch):
    """LLM_PROVIDER env var should override the default."""
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    s = Settings()
    assert s.llm_provider == LLMProvider.OPENAI


def test_auth_method_enum():
    """Both auth methods should be valid."""
    assert AuthMethod.API_KEY == "api_key"
    assert AuthMethod.ENTRA_ID == "entra_id"


def test_secret_str_fields():
    """API key fields should use SecretStr (not plain str)."""
    s = Settings(azure_openai_api_key="secret123", openai_api_key="sk-secret")
    # SecretStr should NOT reveal the value in repr
    assert "secret123" not in repr(s.azure_openai_api_key)
    # But .get_secret_value() should work
    assert s.azure_openai_api_key.get_secret_value() == "secret123"
    assert s.openai_api_key.get_secret_value() == "sk-secret"


def test_default_ports():
    s = Settings()
    assert s.api_port == 8000


def test_alignment_defaults():
    s = Settings()
    assert s.alignment_batch_size == 5
    assert s.alignment_iterations == 3
