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
      text: "Namaste beta! 🙏 Chacha is here to guide you. Ask me anything: 'Plan a budget Goa trip', 'Suggest hidden places in Kashmir', or 'How should I pack for Ladakh?' Ji!"
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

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
        text: "Namaste beta! 🙏 Chacha is here to guide you. Ask me anything: 'Plan a budget Goa trip', 'Suggest hidden places in Kashmir', or 'How should I pack for Ladakh?' Ji!"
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
      {/* Chat Window */}
      {isOpen && (
        <div className="w-[360px] sm:w-[400px] h-[550px] bg-white rounded-3xl shadow-2xl border border-amber-100 flex flex-col overflow-hidden mb-4 animate-in slide-in-from-bottom duration-300">
          {/* Header */}
          <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-rose-500 p-4 text-white flex items-center justify-between shadow-md">
            <div className="flex items-center space-x-3">
              <div className="bg-white/20 p-2 rounded-2xl">
                <Sparkles className="h-5 w-5 text-white animate-pulse" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm">Ask Travel Chacha</h3>
                <p className="text-[10px] text-amber-100 flex items-center">
                  <span className="h-1.5 w-1.5 bg-green-400 rounded-full mr-1.5 animate-ping"></span>
                  Your AI Travel Buddy is Online
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-1.5">
              <button
                onClick={handleReset}
                title="Start a new chat"
                className="p-1.5 bg-white/10 hover:bg-white/20 rounded-xl transition-all"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 bg-white/10 hover:bg-white/20 rounded-xl transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages list */}
          <div
            ref={scrollRef}
            className="flex-1 p-4 overflow-y-auto space-y-4 bg-gradient-to-b from-amber-50/20 to-white"
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm text-sm ${
                    msg.sender === "user"
                      ? "bg-amber-500 text-white rounded-tr-none"
                      : "bg-white border border-gray-100 text-gray-800 rounded-tl-none"
                  }`}
                >
                  {msg.sender === "chacha" ? (
                    <div className="space-y-1">{formatMessageText(msg.text)}</div>
                  ) : (
                    <p className="text-xs leading-relaxed">{msg.text}</p>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm flex items-center space-x-2">
                  <Loader2 className="h-4 w-4 text-amber-500 animate-spin" />
                  <span className="text-xs text-gray-500">Chacha is drafting a master plan...</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick suggestions */}
          {!loading && messages[messages.length - 1]?.sender === "chacha" && (
            <div className="px-4 py-2 bg-amber-50/50 border-t border-b border-amber-100/50">
              <p className="text-[10px] font-semibold text-amber-700 mb-1.5 uppercase tracking-wider">
                {messages.length === 1 ? "Try asking Chacha:" : "Keep going:"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(messages.length === 1 ? quickPrompts : followUpPrompts).map((q, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(q)}
                    className="text-[11px] bg-white hover:bg-amber-500 hover:text-white text-gray-600 px-2.5 py-1 rounded-lg border border-gray-100 transition-all text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="p-3 bg-white border-t border-gray-100 flex items-center space-x-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Chacha... 'Goa hidden gems'"
              className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="p-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-gray-200 text-white rounded-xl transition-all shadow-md shadow-amber-500/10"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating launcher Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 bg-gradient-to-r from-amber-500 to-rose-500 text-white px-4 py-3.5 rounded-full shadow-lg hover:shadow-xl shadow-rose-500/20 hover:scale-105 active:scale-95 transition-all group border-2 border-white"
      >
        <MessageSquare className="h-5 w-5 animate-bounce group-hover:animate-none" />
        <span className="font-display font-bold text-sm tracking-wide hidden sm:inline">Ask Chacha</span>
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
        </span>
      </button>
    </div>
  );
};
export default FloatingChacha;