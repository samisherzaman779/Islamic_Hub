import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SignOutButton } from "@/components/auth/SignOutButton";

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/account");
  }

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6 sm:py-10">
      <Card className="border border-border/60 shadow-md dark:border-white/10">
        <CardHeader className="space-y-1">
          <CardTitle className="font-serif text-xl">Your account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Email</p>
            <p className="text-sm text-foreground">{session.user.email}</p>
          </div>
          {session.user.name && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Name</p>
              <p className="text-sm text-foreground">{session.user.name}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            <SignOutButton />
            <Button variant="outline" asChild>
              <Link href="/">Back home</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
