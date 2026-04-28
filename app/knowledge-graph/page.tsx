import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { KnowledgeGraphView } from "@/components/graph/KnowledgeGraphView";

export const metadata: Metadata = {
  title: "Islamic Knowledge Graph | Quran & Hadith Platform",
  description:
    "Explore connections between Quran, Hadith, Sahaba, Ahl al-Bayt, battles, and locations.",
  openGraph: {
    title: "Islamic Knowledge Graph",
    description: "Interactive graph of Islamic knowledge entities and their relations.",
  },
};

export default function KnowledgeGraphPage() {
  return (
    <Container maxWidth="full" className="flex flex-col h-[calc(100vh-12rem)] min-h-[500px] py-4 sm:py-6">
      <div className="shrink-0 mb-4">
        <h1 className="text-2xl font-bold sm:text-3xl">Islamic Knowledge Graph</h1>
        <p className="mt-2 text-muted-foreground">
          Explore connections between Quran, Hadith, Sahaba, Ahl al-Bayt, battles, and locations.
        </p>
      </div>
      <div className="flex-1 min-h-0 overflow-hidden">
        <Suspense fallback={<div className="h-full animate-pulse rounded-xl bg-muted" />}>
          <KnowledgeGraphView />
        </Suspense>
      </div>
    </Container>
  );
}
