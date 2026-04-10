"""LLM client factory for the Microsoft Agent Framework.

Creates chat clients consumed by ``Agent`` instances throughout the
application.  Supports Azure OpenAI (API-key **and** Entra ID), plain
OpenAI, and local Ollama backends — selectable via environment
variables.

The ``agent-framework`` package uses provider-specific client classes
(e.g. ``OpenAIChatClient``, ``OllamaChatClient``) that all satisfy the
``SupportsChatGetResponse`` protocol expected by ``Agent(client=...)``.
"""

from __future__ import annotations

from typing import Any, Callable

from persona_agent.config import AuthMethod, LLMProvider, settings


def _build_azure_openai_client() -> Any:
    """Build an Azure OpenAI chat client.

    When ``AZURE_AUTH_METHOD=entra_id`` the client uses
    ``AzureCliCredential``; otherwise a plain API key is used.
    """
    from agent_framework.openai import OpenAIChatClient

    kwargs: dict[str, Any] = {
        "model": settings.azure_openai_deployment,
        "azure_endpoint": settings.azure_openai_endpoint,
        "api_version": settings.azure_openai_api_version,
    }

    if settings.azure_auth_method == AuthMethod.ENTRA_ID:
        from azure.identity import AzureCliCredential

        kwargs["credential"] = AzureCliCredential()
    else:
        kwargs["api_key"] = (
            settings.azure_openai_api_key.get_secret_value()
            if settings.azure_openai_api_key
            else None
        )

    return OpenAIChatClient(**kwargs)


def _build_openai_client() -> Any:
    """Build a direct OpenAI chat client."""
    from agent_framework.openai import OpenAIChatClient

    return OpenAIChatClient(
        model=settings.openai_model,
        api_key=(
            settings.openai_api_key.get_secret_value()
            if settings.openai_api_key
            else None
        ),
    )


def _build_ollama_client() -> Any:
    """Build an Ollama-backed chat client."""
    from agent_framework.ollama import OllamaChatClient

    return OllamaChatClient(
        model=settings.ollama_model,
        host=settings.ollama_endpoint,
    )


_BUILDERS: dict[LLMProvider, Callable[[], Any]] = {
    LLMProvider.AZURE_OPENAI: _build_azure_openai_client,
    LLMProvider.OPENAI: _build_openai_client,
    LLMProvider.OLLAMA: _build_ollama_client,
}


def create_chat_client() -> Any:
    """Return a chat client matching the active configuration.

    The returned object satisfies ``SupportsChatGetResponse`` and can be
    passed to ``Agent(client=...)``.

    Raises:
        ValueError: If the configured provider is not supported.
    """
    builder = _BUILDERS.get(settings.llm_provider)
    if builder is None:
        raise ValueError(f"Unsupported LLM provider: {settings.llm_provider}")
    return builder()
