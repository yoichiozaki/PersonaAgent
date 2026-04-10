# Architecture Overview

## System Architecture

PersonaAgent は **3 層アーキテクチャ** で構成されています。

```
┌─────────────────────────────────────────────────────────┐
│                     Frontend (React)                     │
│  ChatPage ─── ChatInterface + PersonaInspector          │
│  EvaluationPage ─── EvalDashboard + Charts              │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP / JSON
┌────────────────────────┴────────────────────────────────┐
│                   API Layer (FastAPI)                     │
│  /api/chat     /api/users     /api/evaluation            │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────┴────────────────────────────────┐
│               Core Domain (Python)                       │
│                                                          │
│  ┌──────────┐  ┌──────────────┐  ┌────────────────────┐│
│  │  Agent   │  │   Persona    │  │      Memory        ││
│  │ Service  │◄─┤   Manager    │  │   Manager          ││
│  │          │  │              │  │                    ││
│  │ ChatComp │  │  Alignment   │  │ Episodic  Semantic ││
│  │  Agent   │  │   Engine     │  │ Memory    Memory   ││
│  └──────────┘  └──────────────┘  └────────────────────┘│
│                                                          │
│  ┌──────────────────────────────────────────────────────┐│
│  │              Evaluation Pipeline                     ││
│  │  Baselines: Direct / RAG / ReAct / PersonaAgent      ││
│  │  LaMP Data Loader + Metrics                          ││
│  └──────────────────────────────────────────────────────┘│
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────┴────────────────────────────────┐
│              Infrastructure                              │
│  SQLite (aiosqlite) │ Embedding API         │ LLM API   │
└─────────────────────────────────────────────────────────┘
```

## Module Dependency Graph

```
config ──────────────────────────────────────────┐
  │                                               │
  ▼                                               ▼
database ◄──── memory/episodic ◄──── memory/manager
  ▲                  ▲                     ▲
  │            memory/embeddings           │
  │                                        │
  ├──── memory/semantic ◄──────────────────┤
  │                                        │
  ├──── persona/persona                    │
  │         ▲                              │
  │         │                              │
  └──── persona/alignment ─────────────────┘
              ▲
              │
        agent/persona_agent ◄──── agent/plugins/*
              ▲
              │
         api/deps ◄──── api/routes/*
              ▲
              │
          api/main
```

## Data Flow — Chat Request

```
1. User sends message via POST /api/chat

2. PersonaAgentService.chat()
   ├─ 2a. MemoryManager.get_context()
   │       ├─ EpisodicMemory.retrieve_similar(query, top_k=5)
   │       └─ SemanticMemory.maybe_rebuild()
   ├─ 2b. PersonaManager.get_current_prompt()
   ├─ 2c. Create ChatCompletionAgent with:
   │       ├─ instructions = persona + memory context
   │       └─ plugins = [MemoryPlugin, SearchPlugin, ReasoningPlugin]
   ├─ 2d. agent.get_response(message, thread)
   │       └─ Agent may call tools (retrieve_memories, etc.)
   ├─ 2e. MemoryManager.record_interaction()
   └─ 2f. Persist to chat_history table

3. Return ChatResponse to frontend
```

## Data Flow — Test-Time Alignment

```
1. User triggers POST /api/users/{id}/align

2. TestTimeAligner.align(user_id, batch_size=5, iterations=3)
   └─ For each iteration:
       ├─ 2a. SimulationAgent: replay N queries with current persona
       ├─ 2b. EvaluationAgent: compare simulated vs actual responses
       │       → produces textual loss
       ├─ 2c. GradientAgent: derive update instructions from loss
       │       → produces textual gradient
       ├─ 2d. RewriteAgent: apply gradient to rewrite persona
       │       → produces new persona prompt
       └─ 2e. PersonaManager.update_persona() → new version saved

3. Return AlignmentResult with all steps to frontend
   → PersonaInspector displays loss/gradient/persona per iteration
```

## Key Design Decisions

設計判断の詳細は [ADR](adr/) ディレクトリを参照してください。

| #                                             | 判断                   | 結論                                    |
| --------------------------------------------- | ---------------------- | --------------------------------------- |
| [ADR-001](adr/001-language-and-framework.md)  | 言語・フレームワーク   | Python + Microsoft Agent Framework      |
| [ADR-002](adr/002-llm-backend-abstraction.md) | LLM バックエンド抽象化 | Agent Framework コネクタ + 環境変数切替 |
| [ADR-003](adr/003-memory-architecture.md)     | メモリアーキテクチャ   | Episodic + Semantic 二層構造            |
| [ADR-004](adr/004-test-time-alignment.md)     | テスト時アラインメント | 4 エージェント構成のテキスト勾配降下    |
| [ADR-005](adr/005-storage-choice.md)          | ストレージ             | SQLite (aiosqlite)                      |
| [ADR-006](adr/006-frontend-architecture.md)   | フロントエンド         | React + Vite + Tailwind                 |
