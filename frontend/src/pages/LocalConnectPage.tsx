import { apiFetch } from "../lib/api";
import React, { useState, useEffect, useRef } from "react";
import {
  Users,
  Compass,
  MessageSquare,
  Sparkles,
  Phone,
  CheckCircle,
  Clock,
  Send,
  X,
  Loader2,
  AlertCircle
} from "lucide-react";
import { TravelBuddy, Message } from "../types";

export const LocalConnectPage: React.FC = () => {
  const [buddies, setBuddies] = useState<TravelBuddy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBuddy, setSelectedBuddy] = useState<TravelBuddy | null>(null);

  // Chat Drawer / Dialog States
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);

  const messageEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchBuddies();
  }, []);

  useEffect(() => {
    if (chatOpen && selectedBuddy) {
      fetchMessages();
      // Poll messages every 3 seconds for simulated live reply updates
      const interval = setInterval(fetchMessages, 3000);
      return () => clearInterval(interval);
    }
  }, [chatOpen, selectedBuddy]);

  useEffect(() => {
    if (messageEndRef.current) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const fetchBuddies = async () => {
    try {
      const res = await apiFetch("/api/buddies");
      if (res.ok) {
        const data = await res.json();
        setBuddies(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    if (!selectedBuddy) return;
    try {
      const res = await apiFetch(`/api/chats/${selectedBuddy.id}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenChat = (buddy: TravelBuddy) => {
    setSelectedBuddy(buddy);
    setChatOpen(true);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBuddy || !inputText.trim()) return;
    setSending(true);

    const userMsg = {
      content: inputText,
      senderId: "user_chacha",
      senderName: "Arjun"
    };
    setInputText("");

    try {
      const res = await apiFetch(`/api/chats/${selectedBuddy.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userMsg),
      });

      if (res.ok) {
        fetchMessages();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="font-display font-extrabold text-3xl text-gray-900 tracking-tight flex items-center justify-center gap-2">
            <Users className="h-7 w-7 text-amber-500" />
            <span>Local Connect</span>
          </h1>
          <p className="text-xs text-gray-500 mt-2">
            Connect securely with verified locals and travelers visiting on matching dates. Skip the tourist traps Ji!
          </p>
        </div>

        {/* Buddies Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {buddies.map((buddy) => (
            <div key={buddy.id} className="bg-white rounded-3xl border border-gray-150 p-6 flex flex-col justify-between shadow-sm relative overflow-hidden group">
              {/* Online indicator */}
              <div className="absolute top-4 right-4 flex items-center space-x-1">
                <span className={`h-2 w-2 rounded-full ${buddy.status === "online" ? "bg-green-500 animate-pulse" : "bg-gray-350"}`}></span>
                <span className="text-[10px] font-bold text-gray-400 capitalize">{buddy.status}</span>
              </div>

              <div className="space-y-4">
                {/* Header info */}
                <div className="flex items-start space-x-4">
                  <img src={buddy.avatar} alt={buddy.name} className="h-16 w-16 rounded-full object-cover border-2 border-amber-100" />
                  <div className="text-left space-y-0.5">
                    <div className="flex items-center space-x-1.5">
                      <h4 className="font-display font-bold text-sm text-gray-900">{buddy.name}</h4>
                      {buddy.isLocal ? (
                        <span className="text-[9px] bg-amber-50 text-amber-600 font-extrabold px-1.5 py-0.5 rounded-full">
                          Local Guide
                        </span>
                      ) : (
                        <span className="text-[9px] bg-rose-50 text-rose-500 font-extrabold px-1.5 py-0.5 rounded-full">
                          Traveler
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-gray-400 font-semibold">{buddy.homeCity}</p>
                    {buddy.visitingDates && (
                      <p className="text-[9px] text-amber-600 font-mono flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{buddy.visitingDates}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Bio text */}
                <p className="text-xs text-gray-500 italic leading-relaxed text-left">"{buddy.bio}"</p>

                {/* Interests tags */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {buddy.interests.map((interest, i) => (
                    <span key={i} className="text-[9px] bg-gray-50 border px-2 py-0.5 rounded text-gray-500 font-mono">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>

              {/* Message button */}
              <button
                onClick={() => handleOpenChat(buddy)}
                className="mt-6 w-full py-2.5 bg-gray-50 hover:bg-amber-500 border border-gray-150 hover:border-amber-600 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 group-hover:bg-amber-500 group-hover:text-white group-hover:border-amber-600"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Message {buddy.name.split(" ")[0]}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Drawer Dialog */}
      {chatOpen && selectedBuddy && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-amber-100 flex flex-col relative animate-in slide-in-from-right duration-300 p-6">
            <button
              onClick={() => setChatOpen(false)}
              className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-xl"
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>

            {/* Buddy detail header */}
            <div className="border-b border-gray-150 pb-4 mb-4 flex items-center space-x-3 text-left">
              <img src={selectedBuddy.avatar} alt={selectedBuddy.name} className="h-10 w-10 rounded-full border object-cover" />
              <div>
                <div className="flex items-center space-x-1.5">
                  <h3 className="font-display font-extrabold text-sm text-gray-900">{selectedBuddy.name}</h3>
                  <span className={`h-1.5 w-1.5 rounded-full ${selectedBuddy.status === "online" ? "bg-green-400" : "bg-gray-300"}`}></span>
                </div>
                <p className="text-[10px] text-gray-400">{selectedBuddy.isLocal ? "Verified Local Guide" : "Active traveler"}</p>
              </div>
            </div>

            {/* Disclaimer box */}
            <div className="mb-4 bg-amber-50/50 border border-amber-100 p-3 rounded-xl flex items-start space-x-2 text-[10px] text-amber-800">
              <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <p className="leading-relaxed font-sans">
                Never share personal passwords, otp credentials, or deposit money before meeting travel buddies in public. Be safe Ji!
              </p>
            </div>

            {/* Conversation Log */}
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.senderId === "user_chacha" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 text-xs shadow-sm ${
                      m.senderId === "user_chacha"
                        ? "bg-amber-500 text-white rounded-tr-none"
                        : "bg-gray-100 text-gray-800 rounded-tl-none"
                    }`}
                  >
                    <p className="leading-relaxed font-sans">{m.content}</p>
                    <span className={`text-[8px] mt-1 block text-right ${m.senderId === "user_chacha" ? "text-amber-100" : "text-gray-400"}`}>
                      {m.timestamp}
                    </span>
                  </div>
                </div>
              ))}
              <div ref={messageEndRef} />
            </div>

            {/* Write Form */}
            <form onSubmit={handleSendMessage} className="border-t border-gray-150 pt-3 flex items-center space-x-2">
              <input
                type="text"
                required
                placeholder={`Message ${selectedBuddy.name.split(" ")[0]}...`}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all"
              />
              <button
                type="submit"
                disabled={sending}
                className="p-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-gray-200 text-white rounded-xl transition-all"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default LocalConnectPage;
