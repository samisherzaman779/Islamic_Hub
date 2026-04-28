import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollableProfileTabsList } from "@/components/ui/ScrollableProfileTabsList";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { BiographySection } from "@/components/ahl-al-bayt/BiographySection";
import { QuoteCard } from "@/components/ahl-al-bayt/QuoteCard";
import { Timeline } from "@/components/ahl-al-bayt/Timeline";
import { QuranHadithRefs } from "@/components/ahl-al-bayt/QuranHadithRefs";
import { getAhlAlBaytById, getAhlAlBaytIds } from "@/lib/data/ahl-al-bayt";
import { PROPHET_MUHAMMAD_EN, honorProphetMuhammadFull } from "@/lib/islamic/salawat";

interface PageProps {
  params: Promise<{ person: string }>;
}

export async function generateStaticParams() {
  const ids = await getAhlAlBaytIds();
  return ids.map((id) => ({ person: id }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { person: id } = await params;
  const person = await getAhlAlBaytById(id);
  if (!person) return { title: "Not Found" };
  const metaName =
    id === "prophet-muhammad" ? PROPHET_MUHAMMAD_EN : person.name;
  const metaDesc = honorProphetMuhammadFull(person.shortDescription);
  return {
    title: `${metaName} | Ahl al-Bayt | Quran & Hadith Platform`,
    description: metaDesc,
    openGraph: {
      title: `${metaName} | Ahl al-Bayt`,
      description: metaDesc,
    },
  };
}

export default async function AhlAlBaytPersonPage({ params }: PageProps) {
  const { person: id } = await params;
  const person = await getAhlAlBaytById(id);
  if (!person) notFound();

  const displayName =
    id === "prophet-muhammad" ? PROPHET_MUHAMMAD_EN : person.name;
  /** Hero Arabic name is a single kunyah line — do not run auto-ﷺ (avoids "محمد المهدي" style titles). Biography/paragraphs still use honor. */
  const displayArabic =
    id === "prophet-muhammad" ? honorProphetMuhammadFull(person.arabic) : person.arabic;
  const shortDescription = honorProphetMuhammadFull(person.shortDescription);

  const categoryLabel =
    person.category === "prophet"
      ? "Prophet"
      : person.category === "fatimah"
        ? "Ahl al-Bayt"
        : person.category === "imam"
          ? `Imam ${person.imamNumber ?? ""}`
          : "Prominent";

  return (
    <Container maxWidth="2xl" className="min-w-0 py-4 sm:py-8 lg:py-10">
      <Link href="/ahl-al-bayt" className="inline-block mb-4 sm:mb-6">
        <Button variant="ghost" size="sm" className="gap-2 -ml-2">
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Back to Ahl al-Bayt</span>
          <span className="sm:hidden">Back</span>
        </Button>
      </Link>

      {/* Hero */}
      <div className="mb-6 sm:mb-10">
        <Badge variant="default" className="mb-3 sm:mb-4 text-xs">
          {categoryLabel}
        </Badge>
        <h1
          className="font-arabic text-2xl font-bold sm:text-3xl lg:text-4xl break-words"
          dir="rtl"
          lang="ar"
        >
          {displayArabic}
        </h1>
        <h2 className="mt-2 text-xl font-bold sm:text-2xl">{displayName}</h2>
        {person.title && (
          <p className="mt-1 text-sm sm:text-base text-muted-foreground break-words">
            {honorProphetMuhammadFull(person.title)}
          </p>
        )}
        {person.kunya && (
          <p className="text-xs sm:text-sm text-muted-foreground">
            Kunya: {honorProphetMuhammadFull(person.kunya)}
          </p>
        )}
        <p className="mt-3 sm:mt-4 text-sm sm:text-base text-muted-foreground max-w-2xl break-words">
          {shortDescription}
        </p>
      </div>

      {/* Basic Info Card */}
      <Card className="mb-6 sm:mb-8 border-primary/20 dark:border-primary/30 overflow-hidden min-w-0 w-full">
        <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
          <h2 className="text-base sm:text-lg font-semibold">Basic Information</h2>
        </CardHeader>
        <CardContent className="space-y-3 px-4 pb-4 sm:px-6 sm:pb-6 pt-0 text-sm sm:text-base min-w-0">
          {person.born && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Born:</span>{" "}
              <span className="text-muted-foreground break-words">{person.born}</span>
            </div>
          )}
          {person.martyrdom && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Martyrdom:</span>{" "}
              <span className="text-muted-foreground break-words">{person.martyrdom}</span>
            </div>
          )}
          {person.ageAtMartyrdom && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Age at Martyrdom:</span>{" "}
              <span className="text-muted-foreground">{person.ageAtMartyrdom} years</span>
            </div>
          )}
          {person.periodOfImamate && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Period of Imamate:</span>{" "}
              <span className="text-muted-foreground break-words">{person.periodOfImamate}</span>
            </div>
          )}
          {person.buried && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Buried:</span>{" "}
              <span className="text-muted-foreground break-words">{person.buried}</span>
            </div>
          )}
          {person.parents && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Parents:</span>{" "}
              <span className="text-muted-foreground break-words">
                {honorProphetMuhammadFull(person.parents.father)} and{" "}
                {honorProphetMuhammadFull(person.parents.mother)}
              </span>
            </div>
          )}
          {person.spouse && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Spouse:</span>{" "}
              <span className="text-muted-foreground break-words">
                {honorProphetMuhammadFull(person.spouse)}
              </span>
            </div>
          )}
          {person.children && person.children.length > 0 && (
            <div className="min-w-0 break-words">
              <span className="font-medium shrink-0">Children:</span>{" "}
              <span className="text-muted-foreground break-words">
                {honorProphetMuhammadFull(person.children.join(", "))}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabs: Biography, Teachings, Quotes, References */}
      <Tabs defaultValue="biography" className="w-full max-w-full min-w-0">
        <ScrollableProfileTabsList>
          <TabsList className="!mb-4 !flex h-auto w-full min-w-0 max-w-full flex-wrap items-center justify-center gap-1.5 !p-1.5 min-h-0 sm:min-h-9 sm:justify-start sm:gap-1 sm:!p-1">
            <TabsTrigger value="biography" className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3">
              Biography
            </TabsTrigger>
            <TabsTrigger value="teachings" className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3">
              Teachings
            </TabsTrigger>
            <TabsTrigger value="quotes" className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3">
              Quotes
            </TabsTrigger>
            <TabsTrigger value="references" className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3">
              Quran & Hadith
            </TabsTrigger>
            <TabsTrigger value="timeline" className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3">
              Timeline
            </TabsTrigger>
          </TabsList>
        </ScrollableProfileTabsList>

        <TabsContent value="biography">
          <BiographySection content={person.biography} />
        </TabsContent>

        <TabsContent value="teachings">
          {person.teachings && person.teachings.length > 0 ? (
            <Card className="border-primary/20 dark:border-primary/30 overflow-hidden">
              <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
                <h2 className="text-base sm:text-xl font-semibold">Teachings</h2>
              </CardHeader>
              <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0">
                <ul className="space-y-2 sm:space-y-3">
                  {person.teachings.map((t, i) => (
                    <li key={i} className="flex gap-2 sm:gap-3 min-w-0">
                      <span className="text-primary font-medium shrink-0">{i + 1}.</span>
                      <span className="text-sm sm:text-base text-muted-foreground break-words">
                        {honorProphetMuhammadFull(t)}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-6 sm:py-8 px-4 text-center text-sm sm:text-base text-muted-foreground">
                No teachings listed for this personality.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="quotes">
          {person.quotes && person.quotes.length > 0 ? (
            <div className="space-y-4">
              {person.quotes.map((q, i) => (
                <QuoteCard
                  key={i}
                  text={honorProphetMuhammadFull(q.text)}
                  source={q.source ? honorProphetMuhammadFull(q.source) : undefined}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-6 sm:py-8 px-4 text-center text-sm sm:text-base text-muted-foreground">
                No quotes available for this personality.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="references">
          <QuranHadithRefs
            relatedQuran={person.related_quran}
            relatedHadith={person.related_hadith}
            hadithSearchQueries={person.hadith_search_queries}
            hadithRelevanceAnchors={person.hadith_relevance_anchors}
          />
        </TabsContent>

        <TabsContent value="timeline">
          {person.timeline && person.timeline.length > 0 ? (
            <Timeline events={person.timeline} />
          ) : (
            <Card>
              <CardContent className="py-6 sm:py-8 px-4 text-center text-sm sm:text-base text-muted-foreground">
                No timeline available for this personality.
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </Container>
  );
}
