"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";

type NavLoadCtx = { startNavigation: () => void; endNavigation: () => void };

const NavigationLoadContext = createContext<NavLoadCtx | null>(null);

function normalizePath(u: { pathname: string; search: string }): string {
  return u.pathname + (u.search || "");
}

export function useNavigationLoading(): NavLoadCtx {
  const c = useContext(NavigationLoadContext);
  if (c) return c;
  return {
    startNavigation: () => {},
    endNavigation: () => {},
  };
}

/** `router.push` / `replace` do not trigger the link listener — use this where you navigate in code. */
export function useProgrammaticNavigation() {
  const r = useRouter();
  const { startNavigation } = useNavigationLoading();
  return {
    push: (href: string, opts?: Parameters<ReturnType<typeof useRouter>["push"]>[1]) => {
      startNavigation();
      r.push(href, opts);
    },
    replace: (href: string, opts?: Parameters<ReturnType<typeof useRouter>["replace"]>[1]) => {
      startNavigation();
      r.replace(href, opts);
    },
    back: r.back,
    forward: r.forward,
    refresh: r.refresh,
    prefetch: r.prefetch,
  };
}

function NavigationLoaderContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const maxTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deferredLoaderId = useRef<number | null>(null);

  /**
   * Do not use `useSearchParams()` here: it suspends the subtree until CSR is ready, and because
   * this component wraps the whole app inside `<Suspense fallback={null}>`, the **main page
   * would not render** (blank / "stuck loading") on routes like `/history`.
   * Pathname alone is enough to end navigation when the route changes.
   */
  const routeKey = useMemo(() => pathname ?? "", [pathname]);

  const clearMaxTimer = useCallback(() => {
    if (maxTimer.current) {
      clearTimeout(maxTimer.current);
      maxTimer.current = null;
    }
  }, []);

  const endNavigation = useCallback(() => {
    setActive(false);
    clearMaxTimer();
  }, [clearMaxTimer]);

  const startNavigation = useCallback(() => {
    setActive(true);
    clearMaxTimer();
    maxTimer.current = setTimeout(() => {
      setActive(false);
      maxTimer.current = null;
    }, 14_000);
  }, [clearMaxTimer]);

  useEffect(() => {
    setActive(false);
    clearMaxTimer();
  }, [routeKey, clearMaxTimer]);

  useEffect(() => {
    const scheduleDeferredLoader = () => {
      if (deferredLoaderId.current) clearTimeout(deferredLoaderId.current);
      // Defer a tick so the default action / Next.js <Link> (often preventDefault) still runs.
      // Synchronous setState here used to block navigation; pointer-events-none on overlay
      // keeps interaction safe. Do NOT bail on e.defaultPrevented — Link sets it for SPA nav.
      deferredLoaderId.current = window.setTimeout(() => {
        deferredLoaderId.current = null;
        startNavigation();
      }, 0);
    };

    const isInAppNavFromAnchor = (e: Event): boolean => {
      if (e instanceof PointerEvent) {
        if (e.button !== 0) return false;
        if (e.isPrimary === false) return false;
      } else if (e instanceof MouseEvent) {
        if (e.button !== 0) return false;
      } else {
        return false;
      }
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
      const t = e.target;
      if (!(t instanceof Element)) return false;
      const a = t.closest("a[href]");
      if (!a) return false;
      if (a.getAttribute("target") === "_blank" || a.hasAttribute("download")) return false;
      const raw = a.getAttribute("href");
      if (!raw) return false;
      if (raw.startsWith("mailto:") || raw.startsWith("tel:") || raw.startsWith("javascript:"))
        return false;
      let url: URL;
      try {
        url = new URL(raw, window.location.href);
      } catch {
        return false;
      }
      if (url.origin !== window.location.origin) return false;
      const here = new URL(window.location.href);
      const current = normalizePath(here);
      const dest = normalizePath(url);
      return dest !== current;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!isInAppNavFromAnchor(e)) return;
      scheduleDeferredLoader();
    };

    const onClick = (e: MouseEvent) => {
      if (!isInAppNavFromAnchor(e)) return;
      scheduleDeferredLoader();
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("click", onClick, false);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("click", onClick, false);
      if (deferredLoaderId.current) clearTimeout(deferredLoaderId.current);
    };
  }, [startNavigation]);

  const value = useMemo(
    () => ({ startNavigation, endNavigation }),
    [startNavigation, endNavigation]
  );

  return (
    <NavigationLoadContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {active && (
          <motion.div
            key="nav-loader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-none fixed inset-0 z-[200] flex flex-col bg-background/30 backdrop-blur-[2px]"
            role="status"
            aria-live="polite"
            aria-label="Navigating"
          >
            <div className="h-1 w-full overflow-hidden bg-primary/15">
              <div className="h-full w-[30%] animate-nav-indeterminate rounded-r-full bg-gradient-to-r from-primary/50 via-primary to-primary/50 shadow-glow-sm" />
            </div>
            <div className="flex flex-1 items-center justify-center p-4">
              <div className="flex flex-col items-center gap-5 rounded-2xl border border-primary/20 bg-card/90 px-10 py-8 shadow-2xl ring-1 ring-border/50 backdrop-blur-md">
                <div className="relative h-20 w-20">
                  <div
                    className="absolute inset-0 rounded-full opacity-30"
                    style={{
                      background:
                        "conic-gradient(from 0deg, transparent, var(--primary), transparent)",
                    }}
                  />
                  <motion.div
                    className="absolute inset-1 rounded-full border-2 border-primary/25"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                  />
                  <motion.div
                    className="absolute inset-1 rounded-full border-2 border-transparent border-t-primary border-r-primary/50"
                    animate={{ rotate: -360 }}
                    transition={{ duration: 0.75, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                  />
                </div>
                <p className="text-sm font-medium tracking-wide text-foreground/90">Loading</p>
                <p className="max-w-[14rem] text-center text-xs text-muted-foreground">
                  Preparing the next page
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </NavigationLoadContext.Provider>
  );
}

export function NavigationLoadingProvider({ children }: { children: React.ReactNode }) {
  return <NavigationLoaderContent>{children}</NavigationLoaderContent>;
}
