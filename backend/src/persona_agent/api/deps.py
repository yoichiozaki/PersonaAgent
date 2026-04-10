"""Application-wide dependency injection.

Lazy-initialised singletons for the chat client, memory managers,
persona manager, and agent service.  Each getter is cached so that
the same instance is reused across all API requests.
"""

from __future__ import annotations

from functools import lru_cache

from persona_agent.agent.persona_agent import PersonaAgentService
from persona_agent.evaluation.runner import EvaluationRunner
from persona_agent.llm.service import create_chat_client
from persona_agent.memory.episodic import EpisodicMemory
from persona_agent.memory.manager import MemoryManager
from persona_agent.memory.semantic import SemanticMemory
from persona_agent.persona.persona import PersonaManager


@lru_cache(maxsize=1)
def get_chat_client():
    """Return the shared LLM chat client."""
    return create_chat_client()


@lru_cache(maxsize=1)
def get_episodic_memory():
    return EpisodicMemory()


@lru_cache(maxsize=1)
def get_persona_manager():
    return PersonaManager()


@lru_cache(maxsize=1)
def get_semantic_memory():
    return SemanticMemory(get_chat_client(), get_episodic_memory())


@lru_cache(maxsize=1)
def get_memory_manager():
    return MemoryManager(get_episodic_memory(), get_semantic_memory())


@lru_cache(maxsize=1)
def get_persona_agent():
    return PersonaAgentService(get_chat_client(), get_memory_manager(), get_persona_manager())


@lru_cache(maxsize=1)
def get_evaluation_runner():
    return EvaluationRunner(get_chat_client())
