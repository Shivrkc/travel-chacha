import React from "react";
import { Link } from "react-router-dom";
import { HelpCircle } from "lucide-react";

export const TermsOfServicePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50/50 py-16 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-amber-500 to-rose-500 p-2.5 rounded-xl text-white">
            <HelpCircle className="h-5 w-5" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-gray-900">Terms of Service</h1>
        </div>

        <div className="bg-white rounded-3xl border border-gray-150 p-8 space-y-4 text-sm text-gray-600 leading-relaxed shadow-sm">
          <p>
            By creating an account and using Travel Chacha, you agree to use the app for personal trip planning
            and community purposes only, and not to post content that is abusive, illegal, or infringes on
            others' rights.
          </p>
          <p>
            Itineraries, budget estimates, and destination suggestions are generated with AI assistance and
            are meant as a starting point for your planning - always verify prices, permits, safety advisories,
            and bookings independently before you travel.
          </p>
          <p>
            Community posts and travel buddy profiles are user-submitted. Travel Chacha does not verify the
            identity of other travelers - always meet in public places and use your own judgment when
            connecting with people you meet through the app.
          </p>
          <p>
            We may update these terms as the app evolves. Continued use of the app after changes means you
            accept the updated terms.
          </p>
          <p className="text-xs text-gray-400 pt-4 border-t border-gray-100">
            This is a simplified summary for a demo project, not formal legal counsel. Replace this page with
            reviewed legal copy before launching to real users.
          </p>
        </div>

        <Link to="/" className="inline-block text-sm font-medium text-amber-600 hover:underline">
          &larr; Back to home
        </Link>
      </div>
    </div>
  );
};
export default TermsOfServicePage;
