"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { SahabiRelations } from "@/types/sahaba";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";

interface RelationsSectionProps {
  relations?: SahabiRelations | null;
  className?: string;
}

const LABELS: Record<string, string> = {
  father: "Father",
  mother: "Mother",
  spouse: "Spouse",
  wife: "Wife",
  wives: "Wives",
  children: "Children",
  daughter: "Daughter",
  son: "Son",
  sons: "Sons",
  companions: "Companions",
  teacher: "Teacher",
  successor: "Successor",
  father_in_law: "Father-in-law",
};

function formatValue(val: unknown): string {
  if (Array.isArray(val)) return val.join(", ");
  return String(val ?? "");
}

export function RelationsSection({ relations, className }: RelationsSectionProps) {
  if (!relations || Object.keys(relations).length === 0) {
    return (
      <Card
        className={cn(
          "border-primary/20 dark:border-primary/30 overflow-hidden",
          className
        )}
      >
        <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
          <h2 className="text-base sm:text-lg font-semibold">Relationships</h2>
        </CardHeader>
        <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0">
          <p className="text-sm text-muted-foreground">
            No relationship data available for this companion.
          </p>
        </CardContent>
      </Card>
    );
  }

  const entries = Object.entries(relations).filter(
    ([_, v]) => v != null && (Array.isArray(v) ? v.length > 0 : String(v).trim())
  );

  return (
    <Card
      className={cn(
        "border-primary/20 dark:border-primary/30 overflow-hidden",
        className
      )}
    >
      <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
        <h2 className="text-base sm:text-lg font-semibold">Relationships</h2>
      </CardHeader>
      <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0">
        <dl className="space-y-3">
          {entries.map(([key, val]) => (
            <div key={key} className="min-w-0 break-words">
              <dt className="font-medium text-sm">{LABELS[key] ?? key}</dt>
              <dd className="text-sm text-muted-foreground mt-0.5">
                {honorProphetMuhammadFull(formatValue(val))}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
