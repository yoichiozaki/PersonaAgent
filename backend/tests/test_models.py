"""Tests for data models."""

from persona_agent.models import Episode, PersonaVersion, UserPersona


def test_episode_creation():
    ep = Episode(user_id="u1", query="hello", response="hi")
    assert ep.user_id == "u1"
    assert ep.query == "hello"
    assert ep.id  # auto-generated


def test_persona_current_prompt():
    v0 = PersonaVersion(version=0, prompt="Be helpful.")
    v1 = PersonaVersion(version=1, prompt="Be very helpful and detailed.")
    persona = UserPersona(user_id="u1", current_version=1, versions=[v0, v1])
    assert persona.current_prompt == "Be very helpful and detailed."


def test_persona_empty_versions():
    persona = UserPersona(user_id="u1", current_version=0, versions=[])
    assert persona.current_prompt == ""
