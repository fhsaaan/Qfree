"use client";

import { useState, useRef, useEffect } from "react";
import { Bot, Send, X, Sparkles, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { API_BASE_URL } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export function AITutor() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hello! I'm your Quantum AI Tutor 🤖\n\nI can help you with:\n- Quantum gates and circuits\n- Algorithms (Grover, Shor, VQE, QAOA)\n- Using the Circuit Lab\n- Any quantum concept!\n\nWhat would you like to explore?",
    },
  ]);
  const [suggestions, setSuggestions] = useState<string[]>([
    "What is superposition?",
    "Explain Bell states",
    "How do I use the Circuit Lab?",
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (text?: string) => {
    const userMessage = (text ?? input).trim();
    if (!userMessage) return;

    const updatedMessages: Message[] = [...messages, { role: "user", content: userMessage }];
    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);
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

      if (!res.ok) throw new Error(`Backend error: ${res.status}`);

      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      if (data.suggestions?.length) {
        setSuggestions(data.suggestions);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "⚠️ I couldn't connect to the backend. Please make sure the qFREE backend is running.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessage = (content: string) => {
    return content.split("\n").map((line, i) => {
      const parts = line.split(/\*\*([^*]+)\*\*/g);
      return (
        <span key={i}>
          {parts.map((part, j) =>
            j % 2 === 1 ? (
              <strong key={j} className="text-white font-semibold">
                {part}
              </strong>
            ) : (
              part
            )
          )}
          {i < content.split("\n").length - 1 && <br />}
        </span>
      );
    });
  };

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-glow-primary transition-all hover:scale-110 active:scale-95 z-50 group"
          title="Open AI Tutor"
        >
          <Bot className="h-6 w-6" />
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-secondary border-2 border-surface animate-pulse" />
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 flex h-[540px] w-[400px] flex-col overflow-hidden rounded-2xl border border-surface-elevated bg-surface shadow-2xl">
          <div className="flex items-center justify-between border-b border-surface-elevated bg-surface-inset px-4 py-3 shrink-0">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20 text-primary">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Quantum AI Tutor</h3>
                <p className="text-xs text-secondary flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse inline-block" />
                  Online & Ready
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="rounded-md p-1 text-slate-400 hover:bg-surface-elevated hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-background">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={cn(
                  "max-w-[88%] rounded-xl px-4 py-2.5 text-sm leading-relaxed",
                  msg.role === "user"
                    ? "ml-auto bg-primary text-white rounded-tr-none"
                    : "bg-surface-inset text-slate-300 border border-surface-elevated rounded-tl-none"
                )}
              >
                {renderMessage(msg.content)}
              </div>
            ))}

            {isLoading && (
              <div className="max-w-[88%] rounded-xl rounded-tl-none bg-surface-inset px-4 py-3 border border-surface-elevated flex gap-1.5 items-center">
                <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {suggestions.length > 0 && !isLoading && (
            <div className="px-4 pb-2 flex flex-wrap gap-1.5 bg-background shrink-0">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(s)}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-full bg-surface-container border border-primary/20 text-primary hover:bg-primary/10 transition-colors"
                >
                  <ChevronRight className="h-3 w-3" />
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="border-t border-surface-elevated bg-surface p-3 shrink-0">
            <div className="relative flex items-center">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Ask about circuits, algorithms, math..."
                className="w-full rounded-full border border-surface-elevated bg-surface-inset py-2.5 pl-4 pr-12 text-sm text-white placeholder:text-slate-500 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || isLoading}
                className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-hover disabled:opacity-40"
              >
                <Send className="h-4 w-4 ml-0.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
