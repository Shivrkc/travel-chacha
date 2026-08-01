import React from "react";
import { Link } from "react-router-dom";
import { Compass, Mail, Phone, MapPin, Shield, HelpCircle } from "lucide-react";

export const Footer: React.FC = () => {
  return (
    <footer className="bg-gray-900 text-gray-400 py-12 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo & Pitch */}
          <div className="md:col-span-1 space-y-4">
            <Link to="/" className="flex items-center space-x-2">
              <div className="bg-gradient-to-tr from-amber-500 to-rose-500 p-2 rounded-xl text-white">
                <Compass className="h-5 w-5" />
              </div>
              <span className="font-display font-bold text-xl text-white">
                Travel Chacha
              </span>
            </Link>
            <p className="text-sm text-gray-500 leading-relaxed">
              Your intelligent AI travel companion and trusted destination-based traveler community. Plan, explore, and belong.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wider uppercase mb-4 font-display">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/explore" className="hover:text-white transition-colors">Destination Explorer</Link>
              </li>
              <li>
                <Link to="/planner" className="hover:text-white transition-colors">AI Trip Planner</Link>
              </li>
              <li>
                <Link to="/budget" className="hover:text-white transition-colors">Budget tracker</Link>
              </li>
              <li>
                <Link to="/community" className="hover:text-white transition-colors">Community Hub</Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wider uppercase mb-4 font-display">Get in touch</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center space-x-2">
                <Mail className="h-4 w-4 text-amber-500" />
                <span>support@travelchacha.ai</span>
              </li>
              <li className="flex items-center space-x-2">
                <Phone className="h-4 w-4 text-amber-500" />
                <span>+91 96530-38638</span>
              </li>
              <li className="flex items-center space-x-2">
                <MapPin className="h-4 w-4 text-amber-500" />
                <span>Kandivali(E) Mumbai , Maharashtra-400101 </span>
              </li>
            </ul>
          </div>

          {/* Guidelines */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wider uppercase mb-4 font-display">Legal</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center space-x-1.5">
                <Shield className="h-3.5 w-3.5 text-gray-500" />
                <Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
              </li>
              <li className="flex items-center space-x-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-gray-500" />
                <Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
              </li>
              <li className="text-xs text-gray-600 mt-2">
                © 2026 Travel Chacha. All rights reserved. Made for explorers.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
};
export default Footer;
