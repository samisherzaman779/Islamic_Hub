"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { Button } from "@/components/ui/button";
import { bookBackToHub } from "@/lib/history/book-reader-i18n";

export function BookReaderBackLink() {
  const { language } = useTranslationLanguage();
  return (
    <div className="mb-4">
      <Button variant="ghost" size="sm" className="-ms-2 gap-1" asChild>
        <Link href="/history">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {bookBackToHub(language)}
        </Link>
      </Button>
    </div>
  );
}
