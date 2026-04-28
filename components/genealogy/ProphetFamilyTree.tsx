"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Users, User, Heart, Baby, GitBranch, ChevronRight } from "lucide-react";
import { FamilyTreeFlow } from "./FamilyTreeFlow";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";

interface FamilyMember {
  id?: string;
  name: string;
  arabic?: string;
  relation?: string;
  type?: string;
  mother?: string;
  note?: string;
}

interface ProphetFamily {
  prophetId: string;
  prophetName: string;
  arabic?: string;
  parents: FamilyMember[];
  spouses: FamilyMember[];
  children: FamilyMember[];
  siblings: FamilyMember[];
  note?: string;
}

export function ProphetFamilyTree({ prophetId }: { prophetId: string }) {
  const [family, setFamily] = useState<ProphetFamily | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/genealogy/families/${encodeURIComponent(prophetId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setFamily)
      .catch(() => setFamily(null))
      .finally(() => setLoading(false));
  }, [prophetId]);

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 bg-muted rounded" />
        <div className="h-32 bg-muted rounded" />
      </div>
    );
  }

  if (!family) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Family tree not available for this prophet.
        </CardContent>
      </Card>
    );
  }

  const PROPHET_IDS = new Set([
    "adam", "idris", "nuh", "hud", "salih", "ibrahim", "lut", "ismail", "ishaq",
    "yaqub", "yusuf", "ayyub", "shuayb", "musa", "harun", "dhul-kifl", "dawud",
    "sulayman", "ilyas", "alyasa", "yunus", "zakariya", "yahya", "isa", "prophet-muhammad",
  ]);

  const MemberCard = ({
    member,
    variant = "default",
  }: {
    member: FamilyMember;
    variant?: "prophet" | "default";
  }) => {
    const href = member.id && PROPHET_IDS.has(member.id) ? `/entity/${member.id}` : undefined;
    const card = (
      <Card
        className={`transition-colors hover:border-primary/50 ${
          variant === "prophet"
            ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
            : "bg-card"
        }`}
      >
        <CardContent className="p-2.5 sm:p-3">
          <div className="font-medium text-xs sm:text-sm truncate">
            {honorProphetMuhammadFull(member.name)}
          </div>
          {member.arabic && (
            <div dir="rtl" lang="ar" className="font-arabic text-xs text-muted-foreground">
              {honorProphetMuhammadFull(member.arabic)}
            </div>
          )}
          {member.relation && (
            <Badge variant="outline" className="mt-1 text-[10px]">
              {honorProphetMuhammadFull(member.relation)}
            </Badge>
          )}
          {member.note && (
            <p className="text-[10px] text-muted-foreground mt-1">
              {honorProphetMuhammadFull(member.note)}
            </p>
          )}
        </CardContent>
      </Card>
    );
    return href ? (
      <Link href={href} className={variant === "prophet" ? "" : "block"}>
        {card}
      </Link>
    ) : (
      <div className={variant === "prophet" ? "" : "block"}>{card}</div>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground min-w-0 overflow-hidden">
        <Link href="/prophets/genealogy" className="hover:text-primary shrink-0">
          Genealogy
        </Link>
        <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
        <span className="text-foreground font-medium truncate">
          {honorProphetMuhammadFull(family.prophetName)}
        </span>
      </div>

      <div>
        <h2 className="text-xs sm:text-sm font-medium mb-2">Interactive Tree (with proper connectivity)</h2>
        <FamilyTreeFlow prophetId={prophetId} />
      </div>

      <Card className="border-primary/30">
        <CardHeader className="p-4 sm:p-6 pb-2">
          <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2 flex-wrap">
            <GitBranch className="h-4 w-4 sm:h-5 sm:w-5 text-primary shrink-0" />
            Family Tree of {honorProphetMuhammadFull(family.prophetName)}
          </h2>
          {family.arabic && (
            <p dir="rtl" lang="ar" className="font-arabic text-muted-foreground">
              {honorProphetMuhammadFull(family.arabic)}
            </p>
          )}
          {family.note && (
            <p className="text-sm text-muted-foreground">
              {honorProphetMuhammadFull(family.note)}
            </p>
          )}
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6 pt-0">
          {/* Prophet (center) */}
          <div>
            <h3 className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <User className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
              Prophet
            </h3>
            <MemberCard
              member={{
                name: family.prophetName,
                arabic: family.arabic,
                relation: "Prophet",
              }}
              variant="prophet"
            />
          </div>

          {/* Parents */}
          {family.parents.length > 0 && (
            <div>
              <h3 className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Users className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                Parents
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2">
                {family.parents.map((p, i) => (
                  <div key={i} className="min-w-0">
                    <MemberCard member={p} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Spouses */}
          {family.spouses.length > 0 && (
            <div>
              <h3 className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Heart className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                Spouses
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2">
                {family.spouses.map((s, i) => (
                  <div key={i} className="min-w-0">
                    <MemberCard member={s} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Children */}
          {family.children.length > 0 && (
            <div>
              <h3 className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Baby className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                Children
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2">
                {family.children.map((c, i) => (
                  <div key={i} className="min-w-0">
                    <MemberCard member={c} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Siblings */}
          {family.siblings.length > 0 && (
            <div>
              <h3 className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <GitBranch className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                Siblings
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2">
                {family.siblings.map((s, i) => (
                  <div key={i} className="min-w-0">
                    <MemberCard member={s} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
