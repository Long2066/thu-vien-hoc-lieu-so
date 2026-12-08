import { redirect } from "next/navigation";

export default function LegacyLibraryRedirect() {
  redirect("/tai-khoan?tab=orders");
}
