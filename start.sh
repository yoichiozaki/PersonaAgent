#!/usr/bin/env bash
set -e

# Load .env if present
if [[ -f /workspaces/PersonaAgent/backend/.env ]]; then
  export $(grep -v '^#' /workspaces/PersonaAgent/backend/.env | xargs -d '\n' 2>/dev/null) || true
fi

# Azure CLI login (only if using azure_openai provider)
if [[ "${LLM_PROVIDER:-azure_openai}" == "azure_openai" && "${AZURE_AUTH_METHOD:-api_key}" == "entra_id" ]]; then
  if ! az account show &>/dev/null; then
    echo "🔑 Azure CLI login required (LLM_PROVIDER=azure_openai, AZURE_AUTH_METHOD=entra_id)"
    az login --use-device-code
  fi
  echo "✅ Azure CLI: logged in as $(az account show --query user.name -o tsv)"
else
  echo "ℹ️  Azure CLI login skipped (LLM_PROVIDER=${LLM_PROVIDER:-azure_openai})"
fi

# Start backend
echo "🚀 Starting backend..."
cd /workspaces/PersonaAgent/backend
uvicorn persona_agent.api.main:app --reload --host "${API_HOST:-0.0.0.0}" --port "${API_PORT:-8000}" &
BACKEND_PID=$!

# Start frontend
echo "🚀 Starting frontend (port 5173)..."
cd /workspaces/PersonaAgent/frontend
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ Backend:  http://localhost:8000"
echo "✅ Frontend: http://localhost:5173"
echo "Press Ctrl+C to stop both servers"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait
