"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { BookOpen, ChevronRight, Compass, Sparkles, Users } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const footerPanel =
  "rounded-2xl border border-[color:var(--navbar-pill-border)] bg-[color:var(--navbar-pill)] shadow-md backdrop-blur-md " +
  "dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)]";

const linkClass =
  "group inline-flex items-center gap-0.5 rounded-md py-1.5 pl-0 pr-1 text-sm text-foreground/90 transition-all " +
  "hover:text-primary hover:translate-x-0.5 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--navbar-pill)]";

const sections: {
  title: string;
  icon: LucideIcon;
  links: { href: string; label: string }[];
}[] = [
  {
    title: "Scriptures",
    icon: BookOpen,
    links: [
      { href: "/quran", label: "Quran" },
      { href: "/hadith", label: "Hadith" },
      { href: "/ibadat", label: "Ibadat" },
    ],
  },
  {
    title: "Figures",
    icon: Users,
    links: [
      { href: "/prophets/genealogy", label: "Prophets" },
      { href: "/ahl-al-bayt", label: "Ahl al-Bayt" },
      { href: "/sahaba", label: "Sahaba Karam" },
    ],
  },
  {
    title: "Explore",
    icon: Compass,
    links: [
      { href: "/explore", label: "Explore & Learn" },
      { href: "/research", label: "Research" },
      { href: "/chat", label: "AI Scholar" },
    ],
  },
];

export function Footer({ compact }: { compact?: boolean }) {
  return (
    <footer
      lang="en"
      className={cn(
        "mt-auto w-full shrink-0 border-t border-border/60 bg-gradient-to-b from-muted/25 to-background pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-theme dark:border-white/10 dark:from-background dark:to-background/95",
        compact ? "pt-5 sm:pt-6" : "pt-10 sm:pt-12"
      )}
    >
      <Container maxWidth="2xl">
        <div
          className={cn(
            footerPanel,
            compact ? "p-5 sm:p-6" : "p-6 sm:p-8 lg:p-10"
          )}
        >
          <div
            className={cn(
              "grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
              compact ? "gap-8 sm:gap-6 lg:gap-8" : "gap-10 lg:gap-10"
            )}
          >
            {/* Brand */}
            <div className="space-y-4 sm:col-span-2 md:col-span-3 lg:col-span-1 lg:max-w-sm">
              <Link
                href="/"
                className="inline-flex max-w-full items-center gap-2 transition-opacity hover:opacity-90 sm:gap-2.5"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary dark:bg-primary/15 sm:h-9 sm:w-9"
                  aria-hidden
                >
                  <BookOpen className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 font-serif text-[0.9375rem] font-semibold leading-snug tracking-wide sm:text-lg">
                  <span className="text-primary">Quran</span>
                  <span className="text-muted-foreground"> & </span>
                  <span className="text-primary">Hadith</span>
                </span>
              </Link>
              {!compact && (
                <p className="max-w-sm text-pretty leading-relaxed text-muted-foreground sm:text-[0.9375rem]">
                  Read scripture, explore connections, and ask questions — answers grounded in cited
                  sources.
                </p>
              )}
              {compact && (
                <p className="max-w-sm text-pretty text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Scripture, connections & AI — cited sources.
                </p>
              )}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                <span>Powered by AI</span>
              </div>
            </div>

            {sections.map((section, i) => {
              const Icon = section.icon;
              const isLast = i === sections.length - 1;
              return (
                <nav
                  key={section.title}
                  aria-label={section.title}
                  className={cn(
                    isLast && "sm:col-span-2 md:col-span-1 lg:col-span-1"
                  )}
                >
                  <p className="mb-4 flex items-center gap-2 border-l-2 border-primary/35 pl-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-primary/80" aria-hidden />
                    {section.title}
                  </p>
                  <ul className="space-y-1">
                    {section.links.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} className={linkClass}>
                          <span>{link.label}</span>
                          <ChevronRight
                            className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-60"
                            aria-hidden
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              );
            })}
          </div>

          {!compact && (
            <div className="mt-10 flex flex-col gap-4 rounded-xl border border-primary/15 bg-primary/[0.06] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4 dark:border-primary/20 dark:bg-primary/[0.07]">
              <p className="text-center text-sm text-muted-foreground sm:text-left">
                <span className="font-medium text-foreground">Ask with confidence.</span> Cited answers
                from retrieved Quran &amp; Hadith context — not generic search.
              </p>
              <Button
                asChild
                size="sm"
                className="shrink-0 rounded-full shadow-sm"
              >
                <Link href="/chat" className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  Open - AI Scholar
                </Link>
              </Button>
            </div>
          )}

          <Separator
            className={cn(
              "bg-border/80 dark:bg-white/10",
              compact ? "my-5 sm:my-6" : "my-8 sm:my-10"
            )}
          />

          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            © {new Date().getFullYear()} Quran &amp; Hadith Platform. Educational use.
          </p>
        </div>
      </Container>
    </footer>
  );
}
