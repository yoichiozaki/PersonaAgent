"""Evaluation Runner — benchmark PersonaAgent and baselines on LaMP tasks.

Orchestrates the full evaluation pipeline:

1. Load LaMP task data (questions + gold labels).
2. Run a selected method (``direct`` / ``rag`` / ``react`` / ``persona_agent``)
   against every sample.
3. Compute task-appropriate metrics (Accuracy/F1 for classification,
   MAE/RMSE for regression).
4. Persist results to the ``eval_runs`` table for the dashboard.

All agent-based methods use ``Agent`` from the Microsoft
Agent Framework.
"""

from __future__ import annotations

import asyncio
import json
import logging
import uuid
from datetime import UTC, datetime
from typing import Any

from agent_framework import Agent

from persona_agent.config import settings
from persona_agent.database import get_db
from persona_agent.evaluation.baselines.direct import DirectBaseline
from persona_agent.evaluation.baselines.rag import RAGBaseline
from persona_agent.evaluation.baselines.react import ReActBaseline
from persona_agent.evaluation.data_loader import download_task, load_task_data
from persona_agent.evaluation.metrics import compute_metrics
from persona_agent.evaluation.tasks import TASK_CONFIGS, TaskConfig
from persona_agent.memory.episodic import EpisodicMemory
from persona_agent.memory.manager import MemoryManager
from persona_agent.memory.semantic import SemanticMemory
from persona_agent.models import EvalPrediction, EvalResult, EvalSample, Episode
from persona_agent.persona.alignment import TestTimeAligner
from persona_agent.persona.persona import PersonaManager

logger = logging.getLogger(__name__)

_VALID_METHODS = ("direct", "rag", "react", "persona_agent")


class EvaluationRunner:
    """Runs evaluation for a given *method × task* combination.

    Args:
        chat_client: The LLM chat client shared by all agents and baselines.
    """

    def __init__(self, chat_client: Any) -> None:
        self._chat = chat_client

    async def run(
        self,
        task_name: str,
        method: str,
        sample_size: int | None = None,
    ) -> EvalResult:
        """Execute a full evaluation run.

        Args:
            task_name: One of ``LaMP-1``, ``LaMP-2M``, ``LaMP-2N``, ``LaMP-3``.
            method: One of ``direct``, ``rag``, ``react``, ``persona_agent``.
            sample_size: Cap the number of samples (for cost control).

        Returns:
            An ``EvalResult`` with computed metrics and per-sample predictions.

        Raises:
            ValueError: If *task_name* or *method* is unrecognised, or no
                data is available.
        """
        task_config = TASK_CONFIGS.get(task_name)
        if task_config is None:
            raise ValueError(f"Unknown task: {task_name}")
        if method not in _VALID_METHODS:
            raise ValueError(f"Unknown method: {method}")

        run_id = uuid.uuid4().hex[:12]
        await self._save_run_status(run_id, task_name, method, "running", 0, current_step="Downloading data...")

        await download_task(task_name)
        samples = load_task_data(task_name, sample_size=sample_size)
        if not samples:
            raise ValueError(f"No samples loaded for {task_name}")

        await self._save_run_status(run_id, task_name, method, "running", len(samples), current_step="Starting evaluation...")

        try:
            dispatch = {
                "direct": self._run_direct,
                "rag": self._run_rag,
                "react": self._run_react,
                "persona_agent": self._run_persona_agent,
            }
            predictions = await dispatch[method](task_config, samples, run_id)

            golds = [s.output for s in samples]
            pred_texts = [p.output for p in predictions]
            metrics = compute_metrics(task_config.task_type, pred_texts, golds)

            result = EvalResult(
                task=task_name,
                method=method,
                metrics=metrics,
                sample_count=len(samples),
                predictions=predictions,
            )
            await self._save_run_status(run_id, task_name, method, "completed", len(samples), metrics, completed_count=len(samples))
            logger.info("Evaluation complete: %s/%s — %s", task_name, method, metrics)

            # Clean up synthetic eval users
            if method == "persona_agent":
                await self._cleanup_eval_users(samples)
            return result

        except Exception:
            await self._save_run_status(run_id, task_name, method, "failed", len(samples))
            raise

    # -- method runners ----------------------------------------------

    async def _run_parallel(
        self,
        samples: list[EvalSample],
        run_id: str,
        worker,
        step_label: str,
    ) -> list[EvalPrediction]:
        """Run a worker function over samples with bounded concurrency."""
        sem = asyncio.Semaphore(settings.eval_concurrency)
        completed = {"count": 0}
        results: list[EvalPrediction | None] = [None] * len(samples)

        async def task(idx: int, sample: EvalSample):
            async with sem:
                await self._update_progress(run_id, completed["count"], f"Sample {idx+1}/{len(samples)}: {step_label}")
                result = await worker(sample)
                completed["count"] += 1
                await self._update_progress(run_id, completed["count"])
                results[idx] = result

        await asyncio.gather(*(task(i, s) for i, s in enumerate(samples)))
        return [r for r in results if r is not None]

    async def _run_direct(self, task_config: TaskConfig, samples: list[EvalSample], run_id: str) -> list[EvalPrediction]:
        """Run the Direct Prompting baseline."""
        baseline = DirectBaseline(self._chat)

        async def worker(s: EvalSample) -> EvalPrediction:
            return EvalPrediction(id=s.id, output=await baseline.predict(task_config, s.input, s.profile))

        return await self._run_parallel(samples, run_id, worker, "LLM prediction")

    async def _run_rag(self, task_config: TaskConfig, samples: list[EvalSample], run_id: str) -> list[EvalPrediction]:
        """Run the RAG-4 baseline."""
        baseline = RAGBaseline(self._chat, top_k=4)

        async def worker(s: EvalSample) -> EvalPrediction:
            return EvalPrediction(id=s.id, output=await baseline.predict(task_config, s.input, s.profile))

        return await self._run_parallel(samples, run_id, worker, "Retrieval + prediction")

    async def _run_react(self, task_config: TaskConfig, samples: list[EvalSample], run_id: str) -> list[EvalPrediction]:
        """Run the ReAct baseline."""
        baseline = ReActBaseline(self._chat)

        async def worker(s: EvalSample) -> EvalPrediction:
            return EvalPrediction(id=s.id, output=await baseline.predict(task_config, s.input, s.profile))

        return await self._run_parallel(samples, run_id, worker, "Reasoning + tool use")

    async def _run_persona_agent(
        self, task_config: TaskConfig, samples: list[EvalSample], run_id: str
    ) -> list[EvalPrediction]:
        """Run the full PersonaAgent pipeline with test-time alignment."""
        # PersonaAgent uses lower concurrency (max 3) because each sample
        # triggers many LLM calls (episodic build + semantic + alignment + prediction).
        concurrency = min(settings.eval_concurrency, 3)
        sem = asyncio.Semaphore(concurrency)
        completed = {"count": 0}
        results: list[EvalPrediction | None] = [None] * len(samples)

        async def worker(idx: int, sample: EvalSample):
            async with sem:
                logger.info("PersonaAgent %d/%d", idx + 1, len(samples))
                user_id = f"eval_{sample.id}"

                episodic = EpisodicMemory()
                semantic = SemanticMemory(self._chat, episodic)
                memory_mgr = MemoryManager(episodic, semantic)
                persona_mgr = PersonaManager()

                await self._update_progress(run_id, completed["count"], f"Sample {idx+1}/{len(samples)}: Building memory + alignment")

                for item in sample.profile[:20]:
                    text = task_config.format_profile_item(item)
                    ep = Episode(
                        user_id=user_id,
                        query=text,
                        response=item.get(
                            "output",
                            item.get("score", item.get("tag", item.get("category", ""))),
                        ),
                    )
                    await episodic.add_episode(ep)

                await semantic.build_profile(user_id)

                aligner = TestTimeAligner(self._chat, memory_mgr, persona_mgr)
                await aligner.align(user_id, batch_size=3, iterations=2)

                persona_prompt = await persona_mgr.get_current_prompt(user_id)
                memory_ctx = await memory_mgr.get_context(user_id, sample.input)

                prediction_agent = Agent(
                    client=self._chat,
                    name="PersonaEvalAgent",
                    instructions=(
                        f"{persona_prompt}\n\n{task_config.system_prompt}\n\n"
                        f"--- User Context ---\n{memory_ctx.format_for_prompt()}"
                    ),
                )
                resp = await prediction_agent.run(
                    task_config.format_input(sample.input),
                )
                results[idx] = EvalPrediction(id=sample.id, output=resp.text.strip() if resp else "")
                completed["count"] += 1
                await self._update_progress(run_id, completed["count"])

        await asyncio.gather(*(worker(i, s) for i, s in enumerate(samples)))
        return [r for r in results if r is not None]

    # -- persistence -------------------------------------------------

    async def _cleanup_eval_users(self, samples: list[EvalSample]) -> None:
        """Remove synthetic eval users created during PersonaAgent evaluation."""
        db = await get_db()
        for sample in samples:
            uid = f"eval_{sample.id}"
            for table in ("episodes", "semantic_profiles", "persona_versions"):
                await db.execute(f"DELETE FROM {table} WHERE user_id = ?", (uid,))
        await db.commit()

    async def _save_run_status(
        self,
        run_id: str,
        task: str,
        method: str,
        status: str,
        sample_count: int,
        metrics: dict[str, float] | None = None,
        completed_count: int = 0,
        current_step: str | None = None,
    ) -> None:
        """Persist evaluation run metadata to the database."""
        db = await get_db()
        now = datetime.now(UTC).isoformat()
        await db.execute(
            "INSERT OR REPLACE INTO eval_runs "
            "(id, task, method, status, metrics, sample_count, completed_count, current_step, created_at, completed_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                run_id,
                task,
                method,
                status,
                json.dumps(metrics) if metrics else None,
                sample_count,
                completed_count,
                current_step,
                now,
                now if status in ("completed", "failed") else None,
            ),
        )
        await db.commit()

    async def _update_progress(self, run_id: str, completed_count: int, current_step: str | None = None) -> None:
        """Update the progress counter and current step for a running eval."""
        db = await get_db()
        await db.execute(
            "UPDATE eval_runs SET completed_count = ?, current_step = ? WHERE id = ?",
            (completed_count, current_step, run_id),
        )
        await db.commit()
