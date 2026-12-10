import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight backdrop-blur-md transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[#C85A32]/35 bg-[#C85A32]/12 text-[#8F3719] dark:border-[#E8A284]/35 dark:bg-[#C85A32]/25 dark:text-[#FAD7C8]",
        neutral:
          "border-[#C85A32]/20 bg-white/65 text-[#2C150E] dark:border-[#E8A284]/20 dark:bg-white/[0.08] dark:text-[#E2C8BA]",
        amber:
          "border-[#D97706]/35 bg-[#FEF3C7]/80 text-[#92400E] dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-200",
        rose:
          "border-rose-500/30 bg-rose-500/12 text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/18 dark:text-rose-200",
        emerald:
          "border-emerald-600/30 bg-emerald-500/12 text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-400/15 dark:text-emerald-200",
        indigo:
          "border-[#C85A32]/35 bg-[#2C150E]/10 text-[#2C150E] dark:border-[#E8A284]/35 dark:bg-[#C85A32]/20 dark:text-[#FAF6F0]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
