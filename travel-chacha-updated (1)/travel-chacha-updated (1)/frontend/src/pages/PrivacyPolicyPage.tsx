import React from "react";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50/50 py-16 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-amber-500 to-rose-500 p-2.5 rounded-xl text-white">
            <Shield className="h-5 w-5" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-gray-900">Privacy Policy</h1>
        </div>

        <div className="bg-white rounded-3xl border border-gray-150 p-8 space-y-4 text-sm text-gray-600 leading-relaxed shadow-sm">
          <p>
            Travel Chacha collects the information you provide directly - your name, email, travel preferences,
            trips you plan, and any budget or expense entries you add - in order to run the AI trip planning,
            budget tracking, and community features of the app.
          </p>
          <p>
            If you allow location access in your browser, we use your coordinates only to show you live local
            weather and nearby suggestions. Your location is never stored on our servers or shared with other
            users - it stays in your browser session.
          </p>
          <p>
            We do not sell your personal data to third parties. Trip and chat content you send to the AI
            assistant is processed by our AI provider (Google Gemini) solely to generate a response to you.
          </p>
          <p>
            You can request deletion of your account and associated data at any time by contacting us at{" "}
            <a href="mailto:support@travelchacha.ai" className="text-amber-600 hover:underline">
              support@travelchacha.ai
            </a>
            .
          </p>
          <p className="text-xs text-gray-400 pt-4 border-t border-gray-100">
            This is a simplified summary for a demo project, not formal legal counsel. Replace this page with
            reviewed legal copy before handling real user data at scale.
          </p>
        </div>

        <Link to="/" className="inline-block text-sm font-medium text-amber-600 hover:underline">
          &larr; Back to home
        </Link>
      </div>
    </div>
  );
};
export default PrivacyPolicyPage;
