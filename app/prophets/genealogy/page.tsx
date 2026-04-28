"use client";

import { useEffect, useState } from "react";
import { Container } from "@/components/layout/Container";
import { GenealogyFlow } from "@/components/genealogy/GenealogyFlow";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, GitBranch, Users } from "lucide-react";
import { MUHAMMAD_EN } from "@/lib/islamic/salawat";

const PROPHET_IDS = [
  "adam", "idris", "nuh", "hud", "salih", "ibrahim", "lut", "ismail", "ishaq",
  "yaqub", "yusuf", "ayyub", "shuayb", "musa", "harun", "dhul-kifl", "dawud",
  "sulayman", "ilyas", "alyasa", "yunus", "zakariya", "yahya", "isa", "prophet-muhammad",
];

const PROPHET_NAMES: Record<string, string> = {
  adam: "Adam", idris: "Idris", nuh: "Nuh", hud: "Hud", salih: "Salih",
  ibrahim: "Ibrahim", lut: "Lut", ismail: "Isma'il", ishaq: "Ishaq",
  yaqub: "Yaqub", yusuf: "Yusuf", ayyub: "Ayyub", shuayb: "Shu'ayb",
  musa: "Musa", harun: "Harun", "dhul-kifl": "Dhu'l-Kifl", dawud: "Dawud",
  sulayman: "Sulayman", ilyas: "Ilyas", alyasa: "Alyasa'", yunus: "Yunus",
  zakariya: "Zakariya", yahya: "Yahya", isa: "Isa", "prophet-muhammad": MUHAMMAD_EN,
};

export default function ProphetsGenealogyPage() {
  const [hasFamilies, setHasFamilies] = useState(false);

  useEffect(() => {
    fetch("/api/genealogy/families")
      .then((r) => r.json())
      .then((d) => setHasFamilies(!!d.families))
      .catch(() => setHasFamilies(false));
  }, []);

  return (
    <Container maxWidth="2xl" className="py-4 sm:py-6">
      <div className="mb-4 sm:mb-6 flex flex-col gap-4">
        <div>
          <Link href="/explore" className="inline-block mb-2">
            <Button variant="ghost" size="sm" className="gap-2 -ml-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Explore
            </Button>
          </Link>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold flex items-center gap-2 flex-wrap">
            <GitBranch className="h-6 w-6 sm:h-8 sm:w-8 text-primary shrink-0" />
            Prophets Genealogy
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Interactive family tree of the 25 prophets. Click a prophet below to view their detailed family (parents, spouses, children), or explore the full tree.
          </p>
        </div>

        {hasFamilies && (
          <div>
            <h2 className="text-xs sm:text-sm font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              View family by prophet
            </h2>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {PROPHET_IDS.map((id) => (
                <Link key={id} href={`/prophets/genealogy/${id}`}>
                  <Button variant="outline" size="sm" className="h-7 sm:h-8 text-xs sm:text-sm px-2 sm:px-3">
                    {PROPHET_NAMES[id] ?? id}
                  </Button>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <GenealogyFlow />
    </Container>
  );
}
