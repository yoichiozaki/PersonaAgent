"""Test-Time Alignment Engine — the paper's core innovation.

Implements the *textual gradient descent* loop that optimises per-user
persona prompts at inference time **without** any model fine-tuning:

1. **Simulate** — Replay the latest *n* interactions using the current
   persona via a dedicated ``SimulationAgent``.
2. **Loss** — An ``EvaluationAgent`` compares the simulated responses
   with the ground-truth (actual user) responses and emits a structured
   *textual loss* describing the discrepancies.
3. **Gradient** — A ``GradientAgent`` converts the textual loss into
   concrete persona-update instructions.
4. **Rewrite** — A ``RewriteAgent`` applies the gradient to produce an
   updated persona prompt.
5. **Iterate** for a configurable number of rounds.

All four agents are created with the **Microsoft Agent Framework**
(``Agent``) so they benefit from tool-augmented reasoning
and standardised lifecycle management.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import Any, Callable, Awaitable

from agent_framework import Agent

from persona_agent.config import settings
from persona_agent.memory.manager import MemoryManager
from persona_agent.models import Episode
from persona_agent.persona.persona import PersonaManager
from persona_agent.persona.prompts import (
    GRADIENT_SYSTEM,
    GRADIENT_USER,
    LOSS_SYSTEM,
    LOSS_USER,
    REWRITE_SYSTEM,
    REWRITE_USER,
    SIMULATE_SYSTEM,
    SIMULATE_USER,
)

logger = logging.getLogger(__name__)


@dataclass
class AlignmentStep:
    """Snapshot of one iteration of the alignment loop.

    Attributes:
        iteration: 1-based iteration index.
        textual_loss: Natural-language description of discrepancies.
        gradient: Concrete update instructions derived from the loss.
        new_persona: The rewritten persona prompt for this iteration.
    """

    iteration: int
    textual_loss: str
    gradient: str
    new_persona: str


@dataclass
class AlignmentResult:
    """Aggregated result of a complete alignment run.

    Attributes:
        user_id: Target user identifier.
        steps: Per-iteration details.
        initial_persona: Persona prompt before alignment.
        final_persona: Persona prompt after all iterations.
    """

    user_id: str
    steps: list[AlignmentStep] = field(default_factory=list)
    initial_persona: str = ""
    final_persona: str = ""


class TestTimeAligner:
    """Performs test-time persona optimisation via textual gradient descent.

    Each step of the optimisation loop is delegated to a specialised
    ``Agent`` so that the implementation naturally maps
    onto the Microsoft Agent Framework.

    Args:
        chat_service: The LLM backend used by all sub-agents.
        memory_manager: Provides episodic/semantic memory access.
        persona_manager: Reads and persists persona versions.
    """

    def __init__(
        self,
        chat_service: Any,
        memory_manager: MemoryManager,
        persona_manager: PersonaManager,
    ) -> None:
        self._chat = chat_service
        self._memory = memory_manager
        self._persona = persona_manager

    # -- public API --------------------------------------------------

    async def align(
        self,
        user_id: str,
        batch_size: int | None = None,
        iterations: int | None = None,
        on_progress: Any | None = None,
    ) -> AlignmentResult:
        """Run the full test-time alignment loop for a user.

        Args:
            user_id: The user whose persona should be aligned.
            batch_size: How many recent interactions to replay
                (defaults to ``settings.alignment_batch_size``).
            iterations: Number of gradient-descent rounds
                (defaults to ``settings.alignment_iterations``).

        Returns:
            An ``AlignmentResult`` containing every intermediate step.
        """
        batch_size = batch_size or settings.alignment_batch_size
        iterations = iterations or settings.alignment_iterations

        recent_episodes = await self._memory.episodic.get_recent(user_id, batch_size)
        if not recent_episodes:
            logger.info("No episodes for user %s, skipping alignment", user_id)
            persona = await self._persona.get_persona(user_id)
            return AlignmentResult(
                user_id=user_id,
                initial_persona=persona.current_prompt,
                final_persona=persona.current_prompt,
            )

        # Reverse to chronological order (get_recent returns newest-first)
        recent_episodes = list(reversed(recent_episodes))

        initial_persona = await self._persona.get_current_prompt(user_id)
        current_persona = initial_persona
        result = AlignmentResult(user_id=user_id, initial_persona=initial_persona)

        for i in range(iterations):
            logger.info("Alignment iteration %d/%d for user %s", i + 1, iterations, user_id)

            if on_progress:
                await on_progress(i + 1, iterations, "simulate", f"Iteration {i+1}/{iterations}: Simulating responses...")
            simulated = await self._simulate_batch(user_id, current_persona, recent_episodes)

            if on_progress:
                await on_progress(i + 1, iterations, "loss", f"Iteration {i+1}/{iterations}: Computing textual loss...")
            textual_loss = await self._compute_loss(recent_episodes, simulated)

            if on_progress:
                await on_progress(i + 1, iterations, "gradient", f"Iteration {i+1}/{iterations}: Computing gradient...")
            gradient = await self._compute_gradient(current_persona, textual_loss)

            if on_progress:
                await on_progress(i + 1, iterations, "rewrite", f"Iteration {i+1}/{iterations}: Rewriting persona...")
            new_persona = await self._rewrite_persona(current_persona, gradient)

            result.steps.append(
                AlignmentStep(
                    iteration=i + 1,
                    textual_loss=textual_loss,
                    gradient=gradient,
                    new_persona=new_persona,
                )
            )

            await self._persona.update_persona(
                user_id,
                new_persona,
                alignment_loss=textual_loss,
                alignment_gradient=gradient,
            )
            current_persona = new_persona

        result.final_persona = current_persona
        return result

    # -- private helpers (each uses its own Agent) --------------------

    async def _simulate_batch(
        self, user_id: str, persona_prompt: str, episodes: list[Episode]
    ) -> list[str]:
        """Simulate agent responses for *episodes* using *persona_prompt*."""
        import asyncio

        async def sim_one(ep: Episode) -> str:
            memory_ctx = await self._memory.get_context(user_id, ep.query)
            agent = Agent(
                client=self._chat,
                name="SimulationAgent",
                instructions=SIMULATE_SYSTEM.format(
                    persona_prompt=persona_prompt,
                    memory_context=memory_ctx.format_for_prompt(),
                ),
            )
            resp = await agent.run(SIMULATE_USER.format(query=ep.query))
            return resp.text if resp else ""

        return list(await asyncio.gather(*(sim_one(ep) for ep in episodes)))

    async def _compute_loss(self, episodes: list[Episode], simulated: list[str]) -> str:
        """Compute the textual loss by comparing simulated vs. actual responses."""
        pairs = "\n---\n".join(
            f"Query: {ep.query}\nGround-truth response: {ep.response}\nSimulated response: {sim}"
            for ep, sim in zip(episodes, simulated)
        )
        agent = Agent(
            client=self._chat,
            name="EvaluationAgent",
            instructions=LOSS_SYSTEM,
        )
        resp = await agent.run(
            LOSS_USER.format(n=len(episodes), interaction_pairs=pairs),
        )
        return resp.text if resp else "Could not compute loss."

    async def _compute_gradient(self, current_persona: str, textual_loss: str) -> str:
        """Derive concrete persona-update instructions from the textual loss."""
        agent = Agent(
            client=self._chat,
            name="GradientAgent",
            instructions=GRADIENT_SYSTEM,
        )
        resp = await agent.run(
            GRADIENT_USER.format(current_persona=current_persona, textual_loss=textual_loss),
        )
        return resp.text if resp else "Could not compute gradient."

    async def _rewrite_persona(self, current_persona: str, gradient: str) -> str:
        """Apply the gradient and return the rewritten persona prompt."""
        agent = Agent(
            client=self._chat,
            name="RewriteAgent",
            instructions=REWRITE_SYSTEM,
        )
        resp = await agent.run(
            REWRITE_USER.format(current_persona=current_persona, gradient=gradient),
        )
        return resp.text if resp else current_persona
