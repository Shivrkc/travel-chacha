import { apiFetch } from "../lib/api";
import { Link } from "react-router-dom";
import React, { useState, useEffect } from "react";
import {
  Users,
  Search,
  MessageSquare,
  ThumbsUp,
  Share2,
  Plus,
  Loader2,
  Send,
  X,
  Sparkles,
  Bookmark,
  Navigation
} from "lucide-react";
import { CommunityPost, Comment } from "../types";
import { useAuth } from "../contexts/AuthContext";

interface LiveTraveler {
  userId: string;
  name: string;
  avatar?: string;
  isLiveNow: boolean;
  placeName?: string;
  tripDates?: string;
  city?: string;
  lastActiveAt: string;
  matchScore?: number;
  connectStatus?: "none" | "pending_sent" | "pending_received" | "connected";
  requestId?: string;
}

interface PendingConnectRequest {
  id: string;
  fromUserId: string;
  fromUserName: string;
  fromUserAvatar?: string;
  destinationId: string;
  createdAt: string;
}

interface DMMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: string;
}

export const CommunityPage: React.FC = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<CommunityPost[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDestFilter, setSelectedDestFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const [destinationsList, setDestinationsList] = useState<{ id: string; name: string }[]>([
    { id: "goa", name: "Goa" },
  ]);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newDestId, setNewDestId] = useState("goa");
  const [newDestName, setNewDestName] = useState("Goa");

  const [activeThreadPost, setActiveThreadPost] = useState<CommunityPost | null>(null);
  const [threadComments, setThreadComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  const [travelers, setTravelers] = useState<LiveTraveler[]>([]);
  const [travelersLoading, setTravelersLoading] = useState(false);

  // New-arrival toast notification ("X is here now")
  const [toast, setToast] = useState<string | null>(null);

  // Manual "I'm traveling here now" check-in state for the selected board
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [placeNameInput, setPlaceNameInput] = useState("");
  const [showPlaceNamePrompt, setShowPlaceNamePrompt] = useState(false);

  // Incoming connect requests (powers the pending-requests panel)
  const [pendingRequests, setPendingRequests] = useState<PendingConnectRequest[]>([]);
  const [connectingUserId, setConnectingUserId] = useState<string | null>(null);

  // Block / report menu for a specific traveler card
  const [menuOpenForUserId, setMenuOpenForUserId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<LiveTraveler | null>(null);
  const [reportReason, setReportReason] = useState("");

  const [dmPartner, setDmPartner] = useState<LiveTraveler | null>(null);
  const [dmMessages, setDmMessages] = useState<DMMessage[]>([]);
  const [dmInput, setDmInput] = useState("");
  const [dmSending, setDmSending] = useState(false);

  useEffect(() => {
    fetchPosts();
    fetchDestinationsList();
  }, []);

  // Poll for travelers on the selected board every 20s and toast when someone
  // new goes live, so people notice a fellow traveler without refreshing.
  useEffect(() => {
    if (selectedDestFilter === "all" || !user) {
      setTravelers([]);
      return;
    }

    let prevIds = new Set<string>();
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await apiFetch(`/api/community/travelers?destinationId=${encodeURIComponent(selectedDestFilter)}`);
        if (!res.ok || cancelled) return;
        const data: LiveTraveler[] = await res.json();

        const newArrival = data.find((t) => t.isLiveNow && !prevIds.has(t.userId));
        if (newArrival && prevIds.size > 0) {
          setToast(`${newArrival.name} is now here — say hi!`);
          setTimeout(() => setToast(null), 5000);
        }

        prevIds = new Set(data.map((t) => t.userId));
        setTravelers(data);
      } catch (err) {
        console.error("Failed to poll travelers", err);
      } finally {
        if (!cancelled) setTravelersLoading(false);
      }
    };

    setTravelersLoading(true);
    poll();
    const intervalId = setInterval(poll, 20000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [selectedDestFilter, user]);

  // Load whether the current user already has an active check-in matching
  // the selected board (so the button reflects the right state on load).
  useEffect(() => {
    if (selectedDestFilter === "all" || !user) {
      setIsCheckedIn(false);
      return;
    }
    apiFetch("/api/community/checkin")
      .then((res) => (res.ok ? res.json() : { destinationId: null }))
      .then((data) => setIsCheckedIn(data.destinationId === selectedDestFilter))
      .catch(() => setIsCheckedIn(false));
  }, [selectedDestFilter, user]);

  const handleToggleCheckIn = async () => {
    if (selectedDestFilter === "all") return;

    if (isCheckedIn) {
      setCheckinLoading(true);
      try {
        const res = await apiFetch("/api/community/checkin", { method: "DELETE" });
        if (res.ok) setIsCheckedIn(false);
      } catch (err) {
        console.error(err);
      } finally {
        setCheckinLoading(false);
      }
      return;
    }

    // Turning ON - ask for an optional rough place name first (never exact GPS).
    setShowPlaceNamePrompt(true);
  };

  const confirmCheckIn = async () => {
    if (selectedDestFilter === "all") return;
    setCheckinLoading(true);
    try {
      const res = await apiFetch("/api/community/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destinationId: selectedDestFilter, placeName: placeNameInput.trim() || undefined }),
      });
      if (res.ok) {
        setIsCheckedIn(true);
        setShowPlaceNamePrompt(false);
        setPlaceNameInput("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCheckinLoading(false);
    }
  };

  const fetchPendingRequests = async () => {
    try {
      const res = await apiFetch("/api/community/connect/pending");
      if (res.ok) setPendingRequests(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!user) return;
    fetchPendingRequests();
    const interval = setInterval(fetchPendingRequests, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const handleSendConnectRequest = async (traveler: LiveTraveler) => {
    setConnectingUserId(traveler.userId);
    try {
      const res = await apiFetch("/api/community/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId: traveler.userId, destinationId: selectedDestFilter }),
      });
      if (res.ok) {
        setTravelers((prev) =>
          prev.map((t) => (t.userId === traveler.userId ? { ...t, connectStatus: "pending_sent" } : t))
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setConnectingUserId(null);
    }
  };

  const handleRespondToRequest = async (requestId: string, action: "accept" | "decline", fromUserId: string) => {
    try {
      const res = await apiFetch(`/api/community/connect/${requestId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        setPendingRequests((prev) => prev.filter((r) => r.id !== requestId));
        setTravelers((prev) =>
          prev.map((t) => (t.userId === fromUserId ? { ...t, connectStatus: action === "accept" ? "connected" : "none" } : t))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleBlockUser = async (traveler: LiveTraveler) => {
    if (!window.confirm(`Block ${traveler.name}? You won't see each other on any board anymore.`)) return;
    try {
      const res = await apiFetch("/api/community/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: traveler.userId }),
      });
      if (res.ok) {
        setTravelers((prev) => prev.filter((t) => t.userId !== traveler.userId));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setMenuOpenForUserId(null);
    }
  };

  const handleSubmitReport = async () => {
    if (!reportTarget || !reportReason.trim()) return;
    try {
      const res = await apiFetch("/api/community/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: reportTarget.userId, reason: reportReason.trim() }),
      });
      if (res.ok) {
        setReportTarget(null);
        setReportReason("");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const buildDmChatId = (otherUserId: string) => {
    if (!user) return "";
    return ["dm", user.id, otherUserId].sort().join("-");
  };

  const handleOpenDm = async (traveler: LiveTraveler) => {
    setDmPartner(traveler);
    setDmMessages([]);
    try {
      const res = await apiFetch(`/api/chats/${buildDmChatId(traveler.userId)}/messages`);
      if (res.ok) {
        setDmMessages(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };
  // Poll for new messages every 3s while the DM drawer is open, so replies
  // from the other person show up live instead of only on manual reopen.
  useEffect(() => {
    if (!dmPartner) return;

    const chatId = buildDmChatId(dmPartner.userId);
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await apiFetch(`/api/chats/${chatId}/messages`);
        if (res.ok && !cancelled) {
          setDmMessages(await res.json());
        }
      } catch (err) {
        console.error(err);
      }
    };

    const intervalId = setInterval(poll, 3000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [dmPartner]);

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dmPartner || !dmInput.trim() || !user) return;
    setDmSending(true);
    try {
      const res = await apiFetch(`/api/chats/${buildDmChatId(dmPartner.userId)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: dmInput, senderName: user.name }),
      });
      if (res.ok) {
        const msg = await res.json();
        setDmMessages((prev) => [...prev, msg]);
        setDmInput("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDmSending(false);
    }
  };

  const fetchDestinationsList = async () => {
    try {
      const res = await apiFetch("/api/destinations");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setDestinationsList(data.map((d: any) => ({ id: d.id, name: d.name })));
        }
      }
    } catch (err) {
      console.error("Failed to load destinations, using fallback list", err);
    }
  };

  useEffect(() => {
    filterPosts();
  }, [posts, searchQuery, selectedDestFilter]);

  const fetchPosts = async () => {
    try {
      const res = await apiFetch("/api/posts");
      if (res.ok) {
        const data = await res.json();
        setPosts(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filterPosts = () => {
    let result = [...posts];
    if (selectedDestFilter !== "all") {
      result = result.filter((p) => p.destinationId === selectedDestFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    setFilteredPosts(result);
  };

  const handleLike = async (postId: string) => {
    try {
      const res = await apiFetch(`/api/posts/${postId}/like`, { method: "POST" });
      if (res.ok) {
        const updatedPost = await res.json();
        setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, likes: updatedPost.likes, isLikedByUser: true } : p)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    try {
      const res = await apiFetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          content: newContent,
          destinationId: newDestId,
          destinationName: destinationsList.find((d) => d.id === newDestId)?.name || newDestName,
          tags: [newDestId, "travel-chats"],
        }),
      });

      if (res.ok) {
        setNewTitle("");
        setNewContent("");
        setIsCreateOpen(false);
        fetchPosts();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenThread = async (post: CommunityPost) => {
    setActiveThreadPost(post);
    setThreadComments([]);
    try {
      const res = await apiFetch(`/api/posts/${post.id}/comments`);
      if (res.ok) {
        const data = await res.json();
        setThreadComments(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThreadPost || !newCommentText.trim()) return;
    setSendingComment(true);

    try {
      const res = await apiFetch(`/api/posts/${activeThreadPost.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newCommentText }),
      });

      if (res.ok) {
        const data = await res.json();
        setThreadComments((prev) => [...prev, data]);
        setNewCommentText("");
        fetchPosts();
        setActiveThreadPost((prev) => prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSendingComment(false);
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
      {/* New-traveler toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-[60] bg-white border border-green-200 shadow-lg rounded-2xl px-4 py-3 text-xs font-bold text-gray-800 animate-in slide-in-from-top-4">
          🟢 {toast}
        </div>
      )}

      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200/50 pb-6">
          <div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-gray-900 tracking-tight flex items-center gap-2">
              <Users className="h-7 w-7 text-amber-500" />
              <span>Community Board</span>
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Join travel stories, hidden recommendations, and transport alerts on active boards.
            </p>
          </div>

          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center space-x-1.5 px-4.5 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-500/10 hover:scale-[1.02] transition-transform self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Create Discussion Post</span>
          </button>
        </div>

        {/* Search and Destination Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-4 rounded-2xl border border-gray-150 shadow-sm">
          <div className="sm:col-span-2 relative">
            <Search className="absolute inset-y-0 left-3 h-4.5 w-4.5 text-gray-400 my-auto" />
            <input
              type="text"
              placeholder="Search conversations, tags, gems... (e.g. Cola lagoon)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none"
            />
          </div>

          <select
            value={selectedDestFilter}
            onChange={(e) => setSelectedDestFilter(e.target.value)}
            className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none font-bold text-gray-600"
          >
            <option value="all">🌐 All Boards Discussions</option>
            {destinationsList.map((d) => (
              <option key={d.id} value={d.id}>
                📍 {d.name} Board
              </option>
            ))}
          </select>
        </div>

        {/* Pending connect requests panel */}
        {pendingRequests.length > 0 && (
          <div className="bg-white rounded-3xl border border-blue-100 shadow-sm p-6 space-y-3">
            <h3 className="font-display font-bold text-sm text-gray-900 flex items-center gap-2">
              <Users className="h-4.5 w-4.5 text-blue-500" />
              <span>Connect Requests</span>
              <span className="text-[9px] bg-blue-500 text-white font-bold px-1.5 py-0.5 rounded-full">
                {pendingRequests.length}
              </span>
            </h3>
            <div className="space-y-2">
              {pendingRequests.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 bg-blue-50/40 border border-blue-100 rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={r.fromUserAvatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"}
                      alt={r.fromUserName}
                      className="h-8 w-8 rounded-full object-cover border flex-shrink-0"
                    />
                    <p className="text-xs font-bold text-gray-900 truncate">{r.fromUserName} wants to connect</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleRespondToRequest(r.id, "accept", r.fromUserId)}
                      className="px-2.5 py-1.5 bg-green-500 hover:bg-green-600 text-white text-[10px] font-bold rounded-lg transition-all"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleRespondToRequest(r.id, "decline", r.fromUserId)}
                      className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-[10px] font-bold rounded-lg transition-all"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Real users currently active on the site with a trip to this destination */}
        {selectedDestFilter !== "all" && user && (
          <div className="bg-white rounded-3xl border border-green-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-gray-900 flex items-center gap-2">
                <Navigation className="h-4.5 w-4.5 text-green-500" />
                <span>🟢 Travelers Live Now</span>
              </h3>
              <span className="text-[9px] bg-green-50 text-green-600 font-bold px-2 py-0.5 rounded-full uppercase tracking-wide flex items-center gap-1">
                <span className="h-1.5 w-1.5 bg-green-500 rounded-full animate-pulse" />
                Live
              </span>
            </div>

            {/* Manual "I'm traveling here now" check-in toggle */}
            {!showPlaceNamePrompt ? (
              <button
                onClick={handleToggleCheckIn}
                disabled={checkinLoading}
                className={`w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-60 ${
                  isCheckedIn
                    ? "bg-green-500 text-white hover:bg-green-600"
                    : "bg-white border border-green-300 text-green-600 hover:bg-green-50"
                }`}
              >
                <Navigation className="h-3.5 w-3.5" />
                {isCheckedIn ? "✅ Checked in here — tap to check out" : "I'm traveling here now"}
              </button>
            ) : (
              <div className="bg-green-50/50 border border-green-200 rounded-2xl p-4 space-y-2.5">
                <p className="text-[10px] font-bold text-green-800 uppercase tracking-wide">
                  📍 Where roughly? (optional — never your exact location)
                </p>
                <input
                  type="text"
                  value={placeNameInput}
                  onChange={(e) => setPlaceNameInput(e.target.value)}
                  placeholder="e.g. Baga Beach, Anjuna Market..."
                  maxLength={60}
                  className="w-full px-3 py-2 bg-white border border-green-200 rounded-xl text-xs focus:outline-none focus:border-green-400"
                />
                <div className="flex gap-2">
                  <button
                    onClick={confirmCheckIn}
                    disabled={checkinLoading}
                    className="flex-1 py-2 bg-green-500 hover:bg-green-600 disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-all"
                  >
                    Go Live
                  </button>
                  <button
                    onClick={() => {
                      setShowPlaceNamePrompt(false);
                      setPlaceNameInput("");
                    }}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-bold rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {travelersLoading ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="h-5 w-5 text-green-400 animate-spin" />
              </div>
            ) : travelers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {travelers.map((t) => (
                  <div
                    key={t.userId}
                    className="relative flex items-center justify-between gap-3 bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={t.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"}
                        alt={t.name}
                        className="h-9 w-9 rounded-full object-cover border flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold text-gray-900 truncate">{t.name}</p>
                          {(t.matchScore || 0) >= 4 && (
                            <span className="text-[8px] bg-amber-100 text-amber-700 font-bold px-1.5 py-0.5 rounded-full flex-shrink-0">
                              🎯 Great match
                            </span>
                          )}
                        </div>
                        {t.isLiveNow ? (
                          <p className="text-[10px] text-gray-400 truncate">
                            📍 {t.placeName || "Traveling here now"}
                          </p>
                        ) : t.tripDates ? (
                          <span className="inline-block text-[9px] bg-blue-50 text-blue-600 font-bold px-1.5 py-0.5 rounded-full mt-0.5">
                            📅 Planning: {t.tripDates}
                          </span>
                        ) : (
                          <p className="text-[10px] text-gray-400 truncate">Active recently</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      {t.connectStatus === "connected" ? (
                        <button
                          onClick={() => handleOpenDm(t)}
                          className="p-2 bg-green-500 hover:bg-green-600 text-white rounded-xl transition-all"
                          title={`Message ${t.name}`}
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                        </button>
                      ) : t.connectStatus === "pending_sent" ? (
                        <span className="text-[10px] font-bold text-gray-400 px-2.5 py-2 bg-gray-100 rounded-xl">
                          Request Sent
                        </span>
                      ) : t.connectStatus === "pending_received" && t.requestId ? (
                        <button
                          onClick={() => handleRespondToRequest(t.requestId!, "accept", t.userId)}
                          className="px-2.5 py-2 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-bold rounded-xl transition-all"
                        >
                          Accept
                        </button>
                      ) : (
                        <button
                          onClick={() => handleSendConnectRequest(t)}
                          disabled={connectingUserId === t.userId}
                          className="px-2.5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-[10px] font-bold rounded-xl transition-all"
                        >
                          Connect
                        </button>
                      )}

                      <div className="relative">
                        <button
                          onClick={() => setMenuOpenForUserId(menuOpenForUserId === t.userId ? null : t.userId)}
                          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
                          title="More options"
                        >
                          ⋮
                        </button>
                        {menuOpenForUserId === t.userId && (
                          <>
                            <div className="fixed inset-0 z-10" onClick={() => setMenuOpenForUserId(null)} />
                            <div className="absolute right-0 top-full mt-1 w-32 bg-white rounded-xl border border-gray-150 shadow-lg z-20 overflow-hidden">
                              <button
                                onClick={() => {
                                  setReportTarget(t);
                                  setMenuOpenForUserId(null);
                                }}
                                className="w-full text-left px-3 py-2 text-[11px] text-gray-600 hover:bg-gray-50"
                              >
                                🚩 Report
                              </button>
                              <button
                                onClick={() => handleBlockUser(t)}
                                className="w-full text-left px-3 py-2 text-[11px] text-rose-600 hover:bg-rose-50"
                              >
                                🚫 Block
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 text-center py-4">
                No one else is currently active here - be the first, others will see you when they visit!
              </p>
            )}
          </div>
        )}

        {/* Posts feed */}
        <div className="grid grid-cols-1 gap-6">
          {filteredPosts.map((post) => (
            <div key={post.id} className="bg-white rounded-3xl border border-gray-150 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <img src={post.userAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.userName || "U")}&background=f59e0b&color=fff`} alt={post.userName} className="h-10 w-10 rounded-full object-cover border" />
                  <div className="text-left">
                    <div className="flex items-center space-x-1.5">
                      {post.userUsername ? (
                          <a href={`/user/${post.userUsername}`} className="text-xs font-bold text-gray-900 hover:text-amber-600 transition-colors">
                            {post.userName}
                            <span className="text-gray-400 font-normal ml-1">@{post.userUsername}</span>
                          </a>
                        ) : (
                          <p className="text-xs font-bold text-gray-900">{post.userName}</p>
                        )}
                      {post.userBadge && (
                        <span className="text-[8px] bg-amber-50 text-amber-600 font-bold px-1.5 py-0.5 rounded-full">
                          {post.userBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-gray-400 font-mono">Posted on {post.createdAt.split("T")[0]}</p>
                  </div>
                </div>

                <span className="text-[10px] bg-amber-500/10 text-amber-600 font-bold px-2.5 py-1 rounded-lg uppercase tracking-wide">
                  {post.destinationName} Board
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-display font-extrabold text-base text-gray-900">{post.title}</h3>
                <p className="text-xs text-gray-600 leading-relaxed font-sans">{post.content}</p>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {post.tags.map((tag, idx) => (
                  <span key={idx} className="text-[9px] bg-gray-50 border px-2 py-0.5 rounded text-gray-500 font-mono font-medium">
                    #{tag}
                  </span>
                ))}
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-gray-500">
                <button
                  onClick={() => handleLike(post.id)}
                  className={`flex items-center space-x-1.5 text-xs font-bold px-3 py-1.5 rounded-xl transition-all ${
                    post.isLikedByUser ? "text-amber-500 bg-amber-500/5" : "hover:text-amber-500 hover:bg-gray-50"
                  }`}
                >
                  <ThumbsUp className={`h-4 w-4 ${post.isLikedByUser ? "fill-amber-500" : ""}`} />
                  <span>{post.likes} Likes</span>
                </button>

                <button
                  onClick={() => handleOpenThread(post)}
                  className="flex items-center space-x-1.5 text-xs font-bold px-3 py-1.5 rounded-xl hover:text-amber-500 hover:bg-gray-50 transition-all"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>{post.commentsCount} Comments</span>
                </button>

                <button className="flex items-center space-x-1.5 text-xs font-bold px-3 py-1.5 rounded-xl hover:text-amber-500 hover:bg-gray-50 transition-all">
                  <Share2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Share</span>
                </button>
              </div>
            </div>
          ))}

          {filteredPosts.length === 0 && (
            <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
              <MessageSquare className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="text-xs text-gray-500 font-bold">No posts found on this board Ji</p>
              <p className="text-[10px] text-gray-400 mt-1">Be the first to draft a discussion or local guide!</p>
            </div>
          )}
        </div>
      </div>

      {/* Creation Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-amber-100 shadow-2xl p-6 w-full max-w-md relative animate-in zoom-in-95 duration-250">
            <button
              onClick={() => setIsCreateOpen(false)}
              className="absolute top-4 right-4 p-1.5 hover:bg-gray-100 rounded-xl"
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>

            <h3 className="font-display font-bold text-lg text-gray-900 mb-4 flex items-center gap-1.5">
              <Sparkles className="h-5 w-5 text-amber-500" />
              <span>Create Discussion</span>
            </h3>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1.5">Destination Board</label>
                <select
                  value={newDestId}
                  onChange={(e) => {
                    setNewDestId(e.target.value);
                    setNewDestName(destinationsList.find((d) => d.id === e.target.value)?.name || e.target.value);
                  }}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none"
                >
                  {destinationsList.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} Board
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1.5">Post Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Best local shacks in South Goa with live music"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all font-semibold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1.5">Content Description</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Write your travel stories, warnings, hidden gem routes, or direct questions..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all font-sans"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-500/10"
              >
                Publish Discussion
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Thread Comments drawer */}
      {activeThreadPost && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-lg h-full p-6 shadow-2xl border-l border-amber-100 flex flex-col relative animate-in slide-in-from-right duration-300">
            <button
              onClick={() => setActiveThreadPost(null)}
              className="absolute top-4 right-4 p-2 hover:bg-gray-150 rounded-xl"
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>

            <div className="border-b border-gray-150 pb-4 mb-4 text-left">
              <span className="text-[9px] bg-amber-500 text-white font-extrabold px-2 py-0.5 rounded-full uppercase tracking-widest font-mono">
                Discussion Thread
              </span>
              <h3 className="font-display font-extrabold text-lg text-gray-900 mt-2">{activeThreadPost.title}</h3>
              <p className="text-xs text-gray-500 mt-1">Comments: {threadComments.length}</p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
              {threadComments.map((comment) => (
                <div key={comment.id} className="bg-gray-50 border border-gray-100 p-4 rounded-2xl flex space-x-3 text-xs items-start">
                  <img src={comment.userAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(comment.userName || "U")}&background=f59e0b&color=fff`} alt={comment.userName} className="h-8 w-8 rounded-full border" />
                  <div className="space-y-1 text-left">
                    <div className="flex items-center space-x-2">
                      {comment.userUsername ? (
                          <a href={`/user/${comment.userUsername}`} className="font-bold text-gray-900 hover:text-amber-600 transition-colors">
                            {comment.userName}
                            <span className="text-gray-400 font-normal text-xs ml-1">@{comment.userUsername}</span>
                          </a>
                        ) : (
                          <p className="font-bold text-gray-900">{comment.userName}</p>
                        )}
                      <span className="text-[9px] text-gray-400 font-mono">{comment.createdAt.split("T")[0]}</span>
                    </div>
                    <p className="text-gray-600 leading-relaxed font-sans">{comment.content}</p>
                  </div>
                </div>
              ))}

              {threadComments.length === 0 && (
                <p className="text-center text-xs text-gray-400 py-12">No responses yet Ji. Be the first to share your opinion!</p>
              )}
            </div>

            <form onSubmit={handleSendComment} className="border-t border-gray-150 pt-3 flex items-center space-x-2">
              <input
                type="text"
                required
                placeholder="Write a helpful response beta..."
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-amber-400 focus:bg-white transition-all"
              />
              <button
                type="submit"
                disabled={sendingComment}
                className="p-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-gray-200 text-white rounded-xl transition-all"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Direct message drawer with a fellow traveler */}
      {dmPartner && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-md h-full p-6 shadow-2xl border-l border-green-100 flex flex-col relative animate-in slide-in-from-right duration-300">
            <button
              onClick={() => setDmPartner(null)}
              className="absolute top-4 right-4 p-2 hover:bg-gray-150 rounded-xl"
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>

            <div className="border-b border-gray-150 pb-4 mb-4 flex items-center gap-3">
              <img
                src={dmPartner.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"}
                alt={dmPartner.name}
                className="h-11 w-11 rounded-full object-cover border"
              />
              <div className="text-left">
                <h3 className="font-display font-extrabold text-base text-gray-900">{dmPartner.name}</h3>
                <p className="text-[10px] text-green-600 font-semibold flex items-center gap-1">
                  <span className="h-1.5 w-1.5 bg-green-500 rounded-full animate-pulse" />
                  {dmPartner.isLiveNow ? "Traveling here now" : "Active recently"}
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
              {dmMessages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.senderId === user?.id ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                      msg.senderId === user?.id
                        ? "bg-green-500 text-white rounded-tr-none"
                        : "bg-gray-50 border border-gray-100 text-gray-700 rounded-tl-none"
                    }`}
                  >
                    <p className="leading-relaxed">{msg.content}</p>
                    <p className={`text-[9px] mt-1 ${msg.senderId === user?.id ? "text-green-100" : "text-gray-400"}`}>
                      {msg.timestamp}
                    </p>
                  </div>
                </div>
              ))}

              {dmMessages.length === 0 && (
                <p className="text-center text-xs text-gray-400 py-12">
                  Say hi to {dmPartner.name} - maybe you're headed to the same place!
                </p>
              )}
            </div>

            <form onSubmit={handleSendDm} className="border-t border-gray-150 pt-3 flex items-center space-x-2">
              <input
                type="text"
                required
                placeholder={`Message ${dmPartner.name}...`}
                value={dmInput}
                onChange={(e) => setDmInput(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-green-400 focus:bg-white transition-all"
              />
              <button
                type="submit"
                disabled={dmSending}
                className="p-2.5 bg-green-500 hover:bg-green-600 disabled:bg-gray-200 text-white rounded-xl transition-all"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Report user modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-rose-100 shadow-2xl p-6 w-full max-w-sm relative">
            <button
              onClick={() => {
                setReportTarget(null);
                setReportReason("");
              }}
              className="absolute top-4 right-4 p-1.5 hover:bg-gray-100 rounded-xl"
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>
            <h3 className="font-display font-bold text-base text-gray-900 mb-1">Report {reportTarget.name}</h3>
            <p className="text-[11px] text-gray-500 mb-4">
              Tell us what's wrong - our team will review this report.
            </p>
            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="What happened?"
              className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-rose-400 focus:bg-white transition-all font-sans"
            />
            <button
              onClick={handleSubmitReport}
              disabled={!reportReason.trim()}
              className="w-full mt-3 py-2.5 bg-rose-500 hover:bg-rose-600 disabled:bg-gray-200 text-white text-xs font-bold rounded-xl transition-all"
            >
              Submit Report
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default CommunityPage;
