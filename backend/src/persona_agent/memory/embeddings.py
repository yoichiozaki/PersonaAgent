"""Embedding computation via Azure OpenAI / Foundry embedding API.

Uses ``OpenAIEmbeddingClient`` from the ``agent-framework-openai``
package to call a hosted embedding model (e.g. ``text-embedding-3-small``).
No local model is loaded — PyTorch and sentence-transformers are not
required.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Any

from persona_agent.config import AuthMethod, settings


@lru_cache(maxsize=1)
def _get_embedding_client() -> Any:
    """Create and cache the embedding client.

    Lazily imported so that the heavy ``agent_framework`` package is only
    loaded when embeddings are actually needed.
    """
    from agent_framework.openai import OpenAIEmbeddingClient

    kwargs: dict[str, Any] = {
        "model": settings.embedding_deployment,
        "azure_endpoint": settings.azure_openai_endpoint,
    }

    if settings.azure_auth_method == AuthMethod.ENTRA_ID:
        from azure.identity.aio import AzureCliCredential

        kwargs["credential"] = AzureCliCredential()
    else:
        kwargs["api_key"] = (
            settings.azure_openai_api_key.get_secret_value()
            if settings.azure_openai_api_key
            else None
        )

    return OpenAIEmbeddingClient(**kwargs)


async def get_embedding(text: str) -> list[float]:
    """Return the embedding vector for *text*."""
    client = _get_embedding_client()
    result = await client.get_embeddings([text])
    return result[0].vector


async def get_embeddings_batch(texts: list[str]) -> list[list[float]]:
    """Return embedding vectors for a *batch* of texts."""
    if not texts:
        return []
    client = _get_embedding_client()
    result = await client.get_embeddings(texts)
    return [item.vector for item in result]
