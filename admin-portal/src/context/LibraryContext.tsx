"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import type { SessionUser } from "@/types/library";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "info" | "error";
}

interface AdminContextValue {
  user: SessionUser | null;
  authLoading: boolean;
  googleOAuthConfigured: boolean;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user || null);
      setGoogleOAuthConfigured(Boolean(data.googleOAuthConfigured));
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await Promise.allSettled([
      fetch("/api/auth/logout", { method: "POST" }),
      signOut(getFirebaseAuth()),
    ]);
    setUser(null);
    pushToast({ title: "Đã đăng xuất Admin", variant: "info" });
  }, [pushToast]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  return (
    <AdminContext.Provider
      value={{
        user,
        authLoading,
        googleOAuthConfigured,
        refreshSession,
        logout,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useLibrary must be used within LibraryProvider");
  return ctx;
}
