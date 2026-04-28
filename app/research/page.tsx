import type { Metadata } from "next";
import { Suspense } from "react";
import { ResearchWorkspace } from "@/components/research/ResearchWorkspace";

export const metadata: Metadata = {
  title: "Islamic Research Mode | Quran & Hadith Platform",
  description:
    "Advanced research workspace for exploring Quran, Hadith, Sahaba, and Islamic history with interconnected references.",
  openGraph: {
    title: "Islamic Research Mode",
    description: "Explore Quran, Hadith, Sahaba, and Islamic history in an interconnected research lab.",
  },
};

function ResearchPageFallback() {
  return (
    <div
      className="flex min-h-[40vh] w-full items-center justify-center text-muted-foreground"
      role="status"
    >
      Loading research…
    </div>
  );
}

export default function ResearchPage() {
  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
      <Suspense fallback={<ResearchPageFallback />}>
        <ResearchWorkspace />
      </Suspense>
    </div>
  );
}
