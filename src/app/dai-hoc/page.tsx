import React from "react";
import { readDatabase } from "@/lib/store";
import { UniversityCatalogClient } from "@/components/UniversityCatalogClient";

export const dynamic = "force-dynamic";

export default async function UniversityPage() {
  const db = await readDatabase();
  return <UniversityCatalogClient resources={db.resources} />;
}
