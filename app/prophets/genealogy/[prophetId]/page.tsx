"use client";

import { useParams } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { ProphetFamilyTree } from "@/components/genealogy/ProphetFamilyTree";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function ProphetFamilyPage() {
  const params = useParams();
  const prophetId = params?.prophetId as string;

  if (!prophetId) {
    return (
      <Container maxWidth="2xl" className="py-8">
        <p className="text-muted-foreground">Invalid prophet.</p>
      </Container>
    );
  }

  return (
    <Container maxWidth="2xl" className="py-4 sm:py-6">
      <Link href="/prophets/genealogy" className="inline-block mb-3 sm:mb-4">
        <Button variant="ghost" size="sm" className="gap-2 -ml-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Genealogy
        </Button>
      </Link>
      <ProphetFamilyTree prophetId={prophetId} />
    </Container>
  );
}
