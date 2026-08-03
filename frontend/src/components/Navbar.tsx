import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useSmartNotifications } from "../hooks/useSmartNotifications";
import { apiFetch } from "../lib/api";
import { Compass, Map, Users, Wallet, LogIn, LogOut, User as UserIcon, Menu, X, Sparkles, Bell, MapPin, Plane, Shield } from "lucide-react";

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { notifications, setNotifications } = useSmartNotifications();
  const unreadCount = notifications.filter((n) => !n.read).length;

  async function handleFollowAccept(notifId: string, requestId: string) {
    try {
      await apiFetch(`/api/follow/${requestId}/accept`, { method: "PATCH" });
      setNotifications((ns) => ns.filter((n) => n.id !== notifId));
    } catch {
      // silently ignore; user can retry
    }
  }

  async function handleFollowReject(notifId: string, requestId: string) {
    try {
      await apiFetch(`/api/follow/${requestId}/reject`, { method: "PATCH" });
      setNotifications((ns) => ns.filter((n) => n.id !== notifId));
    } catch {
      // silently ignore; user can retry
    }
  }

  const navigation = [
    { name: "Explore", href: "/explore", icon: Compass },
    { name: "Trip Planner", href: "/planner", icon: Sparkles, badge: "AI" },
    { name: "Budget", href: "/budget", icon: Wallet },
    { name: "Community", href: "/community", icon: Users },
    { name: "Compare & Book", href: "/book", icon: Plane },
    { name: "Local Connect", href: "/local-connect", icon: MapPin },
    { name: "Find Travelers", href: "/search-users", icon: UserIcon },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50 glass-panel border-b border-gray-200/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="bg-gradient-to-tr from-amber-500 to-rose-500 p-2 rounded-xl text-white shadow-md shadow-rose-500/10">
                <Compass className="h-5 w-5 animate-spin-slow" />
              </div>
              <span className="font-display font-bold text-xl bg-gradient-to-r from-gray-900 via-amber-800 to-rose-700 bg-clip-text text-transparent">
                Travel Chacha
              </span>
            </Link>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-1">
            {user && (
              <Link
                to="/dashboard"
                className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  isActive("/dashboard")
                    ? "bg-amber-50 text-amber-600 font-semibold"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                Dashboard
              </Link>
            )}

            {user?.isAdmin && (
              <Link
                to="/admin"
                className={`flex items-center space-x-1 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  isActive("/admin")
                    ? "bg-purple-50 text-purple-700 font-semibold"
                    : "text-purple-600 hover:bg-purple-50 hover:text-purple-800"
                }`}
              >
                <Shield className="h-4 w-4" />
                <span>Admin Panel</span>
              </Link>
            )}

            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                    isActive(item.href)
                      ? "bg-amber-50 text-amber-600 font-semibold"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.name}</span>
                  {item.badge && (
                    <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-gradient-to-r from-amber-500 to-rose-500 text-white rounded-full">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Auth Button (Desktop) */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-3">
                {/* Notification Bell */}
                <div className="relative">
                  <button
                    onClick={() => setNotifOpen((v) => !v)}
                    className="p-2 text-gray-500 hover:text-gray-900 rounded-xl hover:bg-gray-50 transition-all relative"
                  >
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-rose-500 rounded-full"></span>
                    )}
                  </button>
                  {notifOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                      <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-gray-150 shadow-xl z-20 overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                          <p className="text-sm font-semibold text-gray-900">Notifications</p>
                          {unreadCount > 0 && (
                            <button
                              onClick={() => setNotifications((ns) => ns.map((n) => ({ ...n, read: true })))}
                              className="text-[11px] text-amber-600 hover:underline font-medium"
                            >
                              Mark all read
                            </button>
                          )}
                        </div>
                        <div className="max-h-80 overflow-y-auto">
                          {notifications.map((n) => {
                            const isFollowReq = n.id.startsWith("follow-req-") && !!n.requestId;
                            if (isFollowReq) {
                              return (
                                <div
                                  key={n.id}
                                  className="flex flex-col gap-2 px-4 py-3 border-b border-gray-50 last:border-0 bg-amber-50/40"
                                >
                                  <div className="flex items-center gap-2">
                                    <img
                                      src={
                                        n.requesterAvatar ||
                                        `https://ui-avatars.com/api/?name=${encodeURIComponent(n.requesterName || "User")}&background=f59e0b&color=fff`
                                      }
                                      alt={n.requesterName}
                                      className="h-8 w-8 rounded-full border border-amber-200 flex-shrink-0"
                                    />
                                    <p className="text-xs leading-relaxed text-gray-700 flex-1">{n.text}</p>
                                  </div>
                                  <div className="flex gap-2 pl-10">
                                    <button
                                      onClick={() => handleFollowAccept(n.id, n.requestId!)}
                                      className="flex-1 py-1 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition-colors"
                                    >
                                      Accept
                                    </button>
                                    <button
                                      onClick={() => handleFollowReject(n.id, n.requestId!)}
                                      className="flex-1 py-1 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                                    >
                                      Decline
                                    </button>
                                  </div>
                                </div>
                              );
                            }
                            return (
                              <button
                                key={n.id}
                                onClick={() =>
                                  setNotifications((ns) => ns.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
                                }
                                className="w-full text-left flex items-start gap-2 px-4 py-3 hover:bg-gray-50 border-b border-gray-50 last:border-0"
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full mt-1.5 flex-shrink-0 ${n.read ? "bg-gray-200" : "bg-amber-500"}`}
                                />
                                <p className={`text-xs leading-relaxed ${n.read ? "text-gray-400" : "text-gray-700"}`}>
                                  {n.text}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <Link
                  to="/profile"
                  className="flex items-center space-x-2 p-1.5 rounded-xl hover:bg-gray-50 transition-all border border-transparent hover:border-gray-100"
                >
                  <img
                    src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=f59e0b&color=fff`}
                    alt={user.name}
                    className="h-8 w-8 rounded-full border border-gray-200"
                  />
                  <div className="text-left hidden lg:block">
                    <p className="text-xs font-semibold text-gray-900">{user.name}</p>
                    <p className="text-[10px] text-gray-500">{user.username ? `@${user.username}` : user.preferences.travelStyle}</p>
                  </div>
                </Link>

                <button
                  onClick={logout}
                  className="flex items-center space-x-1 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-all"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden lg:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="flex items-center space-x-1 px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-all"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Log In</span>
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-2 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white text-sm font-medium rounded-xl shadow-md shadow-rose-500/10 transition-all"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Hamburger Mobile Menu */}
          <div className="flex md:hidden items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 text-gray-500 hover:text-gray-900 rounded-xl focus:outline-none"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {isOpen && (
        <div className="md:hidden bg-white/95 border-b border-gray-200 shadow-lg px-2 pt-2 pb-4 space-y-1">
          {user && (
            <Link
              to="/dashboard"
              onClick={() => setIsOpen(false)}
              className="block px-3 py-2 rounded-xl text-base font-medium text-gray-700 hover:bg-gray-50"
            >
              Dashboard
            </Link>
          )}
          {user?.isAdmin && (
            <Link
              to="/admin"
              onClick={() => setIsOpen(false)}
              className="flex items-center space-x-2 px-3 py-2 rounded-xl text-base font-medium text-purple-600 hover:bg-purple-50"
            >
              <Shield className="h-5 w-5" />
              <span>Admin Panel</span>
            </Link>
          )}
          {navigation.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              onClick={() => setIsOpen(false)}
              className="flex items-center space-x-2 px-3 py-2 rounded-xl text-base font-medium text-gray-700 hover:bg-gray-50"
            >
              <item.icon className="h-5 w-5 text-gray-500" />
              <span>{item.name}</span>
            </Link>
          ))}
          <hr className="border-gray-100 my-2" />
          {user ? (
            <div className="space-y-2 px-3">
              <Link
                to="/profile"
                onClick={() => setIsOpen(false)}
                className="flex items-center space-x-3"
              >
                <img
                  src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=f59e0b&color=fff`}
                  alt={user.name}
                  className="h-10 w-10 rounded-full"
                />
                <div>
                  <p className="text-sm font-semibold text-gray-900">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
              </Link>
              <button
                onClick={() => {
                  logout();
                  setIsOpen(false);
                }}
                className="w-full flex items-center justify-center space-x-2 py-2 border border-rose-200 text-rose-600 rounded-xl hover:bg-rose-50 transition-all text-sm font-medium"
              >
                <LogOut className="h-4 w-4" />
                <span>Log Out</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 px-3">
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-center py-2 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
              >
                Log In
              </Link>
              <Link
                to="/signup"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-center py-2 bg-gradient-to-r from-amber-500 to-rose-500 text-white rounded-xl text-sm font-medium shadow-md shadow-rose-500/10"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};
export default Navbar;
