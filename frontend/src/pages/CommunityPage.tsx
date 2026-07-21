import { apiFetch } from "../lib/api";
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
  Bookmark
} from "lucide-react";
import { CommunityPost, Comment } from "../types";

export const CommunityPage: React.FC = () => {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<CommunityPost[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDestFilter, setSelectedDestFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  // Populated from GET /api/destinations so every board (not just the
  // original 4) shows up automatically as new destinations get added.
  const [destinationsList, setDestinationsList] = useState<{ id: string; name: string }[]>([
    { id: "goa", name: "Goa" },
  ]);

  // Modal / Creation States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newDestId, setNewDestId] = useState("goa");
  const [newDestName, setNewDestName] = useState("Goa");

  // Comment Thread drawer States
  const [activeThreadPost, setActiveThreadPost] = useState<CommunityPost | null>(null);
  const [threadComments, setThreadComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  useEffect(() => {
    fetchPosts();
    fetchDestinationsList();
  }, []);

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
        // Reload main feed to increment comments count
        fetchPosts();
        // Update comments count in current thread view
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

        {/* Posts feed */}
        <div className="grid grid-cols-1 gap-6">
          {filteredPosts.map((post) => (
            <div key={post.id} className="bg-white rounded-3xl border border-gray-150 shadow-sm p-6 space-y-4">
              {/* Post author and destination pill */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <img src={post.userAvatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"} alt={post.userName} className="h-10 w-10 rounded-full object-cover border" />
                  <div className="text-left">
                    <div className="flex items-center space-x-1.5">
                      <p className="text-xs font-bold text-gray-900">{post.userName}</p>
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

              {/* Title & Content */}
              <div className="space-y-1.5">
                <h3 className="font-display font-extrabold text-base text-gray-900">{post.title}</h3>
                <p className="text-xs text-gray-600 leading-relaxed font-sans">{post.content}</p>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {post.tags.map((tag, idx) => (
                  <span key={idx} className="text-[9px] bg-gray-50 border px-2 py-0.5 rounded text-gray-500 font-mono font-medium">
                    #{tag}
                  </span>
                ))}
              </div>

              {/* Action Buttons */}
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

            {/* Comments list */}
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
              {threadComments.map((comment) => (
                <div key={comment.id} className="bg-gray-50 border border-gray-100 p-4 rounded-2xl flex space-x-3 text-xs items-start">
                  <img src={comment.userAvatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"} alt={comment.userName} className="h-8 w-8 rounded-full border" />
                  <div className="space-y-1 text-left">
                    <div className="flex items-center space-x-2">
                      <p className="font-bold text-gray-900">{comment.userName}</p>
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

            {/* Post comment form */}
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
    </div>
  );
};
export default CommunityPage;
