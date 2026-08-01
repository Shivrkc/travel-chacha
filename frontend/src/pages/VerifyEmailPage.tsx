import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Compass, Mail, Loader2, RefreshCw } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const RESEND_COOLDOWN = 60;

export const VerifyEmailPage: React.FC = () => {
  const { verifyEmail, resendVerification } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const email = (location.state as { email?: string } | null)?.email || "";

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Start cooldown timer on mount
  useEffect(() => {
    if (!email) {
      navigate("/signup");
      return;
    }
    const interval = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [email, navigate]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otp];
    next[index] = value.slice(-1);
    setOtp(next);
    setError("");
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(""));
      inputRefs.current[5]?.focus();
    }
    e.preventDefault();
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length !== 6) {
      setError("Please enter the 6-digit code.");
      return;
    }
    setLoading(true);
    setError("");
    const result = await verifyEmail(email, code);
    if (result.success) {
      navigate("/dashboard");
    } else {
      setError(result.error || "Verification failed. Please try again.");
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    }
    setLoading(false);
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setResending(true);
    setError("");
    const result = await resendVerification(email);
    if (result.success) {
      setCooldown(RESEND_COOLDOWN);
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
      const interval = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) { clearInterval(interval); return 0; }
          return prev - 1;
        });
      }, 1000);
    } else {
      setError(result.error || "Failed to resend. Please try again.");
    }
    setResending(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/20 via-white to-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-amber-100 shadow-xl p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl"></div>

        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center space-x-2 justify-center mb-4">
            <div className="bg-gradient-to-tr from-amber-500 to-rose-500 p-2 rounded-xl text-white">
              <Compass className="h-5 w-5" />
            </div>
            <span className="font-display font-bold text-lg text-gray-900">Travel Chacha</span>
          </Link>

          <div className="flex justify-center mb-3">
            <div className="bg-amber-50 p-3 rounded-2xl">
              <Mail className="h-7 w-7 text-amber-500" />
            </div>
          </div>

          <h2 className="font-display font-bold text-2xl text-gray-900">Verify your email</h2>
          <p className="text-xs text-gray-500 mt-1">
            We sent a 6-digit code to{" "}
            <span className="font-semibold text-gray-700">{email}</span>
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-semibold text-center">
            {error}
          </div>
        )}

        {/* OTP inputs */}
        <div className="flex justify-center gap-2 mb-6" onPaste={handlePaste}>
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className="w-11 h-12 text-center text-lg font-bold bg-gray-50 border border-gray-200 focus:border-amber-400 focus:bg-white focus:outline-none rounded-xl transition-all"
            />
          ))}
        </div>

        <button
          onClick={handleVerify}
          disabled={loading || otp.join("").length !== 6}
          className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-500/10 flex items-center justify-center space-x-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Verifying...</span>
            </>
          ) : (
            <span>Verify Email</span>
          )}
        </button>

        <div className="mt-4 text-center">
          <button
            onClick={handleResend}
            disabled={cooldown > 0 || resending}
            className="inline-flex items-center gap-1.5 text-xs text-amber-600 font-bold hover:underline disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed transition-colors"
          >
            {resending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        </div>

        <p className="text-center text-xs text-gray-500 mt-4">
          Wrong email?{" "}
          <Link to="/signup" className="text-amber-600 font-bold hover:underline">
            Sign up again
          </Link>
        </p>
      </div>
    </div>
  );
};

export default VerifyEmailPage;
