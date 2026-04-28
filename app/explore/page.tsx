"use client";

import { Suspense } from "react";
import { ExploreProvider } from "@/contexts/ExploreContext";
import { UnifiedExploreView } from "@/components/explore/UnifiedExploreView";
import { Container } from "@/components/layout/Container";

function ExplorePageFallback() {
  return (
    <div
      className="flex min-h-[40vh] w-full items-center justify-center text-muted-foreground"
      role="status"
    >
      Loading explore…
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<ExplorePageFallback />}>
      <ExploreProvider>
        <div className="flex min-h-0 flex-1 flex-col lg:h-full">
          <Container
            maxWidth="full"
            className="flex min-h-0 flex-1 flex-col py-4 sm:py-6 lg:h-full"
          >
            <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:h-full">
              <UnifiedExploreView />
            </div>
          </Container>
        </div>
      </ExploreProvider>
    </Suspense>
  );
}
