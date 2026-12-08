import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { findUserByEmail, getUserWalletTransactions } from "@/lib/store";
import { getPayOSConfig } from "@/lib/payos";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để xem ví số dư." },
      { status: 401 }
    );
  }

  const user = await findUserByEmail(session.email);
  const transactions = await getUserWalletTransactions(
    user?.id || session.id,
    session.email
  );
  const payos = getPayOSConfig();

  return NextResponse.json({
    ok: true,
    balance: user?.walletBalance || 0,
    transactions,
    payosConfigured: payos.isConfigured,
  });
}
