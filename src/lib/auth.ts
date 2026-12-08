import crypto from "crypto";
import { cookies } from "next/headers";
import type { SessionUser } from "@/types/library";
import { firebaseConfig, isFirebaseConfigured } from "@/lib/firebase";

export const SESSION_COOKIE_NAME = "hls_user_session";

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.ADMIN_PASSCODE ||
    "hls-local-dev-secret-change-in-prod-2026"
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash?: string): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(keyHex, "hex");
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

interface SessionPayload extends SessionUser {
  exp: number;
}

export function createSessionToken(user: SessionUser): string {
  const payload: SessionPayload = {
    ...user,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14, // 14 days
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token?: string | null): SessionUser | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionPayload;
    if (!payload.exp || Date.now() > payload.exp) return null;
    return {
      id: payload.id,
      name: payload.name,
      email: payload.email,
      avatar: payload.avatar,
      provider: payload.provider,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

function isSecureCookie(): boolean {
  if (process.env.COOKIE_SECURE === "false") return false;
  if (process.env.COOKIE_SECURE === "true") return true;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  return process.env.NODE_ENV === "production" && appUrl.startsWith("https://");
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const token = createSessionToken(user);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim().toLowerCase());
}

export function isGoogleOAuthConfigured(): boolean {
  const classicConfigured = Boolean(
    (process.env.GOOGLE_CLIENT_ID || "").trim() &&
      (process.env.GOOGLE_CLIENT_SECRET || "").trim()
  );
  return classicConfigured || isFirebaseConfigured();
}

export function isAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const list = (
    process.env.ADMIN_EMAILS ||
    "admin@hoclieuso.vn,longcdlmbtn2023@gmail.com,longk2tha123@gmail.com"
  )
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(normalized);
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name: string;
  avatar?: string;
  emailVerified: boolean;
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseUser | null> {
  if (!idToken || !firebaseConfig.apiKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const acc = Array.isArray(data.users) ? data.users[0] : null;
    if (!acc || !acc.email) return null;
    return {
      uid: String(acc.localId || ""),
      email: String(acc.email).trim().toLowerCase(),
      name:
        String(acc.displayName || "").trim() ||
        String(acc.email).split("@")[0],
      avatar: acc.photoUrl ? String(acc.photoUrl) : undefined,
      emailVerified: Boolean(acc.emailVerified),
    };
  } catch {
    return null;
  }
}

/**
 * Best-effort mirror of Email/Password registration into Firebase Auth
 * (without forcing email verification).
 */
export async function syncEmailUserToFirebaseAuth(input: {
  email: string;
  password: string;
  name: string;
}): Promise<void> {
  if (!firebaseConfig.apiKey) return;
  try {
    const signUpRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: input.email,
          password: input.password,
          returnSecureToken: true,
        }),
      }
    );
    if (!signUpRes.ok) return;
    const signUpData = await signUpRes.json();
    if (signUpData.idToken && input.name) {
      await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:update?key=${encodeURIComponent(
          firebaseConfig.apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idToken: signUpData.idToken,
            displayName: input.name,
            returnSecureToken: false,
          }),
        }
      );
    }
  } catch {
    // Non-blocking: local + Firestore DB remains authoritative
  }
}

export async function verifyEmailViaFirebaseAuth(input: {
  email: string;
  password: string;
}): Promise<{ email: string; name: string } | null> {
  if (!firebaseConfig.apiKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: input.email,
          password: input.password,
          returnSecureToken: true,
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.email) return null;
    return {
      email: String(data.email).trim().toLowerCase(),
      name:
        String(data.displayName || "").trim() ||
        String(data.email).split("@")[0],
    };
  } catch {
    return null;
  }
}

export async function verifyAdminRequest(req?: Request): Promise<boolean> {
  // 1. Check signed session cookie for ADMIN role
  const session = await getServerSession();
  if (session && session.role === "ADMIN") {
    return true;
  }
  // 2. Fallback check header passcode for compatibility
  if (req) {
    const expected = process.env.ADMIN_PASSCODE || "admin123";
    const provided = req.headers.get("x-admin-passcode") || "";
    if (provided && provided === expected) return true;
  }
  return false;
}
