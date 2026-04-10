"""Memory tools — functions for episodic / semantic memory access.

Exposes ``retrieve_memories`` and ``get_user_profile`` as tools that
the ``Agent`` can invoke via the Microsoft Agent Framework's automatic
function-calling mechanism.  Uses plain ``async def`` functions bound
to a specific user's memory manager instance.
"""

from __future__ import annotations

from typing import Annotated

from agent_framework import tool

from persona_agent.memory.manager import MemoryManager


def create_memory_tools(memory_manager: MemoryManager, user_id: str) -> list:
    """Create memory tool functions bound to *user_id*.

    Returns a list of callables suitable for ``Agent(tools=[...])``.
    """

    @tool(description="Retrieve relevant past interactions for the current query.")
    async def retrieve_memories(
        query: Annotated[str, "The query to search memories for"],
        top_k: Annotated[int, "Number of memories to retrieve"] = 5,
    ) -> str:
        """Search episodic memory for interactions relevant to *query*."""
        episodes = await memory_manager.episodic.retrieve_similar(user_id, query, k=top_k)
        if not episodes:
            return "No relevant past interactions found."
        lines = []
        for ep in episodes:
            lines.append(f"[{ep.timestamp.strftime('%Y-%m-%d')}] User: {ep.query} → Assistant: {ep.response}")
        return "\n".join(lines)

    @tool(description="Get the user's profile summary.")
    async def get_user_profile() -> str:
        """Return the consolidated semantic profile for the user."""
        profile = await memory_manager.semantic.get_profile(user_id)
        if profile is None:
            return "No user profile available yet."
        return profile.profile_text

    return [retrieve_memories, get_user_profile]
