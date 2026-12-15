import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LabView } from "@/components/content/LabView";

export default function StandaloneLabPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#E6E9EC] text-[#0D1B2A]">
      <header className="h-14 px-4 sm:px-6 bg-[#0D1B2A] text-white border-b border-[#233B54] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-lg font-bold tracking-tight text-white">
            qFREE
          </Link>
          <span className="h-4 w-px bg-white/20" aria-hidden="true" />
          <span className="text-xs sm:text-sm text-slate-300">Standalone Circuit Lab</span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white hover:text-[#2BC48A] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to dashboard</span>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <LabView />
      </main>
    </div>
  );
}
