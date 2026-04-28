"use client";

import Link from "next/link";
import {
  BookOpen,
  BookMarked,
  ChevronRight,
  Heart,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Container } from "@/components/layout/Container";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const sections: Array<{
  href: string;
  label: string;
  labelUrdu: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  iconClass: string;
}> = [
  {
    href: "/ibadat/namaz",
    label: "Namaz",
    labelUrdu: "نماز",
    description: "Step-by-step prayer guide — all five daily prayers, postures, and essentials.",
    icon: BookOpen,
    accent:
      "from-primary/[0.12] ring-primary/25 group-hover:border-primary/40 dark:from-primary/[0.14]",
    iconClass: "text-primary",
  },
  {
    href: "/ibadat/kalmas",
    label: "6 Kalmas",
    labelUrdu: "چھ کلمے",
    description: "The six kalimas — Arabic text with meaning for memorization and understanding.",
    icon: Sparkles,
    accent:
      "from-violet-500/[0.1] ring-violet-500/20 group-hover:border-violet-500/35 dark:from-violet-500/[0.12]",
    iconClass: "text-violet-600 dark:text-violet-400",
  },
  {
    href: "/ibadat/duas",
    label: "Duas",
    labelUrdu: "دعائیں",
    description: "Authentic duas for daily life, travel, illness, and protection — with translations.",
    icon: Heart,
    accent:
      "from-rose-500/[0.1] ring-rose-500/20 group-hover:border-rose-500/35 dark:from-rose-500/[0.12]",
    iconClass: "text-rose-600 dark:text-rose-400",
  },
  {
    href: "/ibadat/ayats",
    label: "Important Ayats",
    labelUrdu: "اہم آیات",
    description: "Curated Quranic verses for reflection, memorization, and everyday remembrance.",
    icon: BookMarked,
    accent:
      "from-emerald-500/[0.1] ring-emerald-500/20 group-hover:border-emerald-500/35 dark:from-emerald-500/[0.12]",
    iconClass: "text-emerald-600 dark:text-emerald-400",
  },
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] } },
};

export default function IbadatPage() {
  return (
    <Container maxWidth="2xl" className="pb-16 pt-6 sm:pb-20 sm:pt-8 lg:pt-10">
      {/* Hero — compact on mobile, strong hierarchy */}
      <header className="relative mb-8 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/[0.07] via-transparent to-transparent px-5 py-7 sm:mb-10 sm:px-8 sm:py-9 dark:border-white/10 dark:from-primary/[0.1]">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/15 blur-3xl sm:h-48 sm:w-48"
          aria-hidden
        />
        <div className="relative max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary/90 sm:text-sm">
            Worship & learning
          </p>
          <h1 className="mt-2 text-balance text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
            Ibadat Hub
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-relaxed">
            Learn <span className="text-foreground/90">Namaz</span>,{" "}
            <span className="text-foreground/90">Kalmas</span>,{" "}
            <span className="text-foreground/90">Duas</span>, and important{" "}
            <span className="text-foreground/90">Quranic ayats</span> — structured guides with Arabic,
            transliteration, and Urdu where available.
          </p>
        </div>
      </header>

      {/* Card grid — responsive, readable, modern */}
      <section
        aria-labelledby="ibadat-sections-heading"
        className="rounded-2xl border border-border/60 bg-muted/15 px-3 py-8 dark:border-white/10 dark:bg-muted/10 sm:px-5 sm:py-10 md:px-8"
      >
        <div className="mb-6 sm:mb-8 md:flex md:items-end md:justify-between md:gap-6">
          <div>
            <h2
              id="ibadat-sections-heading"
              className="text-lg font-bold tracking-tight sm:text-xl md:text-2xl"
            >
              Choose a topic
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Open any section below. Each area is designed for both quick reference and deeper study.
            </p>
          </div>
        </div>

        <motion.ul
          className={cn(
            "grid gap-4 sm:gap-5",
            "grid-cols-1 sm:grid-cols-2",
            "xl:grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))]"
          )}
          variants={container}
          initial="hidden"
          animate="show"
        >
          {sections.map((s) => (
            <motion.li key={s.href} variants={item} className="min-w-0">
              <Link
                href={s.href}
                className={cn(
                  "group block h-full rounded-xl outline-none",
                  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                )}
              >
                <Card
                  className={cn(
                    "h-full overflow-hidden border-border/70 transition-all duration-300",
                    "group-hover:-translate-y-0.5 group-hover:border-primary/30 group-hover:shadow-md",
                    "dark:border-white/10 dark:group-hover:border-primary/25 dark:group-hover:shadow-glow-sm"
                  )}
                >
                  <div
                    className={cn(
                      "h-1 w-full bg-gradient-to-r from-transparent via-primary/35 to-transparent opacity-80",
                      "group-hover:via-primary/50"
                    )}
                  />
                  <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={cn(
                          "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 transition-transform duration-300 group-hover:scale-105 sm:h-14 sm:w-14",
                          s.accent
                        )}
                      >
                        <s.icon
                          className={cn("h-6 w-6 sm:h-7 sm:w-7", s.iconClass)}
                          aria-hidden
                        />
                      </div>
                      <ChevronRight
                        className="mt-1 h-5 w-5 shrink-0 text-muted-foreground opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-primary group-hover:opacity-100"
                        aria-hidden
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
                        <h3 className="text-lg font-semibold tracking-tight sm:text-xl">{s.label}</h3>
                        <span
                          className="font-arabic text-base text-muted-foreground sm:text-lg"
                          dir="rtl"
                          lang="ur"
                        >
                          {s.labelUrdu}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-muted-foreground sm:text-[0.9375rem] sm:leading-7">
                        {s.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      </section>
    </Container>
  );
}
