"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Sahabi } from "@/types/sahaba";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";

interface SahabiHeaderProps {
  sahabi: Sahabi;
  className?: string;
}

const categoryLabels: Record<string, string> = {
  khulafa: "Khulafa Rashideen",
  "ashra-mubashra": "Ashra Mubashra",
  narrator: "Major Narrator",
  muhajir: "Muhajir",
  ansar: "Ansar",
  other: "Companion",
};

export function SahabiHeader({ sahabi, className }: SahabiHeaderProps) {
  const categoryLabel = sahabi.category
    ? categoryLabels[sahabi.category] ?? sahabi.category
    : "Companion";

  return (
    <div className={cn("mb-6 sm:mb-10", className)}>
      <Badge variant="default" className="mb-3 sm:mb-4 text-xs">
        {categoryLabel}
      </Badge>
      <h1
        className="font-arabic text-2xl font-bold sm:text-3xl lg:text-4xl break-words"
        dir="rtl"
        lang="ar"
      >
        {honorProphetMuhammadFull(sahabi.arabic)}
      </h1>
      <h2 className="mt-2 text-xl font-bold sm:text-2xl text-foreground break-words">
        {honorProphetMuhammadFull(sahabi.name)}
      </h2>
      <p className="mt-1 text-sm sm:text-base text-muted-foreground break-words">
        {honorProphetMuhammadFull(sahabi.role)}
      </p>
      {sahabi.kunya && (
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Kunya: {honorProphetMuhammadFull(sahabi.kunya)}
        </p>
      )}
      {sahabi.known_for.length > 0 && (
        <p className="mt-3 sm:mt-4 text-sm sm:text-base text-muted-foreground max-w-2xl break-words">
          {sahabi.known_for.length > 0 && (
            <span className="font-medium">Known for: </span>
          )}
          {honorProphetMuhammadFull(sahabi.known_for.slice(0, 3).join(" • "))}
        </p>
      )}
    </div>
  );
}
