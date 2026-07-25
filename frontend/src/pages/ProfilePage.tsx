import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  User,
  MapPin,
  Compass,
  Award,
  Heart,
  Settings,
  Shield,
  CheckCircle,
  Plus,
  X,
  Loader2,
  Sparkles,
  Phone
} from "lucide-react";

// Curated quick-add interest suggestions, tailored per gender. These are just
// convenient starting suggestions the user can tap to add - they can still
// type and add any custom interest of their own via the input box below.
const INTEREST_SUGGESTIONS: Record<string, string[]> = {
  male: ["Trekking", "Bike Trips", "Adventure Sports", "Camping", "Wildlife Safaris"],
  female: ["Spa & Wellness", "Photography", "Cafes & Brunch", "Cultural Tours", "Shopping Streets"],
  other: ["Photography", "Local Food Trails", "Music Festivals", "Nature Walks", "Art & Museums"],
  "prefer-not-to-say": ["Local Food", "Photography", "Nature Walks", "Nightlife", "Hidden Gems"],
};

export const ProfilePage: React.FC = () => {
  const { user, updatePreferences, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || "Arjun Sharma");
  const [bio, setBio] = useState(user?.bio || "Avid adventurer and local guide.");
  const [avatar, setAvatar] = useState(user?.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80");
  const [gender, setGender] = useState(user?.gender || "prefer-not-to-say");
  const [phone, setPhone] = useState(user?.phone || "");

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  // Interest tags management
  const [interestInput, setInterestInput] = useState("");

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    try {
      await updateProfile(name, bio, avatar, gender, phone);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveInterest = (interest: string) => {
    if (!user) return;
    const updated = user.preferences.interests.filter((i) => i !== interest);
    updatePreferences({ ...user.preferences, interests: updated });
  };

  const handleAddInterest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !interestInput.trim()) return;
    if (user.preferences.interests.includes(interestInput.trim())) return;

    const updated = [...user.preferences.interests, interestInput.trim()];
    updatePreferences({ ...user.preferences, interests: updated });
    setInterestInput("");
  };

  const handleAddSuggestedInterest = (interest: string) => {
    if (!user) return;
    if (user.preferences.interests.includes(interest)) return;
    const updated = [...user.preferences.interests, interest];
    updatePreferences({ ...user.preferences, interests: updated });
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-amber-100 shadow-xl p-8 text-center space-y-4 max-w-sm">
          <Compass className="h-10 w-10 text-gray-300 mx-auto animate-spin-slow" />
          <h3 className="font-display font-bold text-lg text-gray-900">Please Sign In Ji</h3>
          <p className="text-xs text-gray-500">Sign in to view your profile badges and history statistics.</p>
        </div>
      </div>
    );
  }

  const suggestions = INTEREST_SUGGESTIONS[gender] || INTEREST_SUGGESTIONS["prefer-not-to-say"];
  const unaddedSuggestions = suggestions.filter((s) => !user.preferences.interests.includes(s));

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4 sm:px-6 lg:px-8 font-sans text-left">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Banner Card */}
        <div className="bg-white rounded-3xl border border-amber-100 shadow-sm p-6 relative overflow-hidden flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-6">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl"></div>

          <img src={avatar} alt={name} className="h-24 w-24 rounded-full object-cover border-4 border-amber-400" />

          <div className="space-y-2 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h1 className="font-display font-extrabold text-2xl text-gray-900 tracking-tight">{user.name}</h1>
              <div className="flex gap-1.5 justify-center sm:justify-start">
                {user.badges.map((b, idx) => (
                  <span key={idx} className="text-[9px] bg-amber-50 text-amber-600 font-extrabold px-2 py-0.5 rounded-full">
                    🏅 {b}
                  </span>
                ))}
              </div>
            </div>
            <p className="text-xs text-gray-500 font-semibold">{user.email}</p>
            <p className="text-xs text-gray-600 leading-relaxed font-sans max-w-xl">{user.bio}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center bg-gray-50 p-4 rounded-2xl border border-gray-150 min-w-[150px]">
            <div>
              <p className="text-xl font-display font-extrabold text-gray-900">{user.visitedCount}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Places</p>
            </div>
            <div>
              <p className="text-xl font-display font-extrabold text-gray-900">{user.badges.length}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Badges</p>
            </div>
          </div>
        </div>

        {/* Profile settings tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Form edit column */}
          <div className="md:col-span-2 space-y-8">
            <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-5 shadow-sm">
              <h3 className="font-display font-bold text-sm text-gray-900">Edit Profile Profile</h3>

              {success && (
                <div className="p-3 bg-green-50 border border-green-150 text-green-600 rounded-xl text-xs font-semibold text-center flex items-center justify-center gap-1.5 animate-in fade-in duration-200">
                  <CheckCircle className="h-4 w-4" />
                  <span>Profile updated successfully beta Ji!</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Avatar URL</label>
                    <input
                      type="text"
                      required
                      value={avatar}
                      onChange={(e) => setAvatar(e.target.value)}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none"
                    >
                      <option value="prefer-not-to-say">Prefer not to say</option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Phone Number</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                        <Phone className="h-3.5 w-3.5" />
                      </span>
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full pl-8 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1.5">Bio Details</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none font-sans"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-amber-500/10 flex items-center justify-center space-x-1.5"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Profile</span>
                  )}
                </button>
              </form>
            </div>

            {/* Travel Preferences */}
            <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-4 shadow-sm">
              <h3 className="font-display font-bold text-sm text-gray-900">Travel Preferences</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1.5">Preferred Style</label>
                  <select
                    value={user.preferences.travelStyle}
                    onChange={(e) => updatePreferences({ ...user.preferences, travelStyle: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none"
                  >
                    <option value="Backpacker">Backpacker (budget & local shacks)</option>
                    <option value="Leisure">Leisure (relaxed stays & pools)</option>
                    <option value="Adventure">Adventure (snowboards & treks)</option>
                    <option value="Luxury">Luxury (boutiques & private taxis)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1.5">Preferred Budget</label>
                  <select
                    value={user.preferences.budgetLevel}
                    onChange={(e) => updatePreferences({ ...user.preferences, budgetLevel: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none"
                  >
                    <option value="Budget">Low (Budget hostel rooms)</option>
                    <option value="Mid">Medium (Mid-range boutique hotels)</option>
                    <option value="Luxury">Premium (All-inclusive premium resorts)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Interests and achievements sidebar */}
          <div className="space-y-8">
            {/* Interests widget */}
            <div className="bg-white rounded-3xl border border-amber-100 p-6 space-y-4 shadow-sm">
              <h3 className="font-display font-bold text-sm text-gray-900">Your Interests</h3>

              <div className="flex flex-wrap gap-1.5">
                {user.preferences.interests.map((interest) => (
                  <span
                    key={interest}
                    className="flex items-center space-x-1 px-2.5 py-1.5 bg-amber-500/5 text-amber-600 border border-amber-500/10 rounded-lg text-xs font-bold"
                  >
                    <span>{interest}</span>
                    <button onClick={() => handleRemoveInterest(interest)} className="p-0.5 hover:bg-amber-100 rounded">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>

              <form onSubmit={handleAddInterest} className="flex items-center space-x-2 pt-2">
                <input
                  type="text"
                  required
                  placeholder="e.g. Scuba diving"
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none"
                />
                <button type="submit" className="p-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
                  <Plus className="h-4 w-4" />
                </button>
              </form>

              {unaddedSuggestions.length > 0 && (
                <div className="pt-2 border-t border-gray-100 space-y-2">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Suggested for you</p>
                  <div className="flex flex-wrap gap-1.5">
                    {unaddedSuggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleAddSuggestedInterest(s)}
                        className="flex items-center space-x-1 px-2.5 py-1.5 bg-gray-50 hover:bg-amber-50 text-gray-600 hover:text-amber-600 border border-gray-150 hover:border-amber-200 rounded-lg text-[11px] font-semibold transition-all"
                      >
                        <Plus className="h-3 w-3" />
                        <span>{s}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Achievements and Badges */}
            <div className="bg-white rounded-3xl border border-gray-150 p-6 space-y-4 shadow-sm">
              <h3 className="font-display font-bold text-sm text-gray-900">Unlocked Badges</h3>

              <div className="space-y-3">
                <div className="flex items-center space-x-3 bg-gray-50 p-3 rounded-2xl border border-gray-100">
                  <div className="bg-amber-100 p-2 rounded-xl text-amber-500">
                    <Award className="h-5 w-5" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-gray-900">Explorer Badge</p>
                    <p className="text-[10px] text-gray-400">Awarded for creating your first AI plan.</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 bg-gray-50 p-3 rounded-2xl border border-gray-100">
                  <div className="bg-amber-100 p-2 rounded-xl text-amber-500">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-gray-900">Foodie Pro Badge</p>
                    <p className="text-[10px] text-gray-400">Awarded for logging culinary food guides.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProfilePage;