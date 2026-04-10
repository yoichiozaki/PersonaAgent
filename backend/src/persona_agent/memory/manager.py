"""Memory Manager — unified interface for episodic + semantic memory.

Acts as the single entry point for retrieving aggregated memory context
and recording new interactions.
"""

from __future__ import annotations

from dataclasses import dataclass

from persona_agent.config import settings
from persona_agent.memory.episodic import EpisodicMemory
from persona_agent.memory.semantic import SemanticMemory
from persona_agent.models import Episode, SemanticProfile


@dataclass
class MemoryContext:
    """Aggregated memory context for a user query."""

    episodic_memories: list[Episode]
    semantic_profile: SemanticProfile | None

    def format_for_prompt(self) -> str:
        parts: list[str] = []

        if self.semantic_profile and self.semantic_profile.profile_text:
            parts.append(f"## User Profile\n{self.semantic_profile.profile_text}")

        if self.episodic_memories:
            mem_lines = []
            for ep in self.episodic_memories:
                mem_lines.append(f"- [{ep.timestamp.strftime('%Y-%m-%d %H:%M')}] Q: {ep.query} → A: {ep.response}")
            parts.append("## Relevant Past Interactions\n" + "\n".join(mem_lines))

        return "\n\n".join(parts) if parts else "No prior context available."


class MemoryManager:
    """Orchestrates episodic and semantic memory for user queries."""

    def __init__(self, episodic: EpisodicMemory, semantic: SemanticMemory):
        self.episodic = episodic
        self.semantic = semantic

    async def get_context(self, user_id: str, query: str, top_k: int | None = None) -> MemoryContext:
        """Retrieve combined memory context for a user query."""
        episodic_memories = await self.episodic.retrieve_similar(user_id, query, k=top_k)
        semantic_profile = await self.semantic.maybe_rebuild(user_id, settings.semantic_rebuild_interval)
        return MemoryContext(episodic_memories=episodic_memories, semantic_profile=semantic_profile)

    async def record_interaction(self, user_id: str, query: str, response: str, metadata: dict | None = None) -> None:
        """Record a new interaction as an episode and potentially rebuild profile."""
        episode = Episode(user_id=user_id, query=query, response=response, metadata=metadata or {})
        await self.episodic.add_episode(episode)
