import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { AhlAlBaytDirectory } from "@/components/ahl-al-bayt/AhlAlBaytDirectory";
import { getAllAhlAlBayt } from "@/lib/data/ahl-al-bayt";
import { PROPHET_MUHAMMAD_EN } from "@/lib/islamic/salawat";

export const metadata: Metadata = {
  title: "Ahl al-Bayt | Quran & Hadith Platform",
  description: `Learn about the 14 infallible members of the household of ${PROPHET_MUHAMMAD_EN}: the Prophet, Fatimah al-Zahra, the 12 Imams, and prominent personalities like Zaynab and Abbas.`,
  openGraph: {
    title: "Ahl al-Bayt | Quran & Hadith Platform",
    description:
      "Explore the lives, teachings, and wisdom of the family of the Prophet.",
  },
};

export default async function AhlAlBaytPage() {
  const people = await getAllAhlAlBayt();

  return (
    <Container maxWidth="2xl" className="py-6 sm:py-8 lg:py-10 min-w-0 overflow-x-hidden">
      {/* Hero / Intro */}
      <div className="mb-8 sm:mb-10">
        <h1 className="font-arabic text-2xl font-bold sm:text-3xl lg:text-4xl break-words" dir="rtl">
          أهل البيت
        </h1>
        <h2 className="mt-2 text-xl font-bold sm:text-2xl text-foreground break-words">
          Ahl al-Bayt (Peace be upon them)
        </h2>
        <p className="mt-3 sm:mt-4 max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
          The 14 infallible members of the household of the Holy Prophet (peace
          be upon him and his household), along with other prominent personalities.
          Learn about their lives, teachings, and enduring legacy.
        </p>
      </div>

      <AhlAlBaytDirectory people={people} />
    </Container>
  );
}
