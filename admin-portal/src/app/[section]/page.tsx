import { redirect } from "next/navigation";
import { AdminPortalClient } from "@/components/admin/AdminPortalClient";
import { SLUG_TO_SECTION } from "@/lib/admin-sections";

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const mapped = SLUG_TO_SECTION[section];
  if (!mapped) redirect("/tong-quan");
  return <AdminPortalClient initialSection={mapped} />;
}
