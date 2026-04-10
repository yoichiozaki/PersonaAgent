"""Pydantic data models shared across all PersonaAgent modules.

Defines the domain objects for memory, persona versioning, chat,
evaluation, and user management.  All models derive from
``pydantic.BaseModel`` for automatic (de)serialisation.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Optional

from pydantic import BaseModel, Field


# ---------- Memory ----------

class Episode(BaseModel):
    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    user_id: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(UTC))
    query: str
    response: str
    metadata: dict = Field(default_factory=dict)
    embedding: Optional[list[float]] = None


class SemanticProfile(BaseModel):
    user_id: str
    profile_text: str
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    episode_count: int = 0


# ---------- Persona ----------

class PersonaVersion(BaseModel):
    version: int
    prompt: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    alignment_loss: Optional[str] = None
    alignment_gradient: Optional[str] = None


class UserPersona(BaseModel):
    user_id: str
    current_version: int = 0
    versions: list[PersonaVersion] = Field(default_factory=list)

    @property
    def current_prompt(self) -> str:
        """Return the prompt text for the active persona version."""
        if not self.versions:
            return ""
        for v in self.versions:
            if v.version == self.current_version:
                return v.prompt
        # Fallback to the last version if the index is inconsistent
        return self.versions[-1].prompt


# ---------- Chat ----------

class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(UTC))


class ChatRequest(BaseModel):
    """Incoming chat message from a user."""

    user_id: str = Field(min_length=1, max_length=128, pattern=r"^[a-zA-Z0-9_.-]+$")
    message: str = Field(min_length=1, max_length=32_000)


class ChatResponse(BaseModel):
    user_id: str
    message: str
    persona_version: int
    episodic_memories_used: int


# ---------- Evaluation ----------

class EvalSample(BaseModel):
    id: str
    input: str
    output: str  # gold label
    profile: list[dict] = Field(default_factory=list)


class EvalPrediction(BaseModel):
    id: str
    output: str


class EvalResult(BaseModel):
    task: str
    method: str
    metrics: dict[str, float]
    sample_count: int
    predictions: list[EvalPrediction] = Field(default_factory=list)


# ---------- Users ----------

class UserInfo(BaseModel):
    user_id: str
    display_name: str = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    episode_count: int = 0
    persona_version: int = 0
