"use client";

import Link from "next/link";
import { BookOpen, Search, MessageCircle, Library, Users, BookMarked } from "lucide-react";
import { HeroSection } from "@/components/hero/HeroSection";
import { FeatureCard } from "@/components/cards/FeatureCard";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/layout/Container";
import { motion } from "framer-motion";
import { PROPHET_MUHAMMAD_EN } from "@/lib/islamic/salawat";

/** Home marketing copy is English-only (Urdu/English toggle applies to scripture UI elsewhere). */
const homeHero = {
  badgeText: "Verified sources · RAG-backed answers",
  headline: "Explore Quran & Hadith with AI",
  subtext:
    "Use AI to explore the Quran and Hadith with confidence. Every answer is tied to verified sources and cited passages—not generic web search.",
  searchPlaceholder: "Search Quran and Hadith…",
  searchHint:
    "Opens Explore with your query—graph, topics, and unified search in one place.",
  searchButtonLabel: "Search",
  primaryCta: { label: "Ask AI Scholar", href: "/chat" as const },
  secondaryCta: { label: "Start Exploring", href: "/explore" as const },
} as const;

const homeFeaturesIntro = {
  kicker: "One platform",
  title: "Everything in one place",
  body: "Jump into scripture, key figures, or AI-assisted study—each area is built for clarity and quick navigation.",
} as const;

const suggestedQueries = [
  "How do I pray salah?",
  "Patience in the Quran",
  "Rules of zakat",
  "Rewards of charity",
];

const quickActions = [
  {
    icon: BookOpen,
    title: "Quran",
    description: "Read & search 114 Surahs with Urdu translation and mushaf navigation.",
    href: "/quran",
  },
  {
    icon: Library,
    title: "Hadith",
    description: "Browse verified hadith collections with Arabic text and references.",
    href: "/hadith",
  },
  {
    icon: Users,
    title: "Ahl al-Bayt",
    description: `Learn about the household of ${PROPHET_MUHAMMAD_EN}.`,
    href: "/ahl-al-bayt",
  },
  {
    icon: Search,
    title: "Explore",
    description: "Graph, timeline, map & unified search across all knowledge sources.",
    href: "/explore",
  },
  {
    icon: MessageCircle,
    title: "AI Scholar",
    description: "Ask questions and get answers grounded in cited Quran & Hadith chunks.",
    href: "/chat",
  },
];

const stats = [
  { value: "114", label: "Surahs", hint: "Full Quran structure" },
  { value: "6,236", label: "Ayahs", hint: "With Urdu & English" },
  { value: "Verified", label: "Hadith text", hint: "Curated collections" },
];

export default function Home() {
  return (
    <div className="relative">
      {/* Page backdrop: subtle depth without stealing focus */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,oklch(0.55_0.12_165/0.12),transparent_50%)] dark:bg-[radial-gradient(ellipse_100%_60%_at_50%_-10%,oklch(0.55_0.15_165/0.18),transparent_55%)]"
        aria-hidden
      />

      <div className="space-y-20 pb-20 sm:space-y-24 sm:pb-24 lg:space-y-28">
        <Container maxWidth="2xl" className="pt-6 sm:pt-8 lg:pt-10">
          <HeroSection
            badgeText={homeHero.badgeText}
            headline={homeHero.headline}
            subtext={homeHero.subtext}
            searchPlaceholder={homeHero.searchPlaceholder}
            searchHint={homeHero.searchHint}
            searchButtonLabel={homeHero.searchButtonLabel}
            contentDir="ltr"
            contentLang="en"
            primaryCta={homeHero.primaryCta}
            secondaryCta={homeHero.secondaryCta}
          />
        </Container>

        {/* Feature grid */}
        <section aria-labelledby="home-explore-heading">
          <Container maxWidth="2xl">
            <div className="mb-10 max-w-2xl sm:mb-12" lang="en">
              <p className="text-sm font-medium uppercase tracking-wider text-primary">
                {homeFeaturesIntro.kicker}
              </p>
              <h2
                id="home-explore-heading"
                className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
              >
                {homeFeaturesIntro.title}
              </h2>
              <p className="mt-3 text-muted-foreground sm:text-lg">{homeFeaturesIntro.body}</p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {quickActions.map((action, i) => (
                <motion.div
                  key={action.href}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.45, delay: Math.min(i * 0.06, 0.35) }}
                >
                  <FeatureCard
                    icon={action.icon}
                    title={action.title}
                    description={action.description}
                    href={action.href}
                  />
                </motion.div>
              ))}
            </div>

            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="mt-8 text-center text-sm text-muted-foreground"
            >
              Looking for deep research?{" "}
              <Link href="/research" className="font-medium text-primary underline-offset-4 hover:underline">
                Open Research
              </Link>{" "}
              or{" "}
              <Link href="/sahaba" className="font-medium text-primary underline-offset-4 hover:underline">
                Sahaba
              </Link>
              .
            </motion.p>
          </Container>
        </section>

        {/* Stats */}
        <section aria-label="Platform highlights">
          <Container maxWidth="2xl">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="overflow-hidden rounded-2xl border border-border/80 bg-muted/25 shadow-sm dark:border-white/10 dark:bg-muted/20"
            >
              <div className="grid divide-y divide-border/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-white/10">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="flex flex-col items-center gap-1 px-6 py-8 text-center sm:py-10"
                  >
                    <p className="text-3xl font-bold tabular-nums text-primary sm:text-4xl">{stat.value}</p>
                    <p className="text-sm font-semibold text-foreground">{stat.label}</p>
                    <p className="max-w-[12rem] text-xs text-muted-foreground">{stat.hint}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </Container>
        </section>

        {/* AI Scholar CTA */}
        <section aria-labelledby="home-ai-heading">
          <Container maxWidth="2xl">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-b from-primary/[0.06] to-transparent px-5 py-10 sm:px-10 sm:py-12 dark:border-primary/20 dark:from-primary/[0.08]"
            >
              <div className="pointer-events-none absolute -right-16 top-0 h-40 w-40 rounded-full bg-primary/10 blur-3xl" aria-hidden />
              <div className="relative mx-auto max-w-2xl text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary dark:bg-primary/20">
                  <BookMarked className="h-6 w-6" aria-hidden />
                </div>
                <h2 id="home-ai-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Try AI Scholar
                </h2>
                <p className="mt-3 text-muted-foreground sm:text-lg">
                  Tap a sample question — you&apos;ll get a cited answer from retrieved Quran & Hadith context.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-2 sm:gap-3">
                  {suggestedQueries.map((query) => (
                    <Button
                      key={query}
                      variant="outline"
                      size="sm"
                      className="h-auto max-w-full rounded-full border-primary/20 bg-background/70 px-4 py-2.5 text-sm font-normal leading-snug text-foreground backdrop-blur-sm hover:border-primary/40 hover:bg-accent dark:border-white/15"
                      asChild
                    >
                      <Link href={`/chat?q=${encodeURIComponent(query)}`}>{query}</Link>
                    </Button>
                  ))}
                </div>
                <div className="mt-8">
                  <Button asChild size="lg" className="shadow-glow-sm">
                    <Link href="/chat">Open AI Scholar</Link>
                  </Button>
                </div>
              </div>
            </motion.div>
          </Container>
        </section>
      </div>
    </div>
  );
}
