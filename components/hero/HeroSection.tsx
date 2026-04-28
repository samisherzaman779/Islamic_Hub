"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Container } from "@/components/layout/Container";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface HeroSectionProps {
  headline: string;
  subtext?: React.ReactNode;
  /** Pill under headline (defaults to English product line) */
  badgeText?: string;
  searchPlaceholder?: string;
  /** Helper under the search row */
  searchHint?: string;
  searchButtonLabel?: string;
  /** Reading direction for hero copy + search field */
  contentDir?: "ltr" | "rtl";
  contentLang?: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  onSearch?: (query: string) => void;
  showSearch?: boolean;
  className?: string;
}

export function HeroSection({
  headline,
  subtext,
  badgeText = "Verified sources · RAG-backed answers",
  searchPlaceholder = "Search Quran and Hadith…",
  searchHint = "Opens Explore with your query — graph, topics & search in one place",
  searchButtonLabel = "Search",
  contentDir = "ltr",
  contentLang,
  primaryCta,
  secondaryCta,
  onSearch,
  showSearch = true,
  className,
}: HeroSectionProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(searchQuery);
    } else if (searchQuery.trim()) {
      router.push(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const lang = contentLang ?? (contentDir === "rtl" ? "ur" : "en");

  return (
    <section
      dir={contentDir}
      lang={lang}
      className={cn(
        "relative overflow-hidden rounded-3xl border border-primary/10 bg-gradient-hero px-5 py-14 shadow-sm transition-theme sm:px-8 sm:py-16 md:py-24",
        "dark:border-white/10 dark:bg-gradient-to-b dark:from-primary/[0.08] dark:to-transparent dark:shadow-[0_0_0_1px_rgba(255,255,255,0.04)]",
        className
      )}
    >
      {/* Ambient accents */}
      <div
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl dark:bg-primary/20"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-primary/10 blur-3xl dark:bg-primary/15"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,oklch(1_0_0/0.03)_1px,transparent_1px),linear-gradient(to_bottom,oklch(1_0_0/0.03)_1px,transparent_1px)] bg-[size:48px_48px] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_40%,#000_45%,transparent)]"
        aria-hidden
      />

      <Container maxWidth="lg" className="relative z-10">
        <div className="mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/60 px-3 py-1 text-xs font-medium text-primary backdrop-blur-sm dark:border-primary/25 dark:bg-background/40"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="text-balance">{badgeText}</span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className={cn(
              "text-balance text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl lg:text-[3.25rem] lg:leading-[1.15]",
              contentDir === "rtl" && "font-serif"
            )}
          >
            {headline}
          </motion.h1>
          {subtext ? (
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg md:text-xl"
            >
              {subtext}
            </motion.p>
          ) : null}

          {showSearch && (
            <motion.form
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              onSubmit={handleSearch}
              className="mt-10"
            >
              <div className="mx-auto flex max-w-xl flex-col gap-3 sm:flex-row sm:items-stretch">
                <div className="relative flex-1">
                  <Search
                    className={cn(
                      "pointer-events-none absolute top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground dark:text-primary/70",
                      contentDir === "rtl" ? "right-4" : "left-4"
                    )}
                  />
                  <Input
                    type="search"
                    placeholder={searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    dir={contentDir}
                    lang={lang}
                    className={cn(
                      "h-12 border pl-12 pr-4 text-base shadow-sm",
                      contentDir === "rtl" && "pl-4 pr-12 text-right",
                      /* Light: soft surface on cream hero */
                      "border-primary/20 bg-background/95 text-foreground placeholder:text-muted-foreground",
                      /* Dark: same family as page — no stark white */
                      "dark:border-white/12 dark:bg-secondary dark:text-foreground dark:placeholder:text-muted-foreground",
                      "dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]",
                      "focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/25 dark:focus-visible:border-primary/40 dark:focus-visible:ring-primary/20"
                    )}
                    aria-label={
                      contentDir === "rtl" ? "قرآن اور حدیث میں تلاش" : "Search Quran and Hadith"
                    }
                  />
                </div>
                <Button type="submit" size="lg" className="h-12 shrink-0 px-8 sm:w-auto">
                  {searchButtonLabel}
                </Button>
              </div>
              <p className="mt-2 text-center text-xs text-muted-foreground">{searchHint}</p>
            </motion.form>
          )}

          {(primaryCta || secondaryCta) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22 }}
              className="mt-10 flex flex-wrap justify-center gap-3 sm:gap-4"
            >
              {primaryCta && (
                <Button asChild size="lg" className="min-w-[10rem] shadow-glow-sm">
                  <Link href={primaryCta.href}>{primaryCta.label}</Link>
                </Button>
              )}
              {secondaryCta && (
                <Button asChild variant="outline" size="lg" className="min-w-[10rem] border-primary/20 bg-background/50 backdrop-blur-sm dark:border-white/15">
                  <Link href={secondaryCta.href}>{secondaryCta.label}</Link>
                </Button>
              )}
            </motion.div>
          )}
        </div>
      </Container>
    </section>
  );
}
