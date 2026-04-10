import { useState, useEffect, useCallback, useRef } from "react";

interface TourStep {
  target: string; // data-tour attribute value
  title: string;
  description: string;
  position?: "top" | "bottom" | "left" | "right";
}

const TOUR_STEPS: TourStep[] = [
  {
    target: "sidebar",
    title: "ナビゲーション",
    description:
      "ここからページを切り替えます。チャット・評価ダッシュボード・しくみ解説・管理画面の4ページがあります。ホバーすると名前が表示されます。",
    position: "right",
  },
  {
    target: "user-list",
    title: "ユーザー一覧 & プリセット",
    description:
      "チャット相手のユーザーを選択・作成します。プリセット（👨‍🍳料理アシスタント / 🧑‍💻コードレビュアー / ✈️旅行プランナー）をクリックするだけですぐに始められます。",
    position: "right",
  },
  {
    target: "chat-area",
    title: "チャットエリア",
    description:
      "メッセージを送ると、PersonaAgent がペルソナとメモリに基づいたパーソナライズ応答を返します。会話を重ねるほどユーザー理解が深まります。Ctrl+Enter で送信です。",
    position: "left",
  },
  {
    target: "persona-inspector",
    title: "ペルソナインスペクター",
    description:
      "現在のペルソナプロンプト、バージョン履歴、セマンティックプロフィール、エピソード記憶を確認できます。PersonaAgent の内部状態がリアルタイムで見えます。",
    position: "left",
  },
  {
    target: "align-button",
    title: "テスト時アライメント",
    description:
      "このボタンでテキスト勾配降下を実行します。会話履歴をもとにペルソナが自動最適化され、バージョンが上がります。進捗バーでリアルタイムに状況を確認できます。",
    position: "bottom",
  },
];

const STORAGE_KEY = "persona-agent-tour-completed";

export default function OnboardingTour() {
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const completed = localStorage.getItem(STORAGE_KEY);
    if (!completed) {
      // Small delay to let the page render
      const timer = setTimeout(() => setActive(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const getVisibleSteps = useCallback(() => {
    return TOUR_STEPS.filter(
      (s) => document.querySelector(`[data-tour="${s.target}"]`) !== null,
    );
  }, []);

  const updateRect = useCallback(() => {
    if (!active) return;
    const visible = getVisibleSteps();
    const current = visible[step];
    if (!current) {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector(`[data-tour="${current.target}"]`);
    if (el) {
      setTargetRect(el.getBoundingClientRect());
    } else {
      setTargetRect(null);
    }
  }, [active, step, getVisibleSteps]);

  useEffect(() => {
    updateRect();
    window.addEventListener("resize", updateRect);
    return () => window.removeEventListener("resize", updateRect);
  }, [updateRect]);

  const finish = useCallback(() => {
    setActive(false);
    localStorage.setItem(STORAGE_KEY, "true");
  }, []);

  const next = useCallback(() => {
    const visible = getVisibleSteps();
    if (step < visible.length - 1) {
      setStep(step + 1);
    } else {
      finish();
    }
  }, [step, finish, getVisibleSteps]);

  const prev = useCallback(() => {
    if (step > 0) setStep(step - 1);
  }, [step]);

  if (!active || !targetRect) return null;

  const visibleSteps = getVisibleSteps();
  const current = visibleSteps[step];
  if (!current) return null;
  const padding = 8;

  // Spotlight cutout
  const spotX = targetRect.left - padding;
  const spotY = targetRect.top - padding;
  const spotW = targetRect.width + padding * 2;
  const spotH = targetRect.height + padding * 2;

  // Tooltip position
  const tooltip = getTooltipPosition(
    targetRect,
    current.position || "right",
    padding,
  );

  return (
    <div className="fixed inset-0 z-[9999]">
      {/* Backdrop with cutout */}
      <svg className="absolute inset-0 w-full h-full">
        <defs>
          <mask id="tour-mask">
            <rect width="100%" height="100%" fill="white" />
            <rect
              x={spotX}
              y={spotY}
              width={spotW}
              height={spotH}
              rx={8}
              fill="black"
            />
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(0,0,0,0.6)"
          mask="url(#tour-mask)"
        />
        {/* Highlight border */}
        <rect
          x={spotX}
          y={spotY}
          width={spotW}
          height={spotH}
          rx={8}
          fill="none"
          stroke="rgba(59,130,246,0.8)"
          strokeWidth={2}
        />
      </svg>

      {/* Tooltip */}
      <div
        ref={tooltipRef}
        className="absolute bg-white rounded-xl shadow-2xl border p-4 w-80 animate-in fade-in"
        style={{ left: tooltip.x, top: tooltip.y }}
      >
        {/* Step indicator */}
        <div className="flex items-center gap-1.5 mb-2">
          {visibleSteps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === step
                  ? "w-6 bg-blue-600"
                  : i < step
                    ? "w-1.5 bg-blue-300"
                    : "w-1.5 bg-gray-200"
              }`}
            />
          ))}
        </div>

        <h3 className="text-sm font-bold text-gray-800 mb-1">
          {current.title}
        </h3>
        <p className="text-xs text-gray-600 leading-relaxed mb-3">
          {current.description}
        </p>

        <div className="flex items-center justify-between">
          <button
            onClick={finish}
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            スキップ
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <button
                onClick={prev}
                className="text-xs text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg border hover:bg-gray-50"
              >
                戻る
              </button>
            )}
            <button
              onClick={next}
              className="text-xs bg-blue-600 text-white px-4 py-1.5 rounded-lg hover:bg-blue-700"
            >
              {step === visibleSteps.length - 1 ? "始める" : "次へ"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function getTooltipPosition(
  rect: DOMRect,
  position: string,
  padding: number,
): { x: number; y: number } {
  const tooltipW = 320;
  const tooltipH = 180;
  const gap = 16;

  switch (position) {
    case "right":
      return {
        x: Math.min(
          rect.right + gap + padding,
          window.innerWidth - tooltipW - 16,
        ),
        y: Math.max(16, rect.top + rect.height / 2 - tooltipH / 2),
      };
    case "left":
      return {
        x: Math.max(16, rect.left - tooltipW - gap - padding),
        y: Math.max(16, rect.top + rect.height / 2 - tooltipH / 2),
      };
    case "bottom":
      return {
        x: Math.max(
          16,
          Math.min(
            rect.left + rect.width / 2 - tooltipW / 2,
            window.innerWidth - tooltipW - 16,
          ),
        ),
        y: rect.bottom + gap + padding,
      };
    case "top":
      return {
        x: Math.max(
          16,
          Math.min(
            rect.left + rect.width / 2 - tooltipW / 2,
            window.innerWidth - tooltipW - 16,
          ),
        ),
        y: Math.max(16, rect.top - tooltipH - gap - padding),
      };
    default:
      return { x: rect.right + gap, y: rect.top };
  }
}
