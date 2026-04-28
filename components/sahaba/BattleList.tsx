"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";

interface BattleListProps {
  battles: string[];
  className?: string;
}

export function BattleList({ battles, className }: BattleListProps) {
  if (!battles || battles.length === 0) {
    return (
      <Card
        className={cn(
          "border-primary/20 dark:border-primary/30 overflow-hidden",
          className
        )}
      >
        <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
          <h2 className="text-base sm:text-lg font-semibold">Battles</h2>
        </CardHeader>
        <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0">
          <p className="text-sm text-muted-foreground">
            No battles recorded for this companion.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "border-primary/20 dark:border-primary/30 overflow-hidden",
        className
      )}
    >
      <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
        <h2 className="text-base sm:text-lg font-semibold">Battles Participated</h2>
      </CardHeader>
      <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0">
        <div className="flex flex-wrap gap-2">
          {battles.map((battle) => (
            <Badge
              key={battle}
              variant="secondary"
              className="font-medium"
            >
              {honorProphetMuhammadFull(battle)}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
