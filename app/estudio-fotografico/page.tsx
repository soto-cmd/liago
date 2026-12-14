import type { Metadata } from "next";
import { AymStudio } from "@/components/aym-studio/studio";
import { AYM_STUDIO_PATH } from "@/lib/organizations/aym-studio";

export const metadata: Metadata = {
  title: "Estudio Fotográfico | A&M Producciones",
  description: "Portafolio fotográfico de A&M Producciones: 15 años, bodas, infantiles, sesiones y baby showers.",
  alternates: { canonical: "https://liago.vercel.app/estudio-fotografico" },
};

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  return <AymStudio query={typeof q === "string" ? q.trim().slice(0, 100) : ""} home={AYM_STUDIO_PATH} />;
}
