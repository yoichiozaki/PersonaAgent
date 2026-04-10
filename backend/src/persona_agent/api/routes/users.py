"""User management API routes.

Handles user CRUD, persona inspection, alignment triggering,
memory browsing, and chat-history retrieval.
"""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, BackgroundTasks, HTTPException, Path, Query
from pydantic import BaseModel, Field

from persona_agent.api.deps import get_memory_manager, get_persona_agent, get_persona_manager
from persona_agent.database import get_db
from persona_agent.models import UserInfo, UserPersona

router = APIRouter()

# Validated user_id path parameter
UserIdPath = Path(min_length=1, max_length=128, pattern=r"^[a-zA-Z0-9_.-]+$")

# In-memory alignment progress store (keyed by user_id)
_alignment_progress: dict[str, dict] = {}


async def _assert_user_exists(user_id: str) -> None:
    """Raise 404 if user does not exist."""
    db = await get_db()
    cursor = await db.execute("SELECT 1 FROM users WHERE user_id = ?", (user_id,))
    if not await cursor.fetchone():
        raise HTTPException(status_code=404, detail=f"User '{user_id}' not found")


class CreateUserRequest(BaseModel):
    """Request body for creating a new user."""

    user_id: str = Field(min_length=1, max_length=128, pattern=r"^[a-zA-Z0-9_.-]+$")
    display_name: str = Field(default="", max_length=256)
    initial_persona: str | None = None


class AlignRequest(BaseModel):
    batch_size: int | None = None
    iterations: int | None = None


@router.get("", response_model=list[UserInfo])
async def list_users():
    db = await get_db()
    cursor = await db.execute(
        "SELECT u.user_id, u.display_name, u.created_at, u.current_persona_version, "
        "COALESCE(e.cnt, 0) AS episode_count "
        "FROM users u LEFT JOIN (SELECT user_id, COUNT(*) AS cnt FROM episodes GROUP BY user_id) e "
        "ON u.user_id = e.user_id"
    )
    rows = await cursor.fetchall()

    return [
        UserInfo(
            user_id=row["user_id"],
            display_name=row["display_name"],
            created_at=datetime.fromisoformat(row["created_at"]),
            episode_count=row["episode_count"],
            persona_version=row["current_persona_version"],
        )
        for row in rows
    ]


@router.post("", response_model=UserInfo)
async def create_user(req: CreateUserRequest):
    db = await get_db()
    now = datetime.now(UTC).isoformat()
    try:
        await db.execute(
            "INSERT INTO users (user_id, display_name, created_at, current_persona_version) VALUES (?, ?, ?, 0)",
            (req.user_id, req.display_name, now),
        )
        await db.commit()
    except Exception as exc:
        import sqlite3

        if isinstance(exc.__cause__, sqlite3.IntegrityError) or "UNIQUE" in str(exc):
            raise HTTPException(status_code=409, detail="User already exists")
        raise

    # Initialize persona
    persona_mgr = get_persona_manager()
    if req.initial_persona:
        await persona_mgr.set_initial_persona(req.user_id, req.initial_persona)
    else:
        await persona_mgr.get_persona(req.user_id)

    return UserInfo(
        user_id=req.user_id,
        display_name=req.display_name,
        created_at=datetime.fromisoformat(now),
    )


@router.delete("/{user_id}")
async def delete_user(user_id: str = UserIdPath):
    """Delete a user and all associated data."""
    await _assert_user_exists(user_id)
    db = await get_db()
    for table in ("chat_history", "episodes", "semantic_profiles", "persona_versions", "users"):
        await db.execute(f"DELETE FROM {table} WHERE user_id = ?", (user_id,))
    await db.commit()
    return {"status": "deleted", "user_id": user_id}


@router.get("/{user_id}/persona")
async def get_persona(user_id: str = UserIdPath):
    await _assert_user_exists(user_id)
    persona_mgr = get_persona_manager()
    persona = await persona_mgr.get_persona(user_id)
    return {
        "user_id": persona.user_id,
        "current_version": persona.current_version,
        "current_prompt": persona.current_prompt,
        "versions": [
            {
                "version": v.version,
                "prompt": v.prompt,
                "created_at": v.created_at.isoformat(),
                "alignment_loss": v.alignment_loss,
                "alignment_gradient": v.alignment_gradient,
            }
            for v in persona.versions
        ],
    }


@router.post("/{user_id}/align")
async def run_alignment(user_id: str = UserIdPath, req: AlignRequest | None = None, background_tasks: BackgroundTasks = None):
    """Trigger test-time persona alignment for a user (runs in background)."""
    if user_id in _alignment_progress and _alignment_progress[user_id].get("status") == "running":
        raise HTTPException(status_code=409, detail="Alignment already running for this user")

    _alignment_progress[user_id] = {
        "status": "running",
        "iteration": 0,
        "total_iterations": (req.iterations if req and req.iterations else 3),
        "step": "Starting alignment...",
        "result": None,
        "error": None,
    }

    batch_size = req.batch_size if req else None
    iterations = req.iterations if req else None

    background_tasks.add_task(_run_alignment_background, user_id, batch_size, iterations)
    return {"status": "started", "user_id": user_id}


async def _run_alignment_background(user_id: str, batch_size: int | None, iterations: int | None):
    import logging
    logger = logging.getLogger(__name__)

    async def on_progress(iteration: int, total: int, step: str, message: str):
        _alignment_progress[user_id] = {
            "status": "running",
            "iteration": iteration,
            "total_iterations": total,
            "step": message,
            "result": None,
            "error": None,
        }

    try:
        agent = get_persona_agent()
        result = await agent.run_alignment(user_id, batch_size=batch_size, iterations=iterations, on_progress=on_progress)
        _alignment_progress[user_id] = {
            "status": "completed",
            "iteration": _alignment_progress[user_id]["total_iterations"],
            "total_iterations": _alignment_progress[user_id]["total_iterations"],
            "step": "Completed",
            "result": {
                "user_id": result.user_id,
                "initial_persona": result.initial_persona,
                "final_persona": result.final_persona,
                "steps": [
                    {
                        "iteration": s.iteration,
                        "textual_loss": s.textual_loss,
                        "gradient": s.gradient,
                        "new_persona": s.new_persona,
                    }
                    for s in result.steps
                ],
            },
            "error": None,
        }
    except Exception as e:
        logger.exception("Alignment failed for user %s", user_id)
        _alignment_progress[user_id] = {
            "status": "failed",
            "iteration": 0,
            "total_iterations": 0,
            "step": str(e),
            "result": None,
            "error": str(e),
        }


@router.get("/{user_id}/align/progress")
async def get_alignment_progress(user_id: str = UserIdPath):
    """Get current alignment progress for a user."""
    progress = _alignment_progress.get(user_id)
    if not progress:
        return {"status": "idle"}
    return progress


@router.get("/{user_id}/memory")
async def get_user_memory(user_id: str = UserIdPath, limit: int = Query(default=20, ge=1, le=200)):
    """Get recent episodic memories and semantic profile for a user."""
    memory_mgr = get_memory_manager()
    episodes = await memory_mgr.episodic.get_recent(user_id, limit)
    profile = await memory_mgr.semantic.get_profile(user_id)
    return {
        "episodes": [
            {
                "id": ep.id,
                "timestamp": ep.timestamp.isoformat(),
                "query": ep.query,
                "response": ep.response,
            }
            for ep in episodes
        ],
        "semantic_profile": profile.profile_text if profile else None,
    }


@router.get("/{user_id}/chat-history")
async def get_chat_history(user_id: str = UserIdPath, limit: int = Query(default=50, ge=1, le=500)):
    db = await get_db()
    cursor = await db.execute(
        "SELECT role, content, timestamp FROM chat_history WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?",
        (user_id, limit),
    )
    rows = await cursor.fetchall()

    return [
        {"role": r["role"], "content": r["content"], "timestamp": r["timestamp"]} for r in reversed(rows)
    ]


@router.post("/{user_id}/reset-session")
async def reset_session(user_id: str = UserIdPath):
    """Reset the agent's conversation session for a user (clears in-memory state only)."""
    agent = get_persona_agent()
    agent.reset_session(user_id)
    return {"status": "reset", "user_id": user_id}
