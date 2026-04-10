"""Evaluation API routes.

Exposes endpoints for downloading LaMP datasets, starting evaluation
runs in the background, listing past runs, and comparing methods.
"""

from __future__ import annotations

import asyncio
import json
import logging
from datetime import datetime

from fastapi import APIRouter, BackgroundTasks, HTTPException
from pydantic import BaseModel

from persona_agent.api.deps import get_evaluation_runner
from persona_agent.database import get_db
from persona_agent.evaluation.data_loader import download_task, load_task_data
from persona_agent.evaluation.tasks import TASK_CONFIGS

logger = logging.getLogger(__name__)

router = APIRouter()


class RunEvalRequest(BaseModel):
    task: str
    method: str  # "direct" | "rag" | "react" | "persona_agent"
    sample_size: int | None = 50


@router.get("/tasks")
async def list_tasks():
    return [
        {"name": name, "type": cfg.task_type, "description": cfg.system_prompt[:100]}
        for name, cfg in TASK_CONFIGS.items()
    ]


@router.post("/download/{task_name}")
async def download_dataset(task_name: str):
    """Download LaMP dataset for a task."""
    try:
        q_path, o_path = await download_task(task_name)
        return {"status": "downloaded", "questions": str(q_path), "outputs": str(o_path)}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        logger.exception("Dataset download failed for %s", task_name)
        raise HTTPException(status_code=500, detail="Download failed — see server logs.")


@router.post("/run")
async def start_eval_run(req: RunEvalRequest, background_tasks: BackgroundTasks):
    """Start an evaluation run as a background task."""
    if req.task not in TASK_CONFIGS:
        raise HTTPException(status_code=400, detail=f"Unknown task: {req.task}")
    if req.method not in ("direct", "rag", "react", "persona_agent"):
        raise HTTPException(status_code=400, detail=f"Unknown method: {req.method}")

    background_tasks.add_task(_run_eval_background, req.task, req.method, req.sample_size)
    return {"status": "started", "task": req.task, "method": req.method, "sample_size": req.sample_size}


async def _run_eval_background(task: str, method: str, sample_size: int | None):
    try:
        runner = get_evaluation_runner()
        result = await runner.run(task, method, sample_size=sample_size)
        logger.info("Background eval complete: %s/%s -> %s", task, method, result.metrics)
    except Exception:
        logger.exception("Background eval failed: %s/%s", task, method)


@router.get("/runs")
async def list_eval_runs():
    db = await get_db()
    cursor = await db.execute(
        "SELECT id, task, method, status, metrics, sample_count, completed_count, current_step, created_at, completed_at "
        "FROM eval_runs ORDER BY created_at DESC"
    )
    rows = await cursor.fetchall()

    return [
        {
            "id": r["id"],
            "task": r["task"],
            "method": r["method"],
            "status": r["status"],
            "metrics": json.loads(r["metrics"]) if r["metrics"] else None,
            "sample_count": r["sample_count"],
            "completed_count": r["completed_count"],
            "current_step": r["current_step"],
            "created_at": r["created_at"],
            "completed_at": r["completed_at"],
        }
        for r in rows
    ]


@router.get("/compare")
async def compare_methods(task: str | None = None):
    """Compare all completed evaluation runs, optionally filtered by task."""
    db = await get_db()
    if task:
        cursor = await db.execute(
            "SELECT id, task, method, metrics, sample_count FROM eval_runs WHERE status = 'completed' AND task = ?",
            (task,),
        )
    else:
        cursor = await db.execute(
            "SELECT id, task, method, metrics, sample_count FROM eval_runs WHERE status = 'completed'"
        )
    rows = await cursor.fetchall()

    results = []
    for r in rows:
        metrics = json.loads(r["metrics"]) if r["metrics"] else {}
        results.append(
            {
                "id": r["id"],
                "task": r["task"],
                "method": r["method"],
                "metrics": metrics,
                "sample_count": r["sample_count"],
            }
        )
    return results


@router.delete("/runs")
async def clear_eval_runs():
    """Delete all evaluation runs."""
    db = await get_db()
    await db.execute("DELETE FROM eval_runs")
    await db.commit()
    return {"status": "cleared"}
