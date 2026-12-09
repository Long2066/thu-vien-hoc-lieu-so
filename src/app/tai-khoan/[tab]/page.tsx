import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { readDatabase } from "@/lib/store";
import { AccountDashboardClient } from "@/components/account/AccountDashboardClient";

export const dynamic = "force-dynamic";

const SLUG_TO_TAB = {
  vi: "wallet",
  "ho-so": "profile",
  "da-luu": "library",
  "lich-su-tai": "orders",
  "bao-mat": "security",
} as const;

export default async function AccountTabPage({
  params,
}: {
  params: Promise<{ tab: string }>;
}) {
  const { tab } = await params;
  const mapped = SLUG_TO_TAB[tab as keyof typeof SLUG_TO_TAB];
  if (!mapped) redirect("/tai-khoan/vi");

  const db = await readDatabase();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-14 text-center text-sm text-slate-500">
          Đang tải trang cá nhân...
        </div>
      }
    >
      <AccountDashboardClient allResources={db.resources} initialTab={mapped} />
    </Suspense>
  );
}
