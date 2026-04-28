import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Loading…
        </p>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
