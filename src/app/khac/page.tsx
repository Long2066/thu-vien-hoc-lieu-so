import React from "react";
import { readDatabase } from "@/lib/store";
import { OtherCatalogClient } from "@/components/OtherCatalogClient";

export const dynamic = "force-dynamic";

export default async function OtherCatalogPage() {
  const db = await readDatabase();
  return <OtherCatalogClient resources={db.resources} />;
}
