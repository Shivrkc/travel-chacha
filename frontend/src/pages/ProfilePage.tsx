import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { apiFetch, getToken } from "../lib/api";
import {
  User,
  Wallet,
  Award,
  Settings,
  CheckCircle,
  Plus,
  X,
  Loader2,
  Camera,
  AtSign,
  Calendar,
  Phone,
  AlertCircle,
  Lock,
  Globe,
  Users,
} from "lucide-react";
import { FollowListModal } from "../components/FollowListModal";

const INTEREST_SUGGESTIONS: Record<string, string[]> = {
  male: ["Trekking", "Bike Trips", "Adventure Sports", "Camping", "Wildlife Safaris"],
  female: ["Spa & Wellness", "Photography", "Cafes & Brunch", "Cultural Tours", "Shopping Streets"],
  other: ["Photography", "Local Food Trails", "Music Festivals", "Nature Walks", "Art & Museums"],
  "prefer-not-to-say": ["Local Food", "Photography", "Nature Walks", "Nightlife", "Hidden Gems"],
};

const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80";

export const ProfilePage: React.FC = () => {
  const { user, updatePreferences, updateProfile, refreshUser } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [gender, setGender] = useState(user?.gender || "prefer-not-to-say");
  const [phone, setPhone] = useState(user?.phone || "");

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [profileError, setProfileError] = useState("");

  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followModal, setFollowModal] = useState<"followers" | "following" | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    apiFetch(`/api/users/${encodeURIComponent(user.username || user.id)}`)
      .then((r) => r.json())
      .then((d) => {
        setFollowersCount(d.followersCount ?? 0);
        setFollowingCount(d.followingCount ?? 0);
      })
      .catch(() => {});
  }, [user?.id, user?.username]);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [interestInput, setInterestInput] = useState("");

  const avatarSrc = user?.avatar || DEFAULT_AVATAR;

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setUploadError("Only JPG, JPEG, PNG, and WEBP images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image must be under 5MB.");
      return;
    }

    setUploadError("");
    setUploading(true);
    setUploadProgress(10);

    try {
      const formData = new FormData();
      formData.append("avatar", file);

      // Simulate progress since fetch doesn't expose upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress((p) => Math.min(p + 15, 85));
      }, 200);

      const token = getToken();
      const res = await fetch(
        `${(import.meta as any).env.VITE_API_URL || "http://localhost:4000"}/api/upload/avatar`,
        {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData,
        }
      );

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Upload failed");
      }

      const data = await res.json();
      await updateProfile({ avatar: data.url });
      await refreshUser();

      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 600);
    } catch (err: any) {
      setUploadError(err.message || "Upload failed. Please try again.");
      setUploading(false);
      setUploadProgress(0);
    }

    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setProfileError("");
    try {
      await updateProfile({ name, bio, gender, phone });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch {
      setProfileError("Failed to save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveInterest = (interest: string) => {
    if (!user) return;
    updatePreferences({ ...user.preferences, interests: user.preferences.interests.filter((i) => i !== interest) });
  };

  const handleAddInterest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !interestInput.trim()) return;
    if (user.preferences.interests.includes(interestInput.trim())) return;
    updatePreferences({ ...user.preferences, interests: [...user.preferences.interests, interestInput.trim()] });
    setInterestInput("");
  };

  const handleAddSuggestedInterest = (interest: string) => {
    if (!user || user.preferences.interests.includes(interest)) return;
    updatePreferences({ ...user.preferences, interests: [...user.preferences.interests, interest] });
  };

  const joinedDate = (user as any)?.createdAt
    ? new Date((user as any).createdAt).toLocaleDateString("en-IN", { year: "numeric", month: "long" })
    : null;

  const suggestions = INTEREST_SUGGESTIONS[user?.gender || "prefer-not-to-say"] || INTEREST_SUGGESTIONS["prefer-not-to-say"];

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-amber-400 via-rose-400 to-pink-400" />
          <div className="px-6 pb-6">
            <div className="flex items-end justify-between -mt-12 mb-4">
              {/* Avatar */}
              <div className="relative">
                <div className="w-24 h-24 rounded-full border-4 border-white shadow-md overflow-hidden bg-gray-100">
                  {uploading ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100">
                      <Loader2 className="h-6 w-6 animate-spin text-amber-500 mb-1" />
                      <span className="text-[9px] text-gray-500">{uploadProgress}%</span>
                    </div>
                  ) : (
                    <img
                      src={avatarSrc}
                      alt={user.name}
                      className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_AVATAR; }}
                    />
                  )}
                </div>
                <button
                  onClick={handleAvatarClick}
                  disabled={uploading}
                  className="absolute bottom-0 right-0 p-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-full shadow-md transition-all disabled:opacity-50"
                  title="Upload photo"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              <div className="flex flex-wrap gap-1 mt-4">
                {user.badges.map((b) => (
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

            <div>
              <h1 className="text-xl font-bold text-gray-900">{user.name}</h1>
              {user.username && (
                <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                  <AtSign className="h-3.5 w-3.5" />
                  {user.username}
                </p>
              )}
              {joinedDate && (
                <p className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                  <Calendar className="h-3 w-3" />
                  Member since {joinedDate}
                </p>
              )}
              {user.bio && <p className="text-sm text-gray-600 mt-2">{user.bio}</p>}

              {/* Followers / Following stats */}
              <div className="flex gap-4 mt-3">
                <button
                  onClick={() => setFollowModal("followers")}
                  className="flex flex-col items-center px-4 py-2 rounded-xl bg-gray-50 hover:bg-amber-50 border border-gray-100 hover:border-amber-200 transition-all"
                >
                  <span className="text-lg font-bold text-gray-900 leading-none">{followersCount}</span>
                  <span className="text-xs text-gray-500 mt-0.5">Followers</span>
                </button>
                <button
                  onClick={() => setFollowModal("following")}
                  className="flex flex-col items-center px-4 py-2 rounded-xl bg-gray-50 hover:bg-amber-50 border border-gray-100 hover:border-amber-200 transition-all"
                >
                  <span className="text-lg font-bold text-gray-900 leading-none">{followingCount}</span>
                  <span className="text-xs text-gray-500 mt-0.5">Following</span>
                </button>
              </div>
            </div>

            {uploadError && (
              <div className="mt-3 flex items-center gap-2 p-2 bg-rose-50 rounded-lg text-rose-600 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {uploadError}
              </div>
            )}
          </div>
        </div>

        {/* Edit profile form */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 mb-4">
            <Settings className="h-4 w-4 text-amber-500" />
            Edit Profile
          </h2>

          {profileError && (
            <div className="mb-4 flex items-center gap-2 p-3 bg-rose-50 rounded-xl text-rose-600 text-xs">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {profileError}
            </div>
          )}
          {success && (
            <div className="mb-4 flex items-center gap-2 p-3 bg-green-50 rounded-xl text-green-600 text-xs font-semibold">
              <CheckCircle className="h-4 w-4" />
              Profile updated successfully!
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-sm transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Email</label>
                <div className="relative">
                  <input
                    type="email"
                    value={user.email}
                    readOnly
                    className="w-full px-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-500 cursor-not-allowed"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 font-medium">locked</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Username</label>
                <div className="relative">
                  <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={user.username || "—"}
                    readOnly
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-500 cursor-not-allowed"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 font-medium">locked</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Phone <span className="text-gray-400 normal-case font-normal">(optional)</span>
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-sm transition-all"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Tell the community a bit about yourself..."
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-sm transition-all resize-none"
              />
              <p className="text-right text-[10px] text-gray-400 mt-0.5">{bio.length}/300</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-sm transition-all"
              >
                <option value="prefer-not-to-say">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 disabled:opacity-60 text-white rounded-xl text-sm font-bold transition-all shadow-sm flex items-center justify-center gap-2"
            >
              {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Travel preferences */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 mb-4">
            <Wallet className="h-4 w-4 text-amber-500" />
            Travel Preferences
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Travel Style</label>
              <select
                value={user.preferences.travelStyle}
                onChange={(e) => updatePreferences({ ...user.preferences, travelStyle: e.target.value })}
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-sm transition-all"
              >
                <option value="Backpacker">Backpacker</option>
                <option value="Leisure">Leisure</option>
                <option value="Adventure">Adventure</option>
                <option value="Luxury">Luxury</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Budget Level</label>
              <select
                value={user.preferences.budgetLevel}
                onChange={(e) => updatePreferences({ ...user.preferences, budgetLevel: e.target.value })}
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-sm transition-all"
              >
                <option value="Budget">Budget</option>
                <option value="Mid">Mid-Range</option>
                <option value="Luxury">Premium</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Interests</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {user.preferences.interests.map((interest) => (
                <span key={interest} className="inline-flex items-center gap-1 px-3 py-1 bg-amber-50 text-amber-700 text-xs font-medium rounded-full border border-amber-100">
                  {interest}
                  <button onClick={() => handleRemoveInterest(interest)} className="text-amber-400 hover:text-rose-500 ml-0.5">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {user.preferences.interests.length === 0 && (
                <span className="text-xs text-gray-400 italic">No interests added yet</span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3">
              {suggestions
                .filter((s) => !user.preferences.interests.includes(s))
                .map((s) => (
                  <button
                    key={s}
                    onClick={() => handleAddSuggestedInterest(s)}
                    className="px-2.5 py-1 bg-gray-100 hover:bg-amber-50 hover:text-amber-700 text-gray-600 text-xs rounded-full border border-gray-200 hover:border-amber-200 transition-all"
                  >
                    + {s}
                  </button>
                ))}
            </div>

            <form onSubmit={handleAddInterest} className="flex gap-2">
              <input
                type="text"
                value={interestInput}
                onChange={(e) => setInterestInput(e.target.value)}
                placeholder="Add custom interest..."
                className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-xs transition-all"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Badges */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 mb-4">
            <Award className="h-4 w-4 text-amber-500" />
            My Badges
          </h2>
          <div className="flex flex-wrap gap-2">
            {user.badges.map((badge) => (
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

        {/* Privacy Settings */}
        <PrivacySettings />
      </div>

      {/* Followers / Following Modal */}
      {followModal && user?.id && (
        <FollowListModal
          userId={user.id}
          mode={followModal}
          onClose={() => setFollowModal(null)}
        />
      )}
    </div>
  );
};
// ─── Privacy Settings ─────────────────────────────────────────────────────────

const PrivacySettings: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [isPrivate, setIsPrivate] = React.useState<boolean>((user as any)?.isPrivate ?? false);
  const [saving, setSaving] = React.useState(false);

  const toggle = async (val: boolean) => {
    setSaving(true);
    try {
      await updateProfile({ isPrivate: val } as any);
      setIsPrivate(val);
    } catch {
      // revert
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 mb-4">
        <Lock className="h-4 w-4 text-amber-500" />
        Account Privacy
      </h2>
      <p className="text-xs text-gray-500 mb-4">
        Control who can follow you. Private accounts require you to approve each follow request.
      </p>
      <div className="flex flex-col gap-3">
        {[
          { value: false, label: "Public", desc: "Anyone can follow you instantly.", Icon: Globe },
          { value: true, label: "Private", desc: "You approve each follow request.", Icon: Lock },
        ].map(({ value, label, desc, Icon }) => (
          <button
            key={label}
            disabled={saving}
            onClick={() => toggle(value)}
            className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all ${
              isPrivate === value
                ? "border-amber-400 bg-amber-50"
                : "border-gray-100 hover:border-gray-200"
            }`}
          >
            <div className={`w-9 h-9 rounded-full flex items-center justify-center ${isPrivate === value ? "bg-amber-400 text-white" : "bg-gray-100 text-gray-400"}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">{label}</p>
              <p className="text-xs text-gray-500">{desc}</p>
            </div>
            {isPrivate === value && (
              <CheckCircle className="h-5 w-5 text-amber-500 ml-auto flex-shrink-0" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ProfilePage;
 
