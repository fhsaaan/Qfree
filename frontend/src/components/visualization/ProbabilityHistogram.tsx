"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";

// Plotly doesn't support SSR out of the box
const Plot = dynamic(() => import("react-plotly.js"), {
  ssr: false,
  loading: () => (
    <div className="h-64 w-full animate-pulse rounded-lg bg-surface-inset border border-surface-elevated flex items-center justify-center">
      <span className="text-slate-500 text-sm font-mono">Loading telemetry...</span>
    </div>
  ),
});

interface ProbabilityHistogramProps {
  probabilities: Record<string, number>;
}

export function ProbabilityHistogram({ probabilities }: ProbabilityHistogramProps) {
  const data = useMemo(() => {
    const states = Object.keys(probabilities);
    const probs = Object.values(probabilities);

    return [
      {
        x: states,
        y: probs,
        type: "bar" as const,
        marker: {
          color: "#7C5CFF", // Electric Violet
          line: {
            color: "#6A4BE5",
            width: 1,
          },
        },
      },
    ];
  }, [probabilities]);

  const layout = {
    paper_bgcolor: "transparent",
    plot_bgcolor: "transparent",
    font: {
      family: "var(--font-jetbrains-mono), monospace",
      color: "#94A3B8", // slate-400
    },
    xaxis: {
      title: "State |ψ⟩",
      showgrid: false,
      zeroline: false,
    },
    yaxis: {
      title: "Probability",
      range: [0, 1],
      showgrid: true,
      gridcolor: "#1E293B", // surface-elevated
      zeroline: false,
    },
    margin: { t: 20, r: 20, l: 50, b: 50 },
    height: 300,
  };

  return (
    <div className="rounded-xl border border-surface-elevated bg-surface-inset p-4 shadow-sm">
      <Plot
        data={data}
        layout={layout}
        config={{ displayModeBar: false, responsive: true }}
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
