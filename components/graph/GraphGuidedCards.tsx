"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Users, Swords, BookOpen, BookMarked, GraduationCap, Sparkles } from "lucide-react";

const EXPLORE_CARDS = [
  { id: "prophet", label: "Prophets", icon: Sparkles, filter: "prophet" },
  { id: "sahabi", label: "Companions", icon: Users, filter: "sahabi" },
  { id: "battle", label: "Battles", icon: Swords, filter: "battle" },
  { id: "hadith", label: "Hadith Narrators", icon: BookOpen, filter: "hadith" },
  { id: "quran", label: "Quran Topics", icon: BookMarked, filter: "quran" },
  { id: "scholar", label: "Islamic Scholars", icon: GraduationCap, filter: "scholar" },
];

interface GraphGuidedCardsProps {
  onSelect: (filter: string) => void;
}

export function GraphGuidedCards({ onSelect }: GraphGuidedCardsProps) {
  return (
    <div className="min-w-0">
      <h3 className="text-xs font-medium text-muted-foreground mb-2 sm:text-sm sm:mb-3">Explore Islamic Knowledge</h3>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2 lg:grid-cols-6">
        {EXPLORE_CARDS.map(({ id, label, icon: Icon, filter }) => (
          <Card
            key={id}
            className="cursor-pointer transition-all hover:border-primary/50 hover:shadow-md hover:scale-[1.02] active:scale-[0.99]"
            onClick={() => onSelect(filter)}
          >
            <CardContent className="p-2.5 flex flex-col items-center gap-1 sm:p-3 sm:gap-1.5">
              <Icon className="h-4 w-4 text-primary sm:h-5 sm:w-5" />
              <span className="text-[11px] font-medium text-center leading-tight sm:text-xs">{label}</span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
