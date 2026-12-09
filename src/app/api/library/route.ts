import { NextResponse } from "next/server";
import { readDatabase, addResourceRequest } from "@/lib/store";
import { getPayOSConfig } from "@/lib/payos";

export async function GET() {
  const db = await readDatabase();
  const payos = getPayOSConfig();
  return NextResponse.json({
    siteConfig: db.siteConfig,
    subjects: db.subjects,
    resources: db.resources,
    vouchers: db.vouchers.filter((v) => v.active),
    payosConfigured: payos.isConfigured,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { level, title, details, contact } = body;
    if (!title || !contact) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên học liệu cần tìm và thông tin liên hệ." },
        { status: 400 }
      );
    }
    const created = await addResourceRequest({
      id: `req-${Date.now()}`,
      level:
        level === "dai-hoc"
          ? "dai-hoc"
          : level === "khac"
            ? "khac"
            : "thpt",
      title: String(title).trim(),
      details: String(details || "").trim(),
      contact: String(contact).trim(),
      createdAt: new Date().toISOString(),
      status: "NEW",
    });
    return NextResponse.json({ ok: true, request: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Không thể gửi yêu cầu lúc này." },
      { status: 500 }
    );
  }
}
