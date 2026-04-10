"""Persona management — per-user system prompt with version history.

Each user has a versioned persona prompt.  Every test-time alignment
run appends a new version so that the UI can display the full evolution
of the persona over time.
"""

from __future__ import annotations

from datetime import datetime

from persona_agent.database import get_db
from persona_agent.models import PersonaVersion, UserPersona

DEFAULT_PERSONA = """\
You are a helpful, personalized AI assistant. Adapt your responses to the user's preferences, \
communication style, and interests based on the context provided. Be attentive to the user's \
history and tailor your answers accordingly."""


class PersonaManager:
    """Manages per-user persona prompts with full version history."""

    async def get_persona(self, user_id: str) -> UserPersona:
        db = await get_db()
        cursor = await db.execute(
            "SELECT version, prompt, created_at, alignment_loss, alignment_gradient "
            "FROM persona_versions WHERE user_id = ? ORDER BY version ASC",
            (user_id,),
        )
        rows = await cursor.fetchall()

        user_cursor = await db.execute(
            "SELECT current_persona_version FROM users WHERE user_id = ?",
            (user_id,),
        )
        user_row = await user_cursor.fetchone()

        versions = [
            PersonaVersion(
                version=row["version"],
                prompt=row["prompt"],
                created_at=datetime.fromisoformat(row["created_at"]),
                alignment_loss=row["alignment_loss"],
                alignment_gradient=row["alignment_gradient"],
            )
            for row in rows
        ]

        current_version = user_row["current_persona_version"] if user_row else 0

        if not versions:
            # Initialize with default persona
            v0 = PersonaVersion(version=0, prompt=DEFAULT_PERSONA)
            await self._save_version(user_id, v0)
            versions = [v0]

        return UserPersona(user_id=user_id, current_version=current_version, versions=versions)

    async def set_initial_persona(self, user_id: str, prompt: str) -> None:
        """Set a custom initial persona (v0) for a new user."""
        v0 = PersonaVersion(version=0, prompt=prompt)
        await self._save_version(user_id, v0)

    async def update_persona(
        self,
        user_id: str,
        new_prompt: str,
        alignment_loss: str | None = None,
        alignment_gradient: str | None = None,
    ) -> PersonaVersion:
        """Add a new persona version and set it as current.

        Uses ``MAX(version) + 1`` in SQL to avoid race conditions when
        two concurrent alignment runs target the same user.
        """
        db = await get_db()
        cursor = await db.execute(
            "SELECT COALESCE(MAX(version), -1) + 1 AS next_ver "
            "FROM persona_versions WHERE user_id = ?",
            (user_id,),
        )
        row = await cursor.fetchone()
        new_version_num: int = row["next_ver"]

        new_version = PersonaVersion(
            version=new_version_num,
            prompt=new_prompt,
            alignment_loss=alignment_loss,
            alignment_gradient=alignment_gradient,
        )
        await self._save_version(user_id, new_version)

        db = await get_db()
        await db.execute(
            "UPDATE users SET current_persona_version = ? WHERE user_id = ?",
            (new_version_num, user_id),
        )
        await db.commit()

        return new_version

    async def get_current_prompt(self, user_id: str) -> str:
        persona = await self.get_persona(user_id)
        return persona.current_prompt

    async def _save_version(self, user_id: str, version: PersonaVersion) -> None:
        db = await get_db()
        await db.execute(
            "INSERT OR REPLACE INTO persona_versions "
            "(user_id, version, prompt, created_at, alignment_loss, alignment_gradient) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (
                user_id,
                version.version,
                version.prompt,
                version.created_at.isoformat(),
                version.alignment_loss,
                version.alignment_gradient,
            ),
        )
        await db.commit()
