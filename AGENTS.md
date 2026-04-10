# AGENTS.md — Coding Agent Guide for PersonaAgent

## Project Overview

PersonaAgent is a test-time personalized LLM agent framework. It adapts responses to individual users through episodic/semantic memory and persona alignment without fine-tuning.

## Quick Start

```bash
# Backend
cd backend && pip install -e '.[dev]'
cd backend && pytest                        # run tests
cd backend && ruff check src/ tests/        # lint

# Frontend
cd frontend && npm ci
cd frontend && npm run lint                 # lint
cd frontend && npm run build                # type-check + build
```

## Architecture

```
backend/src/persona_agent/
├── agent/          # ChatCompletionAgent + plugins (memory, search, reasoning)
├── api/            # FastAPI routes: chat, users, evaluation, settings
├── evaluation/     # LaMP benchmark: data_loader, metrics, runner, baselines/
├── llm/            # LLM provider abstraction (Azure OpenAI, OpenAI, Ollama)
├── memory/         # Episodic + semantic memory, embeddings
├── persona/        # Persona manager, alignment (gradient descent loop)
├── config.py       # pydantic-settings Settings class
├── database.py     # aiosqlite shared connection
└── models.py       # Pydantic v2 data models

frontend/src/
├── api.ts          # Backend API client
├── components/     # ChatInterface, PersonaInspector, OnboardingTour
└── pages/          # ChatPage, EvaluationPage, AdminPage, AboutPage
```

## Conventions & Rules

### Python (backend/)

- Python 3.12. Every file starts with `from __future__ import annotations`.
- Async-first: all DB, LLM, and API handler functions are `async`.
- Lint with `ruff` (line-length 120, target py312).
- Tests: `pytest` + `pytest-asyncio` with `asyncio_mode = "auto"`.
- Test files live in `backend/tests/` and use the `tmp_db_path` fixture for DB isolation.
- Models are Pydantic v2 — use `model_validate()`, not `parse_obj()`.

### TypeScript (frontend/)

- React 19, Vite 6, TailwindCSS 3, React Router 7.
- Strict TypeScript. Lint with ESLint, format with Prettier.
- Build must pass `tsc -b && vite build`.

### General

- Do not commit `.env` files (only `.env.example`).
- Do not add dependencies without necessity; if you do, update both `pyproject.toml` (backend) or `package.json` (frontend) and the Dockerfile.
- CI runs on every push/PR to `master` — all tests and lints must pass.

## Key Interfaces

### Settings (`config.py`)

Configured via env vars or `.env`. Key fields: `llm_provider`, `azure_openai_endpoint`, `azure_openai_deployment`, `db_path`.

### Database (`database.py`)

- `get_db() -> aiosqlite.Connection` — returns shared connection.
- `init_db()` — creates tables: episodes, semantic_profiles, persona_versions, users, chat_history, eval_runs.

### Memory (`memory/manager.py`)

- `MemoryManager.build_context(user_id) -> MemoryContext` — retrieves and formats episodic + semantic memory.

### Persona (`persona/persona.py`)

- `PersonaManager.get_or_create(user_id) -> UserPersona` — loads or initializes user persona.
- Alignment in `persona/alignment.py` uses a 4-step gradient descent loop.

### LLM (`llm/service.py`)

- `build_agent_llm(settings) -> ChatCompletionClientBase` — factory for LLM clients.

## Testing

```bash
cd backend && pytest --tb=short -q
```

All tests are unit tests that run without external services. The `tmp_db_path` fixture provides an isolated SQLite DB per test. No API keys or network access required.
