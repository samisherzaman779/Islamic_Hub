import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary/15 text-primary border border-primary/20",
        quran: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20",
        hadith: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20",
        ibadat: "bg-sky-500/15 text-sky-800 dark:text-sky-200 border border-sky-500/25",
        knowledge: "bg-violet-500/12 text-violet-800 dark:text-violet-200 border border-violet-500/25",
        ahlalbayt: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/20",
        secondary: "bg-secondary text-secondary-foreground",
        destructive:
          "bg-destructive/15 text-destructive border border-destructive/25 dark:text-red-300",
        outline: "border border-input bg-background",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
