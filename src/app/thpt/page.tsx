import React from "react";
import { readDatabase } from "@/lib/store";
import { ThptCatalogClient } from "@/components/ThptCatalogClient";

export const dynamic = "force-dynamic";

export default async function ThptPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const params = await searchParams;
  const db = await readDatabase();
  return (
    <ThptCatalogClient
      subjects={db.subjects}
      resources={db.resources}
      initialSubjectSlug={params.subject}
    />
  );
}
