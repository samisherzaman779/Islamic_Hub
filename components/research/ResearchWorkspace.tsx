"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QuranExplorer } from "./QuranExplorer";
import { HadithExplorer } from "./HadithExplorer";
import { SahabaExplorer } from "./SahabaExplorer";
import { ResearchSearch } from "./ResearchSearch";
import { BookOpen, ScrollText, Users, MessageCircle, Network } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const TAB_VALUES = ["quran", "hadith", "sahaba"] as const;

export function ResearchWorkspace() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState("quran");

  useEffect(() => {
    if (tabParam && TAB_VALUES.includes(tabParam as (typeof TAB_VALUES)[number])) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  return (
    <Tabs
      value={activeTab}
      onValueChange={setActiveTab}
      className="flex min-h-0 w-full flex-1 flex-col overflow-hidden"
    >
      {/* Header — mobile: stacked + full-width search; tabs as Select. Desktop: original row + tab strip. */}
      <div className="shrink-0 border-b border-border/80 bg-background/95 px-3 pb-3 pt-2 backdrop-blur dark:border-white/10 sm:px-4 sm:pb-3 sm:pt-3">
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-balance text-lg font-bold leading-tight tracking-tight sm:text-xl">
                Islamic Research Mode
              </h1>
              <p className="mt-1 line-clamp-2 text-xs leading-snug text-muted-foreground sm:line-clamp-none sm:text-sm">
                Advanced tools: cross-referencing, notes & AI assistant
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <Link href="/explore" className="touch-manipulation">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-10 w-10 rounded-lg sm:h-9 sm:w-auto sm:gap-1.5 sm:px-3"
                  aria-label="Open Explore"
                >
                  <Network className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Explore</span>
                </Button>
              </Link>
              <Link href="/chat" className="touch-manipulation">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-10 w-10 rounded-lg sm:h-9 sm:w-auto sm:gap-1.5 sm:px-3"
                  aria-label="Ask AI"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Ask AI</span>
                </Button>
              </Link>
            </div>
          </div>

          <ResearchSearch className="w-full min-w-0" />

          <div className="lg:hidden">
            <label className="sr-only" htmlFor="research-explorer-select">
              Research section
            </label>
            <Select value={activeTab} onValueChange={setActiveTab}>
              <SelectTrigger
                id="research-explorer-select"
                className="h-11 w-full rounded-lg border-border/80 bg-muted/40 text-left text-sm font-medium shadow-sm"
              >
                <SelectValue placeholder="Choose explorer" />
              </SelectTrigger>
              <SelectContent position="popper" className="max-h-[min(70vh,24rem)]">
                {/* Plain text items so SelectValue shows the label reliably on mobile */}
                <SelectItem value="quran" className="cursor-pointer py-2.5">
                  Quran Explorer
                </SelectItem>
                <SelectItem value="hadith" className="cursor-pointer py-2.5">
                  Hadith Explorer
                </SelectItem>
                <SelectItem value="sahaba" className="cursor-pointer py-2.5">
                  Sahaba Explorer
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="hidden min-w-0 lg:block">
            <div className="overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5">
              <TabsList className="inline-flex h-auto w-full max-w-full flex-wrap justify-start gap-1 bg-muted/50 p-1">
                <TabsTrigger value="quran" className="gap-1.5 px-3 py-2 text-sm">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  Quran Explorer
                </TabsTrigger>
                <TabsTrigger value="hadith" className="gap-1.5 px-3 py-2 text-sm">
                  <ScrollText className="h-3.5 w-3.5 shrink-0" />
                  Hadith Explorer
                </TabsTrigger>
                <TabsTrigger value="sahaba" className="gap-1.5 px-3 py-2 text-sm">
                  <Users className="h-3.5 w-3.5 shrink-0" />
                  Sahaba Explorer
                </TabsTrigger>
              </TabsList>
            </div>
          </div>
        </div>
      </div>

      {/* Fills remaining viewport height under header; explorers scroll inside */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <TabsContent
          value="quran"
          className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
        >
          <QuranExplorer />
        </TabsContent>
        <TabsContent
          value="hadith"
          className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
        >
          <HadithExplorer />
        </TabsContent>
        <TabsContent
          value="sahaba"
          className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
        >
          <SahabaExplorer />
        </TabsContent>
      </div>
    </Tabs>
  );
}
