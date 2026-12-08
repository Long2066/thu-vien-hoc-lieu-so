import React, { Suspense } from "react";
import { readDatabase } from "@/lib/store";
import { AccountDashboardClient } from "@/components/account/AccountDashboardClient";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const db = await readDatabase();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-14 text-center text-sm text-slate-500">
          Đang tải trang cá nhân...
        </div>
      }
    >
      <AccountDashboardClient allResources={db.resources} />
    </Suspense>
  );
}
