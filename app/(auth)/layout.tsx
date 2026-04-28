export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col justify-center bg-gradient-to-b from-background via-background to-muted/30 py-6 sm:py-8 md:py-10">
      <div className="mx-auto w-full max-w-md flex-1 px-4 sm:flex-none sm:px-5 md:px-6">
        {children}
      </div>
    </div>
  );
}
