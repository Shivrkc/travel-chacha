import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Compass, Mail, User, Lock, ArrowRight, Loader2, Phone, AtSign } from "lucide-react";

const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

export const SignupPage: React.FC = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [gender, setGender] = useState("prefer-not-to-say");
  const [phone, setPhone] = useState("");
  const [travelStyle, setTravelStyle] = useState("Backpacker");
  const [budgetLevel, setBudgetLevel] = useState("Mid");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");

  const validateUsername = (val: string) => {
    const normalized = val.toLowerCase();
    if (!normalized) return "Username is required";
    if (!USERNAME_REGEX.test(normalized)) {
      return "3–20 chars: letters, numbers, underscores only";
    }
    return "";
  };

  const handleUsernameChange = (val: string) => {
    setUsername(val);
    setUsernameError(validateUsername(val));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !name || !password || !username) return;

    if (!email.toLowerCase().endsWith("@gmail.com")) {
      setError("Only Gmail addresses are accepted (e.g. you@gmail.com).");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    const uErr = validateUsername(username);
    if (uErr) {
      setUsernameError(uErr);
      return;
    }

    setLoading(true);
    setError("");

    const result = await signup(email, password, name, username.toLowerCase(), travelStyle, budgetLevel, gender, phone);
    if (result.success && result.requiresVerification) {
      navigate("/verify-email", { state: { email: result.email } });
    } else if (result.success) {
      navigate("/dashboard");
    } else {
      setError(result.error || "Sign up failed. Please try again!");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/20 via-white to-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-amber-100 shadow-xl p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl"></div>

        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center space-x-2 justify-center mb-4">
            <div className="bg-gradient-to-tr from-amber-500 to-rose-500 p-2 rounded-xl text-white">
              <Compass className="h-5 w-5" />
            </div>
            <span className="font-display font-bold text-lg text-gray-900">Travel Chacha</span>
          </Link>
          <h2 className="font-display font-bold text-2xl text-gray-900">Join the Tribe!</h2>
          <p className="text-xs text-gray-500 mt-1">Get custom AI plans and meet travel buddies on-the-go.</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Full Name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="Arjun Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-xs transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Username</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                  <AtSign className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="arjun_travels"
                  value={username}
                  onChange={(e) => handleUsernameChange(e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 bg-gray-50 border focus:bg-white focus:outline-none rounded-xl text-xs transition-all ${usernameError ? "border-rose-400 focus:border-rose-400" : "border-gray-200 focus:border-amber-400"}`}
                />
              </div>
              {usernameError && <p className="mt-1 text-[10px] text-rose-500 font-medium">{usernameError}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                required
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (e.target.value && !e.target.value.toLowerCase().endsWith("@gmail.com")) {
                    setEmailError("Only Gmail addresses are accepted.");
                  } else {
                    setEmailError("");
                  }
                }}
                className={`w-full pl-10 pr-4 py-3 bg-gray-50 border focus:bg-white focus:outline-none rounded-xl text-xs transition-all ${emailError ? "border-rose-400 focus:border-rose-400" : "border-gray-200 focus:border-amber-400"}`}
              />
              {emailError && <p className="mt-1 text-[10px] text-rose-500 font-medium">{emailError}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-3 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-xs transition-all"
              >
                <option value="prefer-not-to-say">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Phone <span className="text-gray-400 normal-case font-medium">(optional)</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                  <Phone className="h-4 w-4" />
                </span>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-xs transition-all"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                <Lock className="h-4 w-4" />
              </span>
              <input
                type="password"
                required
                minLength={8}
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-xs transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Travel Style</label>
              <select
                value={travelStyle}
                onChange={(e) => setTravelStyle(e.target.value)}
                className="w-full px-3 py-3 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-xs transition-all"
              >
                <option value="Backpacker">Backpacker (Scout local secrets)</option>
                <option value="Leisure">Leisure (Relaxed beaches & hotels)</option>
                <option value="Adventure">Adventure (Trekking & snowsports)</option>
                <option value="Luxury">Luxury (Boutique experiences)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Budget Level</label>
              <select
                value={budgetLevel}
                onChange={(e) => setBudgetLevel(e.target.value)}
                className="w-full px-3 py-3 bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl text-xs transition-all"
              >
                <option value="Budget">Budget (Under ₹15,000)</option>
                <option value="Mid">Mid-Range (₹15,000 - ₹45,000)</option>
                <option value="Luxury">Premium (Above ₹45,000)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-500/10 flex items-center justify-center space-x-2"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Creating your account...</span>
              </>
            ) : (
              <>
                <span>Sign Up Free Ji</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-amber-600 font-bold hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};
export default SignupPage;
