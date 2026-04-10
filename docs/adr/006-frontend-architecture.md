# ADR-006: フロントエンドアーキテクチャ

## Status

Accepted

## Context

PersonaAgent の動作を視覚的に確認し、ペルソナの進化過程をインタラクティブに観察できる UI が必要。特に：

1. チャットインターフェース（エージェントとの対話）
2. **Persona Inspector**（ペルソナの全バージョン、テスト時アラインメントの損失・勾配・書換え結果の表示）
3. 評価ダッシュボード（LaMP ベンチマーク結果の比較チャート）

## Decision

**React 19 + TypeScript + Vite + Tailwind CSS** を採用する。

### 詳細

| 要素 | 選定 | 理由 |
|---|---|---|
| UI フレームワーク | React 19 | コンポーネント指向、エコシステムの成熟度 |
| ビルドツール | Vite | HMR が高速、設定が最小限 |
| スタイリング | Tailwind CSS | ユーティリティファースト、デザインシステム不要 |
| 状態管理 | TanStack Query | サーバステートの管理に特化、キャッシュ + 自動再取得 |
| グラフ | Recharts | React ネイティブ、評価結果の棒グラフ・折れ線グラフに十分 |
| ルーティング | React Router v7 | SPA 内のページ遷移 |

### ページ構成

- **ChatPage** — 左: ユーザ一覧、中央: チャット、右: Persona Inspector
- **EvaluationPage** — 評価コントロール + 結果テーブル + 比較チャート

### API 通信

- 全エンドポイントを `api.ts` に集約
- Vite の `proxy` 設定で開発時のCORS を回避
- `encodeURIComponent` による user_id のエスケープ

## Consequences

- **Positive**: 本番品質の UI。Persona Inspector でアラインメント過程が直感的に理解できる
- **Positive**: Vite proxy + FastAPI CORS で開発体験が良い
- **Trade-off**: SSR 不要なため Next.js は見送り（SPA で十分）
