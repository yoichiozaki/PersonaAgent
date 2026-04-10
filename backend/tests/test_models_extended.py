"""Tests for the PersonaAgent data models (extended)."""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from persona_agent.models import (
    ChatRequest,
    ChatResponse,
    Episode,
    EvalPrediction,
    EvalResult,
    EvalSample,
    PersonaVersion,
    SemanticProfile,
    UserInfo,
    UserPersona,
)


# ---------- Episode ----------

def test_episode_auto_id():
    """Each Episode should get a unique auto-generated id."""
    e1 = Episode(user_id="u", query="q", response="r")
    e2 = Episode(user_id="u", query="q", response="r")
    assert e1.id != e2.id


def test_episode_default_metadata():
    e = Episode(user_id="u", query="q", response="r")
    assert e.metadata == {}


# ---------- UserPersona ----------

def test_persona_version_lookup():
    """current_prompt should match by version number, not list index."""
    versions = [
        PersonaVersion(version=0, prompt="v0"),
        PersonaVersion(version=1, prompt="v1"),
        PersonaVersion(version=2, prompt="v2"),
    ]
    persona = UserPersona(user_id="u", current_version=2, versions=versions)
    assert persona.current_prompt == "v2"


def test_persona_fallback_on_mismatch():
    """If current_version doesn't match any version, fallback to last."""
    versions = [PersonaVersion(version=0, prompt="v0")]
    persona = UserPersona(user_id="u", current_version=99, versions=versions)
    assert persona.current_prompt == "v0"


# ---------- ChatRequest validation ----------

def test_chat_request_valid():
    req = ChatRequest(user_id="alice", message="Hello!")
    assert req.user_id == "alice"


def test_chat_request_rejects_empty_user_id():
    with pytest.raises(ValidationError):
        ChatRequest(user_id="", message="Hi")


def test_chat_request_rejects_special_chars_in_user_id():
    with pytest.raises(ValidationError):
        ChatRequest(user_id="user/../../etc", message="Hi")


def test_chat_request_rejects_too_long_message():
    with pytest.raises(ValidationError):
        ChatRequest(user_id="u1", message="x" * 32_001)


# ---------- EvalSample / EvalPrediction ----------

def test_eval_sample_default_profile():
    s = EvalSample(id="1", input="text", output="label")
    assert s.profile == []


def test_eval_result_metrics():
    r = EvalResult(task="T", method="M", metrics={"acc": 0.9}, sample_count=10)
    assert r.metrics["acc"] == 0.9


# ---------- SemanticProfile ----------

def test_semantic_profile_fields():
    p = SemanticProfile(user_id="u", profile_text="likes cats", episode_count=5)
    assert p.user_id == "u"
    assert "cats" in p.profile_text


# ---------- UserInfo ----------

def test_user_info_defaults():
    u = UserInfo(user_id="u1")
    assert u.display_name == ""
    assert u.episode_count == 0
    assert u.persona_version == 0
