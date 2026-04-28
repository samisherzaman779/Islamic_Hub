"use client";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Quote } from "lucide-react";

interface QuoteCardProps {
  text: string;
  source?: string;
  className?: string;
}

export function QuoteCard({ text, source, className }: QuoteCardProps) {
  return (
    <Card
      className={cn(
        "border-l-4 border-l-primary bg-muted/30 dark:bg-muted/10 overflow-hidden",
        className
      )}
    >
      <CardContent className="pt-4 pb-4 px-4 sm:pt-6 sm:px-6 sm:pb-6">
        <Quote className="mb-2 h-6 w-6 sm:h-8 sm:w-8 text-primary/50 shrink-0" aria-hidden />
        <blockquote className="translation-readable text-base sm:text-lg italic break-words">
          &ldquo;{text}&rdquo;
        </blockquote>
        {source && (
          <cite className="mt-2 sm:mt-3 block text-xs sm:text-sm text-muted-foreground not-italic break-words">
            — {source}
          </cite>
        )}
      </CardContent>
    </Card>
  );
}
