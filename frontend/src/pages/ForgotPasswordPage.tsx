import React, { useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, Mail, Loader2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

export const ForgotPasswordPage: React.FC = () => {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const result = await forgotPassword(email);
    setMessage(result.message);
    setSubmitted(true);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-rose-50 flex items-center justify-center px-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-amber-100 p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-amber-500 to-rose-500 p-2.5 rounded-xl text-white">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="font-display font-bold text-xl text-gray-900">Reset your password</h1>
        </div>

        {submitted ? (
          <div className="space-y-4">
            <p className="text-sm text-gray-600 leading-relaxed">{message}</p>
            <p className="text-xs text-gray-400">
              Didn't get an email? Check your spam folder, or make sure you entered the address you signed up with.
            </p>
            <Link to="/login" className="inline-block text-sm font-medium text-amber-600 hover:underline">
              &larr; Back to login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-gray-500">
              Enter the email on your account and we'll send you a link to reset your password.
            </p>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-amber-400 focus:bg-white transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 disabled:from-gray-300 text-white font-bold rounded-xl text-sm shadow-md shadow-rose-500/10 transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending link...</span>
                </>
              ) : (
                <span>Send Reset Link</span>
              )}
            </button>
            <Link to="/login" className="block text-center text-xs text-gray-500 hover:underline">
              Back to login
            </Link>
          </form>
        )}
      </div>
    </div>
  );
};
export default ForgotPasswordPage;