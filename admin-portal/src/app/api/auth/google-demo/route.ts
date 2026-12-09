import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { error: "Phương thức đăng nhập này đã bị vô hiệu hóa." },
    { status: 403 }
  );
}

export async function POST() {
  return NextResponse.json(
    { error: "Phương thức đăng nhập này đã bị vô hiệu hóa." },
    { status: 403 }
  );
}
