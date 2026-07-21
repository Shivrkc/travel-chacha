import React, { useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, Mail } from "lucide-react";

// Note: there's no email-sending backend wired up yet, so this doesn't send a
// real reset email. It collects the address and gives the user a clear,
// honest next step (contact support) instead of silently doing nothing like
// the old dead "#" link did. When a real password-reset flow is built
// (a backend route + an email provider), swap the button's action to call it.
export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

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
            <p className="text-sm text-gray-600 leading-relaxed">
              Thanks! Automatic password-reset emails aren't set up yet for Travel Chacha, so beta accounts are
              reset manually. Send an email to{" "}
              <a
                href={`mailto:support@travelchacha.ai?subject=Password reset request&body=Please reset the password for: ${email}`}
                className="text-amber-600 hover:underline font-medium"
              >
                support@travelchacha.ai
              </a>{" "}
              from the address on your account and we'll help you regain access.
            </p>
            <Link to="/login" className="inline-block text-sm font-medium text-amber-600 hover:underline">
              &larr; Back to login
            </Link>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
            className="space-y-4"
          >
            <p className="text-sm text-gray-500">
              Enter the email on your account and we'll tell you how to regain access.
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
              className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white font-bold rounded-xl text-sm shadow-md shadow-rose-500/10 transition-all"
            >
              Continue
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
