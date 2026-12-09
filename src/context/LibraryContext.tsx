"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import type {
  LevelKey,
  OrderRecord,
  ResourceItem,
  SessionUser,
  WalletTransaction,
} from "@/types/library";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "info" | "error";
}

export interface OwnedResourceEntry {
  resourceId: string;
  slug: string;
  title: string;
  level: LevelKey;
  kind: ResourceItem["kind"];
  formats: ResourceItem["formats"];
  orderCode?: number;
  unlockedAt: string;
}

interface LibraryContextValue {
  user: SessionUser | null;
  authLoading: boolean;
  googleOAuthConfigured: boolean;
  authModalOpen: boolean;
  authModalTab: "login" | "register";
  authReason: string;
  openAuthModal: (tab?: "login" | "register", reason?: string) => void;
  closeAuthModal: () => void;
  requireAuth: (action: () => void, reason?: string) => boolean;
  runPendingAction: () => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  cart: ResourceItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: ResourceItem, bypassAuth?: boolean) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  isInCart: (id: string) => boolean;
  owned: OwnedResourceEntry[];
  orders: OrderRecord[];
  allOrders: OrderRecord[];
  walletTransactions: WalletTransaction[];
  savedIds: string[];
  isSaved: (id: string) => boolean;
  toggleSaved: (id: string, title?: string) => Promise<void>;
  isOwned: (id: string) => boolean;
  getOrderCodeForResource: (id: string) => number | undefined;
  unlockResources: (entries: OwnedResourceEntry[], order?: OrderRecord) => void;
  previewItem: ResourceItem | null;
  openQuickPreview: (item: ResourceItem) => void;
  closeQuickPreview: () => void;
  downloadTarget: ResourceItem | null;
  requestDownload: (item: ResourceItem) => void;
  closeDownloadModal: () => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

const CART_KEY = "hls_cart_v1";
const OWNED_KEY = "hls_owned_v1";
const ORDERS_KEY = "hls_orders_v1";

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const [authReason, setAuthReason] = useState("");
  const pendingActionRef = React.useRef<(() => void) | null>(null);

  const [cart, setCart] = useState<ResourceItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [owned, setOwned] = useState<OwnedResourceEntry[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [allOrders, setAllOrders] = useState<OrderRecord[]>([]);
  const [walletTransactions, setWalletTransactions] = useState<
    WalletTransaction[]
  >([]);
  const [previewItem, setPreviewItem] = useState<ResourceItem | null>(null);
  const [downloadTarget, setDownloadTarget] = useState<ResourceItem | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const unlockResources = useCallback(
    (entries: OwnedResourceEntry[], order?: OrderRecord) => {
      setOwned((prev) => {
        const map = new Map(prev.map((e) => [e.resourceId, e]));
        for (const entry of entries) {
          map.set(entry.resourceId, entry);
        }
        return Array.from(map.values());
      });
      if (order) {
        setOrders((prev) => {
          const rest = prev.filter((o) => o.orderCode !== order.orderCode);
          return [order, ...rest];
        });
      }
    },
    []
  );

  const refreshSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user || null);
      setGoogleOAuthConfigured(Boolean(data.googleOAuthConfigured));
      setAllOrders(Array.isArray(data.allOrders) ? data.allOrders : []);
      setWalletTransactions(
        Array.isArray(data.walletTransactions) ? data.walletTransactions : []
      );

      if (Array.isArray(data.syncedOrders) && data.syncedOrders.length > 0) {
        for (const ord of data.syncedOrders as OrderRecord[]) {
          unlockResources(
            ord.items.map((i) => ({
              resourceId: i.resourceId,
              slug: i.slug,
              title: i.title,
              level: i.level,
              kind: i.kind,
              formats: i.formats,
              orderCode: ord.orderCode,
              unlockedAt: ord.paidAt || ord.createdAt,
            })),
            ord
          );
        }
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [unlockResources]);

  const logout = useCallback(async () => {
    await Promise.allSettled([
      fetch("/api/auth/logout", { method: "POST" }),
      signOut(getFirebaseAuth()),
    ]);
    setUser(null);
    setAllOrders([]);
    setWalletTransactions([]);
    pushToast({ title: "Đã đăng xuất tài khoản", variant: "info" });
  }, [pushToast]);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) setCart(JSON.parse(savedCart));
      const savedOwned = localStorage.getItem(OWNED_KEY);
      if (savedOwned) setOwned(JSON.parse(savedOwned));
      const savedOrders = localStorage.getItem(ORDERS_KEY);
      if (savedOrders) setOrders(JSON.parse(savedOrders));
    } catch {
      // ignore
    }
    setHydrated(true);
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(OWNED_KEY, JSON.stringify(owned));
    } catch {}
  }, [owned, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {}
  }, [orders, hydrated]);

  const isOwned = useCallback(
    (id: string) => owned.some((o) => o.resourceId === id),
    [owned]
  );

  const getOrderCodeForResource = useCallback(
    (id: string) => owned.find((o) => o.resourceId === id)?.orderCode,
    [owned]
  );

  const isInCart = useCallback(
    (id: string) => cart.some((item) => item.id === id),
    [cart]
  );

  const requireAuth = useCallback(
    (action: () => void, reason = "Đăng nhập bằng Google hoặc Email để tiếp tục.") => {
      if (user) {
        action();
        return true;
      }
      pendingActionRef.current = action;
      setAuthReason(reason);
      setAuthModalTab("login");
      setAuthModalOpen(true);
      return false;
    },
    [user]
  );

  const runPendingAction = useCallback(() => {
    const fn = pendingActionRef.current;
    pendingActionRef.current = null;
    if (fn) {
      setTimeout(() => fn(), 80);
    }
  }, []);

  const addToCart = useCallback(
    (item: ResourceItem, bypassAuth = false) => {
      const execute = () => {
        if (item.price === 0) {
          unlockResources([
            {
              resourceId: item.id,
              slug: item.slug,
              title: item.title,
              level: item.level,
              kind: item.kind,
              formats: item.formats,
              unlockedAt: new Date().toISOString(),
            },
          ]);
          pushToast({
            title: "Đã mở khóa học liệu miễn phí",
            description: "Mở Thư viện để tải tệp gốc ngay.",
            variant: "success",
          });
          return;
        }

        if (isOwned(item.id)) {
          pushToast({
            title: "Bạn đã sở hữu học liệu này",
            description: "Mở Thư viện để tải lại bất cứ lúc nào.",
            variant: "info",
          });
          return;
        }

        setCart((prev) => {
          if (prev.some((x) => x.id === item.id)) return prev;
          return [...prev, item];
        });
        pushToast({
          title: "Đã thêm vào giỏ hàng",
          description: item.title,
          variant: "success",
        });
      };

      if (bypassAuth) {
        execute();
        return;
      }

      requireAuth(
        execute,
        item.price === 0
          ? "Đăng nhập bằng Google hoặc Email để tải học liệu miễn phí."
          : "Đăng nhập bằng Google hoặc Email để chọn mua học liệu."
      );
    },
    [isOwned, pushToast, requireAuth, unlockResources]
  );

  const savedIds = user?.savedResourceIds || [];

  const isSaved = useCallback(
    (id: string) => savedIds.includes(id),
    [savedIds]
  );

  const toggleSaved = useCallback(
    async (resourceId: string, title?: string) => {
      const execute = async () => {
        try {
          const res = await fetch("/api/account/saved", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ resourceId }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Không thể lưu học liệu.");
          setUser((prev) =>
            prev
              ? { ...prev, savedResourceIds: data.savedResourceIds || [] }
              : prev
          );
          pushToast({
            title: data.saved ? "Đã lưu vào mục Yêu thích" : "Đã bỏ lưu học liệu",
            description: title,
            variant: data.saved ? "success" : "info",
          });
        } catch (err) {
          pushToast({
            title: "Không thể cập nhật mục Yêu thích",
            description: err instanceof Error ? err.message : undefined,
            variant: "error",
          });
        }
      };

      requireAuth(
        () => {
          void execute();
        },
        "Đăng nhập để lưu học liệu vào danh sách yêu thích của bạn."
      );
    },
    [pushToast, requireAuth]
  );

  const removeFromCart = useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const requestDownload = useCallback(
    (item: ResourceItem) => {
      requireAuth(() => {
        if ((item.price || 0) <= 0) {
          pushToast({
            title: "Đang tải tệp miễn phí...",
            description: item.title,
            variant: "success",
          });
          window.location.href = `/api/download/${encodeURIComponent(item.id)}`;
          setTimeout(() => {
            router.refresh();
          }, 900);
          return;
        }
        setDownloadTarget(item);
      }, "Đăng nhập bằng Google hoặc Email để tải học liệu.");
    },
    [pushToast, requireAuth, router]
  );

  return (
    <LibraryContext.Provider
      value={{
        user,
        authLoading,
        googleOAuthConfigured,
        authModalOpen,
        authModalTab,
        authReason,
        openAuthModal: (tab = "login", reason = "") => {
          pendingActionRef.current = null;
          setAuthReason(reason);
          setAuthModalTab(tab);
          setAuthModalOpen(true);
        },
        closeAuthModal: () => {
          pendingActionRef.current = null;
          setAuthReason("");
          setAuthModalOpen(false);
        },
        requireAuth,
        runPendingAction,
        refreshSession,
        logout,
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        removeFromCart,
        clearCart,
        isInCart,
        owned,
        orders,
        allOrders,
        walletTransactions,
        savedIds,
        isSaved,
        toggleSaved,
        isOwned,
        getOrderCodeForResource,
        unlockResources,
        previewItem,
        openQuickPreview: (item) => setPreviewItem(item),
        closeQuickPreview: () => setPreviewItem(null),
        downloadTarget,
        requestDownload,
        closeDownloadModal: () => setDownloadTarget(null),
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used within LibraryProvider");
  return ctx;
}
