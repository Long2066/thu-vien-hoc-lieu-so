import React from "react";
import { notFound } from "next/navigation";
import { readDatabase } from "@/lib/store";
import { ResourceDetailClient } from "@/components/ResourceDetailClient";

export const dynamic = "force-dynamic";

export default async function ResourceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readDatabase();
  const resource = db.resources.find((r) => r.slug === slug || r.id === slug);

  if (!resource) {
    notFound();
  }

  const related = db.resources
    .filter((r) => r.id !== resource.id && r.level === resource.level)
    .slice(0, 3);

  return <ResourceDetailClient resource={resource} related={related} />;
}
