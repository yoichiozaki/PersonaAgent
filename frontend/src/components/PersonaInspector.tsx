import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchPersona,
  fetchMemory,
  runAlignment,
  fetchAlignProgress,
  type PersonaData,
  type PersonaVersion,
  type MemoryData,
  type AlignmentResult,
  type AlignProgress,
} from "../api";
import {
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Brain,
  Database,
  Sparkles,
  Loader2,
} from "lucide-react";

interface Props {
  userId: string;
}

const STEP_LABELS: Record<string, string> = {
  simulate: "シミュレーション中…",
  loss: "ロス計算中…",
  gradient: "勾配計算中…",
  rewrite: "ペルソナ書き換え中…",
};

export default function PersonaInspector({ userId }: Props) {
  const queryClient = useQueryClient();
  const [expandedVersion, setExpandedVersion] = useState<number | null>(null);
  const [alignResult, setAlignResult] = useState<AlignmentResult | null>(null);
  const [isAligning, setIsAligning] = useState(false);

  const { data: persona } = useQuery({
    queryKey: ["persona", userId],
    queryFn: () => fetchPersona(userId),
  });

  const { data: memory } = useQuery({
    queryKey: ["memory", userId],
    queryFn: () => fetchMemory(userId),
  });

  // Poll alignment progress while running
  const { data: alignProgress } = useQuery({
    queryKey: ["align-progress", userId],
    queryFn: () => fetchAlignProgress(userId),
    refetchInterval: isAligning ? 1000 : false,
    enabled: isAligning,
  });

  const [alignError, setAlignError] = useState<string | null>(null);

  // React to progress changes
  useEffect(() => {
    if (!alignProgress) return;
    if (alignProgress.status === "completed") {
      setIsAligning(false);
      setAlignError(null);
      if (alignProgress.result) {
        setAlignResult(alignProgress.result);
      }
      queryClient.invalidateQueries({ queryKey: ["persona", userId] });
      queryClient.invalidateQueries({ queryKey: ["memory", userId] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    } else if (alignProgress.status === "failed") {
      setIsAligning(false);
      setAlignError(alignProgress.error || "アライメントに失敗しました");
    }
  }, [alignProgress, userId, queryClient]);

  const alignMutation = useMutation({
    mutationFn: () => runAlignment(userId),
    onSuccess: () => {
      setIsAligning(true);
    },
  });

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-4 py-3 border-b flex items-center justify-between">
        <h3 className="text-sm font-semibold flex items-center gap-1">
          <Brain size={14} /> Persona Inspector
        </h3>
        <button
          data-tour="align-button"
          onClick={() => alignMutation.mutate()}
          disabled={alignMutation.isPending || isAligning}
          className="flex items-center gap-1 text-xs bg-purple-600 text-white px-2 py-1 rounded hover:bg-purple-700 disabled:opacity-50"
          title="Run test-time alignment"
        >
          {alignMutation.isPending || isAligning ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Sparkles size={12} />
          )}
          Align
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Alignment Progress */}
        {isAligning && alignProgress && alignProgress.status === "running" && (
          <div className="px-4 py-3 border-b bg-purple-50">
            <div className="flex items-center gap-2 mb-2">
              <Loader2 size={14} className="animate-spin text-purple-600" />
              <span className="text-xs font-semibold text-purple-700">
                アライメント実行中
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-purple-600">
                <span>{alignProgress.step}</span>
                <span>
                  {alignProgress.iteration} / {alignProgress.total_iterations}
                </span>
              </div>
              <div className="w-full bg-purple-200 rounded-full h-1.5">
                <div
                  className="bg-purple-600 h-1.5 rounded-full transition-all duration-500"
                  style={{
                    width: `${alignProgress.total_iterations > 0 ? (alignProgress.iteration / alignProgress.total_iterations) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}
        {alignError && (
          <div className="px-4 py-2 bg-red-50 border-b text-xs text-red-600">
            ⚠️ {alignError}
          </div>
        )}
        {/* Current Persona */}
        <Section title="Current Persona" icon={<Brain size={14} />}>
          <div className="text-xs text-gray-500 mb-1">
            Version {persona?.current_version ?? 0}
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded p-2 text-xs whitespace-pre-wrap max-h-48 overflow-y-auto">
            {persona?.current_prompt || "Loading..."}
          </div>
        </Section>

        {/* Alignment Result */}
        {alignResult && (
          <Section title="Last Alignment" icon={<Sparkles size={14} />}>
            <div className="space-y-2">
              {alignResult.steps.map((step) => (
                <div key={step.iteration} className="border rounded p-2">
                  <div className="text-xs font-medium mb-1">
                    Iteration {step.iteration}
                  </div>
                  <details className="text-xs">
                    <summary className="cursor-pointer text-red-600 font-medium">
                      Textual Loss
                    </summary>
                    <div className="mt-1 bg-red-50 rounded p-1 whitespace-pre-wrap max-h-32 overflow-y-auto">
                      {step.textual_loss}
                    </div>
                  </details>
                  <details className="text-xs mt-1">
                    <summary className="cursor-pointer text-amber-600 font-medium">
                      Gradient
                    </summary>
                    <div className="mt-1 bg-amber-50 rounded p-1 whitespace-pre-wrap max-h-32 overflow-y-auto">
                      {step.gradient}
                    </div>
                  </details>
                  <details className="text-xs mt-1">
                    <summary className="cursor-pointer text-green-600 font-medium">
                      Updated Persona
                    </summary>
                    <div className="mt-1 bg-green-50 rounded p-1 whitespace-pre-wrap max-h-32 overflow-y-auto">
                      {step.new_persona}
                    </div>
                  </details>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Persona Version History */}
        <Section title="Version History" icon={<RefreshCw size={14} />}>
          <div className="space-y-1">
            {persona?.versions
              .slice()
              .reverse()
              .map((v: PersonaVersion) => (
                <div key={v.version} className="border rounded">
                  <button
                    className="w-full flex items-center gap-1 px-2 py-1 text-xs text-left hover:bg-gray-50"
                    onClick={() =>
                      setExpandedVersion(
                        expandedVersion === v.version ? null : v.version,
                      )
                    }
                  >
                    {expandedVersion === v.version ? (
                      <ChevronDown size={12} />
                    ) : (
                      <ChevronRight size={12} />
                    )}
                    <span className="font-medium">v{v.version}</span>
                    <span className="text-gray-400 ml-auto">
                      {new Date(v.created_at).toLocaleString()}
                    </span>
                  </button>
                  {expandedVersion === v.version && (
                    <div className="px-2 pb-2">
                      <div className="bg-gray-50 rounded p-1 text-xs whitespace-pre-wrap max-h-32 overflow-y-auto">
                        {v.prompt}
                      </div>
                      {v.alignment_loss && (
                        <details className="mt-1 text-xs">
                          <summary className="cursor-pointer text-red-500">
                            Loss
                          </summary>
                          <div className="bg-red-50 rounded p-1 mt-1 whitespace-pre-wrap">
                            {v.alignment_loss}
                          </div>
                        </details>
                      )}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </Section>

        {/* Semantic Profile */}
        <Section title="Semantic Profile" icon={<Brain size={14} />}>
          <div className="text-xs bg-blue-50 border border-blue-200 rounded p-2 whitespace-pre-wrap max-h-40 overflow-y-auto">
            {memory?.semantic_profile || "No profile built yet."}
          </div>
          <div className="text-[10px] text-gray-400 mt-1">
            10件の新しい会話ごとに自動再構築されます
          </div>
        </Section>

        {/* Episodic Memory */}
        <Section
          title={`Episodic Memory (${memory?.episodes.length ?? 0})`}
          icon={<Database size={14} />}
        >
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {memory?.episodes.map((ep) => (
              <div key={ep.id} className="border rounded p-1.5 text-xs">
                <div className="text-gray-400 text-[10px]">
                  {new Date(ep.timestamp).toLocaleString()}
                </div>
                <div>
                  <span className="font-medium text-blue-600">Q:</span>{" "}
                  {ep.query}
                </div>
                <div>
                  <span className="font-medium text-green-600">A:</span>{" "}
                  {ep.response}
                </div>
              </div>
            ))}
            {(!memory?.episodes || memory.episodes.length === 0) && (
              <div className="text-xs text-gray-400">No memories yet.</div>
            )}
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="px-4 py-3 border-b">
      <h4 className="text-xs font-semibold text-gray-600 mb-2 flex items-center gap-1">
        {icon} {title}
      </h4>
      {children}
    </div>
  );
}
