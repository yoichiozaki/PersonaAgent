FROM mcr.microsoft.com/devcontainers/python:3.12

# Install Node.js 20
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Pre-install Python deps so postCreateCommand is fast.
# The editable install of the project itself happens in postCreateCommand
# (after the workspace is mounted).
#
# No PyTorch / sentence-transformers needed — embeddings are computed by
# the hosted model (Azure OpenAI / Foundry) via agent-framework-openai.
COPY backend/pyproject.toml /tmp/pyproject.toml
RUN pip install --no-cache-dir \
    agent-framework \
    agent-framework-openai \
    "agent-framework-ollama>=1.0.0b260409" \
    fastapi uvicorn pydantic pydantic-settings \
    aiosqlite numpy \
    azure-identity httpx websockets \
    pytest pytest-asyncio ruff \
    && rm /tmp/pyproject.toml
