"""Tests for database initialisation and access."""

from __future__ import annotations

import pytest

from persona_agent.database import get_db, init_db


@pytest.mark.asyncio
async def test_init_db_creates_tables(tmp_db_path):
    """init_db should create all expected tables."""
    await init_db()
    db = await get_db()
    cursor = await db.execute(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    )
    tables = {row["name"] for row in await cursor.fetchall()}
    expected = {"episodes", "semantic_profiles", "persona_versions", "users", "chat_history", "eval_runs"}
    assert expected.issubset(tables)


@pytest.mark.asyncio
async def test_init_db_is_idempotent(tmp_db_path):
    """Calling init_db twice should not raise."""
    await init_db()
    await init_db()


@pytest.mark.asyncio
async def test_get_db_returns_row_factory(tmp_db_path):
    """Connections should use Row factory for dict-like access."""
    await init_db()
    db = await get_db()
    await db.execute("INSERT INTO users (user_id, display_name, created_at, current_persona_version) VALUES ('u1', 'Test', '2024-01-01', 0)")
    await db.commit()
    cursor = await db.execute("SELECT user_id FROM users WHERE user_id = 'u1'")
    row = await cursor.fetchone()
    assert row["user_id"] == "u1"
