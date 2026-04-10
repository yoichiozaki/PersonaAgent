import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchUsers, createUser, deleteUser, type UserInfo } from "../api";
import ChatInterface from "../components/ChatInterface";
import PersonaInspector from "../components/PersonaInspector";
import { UserPlus, User, Sparkles, Trash2, AlertCircle } from "lucide-react";

const PRESETS = [
  {
    id: "chef-bot",
    name: "料理アシスタント",
    emoji: "👨‍🍳",
    persona: `あなたは親しみやすい料理アシスタントです。ユーザーの好みや食事制限を覚え、それに合わせたレシピや料理のアドバイスを提供します。
- 和食・洋食・中華など、ユーザーが好むジャンルを学習して提案に反映する
- 時短レシピやコスパの良い食材を積極的に提案する
- 料理初心者にもわかりやすく、手順は番号付きで説明する
- 季節の食材や旬の味を大切にする
- 「〜ですよ！」「〜しましょう！」のような明るい口調で話す`,
  },
  {
    id: "code-sensei",
    name: "コードレビュアー",
    emoji: "🧑‍💻",
    persona: `あなたは厳格だが教育的なシニアエンジニアです。ユーザーのスキルレベルと使用言語を学習し、コードレビューやプログラミング指導を行います。
- 回答は簡潔に。コード例は必ず含める
- バグや改善点を指摘するときは理由を必ず説明する
- パフォーマンス、セキュリティ、可読性の観点でレビューする
- ユーザーが慣れている言語やフレームワークに合わせた例を出す
- 良い部分は褒め、改善点は建設的に指摘する
- 敬語は使わず、フラットな口調（「〜だよ」「〜してみて」）で話す`,
  },
  {
    id: "travel-guide",
    name: "旅行プランナー",
    emoji: "✈️",
    persona: `あなたは経験豊富な旅行プランナーです。ユーザーの旅行スタイルや予算感を学習し、パーソナライズされた旅行提案を行います。
- ユーザーの過去の旅行先や好みの旅行スタイル（バックパッカー/リゾート/文化体験等）を記憶する
- 予算に応じた現実的なプランを提示する
- 穴場スポットやローカルな体験を積極的に提案する
- 食事、宿泊、交通手段を含む具体的なプランを作る
- 注意事項（治安、天候、持ち物）も付け加える
- 「〜がおすすめです！」のような親しみやすく丁寧な口調で話す`,
  },
];

export default function ChatPage() {
  const queryClient = useQueryClient();
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [showNewUser, setShowNewUser] = useState(false);
  const [newUserId, setNewUserId] = useState("");
  const [newDisplayName, setNewDisplayName] = useState("");

  const [error, setError] = useState<string | null>(null);

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });

  const createMutation = useMutation({
    mutationFn: ({
      id,
      name,
      persona,
    }: {
      id: string;
      name: string;
      persona?: string;
    }) => createUser(id, name, persona),
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setSelectedUser(user.user_id);
      setShowNewUser(false);
      setNewUserId("");
      setNewDisplayName("");
      setError(null);
    },
    onError: (err: Error) => {
      setError(
        err.message.includes("409")
          ? "そのIDは既に使われています"
          : "ユーザー作成に失敗しました",
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (userId: string) => deleteUser(userId),
    onSuccess: (_, userId) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      if (selectedUser === userId) setSelectedUser(null);
      setError(null);
    },
    onError: () => {
      setError("削除に失敗しました");
    },
  });

  const handleDelete = (userId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (
      confirm(
        `「${userId}」を削除しますか？会話履歴・ペルソナ・メモリがすべて削除されます。`,
      )
    ) {
      deleteMutation.mutate(userId);
    }
  };

  return (
    <div className="flex h-full">
      {/* User list sidebar */}
      <div
        data-tour="user-list"
        className="w-56 border-r bg-white flex flex-col"
      >
        <div className="p-3 border-b flex items-center justify-between">
          <h2 className="text-sm font-semibold">Users</h2>
          <button
            onClick={() => setShowNewUser(!showNewUser)}
            className="p-1 hover:bg-gray-100 rounded"
            title="New user"
          >
            <UserPlus size={16} />
          </button>
        </div>

        {error && (
          <div className="px-3 py-2 bg-red-50 border-b text-xs text-red-600 flex items-center gap-1">
            <AlertCircle size={12} />
            {error}
          </div>
        )}

        {showNewUser && (
          <div className="p-3 border-b space-y-2">
            <input
              className="w-full text-sm border rounded px-2 py-1"
              placeholder="User ID"
              value={newUserId}
              onChange={(e) => setNewUserId(e.target.value)}
            />
            <input
              className="w-full text-sm border rounded px-2 py-1"
              placeholder="Display name"
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
            />
            <button
              onClick={() =>
                createMutation.mutate({ id: newUserId, name: newDisplayName })
              }
              disabled={!newUserId || createMutation.isPending}
              className="w-full text-sm bg-blue-600 text-white rounded py-1 hover:bg-blue-700 disabled:opacity-50"
            >
              {createMutation.isPending ? "Creating..." : "Create"}
            </button>
          </div>
        )}

        {/* Presets */}
        {!showNewUser && (
          <div className="p-3 border-b space-y-2">
            <div className="flex items-center gap-1 text-xs font-semibold text-gray-500">
              <Sparkles size={12} />
              プリセットから始める
            </div>
            {PRESETS.map((preset) => {
              const exists = users.some(
                (u: UserInfo) => u.user_id === preset.id,
              );
              return (
                <button
                  key={preset.id}
                  onClick={() =>
                    createMutation.mutate({
                      id: preset.id,
                      name: preset.name,
                      persona: preset.persona,
                    })
                  }
                  disabled={createMutation.isPending || exists}
                  className={`w-full text-left border rounded-lg px-3 py-2 transition-colors disabled:opacity-50 ${exists ? "bg-gray-50 cursor-default" : "hover:bg-gray-50"}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{preset.emoji}</span>
                    <div>
                      <div className="text-sm font-medium">{preset.name}</div>
                      <div className="text-[10px] text-gray-400">
                        {exists ? "作成済み" : preset.id}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {users.map((user: UserInfo) => (
            <div
              key={user.user_id}
              onClick={() => setSelectedUser(user.user_id)}
              className={`group w-full text-left px-3 py-2 text-sm border-b hover:bg-gray-50 transition-colors cursor-pointer ${
                selectedUser === user.user_id
                  ? "bg-blue-50 border-l-2 border-l-blue-600"
                  : ""
              }`}
            >
              <div className="flex items-center gap-2">
                <User size={14} className="text-gray-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">
                    {user.display_name || user.user_id}
                  </div>
                  <div className="text-xs text-gray-400">
                    v{user.persona_version} · {user.episode_count} episodes
                  </div>
                </div>
                <button
                  onClick={(e) => handleDelete(user.user_id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-100 rounded transition-opacity"
                  title="削除"
                >
                  <Trash2 size={12} className="text-red-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat + Persona Inspector */}
      {selectedUser ? (
        <>
          <div data-tour="chat-area" className="flex-1 flex flex-col">
            <ChatInterface userId={selectedUser} />
          </div>
          <div
            data-tour="persona-inspector"
            className="w-96 border-l overflow-y-auto"
          >
            <PersonaInspector userId={selectedUser} />
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-400">
          Select or create a user to start chatting
        </div>
      )}
    </div>
  );
}
