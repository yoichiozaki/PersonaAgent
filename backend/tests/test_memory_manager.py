"""Tests for the memory manager and MemoryContext."""

from __future__ import annotations

import pytest

pytest.importorskip("agent_framework", reason="agent-framework not installed")

from persona_agent.memory.manager import MemoryContext
from persona_agent.models import Episode, SemanticProfile


def test_memory_context_format_empty():
    """Empty context should return a fallback string."""
    ctx = MemoryContext(episodic_memories=[], semantic_profile=None)
    assert ctx.format_for_prompt() == "No prior context available."


def test_memory_context_format_with_profile():
    profile = SemanticProfile(user_id="u", profile_text="Likes Python", episode_count=1)
    ctx = MemoryContext(episodic_memories=[], semantic_profile=profile)
    result = ctx.format_for_prompt()
    assert "Likes Python" in result
    assert "User Profile" in result


def test_memory_context_format_with_episodes():
    ep = Episode(user_id="u", query="Hello", response="Hi there!")
    ctx = MemoryContext(episodic_memories=[ep], semantic_profile=None)
    result = ctx.format_for_prompt()
    assert "Hello" in result
    assert "Hi there!" in result
    assert "Relevant Past Interactions" in result


def test_memory_context_format_full():
    profile = SemanticProfile(user_id="u", profile_text="Profile text", episode_count=1)
    ep = Episode(user_id="u", query="Q", response="A")
    ctx = MemoryContext(episodic_memories=[ep], semantic_profile=profile)
    result = ctx.format_for_prompt()
    assert "Profile text" in result
    assert "Q" in result
