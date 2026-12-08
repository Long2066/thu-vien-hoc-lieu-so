import { NextResponse } from "next/server";
import { isGoogleOAuthConfigured, verifyAdminRequest } from "@/lib/auth";
import { getPayOSConfig } from "@/lib/payos";
import { readDatabase } from "@/lib/store";

export async function GET(req: Request) {
  const authorized = await verifyAdminRequest(req);
  if (!authorized) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập tài khoản Quản trị viên." },
      { status: 401 }
    );
  }

  const db = await readDatabase();
  const safeUsers = db.users.map(({ passwordHash: _ignored, ...rest }) => rest);

  return NextResponse.json({
    ok: true,
    siteConfig: db.siteConfig,
    users: safeUsers,
    subjects: db.subjects,
    resources: db.resources,
    orders: db.orders,
    vouchers: db.vouchers,
    requests: db.requests,
    payosConfigured: getPayOSConfig().isConfigured,
    googleOAuthConfigured: isGoogleOAuthConfigured(),
  });
}
