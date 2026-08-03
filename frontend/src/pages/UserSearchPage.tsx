import React, { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../lib/api";
import { UserSearchResult } from "../types";
import { Search, AtSign, Loader2, Users, MapPin, Award } from "lucide-react";

const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80";

export const UserSearchPage: React.FC = () => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const res = await apiFetch(`/api/users/search?query=${encodeURIComponent(q.trim())}`);
      const data = await res.json();
      setResults(Array.isArray(data) ? data : []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout((window as any)._searchTimer);
    (window as any)._searchTimer = setTimeout(() => handleSearch(val), 400);
  };

  return (
    <div className="min-h-screen bg-gray-50/50 py-10 px-4">
      <div className="max-w-xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 to-rose-400 text-white shadow-lg mb-4">
            <Users className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Find Travelers</h1>
          <p className="text-sm text-gray-500 mt-1">Search by name or username</p>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={handleChange}
            placeholder="Search name or @username..."
            className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-200 focus:border-amber-400 focus:outline-none rounded-2xl text-sm shadow-sm transition-all"
            autoFocus
          />
          {loading && (
            <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 animate-spin text-amber-500" />
          )}
        </div>

        {searched && !loading && results.length === 0 && (
          <div className="text-center py-10 text-gray-400">
            <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No users found for "{query}"</p>
          </div>
        )}

        <div className="space-y-3">
          {results.map((u) => (
            <div
              key={u.id}
              className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:border-amber-200 hover:shadow-md transition-all"
            >
              <img
                src={u.avatar || DEFAULT_AVATAR}
                alt={u.name}
                className="w-12 h-12 rounded-full object-cover border border-gray-100 flex-shrink-0"
                onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_AVATAR; }}
              />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-gray-900 text-sm truncate">{u.name}</p>
                {u.username && (
                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                    <AtSign className="h-3 w-3" />
                    {u.username}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1">
                  {u.city && (
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {u.city}
                    </span>
                  )}
                  {u.travelerLevel && (
                    <span className="text-xs text-amber-600 flex items-center gap-1">
                      <Award className="h-3 w-3" />
                      {u.travelerLevel}
                    </span>
                  )}
                  {typeof u.followersCount === "number" && (
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {u.followersCount} followers
                    </span>
                  )}
                </div>
              </div>
              {u.username && (
                <Link
                  to={`/user/${u.username}`}
                  className="flex-shrink-0 px-3 py-1.5 text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 rounded-xl hover:bg-amber-100 transition-colors"
                >
                  View Profile
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
export default UserSearchPage;
