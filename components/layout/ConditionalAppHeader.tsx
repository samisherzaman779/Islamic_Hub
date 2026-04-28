"use client";

import { usePathname } from "next/navigation";
import { AuthShellHeader } from "@/components/layout/AuthShellHeader";
import { Navbar } from "@/components/layout/Navbar";

const AUTH_PATHS = new Set(["/login", "/register"]);

export function ConditionalAppHeader() {
  const pathname = usePathname() ?? "";
  if (AUTH_PATHS.has(pathname)) {
    return <AuthShellHeader />;
  }
  return <Navbar />;
}
