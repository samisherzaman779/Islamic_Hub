"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronRight, BookOpen, MapPin, Network, Clock, Library } from "lucide-react";
import Link from "next/link";
import {
  ISLAMIC_STORIES,
  buildExploreGraphHref,
  buildExploreMapHref,
  buildExploreTimelineHref,
  getStoryById,
  type IslamicStory,
} from "@/lib/explore/islamic-stories";

export function StoryExplorer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reactId = useId();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  /**
   * Sync expanded card from `?story=`. If `story` is set but `view` is missing, default to `view=stories`
   * (deep link). If `view` is already graph/map/timeline, do not override — only expand when user opens Stories.
   */
  useEffect(() => {
    const fromUrl = searchParams.get("story");
    if (fromUrl && getStoryById(fromUrl)) {
      setExpandedId(fromUrl);
      if (!searchParams.get("view")) {
        const params = new URLSearchParams(searchParams.toString());
        params.set("view", "stories");
        params.set("story", fromUrl);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }
      return;
    }
    if (searchParams.get("view") === "stories" && !fromUrl) {
      setExpandedId(null);
    }
  }, [pathname, router, searchParams]);

  const pushStoryToUrl = useCallback(
    (nextExpanded: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("view", "stories");
      if (nextExpanded) {
        params.set("story", nextExpanded);
      } else {
        params.delete("story");
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const toggleStory = (story: IslamicStory) => {
    const next = expandedId === story.id ? null : story.id;
    setExpandedId(next);
    pushStoryToUrl(next);
  };

  return (
    <div className="w-full min-w-0 p-4 pb-8">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-lg font-semibold mb-2 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" />
          Story Mode
        </h2>
        <p className="text-sm text-muted-foreground mb-2">
          Step-by-step outlines of key events from the seerah, with Qur&apos;an references where
          helpful and links to the knowledge graph, map, and timeline.
        </p>
        <p className="text-sm text-muted-foreground mb-6">
          For narrations and collections, browse{" "}
          <Link href="/hadith" scroll={false} className="text-primary hover:underline inline-flex items-center gap-1">
            <Library className="h-3.5 w-3.5 shrink-0" />
            Hadith
          </Link>
          .
        </p>
        <div className="space-y-4">
          {ISLAMIC_STORIES.map((story) => {
            const isOpen = expandedId === story.id;
            const panelId = `${reactId}-panel-${story.id}`;
            const triggerId = `${reactId}-trigger-${story.id}`;
            return (
              <Card
                key={story.id}
                className={`overflow-hidden transition-all ${
                  isOpen ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/30"
                }`}
              >
                <button
                  id={triggerId}
                  type="button"
                  className="w-full text-left"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleStory(story)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-semibold">{story.title}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {story.yearCe}
                          {story.yearAh ? ` · ${story.yearAh}` : ""}
                        </p>
                      </div>
                      <ChevronRight
                        className={`h-5 w-5 text-muted-foreground shrink-0 transition-transform ${
                          isOpen ? "rotate-90" : ""
                        }`}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{story.summary}</p>
                  </CardContent>
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="border-t px-4 py-4 space-y-4 bg-muted/20"
                  >
                    {story.steps.map((step, i) => (
                      <div key={i} className="flex gap-4">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{step.text}</p>
                          {step.participants && step.participants.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {step.participants.map((p) =>
                                p.graphEntityId ? (
                                  <Link
                                    key={`${p.label}-${p.graphEntityId}`}
                                    href={`/entity/${encodeURIComponent(p.graphEntityId)}`}
                                  >
                                    <Badge variant="secondary" className="text-xs hover:bg-secondary/80">
                                      {p.label}
                                    </Badge>
                                  </Link>
                                ) : (
                                  <Badge key={p.label} variant="secondary" className="text-xs">
                                    {p.label}
                                  </Badge>
                                )
                              )}
                            </div>
                          )}
                          {step.quranLink && (
                            <p className="mt-1.5">
                              <Link
                                href={step.quranLink.href}
                                scroll={false}
                                className="text-xs text-primary hover:underline"
                              >
                                {step.quranLink.label}
                              </Link>
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                    <div className="flex flex-col sm:flex-row flex-wrap gap-2 pt-2 border-t border-border/60">
                      <Button variant="default" size="sm" asChild>
                        <Link href={buildExploreGraphHref(story.graphExploreSlug)} scroll={false} className="gap-1.5">
                          <Network className="h-3.5 w-3.5" />
                          Explore in Knowledge Graph
                        </Link>
                      </Button>
                      {story.mapLocationId && (
                        <Button variant="outline" size="sm" asChild>
                          <Link href={buildExploreMapHref(story.mapLocationId)} scroll={false} className="gap-1.5">
                            <MapPin className="h-3.5 w-3.5" />
                            Open on map
                          </Link>
                        </Button>
                      )}
                      <Button variant="outline" size="sm" asChild>
                        <Link href={buildExploreTimelineHref()} scroll={false} className="gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          Open timeline
                        </Link>
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
