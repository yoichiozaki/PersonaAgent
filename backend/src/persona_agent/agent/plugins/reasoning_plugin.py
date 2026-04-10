"""Reasoning tool — personalised chain-of-thought reasoning.

Provides a ``reason_with_context`` tool function that encourages the
agent to perform step-by-step reasoning while taking the user's
preferences and history into account.
"""

from __future__ import annotations

from typing import Annotated

from agent_framework import tool


def create_reasoning_tools(user_context: str) -> list:
    """Create reasoning tool functions bound to the given *user_context*."""

    @tool(description="Perform reasoning about a topic considering the user's known preferences and history.")
    def reason_with_context(
        topic: Annotated[str, "The topic or question to reason about"],
    ) -> str:
        """Reason step-by-step about *topic* using user context."""
        return (
            f"Consider the following user context:\n{user_context[:500]}\n\n"
            f"Now reason step-by-step about: {topic}\n"
            f"Take the user's preferences and history into account in your reasoning."
        )

    return [reason_with_context]
