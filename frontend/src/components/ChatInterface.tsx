import { useState, useRef, useEffect, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  sendChat,
  fetchChatHistory,
  fetchSimulatedPersonas,
  simulateUserMessage,
  type ChatHistoryItem,
  type ChatResponse,
} from "../api";
import { Send, Loader2, Bot, Zap } from "lucide-react";

interface Props {
  userId: string;
}

export default function ChatInterface({ userId }: Props) {
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const [autoPersona, setAutoPersona] = useState<string | null>(null);
  const [autoRunning, setAutoRunning] = useState(false);
  const [streamingText, setStreamingText] = useState<string | null>(null);
  const streamingRef = useRef<string>("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: simPersonas = [] } = useQuery({
    queryKey: ["sim-personas"],
    queryFn: fetchSimulatedPersonas,
  });

  const { data: history = [] } = useQuery({
    queryKey: ["chat-history", userId],
    queryFn: () => fetchChatHistory(userId),
  });

  // Local messages for optimistic UI
  const [localMessages, setLocalMessages] = useState<
    { role: string; content: string }[]
  >([]);

  useEffect(() => {
    setLocalMessages([]);
  }, [userId]);

  const allMessages = [
    ...history.map((h: ChatHistoryItem) => ({
      role: h.role,
      content: h.content,
    })),
    ...localMessages,
  ];

  const animateStreaming = useCallback(
    (fullText: string, onDone: () => void) => {
      streamingRef.current = fullText;
      setStreamingText("");
      let i = 0;
      const speed = Math.max(10, Math.min(30, 1500 / fullText.length));
      const interval = setInterval(() => {
        i += Math.ceil(Math.random() * 3);
        if (i >= fullText.length) {
          setStreamingText(null);
          clearInterval(interval);
          onDone();
        } else {
          setStreamingText(fullText.slice(0, i));
        }
      }, speed);
    },
    [],
  );

  const chatMutation = useMutation({
    mutationFn: (message: string) => sendChat(userId, message),
    onMutate: (message) => {
      setLocalMessages((prev) => [...prev, { role: "user", content: message }]);
    },
    onSuccess: (data: ChatResponse) => {
      animateStreaming(data.message, () => {
        setLocalMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.message },
        ]);
        queryClient
          .invalidateQueries({ queryKey: ["chat-history", userId] })
          .then(() => {
            setLocalMessages([]);
          });
        queryClient.invalidateQueries({ queryKey: ["persona", userId] });
        queryClient.invalidateQueries({ queryKey: ["memory", userId] });
        queryClient.invalidateQueries({ queryKey: ["users"] });
      });
    },
    onError: () => {
      setLocalMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "⚠️ エラーが発生しました。もう一度お試しください。",
        },
      ]);
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [allMessages.length, streamingText]);

  const handleSend = () => {
    const msg = input.trim();
    if (!msg || chatMutation.isPending) return;
    setInput("");
    chatMutation.mutate(msg);
  };

  const handleAutoChat = async () => {
    if (!autoPersona || autoRunning || chatMutation.isPending) return;
    setAutoRunning(true);
    try {
      // Get last assistant message for context
      const lastAssistant = [...allMessages]
        .reverse()
        .find((m) => m.role === "assistant");
      const result = await simulateUserMessage(
        userId,
        autoPersona,
        lastAssistant?.content,
      );
      const msg = result.generated_message;
      if (msg) {
        chatMutation.mutate(msg);
      }
    } catch {
      // ignore
    } finally {
      setAutoRunning(false);
    }
  };

  return (
    <>
      {/* Header */}
      <div className="px-4 py-3 border-b bg-white">
        <h2 className="text-sm font-semibold">Chat with PersonaAgent</h2>
        <p className="text-xs text-gray-400">User: {userId}</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
        {allMessages.length === 0 && (
          <div className="text-center text-gray-400 text-sm mt-20">
            Start a conversation. The agent will learn your preferences over
            time.
          </div>
        )}
        {allMessages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[70%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-white border shadow-sm"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {chatMutation.isPending && streamingText === null && (
          <div className="flex justify-start">
            <div className="bg-white border shadow-sm rounded-lg px-3 py-2">
              <Loader2 size={16} className="animate-spin text-gray-400" />
            </div>
          </div>
        )}
        {streamingText !== null && (
          <div className="flex justify-start">
            <div className="max-w-[70%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap bg-white border shadow-sm">
              {streamingText}
              <span className="inline-block w-0.5 h-4 bg-gray-400 animate-pulse ml-0.5 align-middle" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t bg-white">
        <div className="flex gap-2">
          <textarea
            className={`flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${autoPersona ? "bg-gray-100 text-gray-400 cursor-not-allowed" : ""}`}
            placeholder={
              autoPersona
                ? "自動入力モード — 下の「自動入力」ボタンで送信"
                : "Type a message..."
            }
            rows={2}
            value={input}
            onChange={(e) => !autoPersona && setInput(e.target.value)}
            disabled={!!autoPersona}
            onKeyDown={(e) => {
              if (
                !autoPersona &&
                e.key === "Enter" &&
                (e.ctrlKey || e.metaKey)
              ) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <button
            onClick={autoPersona ? handleAutoChat : handleSend}
            disabled={
              autoPersona
                ? !autoPersona || autoRunning || chatMutation.isPending
                : !input.trim() || chatMutation.isPending
            }
            className={`text-white rounded-lg px-3 py-2 disabled:opacity-50 self-end ${autoPersona ? "bg-amber-500 hover:bg-amber-600" : "bg-blue-600 hover:bg-blue-700"}`}
          >
            {autoRunning ? (
              <Loader2 size={16} className="animate-spin" />
            ) : autoPersona ? (
              <Zap size={16} />
            ) : (
              <Send size={16} />
            )}
          </button>
        </div>
        <div className="text-[10px] text-gray-400 mt-1">
          {autoPersona
            ? "自動入力モード — 仮想ユーザーがメッセージを生成して送信します"
            : "Ctrl+Enter で送信 ／ Enter で改行"}
        </div>
        {/* Auto-chat */}
        <div className="flex items-center gap-2 mt-2 pt-2 border-t">
          <Bot
            size={14}
            className={`flex-shrink-0 ${autoPersona ? "text-amber-500" : "text-gray-400"}`}
          />
          <select
            className={`text-xs border rounded px-2 py-1 flex-1 ${autoPersona ? "border-amber-300 bg-amber-50" : ""}`}
            value={autoPersona || ""}
            onChange={(e) => {
              setAutoPersona(e.target.value || null);
              if (e.target.value) setInput("");
            }}
          >
            <option value="">手動入力モード</option>
            {simPersonas.map((p) => (
              <option key={p.key} value={p.key}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  );
}
