"""ReAct baseline — agent with tools but no persona or personalised memory.

Uses an ``Agent`` with a ``search_profile`` tool so the agent can
reason step-by-step (ReAct pattern), but no personalised memory or
iteratively-optimised persona is provided.
"""

from __future__ import annotations

from typing import Annotated, Any

from agent_framework import Agent, tool

from persona_agent.evaluation.tasks import TaskConfig


def _create_profile_search_tool(profile: list[dict], task_config: TaskConfig):
    """Create a simple keyword-based profile search tool.

    Uses simple keyword matching — intentionally unsophisticated so the
    baseline stays generic.
    """
    items = [task_config.format_profile_item(item) for item in profile]

    @tool(description="Search the user's profile for relevant items.")
    def search_profile(
        query: Annotated[str, "Search query to find relevant profile items"],
    ) -> str:
        """Return profile items whose text matches any query keyword."""
        query_lower = query.lower()
        matches = [item for item in items if any(w in item.lower() for w in query_lower.split())]
        if not matches:
            matches = items[:4]
        return "\n".join(f"- {m}" for m in matches[:4])

    return search_profile


class ReActBaseline:
    """Generic ReAct agent baseline with tool access but no personalisation.

    Args:
        chat_client: Shared LLM chat client.
    """

    def __init__(self, chat_client: Any) -> None:
        self._chat = chat_client

    async def predict(self, task_config: TaskConfig, input_text: str, profile: list[dict]) -> str:
        """Generate a prediction using a tool-augmented agent (ReAct style)."""
        search_tool = _create_profile_search_tool(profile, task_config)

        agent = Agent(
            client=self._chat,
            name="ReActAgent",
            instructions=(
                f"{task_config.system_prompt}\n\n"
                "You can use the search_profile tool to find relevant user "
                "information.  Think step-by-step: first identify what "
                "information you need, search the profile, then provide "
                "your answer."
            ),
            tools=[search_tool],
        )

        response = await agent.run(task_config.format_input(input_text))
        return response.text.strip() if response else ""
