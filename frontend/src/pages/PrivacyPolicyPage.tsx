import React from "react";
import { ShieldCheck } from "lucide-react";

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50/50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <ShieldCheck className="h-10 w-10 text-amber-500 mx-auto" />
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-gray-900">Privacy Policy</h1>
          <p className="text-xs text-gray-400 font-mono">Last updated: 25 July 2026</p>
        </div>

        <div className="bg-white rounded-3xl border border-gray-150 shadow-sm p-6 sm:p-8 space-y-6 text-sm text-gray-700 leading-relaxed">
          <p>
            Travel Chacha ("we", "us", "our") respects your privacy. This policy explains what
            information we collect, why we collect it, and how you can control it.
          </p>

          <section className="space-y-2">
            <h2 className="font-display font-bold text-base text-gray-900">1. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li><span className="font-semibold">Account data:</span> name, email, phone (optional), gender, and any profile photo you upload.</li>
              <li><span className="font-semibold">Trip data:</span> destinations, dates, budgets, itineraries, expenses, and packing checklists you create.</li>
              <li><span className="font-semibold">Location data:</span> with your browser's permission, we read your approximate location to (a) show live weather for your area and (b) let you manually "check in" to a destination board so fellow travelers can see you. We never track location without an explicit browser permission prompt.</li>
              <li><span className="font-semibold">Community content:</span> posts, comments, likes, and direct messages you send to other users.</li>
              <li><span className="font-semibold">Technical data:</span> IP address, browser type, and basic usage logs for security and debugging.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-bold text-base text-gray-900">2. How We Use Your Information</h2>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>To generate personalized AI trip itineraries and budget suggestions.</li>
              <li>To show live weather relevant to your trip or current location.</li>
              <li>To connect you with other travelers heading to the same destination (only if you choose to check in).</li>
              <li>To operate the Community board, direct messages, and account features.</li>
              <li>To detect abuse, secure accounts, and improve the product.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-bold text-base text-gray-900">3. Location & Presence Sharing</h2>
            <p className="text-xs sm:text-sm">
              Your live location is never shown to other users automatically. Other travelers only
              see that you're "here now" on a destination board if you explicitly tap
              "I'm traveling here now." You can check out at any time, and check-ins expire
              automatically after 72 hours of inactivity.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-bold text-base text-gray-900">4. Sharing With Third Parties</h2>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>We do not sell your personal data.</li>
              <li>We use third-party services (e.g. AI providers for itinerary generation, weather data providers, payment processors for bookings) only to the extent needed to provide those features, and only with the minimum data required.</li>
              <li>If you book a hotel/tour through an external partner site linked from Travel Chacha, that site's own privacy policy governs the payment and booking information you give them directly.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-bold text-base text-gray-900">5. Data Retention & Deletion</h2>
            <p className="text-xs sm:text-sm">
              You can edit or delete your trips, posts, and comments at any time from within the app.
              To request full account deletion, contact us at{" "}
              <span className="font-semibold">support@travelchacha.example</span>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-bold text-base text-gray-900">6. Your Rights</h2>
            <p className="text-xs sm:text-sm">
              You may access, correct, or delete your personal data, and withdraw location permission
              at any time via your browser settings. Depending on your country, you may have additional
              rights under laws like GDPR or India's DPDP Act.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-bold text-base text-gray-900">7. Changes to This Policy</h2>
            <p className="text-xs sm:text-sm">
              We may update this policy occasionally. Material changes will be reflected with a new
              "Last updated" date above.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-bold text-base text-gray-900">8. Contact Us</h2>
            <p className="text-xs sm:text-sm">
              Questions about this policy? Reach us at{" "}
              <span className="font-semibold">support@travelchacha.example</span>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;