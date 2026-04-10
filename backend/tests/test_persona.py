"""Tests for persona management."""

from __future__ import annotations

import pytest

from persona_agent.database import init_db
from persona_agent.persona.persona import DEFAULT_PERSONA, PersonaManager


@pytest.mark.asyncio
async def test_get_persona_creates_default(tmp_db_path):
    """First call for a new user should auto-create v0 with the default prompt."""
    await init_db()
    # Insert user row first
    from persona_agent.database import get_db

    db = await get_db()
    await db.execute(
        "INSERT INTO users (user_id, display_name, created_at, current_persona_version) "
        "VALUES ('u1', '', '2024-01-01', 0)"
    )
    await db.commit()

    mgr = PersonaManager()
    persona = await mgr.get_persona("u1")

    assert len(persona.versions) == 1
    assert persona.versions[0].version == 0
    assert persona.current_prompt == DEFAULT_PERSONA


@pytest.mark.asyncio
async def test_update_persona_increments_version(tmp_db_path):
    """update_persona should create a new version and advance current_version."""
    await init_db()
    from persona_agent.database import get_db

    db = await get_db()
    await db.execute(
        "INSERT INTO users (user_id, display_name, created_at, current_persona_version) "
        "VALUES ('u2', '', '2024-01-01', 0)"
    )
    await db.commit()

    mgr = PersonaManager()
    # Trigger default v0 creation
    await mgr.get_persona("u2")

    v1 = await mgr.update_persona("u2", "Updated prompt v1")
    assert v1.version == 1
    assert v1.prompt == "Updated prompt v1"

    persona = await mgr.get_persona("u2")
    assert persona.current_prompt == "Updated prompt v1"
    assert len(persona.versions) == 2


@pytest.mark.asyncio
async def test_get_current_prompt_returns_latest(tmp_db_path):
    """get_current_prompt should reflect the most recent update."""
    await init_db()
    from persona_agent.database import get_db

    db = await get_db()
    await db.execute(
        "INSERT INTO users (user_id, display_name, created_at, current_persona_version) "
        "VALUES ('u3', '', '2024-01-01', 0)"
    )
    await db.commit()

    mgr = PersonaManager()
    await mgr.get_persona("u3")
    await mgr.update_persona("u3", "prompt A")
    await mgr.update_persona("u3", "prompt B")

    assert await mgr.get_current_prompt("u3") == "prompt B"
