import React, { useEffect, useState, useCallback } from "react";
import { apiFetch } from "../lib/api";
import {
  Users,
  Map,
  FileText,
  MessageSquare,
  Trash2,
  Edit2,
  X,
  Check,
  Shield,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AdminUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  badges: string[];
  createdAt: string;
  gender?: string;
  phone?: string;
  bio?: string;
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
  userName: string;
  destinationName: string;
  likes: number;
  commentsCount: number;
  createdAt: string;
  userId: string;
}

interface Stats {
  totalUsers: number;
  totalTrips: number;
  totalPosts: number;
  totalComments: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(date: string) {
  return new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  return (
    <div className={`bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center gap-4`}>
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value.toLocaleString()}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
}

// ─── Edit User Modal ──────────────────────────────────────────────────────────

function EditUserModal({
  user,
  onClose,
  onSave,
}: {
  user: AdminUser;
  onClose: () => void;
  onSave: (id: string, data: Partial<AdminUser>) => Promise<void>;
}) {
  const [form, setForm] = useState({ name: user.name, email: user.email, bio: user.bio || "", phone: user.phone || "" });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(user.id, form);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Edit User</h3>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-500"><X className="h-5 w-5" /></button>
        </div>

        {[
          { label: "Name", key: "name" },
          { label: "Email", key: "email" },
          { label: "Phone", key: "phone" },
          { label: "Bio", key: "bio" },
        ].map(({ label, key }) => (
          <div key={key}>
            <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
            <input
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              value={(form as any)[key]}
              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            />
          </div>
        ))}

        <div className="flex gap-3 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-1 disabled:opacity-60"
          >
            {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Confirm Delete Modal ─────────────────────────────────────────────────────

function ConfirmModal({
  message,
  onConfirm,
  onCancel,
}: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-rose-50 rounded-xl">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
          </div>
          <p className="text-sm font-semibold text-gray-900">{message}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-medium">Delete</button>
        </div>
      </div>
    </div>
  );
}

// ─── Main AdminPage ───────────────────────────────────────────────────────────

type Tab = "overview" | "users" | "trips" | "posts";

const AdminPage: React.FC = () => {
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [latestUsers, setLatestUsers] = useState<AdminUser[]>([]);
  const [latestTrips, setLatestTrips] = useState<AdminTrip[]>([]);
  const [latestPosts, setLatestPosts] = useState<AdminPost[]>([]);

  // Users tab
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPages, setUsersPages] = useState(1);

  // Trips tab
  const [trips, setTrips] = useState<AdminTrip[]>([]);
  const [tripsPage, setTripsPage] = useState(1);
  const [tripsTotal, setTripsTotal] = useState(0);
  const [tripsPages, setTripsPages] = useState(1);

  // Posts tab
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [postsPage, setPostsPage] = useState(1);
  const [postsTotal, setPostsTotal] = useState(0);
  const [postsPages, setPostsPages] = useState(1);

  const [loading, setLoading] = useState(false);
  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ type: string; id: string; label: string } | null>(null);

  // ── Fetchers ────────────────────────────────────────────────────────────────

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
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const r = await apiFetch(`/api/admin/users?page=${page}&limit=10`);
      if (r.ok) {
        const d = await r.json();
        setUsers(d.users);
        setUsersTotal(d.total);
        setUsersPages(d.pages);
        setUsersPage(page);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTrips = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const r = await apiFetch(`/api/admin/trips?page=${page}&limit=10`);
      if (r.ok) {
        const d = await r.json();
        setTrips(d.trips);
        setTripsTotal(d.total);
        setTripsPages(d.pages);
        setTripsPage(page);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPosts = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const r = await apiFetch(`/api/admin/posts?page=${page}&limit=10`);
      if (r.ok) {
        const d = await r.json();
        setPosts(d.posts);
        setPostsTotal(d.total);
        setPostsPages(d.pages);
        setPostsPage(page);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { if (tab === "users") fetchUsers(1); }, [tab, fetchUsers]);
  useEffect(() => { if (tab === "trips") fetchTrips(1); }, [tab, fetchTrips]);
  useEffect(() => { if (tab === "posts") fetchPosts(1); }, [tab, fetchPosts]);

  // ── Actions ─────────────────────────────────────────────────────────────────

  const handleUpdateUser = async (id: string, data: Partial<AdminUser>) => {
    const r = await apiFetch(`/api/admin/users/${id}`, { method: "PUT", body: JSON.stringify(data) });
    if (r.ok) {
      fetchUsers(usersPage);
      fetchStats();
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const { type, id } = confirmDelete;
    const endpoint = type === "user" ? `/api/admin/users/${id}` : type === "trip" ? `/api/admin/trips/${id}` : `/api/admin/posts/${id}`;
    await apiFetch(endpoint, { method: "DELETE" });
    setConfirmDelete(null);
    if (type === "user") { fetchUsers(usersPage); fetchStats(); }
    if (type === "trip") { fetchTrips(tripsPage); fetchStats(); }
    if (type === "post") { fetchPosts(postsPage); fetchStats(); }
  };

  // ── Pagination ───────────────────────────────────────────────────────────────

  function Pagination({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (p: number) => void }) {
    return (
      <div className="flex items-center justify-between mt-4">
        <p className="text-xs text-gray-500">{total} total records</p>
        <div className="flex items-center gap-2">
          <button onClick={() => onPage(page - 1)} disabled={page <= 1} className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm text-gray-700 font-medium">Page {page} / {pages}</span>
          <button onClick={() => onPage(page + 1)} disabled={page >= pages} className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: "overview", label: "Overview", icon: Shield },
    { key: "users", label: "Users", icon: Users },
    { key: "trips", label: "Trips", icon: Map },
    { key: "posts", label: "Posts", icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-700 to-indigo-700 text-white px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-1">
            <Shield className="h-6 w-6" />
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          </div>
          <p className="text-purple-200 text-sm">Travel Chacha — Control Panel</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all ${
                tab === key
                  ? "border-purple-600 text-purple-700"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
          <button
            onClick={() => { fetchStats(); if (tab === "users") fetchUsers(usersPage); if (tab === "trips") fetchTrips(tripsPage); if (tab === "posts") fetchPosts(postsPage); }}
            className="ml-auto my-1 px-3 py-1.5 rounded-xl text-xs font-medium text-gray-500 hover:bg-gray-50 flex items-center gap-1"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── OVERVIEW ── */}
        {tab === "overview" && (
          <div className="space-y-8">
            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard icon={Users} label="Total Users" value={stats?.totalUsers ?? 0} color="bg-purple-500" />
              <StatCard icon={Map} label="Total Trips" value={stats?.totalTrips ?? 0} color="bg-amber-500" />
              <StatCard icon={FileText} label="Total Posts" value={stats?.totalPosts ?? 0} color="bg-teal-500" />
              <StatCard icon={MessageSquare} label="Total Comments" value={stats?.totalComments ?? 0} color="bg-rose-500" />
            </div>

            {/* Latest Users */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Latest Users</h2>
                <button onClick={() => setTab("users")} className="text-xs text-purple-600 hover:underline">View all</button>
              </div>
              <div className="divide-y divide-gray-50">
                {latestUsers.map((u) => (
                  <div key={u.id} className="flex items-center gap-3 px-6 py-3">
                    <img src={u.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=40&q=80"} alt={u.name} className="h-8 w-8 rounded-full border border-gray-200 object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{u.name}</p>
                      <p className="text-xs text-gray-400 truncate">{u.email}</p>
                    </div>
                    <p className="text-xs text-gray-400 flex-shrink-0">{fmt(u.createdAt)}</p>
                  </div>
                ))}
                {latestUsers.length === 0 && <p className="text-sm text-gray-400 px-6 py-4">No users yet.</p>}
              </div>
            </div>

            {/* Latest Trips */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Latest Trips</h2>
                <button onClick={() => setTab("trips")} className="text-xs text-purple-600 hover:underline">View all</button>
              </div>
              <div className="divide-y divide-gray-50">
                {latestTrips.map((t) => {
                  const owner = typeof t.userId === "object" ? t.userId : null;
                  return (
                    <div key={t.id} className="flex items-center gap-3 px-6 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{t.destinationName}</p>
                        <p className="text-xs text-gray-400">{owner ? owner.name : "Unknown"} · {t.startDate}</p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${t.status === "upcoming" ? "bg-blue-50 text-blue-600" : t.status === "completed" ? "bg-green-50 text-green-600" : "bg-gray-50 text-gray-500"}`}>
                        {t.status}
                      </span>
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
                <button onClick={() => setTab("posts")} className="text-xs text-purple-600 hover:underline">View all</button>
              </div>
              <div className="divide-y divide-gray-50">
                {latestPosts.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 px-6 py-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{p.title}</p>
                      <p className="text-xs text-gray-400">{p.userName} · {p.destinationName}</p>
                    </div>
                    <div className="text-xs text-gray-400 flex-shrink-0 text-right">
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

        {/* ── USERS TAB ── */}
        {tab === "users" && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">All Users <span className="text-gray-400 font-normal text-sm">({usersTotal})</span></h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <tr>
                    <th className="px-6 py-3 text-left">User</th>
                    <th className="px-6 py-3 text-left hidden md:table-cell">Email</th>
                    <th className="px-6 py-3 text-left hidden lg:table-cell">Joined</th>
                    <th className="px-6 py-3 text-left hidden lg:table-cell">Badges</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2">
                          <img src={u.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=40&q=80"} alt={u.name} className="h-8 w-8 rounded-full border border-gray-200 object-cover flex-shrink-0" />
                          <span className="font-medium text-gray-900 truncate max-w-[120px]">{u.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-gray-500 hidden md:table-cell truncate max-w-[180px]">{u.email}</td>
                      <td className="px-6 py-3 text-gray-400 hidden lg:table-cell">{fmt(u.createdAt)}</td>
                      <td className="px-6 py-3 hidden lg:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {u.badges.slice(0, 2).map((b) => (
                            <span key={b} className="px-1.5 py-0.5 bg-amber-50 text-amber-600 text-[10px] rounded-full font-medium">{b}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setEditUser(u)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-all"
                            title="Edit user"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setConfirmDelete({ type: "user", id: u.id, label: `Delete "${u.name}" and all their data?` })}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                            title="Delete user"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && !loading && (
                    <tr><td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-400">No users found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-6 pb-4">
              <Pagination page={usersPage} pages={usersPages} total={usersTotal} onPage={fetchUsers} />
            </div>
          </div>
        )}

        {/* ── TRIPS TAB ── */}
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
                  {trips.map((t) => {
                    const owner = typeof t.userId === "object" ? t.userId : null;
                    return (
                      <tr key={t.id} className="hover:bg-gray-50/50">
                        <td className="px-6 py-3 font-medium text-gray-900 truncate max-w-[140px]">{t.destinationName}</td>
                        <td className="px-6 py-3 text-gray-500 hidden md:table-cell">{owner?.name ?? "—"}</td>
                        <td className="px-6 py-3 text-gray-400 hidden lg:table-cell">{t.startDate} → {t.endDate}</td>
                        <td className="px-6 py-3 text-gray-500 hidden lg:table-cell">₹{(t.budget || 0).toLocaleString()}</td>
                        <td className="px-6 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.status === "upcoming" ? "bg-blue-50 text-blue-600" : t.status === "completed" ? "bg-green-50 text-green-600" : "bg-gray-50 text-gray-500"}`}>
                            {t.status}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <button
                            onClick={() => setConfirmDelete({ type: "trip", id: t.id, label: `Delete trip to "${t.destinationName}"?` })}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {trips.length === 0 && !loading && (
                    <tr><td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-400">No trips found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-6 pb-4">
              <Pagination page={tripsPage} pages={tripsPages} total={tripsTotal} onPage={fetchTrips} />
            </div>
          </div>
        )}

        {/* ── POSTS TAB ── */}
        {tab === "posts" && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">All Posts <span className="text-gray-400 font-normal text-sm">({postsTotal})</span></h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <tr>
                    <th className="px-6 py-3 text-left">Title</th>
                    <th className="px-6 py-3 text-left hidden md:table-cell">Author</th>
                    <th className="px-6 py-3 text-left hidden lg:table-cell">Destination</th>
                    <th className="px-6 py-3 text-left hidden lg:table-cell">Engagement</th>
                    <th className="px-6 py-3 text-left hidden lg:table-cell">Posted</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {posts.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-3 font-medium text-gray-900 max-w-[180px] truncate">{p.title}</td>
                      <td className="px-6 py-3 text-gray-500 hidden md:table-cell">{p.userName}</td>
                      <td className="px-6 py-3 text-gray-400 hidden lg:table-cell">{p.destinationName}</td>
                      <td className="px-6 py-3 hidden lg:table-cell">
                        <span className="text-xs text-gray-500">❤️ {p.likes} · 💬 {p.commentsCount}</span>
                      </td>
                      <td className="px-6 py-3 text-gray-400 hidden lg:table-cell">{fmt(p.createdAt)}</td>
                      <td className="px-6 py-3 text-right">
                        <button
                          onClick={() => setConfirmDelete({ type: "post", id: p.id, label: `Delete post "${p.title}" and all its comments?` })}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {posts.length === 0 && !loading && (
                    <tr><td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-400">No posts found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-6 pb-4">
              <Pagination page={postsPage} pages={postsPages} total={postsTotal} onPage={fetchPosts} />
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {editUser && (
        <EditUserModal user={editUser} onClose={() => setEditUser(null)} onSave={handleUpdateUser} />
      )}
      {confirmDelete && (
        <ConfirmModal
          message={confirmDelete.label}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
};

export default AdminPage;
