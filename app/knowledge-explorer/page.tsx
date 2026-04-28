import type { Metadata } from "next";
import { Suspense } from "react";
import { KnowledgeExplorerView } from "@/components/knowledge-explorer/KnowledgeExplorerView";

export const metadata: Metadata = {
  title: "Islamic Knowledge Explorer | Quran & Hadith Platform",
  description:
    "Explore Islamic knowledge through graph, timeline, map, stories, and topics.",
  openGraph: {
    title: "Islamic Knowledge Explorer",
    description:
      "Multi-view exploration of Quran, Hadith, Sahaba, and Islamic history.",
  },
};

function KnowledgeExplorerContent() {
  return (
    <div className="flex flex-col h-[calc(100dvh-8rem)] min-h-[500px] overflow-hidden">
      <KnowledgeExplorerView />
    </div>
  );
}

export default function KnowledgeExplorerPage() {
  return (
    <Suspense fallback={<div className="p-4">Loading...</div>}>
      <KnowledgeExplorerContent />
    </Suspense>
  );
}