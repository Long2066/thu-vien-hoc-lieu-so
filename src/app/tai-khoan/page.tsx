import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

const TAB_TO_SLUG: Record<string, string> = {
  wallet: "vi",
  profile: "ho-so",
  library: "da-luu",
  orders: "lich-su-tai",
  security: "bao-mat",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawTab = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const slug = (rawTab && TAB_TO_SLUG[rawTab]) || "vi";

  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (key === "tab" || value === undefined) continue;
    qs.set(key, Array.isArray(value) ? value[0] : value);
  }
  const query = qs.toString();
  redirect(`/tai-khoan/${slug}${query ? `?${query}` : ""}`);
}
