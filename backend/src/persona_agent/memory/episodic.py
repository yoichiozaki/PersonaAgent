"""Episodic Memory — timestamped interaction records with embedding-based retrieval.

Stores each user interaction as an ``Episode`` (query + response +
timestamp + embedding).  Retrieval is by cosine similarity over the
stored embeddings or by recency.
"""

from __future__ import annotations

import json
from datetime import datetime
from typing import Optional

import numpy as np

from persona_agent.config import settings
from persona_agent.database import get_db
from persona_agent.memory.embeddings import get_embedding
from persona_agent.models import Episode


class EpisodicMemory:
    """Stores and retrieves fine-grained user interaction episodes."""

    async def add_episode(self, episode: Episode) -> None:
        embedding = await get_embedding(episode.query + " " + episode.response)
        episode.embedding = embedding

        db = await get_db()
        await db.execute(
            "INSERT INTO episodes (id, user_id, timestamp, query, response, metadata, embedding) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                episode.id,
                episode.user_id,
                episode.timestamp.isoformat(),
                episode.query,
                episode.response,
                json.dumps(episode.metadata),
                np.array(embedding, dtype=np.float32).tobytes(),
            ),
        )
        await db.commit()

    async def retrieve_similar(self, user_id: str, query: str, k: int | None = None) -> list[Episode]:
        """Retrieve top-K most similar episodes for a user given a query."""
        k = k or settings.episodic_top_k
        query_emb = np.array(await get_embedding(query), dtype=np.float32)

        db = await get_db()
        cursor = await db.execute(
            "SELECT id, user_id, timestamp, query, response, metadata, embedding "
            "FROM episodes WHERE user_id = ?",
            (user_id,),
        )
        rows = await cursor.fetchall()

        if not rows:
            return []

        # Vectorized cosine similarity
        embeddings = []
        valid_rows = []
        for row in rows:
            emb_bytes = row["embedding"]
            if emb_bytes is None:
                continue
            embeddings.append(np.frombuffer(emb_bytes, dtype=np.float32))
            valid_rows.append(row)

        if not embeddings:
            return []

        emb_matrix = np.stack(embeddings)  # (N, D)
        norms = np.linalg.norm(emb_matrix, axis=1, keepdims=True) + 1e-9
        query_norm = np.linalg.norm(query_emb) + 1e-9
        similarities = (emb_matrix @ query_emb) / (norms.squeeze() * query_norm)

        top_indices = np.argsort(similarities)[::-1][:k]
        results = []
        for idx in top_indices:
            row = valid_rows[idx]
            results.append(Episode(
                id=row["id"],
                user_id=row["user_id"],
                timestamp=datetime.fromisoformat(row["timestamp"]),
                query=row["query"],
                response=row["response"],
                metadata=json.loads(row["metadata"]),
            ))
        return results

    async def get_recent(self, user_id: str, n: int) -> list[Episode]:
        """Retrieve the N most recent episodes for a user."""
        db = await get_db()
        cursor = await db.execute(
            "SELECT id, user_id, timestamp, query, response, metadata "
            "FROM episodes WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?",
            (user_id, n),
        )
        rows = await cursor.fetchall()

        return [
            Episode(
                id=row["id"],
                user_id=row["user_id"],
                timestamp=datetime.fromisoformat(row["timestamp"]),
                query=row["query"],
                response=row["response"],
                metadata=json.loads(row["metadata"]),
            )
            for row in rows
        ]

    async def get_count(self, user_id: str) -> int:
        db = await get_db()
        cursor = await db.execute("SELECT COUNT(*) as cnt FROM episodes WHERE user_id = ?", (user_id,))
        row = await cursor.fetchone()
        return row["cnt"]

    async def get_all(self, user_id: str) -> list[Episode]:
        """Retrieve all episodes for a user (for profile building)."""
        db = await get_db()
        cursor = await db.execute(
            "SELECT id, user_id, timestamp, query, response, metadata "
            "FROM episodes WHERE user_id = ? ORDER BY timestamp ASC",
            (user_id,),
        )
        rows = await cursor.fetchall()

        return [
            Episode(
                id=row["id"],
                user_id=row["user_id"],
                timestamp=datetime.fromisoformat(row["timestamp"]),
                query=row["query"],
                response=row["response"],
                metadata=json.loads(row["metadata"]),
            )
            for row in rows
        ]
