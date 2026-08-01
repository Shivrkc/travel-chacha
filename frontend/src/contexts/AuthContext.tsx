import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "../types";
import { apiFetch, setToken, clearToken } from "../lib/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; requiresVerification?: boolean; email?: string }>;
  signup: (
    email: string,
    password: string,
    name: string,
    username: string,
    travelStyle: string,
    budgetLevel: string,
    gender?: string,
    phone?: string
  ) => Promise<{ success: boolean; error?: string; requiresVerification?: boolean; email?: string }>;
  verifyEmail: (email: string, otp: string) => Promise<{ success: boolean; error?: string }>;
  resendVerification: (email: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  logout: () => void;
  updatePreferences: (preferences: User["preferences"]) => Promise<void>;
  updateProfile: (updates: Partial<Pick<User, "name" | "bio" | "avatar" | "gender" | "phone">>) => Promise<void>;
  refreshUser: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ success: boolean; message: string }>;
  resetPassword: (token: string, password: string) => Promise<{ success: boolean; message: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEFAULT_AVATAR = "";

function normalizeUser(raw: any): User {
  return {
    ...raw,
    avatar: raw.avatar ?? DEFAULT_AVATAR,
    bio: raw.bio ?? "",
    username: raw.username ?? undefined,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("chacha_user");
    if (storedUser) {
      try {
        setUser(normalizeUser(JSON.parse(storedUser)));
      } catch {
        localStorage.removeItem("chacha_user");
      }
    }
    setLoading(false);
  }, []);

  const persistUser = (raw: any, isAdmin: boolean) => {
    const u = normalizeUser({ ...raw, isAdmin: isAdmin === true });
    setUser(u);
    localStorage.setItem("chacha_user", JSON.stringify(u));
    return u;
  };

  const login = async (email: string, password: string): Promise<{ success: boolean; requiresVerification?: boolean; email?: string }> => {
    try {
      const response = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (response.ok) {
        setToken(data.token);
        persistUser(data.user, data.isAdmin);
        return { success: true };
      }
      if (response.status === 403 && data.requiresVerification) {
        return { success: false, requiresVerification: true, email: data.email };
      }
    } catch (err) {
      console.error("Login failed", err);
    }
    return { success: false };
  };

  const signup = async (
    email: string,
    password: string,
    name: string,
    username: string,
    travelStyle: string,
    budgetLevel: string,
    gender?: string,
    phone?: string
  ): Promise<{ success: boolean; error?: string; requiresVerification?: boolean; email?: string }> => {
    try {
      const response = await apiFetch("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email, password, name, username, travelStyle, budgetLevel, gender, phone }),
      });
      const data = await response.json();
      if (response.ok && data.requiresVerification) {
        return { success: true, requiresVerification: true, email: data.email };
      }
      if (response.ok) {
        setToken(data.token);
        persistUser(data.user, data.isAdmin);
        return { success: true };
      }
      return { success: false, error: data.error || "Sign up failed. Please try again." };
    } catch (err) {
      console.error("Signup failed", err);
      return { success: false, error: "Something went wrong. Please try again." };
    }
  };

  const verifyEmail = async (email: string, otp: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await apiFetch("/api/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ email, otp }),
      });
      const data = await response.json();
      if (response.ok) {
        setToken(data.token);
        persistUser(data.user, data.isAdmin);
        return { success: true };
      }
      return { success: false, error: data.error || "Verification failed. Please try again." };
    } catch (err) {
      console.error("Email verification failed", err);
      return { success: false, error: "Something went wrong. Please try again." };
    }
  };

  const resendVerification = async (email: string): Promise<{ success: boolean; error?: string; message?: string }> => {
    try {
      const response = await apiFetch("/api/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (response.ok) return { success: true, message: data.message };
      return { success: false, error: data.error || "Failed to resend. Please try again." };
    } catch (err) {
      console.error("Resend verification failed", err);
      return { success: false, error: "Something went wrong. Please try again." };
    }
  };

  const logout = () => {
    setUser(null);
    clearToken();
    localStorage.removeItem("chacha_user");
  };

  const refreshUser = async () => {
    try {
      const response = await apiFetch("/api/auth/profile");
      if (response.ok) {
        const data = await response.json();
        persistUser(data, data.isAdmin);
      }
    } catch (err) {
      console.error("Failed to refresh user", err);
    }
  };

  const updatePreferences = async (preferences: User["preferences"]) => {
    if (!user) return;
    const updated = normalizeUser({ ...user, preferences });
    setUser(updated);
    localStorage.setItem("chacha_user", JSON.stringify(updated));
    await apiFetch("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify({ preferences }),
    });
  };

  const updateProfile = async (updates: Partial<Pick<User, "name" | "bio" | "avatar" | "gender" | "phone">>) => {
    if (!user) return;
    const updated = normalizeUser({ ...user, ...updates });
    setUser(updated);
    localStorage.setItem("chacha_user", JSON.stringify(updated));
    await apiFetch("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify(updates),
    });
  };

  const forgotPassword = async (email: string): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (response.ok) return { success: true, message: data.message };
      return { success: false, message: data.error || "Something went wrong. Please try again." };
    } catch {
      return { success: false, message: "Something went wrong. Please try again." };
    }
  };

  const resetPassword = async (token: string, password: string): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await apiFetch(`/api/auth/reset-password/${token}`, {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (response.ok) return { success: true, message: data.message };
      return { success: false, message: data.error || "This reset link is invalid or has expired." };
    } catch {
      return { success: false, message: "Something went wrong. Please try again." };
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, signup, verifyEmail, resendVerification, logout, updatePreferences, updateProfile, refreshUser, forgotPassword, resetPassword }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
