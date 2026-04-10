import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSettings, updateSettings, type AppSettings } from "../api";
import { Save, Loader2, CheckCircle2, Settings, FileText } from "lucide-react";

export default function AdminPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Partial<AppSettings>>({});
  const [saved, setSaved] = useState(false);

  const { data: settings, isLoading } = useQuery({
    queryKey: ["settings"],
    queryFn: fetchSettings,
  });

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const [saveError, setSaveError] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: () => updateSettings(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      setSaved(true);
      setSaveError(null);
      setTimeout(() => setSaved(false), 2000);
    },
    onError: () => {
      setSaveError("保存に失敗しました");
    },
  });

  const update = (key: keyof AppSettings, value: string | number) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="px-6 py-4 border-b bg-white flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Settings size={20} />
            管理画面
          </h1>
          <p className="text-sm text-gray-500">
            ランタイム設定の変更（再起動するとリセットされます）
          </p>
        </div>
        <button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="flex items-center gap-1 text-sm bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {saveMutation.isPending ? (
            <Loader2 size={14} className="animate-spin" />
          ) : saved ? (
            <CheckCircle2 size={14} />
          ) : (
            <Save size={14} />
          )}
          {saved ? "保存しました" : "保存"}
        </button>
      </div>

      {saveError && (
        <div className="mx-6 mt-2 px-3 py-2 bg-red-50 border border-red-200 rounded text-xs text-red-600">
          ⚠️ {saveError}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Memory Settings */}
        <SettingsCard title="メモリ設定">
          <NumberField
            label="Episodic Top-K"
            description="チャット時に取得する関連エピソード数"
            value={form.episodic_top_k ?? 5}
            onChange={(v) => update("episodic_top_k", v)}
          />
          <NumberField
            label="Semantic Rebuild Interval"
            description="何件の新しいエピソードごとにセマンティックプロフィールを再構築するか"
            value={form.semantic_rebuild_interval ?? 10}
            onChange={(v) => update("semantic_rebuild_interval", v)}
          />
        </SettingsCard>

        {/* Alignment Settings */}
        <SettingsCard title="テスト時アライメント設定">
          <NumberField
            label="Batch Size"
            description="アライメント時にリプレイする直近のエピソード数"
            value={form.alignment_batch_size ?? 5}
            onChange={(v) => update("alignment_batch_size", v)}
          />
          <NumberField
            label="Iterations"
            description="テキスト勾配降下の反復回数"
            value={form.alignment_iterations ?? 3}
            onChange={(v) => update("alignment_iterations", v)}
          />
        </SettingsCard>

        {/* Evaluation Settings */}
        <SettingsCard title="評価設定">
          <NumberField
            label="Eval Concurrency"
            description="評価時のサンプル並列処理数（Direct/RAG/ReActに適用。PersonaAgentは自動的に上限3に制限されます）"
            value={form.eval_concurrency ?? 5}
            onChange={(v) => update("eval_concurrency", v)}
          />
        </SettingsCard>

        {/* LLM Info (read-only) */}
        <SettingsCard title="LLM 設定（読み取り専用）">
          <ReadOnlyField label="Provider" value={form.llm_provider ?? ""} />
          <ReadOnlyField
            label="Chat Model"
            value={form.azure_openai_deployment ?? ""}
          />
          <ReadOnlyField
            label="Embedding Model"
            value={form.embedding_deployment ?? ""}
          />
          <p className="text-xs text-gray-400 mt-2">
            LLM設定の変更は .env ファイルを編集してサーバーを再起動してください
          </p>
        </SettingsCard>

        {/* Prompts */}
        <SettingsCard
          title="アライメント プロンプト"
          icon={<FileText size={16} />}
        >
          <PromptField
            label="Simulate System Prompt"
            description="SimulationAgent のシステムプロンプト。{persona_prompt} と {memory_context} がプレースホルダーとして使用可能。"
            value={form.simulate_system_prompt ?? ""}
            onChange={(v) => update("simulate_system_prompt", v)}
          />
          <PromptField
            label="Loss System Prompt"
            description="EvaluationAgent のシステムプロンプト。シミュレーション結果と実際の応答を比較する指示。"
            value={form.loss_system_prompt ?? ""}
            onChange={(v) => update("loss_system_prompt", v)}
          />
          <PromptField
            label="Gradient System Prompt"
            description="GradientAgent のシステムプロンプト。テキスト損失からペルソナ修正指示を導出する指示。"
            value={form.gradient_system_prompt ?? ""}
            onChange={(v) => update("gradient_system_prompt", v)}
          />
          <PromptField
            label="Rewrite System Prompt"
            description="RewriteAgent のシステムプロンプト。勾配を適用してペルソナを書き換える指示。"
            value={form.rewrite_system_prompt ?? ""}
            onChange={(v) => update("rewrite_system_prompt", v)}
          />
        </SettingsCard>
      </div>
    </div>
  );
}

function SettingsCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-lg border p-4">
      <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
        {icon}
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function NumberField({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <p className="text-xs text-gray-400 mb-1">{description}</p>
      <input
        type="number"
        className="border rounded px-3 py-1.5 text-sm w-32"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        min={1}
      />
    </div>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <div className="text-sm text-gray-500 bg-gray-50 rounded px-3 py-1.5 mt-1">
        {value}
      </div>
    </div>
  );
}

function PromptField({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <p className="text-xs text-gray-400 mb-1">{description}</p>
      <textarea
        className="w-full border rounded px-3 py-2 text-xs font-mono resize-y min-h-[100px]"
        rows={6}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
