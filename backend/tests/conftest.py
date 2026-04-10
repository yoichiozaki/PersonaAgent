"""Shared pytest fixtures for PersonaAgent tests."""

from __future__ import annotations

import os

import pytest


@pytest.fixture()
async def tmp_db_path(tmp_path, monkeypatch):
    """Provide a temporary database file path.

    Patches the module-level ``settings`` object so that ``get_db``
    connects to the temp file rather than the default path.
    Resets the shared DB connection between tests.
    """
    db_file = str(tmp_path / "test.db")

    import persona_agent.config as cfg
    import persona_agent.database as db_mod

    # Close any existing shared connection
    if db_mod._db_connection is not None:
        try:
            await db_mod._db_connection.close()
        except Exception:
            pass
        db_mod._db_connection = None

    monkeypatch.setattr(cfg.settings, "db_path", db_file)
    yield db_file

    # Cleanup
    if db_mod._db_connection is not None:
        try:
            await db_mod._db_connection.close()
        except Exception:
            pass
        db_mod._db_connection = None
