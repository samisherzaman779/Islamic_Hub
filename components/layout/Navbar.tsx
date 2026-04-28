"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import type { LucideIcon } from "lucide-react";
import {
  BookMarked,
  BookOpen,
  ChevronDown,
  Compass,
  Crown,
  Heart,
  Home,
  Landmark,
  Menu,
  Microscope,
  ScrollText,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { TranslationToggle } from "@/components/TranslationToggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Container } from "@/components/layout/Container";
import { cn } from "@/lib/utils";

const scripturesItems = [
  { href: "/quran", label: "Quran", icon: BookOpen },
  { href: "/hadith", label: "Hadith", icon: ScrollText },
  { href: "/ibadat", label: "Ibadat", icon: BookMarked },
  { href: "/history", label: "History", icon: Landmark },
];

const figuresItems = [
  { href: "/prophets/genealogy", label: "Prophets", icon: Crown },
  { href: "/ahl-al-bayt", label: "Ahl al-Bayt", icon: Heart },
  { href: "/sahaba", label: "Sahaba Karam", icon: Users },
];

const exploreItems = [
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/research", label: "Research", icon: Microscope },
  { href: "/chat", label: "AI Scholar", icon: Sparkles },
];

/** Uppercase nav; tighter at lg–xl so one row fits without wrapping */
const pillNavLink =
  "whitespace-nowrap rounded-full px-2 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors sm:px-2.5 sm:text-[11px] sm:tracking-[0.12em] lg:px-1.5 lg:text-[10px] lg:tracking-[0.08em] xl:px-2.5 xl:text-xs xl:tracking-[0.12em]";

function NavLink({
  href,
  label,
  pathname,
}: {
  href: string;
  label: string;
  pathname: string;
}) {
  const isActive =
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={cn(
        pillNavLink,
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        isActive
          ? "text-primary"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {label}
    </Link>
  );
}

const HOVER_DELAY = 120;

function NavDropdown({
  label,
  compactLabel,
  items,
  pathname,
}: {
  label: string;
  /** Shown from lg until xl so the bar stays one row on laptop widths */
  compactLabel?: string;
  items: { href: string; label: string; icon?: LucideIcon }[];
  pathname: string;
}) {
  const [open, setOpen] = useState(false);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimeout = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    clearCloseTimeout();
    closeTimeoutRef.current = setTimeout(() => setOpen(false), HOVER_DELAY);
  }, [clearCloseTimeout]);

  const handleOpen = useCallback(() => {
    clearCloseTimeout();
    setOpen(true);
  }, [clearCloseTimeout]);

  const isActive = items.some(
    (i) => pathname === i.href || pathname.startsWith(i.href + "/")
  );

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={compactLabel ? label : undefined}
          className={cn(
            pillNavLink,
            "inline-flex max-w-full items-center gap-0.5 outline-none",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            isActive
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
          onMouseEnter={handleOpen}
          onMouseLeave={scheduleClose}
        >
          <span className="min-w-0 truncate">
            {compactLabel ? (
              <>
                <span className="xl:hidden">{compactLabel}</span>
                <span className="hidden xl:inline">{label}</span>
              </>
            ) : (
              label
            )}
          </span>
          <ChevronDown className="h-3 w-3 shrink-0 opacity-60 sm:h-3.5 sm:w-3.5" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="min-w-[12rem] border-border/80 dark:border-white/10 dark:bg-popover/95 dark:backdrop-blur-md"
        onMouseEnter={handleOpen}
        onMouseLeave={scheduleClose}
      >
        {items.map((item) => (
          <DropdownMenuItem key={item.href} asChild className="cursor-pointer">
            <Link href={item.href}>{item.label}</Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NavLinks({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav
      className={cn(
        "flex flex-nowrap items-center justify-center gap-x-0.5 sm:gap-x-1 lg:gap-x-0.5 xl:gap-x-2 2xl:gap-x-3",
        className
      )}
      aria-label="Primary"
    >
      <NavLink href="/" label="Home" pathname={pathname} />
      <NavDropdown label="Scriptures" items={scripturesItems} pathname={pathname} />
      <NavDropdown
        label="Figures & Companions"
        compactLabel="Figures"
        items={figuresItems}
        pathname={pathname}
      />
      <NavDropdown
        label="Explore & Learn"
        compactLabel="Explore"
        items={exploreItems}
        pathname={pathname}
      />
    </nav>
  );
}

function MobileNavSection({
  title,
  items,
  onNavigate,
}: {
  title: string;
  items: { href: string; label: string; icon: LucideIcon }[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <div className="rounded-2xl border border-border/50 bg-muted/25 p-3 shadow-sm dark:border-white/[0.08] dark:bg-white/[0.04]">
      <p className="mb-2.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
        <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary)/0.6)]" aria-hidden />
        {title}
      </p>
      <ul className="flex flex-col gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isAI = item.href === "/chat";
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex min-h-[48px] items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-all active:scale-[0.99]",
                  isAI &&
                    "bg-primary/12 text-primary ring-1 ring-primary/25 hover:bg-primary/18 dark:bg-primary/15 dark:hover:bg-primary/22",
                  !isAI &&
                    "text-foreground/95 hover:bg-background/90 hover:text-primary dark:hover:bg-white/[0.07]",
                  isActive && !isAI && "bg-primary/8 text-primary"
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    isAI
                      ? "bg-primary/20 text-primary"
                      : "bg-background/80 text-primary/90 dark:bg-black/20 dark:text-primary"
                  )}
                  aria-hidden
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const sheetClass =
  "flex h-full w-[min(100vw-0.5rem,22rem)] flex-col border-l border-border/60 bg-gradient-to-b from-background via-background to-muted/40 p-0 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:to-primary/[0.07]";

function MobileNavHomeLink({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const active = pathname === "/";
  return (
    <Link
      href="/"
      onClick={onNavigate}
      className={cn(
        "flex min-h-[52px] items-center gap-3 rounded-2xl border border-border/50 bg-gradient-to-r from-primary/[0.09] to-transparent px-4 py-3 transition-all hover:from-primary/[0.14] active:scale-[0.99] dark:border-white/[0.08] dark:from-primary/15",
        active && "ring-1 ring-primary/35"
      )}
    >
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary dark:bg-primary/25"
        aria-hidden
      >
        <Home className="h-5 w-5" strokeWidth={1.85} />
      </span>
      <span className="text-base font-semibold text-foreground">Home</span>
    </Link>
  );
}

function MobileNavSheet({
  includeLanguageInSheet,
}: {
  /** Narrow phones: language moves into the sheet so the top bar stays clean */
  includeLanguageInSheet?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const accountHref = status === "loading" ? "/login" : session ? "/account" : "/login";
  const accountLabel = session ? "Account" : "Sign in";

  const closeSheet = useCallback(() => setOpen(false), []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 shrink-0 touch-manipulation text-foreground hover:bg-muted"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className={sheetClass}>
        <div className="relative overflow-hidden border-b border-border/50 px-4 pb-5 pt-6 dark:border-white/10">
          <div
            className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-primary/15 blur-3xl dark:bg-primary/20"
            aria-hidden
          />
          <div className="relative pr-11 sm:pr-12">
            <SheetTitle className="text-left font-serif text-xl font-semibold tracking-tight text-foreground">
              Menu
            </SheetTitle>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Browse scriptures, people &amp; tools
            </p>
            <div className="mt-4 flex flex-wrap items-stretch gap-2.5">
              <div
                className="inline-flex min-h-[44px] flex-1 items-center justify-between gap-3 rounded-2xl border border-primary/35 bg-gradient-to-r from-primary/12 via-primary/8 to-transparent px-3 py-2 shadow-sm ring-1 ring-primary/15 dark:from-primary/20 dark:via-primary/12 dark:ring-primary/25 sm:min-w-0 sm:flex-initial sm:px-3.5"
                role="group"
                aria-label="Theme appearance"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary">Theme</span>
                  <span className="text-[11px] text-muted-foreground">Light or dark</span>
                </div>
                <ThemeToggle className="h-9 w-9 shrink-0 touch-manipulation bg-background/60 text-primary hover:bg-primary/15 dark:bg-black/30 dark:hover:bg-primary/25" />
              </div>
              <Link
                href={accountHref}
                onClick={closeSheet}
                className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center gap-2 rounded-2xl border border-border/70 bg-muted/40 px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary dark:border-white/10 dark:bg-white/[0.06] dark:hover:bg-primary/15 sm:flex-initial"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary dark:bg-primary/25">
                  <UserRound className="h-[18px] w-[18px]" strokeWidth={1.85} aria-hidden />
                </span>
                <span className="hidden min-[340px]:inline">{accountLabel}</span>
              </Link>
            </div>
          </div>
          {includeLanguageInSheet && (
            <div className="relative mt-5 rounded-xl border border-border/50 bg-muted/30 p-3 dark:border-white/10 dark:bg-white/[0.04]">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Language
              </p>
              <TranslationToggle fullWidth />
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto overscroll-contain px-3 py-4 sm:px-4">
          <nav className="flex flex-col gap-4">
            <MobileNavHomeLink onNavigate={closeSheet} />
            <MobileNavSection
              title="Scriptures"
              items={scripturesItems}
              onNavigate={closeSheet}
            />
            <MobileNavSection
              title="Figures & Companions"
              items={figuresItems}
              onNavigate={closeSheet}
            />
            <MobileNavSection
              title="Explore & Learn"
              items={exploreItems}
              onNavigate={closeSheet}
            />
          </nav>
          <div className="mt-6 space-y-2 border-t border-border/50 pt-6 dark:border-white/10">
            <p className="px-1 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Quick chat
            </p>
            <Link href="/chat" className="block" onClick={closeSheet}>
              <Button
                className="h-12 w-full gap-2 border border-primary/40 bg-primary text-base font-semibold text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary/90 dark:shadow-primary/25"
                size="lg"
              >
                <Sparkles className="h-5 w-5" aria-hidden />
                Ask AI Scholar
              </Button>
            </Link>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Rounded routing bar only: `--navbar-pill` / `--navbar-pill-border` (globals.css).
 * Outer `<header>` is `sticky` + `bg-background` (same as page — no separate strip hue).
 * Sticky on the outer wrapper keeps the bar in view; inner stays the only tinted surface.
 */
const navPill =
  "relative z-50 flex w-full min-w-0 items-center justify-between gap-2 rounded-full border border-[color:var(--navbar-pill-border)] bg-[var(--navbar-pill)] px-2.5 py-2 text-foreground shadow-md backdrop-blur-md sm:gap-2 sm:px-4 sm:py-2.5 lg:gap-1.5 lg:px-3 xl:gap-3 xl:px-5 " +
  "dark:shadow-[0_8px_32px_rgba(0,0,0,0.35)]";

/** Filled primary CTA — distinct from neutral nav controls */
const askAiCta =
  "h-9 gap-1.5 rounded-full border border-primary/35 bg-primary px-3.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 sm:px-4 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45";

export function Navbar() {
  const { data: session, status } = useSession();
  const accountHref = status === "loading" ? "/login" : session ? "/account" : "/login";
  const accountLabel = session ? "Account" : "Sign in";

  return (
    <header className="sticky top-0 z-40 w-full shrink-0 bg-background">
      <Container maxWidth="2xl" className="px-4 py-3 sm:px-6 sm:py-3.5 lg:px-8">
        <div className={navPill}>
          {/* Brand */}
          <Link
            href="/"
            className="group flex min-w-0 max-w-[min(100%,11rem)] flex-1 items-center gap-2 transition-opacity hover:opacity-90 sm:max-w-[min(100%,13rem)] sm:gap-2.5 md:flex-none md:max-w-none lg:max-w-[min(100%,12rem)] lg:gap-2 xl:max-w-none xl:gap-3"
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary dark:bg-primary/15 sm:h-9 sm:w-9"
              aria-hidden
            >
              <BookOpen className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 truncate font-serif text-[0.9375rem] font-semibold leading-snug tracking-wide sm:text-lg">
              <span className="text-primary">Quran</span>
              <span className="text-muted-foreground"> & </span>
              <span className="text-primary">Hadith</span>
            </span>
          </Link>

          {/* Desktop — centered nav (single row; scroll if an edge case still overflows) */}
          <div className="hidden min-h-[2.5rem] min-w-0 flex-1 items-center justify-center overflow-x-auto overflow-y-visible px-0.5 scrollbar-hide lg:flex">
            <NavLinks className="min-w-max" />
          </div>

          {/* Desktop — utilities */}
          <div className="hidden shrink-0 items-center gap-1.5 lg:flex xl:gap-2.5 2xl:gap-3">
            <TranslationToggle className="shadow-none" />
            <Link href="/chat" className="shrink-0">
              <Button size="sm" className={askAiCta}>
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
                Ask AI
              </Button>
            </Link>
            <Link
              href={accountHref}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label={accountLabel}
            >
              <UserRound className="h-5 w-5" strokeWidth={1.75} />
            </Link>
            <ThemeToggle className="h-9 w-9 shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground" />
          </div>

          {/* Tablet — CTA + sheet */}
          <div className="hidden items-center gap-1.5 md:flex lg:hidden">
            <TranslationToggle className="shadow-none" />
            <Link href="/chat">
              <Button size="sm" className={cn(askAiCta, "px-2.5 sm:px-3.5")} aria-label="Ask AI">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                <span className="hidden sm:inline">Ask AI</span>
              </Button>
            </Link>
            <MobileNavSheet includeLanguageInSheet={false} />
          </div>

          {/* Mobile — language + menu only; account is inside the sheet (user icon not in top bar) */}
          <div className="flex min-w-0 shrink-0 items-center gap-0.5 sm:gap-1 md:hidden">
            <TranslationToggle compact className="shadow-none" />
            <MobileNavSheet includeLanguageInSheet={false} />
          </div>
        </div>
      </Container>
    </header>
  );
}
