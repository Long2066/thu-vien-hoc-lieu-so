import React from "react";
import { readDatabase } from "@/lib/store";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await readDatabase();
  return <HomeClient subjects={db.subjects} resources={db.resources} />;
}
