"""Settings API routes for the admin panel.

Exposes endpoints for reading and updating runtime-configurable settings.
"""

from __future__ import annotations

import os

from pydantic import BaseModel

from fastapi import APIRouter, Depends, HTTPException, Header

from persona_agent.config import settings
from persona_agent.persona.prompts import (
    SIMULATE_SYSTEM,
    LOSS_SYSTEM,
    GRADIENT_SYSTEM,
    REWRITE_SYSTEM,
)

router = APIRouter()

# Store runtime overrides (in-memory; reset on restart)
_prompt_overrides: dict[str, str] = {}

# Simple token-based admin auth (set ADMIN_API_TOKEN env var to enable)
_ADMIN_TOKEN = os.environ.get("ADMIN_API_TOKEN", "")


async def _check_admin_token(x_admin_token: str = Header(default="")):
    """Require admin token for write operations if ADMIN_API_TOKEN is set."""
    if _ADMIN_TOKEN and x_admin_token != _ADMIN_TOKEN:
        raise HTTPException(status_code=403, detail="Invalid admin token")


class SettingsResponse(BaseModel):
    # Memory
    episodic_top_k: int
    semantic_rebuild_interval: int
    # Alignment
    alignment_batch_size: int
    alignment_iterations: int
    # Evaluation
    eval_concurrency: int
    # LLM
    llm_provider: str
    azure_openai_deployment: str
    embedding_deployment: str
    # Prompts
    simulate_system_prompt: str
    loss_system_prompt: str
    gradient_system_prompt: str
    rewrite_system_prompt: str


class SettingsUpdate(BaseModel):
    episodic_top_k: int | None = None
    semantic_rebuild_interval: int | None = None
    alignment_batch_size: int | None = None
    alignment_iterations: int | None = None
    eval_concurrency: int | None = None
    simulate_system_prompt: str | None = None
    loss_system_prompt: str | None = None
    gradient_system_prompt: str | None = None
    rewrite_system_prompt: str | None = None


@router.get("", response_model=SettingsResponse)
async def get_settings():
    """Return current runtime settings."""
    return SettingsResponse(
        episodic_top_k=settings.episodic_top_k,
        semantic_rebuild_interval=settings.semantic_rebuild_interval,
        alignment_batch_size=settings.alignment_batch_size,
        alignment_iterations=settings.alignment_iterations,
        eval_concurrency=settings.eval_concurrency,
        llm_provider=settings.llm_provider.value,
        azure_openai_deployment=settings.azure_openai_deployment,
        embedding_deployment=settings.embedding_deployment,
        simulate_system_prompt=_prompt_overrides.get("simulate", SIMULATE_SYSTEM),
        loss_system_prompt=_prompt_overrides.get("loss", LOSS_SYSTEM),
        gradient_system_prompt=_prompt_overrides.get("gradient", GRADIENT_SYSTEM),
        rewrite_system_prompt=_prompt_overrides.get("rewrite", REWRITE_SYSTEM),
    )


@router.put("", dependencies=[Depends(_check_admin_token)])
async def update_settings(req: SettingsUpdate):
    """Update runtime-configurable settings."""
    if req.episodic_top_k is not None:
        settings.episodic_top_k = req.episodic_top_k
    if req.semantic_rebuild_interval is not None:
        settings.semantic_rebuild_interval = req.semantic_rebuild_interval
    if req.alignment_batch_size is not None:
        settings.alignment_batch_size = req.alignment_batch_size
    if req.alignment_iterations is not None:
        settings.alignment_iterations = req.alignment_iterations
    if req.eval_concurrency is not None:
        settings.eval_concurrency = req.eval_concurrency
    if req.simulate_system_prompt is not None:
        _prompt_overrides["simulate"] = req.simulate_system_prompt
    if req.loss_system_prompt is not None:
        _prompt_overrides["loss"] = req.loss_system_prompt
    if req.gradient_system_prompt is not None:
        _prompt_overrides["gradient"] = req.gradient_system_prompt
    if req.rewrite_system_prompt is not None:
        _prompt_overrides["rewrite"] = req.rewrite_system_prompt

    return {"status": "updated"}
