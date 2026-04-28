import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  className?: string;
}

export function FeatureCard({
  icon: Icon,
  title,
  description,
  href,
  className,
}: FeatureCardProps) {
  return (
    <Link href={href} className="group block h-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-2xl">
      <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.2 }} className="h-full">
        <Card
          className={cn(
            "relative h-full min-h-[11.5rem] overflow-hidden rounded-2xl border border-border/80 transition-all duration-300",
            "hover:border-primary/35 hover:shadow-lg",
            "dark:border-white/10 dark:hover:border-primary/30 dark:hover:shadow-glow-sm",
            className
          )}
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/[0.06] via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <CardHeader className="relative space-y-3 pb-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/20 transition-transform duration-300 group-hover:scale-105 dark:bg-primary/15 dark:ring-primary/25">
                <Icon className="h-5 w-5" aria-hidden />
              </div>
              <ArrowUpRight
                className="h-5 w-5 shrink-0 text-muted-foreground opacity-60 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary group-hover:opacity-100"
                aria-hidden
              />
            </div>
            <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          </CardHeader>
          <CardContent className="relative pt-0">
            <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
          </CardContent>
        </Card>
      </motion.div>
    </Link>
  );
}
