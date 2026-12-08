import { NextResponse } from "next/server";
import { getServerSession, isGoogleOAuthConfigured } from "@/lib/auth";
import {
  findUserByEmail,
  getAllOrdersByEmail,
  getPaidOrdersByEmail,
  getUserWalletTransactions,
} from "@/lib/store";

export async function GET() {
  const session = await getServerSession();
  const googleOAuthConfigured = isGoogleOAuthConfigured();

  if (!session) {
    const res = NextResponse.json({
      user: null,
      googleOAuthConfigured,
      syncedOrders: [],
      allOrders: [],
      walletTransactions: [],
    });
    res.cookies.set("hls_session", "", { path: "/", maxAge: 0 });
    return res;
  }

  const dbUser = await findUserByEmail(session.email);
  if (dbUser?.blocked) {
    return NextResponse.json({
      user: null,
      googleOAuthConfigured,
      syncedOrders: [],
      allOrders: [],
      walletTransactions: [],
    });
  }

  const [syncedOrders, allOrders, walletTransactions] = await Promise.all([
    getPaidOrdersByEmail(session.email),
    getAllOrdersByEmail(session.email),
    getUserWalletTransactions(dbUser?.id || session.id, session.email),
  ]);

  return NextResponse.json({
    user: dbUser
      ? {
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
          avatar: dbUser.avatar,
          phone: dbUser.phone || "",
          occupation: dbUser.occupation || "other",
          organization: dbUser.organization || "",
          walletBalance: dbUser.walletBalance || 0,
          hasPassword: Boolean(dbUser.passwordHash),
          savedResourceIds: Array.isArray(dbUser.savedResourceIds)
            ? dbUser.savedResourceIds
            : [],
          provider: dbUser.provider,
          role: dbUser.role,
        }
      : {
          ...session,
          walletBalance: 0,
          hasPassword: session.provider === "email",
          savedResourceIds: [],
        },
    googleOAuthConfigured,
    syncedOrders,
    allOrders,
    walletTransactions,
  });
}
