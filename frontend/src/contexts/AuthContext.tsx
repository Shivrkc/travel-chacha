import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "../types";
import { apiFetch, setToken, clearToken } from "../lib/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (
    email: string,
    password: string,
    name: string,
    travelStyle: string,
    budgetLevel: string,
    gender?: string,
    phone?: string
  ) => Promise<boolean>;
  logout: () => void;
  updatePreferences: (preferences: User["preferences"]) => Promise<void>;
  updateProfile: (name: string, bio: string, avatar: string, gender?: string, phone?: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<{ success: boolean; message: string }>;
  resetPassword: (token: string, password: string) => Promise<{ success: boolean; message: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("chacha_user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      if (response.ok) {
        const data = await response.json();
        setToken(data.token);
        const userWithAdmin = { ...data.user, isAdmin: data.isAdmin === true };
        setUser(userWithAdmin);
        localStorage.setItem("chacha_user", JSON.stringify(userWithAdmin));
        return true;
      }
    } catch (err) {
      console.error("Login failed", err);
    }
    return false;
  };

  const signup = async (
    email: string,
    password: string,
    name: string,
    travelStyle: string,
    budgetLevel: string,
    gender?: string,
    phone?: string
  ): Promise<boolean> => {
    try {
      const response = await apiFetch("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email, password, name, travelStyle, budgetLevel, gender, phone })
      });
      if (response.ok) {
        const data = await response.json();
        setToken(data.token);
        const userWithAdmin = { ...data.user, isAdmin: data.isAdmin === true };
        setUser(userWithAdmin);
        localStorage.setItem("chacha_user", JSON.stringify(userWithAdmin));
        return true;
      }
    } catch (err) {
      console.error("Signup failed", err);
    }
    return false;
  };

  const logout = () => {
    setUser(null);
    clearToken();
    localStorage.removeItem("chacha_user");
  };

  const updatePreferences = async (preferences: User["preferences"]) => {
    if (!user) return;
    const updatedUser = { ...user, preferences };
    setUser(updatedUser);
    localStorage.setItem("chacha_user", JSON.stringify(updatedUser));
    await apiFetch("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify({ preferences })
    });
  };

  const updateProfile = async (name: string, bio: string, avatar: string, gender?: string, phone?: string) => {
    if (!user) return;
    const updatedUser = { ...user, name, bio, avatar, gender, phone };
    setUser(updatedUser);
    localStorage.setItem("chacha_user", JSON.stringify(updatedUser));
    await apiFetch("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify({ name, bio, avatar, gender, phone })
    });
  };

  const forgotPassword = async (email: string): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email })
      });
      const data = await response.json();
      if (response.ok) {
        return { success: true, message: data.message };
      }
      return { success: false, message: data.error || "Something went wrong. Please try again." };
    } catch (err) {
      console.error("Forgot password failed", err);
      return { success: false, message: "Something went wrong. Please try again." };
    }
  };

  const resetPassword = async (token: string, password: string): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await apiFetch(`/api/auth/reset-password/${token}`, {
        method: "POST",
        body: JSON.stringify({ password })
      });
      const data = await response.json();
      if (response.ok) {
        return { success: true, message: data.message };
      }
      return { success: false, message: data.error || "This reset link is invalid or has expired." };
    } catch (err) {
      console.error("Reset password failed", err);
      return { success: false, message: "Something went wrong. Please try again." };
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, signup, logout, updatePreferences, updateProfile, forgotPassword, resetPassword }}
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
