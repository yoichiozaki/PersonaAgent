import {
  MessageSquare,
  Brain,
  RefreshCw,
  Database,
  ArrowRight,
  Cpu,
  BookOpen,
  GitCompare,
  Search,
  Lightbulb,
  Zap,
} from "lucide-react";

function Example({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 my-3 text-sm text-blue-900">
      <div className="flex items-start gap-2">
        <Lightbulb size={14} className="mt-0.5 flex-shrink-0 text-blue-600" />
        <div>{children}</div>
      </div>
    </div>
  );
}

function BenchmarkCard({
  name,
  venue,
  description,
  metrics,
  url,
  highlight,
}: {
  name: string;
  venue: string;
  description: string;
  metrics?: string;
  url: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-lg p-3 text-xs ${highlight ? "bg-teal-50 border border-teal-200" : "bg-gray-50"}`}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className="font-bold text-gray-800">{name}</span>
        <span className="text-gray-400">{venue}</span>
        {highlight && (
          <span className="text-[10px] bg-teal-200 text-teal-800 px-1.5 py-0.5 rounded">
            本プロジェクトで使用
          </span>
        )}
      </div>
      <p className="text-gray-600 mb-1">{description}</p>
      {metrics && <div className="text-gray-400 mb-1">指標: {metrics}</div>}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:underline inline-flex items-center gap-1"
      >
        <BookOpen size={10} />
        論文 / リンク
      </a>
    </div>
  );
}

function DetailedCard({
  name,
  venue,
  url,
  highlight,
  children,
}: {
  name: string;
  venue: string;
  url: string;
  highlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-lg p-3 text-xs ${highlight ? "bg-teal-50 border border-teal-200" : "bg-gray-50"}`}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <span className="font-bold text-gray-800">{name}</span>
        <span className="text-gray-400">{venue}</span>
        {highlight && (
          <span className="text-[10px] bg-teal-200 text-teal-800 px-1.5 py-0.5 rounded">
            本プロジェクトで使用
          </span>
        )}
      </div>
      <div className="text-gray-600 leading-relaxed">{children}</div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 text-blue-600 hover:underline inline-flex items-center gap-1"
      >
        <BookOpen size={10} />
        論文 / リンク
      </a>
    </div>
  );
}

export default function AboutPage() {
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-12">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">PersonaAgent のしくみ</h1>
          <p className="mt-2 text-gray-500">
            PersonaAgent
            は会話を通じてユーザーの好みを学習し、応答をパーソナライズする AI
            エージェントです。 従来の LLM
            はすべてのユーザーに同じスタイルで応答しますが、PersonaAgent は
            <strong>
              個々のユーザーの好みに合わせてシステムプロンプト（ペルソナ）を自動最適化
            </strong>
            します。
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="https://arxiv.org/abs/2407.18416"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline border border-blue-200 rounded px-3 py-1"
            >
              <BookOpen size={14} />
              原論文: "PersonaAgent: Personalized LLM Agents with Dynamic
              Persona" (arXiv:2407.18416)
            </a>
            <a
              href="https://lamp-benchmark.github.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline border border-blue-200 rounded px-3 py-1"
            >
              <BookOpen size={14} />
              LaMP Benchmark (評価データセット)
            </a>
          </div>
        </div>

        {/* Problem */}
        <section>
          <h2 className="text-lg font-semibold mb-3">解決する課題</h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            通常の LLM はユーザーが誰であるかを知りません。同じ質問に対して、
            プログラミング初心者にも専門家にも同じトーンで応答します。
            PersonaAgent
            は「このユーザーはカジュアルな口調を好む」「技術的に詳しいので省略してよい」
            といった個人の好みを自動的に学習し、応答スタイルを適応させます。
          </p>
          <Example>
            たとえば「Pythonでリストをソートするには？」という質問に対して、
            初心者には <code>sorted()</code> の基本的な使い方から丁寧に説明し、
            上級者にはキー関数やTimsortの計算量まで含めた簡潔な回答を返す、
            という使い分けが自動で行われます。
          </Example>
        </section>

        {/* Chat Flow */}
        <section>
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
            <MessageSquare size={20} className="text-blue-600" />
            チャットの流れ
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            ユーザーがメッセージを送ると、以下の5ステップで応答が生成されます。
          </p>
          <div className="space-y-1">
            {[
              {
                step: "1",
                title: "メッセージ受信",
                desc: "ユーザーがチャットでメッセージを送信します。",
              },
              {
                step: "2",
                title: "記憶の検索",
                desc: "過去の会話から関連する情報を検索します。「料理」の話題なら、以前の料理関連の会話が取得されます。さらに、ユーザーの長期的な好みのプロフィール（セマンティック記憶）も読み込みます。",
              },
              {
                step: "3",
                title: "ペルソナ読み込み",
                desc: "ユーザー専用に最適化されたシステムプロンプト（ペルソナ）をロードします。このペルソナには「このユーザーには箇条書きで答える」「技術用語は避ける」などの個別指示が含まれます。",
              },
              {
                step: "4",
                title: "エージェント実行",
                desc: "ペルソナ + 記憶コンテキスト + ユーザーのメッセージを LLM に渡して応答を生成します。検索プラグインや推論プラグインも必要に応じて呼び出されます。",
              },
              {
                step: "5",
                title: "記録",
                desc: "質問と応答のペアをエピソード記憶に保存します。ベクトル埋め込みも同時に生成され、将来の類似度検索に使われます。",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50"
              >
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-sm font-bold flex items-center justify-center">
                  {item.step}
                </span>
                <div>
                  <div className="font-medium text-sm">{item.title}</div>
                  <div className="text-sm text-gray-500">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <Example>
            ユーザーA「おすすめの Python ライブラリ教えて」→ ステップ2で「以前
            Web開発の話をした」「pandas を使っていた」という過去の会話がヒット →
            ステップ3で「技術詳細を好む、箇条書きスタイル」というペルソナがロード
            →
            ステップ4でデータ分析寄りのライブラリを箇条書きで推薦する応答が生成されます。
          </Example>
        </section>

        {/* Memory System */}
        <section>
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
            <Database size={20} className="text-green-600" />
            二層メモリシステム
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            人間の記憶に関する認知心理学の理論（Tulving, 1972）に基づき、
            2種類の記憶を組み合わせてユーザー理解を深めます。
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border rounded-lg p-4 space-y-2">
              <h3 className="font-medium text-sm flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                エピソード記憶（短期・具体的）
              </h3>
              <p className="text-sm text-gray-500">
                個々の会話（質問と応答のペア）をベクトル埋め込みとともに保存します。
                新しいメッセージが来ると、テキストの意味的な類似度で関連する過去の会話
                Top-K 件を取得します。
              </p>
              <div className="bg-green-50 rounded p-2 text-xs text-green-800 space-y-1">
                <div className="font-medium">保存される内容の例:</div>
                <div>Q: 「東京でおすすめのカフェは？」</div>
                <div>A: 「清澄白河のBlue Bottleがおすすめです…」</div>
                <div className="text-green-600">
                  → ベクトル: [0.12, -0.34, 0.56, ...]
                </div>
              </div>
            </div>
            <div className="border rounded-lg p-4 space-y-2">
              <h3 className="font-medium text-sm flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-500" />
                セマンティック記憶（長期・抽象的）
              </h3>
              <p className="text-sm text-gray-500">
                蓄積されたエピソードを LLM
                で要約し、ユーザーの安定した好み・スタイル・関心事を
                自然言語プロフィールとして生成します。一定件数の新規エピソードごとに自動再構築されます。
              </p>
              <div className="bg-purple-50 rounded p-2 text-xs text-purple-800 space-y-1">
                <div className="font-medium">生成されるプロフィールの例:</div>
                <div>
                  「このユーザーはプログラミングとカフェ巡りに関心がある。
                </div>
                <div>技術的な話題では詳細な説明を好み、</div>
                <div>カジュアルな話題ではフランクな口調を好む。」</div>
              </div>
            </div>
          </div>
          <Example>
            料理について 5 回会話した後、セマンティック記憶が自動再構築され、
            「和食が好き」「時短レシピを好む」「辛い物は苦手」というプロフィールが生成されます。
            次に「今日の晩ご飯何にしよう？」と聞かれたとき、
            エピソード記憶から最近の料理の会話が引かれ、
            セマンティック記憶のプロフィールと合わせて「和食の時短レシピ」が提案されます。
          </Example>
        </section>

        {/* Alignment */}
        <section>
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
            <RefreshCw size={20} className="text-orange-500" />
            テスト時アライメント（テキスト勾配降下）
          </h2>
          <p className="text-sm text-gray-600 mb-2">
            PersonaAgent の核心技術です。
            <strong>モデルの重み（パラメータ）を一切変えずに</strong>、
            システムプロンプト（ペルソナ）をテキスト空間で反復最適化します。
            これは機械学習における勾配降下法と同じ発想ですが、
            数値の代わりに自然言語のフィードバック（テキスト勾配）を使います。
          </p>
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4 text-sm text-orange-900">
            <div className="font-medium mb-1">
              注意: 「ロス」「勾配」はすべて自然言語です
            </div>
            <p>
              「ロス（損失）」や「勾配」という用語は機械学習からの
              <strong>アナロジー（比喩）</strong>です。
              実際には数値計算は一切行われません。
              ロスとは「回答が冗長すぎる。ユーザーは箇条書きを好んでいた」のようなテキストであり、
              勾配とは「回答を200字以内にする。箇条書き形式を優先する」のようなテキストです。
              「フィードバックを元に少しずつ改善する」という同じループ構造を、数値の代わりに自然言語で回しています。
            </p>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            UIの「Align」ボタンを押すと、以下の4ステップが反復実行されます（デフォルト3回）。
          </p>

          {/* Alignment Flow Diagram */}
          <div className="border rounded-lg p-4 mb-4 bg-gray-50">
            <div className="font-medium text-gray-800 text-sm mb-3">
              アライメントの反復フロー
            </div>
            <div className="flex flex-col items-center gap-0">
              {/* Persona input */}
              <div className="bg-purple-100 border border-purple-300 rounded-lg px-4 py-2 text-xs text-purple-800 font-medium">
                現在のペルソナ (v{"{n}"})
              </div>
              <div className="text-gray-400 text-sm">↓</div>

              {/* Loop box */}
              <div className="w-full border-2 border-dashed border-orange-300 rounded-lg p-3 bg-orange-50/50 relative">
                <div className="absolute -top-3 left-3 bg-white px-2 text-xs font-bold text-orange-600">
                  × N 回 反復
                </div>
                <div className="flex flex-col items-center gap-0 mt-1">
                  {/* Simulate */}
                  <div className="flex items-center gap-2 w-full max-w-md">
                    <div className="flex-1 bg-blue-100 border border-blue-300 rounded px-3 py-1.5 text-xs text-center">
                      <div className="font-medium text-blue-700">
                        ① Simulate
                      </div>
                      <div className="text-blue-500 text-[10px]">
                        現ペルソナで過去の質問に再回答
                      </div>
                    </div>
                    <div className="text-[10px] text-gray-400 w-24">
                      → シミュレーション回答
                    </div>
                  </div>
                  <div className="text-gray-400 text-sm">↓</div>

                  {/* Loss */}
                  <div className="flex items-center gap-2 w-full max-w-md">
                    <div className="flex-1 bg-red-100 border border-red-300 rounded px-3 py-1.5 text-xs text-center">
                      <div className="font-medium text-red-700">② Loss</div>
                      <div className="text-red-500 text-[10px]">
                        シミュレーション vs 実際の応答を比較
                      </div>
                    </div>
                    <div className="text-[10px] text-gray-400 w-24">
                      → テキスト損失
                    </div>
                  </div>
                  <div className="text-gray-400 text-sm">↓</div>

                  {/* Gradient */}
                  <div className="flex items-center gap-2 w-full max-w-md">
                    <div className="flex-1 bg-yellow-100 border border-yellow-300 rounded px-3 py-1.5 text-xs text-center">
                      <div className="font-medium text-yellow-700">
                        ③ Gradient
                      </div>
                      <div className="text-yellow-600 text-[10px]">
                        損失からペルソナ修正指示を導出
                      </div>
                    </div>
                    <div className="text-[10px] text-gray-400 w-24">
                      → テキスト勾配
                    </div>
                  </div>
                  <div className="text-gray-400 text-sm">↓</div>

                  {/* Rewrite */}
                  <div className="flex items-center gap-2 w-full max-w-md">
                    <div className="flex-1 bg-green-100 border border-green-300 rounded px-3 py-1.5 text-xs text-center">
                      <div className="font-medium text-green-700">
                        ④ Rewrite
                      </div>
                      <div className="text-green-500 text-[10px]">
                        勾配を適用してペルソナを書き換え
                      </div>
                    </div>
                    <div className="text-[10px] text-gray-400 w-24">
                      → 新ペルソナ
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-gray-400 text-sm">↓</div>
              {/* Output */}
              <div className="bg-purple-100 border border-purple-300 rounded-lg px-4 py-2 text-xs text-purple-800 font-medium">
                最適化済みペルソナ (v{"{n+N}"})
              </div>

              {/* Side note */}
              <div className="mt-3 text-[10px] text-gray-400 text-center">
                各ステップは独立した LLM エージェント（SimulationAgent /
                EvaluationAgent / GradientAgent / RewriteAgent）が担当
                <br />
                すべての中間結果（損失・勾配・新ペルソナ）がバージョン付きで DB
                に保存される
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {[
              {
                icon: Cpu,
                color: "text-blue-600 bg-blue-50",
                title: "① Simulate（シミュレーション）",
                desc: "現在のペルソナプロンプトを使って、過去のユーザーの質問に改めて回答します。「今のペルソナで答えたらどうなるか」を再現するステップです。",
                example:
                  "Q:「Pythonで非同期処理するには？」→ 現ペルソナで回答を再生成",
              },
              {
                icon: ArrowRight,
                color: "text-red-600 bg-red-50",
                title: "② Loss（ロス計算）",
                desc: "シミュレーションで生成された回答と、ユーザーが実際に好んだ回答を比較します。トーン、詳しさ、話題の焦点、パーソナライズの度合いにおける差分を自然言語で記述します。",
                example:
                  "「シミュレーション回答は冗長すぎる。ユーザーは箇条書きの簡潔な回答を好んでいた。コード例が不足している。」",
              },
              {
                icon: ArrowRight,
                color: "text-yellow-600 bg-yellow-50",
                title: "③ Gradient（勾配計算）",
                desc: "ロス（差分の記述）から、ペルソナをどう修正すべきかの具体的な指示を生成します。これが「テキスト勾配」です。",
                example:
                  "「回答を200文字以内に抑える指示を追加。必ずコード例を含める。箇条書き形式を優先する。」",
              },
              {
                icon: Brain,
                color: "text-green-600 bg-green-50",
                title: "④ Rewrite（書き換え）",
                desc: "テキスト勾配をペルソナプロンプトに適用し、新しいバージョンを生成します。良い部分は維持しつつ、指摘された問題点だけを修正します。新ペルソナはバージョン付きでDBに保存されます。",
                example:
                  "ペルソナ v0 →「丁寧に答える汎用AI」 → ペルソナ v1 →「簡潔にコード例付きで箇条書きで答えるAI」",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-3 p-3 border rounded-lg"
              >
                <span
                  className={`flex-shrink-0 w-8 h-8 rounded-lg ${item.color} flex items-center justify-center`}
                >
                  <item.icon size={16} />
                </span>
                <div className="flex-1">
                  <div className="font-medium text-sm">{item.title}</div>
                  <div className="text-sm text-gray-500">{item.desc}</div>
                  <div className="mt-1 text-xs text-gray-400 bg-gray-50 rounded px-2 py-1">
                    例: {item.example}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Example>
            3回の反復後、ペルソナが「あなたは何でも丁寧に答えるAIアシスタントです」(v0)
            から
            「あなたはソフトウェアエンジニア向けのAIアシスタントです。回答は箇条書きで簡潔に。
            必ずコード例を含め、パフォーマンスに関する注意点があれば補足してください」(v3)
            に進化します。これは<strong>モデル自体を再学習せずに</strong>
            実現しています。
          </Example>
        </section>

        {/* Method Comparison */}
        <section>
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
            <GitCompare size={20} className="text-purple-600" />
            手法の比較
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            PersonaAgent の効果を測定するために、LaMP
            ベンチマーク上で3つのベースライン手法と比較します。
            各手法は「ユーザーの過去の行動履歴（プロフィール）をどう活用するか」が異なります。
          </p>

          {/* LaMP explanation */}
          <div className="bg-gray-50 border rounded-lg p-4 mb-4">
            <h3 className="font-medium text-sm mb-2">LaMP ベンチマークとは</h3>
            <p className="text-sm text-gray-600 mb-2">
              Language Model Personalization (LaMP) は、LLM
              のパーソナライズ能力を測定するためのベンチマークです。 たとえば
              LaMP-1 では「ある研究者が過去に引用した論文リスト」が与えられ、
              「この研究者は新しい論文Xを引用するか？」を予測します。
            </p>

            {/* LaMP data example */}
            <div className="mt-3 bg-white border rounded-lg p-3 text-xs space-y-2">
              <div className="font-medium text-gray-700">
                LaMP-1 のデータ例（実際のデータセットより）
              </div>
              <div className="space-y-1.5">
                <div>
                  <span className="font-medium text-gray-600">
                    プロフィール（過去に引用した論文リスト）:
                  </span>
                  <div className="ml-2 text-gray-500 mt-0.5 space-y-0.5">
                    <div>
                      • "Accurate Estimators for Improving Minwise Hashing and
                      b-Bit Minwise Hashing"
                    </div>
                    <div>
                      • "b-Bit Minwise Hashing for Large-Scale Linear SVM"
                    </div>
                    <div className="text-gray-400">… 他多数</div>
                  </div>
                </div>
                <div>
                  <span className="font-medium text-gray-600">質問:</span>
                  <div className="ml-2 text-gray-500 mt-0.5">
                    「"Visual-audio integration for user authentication system
                    of partner robots"
                    という論文を書いた著者にとって、関連する参考文献はどちらか？
                    <br />
                    [1] "Pronunciation Modeling for Improved Spelling
                    Correction"
                    <br />
                    [2] "Path following algorithm for highly redundant
                    manipulators"」
                  </div>
                </div>
                <div>
                  <span className="font-medium text-gray-600">正解:</span>
                  <span className="ml-2 text-green-600 font-medium">[1]</span>
                  <span className="ml-1 text-gray-400">
                    ← この著者の過去の引用傾向から予測する
                  </span>
                </div>
              </div>
              <div className="text-gray-400 border-t pt-2 mt-2">
                各手法はこの著者のプロフィール（過去の引用論文リスト）をどう活用して正解を予測するかが異なります。
              </div>
            </div>

            <a
              href="https://arxiv.org/abs/2304.11406"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-2"
            >
              <BookOpen size={12} />
              LaMP 論文: "LaMP: When Large Language Models Meet Personalization"
              (arXiv:2304.11406)
            </a>
          </div>

          {/* Method cards */}
          <div className="space-y-4">
            {/* Direct */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-3 h-3 rounded-full bg-gray-400" />
                <h3 className="font-medium text-sm">
                  Direct Prompting（直接プロンプティング）
                </h3>
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                  ベースライン
                </span>
              </div>
              <p className="text-sm text-gray-500 mb-2">
                パーソナライズ一切なし。タスクの指示と入力だけを LLM
                に渡して回答させます。
                ユーザーのプロフィール情報は完全に無視されます。
                「人格のないAI」がどの程度正解できるかの下限を測るための手法です。
              </p>
              <div className="bg-gray-50 rounded p-2 text-xs text-gray-600">
                <div className="font-medium mb-1">処理の流れ:</div>
                <div>タスク指示 + 入力 → LLM → 予測</div>
                <div className="mt-1 text-gray-400">
                  プロフィールデータ: 使用しない
                </div>
              </div>
            </div>

            {/* RAG */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-3 h-3 rounded-full bg-blue-400" />
                <h3 className="font-medium text-sm">RAG-4（検索拡張生成）</h3>
                <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded">
                  ベースライン
                </span>
              </div>
              <p className="text-sm text-gray-500 mb-2">
                入力テキストとプロフィール内の各項目をベクトル埋め込みし、コサイン類似度で
                最も関連性の高い上位4件を取得してプロンプトに付与します。
                Retrieval-Augmented Generation (RAG) の標準的な適用です。
              </p>
              <div className="bg-blue-50 rounded p-2 text-xs text-blue-900">
                <div className="font-medium mb-1">処理の流れ:</div>
                <div>
                  入力をベクトル化 → プロフィール全項目とコサイン類似度計算 →
                  Top-4取得 → プロンプトに付与 → LLM → 予測
                </div>
                <div className="mt-1 text-blue-600">
                  利点: シンプルで速い / 欠点: 類似度検索だけで文脈理解がない
                </div>
              </div>
              <div className="mt-2 text-xs text-gray-400">
                <a
                  href="https://arxiv.org/abs/2005.11401"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  <BookOpen size={10} />
                  参考: "Retrieval-Augmented Generation for Knowledge-Intensive
                  NLP Tasks" (arXiv:2005.11401)
                </a>
              </div>
            </div>

            {/* ReAct */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-3 h-3 rounded-full bg-amber-400" />
                <h3 className="font-medium text-sm">ReAct（推論+行動）</h3>
                <span className="text-xs bg-amber-100 text-amber-600 px-2 py-0.5 rounded">
                  ベースライン
                </span>
              </div>
              <p className="text-sm text-gray-500 mb-2">
                LLM にプロフィール検索ツール (<code>search_profile</code>)
                を与え、 「何を調べるべきか考える → ツールで検索 →
                結果を見て考える → 回答する」
                というステップバイステップの推論ループを実行します。 LLM
                が自律的に必要な情報を探しに行くのが特徴です。
              </p>
              <div className="bg-amber-50 rounded p-2 text-xs text-amber-900">
                <div className="font-medium mb-1">処理の流れ:</div>
                <div>Thought: 「このユーザーの研究分野を調べる必要がある」</div>
                <div>Action: search_profile("machine learning")</div>
                <div>Observation: [関連するプロフィール項目]</div>
                <div>Thought: 「NLP寄りの研究者だとわかった」→ 最終回答</div>
                <div className="mt-1 text-amber-600">
                  利点: 能動的に情報を探せる / 欠点: 長期的なユーザー理解はない
                </div>
              </div>
              <div className="mt-2 text-xs text-gray-400">
                <a
                  href="https://arxiv.org/abs/2210.03629"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  <BookOpen size={10} />
                  参考: "ReAct: Synergizing Reasoning and Acting in Language
                  Models" (arXiv:2210.03629)
                </a>
              </div>
            </div>

            {/* PersonaAgent */}
            <div className="border-2 border-purple-300 rounded-lg p-4 bg-purple-50/30">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-3 h-3 rounded-full bg-purple-500" />
                <h3 className="font-medium text-sm">
                  PersonaAgent（本システム）
                </h3>
                <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded">
                  提案手法
                </span>
              </div>
              <p className="text-sm text-gray-500 mb-2">
                上記3手法の良い部分をすべて統合し、さらにテスト時アライメントで
                ユーザーごとのペルソナプロンプトを自動最適化します。
                評価時には各サンプル（＝各ユーザー）に対して以下をフルで実行します:
              </p>
              <div className="bg-purple-50 rounded p-2 text-xs text-purple-900 space-y-1">
                <div className="font-medium mb-1">
                  処理の流れ（1サンプルあたり）:
                </div>
                <div>
                  ① プロフィールからエピソード記憶を構築（ベクトル埋め込み付き）
                </div>
                <div>
                  ② エピソードからセマンティックプロフィールを LLM で要約生成
                </div>
                <div>
                  ③ テスト時アライメント 2反復（Simulate→Loss→Gradient→Rewrite ×
                  2）
                </div>
                <div>④ 最適化済みペルソナ + 記憶コンテキストで最終予測</div>
                <div className="mt-1 text-purple-600">
                  利点: 最も精度が高い / 欠点:
                  LLM呼び出し回数が多い（1サンプルあたり10回以上）
                </div>
              </div>
            </div>
          </div>

          {/* Comparison table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-sm border-collapse border rounded">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left py-2 px-3 font-medium">比較項目</th>
                  <th className="text-center py-2 px-3 font-medium text-gray-400">
                    Direct
                  </th>
                  <th className="text-center py-2 px-3 font-medium text-blue-500">
                    RAG-4
                  </th>
                  <th className="text-center py-2 px-3 font-medium text-amber-500">
                    ReAct
                  </th>
                  <th className="text-center py-2 px-3 font-medium text-purple-600">
                    PersonaAgent
                  </th>
                </tr>
              </thead>
              <tbody className="text-gray-600 text-xs">
                <tr className="border-b">
                  <td className="py-2 px-3">プロフィール活用</td>
                  <td className="py-2 px-3 text-center">✗</td>
                  <td className="py-2 px-3 text-center">類似度検索</td>
                  <td className="py-2 px-3 text-center">ツール検索</td>
                  <td className="py-2 px-3 text-center font-medium text-purple-600">
                    記憶 + 要約
                  </td>
                </tr>
                <tr className="border-b">
                  <td className="py-2 px-3">ユーザー理解</td>
                  <td className="py-2 px-3 text-center">なし</td>
                  <td className="py-2 px-3 text-center">表面的</td>
                  <td className="py-2 px-3 text-center">一時的</td>
                  <td className="py-2 px-3 text-center font-medium text-purple-600">
                    長期的
                  </td>
                </tr>
                <tr className="border-b">
                  <td className="py-2 px-3">ペルソナ最適化</td>
                  <td className="py-2 px-3 text-center">✗</td>
                  <td className="py-2 px-3 text-center">✗</td>
                  <td className="py-2 px-3 text-center">✗</td>
                  <td className="py-2 px-3 text-center font-medium text-purple-600">
                    テキスト勾配降下
                  </td>
                </tr>
                <tr className="border-b">
                  <td className="py-2 px-3">LLM 呼び出し/サンプル</td>
                  <td className="py-2 px-3 text-center">1回</td>
                  <td className="py-2 px-3 text-center">1回</td>
                  <td className="py-2 px-3 text-center">2-5回</td>
                  <td className="py-2 px-3 text-center">10回以上</td>
                </tr>
                <tr>
                  <td className="py-2 px-3">処理速度</td>
                  <td className="py-2 px-3 text-center">⚡ 最速</td>
                  <td className="py-2 px-3 text-center">⚡ 速い</td>
                  <td className="py-2 px-3 text-center">普通</td>
                  <td className="py-2 px-3 text-center">遅い（高精度）</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Research Landscape */}
        <section>
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
            <BookOpen size={20} className="text-teal-600" />
            LLM パーソナライゼーション評価の研究動向
          </h2>
          <p className="text-sm text-gray-600 mb-2">
            パーソナライゼーションの評価は「<strong>何を測るか</strong>
            」（タスク出力の質 / 嗜好への適合度 / 記憶の正確性）と 「
            <strong>どう測るか</strong>」（自動指標 / LLM-as-judge /
            人間評価）の2軸で整理できます。
            この分野はまだ発展途上で、確立された単一のベストプラクティスはありませんが、
            複数のベンチマークと評価手法が提案されています。
          </p>
          <p className="text-sm text-gray-600 mb-4">
            以下では、現時点で主要なベンチマーク・評価手法・注目手法を網羅的に紹介します。
          </p>

          {/* Task-based benchmarks */}
          <div className="border rounded-lg p-4 mb-4">
            <h3 className="font-medium text-sm mb-1">
              タスクベースのベンチマーク
            </h3>
            <p className="text-xs text-gray-500 mb-3">
              「ユーザーの過去の行動データを使って、特定のタスク（分類・生成）をどれだけ正確にこなせるか」を測定するアプローチ。
              最も広く使われているカテゴリで、客観的な数値比較が可能。
            </p>
            <div className="space-y-4">
              <DetailedCard
                name="LaMP"
                venue="ACL 2024 (Long Papers)"
                highlight
                url="https://arxiv.org/abs/2304.11406"
              >
                <p>
                  LLM パーソナライゼーション評価の
                  <strong>最初の体系的ベンチマーク</strong>。
                  7つのタスク（分類3＋生成4）を収録し、ユーザープロファイルからの検索拡張でLLMの個人適応能力を評価します。
                </p>
                <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
                  <div>• Citation Identification（引用予測）</div>
                  <div>• Movie Tagging（映画タグ付け）</div>
                  <div>• Product Rating（商品評価予測）</div>
                  <div>• News Headline Generation</div>
                  <div>• Scholarly Title Generation</div>
                  <div>• Email Subject Generation</div>
                  <div>• Tweet Paraphrasing</div>
                </div>
                <p className="mt-2">
                  2つの評価設定を提供：<strong>user-based split</strong>
                  （新規ユーザー向け汎化）と<strong>time-based split</strong>
                  （既存ユーザーの将来予測）。
                  ファインチューニング設定で平均約23.5%、ゼロショット設定で約12.2%の相対改善を報告。
                  本プロジェクトではこのベンチマークの LaMP-1（Citation
                  Identification）を使用しています。
                </p>
                <div className="mt-1 text-[10px] text-gray-400">
                  指標: Accuracy, F1, MAE/RMSE, ROUGE-1/L（タスクごとに設定）
                </div>
              </DetailedCard>

              <DetailedCard
                name="LongLaMP"
                venue="2024"
                url="https://arxiv.org/abs/2407.11016"
              >
                <p>
                  LaMP の拡張で<strong>長文テキスト生成に特化</strong>
                  したベンチマーク。 LaMP
                  のタスクは短いラベルやタイトル生成が中心でしたが、LongLaMP
                  ではメール文面補完やレビュー全文生成など、
                  より実用的なシナリオを対象にしています。
                </p>
                <p className="mt-1">
                  短い入力コンテキストから長文を生成するタスク設計で、RAGフレームワークによるパーソナライゼーション手法の有効性を検証。
                  パーソナライズが長文生成の品質にどう影響するかを定量的に示した点が貢献。
                </p>
                <div className="mt-1 text-[10px] text-gray-400">
                  指標: ROUGE, BERTScore ｜ データ: Hugging Face で公開
                </div>
              </DetailedCard>

              <DetailedCard
                name="LaMP-QA"
                venue="2025"
                url="https://arxiv.org/abs/2506.00137"
              >
                <p>
                  パーソナライズされた<strong>質問応答（QA）</strong>
                  に焦点を当てたベンチマーク。 LaMP や LongLaMP
                  が「書き手のスタイルを模倣するコンテンツ生成」を対象にしていたのに対し、
                  LaMP-QA
                  は「ユーザーの情報ニーズや嗜好に合わせた回答の生成」を評価します。
                </p>
                <p className="mt-1">
                  SE-PQA データセットをベースに、Gemini 1.5 Pro
                  を使って単純なファクトイド質問を除外し、
                  パーソナライゼーションが本質的に必要な質問のみに精製。
                  同じ質問でもユーザーによって「良い回答」が異なるケースを明示的にモデリングしています。
                </p>
              </DetailedCard>
            </div>
          </div>

          {/* Preference-based */}
          <div className="border rounded-lg p-4 mb-4">
            <h3 className="font-medium text-sm mb-1">嗜好・選好ベースの評価</h3>
            <p className="text-xs text-gray-500 mb-3">
              タスクの正解ラベルではなく、「ユーザーの好みにどれだけ合致しているか」を測定するアプローチ。
              人間の主観的な選好をモデル化・シミュレートする点が特徴。
            </p>
            <div className="space-y-4">
              <DetailedCard
                name="PersonalLLM"
                venue="ICLR 2025"
                url="https://proceedings.iclr.cc/paper_files/paper/2025/file/a730abbcd6cf4a371ca9545db5922442-Paper-Conference.pdf"
              >
                <p>
                  10,402 プロンプト × 8 つの LLM（GPT-4o, Claude 3 Opus,
                  Gemini-Pro-1.5, Command-R-Plus
                  等）による応答で構成された大規模データセット。
                  報酬モデル（Llama3, Mistral, Gemma ベース）の
                  <strong>Dirichlet 加重混合</strong>により、
                  ユーザー固有の嗜好プロフィールを合成的にシミュレートします。
                </p>
                <p className="mt-1">
                  In-context personalization（"winning only"
                  ショット選択）で報酬適合度が 0.42→0.52 に改善するが、
                  全体的な改善幅は控えめ。「ユーザーの好みを少数の例から正確に表現することの難しさ」を定量的に示した重要な研究。
                  few-shot で嗜好を伝える手法の限界が浮き彫りになっています。
                </p>
              </DetailedCard>

              <DetailedCard
                name="PrefEval"
                venue="ICLR 2025"
                url="https://prefeval.github.io/"
              >
                <p>
                  <strong>マルチセッション会話</strong>
                  における嗜好追従能力を評価するベンチマーク。 3,000
                  の手動キュレーションされた質問-嗜好ペア（20
                  トピック）で構成されています。 嗜好は2種類に分類されます：
                </p>
                <ul className="mt-1 list-disc list-inside space-y-0.5">
                  <li>
                    <strong>明示的嗜好</strong>
                    ：「箇条書きで答えてください」のように直接指定
                  </li>
                  <li>
                    <strong>暗黙的嗜好</strong>
                    ：会話の文脈から間接的に推測する必要があるもの
                  </li>
                </ul>
                <p className="mt-1">
                  評価形式は生成タスク（LLM-as-judge
                  で採点）と分類タスク（MCQ）の2種類。
                  明示的なプロンプトなしでは嗜好追従精度が
                  <strong>10% 未満</strong>であることが判明し、
                  暗黙的な嗜好の推論は明示的なものよりさらに困難であることを示しました。
                </p>
              </DetailedCard>

              <DetailedCard
                name="PERG"
                venue="EMNLP 2025 Findings"
                url="https://aclanthology.org/2025.findings-emnlp.870.pdf"
              >
                <p>
                  パーソナライゼーションと
                  <strong>正確性・頑健性のトレードオフ</strong>
                  を評価する初めてのベンチマーク。
                  MMLU、TruthfulQA、CommonsenseQA
                  の各問題に「関連する嗜好」と「無関連な嗜好」を付与し、 LLM
                  が嗜好に従いつつも事実に基づく正確な回答を維持できるかを測定します。
                </p>
                <p className="mt-1">
                  LLM のアライメント失敗率は 10% 以下だが、
                  <strong>嗜好への過剰適合（sycophancy）</strong>
                  により正確性が低下するリスクが存在することを報告。
                  「ユーザーの好みに迎合しすぎて嘘をつく」問題への警鐘を鳴らした研究です。
                </p>
              </DetailedCard>
            </div>
          </div>

          {/* Dialogue & interaction */}
          <div className="border rounded-lg p-4 mb-4">
            <h3 className="font-medium text-sm mb-1">
              対話・インタラクションベースの評価
            </h3>
            <p className="text-xs text-gray-500 mb-3">
              単発のタスク評価ではなく、複数ターンの対話や長期的なインタラクションを通じた
              パーソナライゼーション能力を評価するアプローチ。最も実用に近い設定。
            </p>
            <div className="space-y-4">
              <DetailedCard
                name="PersonaLens"
                venue="ACL 2025 Findings"
                url="https://aclanthology.org/2025.findings-acl.927.pdf"
              >
                <p>
                  対話型 AI アシスタントのパーソナライゼーション能力を
                  <strong>多角的に同時評価</strong>するフレームワーク。
                  2つの対話設定を用意しています：
                </p>
                <ul className="mt-1 list-disc list-inside space-y-0.5">
                  <li>
                    <strong>Task-Specific Dialogue (TSD)</strong>
                    ：単一タスクに特化した対話
                  </li>
                  <li>
                    <strong>Task-Mixed Dialogue (TMD)</strong>
                    ：複数タスクが混在する自然な対話
                  </li>
                </ul>
                <p className="mt-1">
                  タスク完了率（TCR）、パーソナライゼーション度（P）、自然さ（Naturalness）、一貫性（Coherence）の
                  <strong>4軸を同時に測定</strong>
                  し、それらのトレードオフを分析。
                  パーソナライズを強化するとタスク完了率が下がるケースがあることを実証しています。
                </p>
              </DetailedCard>

              <DetailedCard
                name="AlpsBench"
                venue="2026"
                url="https://arxiv.org/abs/2603.26680"
              >
                <p>
                  LLM パーソナライゼーションの
                  <strong>ライフサイクル全体</strong>
                  を評価する最新のベンチマーク（2026年3月公開）。
                  既存のベンチマークが「ある時点でのスナップショット評価」に留まっていた問題に対処し、
                  パーソナライゼーションの4つのフェーズを網羅的に評価します：
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-gray-100 rounded p-1.5">
                    <div className="font-medium">① 抽出 (Extraction)</div>
                    <div className="text-gray-500">
                      対話からユーザー情報を正確に抽出できるか
                    </div>
                  </div>
                  <div className="bg-gray-100 rounded p-1.5">
                    <div className="font-medium">② 更新 (Update)</div>
                    <div className="text-gray-500">
                      嗜好の変化を追跡・反映できるか
                    </div>
                  </div>
                  <div className="bg-gray-100 rounded p-1.5">
                    <div className="font-medium">③ 検索 (Retrieval)</div>
                    <div className="text-gray-500">
                      必要な情報を正確に呼び出せるか
                    </div>
                  </div>
                  <div className="bg-gray-100 rounded p-1.5">
                    <div className="font-medium">④ 活用 (Utilization)</div>
                    <div className="text-gray-500">
                      取得した情報を応答生成に有効活用できるか
                    </div>
                  </div>
                </div>
                <p className="mt-2">
                  合成対話に依存する既存ベンチマーク（PersonaMem
                  等）との分布ギャップを解消するため、
                  <strong>実際の長期的なヒューマン-LLM 対話データ</strong>
                  を活用。 関連ベンチマーク PersonaMem
                  v2（プロファイル変遷の追跡）、HaluMem（メモリ幻覚の検出）も参照。
                </p>
              </DetailedCard>
            </div>
          </div>

          {/* Metrics */}
          <div className="border rounded-lg p-4 mb-4">
            <h3 className="font-medium text-sm mb-1">評価指標の動向</h3>
            <p className="text-xs text-gray-500 mb-3">
              「パーソナライズされた応答が良いかどうか」を自動的に測定する指標自体の研究も進んでいます。
              従来の ROUGE や BLEU
              では「スタイルの適合度」を十分に測れないという問題意識が背景にあります。
            </p>
            <div className="space-y-4">
              <DetailedCard
                name="ExPerT"
                venue="2025"
                url="https://arxiv.org/abs/2501.14956"
              >
                <p>
                  パーソナライズ生成の品質を
                  <strong>コンテンツとスタイルに分離して評価</strong>
                  する新しいメトリクス。
                  「内容が正しいか」と「ユーザーの好む口調・形式で書かれているか」を独立に採点します。
                </p>
                <p className="mt-1">
                  コンテンツ/スタイルの平均集約で人間判断との一致率
                  <strong>74%</strong>を達成し、 従来の LLM
                  ベースメトリクス（約69%）を上回る性能。 ROUGE
                  がパーソナライズ生成特有の「スタイル適合」を測れない問題への解決策として提案されています。
                  説明可能かつ監査可能な評価を志向している点も特徴です。
                </p>
              </DetailedCard>
            </div>
            <div className="mt-3 bg-gray-50 rounded p-3 text-xs text-gray-600 space-y-2">
              <div className="font-medium text-gray-700">
                評価指標の進化の流れ
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="bg-gray-200 rounded px-2 py-1 text-center">
                  <div className="font-medium">第1世代</div>
                  <div className="text-[10px]">ROUGE / F1 / BLEU</div>
                  <div className="text-[10px] text-gray-400">
                    テキスト表面の一致度
                  </div>
                </div>
                <span className="text-gray-400">→</span>
                <div className="bg-blue-100 rounded px-2 py-1 text-center">
                  <div className="font-medium">第2世代</div>
                  <div className="text-[10px]">LLM-as-judge</div>
                  <div className="text-[10px] text-gray-400">
                    意味的な品質を LLM が採点
                  </div>
                </div>
                <span className="text-gray-400">→</span>
                <div className="bg-green-100 rounded px-2 py-1 text-center">
                  <div className="font-medium">第3世代</div>
                  <div className="text-[10px]">ExPerT 等</div>
                  <div className="text-[10px] text-gray-400">
                    コンテンツ+スタイル分離評価
                  </div>
                </div>
              </div>
              <div className="text-gray-400 mt-1">
                自動指標だけでは不十分という認識が広がり、マルチ評価（自動指標 +
                LLM判定 + 人間評価）の組み合わせが主流に。
                特にパーソナライゼーションでは「正しさ」と「ユーザー適合度」を別々に測る必要がある。
              </div>
            </div>
          </div>

          {/* Key methods */}
          <div className="border rounded-lg p-4 mb-4">
            <h3 className="font-medium text-sm mb-1">注目すべき手法</h3>
            <p className="text-xs text-gray-500 mb-3">
              PersonaAgent
              とは異なるアプローチでパーソナライゼーションを実現する手法。
              それぞれの強みと弱みを理解することで、PersonaAgent
              の位置づけが明確になります。
            </p>
            <div className="space-y-4">
              <DetailedCard
                name="OPPU (One PEFT Per User)"
                venue="EMNLP 2024"
                url="https://aclanthology.org/2024.emnlp-main.372.pdf"
              >
                <p>
                  ユーザーごとにパーソナライズされた
                  <strong>
                    PEFT（Parameter-Efficient Fine-Tuning）モジュール
                  </strong>
                  を学習する手法。
                  LoRA等のアダプターをユーザーごとに個別に訓練し、パラメトリックなユーザー知識（重みに埋め込まれた知識）と
                  非パラメトリック知識（検索・プロファイルから取得した知識）を統合します。
                </p>
                <p className="mt-1">
                  LaMP 上で既存のプロンプトベース手法を大幅に上回る性能を達成。
                  行動シフト（ユーザーの好みが時間とともに変化する現象）への対応力や、
                  アクティビティレベルが異なるユーザーのモデリングでも優位性を示しています。
                </p>
                <div className="mt-1 text-[10px] text-gray-400">
                  PersonaAgent との違い：OPPU
                  はモデルの重みを変更するが、PersonaAgent
                  はプロンプトのみを最適化（テスト時アライメント）
                </div>
              </DetailedCard>

              <DetailedCard
                name="CHAMELEON"
                venue="NAACL"
                url="https://yijingz02.github.io/files/CHAMELEON_NAACL_.pdf"
              >
                <p>
                  自己生成したユーザー嗜好データと
                  <strong>埋め込み編集（representation editing）</strong>
                  を組み合わせたフレームワーク。 LLM
                  自身にユーザーの嗜好を反映した合成データを生成させ、そのデータを使って
                  モデルの内部表現を直接編集することでパーソナライゼーションを実現します。
                </p>
                <p className="mt-1">
                  LaMP ベンチマーク上でベースラインを<strong>平均 40%</strong>{" "}
                  上回る性能を達成。
                  特に注目すべきは未知ユーザー（訓練時に見ていないユーザー）への汎化が可能な点。
                  ファインチューニング不要で、推論時に適用できる軽量なアプローチです。
                </p>
                <div className="mt-1 text-[10px] text-gray-400">
                  PersonaAgent との違い：CHAMELEON
                  は内部表現の編集、PersonaAgent
                  はシステムプロンプトのテキスト最適化
                </div>
              </DetailedCard>
            </div>
          </div>

          {/* Summary */}
          <div className="bg-teal-50 border border-teal-200 rounded-lg p-4">
            <div className="font-medium text-sm text-teal-800 mb-2">
              研究動向のまとめ
            </div>
            <ul className="text-xs text-teal-700 space-y-2 list-disc list-inside">
              <li>
                <strong>評価対象の拡大</strong>：短文生成（LaMP）→
                長文生成（LongLaMP）→ 対話・QA（LaMP-QA, PersonaLens）→
                記憶ライフサイクル（AlpsBench）と、より実用シナリオに近づいている
              </li>
              <li>
                <strong>嗜好表現の多様性</strong>
                ：明示的嗜好だけでなく、暗黙的嗜好（対話中に間接的に表現される好み）の推論能力が重要な評価軸に。PrefEval
                が示すように、暗黙的な嗜好の追従は現在の LLM にとって依然困難
              </li>
              <li>
                <strong>頑健性の重視</strong>
                ：パーソナライゼーションと正確性・安全性のトレードオフが新たな研究テーマに。PERG
                が示すように、ユーザーの好みに迎合しすぎて事実を曲げるリスクがある
              </li>
              <li>
                <strong>合成 vs 実データ</strong>
                ：合成対話ベースのベンチマークの限界が認識され、AlpsBench
                のように実対話データの活用が進みつつある
              </li>
              <li>
                <strong>手法の多様化</strong>
                ：プロンプト最適化（PersonaAgent）、PEFT（OPPU）、表現編集（CHAMELEON）など、異なるレベルでのパーソナライゼーションが研究されている
              </li>
              <li>
                <strong>PersonaAgent の位置づけ</strong>
                ：LaMP（タスクベース）で評価しているが、今後は PrefEval
                のような嗜好追従評価や、ExPerT
                のようなスタイル分離メトリクスでの評価、さらには AlpsBench
                のようなライフサイクル全体の評価への拡張余地がある
              </li>
            </ul>
          </div>
        </section>

        {/* Technical Details */}
        <section>
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
            <Zap size={20} className="text-indigo-600" />
            技術的な補足
          </h2>

          {/* System Architecture */}
          <div className="border rounded-lg p-4 mb-4">
            <div className="font-medium text-gray-800 mb-3">
              システムアーキテクチャ
            </div>
            <div className="flex flex-col gap-2">
              {/* Frontend */}
              <div className="border-2 border-blue-300 rounded-lg p-3 bg-blue-50">
                <div className="text-xs font-bold text-blue-700 mb-1">
                  Frontend (React + Vite + Tailwind)
                </div>
                <div className="flex gap-2 text-xs text-blue-600">
                  <span className="bg-white rounded px-2 py-0.5 border border-blue-200">
                    ChatPage
                  </span>
                  <span className="bg-white rounded px-2 py-0.5 border border-blue-200">
                    EvaluationPage
                  </span>
                  <span className="bg-white rounded px-2 py-0.5 border border-blue-200">
                    AboutPage
                  </span>
                </div>
              </div>
              <div className="text-center text-gray-400 text-xs">
                ↕ HTTP / JSON
              </div>
              {/* API */}
              <div className="border-2 border-green-300 rounded-lg p-3 bg-green-50">
                <div className="text-xs font-bold text-green-700 mb-1">
                  API Layer (FastAPI)
                </div>
                <div className="flex gap-2 text-xs text-green-600">
                  <span className="bg-white rounded px-2 py-0.5 border border-green-200">
                    /api/chat
                  </span>
                  <span className="bg-white rounded px-2 py-0.5 border border-green-200">
                    /api/users
                  </span>
                  <span className="bg-white rounded px-2 py-0.5 border border-green-200">
                    /api/evaluation
                  </span>
                </div>
              </div>
              <div className="text-center text-gray-400 text-xs">↕</div>
              {/* Core */}
              <div className="border-2 border-purple-300 rounded-lg p-3 bg-purple-50">
                <div className="text-xs font-bold text-purple-700 mb-2">
                  Core Domain (Python)
                </div>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="bg-white rounded p-2 border border-purple-200 text-xs">
                    <div className="font-medium text-purple-700">
                      Agent Service
                    </div>
                    <div className="text-gray-500 mt-0.5">
                      チャット処理
                      <br />
                      プラグイン呼び出し
                    </div>
                  </div>
                  <div className="bg-white rounded p-2 border border-purple-200 text-xs">
                    <div className="font-medium text-purple-700">
                      Persona Manager
                    </div>
                    <div className="text-gray-500 mt-0.5">
                      ペルソナバージョン管理
                      <br />
                      アライメントエンジン
                    </div>
                  </div>
                  <div className="bg-white rounded p-2 border border-purple-200 text-xs">
                    <div className="font-medium text-purple-700">
                      Memory Manager
                    </div>
                    <div className="text-gray-500 mt-0.5">
                      エピソード記憶
                      <br />
                      セマンティック記憶
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded p-2 border border-purple-200 text-xs">
                  <div className="font-medium text-purple-700">
                    Evaluation Pipeline
                  </div>
                  <div className="text-gray-500 mt-0.5">
                    Direct / RAG / ReAct / PersonaAgent ベースライン ｜ LaMP
                    データローダー ｜ メトリクス計算
                  </div>
                </div>
              </div>
              <div className="text-center text-gray-400 text-xs">↕</div>
              {/* Infra */}
              <div className="border-2 border-gray-300 rounded-lg p-3 bg-gray-50">
                <div className="text-xs font-bold text-gray-700 mb-1">
                  Infrastructure
                </div>
                <div className="flex gap-2 text-xs text-gray-600">
                  <span className="bg-white rounded px-2 py-0.5 border border-gray-200">
                    SQLite (aiosqlite)
                  </span>
                  <span className="bg-white rounded px-2 py-0.5 border border-gray-200">
                    Azure OpenAI / Ollama
                  </span>
                  <span className="bg-white rounded px-2 py-0.5 border border-gray-200">
                    Embedding API
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Data Flow */}
          <div className="border rounded-lg p-4 mb-4">
            <div className="font-medium text-gray-800 mb-3">
              チャットリクエストのデータフロー
            </div>
            <div className="space-y-1 text-xs font-mono bg-gray-900 text-green-400 rounded-lg p-4 overflow-x-auto">
              <div className="text-gray-500">
                {"// "}ユーザーがメッセージを送信
              </div>
              <div>POST /api/chat</div>
              <div> │</div>
              <div> ├─ MemoryManager.get_context()</div>
              <div> │ ├─ EpisodicMemory.retrieve_similar(query, top_k=5)</div>
              <div> │ └─ SemanticMemory.maybe_rebuild()</div>
              <div> │</div>
              <div> ├─ PersonaManager.get_current_prompt()</div>
              <div> │</div>
              <div> ├─ Agent 作成</div>
              <div>
                {" "}
                │ ├─ instructions ={" "}
                <span className="text-yellow-300">ペルソナ</span> +{" "}
                <span className="text-blue-300">記憶コンテキスト</span>
              </div>
              <div> │ └─ plugins = [Memory, Search, Reasoning]</div>
              <div> │</div>
              <div> ├─ agent.run(message)</div>
              <div>
                {" "}
                │ └─{" "}
                <span className="text-gray-500">
                  ツール呼び出しが発生する場合あり
                </span>
              </div>
              <div> │</div>
              <div> ├─ MemoryManager.record_interaction()</div>
              <div> └─ chat_history テーブルに保存</div>
              <div></div>
              <div className="text-gray-500">
                {"// "}ChatResponse をフロントエンドに返却
              </div>
            </div>
          </div>

          {/* Tech details */}
          <div className="space-y-3 text-sm text-gray-600">
            <div className="border rounded-lg p-3">
              <div className="font-medium text-gray-800 mb-1">
                Microsoft Agent Framework
              </div>
              <p>
                PersonaAgent は Microsoft の Agent Framework
                上に構築されています。
                各エージェント（チャット、シミュレーション、評価、勾配計算、書き換え）は
                すべて <code>Agent</code> クラスのインスタンスとして実装され、
                ツール呼び出しやセッション管理が統一的に処理されます。
              </p>
            </div>
            <div className="border rounded-lg p-3">
              <div className="font-medium text-gray-800 mb-1">
                ベクトル埋め込み
              </div>
              <p>
                エピソード記憶のベクトル検索には Azure OpenAI の Embedding API
                （text-embedding-3-small / large）を使用します。
                ローカルのモデルは不要で、PyTorch の依存もありません。
              </p>
            </div>
            <div className="border rounded-lg p-3">
              <div className="font-medium text-gray-800 mb-1">ストレージ</div>
              <p>
                すべてのデータ（エピソード、セマンティックプロフィール、ペルソナバージョン、評価結果）は
                SQLite に保存されます。外部データベースサービスは不要です。
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
