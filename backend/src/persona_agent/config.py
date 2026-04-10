"""Application configuration with support for multiple LLM backends.

All settings are loaded from environment variables (or a ``.env`` file)
via *pydantic-settings*.  See ``backend/.env.example`` for a template.
"""

from __future__ import annotations

from enum import Enum
from typing import Optional

from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

_PROJECT_DIR = Path(__file__).resolve().parent.parent.parent


class LLMProvider(str, Enum):
    """Supported LLM provider backends."""

    AZURE_OPENAI = "azure_openai"
    OPENAI = "openai"
    OLLAMA = "ollama"


class AuthMethod(str, Enum):
    """Azure OpenAI authentication methods."""

    API_KEY = "api_key"
    ENTRA_ID = "entra_id"


class Settings(BaseSettings):
    """Central application configuration.

    Every field maps to an environment variable of the same name
    (case-insensitive).  Nested sections are documented inline.
    """
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # --- LLM Provider ---
    llm_provider: LLMProvider = LLMProvider.AZURE_OPENAI

    # --- Azure OpenAI ---
    azure_openai_endpoint: Optional[str] = None
    azure_openai_deployment: str = "gpt-4o"
    azure_openai_api_key: Optional[SecretStr] = None
    azure_openai_api_version: str = "preview"
    azure_auth_method: AuthMethod = AuthMethod.API_KEY

    # --- OpenAI ---
    openai_api_key: Optional[SecretStr] = None
    openai_model: str = "gpt-4o"

    # --- Ollama ---
    ollama_endpoint: str = "http://localhost:11434"
    ollama_model: str = "llama3.1"

    # --- Embedding ---
    embedding_deployment: str = "text-embedding-3-small"

    # --- Memory ---
    episodic_top_k: int = 5
    semantic_rebuild_interval: int = 10  # rebuild profile every N episodes

    # --- Alignment ---
    alignment_batch_size: int = 5
    alignment_iterations: int = 3

    # --- Evaluation ---
    eval_concurrency: int = 5  # max parallel samples in evaluation

    # --- Database ---
    db_path: str = str(_PROJECT_DIR / "persona_agent.db")

    # --- API ---
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    cors_origins: list[str] = Field(default=["http://localhost:5173", "http://localhost:3000"])


settings = Settings()
