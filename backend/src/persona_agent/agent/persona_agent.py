"""PersonaAgent — the main orchestrator built on the Microsoft Agent Framework.

This module wires together the three PersonaAgent pillars:

* **Persona** — a per-user system prompt that is continuously refined.
* **Personalised Memory** — episodic + semantic memory for context.
* **Personalised Actions** — tool functions exposed to the agent.

An ``Agent`` is created per-request with the user's current persona as
its ``instructions``.  Conversation state is managed through
``AgentSession`` so that multi-turn context is preserved.
"""

from __future__ import annotations

import logging
from typing import Any

from agent_framework import Agent, AgentSession

from persona_agent.agent.plugins.memory_plugin import create_memory_tools
from persona_agent.agent.plugins.reasoning_plugin import create_reasoning_tools
from persona_agent.agent.plugins.search_plugin import create_search_tools
from persona_agent.memory.manager import MemoryManager
from persona_agent.models import ChatResponse
from persona_agent.persona.alignment import AlignmentResult, TestTimeAligner
from persona_agent.persona.persona import PersonaManager

logger = logging.getLogger(__name__)


class PersonaAgentService:
    """High-level service that exposes the PersonaAgent to the API layer.

    Internally it creates an ``Agent`` for every incoming message,
    injects the user-specific persona + memory context as
    ``instructions``, and attaches personalised tool functions.

    Args:
        chat_client: The LLM chat client (shared across all agents).
        memory_manager: Provides access to episodic/semantic memory.
        persona_manager: Reads/writes per-user persona prompts.
    """

    def __init__(
        self,
        chat_client: Any,
        memory_manager: MemoryManager,
        persona_manager: PersonaManager,
    ) -> None:
        self._chat_client = chat_client
        self._memory = memory_manager
        self._persona = persona_manager
        self._aligner = TestTimeAligner(chat_client, memory_manager, persona_manager)
        # Per-user conversation sessions (user_id -> AgentSession)
        self._sessions: dict[str, AgentSession] = {}

    async def chat(self, user_id: str, message: str) -> ChatResponse:
        """Process a user message through the personalised agent pipeline.

        Steps:
            1. Retrieve episodic + semantic memory context.
            2. Load current persona prompt.
            3. Build an ``Agent`` with personalised tools.
            4. Invoke the agent via ``AgentSession`` for multi-turn.
            5. Record the interaction in episodic memory.

        Args:
            user_id: Unique user identifier.
            message: The user's message text.

        Returns:
            A ``ChatResponse`` containing the agent reply and metadata.
        """
        # 1. Memory context
        memory_ctx = await self._memory.get_context(user_id, message)

        # 2. Persona
        persona_prompt = await self._persona.get_current_prompt(user_id)
        persona = await self._persona.get_persona(user_id)

        # 3. Build agent with personalised tools
        agent = self._create_agent(persona_prompt, memory_ctx.format_for_prompt(), user_id)

        # 4. Get or create session for this user
        session = self._sessions.get(user_id)
        if session is None:
            session = agent.create_session()
            self._sessions[user_id] = session

        response = await agent.run(message, session=session)
        response_text = response.text

        # 5. Record the interaction
        await self._memory.record_interaction(user_id, message, response_text)
        await self._persist_chat_message(user_id, "user", message)
        await self._persist_chat_message(user_id, "assistant", response_text)

        return ChatResponse(
            user_id=user_id,
            message=response_text,
            persona_version=persona.current_version,
            episodic_memories_used=len(memory_ctx.episodic_memories),
        )

    async def run_alignment(
        self,
        user_id: str,
        batch_size: int | None = None,
        iterations: int | None = None,
        on_progress=None,
    ) -> AlignmentResult:
        """Trigger test-time persona alignment for *user_id*.

        Delegates to ``TestTimeAligner.align``.
        """
        return await self._aligner.align(
            user_id, batch_size=batch_size, iterations=iterations, on_progress=on_progress
        )

    def reset_session(self, user_id: str) -> None:
        """Discard the conversation session for *user_id*."""
        self._sessions.pop(user_id, None)

    # -- private helpers ---------------------------------------------

    def _create_agent(
        self,
        persona_prompt: str,
        memory_context: str,
        user_id: str,
    ) -> Agent:
        """Create an ``Agent`` configured for *user_id*."""
        tools = [
            *create_memory_tools(self._memory, user_id),
            *create_search_tools(memory_context),
            *create_reasoning_tools(memory_context),
        ]

        instructions = (
            f"{persona_prompt}\n\n"
            f"--- Personalised Context ---\n"
            f"{memory_context}\n\n"
            f"--- Tool Usage ---\n"
            "Use the available tools when appropriate:\n"
            "• retrieve_memories — search past interactions for context\n"
            "• get_user_profile — retrieve the user's consolidated profile\n"
            "• personalized_search_query — rewrite queries with user preferences\n"
            "• reason_with_context — reason about topics using user context\n\n"
            "Respond naturally and in a personalised manner."
        )

        return Agent(
            client=self._chat_client,
            name="PersonaAgent",
            instructions=instructions,
            tools=tools,
        )

    @staticmethod
    async def _persist_chat_message(user_id: str, role: str, content: str) -> None:
        """Persist a chat message to the ``chat_history`` table."""
        from datetime import UTC, datetime

        from persona_agent.database import get_db

        db = await get_db()
        await db.execute(
            "INSERT INTO chat_history (user_id, role, content, timestamp) "
            "VALUES (?, ?, ?, ?)",
            (user_id, role, content, datetime.now(UTC).isoformat()),
        )
        await db.commit()
