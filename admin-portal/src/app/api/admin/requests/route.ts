import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { deleteRequest, updateRequestStatus } from "@/lib/store";

export async function PATCH(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Không có quyền truy cập." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { id, status } = body;
    if (!id || !["NEW", "IN_PROGRESS", "DONE"].includes(status)) {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
    }
    const updated = await updateRequestStatus(String(id), status);
    if (!updated) {
      return NextResponse.json({ error: "Không tìm thấy yêu cầu." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, request: updated });
  } catch {
    return NextResponse.json({ error: "Lỗi cập nhật yêu cầu." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Không có quyền truy cập." }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  const ok = await deleteRequest(id);
  return NextResponse.json({ ok });
}
