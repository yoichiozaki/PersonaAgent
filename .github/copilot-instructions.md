# Copilot Instructions for PersonaAgent

## Project Overview

PersonaAgent is a test-time personalized LLM agent framework. It adapts responses to individual users through episodic/semantic memory and persona alignment — without fine-tuning the underlying model.

## Tech Stack

- **Backend:** Python 3.12, FastAPI, aiosqlite, agent-framework / agent-framework-openai
- **Frontend:** React 19, TypeScript, Vite 6, TailwindCSS 3, React Router 7
- **Infra:** Docker Compose, Dev Containers

## Repository Layout

```
backend/src/persona_agent/   # Python package root
  agent/                     # ChatCompletionAgent + plugins (memory, search, reasoning)
  api/                       # FastAPI app & route modules (chat, users, evaluation, settings)
  evaluation/                # LaMP benchmark runner, metrics, baselines (direct, rag, react)
  llm/                       # LLM provider abstraction (Azure OpenAI, OpenAI, Ollama)
  memory/                    # Episodic + semantic memory, embeddings
  persona/                   # Persona manager, alignment (test-time gradient descent)
  config.py / database.py / models.py
backend/tests/               # pytest test suite
frontend/src/                # React SPA
docs/                        # Architecture docs & ADRs
```

## Coding Conventions

- Python: Ruff for linting, line-length 120, target Python 3.12.
- Use `from __future__ import annotations` in all Python files.
- Async-first: database, LLM calls, and API handlers are all async.
- Tests use `pytest` with `pytest-asyncio` (asyncio_mode = "auto").
- Frontend: ESLint + Prettier, TypeScript strict mode.

## Key Patterns

- **Settings:** `persona_agent.config.Settings` via pydantic-settings; configure through env vars or `.env`.
- **Database:** Single shared aiosqlite connection via `get_db()`; schema created by `init_db()`.
- **Models:** Pydantic v2 models in `persona_agent.models`.
- **LLM abstraction:** `build_agent_llm()` returns an agent-framework-compatible LLM client based on the configured provider.
- **Memory:** `MemoryManager` combines episodic (recent interactions) and semantic (user profile) memory into a `MemoryContext`.
- **Persona alignment:** Multi-agent gradient descent loop (Simulate → Evaluate → Gradient → Rewrite).

## Running

```bash
# Backend
cd backend && uvicorn persona_agent.api.main:app --reload

# Frontend
cd frontend && npm run dev

# Tests
cd backend && pytest
```
