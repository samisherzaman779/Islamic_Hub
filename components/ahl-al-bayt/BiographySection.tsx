"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";

interface BiographySectionProps {
  title?: string;
  content: string;
  className?: string;
  /** When true (default), append ﷺ after the Prophet’s name in English/Urdu/Arabic copy. */
  honorSalawat?: boolean;
}

export function BiographySection({
  title = "Biography",
  content,
  className,
  honorSalawat = true,
}: BiographySectionProps) {
  const display = honorSalawat ? honorProphetMuhammadFull(content) : content;
  return (
    <Card className={cn("border-primary/20 dark:border-primary/30 overflow-hidden min-w-0 w-full", className)}>
      <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
        <h2 className="text-base sm:text-xl font-semibold">{title}</h2>
      </CardHeader>
      <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0">
        <p className="translation-readable text-sm sm:text-base text-muted-foreground whitespace-pre-line break-words">
          {display}
        </p>
      </CardContent>
    </Card>
  );
}
