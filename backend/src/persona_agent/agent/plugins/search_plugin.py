"""Search tool — personalised query rewriting for search.

Provides a ``personalized_search_query`` tool function that rewrites
user queries to incorporate known preferences.
"""

from __future__ import annotations

from typing import Annotated

from agent_framework import tool


def create_search_tools(user_context: str) -> list:
    """Create search tool functions bound to the given *user_context*."""

    @tool(description="Rewrite a query to incorporate user preferences for more relevant results.")
    def personalized_search_query(
        original_query: Annotated[str, "The original search query"],
    ) -> str:
        """Rewrite *original_query* using the user's known preferences."""
        return (
            f"Given the user context: {user_context[:500]}\n"
            f"Rewrite this query to better match user preferences: {original_query}"
        )

    return [personalized_search_query]
