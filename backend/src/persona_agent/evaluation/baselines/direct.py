"""Direct Prompting baseline — vanilla LLM without any personalisation.

Creates a stateless ``Agent`` per prediction that receives only the
task instructions and the raw input — no user profile data.
"""

from __future__ import annotations

from typing import Any

from agent_framework import Agent

from persona_agent.evaluation.tasks import TaskConfig


class DirectBaseline:
    """Non-personalised direct-prompting baseline.

    Args:
        chat_client: Shared LLM chat client.
    """

    def __init__(self, chat_client: Any) -> None:
        self._chat = chat_client

    async def predict(self, task_config: TaskConfig, input_text: str, profile: list[dict]) -> str:
        """Generate a prediction using only the task instruction and input.

        The *profile* argument is accepted for interface compatibility but
        intentionally ignored.
        """
        agent = Agent(
            client=self._chat,
            name="DirectAgent",
            instructions=task_config.system_prompt,
        )
        resp = await agent.run(task_config.format_input(input_text))
        return resp.text.strip() if resp else ""
