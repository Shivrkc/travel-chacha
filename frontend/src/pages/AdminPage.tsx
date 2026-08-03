import React, { useEffect, useState, useCallback, useRef } from "react";
import { apiFetch, getToken } from "../lib/api";
import {
  Users, Map, FileText, MessageSquare, Trash2, Edit2, X, Check,
  Shield, RefreshCw, ChevronLeft, ChevronRight, AlertTriangle,
  Eye, EyeOff, Search, UserCheck, UserX, Camera, AtSign, Phone,
  Calendar, Info, Filter, ToggleLeft, ToggleRight, Loader2,
  CheckCircle, XCircle,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AdminUser {
  id: string;
  name: string;
  email: string;
  username?: string;
  avatar?: string;
  bio?: string;
  phone?: string;
  gender?: string;
  badges: string[];
  isActive?: boolean;
  createdAt: string;
  updatedAt?: string;
  preferences?: { travelStyle: string; budgetLevel: string; interests?: string[] };
  tripCount?: number;
  postCount?: number;
}

interface AdminTrip {
  id: string;
  destinationName: string;
  status: string;
  startDate: string;
  endDate: string;
  budget: number;
  userId: { id: string; name: string; email: string } | string;
  createdAt: string;
}

interface AdminPost {
  id: string;
  title: string;
  content?: string;
  userName: string;
  userUsername?: string;
  userAvatar?: string;
  destinationName: string;
  likes: number;
  commentsCount: number;
  createdAt: string;
  userId: string;
  isHidden?: boolean;
}

interface AdminComment {
  id: string;
  content: string;
  userName: string;
  userUsername?: string;
  userAvatar?: string;
  postId: string;
  createdAt: string;
  isHidden?: boolean;
}

interface Stats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  admins: number;
  usersWithAvatar: number;
  usersWithoutAvatar: number;
  usersWithoutUsername: number;
  totalTrips: number;
  totalPosts: number;
  totalComments: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DEFAULT_AVATAR = "https://ui-avatars.com/api/?background=f59e0b&color=fff";

function avatarSrc(name: string, avatar?: string) {
  return avatar || `${DEFAULT_AVATAR}&name=${encodeURIComponent(name)}`;
}

function fmt(date?: string) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function isActive(u: AdminUser) {
  return u.isActive !== false;
}

// ─── Toast ────────────────────────────────────────────────────────────────────

type ToastType = "success" | "error";
interface Toast { id: number; msg: string; type: ToastType }

function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  let counter = useRef(0);
  const show = useCallback((msg: string, type: ToastType = "success") => {
    const id = ++counter.current;
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);
  return { toasts, show };
}

function ToastContainer({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="fixed bottom-6 right-6 z-[100] space-y-2 pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className={`px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white flex items-center gap-2 animate-fade-in ${t.type === "error" ? "bg-rose-600" : "bg-green-600"}`}>
          {t.type === "error" ? <AlertTriangle className="h-4 w-4 shrink-0" /> : <Check className="h-4 w-4 shrink-0" />}
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ─── StatCard ─────────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, color, sub }: { icon: any; label: string; value: number; color: string; sub?: string }) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-start gap-4">
      <div className={`p-2.5 rounded-xl ${color} shrink-0`}>
        <Icon className="h-5 w-5 text-white" />
      </div>
      <div>
        <p className="text-xl font-bold text-gray-900">{value.toLocaleString()}</p>
        <p className="text-xs text-gray-500 mt-0.5">{label}</p>
        {sub && <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function Pagination({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (p: number) => void }) {
  return (
    <div className="flex items-center justify-between mt-4 flex-wrap gap-2">
      <p className="text-xs text-gray-500">{total.toLocaleString()} total</p>
      <div className="flex items-center gap-2">
        <button onClick={() => onPage(page - 1)} disabled={page <= 1} className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm text-gray-700 font-medium px-1">Page {page} / {pages}</span>
        <button onClick={() => onPage(page + 1)} disabled={page >= pages} className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Confirm Modal ────────────────────────────────────────────────────────────

function ConfirmModal({ message, subMessage, onConfirm, onCancel, confirmLabel = "Delete", danger = true }:
  { message: string; subMessage?: string; onConfirm: () => void; onCancel: () => void; confirmLabel?: string; danger?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-xl shrink-0 ${danger ? "bg-rose-50" : "bg-amber-50"}`}>
            <AlertTriangle className={`h-5 w-5 ${danger ? "text-rose-600" : "text-amber-500"}`} />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">{message}</p>
            {subMessage && <p className="text-xs text-gray-500 mt-1">{subMessage}</p>}
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50">Cancel</button>
          <button onClick={onConfirm} className={`flex-1 py-2 text-white rounded-xl text-sm font-medium ${danger ? "bg-rose-600 hover:bg-rose-700" : "bg-amber-500 hover:bg-amber-600"}`}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

// ─── View User Modal ──────────────────────────────────────────────────────────

function ViewUserModal({ userId, onClose, onEdit }: { userId: string; onClose: () => void; onEdit: (u: AdminUser) => void }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`/api/admin/users/${userId}`)
      .then(r => r.json())
      .then(d => setUser(d))
      .finally(() => setLoading(false));
  }, [userId]);

  const active = user ? isActive(user) : true;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4 py-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-5 my-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2"><Info className="h-5 w-5 text-purple-500" /> User Profile</h3>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-500"><X className="h-5 w-5" /></button>
        </div>

        {loading && <div className="flex justify-center py-8"><Loader2 className="h-8 w-8 animate-spin text-purple-500" /></div>}

        {user && !loading && (
          <>
            <div className="flex items-center gap-4">
              <img src={avatarSrc(user.name, user.avatar)} alt={user.name} className="h-16 w-16 rounded-full object-cover border-2 border-gray-100" />
              <div>
                <p className="font-bold text-gray-900 text-lg">{user.name}</p>
                {user.username && <p className="text-sm text-gray-500 flex items-center gap-1"><AtSign className="h-3.5 w-3.5" />{user.username}</p>}
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${active ? "bg-green-50 text-green-700" : "bg-rose-50 text-rose-600"}`}>
                    {active ? "Active" : "Inactive"}
                  </span>
                  {user.email === "onlycoders143@gmail.com" && (
                    <span className="text-xs px-2 py-0.5 bg-purple-50 text-purple-700 rounded-full font-semibold flex items-center gap-1"><Shield className="h-3 w-3" /> Admin</span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                { label: "Email", value: user.email },
                { label: "Phone", value: user.phone || "—" },
                { label: "Gender", value: user.gender || "—" },
                { label: "Travel Style", value: user.preferences?.travelStyle || "—" },
                { label: "Budget Level", value: user.preferences?.budgetLevel || "—" },
                { label: "Member Since", value: fmt(user.createdAt) },
                { label: "Last Updated", value: fmt(user.updatedAt) },
                { label: "Trips", value: String(user.tripCount ?? 0) },
                { label: "Posts", value: String(user.postCount ?? 0) },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-xl p-3">
                  <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide">{label}</p>
                  <p className="text-gray-900 font-medium mt-0.5 truncate">{value}</p>
                </div>
              ))}
            </div>

            {user.bio && (
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1">Bio</p>
                <p className="text-sm text-gray-700">{user.bio}</p>
              </div>
            )}

            {user.badges?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {user.badges.map(b => (
                  <span key={b} className="px-2 py-0.5 bg-amber-50 text-amber-700 text-xs font-bold rounded-full border border-amber-100">{b}</span>
                ))}
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button onClick={onClose} className="flex-1 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50">Close</button>
              <button onClick={() => { onClose(); onEdit(user); }} className="flex-1 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-1">
                <Edit2 className="h-4 w-4" /> Edit User
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Edit User Modal ──────────────────────────────────────────────────────────

function EditUserModal({ user, onClose, onSave }: {
  user: AdminUser;
  onClose: () => void;
  onSave: (id: string, data: Partial<AdminUser>) => Promise<string | null>;
}) {
  const [form, setForm] = useState({
    name: user.name,
    username: user.username || "",
    bio: user.bio || "",
    phone: user.phone || "",
    gender: user.gender || "prefer-not-to-say",
    travelStyle: user.preferences?.travelStyle || "Backpacker",
    budgetLevel: user.preferences?.budgetLevel || "Mid",
    avatar: user.avatar || "",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) { setError("Only JPG/PNG/WEBP allowed"); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Max 5MB"); return; }
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const token = getToken();
      const res = await fetch(`${(import.meta as any).env.VITE_API_URL || "http://localhost:4000"}/api/upload/avatar`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      set("avatar", data.url);
    } catch { setError("Upload failed. Try again."); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    const err = await onSave(user.id, {
      name: form.name,
      username: form.username || undefined,
      bio: form.bio,
      phone: form.phone,
      gender: form.gender,
      avatar: form.avatar,
      preferences: { travelStyle: form.travelStyle, budgetLevel: form.budgetLevel, interests: user.preferences ? (user as any).preferences.interests || [] : [] },
    });
    setSaving(false);
    if (err) { setError(err); } else { onClose(); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4 py-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 my-auto">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2"><Edit2 className="h-5 w-5 text-purple-500" /> Edit User</h3>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-500"><X className="h-5 w-5" /></button>
        </div>

        {error && <div className="mb-4 p-3 bg-rose-50 text-rose-600 rounded-xl text-xs font-medium flex items-center gap-2"><AlertTriangle className="h-4 w-4" />{error}</div>}

        {/* Avatar */}
        <div className="flex items-center gap-4 mb-5 p-4 bg-gray-50 rounded-xl">
          <div className="relative">
            <img src={avatarSrc(form.name, form.avatar)} alt={form.name} className="h-16 w-16 rounded-full object-cover border-2 border-white shadow" />
            {uploading && <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-white" /></div>}
          </div>
          <div className="space-y-1.5">
            <button onClick={() => fileRef.current?.click()} disabled={uploading} className="text-xs px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium flex items-center gap-1.5 disabled:opacity-60">
              <Camera className="h-3.5 w-3.5" /> {uploading ? "Uploading…" : "Change Photo"}
            </button>
            {form.avatar && (
              <button onClick={() => set("avatar", "")} className="text-xs px-3 py-1.5 border border-gray-200 text-gray-500 hover:bg-gray-100 rounded-lg font-medium flex items-center gap-1.5">
                <X className="h-3 w-3" /> Remove Photo
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" className="hidden" onChange={handleAvatarUpload} />
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
              <input className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" value={form.name} onChange={e => set("name", e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Username</label>
              <div className="relative">
                <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input className="w-full border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" value={form.username} onChange={e => set("username", e.target.value)} placeholder="leave empty to keep unchanged" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Phone</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input className="w-full border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" value={form.phone} onChange={e => set("phone", e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Gender</label>
              <select className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" value={form.gender} onChange={e => set("gender", e.target.value)}>
                <option value="prefer-not-to-say">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Travel Style</label>
              <select className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" value={form.travelStyle} onChange={e => set("travelStyle", e.target.value)}>
                {["Backpacker", "Leisure", "Adventure", "Luxury"].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Budget Level</label>
              <select className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" value={form.budgetLevel} onChange={e => set("budgetLevel", e.target.value)}>
                {["Budget", "Mid", "Luxury"].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Bio</label>
            <textarea className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none" rows={3} value={form.bio} onChange={e => set("bio", e.target.value)} />
          </div>
        </div>

        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-60">
            {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : <><Check className="h-4 w-4" /> Save Changes</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Edit Post Modal ──────────────────────────────────────────────────────────

function EditPostModal({ post, onClose, onSave }: { post: AdminPost; onClose: () => void; onSave: (id: string, data: { title: string; content: string }) => Promise<void> }) {
  const [form, setForm] = useState({ title: post.title, content: post.content || "" });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(post.id, form);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Edit Post</h3>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-500"><X className="h-5 w-5" /></button>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Title</label>
          <input className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Content</label>
          <textarea className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none" rows={5} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} />
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-1 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main AdminPage ───────────────────────────────────────────────────────────

type Tab = "overview" | "users" | "trips" | "posts" | "comments" | "follows";

const AdminPage: React.FC = () => {
  const { toasts, show: toast } = useToast();
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [latestUsers, setLatestUsers] = useState<AdminUser[]>([]);
  const [latestTrips, setLatestTrips] = useState<AdminTrip[]>([]);
  const [latestPosts, setLatestPosts] = useState<AdminPost[]>([]);

  // Users
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPages, setUsersPages] = useState(1);
  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState("all");

  // Trips
  const [trips, setTrips] = useState<AdminTrip[]>([]);
  const [tripsPage, setTripsPage] = useState(1);
  const [tripsTotal, setTripsTotal] = useState(0);
  const [tripsPages, setTripsPages] = useState(1);

  // Posts
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [postsPage, setPostsPage] = useState(1);
  const [postsTotal, setPostsTotal] = useState(0);
  const [postsPages, setPostsPages] = useState(1);
  const [postSearch, setPostSearch] = useState("");

  // Comments
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [commentsPage, setCommentsPage] = useState(1);
  const [commentsTotal, setCommentsTotal] = useState(0);
  const [commentsPages, setCommentsPages] = useState(1);
  const [commentSearch, setCommentSearch] = useState("");

  const [loading, setLoading] = useState(false);

  // Modals
  const [viewUserId, setViewUserId] = useState<string | null>(null);
  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [editPost, setEditPost] = useState<AdminPost | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ type: string; id: string; label: string } | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<{ userId: string; name: string; active: boolean } | null>(null);

  // ── Fetchers ─────────────────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiFetch("/api/admin/stats");
      if (r.ok) {
        const d = await r.json();
        setStats(d.stats);
        setLatestUsers(d.latestUsers);
        setLatestTrips(d.latestTrips);
        setLatestPosts(d.latestPosts);
      }
    } finally { setLoading(false); }
  }, []);

  const fetchUsers = useCallback(async (page = 1, search = userSearch, filter = userFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "15", search, filter });
      const r = await apiFetch(`/api/admin/users?${params}`);
      if (r.ok) {
        const d = await r.json();
        setUsers(d.users);
        setUsersTotal(d.total);
        setUsersPages(d.pages);
        setUsersPage(page);
      }
    } finally { setLoading(false); }
  }, [userSearch, userFilter]);

  const fetchTrips = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const r = await apiFetch(`/api/admin/trips?page=${page}&limit=15`);
      if (r.ok) {
        const d = await r.json();
        setTrips(d.trips);
        setTripsTotal(d.total);
        setTripsPages(d.pages);
        setTripsPage(page);
      }
    } finally { setLoading(false); }
  }, []);

  const fetchPosts = useCallback(async (page = 1, search = postSearch) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "15", search });
      const r = await apiFetch(`/api/admin/posts?${params}`);
      if (r.ok) {
        const d = await r.json();
        setPosts(d.posts);
        setPostsTotal(d.total);
        setPostsPages(d.pages);
        setPostsPage(page);
      }
    } finally { setLoading(false); }
  }, [postSearch]);

  const fetchComments = useCallback(async (page = 1, search = commentSearch) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "15", search });
      const r = await apiFetch(`/api/admin/comments?${params}`);
      if (r.ok) {
        const d = await r.json();
        setComments(d.comments);
        setCommentsTotal(d.total);
        setCommentsPages(d.pages);
        setCommentsPage(page);
      }
    } finally { setLoading(false); }
  }, [commentSearch]);

  // Debounced search
  const userSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const postSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commentSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { if (tab === "users") fetchUsers(1, userSearch, userFilter); }, [tab, userFilter]);
  useEffect(() => { if (tab === "trips") fetchTrips(1); }, [tab]);
  useEffect(() => { if (tab === "posts") fetchPosts(1, postSearch); }, [tab]);
  useEffect(() => { if (tab === "comments") fetchComments(1, commentSearch); }, [tab]);

  const handleUserSearchChange = (v: string) => {
    setUserSearch(v);
    clearTimeout(userSearchTimer.current);
    userSearchTimer.current = setTimeout(() => fetchUsers(1, v, userFilter), 380);
  };

  const handlePostSearchChange = (v: string) => {
    setPostSearch(v);
    clearTimeout(postSearchTimer.current);
    postSearchTimer.current = setTimeout(() => fetchPosts(1, v), 380);
  };

  const handleCommentSearchChange = (v: string) => {
    setCommentSearch(v);
    clearTimeout(commentSearchTimer.current);
    commentSearchTimer.current = setTimeout(() => fetchComments(1, v), 380);
  };

  // ── Actions ───────────────────────────────────────────────────────────────────

  const handleUpdateUser = async (id: string, data: Partial<AdminUser>): Promise<string | null> => {
    const r = await apiFetch(`/api/admin/users/${id}`, { method: "PUT", body: JSON.stringify(data) });
    const d = await r.json();
    if (!r.ok) return d.error || "Save failed";
    fetchUsers(usersPage, userSearch, userFilter);
    fetchStats();
    toast("User updated successfully");
    return null;
  };

  const handleToggleUserStatus = async (userId: string) => {
    const r = await apiFetch(`/api/admin/users/${userId}/toggle-status`, { method: "PATCH" });
    const d = await r.json();
    if (!r.ok) { toast(d.error || "Failed", "error"); return; }
    fetchUsers(usersPage, userSearch, userFilter);
    fetchStats();
    toast(d.message);
    setConfirmToggle(null);
  };

  const handleUpdatePost = async (id: string, data: { title: string; content: string }) => {
    const r = await apiFetch(`/api/admin/posts/${id}`, { method: "PUT", body: JSON.stringify(data) });
    if (r.ok) { fetchPosts(postsPage, postSearch); toast("Post updated"); }
    else toast("Update failed", "error");
  };

  const handleTogglePostHidden = async (id: string) => {
    const r = await apiFetch(`/api/admin/posts/${id}/toggle-hidden`, { method: "PATCH" });
    const d = await r.json();
    if (r.ok) { fetchPosts(postsPage, postSearch); toast(d.isHidden ? "Post hidden" : "Post visible"); }
    else toast("Failed", "error");
  };

  const handleToggleCommentHidden = async (id: string) => {
    const r = await apiFetch(`/api/admin/comments/${id}/toggle-hidden`, { method: "PATCH" });
    const d = await r.json();
    if (r.ok) { fetchComments(commentsPage, commentSearch); toast(d.isHidden ? "Comment hidden" : "Comment visible"); }
    else toast("Failed", "error");
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const { type, id } = confirmDelete;
    const ep = type === "user" ? `/api/admin/users/${id}` : type === "trip" ? `/api/admin/trips/${id}` : type === "post" ? `/api/admin/posts/${id}` : `/api/admin/comments/${id}`;
    const r = await apiFetch(ep, { method: "DELETE" });
    const d = await r.json();
    setConfirmDelete(null);
    if (!r.ok) { toast(d.error || "Delete failed", "error"); return; }
    toast(d.message);
    if (type === "user") { fetchUsers(usersPage, userSearch, userFilter); fetchStats(); }
    if (type === "trip") { fetchTrips(tripsPage); fetchStats(); }
    if (type === "post") { fetchPosts(postsPage, postSearch); fetchStats(); }
    if (type === "comment") { fetchComments(commentsPage, commentSearch); fetchStats(); }
  };

  const handleRefresh = () => {
    fetchStats();
    if (tab === "users") fetchUsers(usersPage, userSearch, userFilter);
    if (tab === "trips") fetchTrips(tripsPage);
    if (tab === "posts") fetchPosts(postsPage, postSearch);
    if (tab === "comments") fetchComments(commentsPage, commentSearch);
  };

  // ── Tabs ──────────────────────────────────────────────────────────────────────

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: "overview", label: "Overview", icon: Shield },
    { key: "users", label: "Users", icon: Users },
    { key: "trips", label: "Trips", icon: Map },
    { key: "posts", label: "Posts", icon: FileText },
    { key: "comments", label: "Comments", icon: MessageSquare },
    { key: "follows", label: "Follows", icon: Users },
  ];

  const USER_FILTERS = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "inactive", label: "Inactive" },
    { key: "with_avatar", label: "With Photo" },
    { key: "without_avatar", label: "No Photo" },
    { key: "without_username", label: "No Username" },
    { key: "newest", label: "Newest" },
  ];

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50/50">
      <ToastContainer toasts={toasts} />

      {/* Header */}
      <div className="bg-gradient-to-r from-purple-700 to-indigo-700 text-white px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Shield className="h-6 w-6" />
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            </div>
            <p className="text-purple-200 text-sm">Travel Chacha — Control Panel</p>
          </div>
          <button onClick={handleRefresh} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-medium transition-all">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all ${tab === key ? "border-purple-600 text-purple-700" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"}`}>
              <Icon className="h-4 w-4" />{label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── OVERVIEW ─────────────────────────────────────────────────────── */}
        {tab === "overview" && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard icon={Users} label="Total Users" value={stats?.totalUsers ?? 0} color="bg-purple-500" />
              <StatCard icon={UserCheck} label="Active Users" value={stats?.activeUsers ?? 0} color="bg-green-500" />
              <StatCard icon={UserX} label="Inactive Users" value={stats?.inactiveUsers ?? 0} color="bg-rose-500" />
              <StatCard icon={Map} label="Total Trips" value={stats?.totalTrips ?? 0} color="bg-amber-500" />
              <StatCard icon={FileText} label="Total Posts" value={stats?.totalPosts ?? 0} color="bg-teal-500" />
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard icon={Shield} label="Admins" value={stats?.admins ?? 0} color="bg-indigo-500" />
              <StatCard icon={Camera} label="With Photo" value={stats?.usersWithAvatar ?? 0} color="bg-pink-500" />
              <StatCard icon={Camera} label="Without Photo" value={stats?.usersWithoutAvatar ?? 0} color="bg-gray-400" />
              <StatCard icon={AtSign} label="Without Username" value={stats?.usersWithoutUsername ?? 0} color="bg-orange-400" />
              <StatCard icon={MessageSquare} label="Total Comments" value={stats?.totalComments ?? 0} color="bg-cyan-500" />
            </div>

            {/* Latest Users */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Latest Users</h2>
                <button onClick={() => setTab("users")} className="text-xs text-purple-600 hover:underline">View all →</button>
              </div>
              <div className="divide-y divide-gray-50">
                {latestUsers.map(u => (
                  <div key={u.id} className="flex items-center gap-3 px-6 py-3">
                    <img src={avatarSrc(u.name, u.avatar)} alt={u.name} className="h-8 w-8 rounded-full border border-gray-200 object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{u.name}</p>
                      <p className="text-xs text-gray-400 truncate">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${isActive(u) ? "bg-green-50 text-green-700" : "bg-rose-50 text-rose-600"}`}>
                        {isActive(u) ? "Active" : "Inactive"}
                      </span>
                      <p className="text-xs text-gray-400 hidden sm:block">{fmt(u.createdAt)}</p>
                    </div>
                  </div>
                ))}
                {latestUsers.length === 0 && <p className="text-sm text-gray-400 px-6 py-4">No users yet.</p>}
              </div>
            </div>

            {/* Latest Trips */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Latest Trips</h2>
                <button onClick={() => setTab("trips")} className="text-xs text-purple-600 hover:underline">View all →</button>
              </div>
              <div className="divide-y divide-gray-50">
                {latestTrips.map(t => {
                  const owner = typeof t.userId === "object" ? t.userId : null;
                  return (
                    <div key={t.id} className="flex items-center gap-3 px-6 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{t.destinationName}</p>
                        <p className="text-xs text-gray-400">{owner ? owner.name : "Unknown"} · {t.startDate}</p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${t.status === "upcoming" ? "bg-blue-50 text-blue-600" : t.status === "completed" ? "bg-green-50 text-green-600" : "bg-gray-50 text-gray-500"}`}>{t.status}</span>
                    </div>
                  );
                })}
                {latestTrips.length === 0 && <p className="text-sm text-gray-400 px-6 py-4">No trips yet.</p>}
              </div>
            </div>

            {/* Latest Posts */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Latest Posts</h2>
                <button onClick={() => setTab("posts")} className="text-xs text-purple-600 hover:underline">View all →</button>
              </div>
              <div className="divide-y divide-gray-50">
                {latestPosts.map(p => (
                  <div key={p.id} className="flex items-center gap-3 px-6 py-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{p.title}</p>
                      <p className="text-xs text-gray-400">{p.userName} · {p.destinationName}</p>
                    </div>
                    <div className="text-xs text-gray-400 text-right flex-shrink-0 space-y-0.5">
                      <p>❤️ {p.likes}</p>
                      <p>💬 {p.commentsCount}</p>
                    </div>
                  </div>
                ))}
                {latestPosts.length === 0 && <p className="text-sm text-gray-400 px-6 py-4">No posts yet.</p>}
              </div>
            </div>
          </div>
        )}

        {/* ── USERS TAB ─────────────────────────────────────────────────────── */}
        {tab === "users" && (
          <div className="space-y-4">
            {/* Search + filters */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name, username, or email…"
                  value={userSearch}
                  onChange={e => handleUserSearchChange(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
                {loading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-purple-500" />}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Filter className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                {USER_FILTERS.map(f => (
                  <button key={f.key} onClick={() => { setUserFilter(f.key); fetchUsers(1, userSearch, f.key); }}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${userFilter === f.key ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">Users <span className="text-gray-400 font-normal text-sm">({usersTotal})</span></h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                    <tr>
                      <th className="px-6 py-3 text-left">User</th>
                      <th className="px-6 py-3 text-left hidden md:table-cell">Email</th>
                      <th className="px-6 py-3 text-left hidden lg:table-cell">Username</th>
                      <th className="px-6 py-3 text-left hidden lg:table-cell">Joined</th>
                      <th className="px-6 py-3 text-left">Status</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {users.map(u => {
                      const active = isActive(u);
                      return (
                        <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="relative">
                                <img src={avatarSrc(u.name, u.avatar)} alt={u.name} className="h-9 w-9 rounded-full border border-gray-200 object-cover flex-shrink-0" />
                                {!active && <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-rose-500 rounded-full border border-white" />}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-gray-900 truncate max-w-[120px]">{u.name}</p>
                                {u.badges[0] && <span className="text-[10px] text-amber-600 font-medium">{u.badges[0]}</span>}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-3 text-gray-500 hidden md:table-cell truncate max-w-[180px]">{u.email}</td>
                          <td className="px-6 py-3 hidden lg:table-cell">
                            {u.username ? <span className="text-xs text-gray-600 flex items-center gap-1"><AtSign className="h-3 w-3" />{u.username}</span> : <span className="text-xs text-gray-300 italic">none</span>}
                          </td>
                          <td className="px-6 py-3 text-gray-400 text-xs hidden lg:table-cell">{fmt(u.createdAt)}</td>
                          <td className="px-6 py-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${active ? "bg-green-50 text-green-700" : "bg-rose-50 text-rose-600"}`}>
                              {active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-6 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button onClick={() => setViewUserId(u.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-all" title="View">
                                <Eye className="h-4 w-4" />
                              </button>
                              <button onClick={() => setEditUser(u)} className="p-1.5 rounded-lg text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-all" title="Edit">
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setConfirmToggle({ userId: u.id, name: u.name, active })}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-all"
                                title={active ? "Deactivate" : "Activate"}
                              >
                                {active ? <ToggleRight className="h-4 w-4 text-green-500" /> : <ToggleLeft className="h-4 w-4 text-gray-400" />}
                              </button>
                              <button onClick={() => setConfirmDelete({ type: "user", id: u.id, label: `Delete "${u.name}" and all their data?` })} className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-all" title="Delete">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {users.length === 0 && !loading && (
                      <tr><td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-400">No users found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="px-6 pb-4">
                <Pagination page={usersPage} pages={usersPages} total={usersTotal} onPage={p => fetchUsers(p, userSearch, userFilter)} />
              </div>
            </div>
          </div>
        )}

        {/* ── TRIPS TAB ─────────────────────────────────────────────────────── */}
        {tab === "trips" && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">All Trips <span className="text-gray-400 font-normal text-sm">({tripsTotal})</span></h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <tr>
                    <th className="px-6 py-3 text-left">Destination</th>
                    <th className="px-6 py-3 text-left hidden md:table-cell">Traveler</th>
                    <th className="px-6 py-3 text-left hidden lg:table-cell">Dates</th>
                    <th className="px-6 py-3 text-left hidden lg:table-cell">Budget</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {trips.map(t => {
                    const owner = typeof t.userId === "object" ? t.userId : null;
                    return (
                      <tr key={t.id} className="hover:bg-gray-50/50">
                        <td className="px-6 py-3 font-medium text-gray-900 truncate max-w-[140px]">{t.destinationName}</td>
                        <td className="px-6 py-3 text-gray-500 hidden md:table-cell">{owner?.name ?? "—"}</td>
                        <td className="px-6 py-3 text-gray-400 text-xs hidden lg:table-cell">{t.startDate} → {t.endDate}</td>
                        <td className="px-6 py-3 text-gray-500 hidden lg:table-cell">₹{(t.budget || 0).toLocaleString()}</td>
                        <td className="px-6 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.status === "upcoming" ? "bg-blue-50 text-blue-600" : t.status === "completed" ? "bg-green-50 text-green-600" : "bg-gray-50 text-gray-500"}`}>{t.status}</span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <button onClick={() => setConfirmDelete({ type: "trip", id: t.id, label: `Delete trip to "${t.destinationName}"?` })} className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-all">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {trips.length === 0 && !loading && <tr><td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-400">No trips found.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="px-6 pb-4"><Pagination page={tripsPage} pages={tripsPages} total={tripsTotal} onPage={fetchTrips} /></div>
          </div>
        )}

        {/* ── POSTS TAB ─────────────────────────────────────────────────────── */}
        {tab === "posts" && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input type="text" placeholder="Search posts by title, author, destination…" value={postSearch} onChange={e => handlePostSearchChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 shadow-sm" />
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">Community Posts <span className="text-gray-400 font-normal text-sm">({postsTotal})</span></h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                    <tr>
                      <th className="px-6 py-3 text-left">Post</th>
                      <th className="px-6 py-3 text-left hidden md:table-cell">Author</th>
                      <th className="px-6 py-3 text-left hidden lg:table-cell">Destination</th>
                      <th className="px-6 py-3 text-left hidden lg:table-cell">Engagement</th>
                      <th className="px-6 py-3 text-left hidden lg:table-cell">Date</th>
                      <th className="px-6 py-3 text-left">Visibility</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {posts.map(p => (
                      <tr key={p.id} className={`hover:bg-gray-50/50 ${p.isHidden ? "opacity-60" : ""}`}>
                        <td className="px-6 py-3">
                          <p className="font-medium text-gray-900 max-w-[160px] truncate">{p.title}</p>
                        </td>
                        <td className="px-6 py-3 hidden md:table-cell">
                          <div className="flex items-center gap-2">
                            <img src={avatarSrc(p.userName, p.userAvatar)} alt={p.userName} className="h-6 w-6 rounded-full object-cover border border-gray-100" />
                            <span className="text-gray-600 truncate max-w-[100px]">{p.userName}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3 text-gray-400 text-xs hidden lg:table-cell">{p.destinationName}</td>
                        <td className="px-6 py-3 hidden lg:table-cell"><span className="text-xs text-gray-500">❤️ {p.likes} · 💬 {p.commentsCount}</span></td>
                        <td className="px-6 py-3 text-gray-400 text-xs hidden lg:table-cell">{fmt(p.createdAt)}</td>
                        <td className="px-6 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${p.isHidden ? "bg-gray-100 text-gray-500" : "bg-green-50 text-green-700"}`}>
                            {p.isHidden ? "Hidden" : "Visible"}
                          </span>
                        </td>
                        <td className="px-6 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => setEditPost(p)} className="p-1.5 rounded-lg text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-all" title="Edit">
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleTogglePostHidden(p.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-all" title={p.isHidden ? "Unhide" : "Hide"}>
                              {p.isHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                            </button>
                            <button onClick={() => setConfirmDelete({ type: "post", id: p.id, label: `Delete "${p.title}" and all its comments?` })} className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-all" title="Delete">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {posts.length === 0 && !loading && <tr><td colSpan={7} className="px-6 py-10 text-center text-sm text-gray-400">No posts found.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="px-6 pb-4"><Pagination page={postsPage} pages={postsPages} total={postsTotal} onPage={p => fetchPosts(p, postSearch)} /></div>
            </div>
          </div>
        )}

        {/* ── COMMENTS TAB ──────────────────────────────────────────────────── */}
        {tab === "comments" && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input type="text" placeholder="Search comments by content or author…" value={commentSearch} onChange={e => handleCommentSearchChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 shadow-sm" />
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">Comments <span className="text-gray-400 font-normal text-sm">({commentsTotal})</span></h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                    <tr>
                      <th className="px-6 py-3 text-left">Author</th>
                      <th className="px-6 py-3 text-left">Content</th>
                      <th className="px-6 py-3 text-left hidden lg:table-cell">Date</th>
                      <th className="px-6 py-3 text-left">Visibility</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {comments.map(c => (
                      <tr key={c.id} className={`hover:bg-gray-50/50 ${c.isHidden ? "opacity-60" : ""}`}>
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2">
                            <img src={avatarSrc(c.userName, c.userAvatar)} alt={c.userName} className="h-7 w-7 rounded-full object-cover border border-gray-100 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="font-medium text-gray-900 text-xs truncate max-w-[100px]">{c.userName}</p>
                              {c.userUsername && <p className="text-[10px] text-gray-400">@{c.userUsername}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-3 text-gray-600 max-w-[240px] truncate">{c.content}</td>
                        <td className="px-6 py-3 text-gray-400 text-xs hidden lg:table-cell">{fmt(c.createdAt)}</td>
                        <td className="px-6 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${c.isHidden ? "bg-gray-100 text-gray-500" : "bg-green-50 text-green-700"}`}>
                            {c.isHidden ? "Hidden" : "Visible"}
                          </span>
                        </td>
                        <td className="px-6 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => handleToggleCommentHidden(c.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-all" title={c.isHidden ? "Unhide" : "Hide"}>
                              {c.isHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                            </button>
                            <button onClick={() => setConfirmDelete({ type: "comment", id: c.id, label: `Delete this comment by "${c.userName}"?` })} className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-all" title="Delete">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {comments.length === 0 && !loading && <tr><td colSpan={5} className="px-6 py-10 text-center text-sm text-gray-400">No comments found.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="px-6 pb-4"><Pagination page={commentsPage} pages={commentsPages} total={commentsTotal} onPage={p => fetchComments(p, commentSearch)} /></div>
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ────────────────────────────────────────────────────────────── */}

      {viewUserId && (
        <ViewUserModal
          userId={viewUserId}
          onClose={() => setViewUserId(null)}
          onEdit={u => setEditUser(u)}
        />
      )}

      {editUser && (
        <EditUserModal
          user={editUser}
          onClose={() => setEditUser(null)}
          onSave={handleUpdateUser}
        />
      )}

      {editPost && (
        <EditPostModal
          post={editPost}
          onClose={() => setEditPost(null)}
          onSave={handleUpdatePost}
        />
      )}

      {confirmToggle && (
        <ConfirmModal
          message={confirmToggle.active ? `Deactivate "${confirmToggle.name}"?` : `Activate "${confirmToggle.name}"?`}
          subMessage={confirmToggle.active ? "The user will not be able to log in while deactivated." : "The user will regain access to their account."}
          onConfirm={() => handleToggleUserStatus(confirmToggle.userId)}
          onCancel={() => setConfirmToggle(null)}
          confirmLabel={confirmToggle.active ? "Deactivate" : "Activate"}
          danger={confirmToggle.active}
        />
      )}

      {confirmDelete && (
        <ConfirmModal
          message={confirmDelete.label}
          subMessage="This action cannot be undone."
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
};

export default AdminPage;
