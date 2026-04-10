# ADR-004: テスト時アラインメントの実装方針

## Status

Accepted

## Context

論文の核心的貢献である「テスト時ユーザ嗜好アラインメント」を実装する必要がある。論文は数式レベルの記述を提供しているが、具体的なプロンプトは非公開。

$$L(P) = \sum_i \left| f(\text{query}_i, P) - \text{ground\_truth}_i \right|$$

ここで損失 $L$ とその勾配はすべて **テキスト空間** で計算される。

## Decision

### 4 エージェント構成

アラインメントの各ステップを独立した `Agent` に委任する：

1. **SimulationAgent** — 現ペルソナで応答を再生成
2. **EvaluationAgent** — シミュレーション vs 実際の応答を比較しテキスト損失を記述
3. **GradientAgent** — テキスト損失からペルソナ更新指示を導出
4. **RewriteAgent** — 更新指示を適用してペルソナを書き換え

これは論文の「textual gradient optimization」の最も自然な Agent Framework 上のマッピングである。

### バージョニング

各反復で生成されたペルソナは `persona_versions` テーブルにバージョン付きで保存される。alignment_loss と alignment_gradient も記録され、UI で全過程を可視化できる。

### パラメータ

- `alignment_batch_size` (default: 5) — シミュレーションに使う直近インタラクション数
- `alignment_iterations` (default: 3) — 勾配降下の反復回数

## Consequences

- **Positive**: 各ステップが独立エージェントのため、個別にテスト・改善可能
- **Positive**: バージョニングにより全過程が追跡・可視化可能
- **Trade-off**: 1 回のアラインメントで `batch_size × 1 + 3` 回の LLM 呼び出しが反復ごとに発生
- **Mitigation**: 評価時は `batch_size=3, iterations=2` に絞ってコスト制御
