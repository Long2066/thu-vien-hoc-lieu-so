import { NextResponse } from "next/server";
import { getServerSession, isGoogleOAuthConfigured } from "@/lib/auth";
import { findUserByEmail, getPaidOrdersByEmail } from "@/lib/store";

export async function GET() {
  const session = await getServerSession();
  const googleOAuthConfigured = isGoogleOAuthConfigured();

  if (!session) {
    const res = NextResponse.json({
      user: null,
      googleOAuthConfigured,
      syncedOrders: [],
    });
    // Clean up legacy shared cookie if present
    res.cookies.set("hls_session", "", { path: "/", maxAge: 0 });
    return res;
  }

  // Refresh latest role/block status from DB
  const dbUser = await findUserByEmail(session.email);
  if (dbUser?.blocked) {
    return NextResponse.json({
      user: null,
      googleOAuthConfigured,
      syncedOrders: [],
    });
  }

  const syncedOrders = await getPaidOrdersByEmail(session.email);

  return NextResponse.json({
    user: dbUser
      ? {
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
          avatar: dbUser.avatar,
          provider: dbUser.provider,
          role: dbUser.role,
        }
      : session,
    googleOAuthConfigured,
    syncedOrders,
  });
}
