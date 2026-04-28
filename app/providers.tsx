"use client";

import { AuthSessionProvider } from "@/components/auth/SessionProvider";
import { ThemeProvider } from "@/components/theme-provider";
import { TranslationProvider } from "@/contexts/TranslationContext";
import { ConditionalAppHeader } from "@/components/layout/ConditionalAppHeader";
import { ConditionalNowPlayingBar } from "@/components/layout/ConditionalNowPlayingBar";
import { PageTransition } from "@/components/layout/PageTransition";
import { NavigationLoadingProvider } from "@/components/layout/NavigationLoadingProvider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthSessionProvider>
        <TranslationProvider>
          <NavigationLoadingProvider>
            {/* minmax(0,1fr): middle row can shrink so inner overflow-y-auto gets a real height (plain 1fr = minmax(auto,1fr) and breaks wheel scroll) */}
            <div className="grid h-dvh max-h-dvh min-h-0 w-full grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden">
              <ConditionalAppHeader />
              <main className="flex min-h-0 min-w-0 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]">
                <PageTransition>{children}</PageTransition>
              </main>
              <ConditionalNowPlayingBar />
            </div>
          </NavigationLoadingProvider>
        </TranslationProvider>
      </AuthSessionProvider>
    </ThemeProvider>
  );
}
