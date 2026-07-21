import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "../types";
import { apiFetch, setToken, clearToken } from "../lib/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string, name: string, travelStyle: string, budgetLevel: string) => Promise<boolean>;
  logout: () => void;
  updatePreferences: (preferences: User["preferences"]) => Promise<void>;
  updateProfile: (name: string, bio: string, avatar: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load persisted session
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
        setUser(data.user);
        localStorage.setItem("chacha_user", JSON.stringify(data.user));
        return true;
      }
    } catch (err) {
      console.error("Login failed", err);
    }
    return false;
  };

  const signup = async (email: string, password: string, name: string, travelStyle: string, budgetLevel: string): Promise<boolean> => {
    try {
      const response = await apiFetch("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email, password, name, travelStyle, budgetLevel })
      });
      if (response.ok) {
        const data = await response.json();
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem("chacha_user", JSON.stringify(data.user));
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

  const updateProfile = async (name: string, bio: string, avatar: string) => {
    if (!user) return;
    const updatedUser = { ...user, name, bio, avatar };
    setUser(updatedUser);
    localStorage.setItem("chacha_user", JSON.stringify(updatedUser));
    await apiFetch("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify({ name, bio, avatar })
    });
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, updatePreferences, updateProfile }}>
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
