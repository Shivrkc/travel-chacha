import React, { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { FollowStatus } from "../types";
import { UserPlus, UserCheck, Clock, Loader2 } from "lucide-react";

interface Props {
  targetUserId: string;
  targetUsername?: string;
  className?: string;
  onStatusChange?: (status: FollowStatus) => void;
}

export const FollowButton: React.FC<Props> = ({ targetUserId, onStatusChange, className = "" }) => {
  const { user } = useAuth();
  const [status, setStatus] = useState<FollowStatus>("none");
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    if (user.id === targetUserId) { setStatus("self"); setLoading(false); return; }

    apiFetch(`/api/follow/status/${targetUserId}`)
      .then((r) => r.json())
      .then((d) => setStatus(d.status ?? "none"))
      .catch(() => setStatus("none"))
      .finally(() => setLoading(false));
  }, [targetUserId, user]);

  if (!user || status === "self" || loading) return null;

  const handleClick = async () => {
    setActing(true);
    try {
      if (status === "accepted") {
        // Unfollow
        await apiFetch(`/api/follow/${targetUserId}`, { method: "DELETE" });
        setStatus("none");
        onStatusChange?.("none");
      } else if (status === "none") {
        const res = await apiFetch(`/api/follow/${targetUserId}`, { method: "POST" });
        const data = await res.json();
        const newStatus: FollowStatus = data.status === "accepted" ? "accepted" : "pending";
        setStatus(newStatus);
        onStatusChange?.(newStatus);
      } else if (status === "pending") {
        // Cancel pending request
        await apiFetch(`/api/follow/${targetUserId}`, { method: "DELETE" });
        setStatus("none");
        onStatusChange?.("none");
      }
    } catch {
      // silently fail
    } finally {
      setActing(false);
    }
  };

  const configs = {
    none: {
      label: "Follow",
      icon: <UserPlus className="h-4 w-4" />,
      classes: "bg-amber-500 hover:bg-amber-600 text-white border-transparent",
    },
    accepted: {
      label: "Following",
      icon: <UserCheck className="h-4 w-4" />,
      classes: "bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-gray-700 border-gray-200",
    },
    pending: {
      label: "Requested",
      icon: <Clock className="h-4 w-4" />,
      classes: "bg-white text-gray-500 border-gray-200 hover:bg-gray-50",
    },
  } as const;

  const cfg = configs[status as keyof typeof configs];
  if (!cfg) return null;

  return (
    <button
      onClick={handleClick}
      disabled={acting}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-all ${cfg.classes} ${className}`}
    >
      {acting ? <Loader2 className="h-4 w-4 animate-spin" /> : cfg.icon}
      {cfg.label}
    </button>
  );
};

export default FollowButton;
