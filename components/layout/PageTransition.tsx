"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Footer } from "@/components/layout/Footer";

/**
 * `/explore`: full-height view — inner column scrolls; no document footer (app-style).
 * Other routes: scroll includes page content then Footer (footer is not viewport-docked).
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isExplore = pathname?.startsWith("/explore");
  const isResearch = pathname?.startsWith("/research");
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isChat = pathname === "/chat";

  /**
   * Research: first block is min-h-full of `main` so the explorer fills the viewport row; Footer is a sibling below.
   * User scrolls `main` to reach the footer — not visible on first paint.
   */
  if (isAuthPage) {
    return (
      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col">
        <motion.div
          key={pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="flex min-h-0 min-w-0 w-full flex-1 flex-col"
        >
          {children}
        </motion.div>
      </div>
    );
  }

  if (isResearch) {
    return (
      <>
        <div className="flex min-h-full min-w-0 w-full flex-col overflow-hidden">
          <motion.div
            key={pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
          >
            {children}
          </motion.div>
        </div>
        <div className="w-full shrink-0">
          <Footer compact />
        </div>
      </>
    );
  }

  if (isExplore) {
    return (
      <motion.div
        key={pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-x-hidden overscroll-y-contain [-webkit-overflow-scrolling:touch] touch-pan-y max-lg:overflow-y-auto lg:overflow-y-hidden"
      >
        {children}
      </motion.div>
    );
  }

  /**
   * /chat: one scroll surface only (the thread inside the page). A second overflow + Footer
   * here was fighting the app `main` scroll and made scrollIntoView jump; global Footer omitted
   * so the composer can stay docked to the row above the now-playing bar.
   */
  if (isChat) {
    return (
      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
        <motion.div
          key={pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="flex min-h-0 min-w-0 w-full flex-1 flex-col"
        >
          {children}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-y-auto overscroll-y-contain [scrollbar-gutter:stable] touch-pan-y">
      <motion.div
        key={pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="flex w-full min-w-0 flex-shrink-0 flex-col"
      >
        {children}
      </motion.div>
      <Footer />
    </div>
  );
}
