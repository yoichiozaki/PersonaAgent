"""SQLite database initialisation and access layer.

Provides a thin async wrapper around *aiosqlite*.  The schema is
created lazily on first ``init_db()`` call (idempotent via
``CREATE … IF NOT EXISTS``).
"""

from __future__ import annotations

import json
from pathlib import Path

import aiosqlite

from persona_agent.config import settings

_SCHEMA = """
CREATE TABLE IF NOT EXISTS episodes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    query TEXT NOT NULL,
    response TEXT NOT NULL,
    metadata TEXT NOT NULL DEFAULT '{}',
    embedding BLOB
);
CREATE INDEX IF NOT EXISTS idx_episodes_user ON episodes(user_id);

CREATE TABLE IF NOT EXISTS semantic_profiles (
    user_id TEXT PRIMARY KEY,
    profile_text TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    episode_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS persona_versions (
    user_id TEXT NOT NULL,
    version INTEGER NOT NULL,
    prompt TEXT NOT NULL,
    created_at TEXT NOT NULL,
    alignment_loss TEXT,
    alignment_gradient TEXT,
    PRIMARY KEY (user_id, version)
);

CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    current_persona_version INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS chat_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_chat_user ON chat_history(user_id);

CREATE TABLE IF NOT EXISTS eval_runs (
    id TEXT PRIMARY KEY,
    task TEXT NOT NULL,
    method TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    metrics TEXT,
    sample_count INTEGER NOT NULL DEFAULT 0,
    completed_count INTEGER NOT NULL DEFAULT 0,
    current_step TEXT,
    created_at TEXT NOT NULL,
    completed_at TEXT
);
"""


_db_connection: aiosqlite.Connection | None = None


async def get_db() -> aiosqlite.Connection:
    global _db_connection
    if _db_connection is None:
        db_path = Path(settings.db_path)
        _db_connection = await aiosqlite.connect(str(db_path))
        _db_connection.row_factory = aiosqlite.Row
        await _db_connection.execute("PRAGMA journal_mode=WAL")
    return _db_connection


async def init_db() -> None:
    db = await get_db()
    await db.executescript(_SCHEMA)
    await db.commit()
