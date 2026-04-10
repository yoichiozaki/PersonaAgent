# ADR-002: LLM バックエンド抽象化

## Status

Accepted

## Context

PersonaAgent は LLM 呼び出しを多用する（エージェント応答、アラインメント 4 ステップ、プロファイル生成）。異なる環境（開発 / 評価 / 本番）で異なる LLM バックエンドを使いたい。

## Decision

**Microsoft Agent Framework のプロバイダ抽象**（`OpenAIChatClient` / `OllamaChatClient`）を統一インターフェースとする。すべて `Agent(client=...)` に渡せる。バックエンドは環境変数で設定する：

```
LLM_PROVIDER = azure_openai | openai | ollama
```

Azure OpenAI では API Key と Entra ID（`DefaultAzureCredential`）の 2 つの認証方式をサポートする。

`config.py` で `SecretStr` を使い、API キーがログや repr に漏洩しないようにする。

## Consequences

- **Positive**: コードベースは LLM バックエンドに依存しない。`.env` の書き換えだけで切替可能
- **Positive**: Entra ID 対応により Azure Native なセキュリティフローに統合可能
- **Positive**: Ollama 対応によりオフライン開発が可能
- **Mitigation**: Provider ごとの微妙な挙動差は統合テストで検出する
