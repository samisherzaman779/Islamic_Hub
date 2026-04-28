import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollableProfileTabsList } from "@/components/ui/ScrollableProfileTabsList";
import { SahabiHeader } from "@/components/sahaba/SahabiHeader";
import { BiographySection } from "@/components/ahl-al-bayt/BiographySection";
import { BattleList } from "@/components/sahaba/BattleList";
import { RelationsSection } from "@/components/sahaba/RelationsSection";
import { GraphRelations } from "@/components/sahaba/GraphRelations";
import {
  getSahabiById,
  getSahabiIds,
} from "@/lib/data/sahaba";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const ids = await getSahabiIds();
  return ids.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const sahabi = await getSahabiById(slug);
  if (!sahabi) return { title: "Not Found" };
  const desc = honorProphetMuhammadFull(sahabi.biography).slice(0, 160);
  const titleName = honorProphetMuhammadFull(sahabi.name);
  return {
    title: `${titleName} | Sahaba Karam | Quran & Hadith Platform`,
    description: desc,
    openGraph: {
      title: `${titleName} | Sahaba Karam`,
      description: desc,
    },
  };
}

export default async function SahabiPage({ params }: PageProps) {
  const { slug } = await params;
  const sahabi = await getSahabiById(slug);
  if (!sahabi) notFound();

  return (
    <Container
      maxWidth="2xl"
      className="min-w-0 py-4 sm:py-8 lg:py-10"
    >
      <Link href="/sahaba" className="inline-block mb-4 sm:mb-6">
        <Button variant="ghost" size="sm" className="gap-2 -ml-2">
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Back to Sahaba Karam</span>
          <span className="sm:hidden">Back</span>
        </Button>
      </Link>

      {/* Hero */}
      <SahabiHeader sahabi={sahabi} />

      {/* Graph Relations (Related people, Battles, Hadith) */}
      <GraphRelations
        sahabiId={sahabi.id}
        battles={sahabi.battles}
        hadithNarrated={sahabi.hadith_narrated}
      />

      {/* Basic Info Card */}
      <Card className="mb-6 sm:mb-8 border-primary/20 dark:border-primary/30 overflow-hidden min-w-0 w-full">
        <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
          <h2 className="text-base sm:text-lg font-semibold">Basic Information</h2>
        </CardHeader>
        <CardContent className="space-y-3 px-4 pb-4 sm:px-6 sm:pb-6 pt-0 text-sm sm:text-base min-w-0">
          {sahabi.birth_year && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Birth:</span>{" "}
              <span className="text-muted-foreground">{sahabi.birth_year} CE</span>
            </div>
          )}
          {sahabi.death_year && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Death:</span>{" "}
              <span className="text-muted-foreground">{sahabi.death_year} CE</span>
            </div>
          )}
          {sahabi.tribe && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Tribe:</span>{" "}
              <span className="text-muted-foreground">
                {honorProphetMuhammadFull(sahabi.tribe)}
              </span>
            </div>
          )}
          <div className="min-w-0 break-words">
            <span className="font-medium shrink-0">Role:</span>{" "}
            <span className="text-muted-foreground">
              {honorProphetMuhammadFull(sahabi.role)}
            </span>
          </div>
          {sahabi.hadith_narrated != null && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Hadith narrated:</span>{" "}
              <span className="text-muted-foreground">
                {sahabi.hadith_narrated}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabs: Biography, Battles, Relations */}
      <Tabs defaultValue="biography" className="w-full max-w-full min-w-0">
        <ScrollableProfileTabsList>
          <TabsList className="!mb-4 !flex h-auto w-full min-w-0 max-w-full flex-wrap items-center justify-center gap-1.5 !p-1.5 min-h-0 sm:min-h-9 sm:justify-start sm:gap-1 sm:!p-1">
            <TabsTrigger
              value="biography"
              className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3"
            >
              Biography
            </TabsTrigger>
            <TabsTrigger
              value="battles"
              className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3"
            >
              Battles
            </TabsTrigger>
            <TabsTrigger
              value="relations"
              className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3"
            >
              Relationships
            </TabsTrigger>
          </TabsList>
        </ScrollableProfileTabsList>

        <TabsContent value="biography">
          <BiographySection content={sahabi.biography} />
        </TabsContent>

        <TabsContent value="battles">
          <BattleList battles={sahabi.battles ?? []} />
        </TabsContent>

        <TabsContent value="relations">
          <RelationsSection relations={sahabi.relations} />
        </TabsContent>
      </Tabs>
    </Container>
  );
}
