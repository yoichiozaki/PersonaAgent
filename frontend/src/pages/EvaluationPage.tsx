import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchTasks,
  fetchEvalRuns,
  fetchComparison,
  startEvalRun,
  clearEvalRuns,
  type TaskInfo,
  type EvalRun,
} from "../api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Play,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
} from "lucide-react";

const METHODS = ["direct", "rag", "react", "persona_agent"] as const;
const METHOD_COLORS: Record<string, string> = {
  direct: "#94a3b8",
  rag: "#60a5fa",
  react: "#f59e0b",
  persona_agent: "#8b5cf6",
};
const METHOD_LABELS: Record<string, string> = {
  direct: "Direct Prompting",
  rag: "RAG-4",
  react: "ReAct",
  persona_agent: "PersonaAgent",
};
const METHOD_DESCRIPTIONS: Record<string, string> = {
  direct: "No personalization. Task + input only.",
  rag: "Top-4 similar profile items via embedding search.",
  react: "Tool-augmented step-by-step reasoning.",
  persona_agent: "Full system: persona + memory + alignment.",
};

export default function EvaluationPage() {
  const queryClient = useQueryClient();
  const [selectedTask, setSelectedTask] = useState<string>("LaMP-1");
  const [sampleSize, setSampleSize] = useState(50);

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks"],
    queryFn: fetchTasks,
  });

  const { data: runs = [] } = useQuery({
    queryKey: ["eval-runs"],
    queryFn: fetchEvalRuns,
    refetchInterval: (query) => {
      const data = query.state.data as EvalRun[] | undefined;
      return data?.some((r) => r.status === "running") ? 2000 : 10000;
    },
  });

  const { data: comparison = [] } = useQuery({
    queryKey: ["comparison", selectedTask],
    queryFn: () => fetchComparison(selectedTask),
    refetchInterval: () => {
      return runs.some((r: EvalRun) => r.status === "running") ? 5000 : false;
    },
  });

  const runMutation = useMutation({
    mutationFn: ({ task, method }: { task: string; method: string }) =>
      startEvalRun(task, method, sampleSize),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["eval-runs"] });
      queryClient.invalidateQueries({ queryKey: ["comparison", selectedTask] });
    },
  });

  const clearMutation = useMutation({
    mutationFn: () => clearEvalRuns(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["eval-runs"] });
      queryClient.invalidateQueries({ queryKey: ["comparison", selectedTask] });
    },
  });

  // Build chart data from comparison
  const chartData = buildChartData(comparison);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b bg-white">
        <h1 className="text-lg font-bold">Evaluation Dashboard</h1>
        <p className="text-sm text-gray-500">
          LaMP ベンチマークで PersonaAgent とベースライン手法を比較評価します
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Controls */}
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Run Evaluation</h2>
            <p className="text-xs text-gray-400">
              手法を選んでクリック — データ取得から評価まで自動実行されます
            </p>
          </div>
          <div className="flex flex-wrap gap-3 items-end mb-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Task</label>
              <select
                className="border rounded px-2 py-1 text-sm"
                value={selectedTask}
                onChange={(e) => setSelectedTask(e.target.value)}
              >
                {tasks.map((t: TaskInfo) => (
                  <option key={t.name} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Sample Size
              </label>
              <input
                type="number"
                className="border rounded px-2 py-1 text-sm w-24"
                value={sampleSize}
                onChange={(e) => setSampleSize(Number(e.target.value))}
                min={1}
                max={1000}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {METHODS.map((method) => (
              <button
                key={method}
                onClick={() =>
                  runMutation.mutate({ task: selectedTask, method })
                }
                disabled={runMutation.isPending}
                className="flex flex-col items-start gap-1 text-left text-white rounded-lg px-3 py-2 hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: METHOD_COLORS[method] }}
              >
                <span className="flex items-center gap-1 text-sm font-medium">
                  <Play size={12} />
                  {METHOD_LABELS[method]}
                </span>
                <span className="text-xs opacity-80">
                  {METHOD_DESCRIPTIONS[method]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Chart */}
        {chartData.length > 0 && (
          <div className="bg-white rounded-lg border p-4">
            <h2 className="text-sm font-semibold mb-3">
              Results Comparison — {selectedTask}
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="metric" />
                <YAxis />
                <Tooltip />
                <Legend />
                {METHODS.map((method) => (
                  <Bar
                    key={method}
                    dataKey={method}
                    name={METHOD_LABELS[method]}
                    fill={METHOD_COLORS[method]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Runs Table */}
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Evaluation Runs</h2>
            {runs.length > 0 && (
              <button
                onClick={() => {
                  if (confirm("すべての評価結果を削除しますか？"))
                    clearMutation.mutate();
                }}
                disabled={clearMutation.isPending}
                className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 px-2 py-1 rounded border border-red-200 hover:bg-red-50"
              >
                <Trash2 size={12} />
                クリア
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Task</th>
                  <th className="py-2 px-2">Method</th>
                  <th className="py-2 px-2">Progress</th>
                  <th className="py-2 px-2">Metrics</th>
                  <th className="py-2 px-2">Time</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run: EvalRun) => (
                  <tr key={run.id} className="border-b hover:bg-gray-50">
                    <td className="py-2 px-2">
                      <StatusBadge status={run.status} />
                    </td>
                    <td className="py-2 px-2 font-medium">{run.task}</td>
                    <td className="py-2 px-2">
                      <span
                        className="px-2 py-0.5 rounded text-xs text-white"
                        style={{
                          backgroundColor:
                            METHOD_COLORS[run.method] || "#6b7280",
                        }}
                      >
                        {METHOD_LABELS[run.method] || run.method}
                      </span>
                    </td>
                    <td className="py-2 px-2 min-w-[200px]">
                      {run.status === "running" ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span>
                              {run.completed_count} / {run.sample_count || "?"}
                            </span>
                            <span>
                              {run.sample_count > 0
                                ? Math.round(
                                    (run.completed_count / run.sample_count) *
                                      100,
                                  )
                                : 0}
                              %
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                              style={{
                                width: `${run.sample_count > 0 ? (run.completed_count / run.sample_count) * 100 : 0}%`,
                              }}
                            />
                          </div>
                          {run.current_step && (
                            <div className="flex items-center gap-1 text-xs text-blue-600">
                              <Loader2 size={10} className="animate-spin" />
                              {run.current_step}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-500">
                          {run.sample_count} samples
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-2 text-xs font-mono">
                      {run.metrics
                        ? Object.entries(run.metrics)
                            .map(([k, v]) => `${k}: ${v.toFixed(4)}`)
                            .join(" | ")
                        : "—"}
                    </td>
                    <td className="py-2 px-2 text-xs text-gray-400">
                      {new Date(run.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {runs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      まだ評価が実行されていません。上の手法ボタンをクリックして開始してください。
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<
    string,
    { icon: React.ReactNode; color: string; label: string }
  > = {
    completed: {
      icon: <CheckCircle2 size={14} />,
      color: "text-green-600",
      label: "完了",
    },
    running: {
      icon: <Loader2 size={14} className="animate-spin" />,
      color: "text-blue-600",
      label: "実行中",
    },
    pending: {
      icon: <Clock size={14} />,
      color: "text-amber-600",
      label: "待機中",
    },
    failed: {
      icon: <XCircle size={14} />,
      color: "text-red-600",
      label: "失敗",
    },
  };
  const c = config[status] || config.pending;
  return (
    <span className={`flex items-center gap-1 text-xs ${c.color}`}>
      {c.icon}
      {c.label}
    </span>
  );
}

function buildChartData(comparison: EvalRun[]) {
  if (!comparison.length) return [];

  // Collect all metrics across runs
  const metricSet = new Set<string>();
  comparison.forEach((r) => {
    if (r.metrics) Object.keys(r.metrics).forEach((k) => metricSet.add(k));
  });

  return Array.from(metricSet).map((metric) => {
    const entry: Record<string, string | number> = { metric };
    comparison.forEach((r) => {
      if (r.metrics && r.metrics[metric] !== undefined) {
        entry[r.method] = Number(r.metrics[metric].toFixed(4));
      }
    });
    return entry;
  });
}
