"use client";

import dynamic from "next/dynamic";
import Link from "next/link";

const KnowledgeGraphView = dynamic(
  () => import("@/components/graph/KnowledgeGraphView").then((m) => ({ default: m.KnowledgeGraphView })),
  { ssr: false }
);

export function KnowledgeExplorerGraph() {
  return (
    <div className="h-full min-h-0 flex flex-col">
      <div className="shrink-0 px-4 py-2 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Explore connections between Quran, Hadith, Sahaba & Islamic history
        </p>
        <Link href="/explore" className="text-sm text-primary hover:underline">
          Full graph view →
        </Link>
      </div>
      <div className="flex-1 min-h-0 px-4 pb-4">
        <KnowledgeGraphView />
      </div>
    </div>
  );
}
