import React, { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useSmartNotifications } from "../hooks/useSmartNotifications";
import { apiFetch } from "../lib/api";
import {
  Compass,
  Users,
  Wallet,
  LogIn,
  LogOut,
  User as UserIcon,
  Menu,
  X,
  Sparkles,
  Bell,
  MapPin,
  Plane,
  Shield,
} from "lucide-react";

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const { notifications, setNotifications } = useSmartNotifications();
  const unreadCount = notifications.filter((n) => !n.read).length;

  // Ref for admin dropdown to handle outside clicks
  const adminMenuRef = useRef<HTMLDivElement>(null);

  // Close admin menu when clicking outside (without affecting notification panel)
  useEffect(() => {
    if (!user?.isAdmin || !isOpen) return;

    function handleOutsideClick(e: MouseEvent) {
      if (
        adminMenuRef.current &&
        !adminMenuRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [user?.isAdmin, isOpen]);

  async function handleFollowAccept(notifId: string, requestId: string) {
    try {
      await apiFetch(`/api/follow/${requestId}/accept`, {
        method: "PATCH",
      });
      setNotifications((ns) => ns.filter((n) => n.id !== notifId));
    } catch {
      // Keep the notification visible so the user can retry.
    }
  }

  async function handleFollowReject(notifId: string, requestId: string) {
    try {
      await apiFetch(`/api/follow/${requestId}/reject`, {
        method: "PATCH",
      });
      setNotifications((ns) => ns.filter((n) => n.id !== notifId));
    } catch {
      // Keep the notification visible so the user can retry.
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

  const closeMobileMenu = () => {
    setIsOpen(false);
  };

  const NotificationPanel = () => (
    <>
      <div
        className="fixed inset-0 z-[60]"
        onClick={() => setNotifOpen(false)}
        aria-hidden="true"
      />

      <div
        className="
          absolute right-0 top-full mt-2 z-[70]
          w-[min(22rem,calc(100vw-1rem))]
          bg-white rounded-2xl border border-gray-200
          shadow-2xl overflow-hidden
        "
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <p className="text-sm font-semibold text-gray-900">
            Notifications
          </p>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setNotifications((ns) =>
                  ns.map((n) => ({ ...n, read: true }))
                )
              }
              className="text-[11px] text-amber-600 hover:underline font-medium"
            >
              Mark all read
            </button>
          )}
        </div>

        <div className="max-h-[70vh] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <Bell className="h-7 w-7 mx-auto text-gray-300" />
              <p className="mt-2 text-xs text-gray-400">
                No notifications
              </p>
            </div>
          ) : (
            notifications.map((n) => {
              const isFollowReq =
                n.id.startsWith("follow-req-") && !!n.requestId;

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
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(
                            n.requesterName || "User"
                          )}&background=f59e0b&color=fff`
                        }
                        alt={n.requesterName || "User"}
                        className="h-8 w-8 rounded-full border border-amber-200 flex-shrink-0"
                      />

                      <p className="text-xs leading-relaxed text-gray-700 flex-1">
                        {n.text}
                      </p>
                    </div>

                    <div className="flex gap-2 pl-10">
                      <button
                        type="button"
                        onClick={() =>
                          handleFollowAccept(n.id, n.requestId!)
                        }
                        className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition-colors"
                      >
                        Accept
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleFollowReject(n.id, n.requestId!)
                        }
                        className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <button
                  type="button"
                  key={n.id}
                  onClick={() =>
                    setNotifications((ns) =>
                      ns.map((x) =>
                        x.id === n.id ? { ...x, read: true } : x
                      )
                    )
                  }
                  className="w-full text-left flex items-start gap-2 px-4 py-3 hover:bg-gray-50 border-b border-gray-50 last:border-0"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full mt-1.5 flex-shrink-0 ${
                      n.read ? "bg-gray-200" : "bg-amber-500"
                    }`}
                  />

                  <p
                    className={`text-xs leading-relaxed ${
                      n.read ? "text-gray-400" : "text-gray-700"
                    }`}
                  >
                    {n.text}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>
    </>
  );

  // ─── Admin dropdown menu (desktop + mobile for admin users) ───────────────
  const AdminDropdown = () => (
    <div
      className="
        absolute right-0 top-full mt-2 z-[80]
        w-56
        bg-white rounded-2xl border border-gray-200
        shadow-2xl overflow-hidden
        py-1
      "
    >
      <Link
        to="/dashboard"
        onClick={closeMobileMenu}
        className={`flex items-center px-4 py-2.5 text-sm font-medium transition-all ${
          isActive("/dashboard")
            ? "bg-amber-50 text-amber-600 font-semibold"
            : "text-gray-700 hover:bg-gray-50"
        }`}
      >
        Dashboard
      </Link>

      {user?.isAdmin && (
        <Link
          to="/admin"
          onClick={closeMobileMenu}
          className={`flex items-center space-x-2 px-4 py-2.5 text-sm font-medium transition-all ${
            isActive("/admin")
              ? "bg-purple-50 text-purple-700 font-semibold"
              : "text-purple-600 hover:bg-purple-50"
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
            onClick={closeMobileMenu}
            className={`flex items-center space-x-2 px-4 py-2.5 text-sm font-medium transition-all ${
              isActive(item.href)
                ? "bg-amber-50 text-amber-600 font-semibold"
                : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            <Icon className="h-4 w-4 text-gray-500" />
            <span>{item.name}</span>
            {item.badge && (
              <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold bg-gradient-to-r from-amber-500 to-rose-500 text-white rounded-full">
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}

      <hr className="border-gray-100 my-1" />

      <Link
        to="/profile"
        onClick={closeMobileMenu}
        className="flex items-center space-x-2 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-all"
      >
        <UserIcon className="h-4 w-4 text-gray-500" />
        <span>Profile</span>
      </Link>

      <button
        type="button"
        onClick={() => {
          logout();
          closeMobileMenu();
        }}
        className="w-full flex items-center space-x-2 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 transition-all"
      >
        <LogOut className="h-4 w-4" />
        <span>Logout</span>
      </button>
    </div>
  );

  return (
    <nav className="sticky top-0 z-50 glass-panel border-b border-gray-200/50">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between min-h-16 gap-2">
          {/* Logo */}
          <div className="flex items-center flex-shrink-0">
            <Link
              to="/"
              onClick={closeMobileMenu}
              className="flex items-center space-x-2"
            >
              <div className="bg-gradient-to-tr from-amber-500 to-rose-500 p-2 rounded-xl text-white shadow-md shadow-rose-500/10">
                <Compass className="h-5 w-5 animate-spin-slow" />
              </div>

              <span className="font-display font-bold text-lg sm:text-xl bg-gradient-to-r from-gray-900 via-amber-800 to-rose-700 bg-clip-text text-transparent whitespace-nowrap">
                Travel Chacha
              </span>
            </Link>
          </div>

          {/* Desktop Navigation — normal users only */}
          {!user?.isAdmin && (
            <div className="hidden xl:flex items-center gap-0.5 flex-1 justify-center min-w-0">
              {user && (
                <Link
                  to="/dashboard"
                  className={`px-2.5 py-2 rounded-xl text-xs 2xl:text-sm font-medium transition-all whitespace-nowrap ${
                    isActive("/dashboard")
                      ? "bg-amber-50 text-amber-600 font-semibold"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  Dashboard
                </Link>
              )}

              {navigation.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center space-x-1 px-2.5 py-2 rounded-xl text-xs 2xl:text-sm font-medium transition-all whitespace-nowrap ${
                      isActive(item.href)
                        ? "bg-amber-50 text-amber-600 font-semibold"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 2xl:h-4 2xl:w-4 flex-shrink-0" />

                    <span>{item.name}</span>

                    {item.badge && (
                      <span className="ml-0.5 px-1.5 py-0.5 text-[9px] 2xl:text-[10px] font-bold bg-gradient-to-r from-amber-500 to-rose-500 text-white rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {user && (
              <>
                {/* Notification button — visible on desktop AND mobile */}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Notifications"
                    aria-expanded={notifOpen}
                    onClick={() => setNotifOpen((v) => !v)}
                    className="p-2 text-gray-500 hover:text-gray-900 rounded-xl hover:bg-gray-50 transition-all relative"
                  >
                    <Bell className="h-5 w-5" />

                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 h-2.5 w-2.5 bg-rose-500 rounded-full border-2 border-white" />
                    )}
                  </button>

                  {notifOpen && <NotificationPanel />}
                </div>

                {/* Admin hamburger — always visible for admin users (desktop + mobile) */}
                {user?.isAdmin ? (
                  <div className="relative" ref={adminMenuRef}>
                    <button
                      type="button"
                      aria-label={isOpen ? "Close menu" : "Open menu"}
                      aria-expanded={isOpen}
                      onClick={() => setIsOpen((v) => !v)}
                      className="p-2 text-gray-500 hover:text-gray-900 rounded-xl focus:outline-none hover:bg-gray-50 transition-all"
                    >
                      {isOpen ? (
                        <X className="h-6 w-6" />
                      ) : (
                        <Menu className="h-6 w-6" />
                      )}
                    </button>

                    {isOpen && <AdminDropdown />}
                  </div>
                ) : (
                  <>
                    {/* Normal user: Desktop profile + logout */}
                    <div className="hidden xl:flex items-center gap-1.5">
                      <Link
                        to="/profile"
                        className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-gray-50 transition-all border border-transparent hover:border-gray-100"
                      >
                        <img
                          src={
                            user.avatar ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(
                              user.name
                            )}&background=f59e0b&color=fff`
                          }
                          alt={user.name}
                          className="h-8 w-8 rounded-full border border-gray-200 flex-shrink-0"
                        />

                        <div className="text-left hidden 2xl:block max-w-[110px]">
                          <p className="text-xs font-semibold text-gray-900 truncate">
                            {user.name}
                          </p>
                          <p className="text-[10px] text-gray-500 truncate">
                            {user.username
                              ? `@${user.username}`
                              : user.preferences.travelStyle}
                          </p>
                        </div>
                      </Link>

                      <button
                        type="button"
                        onClick={logout}
                        className="flex items-center space-x-1 px-2.5 py-2 rounded-xl text-xs 2xl:text-sm font-medium text-rose-600 hover:bg-rose-50 transition-all whitespace-nowrap"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Logout</span>
                      </button>
                    </div>

                    {/* Normal user: Mobile / tablet menu button */}
                    <div className="xl:hidden flex items-center">
                      <button
                        type="button"
                        aria-label={isOpen ? "Close menu" : "Open menu"}
                        aria-expanded={isOpen}
                        onClick={() => setIsOpen((v) => !v)}
                        className="p-2 text-gray-500 hover:text-gray-900 rounded-xl focus:outline-none hover:bg-gray-50 transition-all"
                      >
                        {isOpen ? (
                          <X className="h-6 w-6" />
                        ) : (
                          <Menu className="h-6 w-6" />
                        )}
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {/* Unauthenticated: show login/signup on mobile via hamburger */}
            {!user && (
              <div className="xl:hidden flex items-center">
                <button
                  type="button"
                  aria-label={isOpen ? "Close menu" : "Open menu"}
                  aria-expanded={isOpen}
                  onClick={() => setIsOpen((v) => !v)}
                  className="p-2 text-gray-500 hover:text-gray-900 rounded-xl focus:outline-none hover:bg-gray-50 transition-all"
                >
                  {isOpen ? (
                    <X className="h-6 w-6" />
                  ) : (
                    <Menu className="h-6 w-6" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Navigation — normal users only (admin uses dropdown above) */}
      {isOpen && !user?.isAdmin && (
        <div className="xl:hidden bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-lg px-3 sm:px-5 pt-2 pb-4">
          <div className="max-w-3xl mx-auto space-y-1">
            {user && (
              <Link
                to="/dashboard"
                onClick={closeMobileMenu}
                className={`flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive("/dashboard")
                    ? "bg-amber-50 text-amber-600 font-semibold"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                Dashboard
              </Link>
            )}

            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={closeMobileMenu}
                  className={`flex items-center space-x-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive(item.href)
                      ? "bg-amber-50 text-amber-600 font-semibold"
                      : "text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <Icon className="h-5 w-5 text-gray-500" />
                  <span>{item.name}</span>

                  {item.badge && (
                    <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold bg-gradient-to-r from-amber-500 to-rose-500 text-white rounded-full">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            <hr className="border-gray-100 my-2" />

            {user ? (
              <div className="space-y-2 px-1">
                <Link
                  to="/profile"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-all"
                >
                  <img
                    src={
                      user.avatar ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        user.name
                      )}&background=f59e0b&color=fff`
                    }
                    alt={user.name}
                    className="h-10 w-10 rounded-full border border-gray-200"
                  />

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {user.email}
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    closeMobileMenu();
                  }}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 border border-rose-200 text-rose-600 rounded-xl hover:bg-rose-50 transition-all text-sm font-medium"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 px-1">
                <Link
                  to="/login"
                  onClick={closeMobileMenu}
                  className="flex items-center justify-center py-2.5 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
                >
                  <LogIn className="h-4 w-4 mr-1.5" />
                  Log In
                </Link>

                <Link
                  to="/signup"
                  onClick={closeMobileMenu}
                  className="flex items-center justify-center py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 text-white rounded-xl text-sm font-medium shadow-md shadow-rose-500/10"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
