import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AymStudio } from "@/components/aym-studio/studio";
import { AYM_STUDIO_PATH, isAymStudioOrganization } from "@/lib/organizations/aym-studio";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Estudio Fotográfico | A&M Producciones", robots: { index: false, follow: false } };

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { organizationId } = await requireActiveOrganization();
  if (!isAymStudioOrganization(organizationId)) notFound();
  const { q } = await searchParams;
  return <AymStudio query={typeof q === "string" ? q.trim().slice(0, 100) : ""} home={AYM_STUDIO_PATH} />;
}
