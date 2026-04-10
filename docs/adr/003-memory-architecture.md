# ADR-003: メモリアーキテクチャ

## Status

Accepted

## Context

PersonaAgent 論文は認知心理学に基づく二層メモリ（Tulving, 1972）を提案している：

- **Episodic Memory** — 個別のインタラクション記録
- **Semantic Memory** — 安定したユーザ特性の抽出

これを効率的に実装する必要がある。

## Decision

### Episodic Memory

- 各エピソードを `{query, response, timestamp, embedding}` として SQLite に格納
- 埋め込みは Azure OpenAI Embedding API (`text-embedding-3-small/large`) で生成（`agent-framework-openai` 経由）
- 検索はコサイン類似度によるインメモリ Top-K（ユーザ単位のデータ量は小さいため十分）

### Semantic Memory

- Episodic Memory の内容を `ChatCompletionAgent`（ProfileAgent）で要約してプロファイルを生成
- `semantic_rebuild_interval` 件の新規エピソード蓄積ごとに自動再構築
- PAG (Profile-Augmented Generation) 手法に準拠

### MemoryContext

- `MemoryManager.get_context()` が Episodic + Semantic を結合して単一のプロンプト断片を返す
- これが `PersonaAgent` の `instructions` に注入される

## Consequences

- **Note**: 埋め込み生成時に Embedding API 呼び出しが発生する（コストはチャット推論に比べて低い）
- **Positive**: SQLite で外部サービス依存なし
- **Trade-off**: インメモリ Top-K はユーザあたり数千件までスケールするが、それ以上は近似最近傍検索が必要
