"""RAG baseline — Retrieval-Augmented Generation with top-K profile items.

Retrieves the *K* most relevant profile items (by embedding similarity)
and prepends them to the prompt before invoking an ``Agent``.
"""

from __future__ import annotations

import numpy as np

from typing import Any

from agent_framework import Agent

from persona_agent.evaluation.tasks import TaskConfig
from persona_agent.memory.embeddings import get_embedding, get_embeddings_batch


class RAGBaseline:
    """RAG baseline that augments the prompt with top-K retrieved profile items.

    Args:
        chat_client: Shared LLM chat client.
        top_k: Number of profile items to retrieve.
    """

    def __init__(self, chat_client: Any, top_k: int = 4) -> None:
        self._chat = chat_client
        self._top_k = top_k

    async def predict(self, task_config: TaskConfig, input_text: str, profile: list[dict]) -> str:
        """Generate a prediction with the top-K retrieved profile items appended.

        Falls back to direct prompting when *profile* is empty.
        """
        if not profile:
            agent = Agent(
                client=self._chat,
                name="RAGAgent",
                instructions=task_config.system_prompt,
            )
            resp = await agent.run(task_config.format_input(input_text))
            return resp.text.strip() if resp else ""

        retrieved = await self._retrieve_top_k(input_text, profile, task_config)
        profile_text = "\n".join(f"- {item}" for item in retrieved)
        augmented_input = (
            f"User's relevant history:\n{profile_text}\n\n"
            f"Based on the above user information, {task_config.format_input(input_text)}"
        )

        agent = Agent(
            client=self._chat,
            name="RAGAgent",
            instructions=task_config.system_prompt,
        )
        resp = await agent.run(augmented_input)
        return resp.text.strip() if resp else ""

    async def _retrieve_top_k(
        self, query: str, profile: list[dict], task_config: TaskConfig
    ) -> list[str]:
        """Retrieve top-K profile items by embedding similarity."""
        profile_texts = [task_config.format_profile_item(item) for item in profile]
        if not profile_texts:
            return []

        query_emb = np.array(await get_embedding(query), dtype=np.float32)
        profile_embs = np.array(await get_embeddings_batch(profile_texts), dtype=np.float32)

        similarities = profile_embs @ query_emb / (
            np.linalg.norm(profile_embs, axis=1) * np.linalg.norm(query_emb) + 1e-9
        )
        top_indices = np.argsort(similarities)[::-1][: self._top_k]
        return [profile_texts[i] for i in top_indices]
