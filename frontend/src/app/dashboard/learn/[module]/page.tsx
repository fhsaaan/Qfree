import { notFound } from "next/navigation";
import { CURRICULUM_MODULES } from "@/lib/curriculum-meta";
import { loadParsedModule } from "@/lib/curriculum-server";
import { ModuleLessonsClient } from "@/components/content/ModuleLessonsClient";

export function generateStaticParams() {
  return CURRICULUM_MODULES.map((mod) => ({ module: mod.id }));
}

export default async function ModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;
  const parsed = loadParsedModule(module);
  if (!parsed) return notFound();

  return (
    <ModuleLessonsClient
      moduleId={module}
      moduleTitle={parsed.moduleTitle}
      lessons={parsed.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        duration: l.duration,
      }))}
    />
  );
}
