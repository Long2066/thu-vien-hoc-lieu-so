import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { updateSiteConfig } from "@/lib/store";

export async function PATCH(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Không có quyền truy cập." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const updated = await updateSiteConfig({
      brandName: body.brandName ? String(body.brandName).trim() : undefined,
      tagline: body.tagline ? String(body.tagline).trim() : undefined,
      supportEmail: body.supportEmail ? String(body.supportEmail).trim() : undefined,
      supportZalo: body.supportZalo ? String(body.supportZalo).trim() : undefined,
      hotline: body.hotline ? String(body.hotline).trim() : undefined,
    });
    return NextResponse.json({ ok: true, siteConfig: updated });
  } catch {
    return NextResponse.json({ error: "Lỗi lưu cài đặt." }, { status: 500 });
  }
}
