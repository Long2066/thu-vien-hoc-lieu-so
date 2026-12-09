import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { findUserByEmail, getPaidOrdersByEmail } from "@/lib/store";

export async function GET() {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({
      user: null,
      googleOAuthConfigured: false,
      syncedOrders: [],
    });
  }

  const dbUser = await findUserByEmail(session.email);
  const syncedOrders = await getPaidOrdersByEmail(session.email);

  return NextResponse.json({
    user: {
      id: dbUser?.id || session.id,
      name: dbUser?.name || session.name,
      email: session.email,
      avatar: dbUser?.avatar || session.avatar,
      provider: "email" as const,
      role: "ADMIN" as const,
    },
    googleOAuthConfigured: false,
    syncedOrders,
  });
}
