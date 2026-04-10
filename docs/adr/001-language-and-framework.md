# ADR-001: 言語とフレームワークの選定

## Status

Accepted

## Context

PersonaAgent 論文の手法を実装するにあたり、プログラミング言語とエージェントフレームワークを選定する必要がある。要件は以下：

- Microsoft Agent Framework を利用すること
- LLM エージェントの構築と Tool-augmented reasoning の実現
- LaMP ベンチマーク（既存コードは Python）との互換性
- 研究プロトタイプとしての開発速度

## Decision

**Python** + **[Microsoft Agent Framework](https://github.com/microsoft/agent-framework)** を採用する。

- `agent-framework` Python パッケージ（`pip install agent-framework`）
- `Agent` — エージェントの作成
- `AgentSession` — マルチターン会話状態の管理
- `@tool` — ツール関数の定義
- `Agent.run()` — 非ストリーミング実行
- エージェント間連携 — `agent.as_tool()` パターン
- プロバイダ: `agent-framework-openai` / `agent-framework-ollama`

## Consequences

- **Positive**: LaMP ベンチマークの Python コードと直接連携可能。NLP/ML エコシステム（sentence-transformers, numpy）がネイティブ利用可能
- **Positive**: Microsoft Agent Framework は model-agnostic で Azure OpenAI / OpenAI / Ollama すべてに対応
- **Negative**: `agent-framework` は比較的新しく(v1.0)、エコシステムが発展中
- **Negative**: 型安全性は TypeScript/C# に劣る（Pydantic で補完）
