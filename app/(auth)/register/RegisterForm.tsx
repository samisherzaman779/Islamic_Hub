"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const cardClass =
  "w-full border border-primary/20 shadow-lg shadow-primary/5 dark:border-primary/15 dark:shadow-glow-sm";

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/account";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          name: name.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        setError(data.error || "Could not register.");
        return;
      }

      const sign = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
        callbackUrl,
      });
      if (sign?.error) {
        setError("Account created. Please sign in manually.");
        router.push("/login?callbackUrl=" + encodeURIComponent(callbackUrl));
        return;
      }
      if (sign?.url) {
        router.push(sign.url);
        router.refresh();
        return;
      }
      router.push(callbackUrl);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className={cardClass}>
      <CardHeader className="space-y-1 px-5 pb-1 pt-6 sm:px-6 sm:pt-7">
        <CardTitle className="text-center font-serif text-2xl tracking-tight sm:text-[1.65rem]">Create account</CardTitle>
      </CardHeader>
      <form onSubmit={onSubmit} className="pb-1">
        <CardContent className="space-y-4 px-5 sm:px-6">
          {error && (
            <p
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              role="alert"
            >
              {error}
            </p>
          )}
          <div className="space-y-2">
            <label htmlFor="reg-name" className="text-sm font-medium text-foreground">
              Name <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="reg-name"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 min-h-[44px] sm:h-10"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="reg-email" className="text-sm font-medium text-foreground">
              Email
            </label>
            <Input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-11 min-h-[44px] sm:h-10"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="reg-password" className="text-sm font-medium text-foreground">
              Password
            </label>
            <Input
              id="reg-password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="h-11 min-h-[44px] sm:h-10"
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 px-5 pb-6 pt-2 sm:px-6 sm:pb-7">
          <Button type="submit" className="h-11 w-full min-h-[44px] text-base font-semibold" disabled={submitting} size="lg">
            {submitting ? "Creating…" : "Create account"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className={cn("font-medium text-primary underline-offset-4 hover:underline")}>
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
