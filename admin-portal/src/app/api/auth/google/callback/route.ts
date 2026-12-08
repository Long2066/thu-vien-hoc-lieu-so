import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { upsertGoogleUser } from "@/lib/store";
import { setSessionCookie } from "@/lib/auth";

export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || origin).replace(/\/$/, "");

  const cookieStore = await cookies();
  const saved = cookieStore.get("hls_oauth_state")?.value || "";
  const [expectedState, nextPath = "/"] = saved.split("|");

  cookieStore.set("hls_oauth_state", "", { path: "/", maxAge: 0 });

  if (!code || !state || state !== expectedState) {
    return NextResponse.redirect(`${baseUrl}/dang-nhap?error=google_state`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: (process.env.GOOGLE_CLIENT_ID || "").trim(),
        client_secret: (process.env.GOOGLE_CLIENT_SECRET || "").trim(),
        redirect_uri: `${baseUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson.access_token) {
      return NextResponse.redirect(`${baseUrl}/dang-nhap?error=google_token`);
    }

    const userInfoRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      }
    );
    const profile = await userInfoRes.json();

    if (!profile.email) {
      return NextResponse.redirect(`${baseUrl}/dang-nhap?error=google_email`);
    }

    const user = await upsertGoogleUser({
      name: String(profile.name || profile.email.split("@")[0]),
      email: String(profile.email),
      avatar: profile.picture ? String(profile.picture) : undefined,
    });

    if (user.blocked) {
      return NextResponse.redirect(`${baseUrl}/dang-nhap?error=blocked`);
    }

    await setSessionCookie({
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      provider: "google",
      role: user.role,
    });

    const safeNext = nextPath.startsWith("/") ? nextPath : "/";
    return NextResponse.redirect(`${baseUrl}${safeNext}`);
  } catch {
    return NextResponse.redirect(`${baseUrl}/dang-nhap?error=google_failed`);
  }
}
