import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isGoogleOAuthConfigured } from "@/lib/auth";

export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const nextPath = searchParams.get("next") || "/";
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || origin).replace(/\/$/, "");

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(
      `${baseUrl}/dang-nhap?googleDemo=1&next=${encodeURIComponent(nextPath)}`
    );
  }

  const state = crypto.randomBytes(16).toString("hex");
  const cookieStore = await cookies();
  cookieStore.set("hls_oauth_state", `${state}|${nextPath}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  const params = new URLSearchParams({
    client_id: (process.env.GOOGLE_CLIENT_ID || "").trim(),
    redirect_uri: `${baseUrl}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
    state,
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}
