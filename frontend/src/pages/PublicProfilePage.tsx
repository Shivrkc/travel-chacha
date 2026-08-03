import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch } from "../lib/api";
import { PublicProfile } from "../types";
import {
  AtSign,
  Calendar,
  MapPin,
  Users,
  MessageSquare,
  Award,
  ArrowLeft,
  Loader2,
  UserX,
  Lock,
} from "lucide-react";
import { FollowButton } from "../components/FollowButton";
import { FollowListModal } from "../components/FollowListModal";

const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80";

export const PublicProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followModal, setFollowModal] = useState<"followers" | "following" | null>(null);

  useEffect(() => {
    if (!username) return;
    setLoading(true);
    apiFetch(`/api/users/${encodeURIComponent(username.toLowerCase())}`)
      .then(async (res) => {
        if (res.status === 404) { setNotFound(true); return; }
        const data = await res.json();
        setProfile(data);
        setFollowersCount(data.followersCount ?? 0);
        setFollowingCount(data.followingCount ?? 0);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [username]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex flex-col items-center justify-center px-4">
        <UserX className="h-16 w-16 text-gray-300 mb-4" />
        <h1 className="text-2xl font-bold text-gray-800 mb-2">User not found</h1>
        <p className="text-gray-500 mb-6 text-sm">
          No user with the username <span className="font-mono font-bold">@{username}</span> exists.
        </p>
        <Link
          to="/community"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-bold transition-all"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Community
        </Link>
      </div>
    );
  }

  const memberSince = profile.memberSince
    ? new Date(profile.memberSince).toLocaleDateString("en-IN", { year: "numeric", month: "long" })
    : "—";

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <Link
          to="/community"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 mb-6 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        {/* Profile card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-5">
          <div className="h-28 bg-gradient-to-r from-amber-400 via-rose-400 to-pink-400" />
          <div className="px-6 pb-6">
            <div className="flex items-end justify-between -mt-14 mb-4">
              <div className="w-24 h-24 rounded-full border-4 border-white shadow-md overflow-hidden bg-gray-100">
                <img
                  src={profile.avatar || DEFAULT_AVATAR}
                  alt={profile.name}
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_AVATAR; }}
                />
              </div>
              <div className="flex flex-wrap gap-1 mt-12 items-center">
                {profile.badges.map((b) => (
                  <span
                    key={b}
                    className={
                      b === "Admin"
                        ? "px-2 py-0.5 text-[10px] font-bold rounded-full border"
                        : "px-2 py-0.5 bg-amber-50 text-amber-700 text-[10px] font-bold rounded-full border border-amber-100"
                    }
                    style={
                      b === "Admin"
                        ? { color: "#39FF14", backgroundColor: "#0a0a0a", borderColor: "#39FF14" }
                        : undefined
                    }
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-gray-900">{profile.name}</h1>
                  {profile.isPrivate && (
                    <span className="flex items-center gap-1 text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                      <Lock className="h-3 w-3" />
                      Private
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                  <AtSign className="h-3.5 w-3.5" />
                  {profile.username}
                </p>
              </div>
              <FollowButton
                targetUserId={profile.id}
                onStatusChange={(newStatus) => {
                  if (newStatus === "accepted") setFollowersCount((c) => c + 1);
                  else if (newStatus === "none") setFollowersCount((c) => Math.max(0, c - 1));
                }}
              />
            </div>

            {profile.bio && (
              <p className="text-sm text-gray-600 mt-3 leading-relaxed">{profile.bio}</p>
            )}

            {/* Followers / Following counts */}
            <div className="flex items-center gap-6 mt-4">
              <button
                onClick={() => setFollowModal("followers")}
                className="text-center hover:opacity-75 transition-opacity"
              >
                <span className="block text-lg font-bold text-gray-900">{followersCount}</span>
                <span className="text-xs text-gray-500">Followers</span>
              </button>
              <button
                onClick={() => setFollowModal("following")}
                className="text-center hover:opacity-75 transition-opacity"
              >
                <span className="block text-lg font-bold text-gray-900">{followingCount}</span>
                <span className="text-xs text-gray-500">Following</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-500" />
                Joined {memberSince}
              </span>
              {profile.city && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-amber-500" />
                  {profile.city}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-5">
          {[
            { icon: MapPin, label: "Trips Planned", value: profile.totalTrips },
            { icon: MessageSquare, label: "Posts", value: profile.communityPosts },
            { icon: Award, label: "Badges", value: profile.badges.length },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <Icon className="h-5 w-5 text-amber-500 mx-auto mb-1" />
              <div className="text-xl font-bold text-gray-900">{value}</div>
              <div className="text-[10px] text-gray-500 font-medium">{label}</div>
            </div>
          ))}
        </div>

        {/* Badges section */}
        {profile.badges.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900 mb-3">
              <Award className="h-4 w-4 text-amber-500" />
              Badges
            </h2>
            <div className="flex flex-wrap gap-2">
              {profile.badges.map((badge) => (
                <div
                  key={badge}
                  className={
                    badge === "Admin"
                      ? "flex items-center gap-2 px-4 py-2 border rounded-xl"
                      : "flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-50 to-rose-50 border border-amber-100 rounded-xl"
                  }
                  style={badge === "Admin" ? { backgroundColor: "#0a0a0a", borderColor: "#39FF14" } : undefined}
                >
                  <Award className={badge === "Admin" ? "h-4 w-4" : "h-4 w-4 text-amber-500"} style={badge === "Admin" ? { color: "#39FF14" } : undefined} />
                  <span
                    className={badge === "Admin" ? "text-sm font-bold" : "text-sm font-semibold text-gray-800"}
                    style={badge === "Admin" ? { color: "#39FF14" } : undefined}
                  >
                    {badge}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Follow list modals */}
      {followModal && (
        <FollowListModal
          userId={profile.id}
          mode={followModal}
          onClose={() => setFollowModal(null)}
        />
      )}
    </div>
  );
};
export default PublicProfilePage;
