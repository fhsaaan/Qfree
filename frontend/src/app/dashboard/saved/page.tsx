"use client";
import { SavedCircuitsView } from "@/components/content/SavedCircuitsView";
import { useRouter } from "next/navigation";

export default function SavedCircuitsPage() {
  const router = useRouter();
  return (
    <div className="p-6 h-full">
      <SavedCircuitsView onOpenLab={() => router.push("/dashboard/lab")} />
    </div>
  );
}
