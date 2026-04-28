"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import type { AhlAlBaytPerson } from "@/types/ahl-al-bayt";

interface PersonCardProps {
  person: AhlAlBaytPerson;
  className?: string;
}

export function PersonCard({ person, className }: PersonCardProps) {
  const categoryLabel =
    person.category === "prophet"
      ? "Prophet"
      : person.category === "fatimah"
        ? "Ahl al-Bayt"
        : person.category === "imam"
          ? `Imam ${person.imamNumber ?? ""}`
          : "Prominent";

  return (
    <Link href={`/ahl-al-bayt/${person.id}`}>
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ duration: 0.2 }}
        className={className}
      >
        <Card
          className={cn(
            "h-full transition-all duration-300 hover:shadow-lg min-w-0 overflow-hidden",
            "dark:hover:shadow-glow-sm border-primary/20 dark:border-primary/30"
          )}
        >
          <div className="h-1 w-full bg-gradient-to-r from-transparent via-primary/40 to-transparent rounded-t-xl" />
          <CardContent className="flex flex-col sm:flex-row items-center sm:items-start gap-3 sm:gap-4 p-4 sm:p-6">
            <div
              className={cn(
                "flex h-16 w-16 shrink-0 items-center justify-center rounded-full",
                "bg-primary/15 text-primary font-arabic text-xl font-semibold",
                "ring-2 ring-primary/20"
              )}
              aria-hidden
            >
              {person.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={person.imageUrl}
                  alt=""
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <span dir="rtl" lang="ar">
                  {person.arabic.slice(0, 2)}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start mb-1">
                <Badge variant="default" className="text-xs">
                  {categoryLabel}
                </Badge>
              </div>
              <h3 className="font-semibold text-base sm:text-lg break-words">{person.name}</h3>
              {person.title && (
                <p className="text-sm text-muted-foreground">{person.title}</p>
              )}
              <p className="mt-2 text-xs sm:text-sm text-muted-foreground line-clamp-2 break-words">
                {person.shortDescription}
              </p>
              <div className="mt-3 flex items-center justify-center sm:justify-start gap-1 text-primary text-sm font-medium">
                <span>Learn more</span>
                <ChevronRight className="h-4 w-4" />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </Link>
  );
}
