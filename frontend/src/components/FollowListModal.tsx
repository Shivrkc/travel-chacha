import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../lib/api";
import { FollowUser } from "../types";
import { X, Loader2, Users, MapPin, AtSign } from "lucide-react";

const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80";

interface Props {
  userId: string;
  mode: "followers" | "following";
  onClose: () => void;
}

export const FollowListModal: React.FC<Props> = ({ userId, mode, onClose }) => {
  const [users, setUsers] = useState<FollowUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const endpoint = mode === "followers" ? `/api/followers/${userId}` : `/api/following/${userId}`;
    apiFetch(endpoint)
      .then((r) => r.json())
      .then((d) => setUsers(Array.isArray(d) ? d : []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, [userId, mode]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[80vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-bold text-gray-900 capitalize">{mode}</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No {mode} yet</p>
            </div>
          ) : (
            users.map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <img
                  src={u.avatar || DEFAULT_AVATAR}
                  alt={u.name}
                  className="w-10 h-10 rounded-full object-cover border border-gray-100 flex-shrink-0"
                  onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_AVATAR; }}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-gray-900 text-sm truncate">{u.name}</p>
                  <div className="flex flex-wrap gap-x-3 items-center">
                    {u.username && (
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <AtSign className="h-3 w-3" />
                        {u.username}
                      </span>
                    )}
                    {u.city && (
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {u.city}
                      </span>
                    )}
                  </div>
                </div>
                {u.username && (
                  <Link
                    to={`/user/${u.username}`}
                    onClick={onClose}
                    className="flex-shrink-0 px-3 py-1.5 text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 rounded-xl hover:bg-amber-100 transition-colors"
                  >
                    View Profile
                  </Link>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default FollowListModal;
