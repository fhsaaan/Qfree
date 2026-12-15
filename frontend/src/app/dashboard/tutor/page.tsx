"use client";

import { useState, useRef, useEffect } from "react";
import { Bot, Send, User, ChevronRight, RefreshCw } from "lucide-react";
import { usePathname } from "next/navigation";
import { API_BASE_URL } from "@/lib/api";
import { PageHeading } from "@/components/ui/PageHeading";
import { InlineAlert } from "@/components/ui/Feedback";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const INITIAL_MESSAGE: Message = {
  role: "assistant",
  content:
    "Ask me about quantum gates (`H`, `CNOT`, `Toffoli`, rotations), algorithms (Grover, Shor, VQE, QAOA), or how to use the Circuit Lab.",
};

const INITIAL_SUGGESTIONS = [
  "What is superposition?",
  "Explain Bell states",
  "How does Grover's algorithm work?",
  "What is VQE?",
  "Show me how to use the Circuit Lab",
];

export default function TutorPage() {
  const pathname = usePathname();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [suggestions, setSuggestions] = useState<string[]>(INITIAL_SUGGESTIONS);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (text?: string, isRetry = false) => {
    const userMessage = (text ?? input).trim();
    if (!userMessage || isLoading) return;

    const updatedMessages: Message[] = isRetry
      ? messages
      : [...messages, { role: "user", content: userMessage }];

    if (!isRetry) {
      setMessages(updatedMessages);
      setInput("");
    }
    setIsLoading(true);
    setError(null);
    setLastFailedPrompt(null);
    setSuggestions([]);

    try {
      const res = await fetch(`${API_BASE_URL}/api/ai-tutor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages,
          context: pathname ?? undefined,
        }),
      });

      if (!res.ok) throw new Error(`Backend error (${res.status})`);

      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      setSuggestions(
        data.suggestions?.length
          ? data.suggestions
          : [
              "Can you give me an example circuit?",
              "How do I implement this in the Circuit Lab?",
              "What should I learn next?",
            ]
      );
    } catch {
      setError("Could not reach the AI Tutor endpoint. Verify the backend server is running.");
      setLastFailedPrompt(userMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessage = (content: string) => {
    return content.split("\n").map((line, i) => {
      const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
      return (
        <span key={i}>
          {parts.map((part, j) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return (
                <strong key={j} className="font-semibold text-[#0D1B2A]">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            if (part.startsWith("`") && part.endsWith("`")) {
              return (
                <code
                  key={j}
                  className="px-1.5 py-0.5 rounded bg-[#E6E9EC] text-[#0D1B2A] font-mono text-xs"
                >
                  {part.slice(1, -1)}
                </code>
              );
            }
            return part;
          })}
          {i < content.split("\n").length - 1 && <br />}
        </span>
      );
    });
  };

  const clearChat = () => {
    setMessages([INITIAL_MESSAGE]);
    setSuggestions(INITIAL_SUGGESTIONS);
    setError(null);
    setLastFailedPrompt(null);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-5 h-[calc(100vh-64px)]">
      <PageHeading
        title="AI Tutor"
        subtitle="Concept explanations, circuit guidance, and algorithm walkthroughs."
        action={
          <button
            type="button"
            onClick={clearChat}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D5DBE1] bg-white text-sm font-semibold text-[#0D1B2A] hover:bg-[#F8FAFC] transition-colors"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>New chat</span>
          </button>
        }
      />

      {error && (
        <div className="flex flex-col gap-2">
          <InlineAlert
            tone="error"
            title="Connection issue"
            message={error}
            onDismiss={() => setError(null)}
          />
          {lastFailedPrompt && (
            <div>
              <button
                type="button"
                onClick={() => void handleSend(lastFailedPrompt, true)}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#D5DBE1] text-xs font-semibold text-[#1A73E8] hover:bg-[#EBF3FE]"
              >
                Retry last question
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex-1 min-h-0 bg-white rounded-xl border border-[#D5DBE1] flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`flex gap-3 max-w-[88%] ${
                  msg.role === "user" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <div
                  className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                    msg.role === "user"
                      ? "bg-[#1A73E8] text-white"
                      : "bg-[#0D1B2A] text-white"
                  }`}
                >
                  {msg.role === "user" ? (
                    <User className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Bot className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>

                <div
                  className={`px-4 py-3 rounded-xl text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#EBF3FE] text-[#0D1B2A] border border-[#BFD8FA]"
                      : "bg-[#F8FAFC] text-[#1E293B] border border-[#E6E9EC]"
                  }`}
                >
                  {renderMessage(msg.content)}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start" aria-live="polite">
              <div className="flex gap-3 items-center">
                <div className="h-8 w-8 rounded-full bg-[#0D1B2A] text-white flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="px-4 py-3 rounded-xl bg-[#F8FAFC] border border-[#E6E9EC] text-xs font-medium text-[#475569]">
                  Thinking...
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {suggestions.length > 0 && !isLoading && (
          <div className="px-4 sm:px-6 py-3 flex flex-wrap gap-2 border-t border-[#E6E9EC] bg-[#F8FAFC]">
            {suggestions.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => void handleSend(s)}
                className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-full bg-white border border-[#D5DBE1] text-[#0D1B2A] hover:border-[#1A73E8] hover:text-[#1A73E8] transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{s}</span>
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-4 border-t border-[#E6E9EC] bg-white flex items-center gap-2"
        >
          <label htmlFor="tutor-input" className="sr-only">
            Ask a quantum computing question
          </label>
          <input
            id="tutor-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about circuits, algorithms, Bloch sphere, or OpenQASM..."
            className="flex-1 px-4 py-2.5 rounded-lg border border-[#D5DBE1] bg-white text-sm text-[#0D1B2A] placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label="Send message"
            className="px-4 py-2.5 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
