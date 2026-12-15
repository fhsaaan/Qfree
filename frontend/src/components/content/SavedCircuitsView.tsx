"use client";

import Link from "next/link";
import { useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
import { useCircuitStore, type SavedCircuit } from "@/store/circuit";
import { useUserStore } from "@/store/user";
import { PageHeading } from "@/components/ui/PageHeading";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CircuitThumbnail } from "@/components/ui/CircuitThumbnail";
import { EmptyState } from "@/components/ui/Feedback";
import { AccessibleDialog } from "@/components/ui/AccessibleDialog";

export function SavedCircuitsView({ onOpenLab }: { onOpenLab: () => void }) {
  const savedCircuits = useCircuitStore((s) => s.savedCircuits);
  const loadCircuit = useCircuitStore((s) => s.loadCircuit);
  const deleteSavedCircuit = useCircuitStore((s) => s.deleteSavedCircuit);
  const user = useUserStore((s) => s.user);
  const [circuitToDelete, setCircuitToDelete] = useState<SavedCircuit | null>(null);

  const handleLoad = (circuit: SavedCircuit) => {
    loadCircuit(circuit);
    onOpenLab();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
      <PageHeading
        title="Saved circuits"
        subtitle="Reopen circuits you saved in the lab or remove older experiments."
        action={
          <StatusBadge
            tone={user ? "success" : "info"}
            label={user ? "Synced to account" : "Guest-local saves"}
          />
        }
      />

      {savedCircuits.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="w-8 h-8" aria-hidden="true" />}
          title="No saved circuits yet"
          description="Build a circuit in the lab and save it to access it from your library."
          action={
            <Link
              href="/dashboard/lab"
              className="inline-flex items-center px-4 py-2.5 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors"
            >
              Create a circuit
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedCircuits.map((circuit) => (
            <SurfaceCard
              key={circuit.id}
              variant="white"
              padding="md"
              className="flex flex-col gap-4 justify-between"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CircuitThumbnail
                    qubits={circuit.qubits}
                    gates={circuit.gates}
                    name={circuit.name}
                  />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#0D1B2A] truncate">
                      {circuit.name}
                    </h2>
                    <p className="text-xs text-[#475569] font-mono mt-0.5">
                      {circuit.qubits} {circuit.qubits === 1 ? "qubit" : "qubits"} ·{" "}
                      {circuit.gates.length}{" "}
                      {circuit.gates.length === 1 ? "gate" : "gates"}
                    </p>
                    <p className="text-xs text-[#475569] mt-0.5">
                      {new Date(circuit.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCircuitToDelete(circuit)}
                  aria-label={`Delete ${circuit.name}`}
                  className="p-1.5 rounded-lg text-[#475569] hover:text-[#B42318] hover:bg-[#FEF2F2] transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="pt-3 border-t border-[#E6E9EC] flex items-center justify-between gap-2">
                <span className="text-xs text-[#475569]">
                  {user && /^\d+$/.test(circuit.id) ? "Account library" : "Browser local save"}
                </span>
                <button
                  type="button"
                  onClick={() => handleLoad(circuit)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-xs font-semibold transition-colors"
                >
                  Open in Lab
                </button>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}

      <AccessibleDialog
        open={circuitToDelete !== null}
        onClose={() => setCircuitToDelete(null)}
        title="Delete circuit"
        description="This removes the circuit from your saved library."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCircuitToDelete(null)}
              className="px-4 py-2 rounded-lg border border-[#D5DBE1] bg-white text-sm font-semibold text-[#0D1B2A] hover:bg-[#E6E9EC]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (circuitToDelete) {
                  void deleteSavedCircuit(circuitToDelete.id);
                  setCircuitToDelete(null);
                }
              }}
              className="px-4 py-2 rounded-lg bg-[#B42318] hover:bg-[#991B1B] text-white text-sm font-semibold"
            >
              Delete circuit
            </button>
          </>
        }
      >
        <p className="text-sm text-[#475569]">
          Delete <strong className="text-[#0D1B2A]">{circuitToDelete?.name}</strong>? This action
          cannot be undone.
        </p>
      </AccessibleDialog>
    </div>
  );
}
