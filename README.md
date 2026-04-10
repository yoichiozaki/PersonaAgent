# PersonaAgent

**PersonaAgent** は論文 _"PersonaAgent: When Large Language Models Agents Meet Personalization at Test Time"_ (Zhang et al., 2025) で提案された手法の実装です。テスト時にユーザ固有のペルソナプロンプトを **テキスト勾配降下法** で最適化することで、モデルの再学習なしに高度なパーソナライゼーションを実現します。

[Microsoft Agent Framework](https://github.com/microsoft/agent-framework) (`pip install agent-framework`) 上に構築しています。`Agent` / `AgentSession` / `@tool` を用いたエージェント指向アーキテクチャです。

## アーキテクチャ概要

```
User ──▶ FastAPI ──▶ PersonaAgentService
                           │
                    ┌──────┼──────┐
                    │      │      │
               Persona  Memory  Plugins
              Manager  Manager  (@tool)
                    │      │
              Alignment  Episodic + Semantic
              Engine     Memory    Memory
              (4 Agents)
```

### 3 つの柱

| コンポーネント           | 説明                                                                                                                         |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| **Persona**              | ユーザ固有のシステムプロンプト。テスト時アラインメントで反復最適化される                                                     |
| **Personalised Memory**  | Episodic Memory（埋め込みベースの Top-K 検索）+ Semantic Memory（LLM 要約によるユーザプロファイル）                          |
| **Personalised Actions** | `@tool` デコレータで定義したツール関数（メモリ検索、検索クエリ書換え、推論）。Agent Framework の自動関数呼び出しで実行される |

### テスト時アラインメント（論文のコア）

4 つの専用エージェントによるテキスト勾配降下ループ：

1. **SimulationAgent** — 現ペルソナで直近インタラクションを再実行
2. **EvaluationAgent** — シミュレーション結果 vs 実際の応答のテキスト損失を計算
3. **GradientAgent** — 損失からペルソナ更新指示（テキスト勾配）を導出
4. **RewriteAgent** — 勾配を適用してペルソナを書き換え

## 技術スタック

- **Backend**: Python 3.12 / FastAPI / [Microsoft Agent Framework](https://github.com/microsoft/agent-framework) (`agent-framework` パッケージ)
- **Frontend**: React 19 / TypeScript / Vite / Tailwind CSS / Recharts
- **Storage**: SQLite (aiosqlite)
- **Embeddings**: Azure OpenAI Embedding API (text-embedding-3-small/large, agent-framework-openai 経由)
- **Dev Container**: Docker (Python 3.12 + Node.js 20)

## クイックスタート

### 前提条件

- Docker Desktop
- VS Code + [Dev Containers 拡張機能](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers)
- Azure OpenAI / OpenAI / Ollama のいずれかの LLM アクセス

### 1. 環境変数の設定

```bash
cp backend/.env.example backend/.env
# .env を編集して LLM 設定を記入
```

**Azure OpenAI (Entra ID — 推奨)**:

```env
LLM_PROVIDER=azure_openai
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT=gpt-4o
AZURE_AUTH_METHOD=entra_id
```

> Entra ID 認証では、Dev Container 内で `az login --use-device-code` を実行してログインしてください。

**Azure OpenAI (API Key)**:

```env
LLM_PROVIDER=azure_openai
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT=gpt-4o
AZURE_OPENAI_API_KEY=your-key-here
```

**OpenAI**:

```env
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
```

**Ollama (ローカル)**:

```env
LLM_PROVIDER=ollama
OLLAMA_ENDPOINT=http://host.docker.internal:11434
OLLAMA_MODEL=llama3.1
```

### 2. Dev Container で開く（推奨）

VS Code でリポジトリを開き、コマンドパレット → **Dev Containers: Reopen in Container** を選択。

初回はイメージビルド + 依存インストールで数分かかります。完了するとターミナルに以下が表示されます：

```
✅ Dev Container ready!
  Backend:  cd backend && uvicorn persona_agent.api.main:app --reload
  Frontend: cd frontend && npm run dev
```

### 3. バックエンド起動

Dev Container 内のターミナルで：

```bash
cd backend
uvicorn persona_agent.api.main:app --reload
```

> `postCreateCommand` で `pip install -e '.[dev]'` は自動実行済みです。

### 4. フロントエンド起動

別のターミナルタブで：

```bash
cd frontend
npm run dev
```

### 5. ブラウザで開く

http://localhost:5173

## プロジェクト構成

```
PersonaAgent/
├── .devcontainer/           # Dev Container 設定
├── backend/
│   ├── src/persona_agent/
│   │   ├── agent/           # PersonaAgent + Agent Framework プラグイン
│   │   ├── api/             # FastAPI ルート
│   │   ├── evaluation/      # LaMP ベンチマーク評価パイプライン
│   │   ├── llm/             # LLM サービスファクトリ
│   │   ├── memory/          # Episodic + Semantic Memory
│   │   └── persona/         # ペルソナ管理 + アラインメントエンジン
│   └── tests/               # pytest テスト
├── frontend/src/
│   ├── pages/               # Chat / Evaluation ページ
│   └── components/          # ChatInterface / PersonaInspector
├── tools/
│   └── review_agent.py      # コードレビュー用マルチエージェント
├── docs/                    # 設計ドキュメント・ADR
└── docker-compose.yml
```

## 評価

### LaMP ベンチマーク

4 つのタスクで PersonaAgent とベースライン（Direct Prompting / RAG-4 / ReAct）を比較評価：

| タスク                    | 種別 | メトリクス   |
| ------------------------- | ---- | ------------ |
| LaMP-1 (引用識別)         | 分類 | Accuracy, F1 |
| LaMP-2M (映画タグ)        | 分類 | Accuracy, F1 |
| LaMP-2N (ニュース分類)    | 分類 | Accuracy, F1 |
| LaMP-3 (商品レーティング) | 回帰 | MAE, RMSE    |

評価ダッシュボードでデータダウンロード → 手法選択 → 評価実行 → 結果比較が可能です。

### コードレビューエージェント

`tools/review_agent.py` は Microsoft Agent Framework を使ったマルチエージェントコードレビューシステムです：

```bash
python -m tools.review_agent --path backend/src
```

## テスト

```bash
cd backend
PYTHONPATH=src pytest tests/ -v
```

56 テスト（+ agent-framework 依存のものは環境に応じてスキップ）。

## ライセンス

研究用途。LaMP データセットは CC BY-NC-SA 4.0。
