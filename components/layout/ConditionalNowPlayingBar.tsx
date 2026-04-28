"use client";

import { usePathname } from "next/navigation";
import { NowPlayingBar } from "@/components/audio/NowPlayingBar";

const NO_BAR = new Set(["/login", "/register"]);

export function ConditionalNowPlayingBar() {
  const pathname = usePathname() ?? "";
  if (NO_BAR.has(pathname)) {
    return null;
  }
  return <NowPlayingBar />;
}
