import { apiFetch } from "../lib/api";
import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Sparkles, Loader2, ArrowRight, RotateCcw } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useLiveLocation } from "../hooks/useLiveLocation";

interface Message {
  sender: "chacha" | "user";
  text: string;
}

export const FloatingChacha: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const myLocation = useLiveLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: "chacha",
      text: "🙏 Namaste!\n\nI'm Travel Chacha, your AI Travel Buddy.\n\nWhere would you like to travel today?"
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Auto-focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 300);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  const quickPrompts = [
    "Plan a 5-day Kashmir trip under ₹30k",
    "Suggest hidden places in Goa",
    "Best budget cafes in Bali",
    "How to pack for Ladakh in winter?"
  ];

  const followUpPrompts = [
    "Tell me more about that",
    "What's the budget breakdown?",
    "Any hidden gems for this?"
  ];

  const handleReset = () => {
    setMessages([
      {
        sender: "chacha",
        text: "🙏 Namaste!\n\nI'm Travel Chacha, your AI Travel Buddy.\n\nWhere would you like to travel today?"
      }
    ]);
  };

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg = textToSend;
    setInput("");
    setMessages((prev) => [...prev, { sender: "user", text: userMsg }]);
    setLoading(true);

    try {
      const response = await apiFetch("/api/chat/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg,
          history: messages,
          context: {
            currentPage: location.pathname,
            userPreferredStyle: user?.preferences?.travelStyle || "Backpacker",
            userPreferredBudget: user?.preferences?.budgetLevel || "Mid",
            userCurrentCity: myLocation.city || undefined,
            userCurrentCountry: myLocation.country || undefined,
            userCurrentWeather: myLocation.weather
              ? `${myLocation.weather.tempC}°C, ${myLocation.weather.condition}, humidity ${myLocation.weather.humidity}%, wind ${myLocation.weather.windKph} km/h`
              : undefined
          }
        })
      });

      if (response.ok) {
        const data = await response.json();
        setMessages((prev) => [...prev, { sender: "chacha", text: data.text }]);
      } else {
        throw new Error("API error");
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "chacha",
          text: "Chacha faced a small signal loss on the high pass Ji! Try again in a moment."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatMessageText = (text: string) => {
    // Splitting text by lines to format bullet points, bold tags, and list tags simply and elegantly
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      let content = line;
      // Bold rendering
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIndex = 0;
      let match;

      while ((match = boldRegex.exec(content)) !== null) {
        if (match.index > lastIndex) {
          parts.push(content.substring(lastIndex, match.index));
        }
        parts.push(<strong key={match.index} className="font-semibold text-amber-900">{match[1]}</strong>);
        lastIndex = boldRegex.lastIndex;
      }
      if (lastIndex < content.length) {
        parts.push(content.substring(lastIndex));
      }

      const formattedLine = parts.length > 0 ? parts : content;

      if (line.trim().startsWith("-") || line.trim().startsWith("*")) {
        return (
          <li key={idx} className="ml-4 list-disc text-xs text-gray-700 leading-relaxed my-0.5">
            {formattedLine}
          </li>
        );
      }
      if (/^\d+\./.test(line.trim())) {
        return (
          <li key={idx} className="ml-4 list-decimal text-xs text-gray-700 leading-relaxed my-0.5">
            {formattedLine}
          </li>
        );
      }
      return (
        <p key={idx} className="text-xs text-gray-700 leading-relaxed my-1.5 min-h-[1px]">
          {formattedLine}
        </p>
      );
    });
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end font-sans">

      {/* ── Chat Window ─────────────────────────────────────────────────── */}
      {isOpen && (
        <div
          className={[
            // Mobile: fixed full-screen (covers entire viewport)
            "fixed inset-0 z-[60] rounded-none",
            // Desktop md+: floating popup, relative to parent
            "md:relative md:inset-auto md:z-auto md:w-[400px] md:h-[550px] md:rounded-3xl md:mb-4",
            // Shared base styles
            "bg-white shadow-2xl border border-amber-100 flex flex-col overflow-hidden",
            "animate-in slide-in-from-bottom duration-300",
          ].join(" ")}
        >
          {/* ── Header ────────────────────────────────────────────────── */}
          <div
            className="flex-shrink-0 bg-gradient-to-r from-amber-500 via-amber-600 to-rose-500 px-4 pb-3 text-white flex items-center justify-between shadow-md"
            style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}
          >
            <div className="flex items-center gap-3">
              {/* Avatar with green online dot */}
              <div className="relative">
                <div className="bg-white/20 p-2 rounded-2xl">
                  <Sparkles className="h-5 w-5 text-white animate-pulse" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 bg-green-400 rounded-full border-2 border-white" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm leading-tight">Travel Chacha</h3>
                <p className="text-[10px] text-amber-100 flex items-center gap-1.5 mt-0.5">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-300 opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-400" />
                  </span>
                  AI Travel Buddy · Online
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleReset}
                title="Start a new chat"
                aria-label="Reset chat"
                className="p-2 bg-white/10 hover:bg-white/25 rounded-xl transition-all"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="p-2 bg-white/10 hover:bg-white/25 rounded-xl transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* ── Message list ──────────────────────────────────────────── */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gradient-to-b from-amber-50/20 to-white"
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex items-end gap-2 animate-in fade-in duration-200 ${
                  msg.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {/* Chacha avatar */}
                {msg.sender === "chacha" && (
                  <div className="flex-shrink-0 h-7 w-7 bg-gradient-to-br from-amber-400 to-rose-500 rounded-full flex items-center justify-center mb-0.5 shadow-sm">
                    <Sparkles className="h-3.5 w-3.5 text-white" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 shadow-sm ${
                    msg.sender === "user"
                      ? "bg-gradient-to-br from-amber-500 to-amber-600 text-white rounded-br-sm"
                      : "bg-white border border-gray-100 text-gray-800 rounded-bl-sm"
                  }`}
                >
                  {msg.sender === "chacha" ? (
                    <div className="space-y-0.5">{formatMessageText(msg.text)}</div>
                  ) : (
                    <p className="text-[13px] leading-relaxed">{msg.text}</p>
                  )}
                </div>
              </div>
            ))}

            {/* Typing indicator — bouncing dots */}
            {loading && (
              <div className="flex items-end gap-2 justify-start animate-in fade-in duration-200">
                <div className="flex-shrink-0 h-7 w-7 bg-gradient-to-br from-amber-400 to-rose-500 rounded-full flex items-center justify-center shadow-sm">
                  <Sparkles className="h-3.5 w-3.5 text-white" />
                </div>
                <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <span className="h-2 w-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="h-2 w-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="h-2 w-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                  <span className="text-xs text-gray-400">Chacha is thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* ── Suggestion chips (horizontal scroll, no scrollbar) ─────── */}
          {!loading && messages[messages.length - 1]?.sender === "chacha" && (
            <div className="flex-shrink-0 px-4 pt-2.5 pb-2 bg-amber-50/60 border-t border-amber-100/60">
              <p className="text-[9px] font-bold text-amber-600 uppercase tracking-widest mb-2">
                {messages.length === 1 ? "Try asking:" : "Continue:"}
              </p>
              <div
                className="flex gap-2 overflow-x-auto pb-1"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" } as React.CSSProperties}
              >
                {(messages.length === 1 ? quickPrompts : followUpPrompts).map((q, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(q)}
                    className="flex-shrink-0 text-[11px] font-medium bg-white hover:bg-amber-500 hover:text-white text-gray-600 px-3 py-1.5 rounded-full border border-amber-200 transition-all whitespace-nowrap shadow-sm"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Input bar ─────────────────────────────────────────────── */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex-shrink-0 bg-white border-t border-gray-100 flex items-center gap-2 px-3 pt-3"
            style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Chacha... 'Goa hidden gems'"
              aria-label="Message input"
              className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:border-amber-400 focus:bg-white transition-all"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="flex-shrink-0 p-3 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 disabled:from-gray-200 disabled:to-gray-200 text-white rounded-2xl transition-all shadow-md shadow-amber-500/20 disabled:shadow-none active:scale-95"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* ── Floating launcher — hidden on mobile while chat is open ──── */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative flex items-center space-x-2 bg-gradient-to-r from-amber-500 to-rose-500 text-white px-4 py-3.5 rounded-full shadow-lg hover:shadow-xl shadow-rose-500/20 hover:scale-105 active:scale-95 transition-all group border-2 border-white ${
          isOpen ? "hidden md:flex" : "flex"
        }`}
      >
        <MessageSquare className="h-5 w-5 animate-bounce group-hover:animate-none" />
        <span className="font-display font-bold text-sm tracking-wide hidden sm:inline">Ask Chacha</span>
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500" />
        </span>
      </button>

    </div>
  );
};
export default FloatingChacha;
